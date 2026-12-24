import * as THREE from 'three';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

function basic(color,opacity=1,wireframe=false){
 return new THREE.MeshBasicMaterial({color,transparent:opacity<1,opacity,wireframe,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
}

export class DomainEnvironment{
 constructor(scene,lights){
  this.scene=scene;this.lights=lights;this.mode=null;this.weight=0;this.target=0;this.clock=0;
  this.baseBackground=scene.background.clone();this.baseFog=scene.fog?.color.clone()||new THREE.Color(0x10182a);
  this.baseFogDensity=scene.fog?.density||.018;
  this.base={
   bgColor:scene.background.clone(),fogColor:scene.fog?.color.clone()||new THREE.Color(0x10182a),
   rimColor:lights.rim.color.clone(),redColor:lights.redRim.color.clone(),
   hemi:lights.hemi.intensity,key:lights.key.intensity,rim:lights.rim.intensity,red:lights.redRim.intensity
  };
  this.domainBgVoid=new THREE.Color(0x02051d);this.domainBgShrine=new THREE.Color(0x17030b);
  this.domainFogVoid=new THREE.Color(0x111b58);this.domainFogShrine=new THREE.Color(0x4a0718);
  this.void=this.createVoid();this.shrine=this.createShrine();scene.add(this.void,this.shrine);
  this.voidMaterials=this.collectMaterials(this.void);this.shrineMaterials=this.collectMaterials(this.shrine);
  this.voidSpin=this.collectSpin(this.void);this.shrineSpin=this.collectSpin(this.shrine);
  this.domainRimVoid=new THREE.Color(0x4e8cff);this.domainRimShrine=new THREE.Color(0xff1b4d);
  this.domainRedVoid=new THREE.Color(0x68bfff);this.domainRedShrine=new THREE.Color(0xff1b4d);
 }
 createVoid(){
  const g=new THREE.Group();g.visible=false;
  const shell=new THREE.Mesh(new THREE.SphereGeometry(20,32,20),basic(0x142a75,.12,true));shell.position.y=5;g.add(shell);
  for(let i=0;i<7;i++){
   const ring=new THREE.Mesh(new THREE.TorusGeometry(7+i*1.45,.018,6,112),basic(i%2?0x5a9dff:0xc3f4ff,.48-i*.045));
   ring.rotation.set(Math.PI/2+(i%3)*.12,i*.42,0);ring.position.y=1.2+i*.42;ring.userData.spin=(i%2?1:-1)*(.08+i*.018);g.add(ring);
  }
  const count=180,positions=new Float32Array(count*3);
  for(let i=0;i<count;i++){
   const radius=3+Math.random()*17,a=Math.random()*Math.PI*2;
   positions[i*3]=Math.cos(a)*radius;positions[i*3+1]=1+Math.random()*13;positions[i*3+2]=Math.sin(a)*radius;
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
  g.add(new THREE.Points(geo,new THREE.PointsMaterial({color:0x9cdbff,size:.075,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending})));
  const horizon=new THREE.Mesh(new THREE.RingGeometry(9,19,96),basic(0x246dff,.12));horizon.rotation.x=-Math.PI/2;horizon.position.y=.035;g.add(horizon);
  return g;
 }
 createShrine(){
  const g=new THREE.Group();g.visible=false;
  const stone=new THREE.MeshStandardMaterial({color:0x21151d,roughness:.88,metalness:.12});
  const blood=new THREE.MeshBasicMaterial({color:0xb40e32,transparent:true,opacity:.65});
  const add=(geo,mat,pos,scale,rot=V())=>{const m=new THREE.Mesh(geo,mat);m.position.copy(pos);m.scale.copy(scale);m.rotation.set(rot.x,rot.y,rot.z);m.castShadow=true;g.add(m);return m;};
  // Distant shrine silhouette: environmental architecture, deliberately kept outside the combat lane.
  add(new THREE.BoxGeometry(1,1,1),stone,V(0,5.1,-13),V(7.8,5.8,1.25));
  add(new THREE.CylinderGeometry(.12,.2,6.8,8),stone,V(-3.1,8.1,-13),V(1,1,1));
  add(new THREE.CylinderGeometry(.12,.2,6.8,8),stone,V(3.1,8.1,-13),V(1,1,1));
  add(new THREE.BoxGeometry(1,1,1),stone,V(0,11.2,-13),V(9.5,.55,2.2));
  add(new THREE.ConeGeometry(1,1,4),stone,V(0,12.1,-13),V(5.2,1.15,1.8));
  for(let i=0;i<5;i++){
   const beam=add(new THREE.BoxGeometry(1,.055,.055),blood,V(0,.08,-8+i*4),V(29,1,1));
   beam.material= blood;
  }
  for(let i=0;i<4;i++){
   const ring=new THREE.Mesh(new THREE.TorusGeometry(5.5+i*1.9,.035,6,112),basic(0xff174b,.7));
   ring.rotation.x=Math.PI/2;ring.position.y=.08+i*.012;ring.userData.spin=(i%2?1:-1)*(.12+i*.025);g.add(ring);
  }
  const count=110,positions=new Float32Array(count*3);
  for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,r=2+Math.random()*16;positions.set([Math.cos(a)*r,.15+Math.random()*8,Math.sin(a)*r],i*3);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
  g.add(new THREE.Points(geo,new THREE.PointsMaterial({color:0xff3157,size:.085,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending})));
  const aura=new THREE.PointLight(0xff1747,0,34,2);aura.position.set(0,5,0);g.add(aura);g.userData.aura=aura;
  return g;
 }
 collectMaterials(group){
  const list=[];
  group.traverse(o=>{
   if(o.isMesh||o.isPoints){
    const mats=Array.isArray(o.material)?o.material:[o.material];
    for(const material of mats)if(material){material.transparent=true;material.depthWrite=false;list.push({material,opacity:material.opacity});}
   }
  });
  return list;
 }
 collectSpin(group){
  const list=[];group.traverse(o=>{if(o.userData.spin)list.push(o);});return list;
 }
 activate(character){
  this.mode=character==='gojo'?'void':'shrine';this.target=1;
  this.void.visible=this.mode==='void';this.shrine.visible=this.mode==='shrine';
 }
 deactivate(){this.target=0;}
 update(dt){
  this.clock+=dt;
  const speed=1.35;this.weight=THREE.MathUtils.damp(this.weight,this.target,speed,dt);
  const w=this.weight,voidMode=this.mode==='void';
  const bg=voidMode?this.domainBgVoid:this.domainBgShrine;
  const fog=voidMode?this.domainFogVoid:this.domainFogShrine;
  this.scene.background.copy(this.base.bgColor).lerp(bg,w);
  if(this.scene.fog){this.scene.fog.color.copy(this.base.fogColor).lerp(fog,w);this.scene.fog.density=THREE.MathUtils.lerp(this.baseFogDensity,voidMode?.009:.032,w);}
  const l=this.lights;
  l.hemi.intensity=THREE.MathUtils.lerp(this.base.hemi,voidMode?1.9:.72,w);
  l.key.intensity=THREE.MathUtils.lerp(this.base.key,voidMode?2.1:1.45,w);
  l.rim.color.copy(this.base.rimColor).lerp(voidMode?this.domainRimVoid:this.domainRimShrine,w);
  l.rim.intensity=THREE.MathUtils.lerp(this.base.rim,voidMode?4.8:1.15,w);
  l.redRim.color.copy(this.base.redColor).lerp(voidMode?this.domainRedVoid:this.domainRedShrine,w);
  l.redRim.intensity=THREE.MathUtils.lerp(this.base.red,voidMode?3:34,w);
  this.void.visible=voidMode&&w>.015;this.shrine.visible=!voidMode&&w>.015;
  const activeMaterials=voidMode?this.voidMaterials:this.shrineMaterials;
  const activeSpin=voidMode?this.voidSpin:this.shrineSpin;
  for(const entry of activeMaterials)entry.material.opacity=entry.opacity*w;
  for(const object of activeSpin)object.rotation.z+=object.userData.spin*dt;
  if(this.shrine.userData.aura)this.shrine.userData.aura.intensity=voidMode?0:34*w;
  if(w<.002&&this.target===0){this.mode=null;this.void.visible=false;this.shrine.visible=false;}
 }
}
