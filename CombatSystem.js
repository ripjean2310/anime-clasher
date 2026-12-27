import * as THREE from 'three';
import { CONFIG } from './config.js';

export class Combatant{
 constructor(id,asset,spawn,team){
  this.id=id;this.asset=asset;this.root=asset.root;this.root.position.copy(spawn);this.team=team;
  this.hp=1000;this.ce=100;this.guard=100;this.infinityCooldown=0;this.state='Neutral';this.move=null;this.frame=0;this.hitstop=0;
  this.cooldowns={};this.buffer=[];this.combo=0;this.comboTimer=0;this.invulnerable=0;
  this.forward=new THREE.Vector3(0,0,1);this.guardHeld=false;this.stunTimer=0;this.knockdownTimer=0;this.getUpTimer=0;this.attackSequence=0;this.lightChainIndex=0;this.lightChainTimer=0;this.parryTimer=0;this.dashTimer=0;this.dashCooldown=0;this.dashDirection=new THREE.Vector3();
 }
 get position(){return this.root.position;}
}
export class CombatSystem{
 constructor(vfx,cameraRig,onEvent=()=>{}){this.vfx=vfx;this.cameraRig=cameraRig;this.onEvent=onEvent;this.fighters=[];this.time=99;this.ended=false;this.acc=0;this.globalHitstop=0;this.roundDuration=99;this.domainClash=null;}
 setFighters(a,b){this.fighters=[a,b];}
 socketPosition(f,name,height=1.45){
  const socket=f.asset.sockets?.[name]||f.asset.sockets?.Socket_FX_Center;
  if(socket){f.root.updateMatrixWorld(true);return socket.getWorldPosition(new THREE.Vector3());}
  return f.position.clone().add(new THREE.Vector3(0,height,0));
 }
 request(f,moveName){
  if(this.ended||f.hp<=0)return false;
  const def=CONFIG.moves[moveName];if(!def)return false;
  if(f.cooldowns[moveName]>0||f.ce<def.cost)return false;
  if(f.move||f.state==='Hitstun'||f.state==='Knockdown'||f.state==='GetUp'||f.knockdownTimer>0||f.getUpTimer>0||f.state==='Blockstun'){
   const existing=f.buffer.findIndex(entry=>entry.moveName===moveName);
   if(existing>=0)f.buffer.splice(existing,1);
   f.buffer.push({moveName,expires:CONFIG.combat.bufferFrames});
   if(f.buffer.length>3)f.buffer.shift();
   return false;
  }
  f.ce-=def.cost;
  if(moveName==='domain'){const rival=this.fighters.find(other=>other!==f);if(rival?.move?.name==='domain'&&rival.move.frame<rival.move.def.startup+12){this.domainClash={a:f,b:rival,time:3.25,scoreA:0,scoreB:0,aiClock:0};this.onEvent({type:'domainClashStart',fighters:[f,rival]});}}
  if(moveName==='light'){f.lightChainIndex=f.lightChainIndex%3+1;f.lightChainTimer=1.05;}else{f.lightChainIndex=0;f.lightChainTimer=0;}
  f.guardHeld=false;
  const moveDef=moveName==='light'?{...def,damage:[45,54,68][f.lightChainIndex-1],knockback:[3,4,6][f.lightChainIndex-1],hitstop:[.065,.075,.105][f.lightChainIndex-1]}:def;
  f.move={name:moveName,frame:0,hitSet:new Set(),def:moveDef,sequence:++f.attackSequence};f.state='Startup';
  const moveClip=this.clipFor(f,moveName);this.playClip(f,moveClip,false);
  const action=f.asset.actions.get(moveClip),clipDuration=action?.getClip?.().duration||0;
  const animationFrames=moveName==='domain'?def.startup:def.startup+def.active+def.recovery;
  if(action&&clipDuration>0&&animationFrames>0)action.setEffectiveTimeScale(THREE.MathUtils.clamp(clipDuration/(animationFrames/60),.25,3.5));
  const facing=new THREE.Vector3(Math.sin(f.root.rotation.y),0,Math.cos(f.root.rotation.y));
  const chargeType=({blue:'blue',red:'red',purple:'purple',domain:'domain',dismantle:'dismantle',fuga:'fuga'})[moveName];
  if(chargeType){
   const origin=moveName==='domain'?f.position.clone().add(new THREE.Vector3(0,.08,0)):this.socketPosition(f,'Socket_Hand_R',1.45);
   const domainType=moveName==='domain'?(f.id==='gojo'?'void':'domain'):chargeType;
   const spawnedEffect=this.vfx.spawn(domainType,origin,facing);
   if(['blue','red','purple','dismantle','fuga'].includes(moveName)&&spawnedEffect){
    this.vfx.setPersistent(spawnedEffect);
    f.move.projectile={object:spawnedEffect,direction:facing.clone(),speed:def.range/(def.active/60),distance:0,hit:false,trailClock:0,previousPosition:origin.clone()};
   }
   if(moveName==='purple'||moveName==='domain'||moveName==='fuga'){
    this.cameraRig.impact(.45);
    const cameraPos=f.position.clone().addScaledVector(facing,-6.2).add(new THREE.Vector3(moveName==='domain'?2.2:0,3.4,0));
    const lookAt=f.position.clone().add(new THREE.Vector3(0,1.35,0));
    this.cameraRig.playCinematic({position:cameraPos.toArray(),lookAt:lookAt.toArray(),duration:moveName==='domain'?1.35:1.05});
   }
  }
  this.onEvent({type:'moveStart',fighter:f,moveName});return true;
 }
 playClip(f,name,loop=false){
  const action=f.asset.actions.get(name);if(!action)return false;
  if(f.asset.currentAction===name&&action.isRunning())return true;
  for(const [key,other] of f.asset.actions)if(key!==name&&other.isRunning())other.fadeOut(.08);
  f.asset.currentAction=name;
  action.reset().fadeIn(.08);action.setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce,loop?Infinity:1);action.clampWhenFinished=!loop;action.play();return true;
 }
 clipFor(f,name){
  if(f.id==='gojo'){return ({light:'AttackLight_0'+(f.lightChainIndex||1),blue:'Skill_Blue',red:'Skill_Red',purple:'Skill_Purple',domain:'Domain_Activate'})[name]||'Idle';}
  return ({light:'AttackLight_0'+(f.lightChainIndex||1),dismantle:'Skill_Dismantle',cleave:'Skill_Cleave',fuga:'Finisher',domain:'Domain_Activate'})[name]||'Idle';
 }
 update(dt){
  if(this.ended||this.fighters.length!==2)return;
  if(this.domainClash){const c=this.domainClash;c.time-=dt;c.aiClock-=dt;const ai=this.fighters[1];if((c.a===ai||c.b===ai)&&c.aiClock<=0){c.aiClock=.28;if(c.a===ai)c.scoreA+=1;else c.scoreB+=1;}if(c.time<=0){const winner=c.scoreA>=c.scoreB?c.a:c.b,loser=winner===c.a?c.b:c.a;loser.move=null;loser.state='Blockstun';loser.stunTimer=1.1;winner.move.frame=winner.move.def.startup+1;winner.move.domainLoopStarted=true;winner.move.nextDomainHit=winner.move.frame+1;this.domainClash=null;this.onEvent({type:'domainClashEnd',winner,loser});}return;}
  const [a,b]=this.fighters;
  if(this.globalHitstop>0){this.globalHitstop=Math.max(0,this.globalHitstop-dt);for(const f of this.fighters)f.hitstop=this.globalHitstop;return;}
  this.time=Math.max(0,this.time-dt);
  for(const f of this.fighters){
   f.parryTimer=Math.max(0,(f.parryTimer||0)-dt);f.dashTimer=Math.max(0,f.dashTimer-dt);f.dashCooldown=Math.max(0,f.dashCooldown-dt);f.infinityCooldown=Math.max(0,f.infinityCooldown-dt);f.ce=Math.min(100,f.ce+dt*2.6);if(!f.guardHeld&&f.stunTimer<=0)f.guard=Math.min(100,f.guard+dt*17);f.comboTimer=Math.max(0,f.comboTimer-dt);if(!f.comboTimer)f.combo=0;
   for(const entry of f.buffer)entry.expires-=dt*60;
   f.buffer=f.buffer.filter(entry=>entry.expires>0);
   for(const k of Object.keys(f.cooldowns))f.cooldowns[k]=Math.max(0,f.cooldowns[k]-dt);
   f.lightChainTimer=Math.max(0,f.lightChainTimer-dt);if(f.lightChainTimer===0)f.lightChainIndex=0;
   if(f.move)this.tickMove(f,f===a?b:a,dt);
   if(this.ended)return;
   if(f.invulnerable>0)f.invulnerable=Math.max(0,f.invulnerable-dt);
   if(f.knockdownTimer>0){
    f.knockdownTimer=Math.max(0,f.knockdownTimer-dt);
    if(f.knockdownTimer===0&&f.hp>0){f.state='GetUp';f.getUpTimer=.55;this.playClip(f,'GetUp',false);this.onEvent({type:'getUpStart',fighter:f});}
   }else if(f.state==='GetUp'&&f.getUpTimer>0){
    f.getUpTimer=Math.max(0,f.getUpTimer-dt);
    if(f.getUpTimer===0){f.state=f.guardHeld?'Guard':'Neutral';this.onEvent({type:'getUpEnd',fighter:f});}
   }
   if(f.stunTimer>0){
    f.stunTimer=Math.max(0,f.stunTimer-dt);
    if(f.stunTimer===0&&!f.move&&f.state!=='Knockdown'&&f.state!=='GetUp')f.state=f.guardHeld?'Guard':'Neutral';
   }
   const canAct=!f.move&&f.stunTimer<=0&&f.knockdownTimer<=0&&f.getUpTimer<=0&&f.state!=='Knockdown'&&f.state!=='GetUp';
   if(canAct){
    f.state=f.guardHeld?'Guard':'Neutral';
    if(f.buffer.length&&!f.guardHeld){const queued=f.buffer.shift();this.request(f,queued.moveName);}
   }
  }
  if(this.time<=0)this.finish(a.hp>=b.hp?a:b);
 }
 isTargetInHitbox(f,target,moveName,def){
  const offset=target.position.clone().sub(f.position);
  if(Math.abs(offset.y)>2.4)return false;
  const facing=new THREE.Vector3(Math.sin(f.root.rotation.y),0,Math.cos(f.root.rotation.y));
  const toward=new THREE.Vector3(offset.x,0,offset.z);
  const forwardDistance=facing.dot(toward);
  const lateralDistance=Math.abs(facing.x*toward.z-facing.z*toward.x);
  if(moveName==='domain')return toward.length()<=def.range;
  if(['blue','red','purple','dismantle','fuga'].includes(moveName)&&f.move?.projectile){
   const projectile=f.move.projectile;
   const projectileTarget=target.position.clone().add(new THREE.Vector3(0,1.25,0));
   const start=projectile.previousPosition||projectile.object.position;
   const end=projectile.object.position;
   const segment=end.clone().sub(start);
   const lengthSq=segment.lengthSq();
   const along=lengthSq>1e-8?THREE.MathUtils.clamp(projectileTarget.clone().sub(start).dot(segment)/lengthSq,0,1):0;
   const closest=start.clone().addScaledVector(segment,along);
   return closest.distanceTo(projectileTarget)<=(moveName==='purple'?1.85:1.55);
  }
  const widths={light:.92,blue:1.85,red:2.35,purple:2.8,dismantle:.82,cleave:1.18};
  const width=widths[moveName]??.9;
  return forwardDistance>=-.15&&forwardDistance<=def.range&&lateralDistance<=width;
 }
 tickMove(f,target,dt){
  const m=f.move;m.frame+=dt*60;const d=m.def;
  if(['blue','red','purple','dismantle','fuga'].includes(m.name)&&m.projectile&&!m.projectile.hit&&m.frame>d.startup&&m.projectile.distance<d.range){
   const step=Math.min(m.projectile.speed*dt,d.range-m.projectile.distance);
   m.projectile.previousPosition.copy(m.projectile.object.position);
   m.projectile.object.position.addScaledVector(m.projectile.direction,step);
   m.projectile.distance+=step;
   m.projectile.trailClock=(m.projectile.trailClock||0)+dt;
   // Limit trail bursts after a slow frame; never spawn an unbounded backlog.
   let emitted=0;
   while(m.projectile.trailClock>=.075&&emitted<2){
    m.projectile.trailClock-=.075;emitted++;
    const trailType=m.name==='purple'?'purpleTrail':m.name==='blue'?'blueTrail':m.name==='red'?'redTrail':'slashTrail';
    this.vfx.spawn(trailType,m.projectile.object.position.clone(),m.projectile.direction);
   }
   if(emitted===2&&m.projectile.trailClock>.15)m.projectile.trailClock=.075;
  }
  if(m.name==='domain'&&m.frame>d.startup&&!m.domainLoopStarted){this.playClip(f,'Domain_Loop',true);m.domainLoopStarted=true;}
  if(m.frame<=d.startup)f.state='Startup';
  else if(m.frame<=d.startup+d.active){
   f.state='Active';
   const domainPulse=m.name==='domain' && m.frame>=(m.nextDomainHit||d.startup+1);
   const notHit=m.name==='domain'?domainPulse:!m.hitSet.has(target.id);
   const insideHitbox=this.isTargetInHitbox(f,target,m.name,d);
   const canHit=insideHitbox && notHit && target.invulnerable<=0;
   if(canHit){
    if(m.name==='domain')m.nextDomainHit=m.frame+18;else m.hitSet.add(target.id);
    if(m.projectile){m.projectile.hit=true;this.vfx.remove(m.projectile.object);}
    const toAttacker=f.position.clone().sub(target.position);toAttacker.y=0;
    const guardForward=new THREE.Vector3(Math.sin(target.root.rotation.y),0,Math.cos(target.root.rotation.y));
    const facingAttack=toAttacker.lengthSq()<1e-6||guardForward.dot(toAttacker.normalize())>.18;
    const manualGuardActive=target.guardHeld&&target.guard>0&&target.stunTimer<=0&&facingAttack;
    const perfectParry=manualGuardActive&&(target.parryTimer||0)>0;
    if(perfectParry){target.parryTimer=0;target.ce=Math.min(100,target.ce+18);f.stunTimer=Math.max(f.stunTimer,.72);f.state='Hitstun';f.guardHeld=false;if(f.move?.projectile)this.vfx.remove(f.move.projectile.object);f.move=null;f.buffer.length=0;f.lightChainIndex=0;f.lightChainTimer=0;f.cooldowns[m.name]=Math.max(f.cooldowns[m.name]||0,m.name==='purple'?8:m.name==='fuga'?13:1.2);this.playClip(f,'HitHeavy',false);this.onEvent({type:'parry',fighter:target,target:f,moveName:m.name});}
    const infinityBlock=target.id==='gojo'&&!manualGuardActive&&target.ce>=7&&target.infinityCooldown<=0&&m.name!=='domain'&&m.name!=='purple';
    if(infinityBlock){target.ce-=7;target.infinityCooldown=.75;}
    const guarding=m.name!=='domain'&&(manualGuardActive||infinityBlock);
    const comboScale=Math.max(.58,1-f.combo*.055);
    const scaledDamage=d.damage*comboScale;
    const guardCost=Math.max(8,scaledDamage*.16);
    const guardBreak=guarding&&!infinityBlock&&!perfectParry&&target.guard<=guardCost;
    const blocked=guarding&&!guardBreak;
    if(guarding&&!infinityBlock&&!perfectParry)target.guard=Math.max(0,target.guard-guardCost);
    if(guardBreak)target.guardHeld=false;
    const damage=infinityBlock||perfectParry?0:blocked?Math.max(1,scaledDamage*.08):scaledDamage;
    const knockdown=!blocked&&(guardBreak||['red','purple','cleave','fuga'].includes(m.name)||(m.name==='light'&&f.lightChainIndex===3));
    target.hp=Math.max(0,target.hp-damage);
    // A confirmed hit interrupts the defender's current action and clears stale buffered inputs.
    if(target.move){
     const interrupted=target.move.name;
     if(target.move.projectile)this.vfx.remove(target.move.projectile.object);
     target.move=null;
     target.lightChainIndex=0;target.lightChainTimer=0;
     const interruptCooldown=interrupted==='purple'?8:interrupted==='domain'?16:['blue','red','cleave'].includes(interrupted)?2.5:interrupted==='dismantle'?1.2:0;
     if(interruptCooldown)target.cooldowns[interrupted]=Math.max(target.cooldowns[interrupted]||0,interruptCooldown);
     this.onEvent({type:'moveInterrupted',fighter:target,moveName:interrupted,by:f});
    }
    target.buffer.length=0;
    if(!blocked)target.guardHeld=false;
    target.state=blocked?'Blockstun':knockdown?'Knockdown':'Hitstun';
    const reactionClip=blocked?'Guard':knockdown?'Knockdown':(['light','dismantle'].includes(m.name)?'HitLight':'HitHeavy');
    this.playClip(target,reactionClip,false);
    const stop=blocked ? 0.033 : THREE.MathUtils.clamp(d.hitstop,.033,.083);this.globalHitstop=Math.max(this.globalHitstop,stop);
    target.knockdownTimer=knockdown?.62:0;target.getUpTimer=0;
    target.stunTimer=blocked ? 0.16 : knockdown ? 1.17 : 0.32;
    const away=target.position.clone().sub(f.position);away.y=0;if(away.lengthSq()<.001)away.set(f===this.fighters[0]?1:-1,0,0);away.normalize();
    if(m.name==='blue'&&!blocked&&!guardBreak){
     // Blue compresses distance and drags the opponent toward the attraction core.
     target.position.addScaledVector(away,-Math.min(1.8,(d.knockback||.6)*.26));
    }else{
     target.position.addScaledVector(away,blocked ? 0.12 : guardBreak ? 0.08 : (d.knockback||.6)*0.12);
    }
    target.invulnerable=blocked ? 0.08 : guardBreak ? 0.38 : knockdown ? .42 : 0.18;
    if(blocked){f.combo=0;f.comboTimer=0;}else{f.combo++;f.comboTimer=2.2;}
    const vfxName=m.name==='domain'?(f.id==='gojo'?'voidPulse':'dismantle'):({blue:'blue',red:'red',purple:'purple',dismantle:'dismantle',cleave:'cleave',fuga:'purple'})[m.name];
    if(infinityBlock){
     this.vfx.spawn('infinity',target.position.clone().add(new THREE.Vector3(0,1.3,0)),away);
    }else if(m.name==='dismantle'&&m.projectile){
     this.vfx.spawn('slashImpact',target.position.clone().add(new THREE.Vector3(0,1.25,0)),away);
    }else if(m.name==='cleave'){
     this.vfx.spawn('slashImpact',target.position.clone().add(new THREE.Vector3(0,1.25,0)),away);
    }else if(vfxName){
     this.vfx.spawn(vfxName,target.position.clone().add(new THREE.Vector3(0,1.4,0)),away);
    }else{
     this.vfx.spawn('impact',target.position.clone().add(new THREE.Vector3(0,1.3,0)),away);
    }
    if(guardBreak)this.vfx.spawn('guardBreak',target.position.clone().add(new THREE.Vector3(0,1.1,0)),away);
    this.vfx.spawn('impact',target.position.clone().add(new THREE.Vector3(0,.08,0)),new THREE.Vector3(0,1,0));
    this.cameraRig.impact(blocked ? 0.45 : guardBreak ? 1.5 : 1.2);
    this.onEvent({type:'hit',fighter:f,target,moveName:m.name,damage,blocked,guardBreak,knockdown,infinityBlock});
    if(target.hp<=0)this.finish(f);
   }
  }else if(m.frame<=d.startup+d.active+d.recovery)f.state='Recovery';
  else{if(m.projectile)this.vfx.remove(m.projectile.object);f.move=null;f.state=f.guardHeld?'Guard':'Neutral';f.cooldowns[m.name]=m.name==='light'?0:m.name==='purple'?8:m.name==='fuga'?13:m.name==='domain'?16:m.name==='blue'||m.name==='red'||m.name==='cleave'?2.5:1.2;this.onEvent({type:'moveEnd',fighter:f});}
 }
 clashTap(f){if(!this.domainClash)return false;const c=this.domainClash;if(f===c.a)c.scoreA+=1;else if(f===c.b)c.scoreB+=1;return true;}
 finish(winner){if(this.ended)return;this.ended=true;for(const f of this.fighters){if(f.move?.projectile)this.vfx.remove(f.move.projectile.object);f.move=null;if(f===winner)this.playClip(f,'Victory',true);}this.onEvent({type:'roundEnd',winner});}
}
