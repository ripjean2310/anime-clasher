import * as THREE from 'three';

const STYLES={
 light:{color:0xb9eaff,radius:1.25,lines:5,shards:0,duration:.34},
 heavy:{color:0x8bdcff,radius:2.0,lines:9,shards:5,duration:.58},
 red:{color:0xff4566,radius:3.1,lines:13,shards:8,duration:.72},
 purple:{color:0xbca7ff,radius:5.2,lines:18,shards:12,duration:1.05},
 slash:{color:0xff3154,radius:2.15,lines:7,shards:3,duration:.48},
 domain:{color:0xff2854,radius:6.4,lines:22,shards:14,duration:1.2}
};
export class StageImpactSystem{
 constructor(scene,{mobile=false}={}){
  this.scene=scene;this.mobile=mobile;this.limit=mobile?4:8;this.effects=[];this.pool=[];
  this.sharedShardGeometry=new THREE.TetrahedronGeometry(.13,0);
  this.slots=Array.from({length:this.limit},()=>this.makeSlot());
 }
 makeSlot(){
  const group=new THREE.Group(),lineMaterial=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false});
  const lines=[];
  for(let i=0;i<22;i++){
   const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(9),3));
   const line=new THREE.Line(geometry,lineMaterial);line.visible=false;group.add(line);lines.push(line);
  }
  const ringMaterial=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false});
  const ring=new THREE.Mesh(new THREE.RingGeometry(.82,1,48),ringMaterial);ring.rotation.x=-Math.PI/2;ring.position.y=.025;group.add(ring);
  const shardMaterial=new THREE.MeshBasicMaterial({color:0xb7c4d7,transparent:true,opacity:0,depthWrite:false});
  const shards=[];
  for(let i=0;i<14;i++){const mesh=new THREE.Mesh(this.sharedShardGeometry,shardMaterial);mesh.visible=false;mesh.userData.velocity=new THREE.Vector3();group.add(mesh);shards.push(mesh);}
  this.scene.add(group);group.visible=false;
  return {group,lines,lineMaterial,ring,ringMaterial,shards,shardMaterial,active:false,t:0,duration:0,style:null};
 }
 create(position,kind='heavy'){
  const style=STYLES[kind]||STYLES.heavy;
  let slot=this.slots.find(s=>!s.active);
  if(!slot){slot=this.slots.reduce((old,s)=>s.t/s.duration>old.t/old.duration?s:old,this.slots[0]);}
  slot.active=true;slot.t=0;slot.duration=style.duration;slot.style=style;
  slot.group.visible=true;slot.group.position.set(position.x,.035,position.z);
  slot.lineMaterial.color.setHex(style.color);slot.lineMaterial.opacity=.92;
  slot.ringMaterial.color.setHex(style.color);slot.ringMaterial.opacity=.72;slot.ring.scale.setScalar(.35);
  slot.shardMaterial.opacity=.92;
  for(let i=0;i<slot.lines.length;i++){
   const line=slot.lines[i];line.visible=i<style.lines;
   if(!line.visible)continue;
   const a=(i/style.lines)*Math.PI*2+(Math.random()-.5)*.2;
   const length=style.radius*(.58+Math.random()*.48),bend=(Math.random()-.5)*.32;
   const p=line.geometry.attributes.position;
   p.setXYZ(0,0,0,0);p.setXYZ(1,Math.cos(a)*length*.48,.012,Math.sin(a)*length*.48);
   p.setXYZ(2,Math.cos(a+bend)*length,.018,Math.sin(a+bend)*length);p.needsUpdate=true;
   line.geometry.computeBoundingSphere();
  }
  for(let i=0;i<slot.shards.length;i++){
   const shard=slot.shards[i],visible=!this.mobile&&i<style.shards;shard.visible=visible;
   if(!visible)continue;
   const a=Math.random()*Math.PI*2;
   shard.position.set(Math.cos(a)*(.25+Math.random()),.08,Math.sin(a)*(.25+Math.random()));
   shard.scale.setScalar(.55+Math.random()*1.1);
   shard.userData.velocity.set(Math.cos(a)*(1.2+Math.random()*3),2+Math.random()*3,Math.sin(a)*(1.2+Math.random()*3));
   shard.rotation.set(Math.random()*2,Math.random()*2,Math.random()*2);
  }
  return slot;
 }
 update(dt){
  for(const slot of this.slots){if(!slot.active)continue;
   slot.t+=dt;const k=Math.min(1,slot.t/slot.duration);
   slot.ring.scale.setScalar(.35+k*slot.style.radius*1.35);slot.ringMaterial.opacity=.72*(1-k);
   slot.lineMaterial.opacity=.92*(1-k);slot.shardMaterial.opacity=.92*(1-k);
   for(const shard of slot.shards){if(!shard.visible)continue;const v=shard.userData.velocity;shard.position.addScaledVector(v,dt);v.y-=9.8*dt;shard.rotation.x+=dt*5;shard.rotation.z+=dt*4;}
   if(k>=1)this.release(slot);
  }
 }
 release(slot){slot.active=false;slot.group.visible=false;for(const line of slot.lines)line.visible=false;for(const shard of slot.shards)shard.visible=false;slot.ringMaterial.opacity=0;slot.lineMaterial.opacity=0;slot.shardMaterial.opacity=0;}
 clear(){for(const slot of this.slots)this.release(slot);}
 destroy(){
  this.clear();for(const slot of this.slots){this.scene.remove(slot.group);slot.group.traverse(o=>{if(o.geometry&&o.geometry!==this.sharedShardGeometry)o.geometry.dispose();});slot.lineMaterial.dispose();slot.ringMaterial.dispose();slot.shardMaterial.dispose();}
  this.sharedShardGeometry.dispose();this.slots.length=0;
 }
}
