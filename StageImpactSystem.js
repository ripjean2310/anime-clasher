import * as THREE from 'three';

const palette={light:0xb9eaff,heavy:0x8bdcff,red:0xff4566,domain:0xff2854};
export class StageImpactSystem{
 constructor(scene,{mobile=false}={}){
  this.scene=scene;this.mobile=mobile;this.effects=[];this.pool=[];this.limit=mobile?5:9;this.clock=0;
 }
 create(position,kind='heavy'){
  const color=palette[kind]||palette.heavy;
  const group=new THREE.Group();group.position.copy(position);group.position.y=.035;
  const material=new THREE.LineBasicMaterial({color,transparent:true,opacity:.9,depthWrite:false});
  const points=[];
  const count=kind==='domain'?12:kind==='heavy'?8:5;
  for(let i=0;i<count;i++){
   const angle=(i/count)*Math.PI*2+(Math.random()-.5)*.22;
   const length=(kind==='domain'?2.1:kind==='heavy'?1.45:.8)*(0.65+Math.random()*.55);
   const bend=(Math.random()-.5)*.35;
   const geometry=new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0,0,0),
    new THREE.Vector3(Math.cos(angle)*length*.48,.012,Math.sin(angle)*length*.48),
    new THREE.Vector3(Math.cos(angle+bend)*length,.018,Math.sin(angle+bend)*length)
   ]);
   const line=new THREE.Line(geometry,material);group.add(line);points.push(line);
  }
  const ringGeometry=new THREE.RingGeometry(.82,1,48);
  const ringMaterial=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.65,side:THREE.DoubleSide,depthWrite:false});
  const ring=new THREE.Mesh(ringGeometry,ringMaterial);ring.rotation.x=-Math.PI/2;ring.position.y=.02;group.add(ring);
  const debris=[];
  if(!this.mobile&&kind!=='light'){
   const shardMat=new THREE.MeshBasicMaterial({color:0x9ba9bc,transparent:true,opacity:.9,depthWrite:false});
   for(let i=0;i<(kind==='domain'?9:5);i++){
    const mesh=new THREE.Mesh(new THREE.TetrahedronGeometry(.08+Math.random()*.11),shardMat.clone());
    const a=Math.random()*Math.PI*2;mesh.position.set(Math.cos(a)*(.3+Math.random()*.8),.08,Math.sin(a)*(.3+Math.random()*.8));
    mesh.userData.velocity=new THREE.Vector3(Math.cos(a)*(1.2+Math.random()*2),2+Math.random()*2,Math.sin(a)*(1.2+Math.random()*2));
    group.add(mesh);debris.push(mesh);
   }
  }
  this.scene.add(group);this.effects.push({group,material,ring,ringMaterial,points,debris,t:0,duration:kind==='domain'?.9:.58});
  while(this.effects.length>this.limit)this.dispose(this.effects.shift());
 }
 update(dt){
  this.clock+=dt;
  for(let i=this.effects.length-1;i>=0;i--){
   const e=this.effects[i];e.t+=dt;const k=Math.min(1,e.t/e.duration);
   e.ring.scale.setScalar(.35+k*(e.duration>.7?3.8:2.5));
   e.ringMaterial.opacity=.65*(1-k);
   e.material.opacity=.9*(1-k);
   for(const shard of e.debris){const v=shard.userData.velocity;shard.position.addScaledVector(v,dt);v.y-=9.8*dt;shard.rotation.x+=dt*5;shard.rotation.z+=dt*4;shard.material.opacity=1-k;}
   if(k>=1){this.dispose(e);this.effects.splice(i,1);}
  }
 }
 dispose(e){
  this.scene.remove(e.group);e.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});
 }
 clear(){for(const e of this.effects)this.dispose(e);this.effects.length=0;}
}
