import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';

const canvas=document.querySelector('#scene');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.setSize(innerWidth,innerHeight);
renderer.xr.enabled=true;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x8dbbd0);scene.fog=new THREE.Fog(0x8dbbd0,35,110);
const rig=new THREE.Group();scene.add(rig);const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.1,150);camera.position.set(0,1.65,0);rig.add(camera);rig.position.set(0,0,9);
scene.add(new THREE.HemisphereLight(0xc9e8ff,0x263322,2));
const sun=new THREE.DirectionalLight(0xffe5c0,2.2);sun.position.set(-12,22,10);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
const mat=(color,roughness=.8)=>new THREE.MeshStandardMaterial({color,roughness});
const ground=new THREE.Mesh(new THREE.CircleGeometry(48,64),mat(0x426b45));ground.rotation.x=-Math.PI/2;ground.position.y=-.12;ground.receiveShadow=true;scene.add(ground);
const beach=new THREE.Mesh(new THREE.RingGeometry(37,48,64),mat(0xc7b37c));beach.rotation.x=-Math.PI/2;beach.position.y=-.1;scene.add(beach);
const water=new THREE.Mesh(new THREE.CircleGeometry(100,64),new THREE.MeshStandardMaterial({color:0x267b9d,roughness:.28,metalness:.15}));water.rotation.x=-Math.PI/2;water.position.y=-.5;scene.add(water);
const island=new THREE.Mesh(new THREE.ConeGeometry(24,10,8),mat(0x536b45));island.position.y=-4;island.scale.set(1,.8,1);scene.add(island);
function tree(x,z,s=1){const g=new THREE.Group();const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18*s,.28*s,2*s,7),mat(0x60432b));trunk.position.y=s;trunk.castShadow=true;g.add(trunk);for(let i=0;i<3;i++){const crown=new THREE.Mesh(new THREE.ConeGeometry((1.25-i*.18)*s,2.2*s,7),mat(i%2?0x285c3a:0x34734a));crown.position.y=(2+i*.7)*s;crown.castShadow=true;g.add(crown)}g.position.set(x,0,z);scene.add(g)}
for(let i=0;i<38;i++){const a=i/38*Math.PI*2,r=18+(i%5)*2.1;tree(Math.cos(a)*r,Math.sin(a)*r,.7+(i%4)*.12)}
// Training ruins
for(let i=0;i<8;i++){const p=new THREE.Mesh(new THREE.BoxGeometry(1.3,3+(i%3),1.2),mat(0x777b79));p.position.set(Math.cos(i*Math.PI/4)*8,1.5,Math.sin(i*Math.PI/4)*8);p.rotation.y=i*.4;p.castShadow=true;scene.add(p)}
const platform=new THREE.Mesh(new THREE.CylinderGeometry(4.2,4.6,.5,32),mat(0x303b50));platform.position.y=.1;platform.receiveShadow=true;scene.add(platform);
const crystalMat=new THREE.MeshStandardMaterial({color:0x55cfff,emissive:0x168dff,emissiveIntensity:1.4,roughness:.2});

const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.8),crystalMat);crystal.position.set(0,2,0);crystal.castShadow=true;scene.add(crystal);

// Zona de entrenamiento: objetivos con puntos de vida y respuesta a impactos.
const dummies=[];
function makeDummy(x,z){
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.75,4,8),mat(0x34445b));
  body.position.y=.82;body.castShadow=true;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.27,12,10),mat(0x8799aa));
  head.position.y=1.55;head.castShadow=true;g.add(head);
  const core=new THREE.Mesh(new THREE.SphereGeometry(.19,12,10),new THREE.MeshStandardMaterial({color:0xffa34d,emissive:0xff5a12,emissiveIntensity:1.1}));
  core.position.set(0,1.02,.34);g.add(core);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.48,.035,6,20),new THREE.MeshBasicMaterial({color:0xffbd72}));
  ring.position.y=.95;g.add(ring);
  g.position.set(x,0,z);g.userData={hp:3,body,head,core,ring,alive:true,respawning:false};
  scene.add(g);dummies.push(g);
}
makeDummy(0,-10);makeDummy(-4,-8);makeDummy(4,-8);

const projectiles=[],impacts=[];
function launchProjectile(controller){
  const origin=new THREE.Vector3();controller.getWorldPosition(origin);
  const direction=new THREE.Vector3(0,0,-1).applyQuaternion(controller.getWorldQuaternion(new THREE.Quaternion())).normalize();
  const color=spellColors[activeSpell]||0x66ddff;
  const radius=activeSpell==='purple'?.28:.16;
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(radius,16,12),new THREE.MeshBasicMaterial({color}));
  mesh.position.copy(origin).addScaledVector(direction,.3);scene.add(mesh);
  const glow=new THREE.PointLight(color,2,3);mesh.add(glow);
  const trail=new THREE.Mesh(new THREE.SphereGeometry(radius*1.7,10,8),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.22}));mesh.add(trail);
  projectiles.push({mesh,direction,speed:activeSpell==='purple'?25:18,life:3,color,spell:activeSpell});
  const source=renderer.xr.getSession()?.inputSources.find(s=>s.handedness=== (controller===controller1?'left':'right'));
  const actuator=source?.gamepad?.hapticActuators?.[0];
  if(actuator?.pulse)actuator.pulse(.25,45);
}
function impactAt(position,color){
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.22,.045,6,24),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95}));
  ring.position.copy(position);ring.lookAt(camera.position);scene.add(ring);impacts.push({mesh:ring,life:.45});
}

let activeSpell='blue',bookTab='powers',bookOpen=false,voiceOn=false;
const spellColors={blue:0x168cff,red:0xff2e4d,purple:0xb24aff,infinity:0x66eaff,void:0x745cff,shadows:0x30284f};
let effect=null;
function castSpell(name){activeSpell=name;document.querySelector('#spell-name').textContent=({blue:'LAPSE BLUE',red:'REVERSAL RED',purple:'HOLLOW PURPLE',infinity:'INFINITY'})[name]||name.toUpperCase();const color=spellColors[name]||0x66ddff;crystalMat.color.setHex(color);crystalMat.emissive.setHex(color);crystal.scale.setScalar(name==='purple'?1.8:1);if(effect)scene.remove(effect);effect=new THREE.Group();scene.add(effect);for(let i=0;i<18;i++){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.12+Math.random()*.16,1),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9}));const a=Math.random()*Math.PI*2,r=.8+Math.random()*2;m.position.set(Math.cos(a)*r,1+Math.random()*2,Math.sin(a)*r);effect.add(m)}setTimeout(()=>{if(effect){scene.remove(effect);effect=null}},1800)}
document.querySelectorAll('[data-spell]').forEach(b=>b.addEventListener('click',()=>castSpell(b.dataset.spell)));
const book=document.querySelector('#book');
function renderBook(){const items=bookTab==='powers'?[['Lapse Blue','blue'],['Reversal Red','red'],['Hollow Purple','purple'],['Infinity','infinity'],['Unlimited Void','void'],['Shadow Army','shadows']]:[['Katana','katana'],['Dagas gemelas','daggers'],['Inverted Spear','spear'],['Playful Cloud','staff'],['Split Soul Katana','soulblade'],['Yuta: Katana','yutakatana']];document.querySelector('#book-content').innerHTML='';for(const [label,id] of items){const b=document.createElement('button');b.textContent=label;b.addEventListener('click',()=>{if(spellColors[id])castSpell(id);else document.querySelector('#spell-name').textContent=label.toUpperCase()+' · SELECCIONADO'});document.querySelector('#book-content').append(b)}}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{bookTab=b.dataset.tab;document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('chosen',x===b));renderBook()}));renderBook();
function toggleBook(v){bookOpen=v;book.classList.toggle('hidden',!v)}document.querySelector('#book-toggle').addEventListener('click',()=>toggleBook(!bookOpen));document.querySelector('#book-close').addEventListener('click',()=>toggleBook(false));
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;let recognition=null;
function setVoiceStatus(t){document.querySelector('#voice-status').textContent='VOZ: '+t}
if(SpeechRecognition){recognition=new SpeechRecognition();recognition.lang='es-ES';recognition.continuous=true;recognition.interimResults=false;recognition.onresult=e=>{const t=e.results[e.results.length-1][0].transcript.toLowerCase();if(t.includes('hollow purple')||t.includes('púrpura'))castSpell('purple');else if(t.includes('blue')||t.includes('azul'))castSpell('blue');else if(t.includes('red')||t.includes('rojo'))castSpell('red');else if(t.includes('infinity')||t.includes('infinito'))castSpell('infinity');else if(t.includes('libro'))toggleBook(true)};recognition.onerror=()=>setVoiceStatus('ERROR / NO DISPONIBLE');recognition.onend=()=>{if(voiceOn){try{recognition.start()}catch(e){}}};}
document.querySelector('#voice-toggle').addEventListener('click',()=>{if(!recognition){setVoiceStatus('NO COMPATIBLE EN ESTE NAVEGADOR');return}voiceOn=!voiceOn;if(voiceOn){try{recognition.start();setVoiceStatus('ESCUCHANDO')}catch(e){setVoiceStatus('PERMISO PENDIENTE')}}else{recognition.stop();setVoiceStatus('INACTIVA')}document.querySelector('#voice-toggle').textContent=voiceOn?'DETENER MICRÓFONO':'ACTIVAR MICRÓFONO'});
document.querySelector('#enter-vr').addEventListener('click',async()=>{try{if(!navigator.xr){alert('WebXR no está disponible. Abre esto en Meta Quest Browser por HTTPS.');return}const ok=await navigator.xr.isSessionSupported('immersive-vr');if(!ok){alert('Este navegador no ofrece immersive-vr en este momento.');return}const button=VRButton.createButton(renderer,{optionalFeatures:['local-floor','bounded-floor','hand-tracking']});button.style.display='none';document.body.append(button);button.click();document.body.classList.add('in-vr');document.querySelector('#mode').textContent='MODO: VR'}catch(e){alert('No se pudo iniciar VR: '+e.message)}});
document.querySelector('#start-desktop').addEventListener('click',()=>document.querySelector('#intro').style.display='none');
const controller1=renderer.xr.getController(0),controller2=renderer.xr.getController(1);rig.add(controller1,controller2);
function ray(c){const geo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,0),new THREE.Vector3(0,0,-8)]);const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0x9deaff,transparent:true,opacity:.7}));c.add(line)}ray(controller1);ray(controller2);

// Menú holográfico dentro del visor: apunta y pulsa el gatillo para elegir un poder.
const spellMenu=new THREE.Group();camera.add(spellMenu);spellMenu.position.set(0,-.58,-2.25);
const menuBack=new THREE.Mesh(new THREE.PlaneGeometry(2.35,.48),new THREE.MeshBasicMaterial({color:0x071326,transparent:true,opacity:.82,side:THREE.DoubleSide}));
spellMenu.add(menuBack);
const spellButtons=[];
function makeMenuButton(id,label,color,x){
  const cnv=document.createElement('canvas');cnv.width=256;cnv.height=96;
  const ctx=cnv.getContext('2d');ctx.fillStyle='#102b46';ctx.fillRect(3,3,250,90);
  ctx.strokeStyle='#7bdfff';ctx.lineWidth=5;ctx.strokeRect(3,3,250,90);
  ctx.fillStyle='#ffffff';ctx.font='bold 29px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,128,49);
  const tex=new THREE.CanvasTexture(cnv);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.52,.25),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide}));
  m.position.set(x,0,.012);m.userData.spell=id;spellMenu.add(m);spellButtons.push(m);
}
makeMenuButton('blue','BLUE',0x168cff,-.87);
makeMenuButton('red','RED',0xff2e4d,-.29);
makeMenuButton('purple','PURPLE',0xb24aff,.29);
makeMenuButton('infinity','INFINITY',0x66eaff,.87);
const controllerRaycaster=new THREE.Raycaster();
function controllerAction(controller){
  controller.updateMatrixWorld(true);
  const origin=new THREE.Vector3();controller.getWorldPosition(origin);
  const direction=new THREE.Vector3(0,0,-1).applyQuaternion(controller.getWorldQuaternion(new THREE.Quaternion())).normalize();
  controllerRaycaster.set(origin,direction);
  const hit=controllerRaycaster.intersectObjects(spellButtons,false)[0];
  if(hit){castSpell(hit.object.userData.spell);return}
  launchProjectile(controller);
}
controller1.addEventListener('selectstart',()=>controllerAction(controller1));
controller2.addEventListener('selectstart',()=>controllerAction(controller2));
// Locomoción: joystick izquierdo para caminar, derecho para girar; WASD en vista 3D.
const keys={};addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true});addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
let turnReady=true;
function moveRig(dt){
  const session=renderer.xr.getSession();
  let forward=0,strafe=0,turn=0;
  if(session){
    for(const source of session.inputSources){
      if(!source.gamepad)continue;
      // En el mapeo WebXR xr-standard: 0/1 = touchpad, 2/3 = joystick.
      // Si el mando solo expone dos ejes, usamos 0/1 como alternativa.
      const a=source.gamepad.axes;
      const ix=a.length>=4?2:0, iy=a.length>=4?3:1;
      const rawX=a[ix]||0, rawY=a[iy]||0;
      const x=Math.abs(rawX)<0.16?0:rawX;
      const y=Math.abs(rawY)<0.16?0:rawY;
      if(source.handedness==='left'){strafe=x;forward=y}
      if(source.handedness==='right')turn=x;
    }
  }else{
    forward=(keys.w||keys.arrowup?-1:0)+(keys.s||keys.arrowdown?1:0);
    strafe=(keys.d||keys.arrowright?1:0)+(keys.a||keys.arrowleft?-1:0);
    turn=(keys.q?-1:0)+(keys.e?1:0);
  }
  const direction=new THREE.Vector3();const viewCamera=renderer.xr.isPresenting?renderer.xr.getCamera(camera):camera;viewCamera.getWorldDirection(direction);direction.y=0;direction.normalize();
  const right=new THREE.Vector3().crossVectors(direction,new THREE.Vector3(0,1,0)).normalize();
  const speed=session?4.0:6.0;
  rig.position.addScaledVector(direction,-forward*speed*dt);
  rig.position.addScaledVector(right,strafe*speed*dt);
  const radius=Math.hypot(rig.position.x,rig.position.z);
  if(radius>43){rig.position.x*=43/radius;rig.position.z*=43/radius}
  if(Math.abs(turn)>.72&&turnReady){rig.rotation.y-=Math.sign(turn)*Math.PI/6;turnReady=false;setTimeout(()=>turnReady=true,260)}
}
let last=0;renderer.setAnimationLoop((t)=>{const dt=Math.min((t-last)/1000,.05);last=t;moveRig(dt);spellMenu.visible=renderer.xr.isPresenting;crystal.rotation.y+=dt*.8;crystal.position.y=2+Math.sin(t*.0015)*.18;
  for(let i=projectiles.length-1;i>=0;i--){
    const p=projectiles[i];p.mesh.position.addScaledVector(p.direction,p.speed*dt);p.life-=dt;
    let hitTarget=null;
    for(const d of dummies){if(d.userData.alive&&p.mesh.position.distanceTo(d.position.clone().add(new THREE.Vector3(0,1,0)))<.72){hitTarget=d;break}}
    if(hitTarget){
      const u=hitTarget.userData;u.hp--;u.core.material.emissiveIntensity=2.8;u.body.material.color.setHex(0x8a4050);impactAt(p.mesh.position,p.color);
      if(u.hp<=0&&!u.respawning){u.alive=false;u.respawning=true;hitTarget.visible=false;setTimeout(()=>{u.hp=3;u.alive=true;u.respawning=false;u.body.material.color.setHex(0x34445b);u.core.material.emissiveIntensity=1.1;hitTarget.visible=true},2500)}
      else setTimeout(()=>{u.core.material.emissiveIntensity=1.1;u.body.material.color.setHex(0x34445b)},180);
      scene.remove(p.mesh);projectiles.splice(i,1);continue;
    }
    if(p.life<=0){scene.remove(p.mesh);projectiles.splice(i,1)}
  }
  for(let i=impacts.length-1;i>=0;i--){const v=impacts[i];v.life-=dt;v.mesh.scale.multiplyScalar(1+dt*3);v.mesh.material.opacity=Math.max(0,v.life/.45);if(v.life<=0){scene.remove(v.mesh);impacts.splice(i,1)}}
  if(effect){effect.rotation.y+=dt*1.6;effect.children.forEach((m,i)=>{m.position.y+=Math.sin(t*.002+i)*dt*.25})}
  renderer.render(scene,camera)});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
