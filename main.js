import * as THREE from 'three';
import { CONFIG } from './config.js';
import { CharacterLoader } from './CharacterLoader.js';
import { CameraRig } from './CameraRig.js';
import { VFXSystem } from './VFXSystem.js';
import { Combatant, CombatSystem } from './CombatSystem.js';
import { InputController } from './InputController.js';
import { AudioSystem } from './AudioSystem.js';
import { buildShinjukuStage } from './StageBuilder.js';
import { DomainEnvironment } from './DomainEnvironment.js';
import { StageAtmosphere } from './StageAtmosphere.js';
import { StageImpactSystem } from './StageImpactSystem.js';
import { createAnimeFighter } from './CharacterFactory.js';

const canvas=document.querySelector('#view');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
const maxDpr=matchMedia('(pointer: coarse)').matches ? 1.35 : 1.7;
let adaptiveRenderScale=1,perfWindow=0,perfFrameTime=0,perfFrames=0;
function resizeRenderer(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,maxDpr)*adaptiveRenderScale);
 renderer.setSize(innerWidth,innerHeight,false);
}
resizeRenderer();
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x090f20);scene.fog=new THREE.FogExp2(0x10182a,.018);
const camera=new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.1,180);camera.position.set(0,7,16);
const hemi=new THREE.HemisphereLight(0x9fcaff,0x16101b,1.45);scene.add(hemi);
const key=new THREE.DirectionalLight(0xffe4d0,3.4);key.position.set(-7,13,8);key.castShadow=true;key.shadow.mapSize.setScalar(matchMedia('(pointer: coarse)').matches?1024:2048);scene.add(key);
const rim=new THREE.DirectionalLight(0x397dff,3.1);rim.position.set(8,7,-9);scene.add(rim);
const redRim=new THREE.PointLight(0xff3154,22,22,2);redRim.position.set(0,4,-3);scene.add(redRim);
const domainEnvironment=new DomainEnvironment(scene,{hemi,key,rim,redRim});

// Production GLB replaces this detailed Shinjuku ruins environment when available.
const fallbackStage=buildShinjukuStage();
scene.add(fallbackStage);
const atmosphere=new StageAtmosphere(scene);
const stageImpacts=new StageImpactSystem(scene,{mobile:matchMedia('(pointer: coarse)').matches});
function rand(a,b){return a+Math.random()*(b-a);}
const cameraRig=new CameraRig(camera,new THREE.Vector3());
const vfx=new VFXSystem(scene);
const input=new InputController(canvas);
const audio=new AudioSystem();
const loader=new CharacterLoader();
let combat=null,gojo=null,sukuna=null,gojoFighter=null,sukunaFighter=null,started=false,selectedCharacter='gojo',last=performance.now(),simAccumulator=0,hitstopVisual=0;
const status=document.querySelector('#load-status'),errors=document.querySelector('#asset-errors'),startBtn=document.querySelector('#start');
let comboHideTimer=null,roundWins={gojo:0,sukuna:0};
function impactFlash(kind='hit'){const flash=document.querySelector('#impact-flash');flash.className='';void flash.offsetWidth;flash.className=kind;}

async function loadAssets(){
 status.textContent='Cargando modelos 3D de personaje y escenario…';
 const results=await Promise.allSettled([
  loader.load(CONFIG.assets.gojo,'GOJO'),
  loader.load(CONFIG.assets.sukuna,'SUKUNA'),
  loader.load(CONFIG.assets.stage,'SHINJUKU ARENA',{requireRig:false,requiredClips:[]})
 ]);
 const failures=[];
 if(results[2].status==='fulfilled'){scene.add(results[2].value.root);fallbackStage.visible=false;}
 else{fallbackStage.visible=true;}
 gojo=results[0].status==='fulfilled'?results[0].value:createAnimeFighter('gojo');
 sukuna=results[1].status==='fulfilled'?results[1].value:createAnimeFighter('sukuna');
 if(results[0].status==='rejected')failures.push('Gojo · rig anime provisional: '+results[0].reason.message);
 if(results[1].status==='rejected')failures.push('Sukuna · rig anime provisional: '+results[1].reason.message);
 scene.add(gojo.root,sukuna.root);
 gojo.root.position.set(-3,gojo.meta.groundOffset||0,0);sukuna.root.position.set(3,sukuna.meta.groundOffset||0,0);
 gojo.root.rotation.y=Math.PI/2;sukuna.root.rotation.y=-Math.PI/2;
 gojoFighter=new Combatant('gojo',gojo,new THREE.Vector3(-3,gojo.meta.groundOffset||0,0),'blue');
 sukunaFighter=new Combatant('sukuna',sukuna,new THREE.Vector3(3,sukuna.meta.groundOffset||0,0),'red');
 combat=new CombatSystem(vfx,cameraRig,handleCombatEvent);
 combat.setFighters(selectedCharacter==='gojo'?gojoFighter:sukunaFighter,selectedCharacter==='gojo'?sukunaFighter:gojoFighter);
 refreshCharacterControls();
 status.textContent=failures.length?'RIGS ANIME PROVISIONALES · COMBATE LISTO':'Modelos cargados. Sistema de combate preparado.';
 if(failures.length){errors.innerHTML=failures.join('<br>')+'<br><br>Se activó un rig anime procedural mientras se integran los modelos de producción.';}
 if(gojo.missing.length||sukuna.missing.length){
  errors.innerHTML='Clips base ausentes: '+[...gojo.missing.map(x=>'Gojo/'+x),...sukuna.missing.map(x=>'Sukuna/'+x)].join(', ');
 }
 startBtn.disabled=false;startBtn.textContent='ENTER THE BATTLE';
}
function handleCombatEvent(e){
 if(e.type==='parry'){audio.parry();const n=document.querySelector('#notice');n.textContent='PERFECT PARRY';n.style.opacity='1';n.dataset.state='parry';clearTimeout(window.__acNoticeTimer);window.__acNoticeTimer=setTimeout(()=>{n.style.opacity='0';n.dataset.state='';},850);}
 if(e.type==='moveStart'){audio.playMove(e.fighter.id,e.moveName);cameraRig.technique(e.moveName);if(e.moveName==='domain'){impactFlash('domain');stageImpacts.create(e.fighter.position,'domain');}}
 if(e.type==='moveStart'&&e.moveName==='domain')domainEnvironment.activate(e.fighter.id);
 if(e.type==='domainClashStart'){document.querySelector('#notice').textContent='DOMAIN CLASH · MASH SPACE';document.querySelector('#notice').style.opacity='1';document.querySelector('#notice').dataset.state='clash';impactFlash('domain');cameraRig.impact(1.6);}
 if(e.type==='domainClashEnd'){const center=e.winner.position.clone().add(e.loser.position).multiplyScalar(.5);stageImpacts.create(center,'domain');impactFlash('domain');cameraRig.impact(2.1);document.querySelector('#notice').dataset.state='';document.querySelector('#clash-meter').classList.add('hidden');domainEnvironment.activate(e.winner.id);document.querySelector('#notice').textContent=e.winner.id.toUpperCase()+' DOMAIN PREVAILS';setTimeout(()=>document.querySelector('#notice').style.opacity='0',1500);}
 if(e.type==='moveEnd'&&e.moveName==='domain')domainEnvironment.deactivate();
 if(e.type==='moveInterrupted'&&e.moveName==='domain')domainEnvironment.deactivate();
 if(e.type==='roundEnd')domainEnvironment.deactivate();
 if(e.type==='moveInterrupted'||e.type==='roundEnd')cameraRig.cancelCinematic();
 if(e.type==='hit'&&e.guardBreak)audio.guardBreak();
 if(e.type==='hit'){if(!e.blocked){const fractureKind=e.guardBreak?'domain':e.moveName==='purple'||e.moveName==='fuga'?'purple':e.moveName==='red'?'red':e.moveName==='dismantle'||e.moveName==='cleave'?'slash':e.moveName==='domain'?'domain':e.moveName==='light'?'light':'heavy';if(fractureKind!=='light'||e.moveName==='light'&&e.fighter.combo>=3)stageImpacts.create(e.target.position,fractureKind);}if(e.guardBreak){const n=document.querySelector('#notice');n.textContent='GUARD BREAK';n.style.opacity='1';n.dataset.state='break';clearTimeout(window.__acNoticeTimer);window.__acNoticeTimer=setTimeout(()=>{n.style.opacity='0';n.dataset.state='';},900);}if(e.infinityBlock)audio.infinity();else audio.hit(e.moveName!=='light',e.blocked);if(!e.blocked)audio.voice(e.target.id,'hit');const combo=document.querySelector('#combo');combo.classList.toggle('break',!!e.guardBreak);document.querySelector('#combo-count').textContent=e.blocked?'BLOCK':e.infinityBlock?'∞':e.guardBreak?'BREAK':String(e.fighter.combo).padStart(2,'0');document.querySelector('#combo-detail').textContent=e.blocked?'GUARDED':e.infinityBlock?'INFINITY':e.guardBreak?'GUARD SHATTER':`${e.moveName.toUpperCase()} · ${Math.round(e.damage)} DMG`;combo.classList.remove('active');void combo.offsetWidth;combo.classList.add('active');if(!e.blocked)impactFlash(e.moveName==='light'?'hit':'heavy');clearTimeout(comboHideTimer);comboHideTimer=setTimeout(()=>combo.classList.remove('active'),760);}
 if(e.type==='roundEnd'){roundWins[e.winner.id]=Math.min(3,(roundWins[e.winner.id]||0)+1);document.querySelectorAll('.fighter').forEach(el=>{const id=el.classList.contains('right')?'sukuna':'gojo';el.querySelectorAll('.round-pips b').forEach((pip,i)=>pip.classList.toggle('won',i<roundWins[id]));});document.querySelector('#result-title').textContent=e.winner.id.toUpperCase()+' WINS';document.querySelector('#result').classList.remove('hidden');started=false;}
}
function updatePlayer(dt){
 if(!combat)return;
 input.keyActions();
 const [p,enemy]=combat.fighters;
 const axis=input.axis();
 const playerRecovering=p.state==='GetUp'||p.knockdownTimer>0||p.getUpTimer>0;
 if(!p.move&&!p.guardHeld&&p.stunTimer<=0)p.root.lookAt(enemy.position.x,p.position.y,enemy.position.z);
 if(p.dashTimer>0&&!playerRecovering&&p.state!=='Hitstun'&&p.state!=='Blockstun'&&p.state!=='Knockdown'&&p.stunTimer<=0){
  const dashNext=p.position.clone().addScaledVector(p.dashDirection,dt*13);
  const fromEnemy=dashNext.clone().sub(enemy.position);fromEnemy.y=0;
  if(fromEnemy.length()<1.15){if(fromEnemy.lengthSq()<.001)fromEnemy.copy(p.dashDirection).negate();dashNext.copy(enemy.position).addScaledVector(fromEnemy.normalize(),1.15);}
  p.position.copy(dashNext);
  loader.play(p.asset,'Dash',{fade:.04,loop:false});
 }else if(!playerRecovering&&p.state!=='Hitstun'&&p.state!=='Blockstun'&&p.state!=='Knockdown'&&p.stunTimer<=0&&!p.move&&!p.guardHeld){
  const forward=new THREE.Vector3().subVectors(enemy.position,p.position);forward.y=0;forward.normalize();
  const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),forward).normalize();
  const move=right.multiplyScalar(axis.x).add(forward.clone().multiplyScalar(-axis.y));
  if(move.lengthSq()>0.001){move.normalize();p.position.addScaledVector(move,dt*5.2);loader.play(p.asset,axis.length()>.7?'Run':'Walk',{fade:.16});}
  else if(p.state!=='Guard')loader.play(p.asset,'Idle',{fade:.2});
 }
 if(!playerRecovering&&p.guardHeld&&!p.move&&p.stunTimer<=0)loader.play(p.asset,'Guard',{fade:.12});
 if(!p.move&&p.stunTimer<=0)p.root.lookAt(enemy.position.x,p.position.y,enemy.position.z);
 p.position.x=THREE.MathUtils.clamp(p.position.x,-18,18);p.position.z=THREE.MathUtils.clamp(p.position.z,-13,13);
 // Lightweight opponent decision layer; both characters still use the same combat command interface.
 const dist=p.position.distanceTo(enemy.position);
 if(!enemy.move&&enemy.state!=='Hitstun'&&enemy.state!=='Blockstun'&&enemy.state!=='Knockdown'&&enemy.state!=='GetUp'&&enemy.knockdownTimer<=0&&enemy.getUpTimer<=0&&enemy.stunTimer<=0){
  enemy.root.lookAt(p.position.x,enemy.position.y,p.position.z);
  enemy.aiClock=(enemy.aiClock||0)-dt;
  if(enemy.aiClock<=0){
   enemy.aiClock=rand(.22,.38);
   const punishWindow=p.state==='Recovery'||p.state==='Blockstun'||p.state==='GetUp';
   const lowPlayer=p.hp<320,lowEnemy=enemy.hp<320;
   const ready=name=>(enemy.cooldowns[name]||0)<=0&&enemy.ce>=CONFIG.moves[name].cost;
   const candidates=[];
   const add=(name,score,maxRange,minRange=0)=>{if(ready(name)&&dist<=maxRange&&dist>=minRange)candidates.push({name,score:score+(Math.random()-.5)*.12});};
   if(dist<=2.8)add('light',2.25+(punishWindow?.75:0)+(p.guardHeld?-.5:0),2.8);
   if(enemy.id==='gojo'){
    add('blue',1.25+(dist>3.2?.65:0)+(punishWindow?.35:0),10,2.2);
    add('red',1.1+(dist<5?.35:0)+(p.guardHeld?-.25:0),8,2.8);
    add('purple',.55+(p.hp<420?1.15:0)+(punishWindow?.5:0),15,5.5);
   }else{
    add('dismantle',1.35+(dist>4?.45:0)+(punishWindow?.35:0),9,2.4);
    add('cleave',1.65+(dist<3.5?.55:0)+(punishWindow?.55:0),3.2);
    add('fuga',.75+(p.hp<420?1.05:0)+(punishWindow?.45:0),13,4.5);
   }
   if(ready('domain')&&dist<13&&enemy.ce>=78&&((lowPlayer&&p.hp<500)||lowEnemy||punishWindow)){
    candidates.push({name:'domain',score:1.05+(lowPlayer?.55:0)+(punishWindow?.35:0)+(Math.random()-.5)*.08});
   }
   candidates.sort((a,b)=>b.score-a.score);
   const best=candidates[0];
   const aggression=enemy.hp<250?.82:.68;
   if(best&&Math.random()<aggression&&best.score>1.35)combat.request(enemy,best.name);
  }
  if(!enemy.move){
   enemy.aiGuardTimer=Math.max(0,(enemy.aiGuardTimer||0)-dt);
   if(enemy.aiGuardTimer===0)enemy.guardHeld=false;
   const incoming=p.move;
   const impactInFrames=incoming?incoming.def.startup-incoming.frame:Infinity;
   const threatRange=incoming?Math.min(incoming.def.range,incoming.projectile?12:7):0;
   const reactionWindow=enemy.hp<280?14:10;
   const telegraphed=incoming&&incoming.frame<=incoming.def.startup+incoming.def.active&&impactInFrames<=reactionWindow&&dist<threatRange;
   if(telegraphed&&!enemy.guardHeld){
    const guardChance=(enemy.id==='gojo' ? 0.68 : 0.54)+(enemy.hp<280?0.12:0);
    if(Math.random()<guardChance){enemy.guardHeld=true;enemy.aiGuardTimer=Math.max(.16,Math.max(0,impactInFrames)/60+.12);}
   }
   if(dist>3.4&&!enemy.guardHeld){const v=p.position.clone().sub(enemy.position).normalize();enemy.position.addScaledVector(v,dt*2.5);loader.play(enemy.asset,'Run',{fade:.2});}
   else if(enemy.guardHeld)loader.play(enemy.asset,'Guard',{fade:.12});
   else loader.play(enemy.asset,'Idle',{fade:.2});
   if(dist<2.1&&!enemy.guardHeld&&Math.random()<dt*.7){const away=enemy.position.clone().sub(p.position).normalize();enemy.position.addScaledVector(away,dt*1.2);}
   enemy.position.x=THREE.MathUtils.clamp(enemy.position.x,-18,18);enemy.position.z=THREE.MathUtils.clamp(enemy.position.z,-13,13);
  }
 }
 // Keep both fighters physically separated so movement and dash never stack the character rigs.
 const separation=enemy.position.clone().sub(p.position);separation.y=0;
 const separationDistance=separation.length(),minimumSpacing=1.28;
 if(separationDistance>0.001&&separationDistance<minimumSpacing){
  const correction=(minimumSpacing-separationDistance)*.5;
  separation.normalize();p.position.addScaledVector(separation,-correction);enemy.position.addScaledVector(separation,correction);
  p.position.x=THREE.MathUtils.clamp(p.position.x,-18,18);p.position.z=THREE.MathUtils.clamp(p.position.z,-13,13);
  enemy.position.x=THREE.MathUtils.clamp(enemy.position.x,-18,18);enemy.position.z=THREE.MathUtils.clamp(enemy.position.z,-13,13);
 }
 for(const action of input.consume()){
  if(action.type==='orbit'){cameraRig.orbit(action.dx,action.dy);continue;}
  if(action.type==='guard'){if(action.down&&!p.guardHeld)p.parryTimer=.16;p.guardHeld=!!action.down&&!playerRecovering;if(action.down&&!playerRecovering)audio.guard();else if(!action.down&&!p.move&&p.stunTimer<=0&&!playerRecovering)loader.play(p.asset,'Idle');}
  if(!action.down)continue;
  if(action.type==='light')combat.request(p,'light');
  if(action.type==='blue')combat.request(p,p.id==='gojo'?'blue':'dismantle');
  if(action.type==='red')combat.request(p,p.id==='gojo'?'red':'cleave');
  if(action.type==='ultimate')combat.request(p,p.id==='gojo'?'purple':'fuga');
  if(action.type==='domain')combat.request(p,'domain');
  if(action.type==='dash'&&!playerRecovering&&p.state!=='Hitstun'&&p.state!=='Blockstun'&&!p.move&&p.stunTimer<=0&&p.dashTimer<=0&&p.dashCooldown<=0&&!p.guardHeld){
   audio.dash();cameraRig.dashPulse();
   const forward=enemy.position.clone().sub(p.position);forward.y=0;forward.normalize();
   const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),forward);
   const dashDir=right.multiplyScalar(axis.x).add(forward.clone().multiplyScalar(-axis.y));
   if(dashDir.lengthSq()<.001)dashDir.copy(forward);
   p.dashDirection.copy(dashDir.normalize());p.dashTimer=.18;p.dashCooldown=.62;p.invulnerable=.18;
   loader.play(p.asset,'Dash',{fade:.04,loop:false});
  }
  if(action.type==='dismantle')combat.request(p,'dismantle');
  if(action.type==='clash')combat.clashTap(p);
  if(action.type==='cleave')combat.request(p,'cleave');
 }
}

function updateHud(){
 if(!combat)return;const gojoF=combat.fighters.find(f=>f.id==='gojo'),sukunaF=combat.fighters.find(f=>f.id==='sukuna');
 for(const [id,f] of [['gojo',gojoF],['sukuna',sukunaF]]){const current=f.hp/10,bar=document.querySelector('#'+id+'-hp'),ghost=document.querySelector('#'+id+'-hp-ghost');const previous=Number(bar.dataset.last||100);let trail=Number(ghost.dataset.value||100);if(current<previous-0.05){trail=Math.max(trail,previous);ghost.dataset.until=String(performance.now()+520);}else if(performance.now()>Number(ghost.dataset.until||0)){trail=Math.max(current,trail-.8);}ghost.dataset.value=String(trail);ghost.style.width=trail+'%';bar.style.width=current+'%';bar.dataset.last=String(current);}
 
 document.querySelector('#gojo-ce').style.width=gojoF.ce+'%';document.querySelector('#sukuna-ce').style.width=sukunaF.ce+'%';
 document.querySelector('#gojo-guard').style.width=gojoF.guard+'%';document.querySelector('#sukuna-guard').style.width=sukunaF.guard+'%';
 const player=combat.fighters[0];
 const dashButton=document.querySelector('[data-action="dash"]');dashButton.disabled=player.dashCooldown>0;dashButton.dataset.cooldown=player.dashCooldown>0?player.dashCooldown.toFixed(1):'';
 const abilityMap={blue:player.id==='gojo'?'blue':'dismantle',red:player.id==='gojo'?'red':'cleave',ultimate:player.id==='gojo'?'purple':'fuga',domain:'domain'};
 for(const [action,move] of Object.entries(abilityMap)){
  const button=document.querySelector('[data-action="'+action+'"]');if(!button)continue;
  const def=CONFIG.moves[move],remaining=player.cooldowns[move]||0,lowEnergy=player.ce<def.cost;
  button.disabled=remaining>0||lowEnergy;
  button.dataset.cooldown=remaining>0?remaining.toFixed(1):lowEnergy?'LOW CE':'';
 }
 const gojoStatus=document.querySelector('#gojo-status');if(gojoStatus)gojoStatus.textContent=gojoF.infinityCooldown>0?'INFINITY RECHARGING':gojoF.ce>=7?'INFINITY READY':'LOW CURSED ENERGY';
 const sukunaStatus=document.querySelector('#sukuna-status');if(sukunaStatus){const fugaCooldown=sukunaF.cooldowns.fuga||0;sukunaStatus.textContent=fugaCooldown>0?'FŪGA RECHARGING':sukunaF.ce>=40?'CURSED TECHNIQUE READY':'LOW CURSED ENERGY';}
 const clashMeter=document.querySelector('#clash-meter');if(combat.domainClash){const clash=combat.domainClash,total=clash.scoreA+clash.scoreB||1;clashMeter.classList.remove('hidden');document.querySelector('#clash-a-name').textContent=clash.a.id.toUpperCase();document.querySelector('#clash-b-name').textContent=clash.b.id.toUpperCase();document.querySelector('#clash-a-score').style.width=(clash.scoreA/total*100)+'%';document.querySelector('#clash-b-score').style.width=(clash.scoreB/total*100)+'%';}else clashMeter.classList.add('hidden');
 document.querySelector('#timer').textContent=Math.ceil(combat.time);document.querySelector('#round-label').textContent='ROUND 01';
 if(combat.domainClash){document.querySelector('#notice').textContent='DOMAIN CLASH · SPACE / TAP CLASH';document.querySelector('#notice').style.opacity='1';}
}
function animate(now){
 const rawDt=(now-last)/1000,dt=Math.min(rawDt,.1);last=now;
 perfWindow+=dt;perfFrameTime+=dt;perfFrames++;
 if(perfWindow>=1){
  const average=perfFrameTime/Math.max(1,perfFrames);
  const nextScale=THREE.MathUtils.clamp(adaptiveRenderScale+(average>.024?-.08:average<.017?.035:0),.78,1);
  if(Math.abs(nextScale-adaptiveRenderScale)>.025){adaptiveRenderScale=nextScale;resizeRenderer();}
  perfWindow=0;perfFrameTime=0;perfFrames=0;
 }
 domainEnvironment.update(dt);
 atmosphere.update(dt);
 stageImpacts.update(dt);
 if(started&&combat){
  simAccumulator=Math.min(simAccumulator+dt,.1);
  const step=CONFIG.combat.fixedStep;
  while(simAccumulator>=step){
   const frozen=combat.globalHitstop>0;
   if(!frozen)updatePlayer(step);
   combat.update(step);
   if(!frozen)for(const f of combat.fighters)f.asset.mixer.update(step);
   simAccumulator-=step;
   if(!started||combat.ended){simAccumulator=0;break;}
  }
  vfx.update(dt);cameraRig.update(dt,...combat.fighters.map(f=>f.root));
  updateHud();
 }else{simAccumulator=0;if(combat)for(const fighter of combat.fighters)fighter.asset.mixer.update(dt);vfx.update(dt);cameraRig.update(dt,{position:new THREE.Vector3(-3,0,0)},{position:new THREE.Vector3(3,0,0)});}
 renderer.render(scene,camera);
}
renderer.setAnimationLoop(animate);
document.querySelector('#start').addEventListener('click',async()=>{
 if(!combat)return;
 try{await audio.unlock();}catch(error){console.warn('Audio unlock failed; continuing without sound.',error);}
 started=true;document.querySelector('#loading').classList.add('hidden');
});
document.querySelector('#rematch').addEventListener('click',()=>{document.querySelector('#result').classList.add('hidden');vfx.clear();stageImpacts.clear();domainEnvironment.deactivate();cameraRig.cancelCinematic();cameraRig.orbitYaw=0;cameraRig.orbitPitch=.28;input.reset();combat=new CombatSystem(vfx,cameraRig,handleCombatEvent);combat.setFighters(selectedCharacter==='gojo'?gojoFighter:sukunaFighter,selectedCharacter==='gojo'?sukunaFighter:gojoFighter);for(let i=0;i<combat.fighters.length;i++){const f=combat.fighters[i];f.hp=1000;f.ce=100;f.guard=100;f.infinityCooldown=0;f.state='Neutral';f.move=null;f.frame=0;f.hitstop=0;f.cooldowns={};f.buffer=[];f.combo=0;f.comboTimer=0;f.invulnerable=0;f.stunTimer=0;f.knockdownTimer=0;f.getUpTimer=0;f.attackSequence=0;f.lightChainIndex=0;f.lightChainTimer=0;f.parryTimer=0;f.dashTimer=0;f.dashCooldown=0;f.dashDirection.set(0,0,0);f.guardHeld=false;f.root.position.set(i===0?-3:3,f.asset.meta?.groundOffset||0,0);f.root.rotation.y=i===0?Math.PI/2:-Math.PI/2;f.asset.currentAction=null;loader.play(f.asset,'Idle',{fade:.01});}document.querySelector('#notice').style.opacity='0';document.querySelector('#notice').dataset.state='';document.querySelector('#combo').style.opacity='0';started=true;});
function refreshCharacterControls(){
 const gojoButton=document.querySelector('#select-gojo'),sukunaButton=document.querySelector('#select-sukuna');
 if(!gojoButton||!sukunaButton)return;
 gojoButton.classList.toggle('selected',selectedCharacter==='gojo');sukunaButton.classList.toggle('selected',selectedCharacter==='sukuna');
 const blue=document.querySelector('[data-action="blue"]'),red=document.querySelector('[data-action="red"]');
 const ultimate=document.querySelector('[data-action="ultimate"]'),domain=document.querySelector('[data-action="domain"]');
 blue.textContent=selectedCharacter==='gojo'?'BLUE':'DISMANTLE';
 red.textContent=selectedCharacter==='gojo'?'RED':'CLEAVE';
 ultimate.textContent=selectedCharacter==='gojo'?'PURPLE':'FŪGA';
 domain.style.display='';
}
document.querySelector('#select-gojo').addEventListener('click',()=>{if(!started){selectedCharacter='gojo';if(combat)combat.setFighters(gojoFighter,sukunaFighter);refreshCharacterControls();}});
document.querySelector('#select-sukuna').addEventListener('click',()=>{if(!started){selectedCharacter='sukuna';if(combat)combat.setFighters(sukunaFighter,gojoFighter);refreshCharacterControls();}});
const audioToggle=document.querySelector('#audio-toggle');
audioToggle.addEventListener('click',()=>{audio.setEnabled(!audio.enabled);audioToggle.textContent=audio.enabled?'SOUND ON':'SOUND OFF';audioToggle.setAttribute('aria-pressed',String(audio.enabled));});
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();resizeRenderer();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.suspend();else{last=performance.now();simAccumulator=0;audio.resume();}});
loadAssets().catch(e=>{status.textContent='Error inicializando recursos 3D.';errors.textContent=e.message;});
