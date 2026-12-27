import * as THREE from 'three';

const vertex = `
varying vec2 vUv;
void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`;
const blueFragment = `
uniform float uTime; uniform float uStrength; varying vec2 vUv;
void main(){
 vec2 p=vUv-.5; float r=length(p); float a=atan(p.y,p.x);
 float swirl=sin(a*9.0-r*42.0-uTime*7.0);
 float core=1.0-smoothstep(.015,.28,r);
 float ring=exp(-abs(r-(.22+.018*sin(uTime*3.0)))*62.0);
 float filaments=pow(max(0.0,sin(a*13.0+uTime*4.0+r*22.0)),9.0)*smoothstep(.48,.12,r);
 vec3 col=mix(vec3(.015,.08,.34),vec3(.28,.88,1.0),clamp(core+ring*.8+filaments*.45,0.0,1.0));
 float alpha=clamp(core*.85+ring*.85+filaments*.55+max(0.0,swirl)*.12,0.0,1.0)*uStrength;
 gl_FragColor=vec4(col,alpha);
}`;
const redFragment = `
uniform float uTime; uniform float uStrength; varying vec2 vUv;
void main(){
 vec2 p=vUv-.5; float r=length(p); float a=atan(p.y,p.x);
 float shell=exp(-abs(r-(.34+.025*sin(uTime*8.0)))*48.0);
 float core=1.0-smoothstep(.0,.24,r);
 float arcs=pow(max(0.0,sin(a*12.0+uTime*3.0)),16.0)*smoothstep(.52,.16,r);
 vec3 c=mix(vec3(.28,.005,.025),vec3(1.0,.42,.19),clamp(core+shell+arcs,0.0,1.0));
 gl_FragColor=vec4(c,clamp(core*.8+shell+arcs*.75,0.0,1.0)*uStrength);
}`;
const purpleFragment = `
uniform float uTime; uniform float uStrength; varying vec2 vUv;
void main(){
 vec2 p=vUv-.5; float r=length(p);
 float band=exp(-abs(p.x+.12*sin(p.y*12.0+uTime*3.0))*42.0)*smoothstep(.52,.06,abs(p.y));
 float core=1.0-smoothstep(.015,.29,r);
 float split=smoothstep(-.04,.04,p.x+.035*sin(p.y*18.0-uTime*2.0));
 vec3 c=mix(vec3(.08,.42,1.0),vec3(.72,.16,1.0),split);
 c=mix(c,vec3(1.0,.94,1.0),core*.82);
 gl_FragColor=vec4(c,clamp(core*.92+band*.55,0.0,1.0)*uStrength);
}`;
function shaderMaterial(fragment){return new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uTime:{value:0},uStrength:{value:1}},blending:THREE.AdditiveBlending});}
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
function additive(color,opacity=1){return new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});}

export class VFXSystem{
 constructor(scene){
  this.scene=scene;this.effects=[];this.maxEffects=20;this.particlePool=[];this.maxPooledParticles=18;
  this.blue=shaderMaterial(blueFragment);this.red=shaderMaterial(redFragment);this.purple=shaderMaterial(purpleFragment);
  this.sharedSphere=new THREE.SphereGeometry(1,24,16);
 }
 addMesh(group,geometry,material,position=V(),rotation=V()){
  const mesh=new THREE.Mesh(geometry,material);mesh.position.copy(position);mesh.rotation.set(rotation.x,rotation.y,rotation.z);group.add(mesh);return mesh;
 }
 addParticles(group,color,count=36,spread=1.2,speed=2.5){
  const positions=new Float32Array(count*3),velocities=[];
  for(let i=0;i<count;i++){
   const d=V(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();
   const radius=.18+Math.random()*spread;
   positions[i*3]=d.x*radius;positions[i*3+1]=d.y*radius;positions[i*3+2]=d.z*radius;
   velocities.push(d.multiplyScalar(speed*(.45+Math.random())));
  }
  const poolKey=count+':'+color;
  const pooledIndex=this.particlePool.findIndex(item=>item.key===poolKey);
  let points;
  if(pooledIndex>=0){
   points=this.particlePool.splice(pooledIndex,1)[0].points;
   points.geometry.attributes.position.array.set(positions);
   points.geometry.attributes.position.needsUpdate=true;
   points.material.opacity=.95;points.visible=true;
  }else{
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
   const mat=new THREE.PointsMaterial({color,size:.075,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true});
   points=new THREE.Points(geo,mat);
  }
  points.userData.poolKey=poolKey;group.add(points);
  return {points,velocities,initial:positions.slice()};
 }
 spawn(type,position,direction=V(0,0,1)){
  const group=new THREE.Group();group.position.copy(position);
  const dir=direction.clone().normalize();
  if(['blue','red','purple','dismantle','cleave','fuga'].includes(type))group.quaternion.setFromUnitVectors(V(0,0,1),dir);
  let duration=1,particles=null,primary=null;
  if(type==='blue'||type==='red'||type==='purple'){
   const isBlue=type==='blue',isRed=type==='red';
   const material=(isBlue?this.blue:isRed?this.red:this.purple).clone();
   const size=isBlue?3.5:isRed?4.6:6.4;
   primary=this.addMesh(group,new THREE.PlaneGeometry(size,size),material,V(0,0,.12));
   duration=isBlue?1.25:isRed?.9:2.35;
   const tint=isBlue?0x53dfff:isRed?0xff3858:0x9d65ff;
   for(let i=0;i<3;i++){
    const ring=this.addMesh(group,new THREE.TorusGeometry(isBlue?(.72+i*.42):(.9+i*.62),isBlue?.025:.045,8,72),additive(tint,.8-i*.16),V(0,0,.18+i*.035));
    ring.userData.spin=(i%2?1:-1)*(1.2+i*.45);
   }
   const corona=this.addMesh(group,this.sharedSphere, new THREE.MeshBasicMaterial({color:tint,wireframe:true,transparent:true,opacity:.18,blending:THREE.AdditiveBlending,depthWrite:false}),V(),V());
   corona.scale.setScalar(isBlue?1.45:isRed?1.8:2.1);
   particles=this.addParticles(group,tint,isBlue?54:isRed?72:100,isBlue?1.5:2.3,isBlue?1.8:isRed?4.8:6.2);
   group.scale.setScalar(type==='blue'?.72:1);
  }else if(type==='fuga'){
   const tint=0xff6a25;
   primary=this.addMesh(group,this.sharedSphere,new THREE.MeshBasicMaterial({color:0xff9a37,transparent:true,opacity:.94,blending:THREE.AdditiveBlending,depthWrite:false}),V());
   primary.scale.setScalar(1.15);
   const core=this.addMesh(group,this.sharedSphere,new THREE.MeshBasicMaterial({color:0xffe7a0,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}),V(0,0,.08));core.scale.setScalar(.62);
   for(let i=0;i<8;i++){
    const a=i/8*Math.PI*2;
    const flame=this.addMesh(group,new THREE.ConeGeometry(.18,.9,7),additive(i%2?0xff3b1f:0xffb12e,.9),V(Math.cos(a)*.68,Math.sin(a)*.68,.04),V(0,0,0));
    flame.rotation.z=-a+Math.PI/2;flame.userData.spin=(i%2?1:-1)*2.4;
   }
   for(let i=0;i<3;i++){
    const ring=this.addMesh(group,new THREE.TorusGeometry(.95+i*.22,.035,8,56),additive(i===1?0xffd77a:0xff5a27,.78-i*.12),V(0,0,-.08-i*.04));
    ring.userData.spin=(i%2?1:-1)*(1.5+i*.45);
   }
   particles=this.addParticles(group,tint,96,1.65,4.8);duration=1.7;
  }else if(type==='dismantle'||type==='cleave'){
   const cleave=type==='cleave',tint=cleave?0xff3154:0xffd2df;
   const length=cleave?5.8:8.2;
   primary=this.addMesh(group,new THREE.PlaneGeometry(length,cleave?.22:.105),additive(tint,.98),V(0,0,.12),V(0,0,cleave?.38:-.18));
   this.addMesh(group,new THREE.PlaneGeometry(length*.82,cleave?.055:.025),additive(0xffffff,.95),V(0,0,.14),V(0,0,cleave?.38:-.18));
   for(let i=0;i<3;i++)this.addMesh(group,new THREE.PlaneGeometry(length*(.55+i*.12),.035),additive(tint,.55-i*.12),V(0,(i-1)*.13,.1));
   duration=cleave?.42:.3;
   particles=this.addParticles(group,tint,cleave?28:18,.7,5.5);
  }else if(type==='infinity'){
   const shell=this.addMesh(group,this.sharedSphere,new THREE.MeshPhysicalMaterial({color:0x7be5ff,transparent:true,opacity:.16,roughness:.04,metalness:.18,transmission:.65,thickness:.8,side:THREE.DoubleSide}),V());
   shell.scale.setScalar(1.65);
   for(let i=0;i<3;i++){
    const ring=this.addMesh(group,new THREE.TorusGeometry(1.72+i*.16,.018,8,96),additive(0x9ceeff,.7),V(),V(i*.7,i*.9,0));
    ring.userData.spin=(i%2?1:-1)*.65;
   }
   particles=this.addParticles(group,0x9ceeff,42,1.8,.8);duration=.8;
  }else if(['purpleTrail','slashTrail','blueTrail','redTrail'].includes(type)){
   const purple=type==='purpleTrail',blue=type==='blueTrail',red=type==='redTrail';
   const tint=purple?0x9b65ff:blue?0x55dfff:red?0xff405e:0xff4568;
   const radius=purple?.34:blue?.28:red?.3:.2;
   const ring=this.addMesh(group,new THREE.TorusGeometry(radius,.025,6,28),additive(tint,.76),V(),V(Math.PI/2,0,0));
   ring.userData.spin=purple?2.8:blue?4.2:red?-4.5:-3.6;
   if(blue||red){
    this.addMesh(group,new THREE.SphereGeometry(blue?.16:.12,12,8),additive(0xffffff,.9),V(0,0,.03));
    this.addMesh(group,new THREE.TorusGeometry(blue?.48:.38,.018,6,24),additive(tint,.42),V(),V(Math.PI/2,0,0));
   }
   particles=this.addParticles(group,tint,purple?12:blue||red?10:8,purple?.48:blue||red?.36:.28,purple?2.6:blue||red?3.4:4.2);
   duration=purple?.34:blue||red?.28:.22;
  }else if(type==='slashImpact'){
   const tint=0xff365d;
   for(let i=0;i<5;i++){
    const angle=(i-2)*.24;
    const length=1.6+Math.random()*1.4;
    const shard=this.addMesh(group,new THREE.PlaneGeometry(length,.045+Math.random()*.045),additive(i%2?0xffffff:tint,.95),V((Math.random()-.5)*.7,(Math.random()-.5)*.8,.08+i*.012),V(0,0,angle));
    shard.userData.spin=(i%2?1:-1)*(2+Math.random()*3);
   }
   particles=this.addParticles(group,tint,34,1.05,6.8);
   duration=.48;
  }else if(type==='voidPulse'){
   const tint=0x8deaff;
   primary=this.addMesh(group,new THREE.RingGeometry(.3,.72,56),additive(tint,.95),V(0,0,0),V(-Math.PI/2,0,0));
   this.addMesh(group,new THREE.TorusGeometry(.56,.025,8,56),additive(0xffffff,.9),V(0,.035,0),V(Math.PI/2,0,0));
   particles=this.addParticles(group,tint,24,.85,3.8);duration=.58;
  }else if(type==='guardBreak'){
   const tint=0xffd56a;
   primary=this.addMesh(group,new THREE.RingGeometry(.35,1.2,72),additive(tint,.98),V(0,0,0),V(-Math.PI/2,0,0));
   const inner=this.addMesh(group,new THREE.RingGeometry(.12,.42,64),additive(0xffffff,.95),V(0,.04,0),V(-Math.PI/2,0,0));
   inner.userData.expand=true;
   for(let i=0;i<12;i++){
    const angle=i/12*Math.PI*2;
    const shard=this.addMesh(group,new THREE.OctahedronGeometry(.12+Math.random()*.12),additive(i%3? tint:0xffffff,.95),V(Math.cos(angle)*1.1,Math.random()*1.2,Math.sin(angle)*1.1));
    shard.userData.spin=(i%2?1:-1)*(2+Math.random()*2);
   }
   particles=this.addParticles(group,tint,64,1.8,7.5);duration=.82;
  }else if(type==='impact'){
   const tint=0xbceeff;
   primary=this.addMesh(group,new THREE.RingGeometry(.25,1.1,64),additive(tint,.95),V(0,.08,0),V(-Math.PI/2,0,0));
   const inner=this.addMesh(group,new THREE.RingGeometry(.12,.38,48),additive(0xffffff,.9),V(0,.1,0),V(-Math.PI/2,0,0));
   inner.userData.expand=true;
   particles=this.addParticles(group,0xffffff,34,1.1,5.8);duration=.42;
  }else if(type==='void'){
   const tint=0x83dfff;
   const shell=this.addMesh(group,this.sharedSphere,new THREE.MeshBasicMaterial({color:0x173c9b,wireframe:true,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false}),V());
   shell.scale.setScalar(7.2);
   const inner=this.addMesh(group,this.sharedSphere,new THREE.MeshBasicMaterial({color:0x6edfff,transparent:true,opacity:.055,side:THREE.BackSide,depthWrite:false,blending:THREE.AdditiveBlending}),V());
   inner.scale.setScalar(6.9);
   for(let i=0;i<5;i++){
    const ring=this.addMesh(group,new THREE.TorusGeometry(2.1+i*.72,.025,8,128),additive(tint,.62-i*.07),V(0,.12+i*.03,0),V(Math.PI/2,i*.35,i*.18));
    ring.userData.spin=(i%2?1:-1)*(.18+i*.05);
   }
   for(let i=0;i<24;i++){
    const angle=i/24*Math.PI*2,radius=3.4+(i%4)*.72;
    const star=this.addMesh(group,new THREE.OctahedronGeometry(.055+(i%3)*.025),additive(0xc9f5ff,.8),V(Math.cos(angle)*radius,(i%5-2)*.42,Math.sin(angle)*radius));
    star.userData.spin=(i%2?1:-1)*.7;
   }
   particles=this.addParticles(group,0x9ceeff,110,6.8,.55);duration=5.2;
  }else if(type==='domain'){
   const tint=0xff234d;
   for(let i=0;i<4;i++){
    const ring=this.addMesh(group,new THREE.TorusGeometry(5.8+i*.65,.055+i*.012,8,128),additive(tint,.75-i*.1),V(0,.06+i*.025,0),V(Math.PI/2,0,i*.28));
    ring.userData.spin=(i%2?1:-1)*(.22+i*.08);
   }
   const core=this.addMesh(group,new THREE.CylinderGeometry(5.8,5.8,.025,96,1,true),additive(0x7d102d,.2),V(0,.03,0));
   core.rotation.x=Math.PI/2;
   for(let i=0;i<8;i++){
    const shard=this.addMesh(group,new THREE.TetrahedronGeometry(.28+Math.random()*.2),additive(0xff4264,.85),V(Math.cos(i/8*Math.PI*2)*4.8,.25+Math.random()*2,Math.sin(i/8*Math.PI*2)*4.8));
    shard.userData.spin=(i%2?1:-1)*1.4;
   }
   particles=this.addParticles(group,tint,100,7,1.2);duration=4.8;
  }
  if(!primary&&!particles&&type!=='domain')return null;
  const spinObjects=[];group.traverse(o=>{if(o.userData.spin)spinObjects.push(o);});
  if(this.effects.length>=this.maxEffects){
   // Persistent projectiles must not be evicted by cosmetic bursts.
   const disposable=this.effects.findIndex(effect=>Number.isFinite(effect.duration));
   if(disposable<0){this.disposeEffect({group});return null;}
   const [oldest]=this.effects.splice(disposable,1);this.disposeEffect(oldest);
  }
  this.scene.add(group);this.effects.push({group,primary,particles,duration,t:0,type,spinObjects});return group;
 }
 update(dt){
  for(let i=this.effects.length-1;i>=0;i--){
   const e=this.effects[i];e.t+=dt;const k=e.t/e.duration;
   for(const object of e.spinObjects)object.rotation.z+=object.userData.spin*dt;
   if(e.primary?.material?.uniforms){e.primary.material.uniforms.uTime.value=e.t;e.primary.material.uniforms.uStrength.value=Math.max(0,1-k)*.98;}
   if(e.particles){
    const attr=e.particles.points.geometry.attributes.position;
    for(let n=0;n<e.particles.velocities.length;n++){
     const j=n*3,v=e.particles.velocities[n];
     if(e.type==='blue'){attr.array[j]-=v.x*dt;attr.array[j+1]-=v.y*dt;attr.array[j+2]-=v.z*dt;}
     else{attr.array[j]+=v.x*dt;attr.array[j+1]+=v.y*dt;attr.array[j+2]+=v.z*dt;}
    }
    attr.needsUpdate=true;e.particles.points.material.opacity=Math.max(0,1-k);
   }
   if(e.type==='blue')e.group.scale.setScalar(.72+Math.sin(e.t*10)*.07);
   if(e.type==='fuga'){e.group.scale.setScalar(1+Math.sin(e.t*15)*.045);if(e.primary?.material)e.primary.material.opacity=Math.max(0,.94-k*.65);}
   if(e.type==='impact')e.group.scale.setScalar(.7+k*2.1);
   if(e.type==='guardBreak'){e.group.scale.setScalar(.8+k*2.4);if(e.primary?.material)e.primary.material.opacity=Math.max(0,1-k);}
   if(e.type==='voidPulse'){e.group.scale.setScalar(.7+k*1.9);if(e.primary?.material)e.primary.material.opacity=Math.max(0,1-k);}
   if(e.type==='slashImpact'){e.group.scale.setScalar(.65+k*1.15);}
   if(e.type==='domain')e.group.rotation.y+=dt*.16;
   if(k>=1){this.disposeEffect(e);this.effects.splice(i,1);}
  }
 }
 disposeEffect(e){
  this.scene.remove(e.group);const pooled=[];e.group.traverse(o=>{if(o.isPoints)pooled.push(o);else if(o.isMesh){if(o.geometry!==this.sharedSphere)o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else if(o.material!==this.blue&&o.material!==this.red&&o.material!==this.purple)o.material?.dispose();}});
  for(const points of pooled){points.parent?.remove(points);points.visible=false;if(this.particlePool.length<this.maxPooledParticles)this.particlePool.push({key:points.userData.poolKey,points});else{points.geometry.dispose();points.material.dispose();}}
 }
 setPersistent(group){const effect=this.effects.find(item=>item.group===group);if(effect)effect.duration=Infinity;return !!effect;}
 remove(group){const index=this.effects.findIndex(item=>item.group===group);if(index<0)return false;this.disposeEffect(this.effects[index]);this.effects.splice(index,1);return true;}
 clear(){for(const e of this.effects)this.disposeEffect(e);this.effects.length=0;}
}