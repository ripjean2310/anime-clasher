import * as THREE from 'three';
import { CinematicRenderPipeline } from './CinematicRenderPipeline.js';
import { CONFIG } from './config.js';
import { AI_DIFFICULTY } from './AIDifficulty.js';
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
const maxDpr=matchMedia('(pointer: coarse)').matches ? 1.35 : 2;
let adaptiveRenderScale=1,perfWindow=0,perfFrameTime=0,perfFrames=0,renderPipeline=null;
function resizeRenderer(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,maxDpr)*adaptiveRenderScale);
 renderer.setSize(innerWidth,innerHeight,false);
 if(renderPipeline)renderPipeline.resize(innerWidth,innerHeight,renderer.getPixelRatio());
}
resizeRenderer();
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x090f20);scene.fog=new THREE.FogExp2(0x10182a,.018);
const camera=new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.1,180);camera.position.set(0,7,16);
renderPipeline=new CinematicRenderPipeline(renderer,scene,camera);
resizeRenderer();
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
let combat=null,gojo=null,sukuna=null,gojoFighter=null,sukunaFighter=null,started=false,paused=false,selectedCharacter='gojo',last=performance.now(),simAccumulator=0,hitstopVisual=0;
const status=document.querySelector('#load-status'),errors=document.querySelector('#asset-errors'),startBtn=document.querySelector('#start');
let comboHideTimer=null;

let aiDifficulty='standard';
async function loadAssets(){
 status.textContent='Cargando modelos 3D de personaje y escenario…';
 const results=await Promise.allSettled([
  loader.load(CONFIG.assets.gojo,'GOJO'),
  loader.load(CONFIG.assets.sukuna,'SUKUNA'),
  loader.load(CONFIG.assets.stage,'SHINJUKU ARENA',{requireRig:false,requiredClips:[]})
 ]);
 const failures=[];
 results.slice(0,2).forEach((r,i)=>{if(r.status==='rejected')failures.push((i===0?'Gojo':'Sukuna')+': '+r.reason.message);});
 if(results[2].status==='fulfilled'){scene.add(results[2].value.root);fallbackStage.visible=false;}
 else{fallbackStage.visible=true;}
 if(failures.length){
  errors.innerHTML='No se pudieron validar los assets de producción:<br>'+failures.map(x=>'• '+x).join('<br>')+
   '<br><br>Revisa los modelos, el esqueleto y los clips requeridos en ASSET_CONTRACT.md.';
  status.textContent='Faltan modelos riggeados o animaciones requeridas.';
  startBtn.textContent='MODELOS NECESARIOS';return;
 }
 gojo=results[0].value;sukuna=results[1].value;
 scene.add(gojo.root,sukuna.root);
 gojo.root.position.set(-3,gojo.meta.groundOffset||0,0);sukuna.root.position.set(3,sukuna.meta.groundOffset||0,0);
 gojo.root.rotation.y=Math.PI/2;sukuna.root.rotation.y=-Math.PI/2;
 gojoFighter=new Combatant('gojo',gojo,new THREE.Vector3(-3,0,0),'blue');
 sukunaFighter=new Combatant('sukuna',sukuna,new THREE.Vector3(3,0,0),'red');
 combat=new CombatSystem(vfx,cameraRig,handleCombatEvent);
 combat.setFighters(selectedCharacter==='gojo'?gojoFighter:sukunaFighter,selectedCharacter==='gojo'?sukunaFighter:gojoFighter);
 refreshCharacterControls();
 status.textContent='Modelos cargados. Sistema de combate preparado.';
 if(gojo.missing.length||sukuna.missing.length){
  errors.innerHTML='Clips base ausentes: '+[...gojo.missing.map(x=>'Gojo/'+x),...sukuna.missing.map(x=>'Sukuna/'+x)].join(', ');
 }
 startBtn.disabled=false;startBtn.textContent='ENTER THE BATTLE';
}
function handleCombatEvent(e){
 if(e.type==='moveStart')audio.playMove(e.fighter.id,e.moveName);
 if(e.type==='moveStart'&&e.moveName==='domain')domainEnvironment.activate(e.fighter.id);
 if(e.type==='moveEnd'&&e.moveName==='domain')domainEnvironment.deactivate();
 if(e.type==='moveInterrupted'&&e.moveName==='domain')domainEnvironment.deactivate();
 if(e.type==='roundEnd')domainEnvironment.deactivate();
 if(e.type==='moveInterrupted'||e.type==='roundEnd')cameraRig.cancelCinematic();
 if(e.type==='hit'&&e.guardBreak)audio.guardBreak();
 if(e.type==='hit')renderPipeline?.impact(e.guardBreak ? 0.92 : e.blocked ? 0.28 : 0.58,e.fighter.id==='gojo'?0x75dfff:0xff496b);
 if(e.type==='hit'){if(e.infinityBlock)audio.infinity();else audio.hit(e.moveName!=='light',e.blocked);if(!e.blocked)audio.voice(e.target.id,'hit');document.querySelector('#combo').textContent=e.infinityBlock?'INFINITY NULLIFIED':e.guardBreak?'GUARD BREAK':e.blocked?'BLOCKED':`${e.fighter.combo} HIT · ${Math.round(e.damage)} DMG`;document.querySelector('#combo').style.opacity='1';clearTimeout(comboHideTimer);comboHideTimer=setTimeout(()=>document.querySelector('#combo').style.opacity='0',700);}
 if(e.type==='roundEnd'){document.querySelector('#result-title').textContent=e.winner.id.toUpperCase()+' WINS';document.querySelector('#result').classList.remove('hidden');document.querySelector('#pause').classList.add('hidden');started=false;paused=false;}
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
  const profile=AI_DIFFICULTY[aiDifficulty];
  enemy.aiClock=(enemy.aiClock||0)-dt;
  if(enemy.aiClock<=0){
   enemy.aiClock=rand(profile.think[0],profile.think[1]);
   const punishWindow=p.state==='Recovery'||p.state==='Blockstun'||p.state==='GetUp';
   const targetCritical=p.hp<320,selfCritical=enemy.hp<320;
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
   }
   // Domains are costly finishers: use them for a vulnerable target, a punish,
   // or as a deliberate comeback option. The comeback case must score high
   // enough to survive the same move-selection threshold as other techniques.
   const domainReserve=enemy.id==='gojo'?7:0;
   if(ready('domain')&&dist<=CONFIG.moves.domain.range&&enemy.ce>=CONFIG.moves.domain.cost+domainReserve&&(targetCritical||selfCritical||punishWindow)){
    const domainScore=1.05+(targetCritical?.55:0)+(selfCritical?.45:0)+(punishWindow?.35:0);
    candidates.push({name:'domain',score:domainScore+(Math.random()-.5)*.08});
   }
   candidates.sort((a,b)=>b.score-a.score);
   const best=candidates[0];
   const aggression=profile.aggression+(enemy.hp<250?.12:0);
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
    const guardChance=profile.guard+(enemy.id==='gojo' ? 0.08 : 0)+(enemy.hp<280?0.12:0);
    if(Math.random()<guardChance){enemy.guardHeld=true;enemy.aiGuardTimer=Math.max(.16,Math.max(0,impactInFrames)/60+.12);}
   }
   if(dist>3.4&&!enemy.guardHeld){const v=p.position.clone().sub(enemy.position).normalize();enemy.position.addScaledVector(v,dt*profile.moveSpeed);loader.play(enemy.asset,'Run',{fade:.2});}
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
  if(action.type==='guard'){p.guardHeld=!!action.down&&!playerRecovering;if(action.down&&!playerRecovering)audio.guard();else if(!action.down&&!p.move&&p.stunTimer<=0&&!playerRecovering)loader.play(p.asset,'Idle');}
  if(!action.down)continue;
  if(action.type==='light')combat.request(p,'light');
  if(action.type==='blue')combat.request(p,p.id==='gojo'?'blue':'dismantle');
  if(action.type==='red')combat.request(p,p.id==='gojo'?'red':'cleave');
  if(action.type==='ultimate')combat.request(p,p.id==='gojo'?'purple':'domain');
  if(action.type==='domain'&&p.id==='gojo')combat.request(p,'domain');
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
 const abilityMap={blue:player.id==='gojo'?'blue':'dismantle',red:player.id==='gojo'?'red':'cleave',ultimate:player.id==='gojo'?'purple':'domain',domain:'domain'};
 for(const [action,move] of Object.entries(abilityMap)){
  const button=document.querySelector('[data-action="'+action+'"]');if(!button)continue;
  const def=CONFIG.moves[move],remaining=player.cooldowns[move]||0,lowEnergy=player.ce<def.cost;
  button.disabled=remaining>0||lowEnergy;
  button.dataset.cooldown=remaining>0?remaining.toFixed(1):lowEnergy?'LOW CE':'';
 }
 const gojoStatus=document.querySelector('#gojo-status');if(gojoStatus)gojoStatus.textContent=gojoF.infinityCooldown>0?'INFINITY RECHARGING':gojoF.ce>=7?'INFINITY READY':'LOW CURSED ENERGY';
 document.querySelector('#timer').textContent=Math.ceil(combat.time);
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
 if(!paused){domainEnvironment.update(dt);atmosphere.update(dt);}
 if(started&&!paused&&combat){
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
 }else if(!paused){simAccumulator=0;if(combat)for(const fighter of combat.fighters)fighter.asset.mixer.update(dt);vfx.update(dt);cameraRig.update(dt,{position:new THREE.Vector3(-3,0,0)},{position:new THREE.Vector3(3,0,0)});}
 if(renderPipeline)renderPipeline.render(dt);else renderer.render(scene,camera);
}
renderer.setAnimationLoop(animate);
document.querySelector('#start').addEventListener('click',async()=>{
 if(!combat)return;
 try{await audio.unlock();}catch(error){console.warn('Audio unlock failed; continuing without sound.',error);}
 started=true;document.querySelector('#loading').classList.add('hidden');
});
document.querySelector('#rematch').addEventListener('click',()=>location.reload());
function setPaused(next){
 if(!started||!combat||combat.ended)return;
 paused=!!next;
 document.querySelector('#pause').classList.toggle('hidden',!paused);
 simAccumulator=0;last=performance.now();
 if(paused)audio.suspend();else audio.resume();
}
document.querySelector('#resume').addEventListener('click',()=>setPaused(false));
window.addEventListener('keydown',event=>{
 if(event.repeat)return;
 const key=event.key.toLowerCase();
 if(key==='escape'||key==='p'){
  event.preventDefault();
  if(started)setPaused(!paused);
 }
});
function refreshCharacterControls(){
 const gojoButton=document.querySelector('#select-gojo'),sukunaButton=document.querySelector('#select-sukuna');
 if(!gojoButton||!sukunaButton)return;
 gojoButton.classList.toggle('selected',selectedCharacter==='gojo');sukunaButton.classList.toggle('selected',selectedCharacter==='sukuna');
 const blue=document.querySelector('[data-action="blue"]'),red=document.querySelector('[data-action="red"]');
 const ultimate=document.querySelector('[data-action="ultimate"]'),domain=document.querySelector('[data-action="domain"]');
 blue.textContent=selectedCharacter==='gojo'?'BLUE':'DISMANTLE';
 red.textContent=selectedCharacter==='gojo'?'RED':'CLEAVE';
 ultimate.textContent=selectedCharacter==='gojo'?'PURPLE':'DOMAIN';
 domain.style.display=selectedCharacter==='gojo'?'':'none';
}
document.querySelector('#difficulty').addEventListener('change',event=>{if(!started&&AI_DIFFICULTY[event.target.value])aiDifficulty=event.target.value;});
document.querySelector('#select-gojo').addEventListener('click',()=>{if(!started){selectedCharacter='gojo';if(combat)combat.setFighters(gojoFighter,sukunaFighter);refreshCharacterControls();}});
document.querySelector('#select-sukuna').addEventListener('click',()=>{if(!started){selectedCharacter='sukuna';if(combat)combat.setFighters(sukunaFighter,gojoFighter);refreshCharacterControls();}});
const audioToggle=document.querySelector('#audio-toggle');
audioToggle.addEventListener('click',()=>{audio.setEnabled(!audio.enabled);audioToggle.textContent=audio.enabled?'SOUND ON':'SOUND OFF';audioToggle.setAttribute('aria-pressed',String(audio.enabled));});
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();resizeRenderer();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.suspend();else{last=performance.now();simAccumulator=0;if(!paused)audio.resume();}});
loadAssets().catch(e=>{status.textContent='Error inicializando recursos 3D.';errors.textContent=e.message;});
