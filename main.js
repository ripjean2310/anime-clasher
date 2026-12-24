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
function rand(a,b){return a+Math.random()*(b-a);}
const cameraRig=new CameraRig(camera,new THREE.Vector3());
const vfx=new VFXSystem(scene);
const input=new InputController(canvas);
const audio=new AudioSystem();
const loader=new CharacterLoader();
let combat=null,gojo=null,sukuna=null,gojoFighter=null,sukunaFighter=null,started=false,selectedCharacter='gojo',last=performance.now(),simAccumulator=0,hitstopVisual=0;
const status=document.querySelector('#load-status'),errors=document.querySelector('#asset-errors'),startBtn=document.querySelector('#start');
let comboHideTimer=null;

function createPlaceholderAsset(id){
 const root=new THREE.Group();root.name=id.toUpperCase()+'_PLACEHOLDER';
 const blue=id==='gojo',skin=blue?0x7ebeff:0x9c293b,accent=blue?0xe6f5ff:0xffb08a;
 const mat=new THREE.MeshStandardMaterial({color:skin,roughness:.48,metalness:.08});
 const trim=new THREE.MeshStandardMaterial({color:accent,roughness:.32,metalness:.18,emissive:accent,emissiveIntensity:.12});
 const dark=new THREE.MeshStandardMaterial({color:blue?0x182b50:0x23141b,roughness:.72});
 const add=(geo,material,pos,parent=root)=>{const m=new THREE.Mesh(geo,material);m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
 add(new THREE.CylinderGeometry(.42,.34,.92,12),mat,[0,1.12,0]);
 add(new THREE.SphereGeometry(.29,16,12),trim,[0,1.82,0]);
 add(new THREE.CylinderGeometry(.22,.25,.62,10),dark,[0,.38,0]);
 for(const side of [-1,1]){
  add(new THREE.CapsuleGeometry(.105,.56,4,8),mat,[side*.48,1.15,0]);
  add(new THREE.CapsuleGeometry(.13,.62,4,8),dark,[side*.2,.02,0]);
  add(new THREE.SphereGeometry(.12,10,8),trim,[side*.48,.78,0]);
 }
 const aura=new THREE.Mesh(new THREE.TorusGeometry(.78,.025,6,40),trim);aura.rotation.x=Math.PI/2;aura.position.y=.08;root.add(aura);
 const socket=new THREE.Object3D();socket.name='Socket_Hand_R';socket.position.set(.5,1.35,0);root.add(socket);
 const center=new THREE.Object3D();center.name='Socket_FX_Center';center.position.set(0,1.25,0);root.add(center);
 const names=['Idle','Walk','Run','Dash','Guard','HitLight','HitHeavy','Knockdown','GetUp','AttackLight_01','AttackLight_02','AttackLight_03','Skill_Blue','Skill_Red','Skill_Purple','Skill_Dismantle','Skill_Cleave','Domain_Activate','Domain_Loop','Victory','Finisher'];
 const mixer=new THREE.AnimationMixer(root),actions=new Map();
 for(const name of names){
  const clip=new THREE.AnimationClip(name,1,[new THREE.NumberKeyframeTrack('.rotation[y]',[0,.5,1],[0,name==='Idle'?0:.18,0])]);
  actions.set(name,mixer.clipAction(clip));
 }
 const box=new THREE.Box3().setFromObject(root);
 return {root,mixer,actions,clips:new Map(),missing:[],sockets:{Socket_Hand_R:socket,Socket_FX_Center:center},meta:{groundOffset:-box.min.y,placeholder:true}};
}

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
 gojo=results[0].status==='fulfilled'?results[0].value:createPlaceholderAsset('gojo');
 sukuna=results[1].status==='fulfilled'?results[1].value:createPlaceholderAsset('sukuna');
 if(results[0].status==='rejected')failures.push('Gojo placeholder activo: '+results[0].reason.message);
 if(results[1].status==='rejected')failures.push('Sukuna placeholder activo: '+results[1].reason.message);
 scene.add(gojo.root,sukuna.root);
 gojo.root.position.set(-3,gojo.meta.groundOffset||0,0);sukuna.root.position.set(3,sukuna.meta.groundOffset||0,0);
 gojo.root.rotation.y=Math.PI/2;sukuna.root.rotation.y=-Math.PI/2;
 gojoFighter=new Combatant('gojo',gojo,new THREE.Vector3(-3,gojo.meta.groundOffset||0,0),'blue');
 sukunaFighter=new Combatant('sukuna',sukuna,new THREE.Vector3(3,sukuna.meta.groundOffset||0,0),'red');
 combat=new CombatSystem(vfx,cameraRig,handleCombatEvent);
 combat.setFighters(selectedCharacter==='gojo'?gojoFighter:sukunaFighter,selectedCharacter==='gojo'?sukunaFighter:gojoFighter);
 refreshCharacterControls();
 status.textContent=failures.length?'Combate listo · RIGS PROVISIONALES':'Modelos cargados. Sistema de combate preparado.';
 if(failures.length){errors.innerHTML=failures.join('<br>')+'<br><br>El combate ya puede iniciarse con maniquíes provisionales.';}
 if(gojo.missing.length||sukuna.missing.length){
  errors.innerHTML='Clips base ausentes: '+[...gojo.missing.map(x=>'Gojo/'+x),...sukuna.missing.map(x=>'Sukuna/'+x)].join(', ');
 }
 startBtn.disabled=false;startBtn.textContent='ENTER THE BATTLE';
}
function handleCombatEvent(e){
 if(e.type==='moveStart')audio.playMove(e.fighter.id,e.moveName);
 if(e.type==='moveStart'&&e.moveName==='domain')domainEnvironment.activate(e.fighter.id);
 if(e.type==='domainClashStart'){document.querySelector('#notice').textContent='DOMAIN CLASH · MASH SPACE';document.querySelector('#notice').style.opacity='1';}
 if(e.type==='domainClashEnd'){domainEnvironment.activate(e.winner.id);document.querySelector('#notice').textContent=e.winner.id.toUpperCase()+' DOMAIN PREVAILS';setTimeout(()=>document.querySelector('#notice').style.opacity='0',1500);}
 if(e.type==='moveEnd'&&e.moveName==='domain')domainEnvironment.deactivate();
 if(e.type==='moveInterrupted'&&e.moveName==='domain')domainEnvironment.deactivate();
 if(e.type==='roundEnd')domainEnvironment.deactivate();
 if(e.type==='moveInterrupted'||e.type==='roundEnd')cameraRig.cancelCinematic();
 if(e.type==='hit'&&e.guardBreak)audio.guardBreak();
 if(e.type==='hit'){if(e.infinityBlock)audio.infinity();else audio.hit(e.moveName!=='light',e.blocked);if(!e.blocked)audio.voice(e.target.id,'hit');document.querySelector('#combo').textContent=e.infinityBlock?'INFINITY NULLIFIED':e.guardBreak?'GUARD BREAK':e.blocked?'BLOCKED':`${e.fighter.combo} HIT · ${Math.round(e.damage)} DMG`;document.querySelector('#combo').style.opacity='1';clearTimeout(comboHideTimer);comboHideTimer=setTimeout(()=>document.querySelector('#combo').style.opacity='0',700);}
 if(e.type==='roundEnd'){document.querySelector('#result-title').textContent=e.winner.id.toUpperCase()+' WINS';document.querySelector('#result').classList.remove('hidden');started=false;}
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
   audio.dash();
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
 document.querySelector('#gojo-hp').style.width=(gojoF.hp/10)+'%';document.querySelector('#sukuna-hp').style.width=(sukunaF.hp/10)+'%';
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
 document.querySelector('#timer').textContent=Math.ceil(combat.time);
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
document.querySelector('#rematch').addEventListener('click',()=>{document.querySelector('#result').classList.add('hidden');combat=new CombatSystem(vfx,cameraRig,handleCombatEvent);combat.setFighters(selectedCharacter==='gojo'?gojoFighter:sukunaFighter,selectedCharacter==='gojo'?sukunaFighter:gojoFighter);for(const f of combat.fighters){f.hp=1000;f.ce=100;f.guard=100;f.state='Neutral';f.move=null;f.cooldowns={};f.buffer=[];f.stunTimer=0;f.knockdownTimer=0;f.getUpTimer=0;f.invulnerable=0;f.parryTimer=0;f.domainClash=null;f.root.position.set(f.id===combat.fighters[0].id?-3:3,f.asset.meta?.groundOffset||0,0);}started=true;});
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
