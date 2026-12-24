import * as THREE from 'three';

export class StageAtmosphere{
 constructor(scene){
  this.scene=scene;
  this.mobile=matchMedia('(pointer: coarse)').matches;
  this.rainCount=this.mobile?150:360;
  this.rainData=new Float32Array(this.rainCount*6);
  for(let i=0;i<this.rainCount;i++)this.resetRain(i,true);
  this.rainGeometry=new THREE.BufferGeometry();
  this.rainGeometry.setAttribute('position',new THREE.BufferAttribute(this.rainData,3));
  this.rainGeometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
  this.rain=new THREE.LineSegments(this.rainGeometry,new THREE.LineBasicMaterial({color:0x9cc9e8,transparent:true,opacity:this.mobile ? .19 : .28,depthWrite:false}));
  this.rain.frustumCulled=false;scene.add(this.rain);
  this.ashCount=this.mobile?38:88;
  this.ashData=new Float32Array(this.ashCount*3);
  this.ashPhase=new Float32Array(this.ashCount);
  for(let i=0;i<this.ashCount;i++){
   this.ashData[i*3]=(Math.random()-.5)*44;
   this.ashData[i*3+1]=Math.random()*9;
   this.ashData[i*3+2]=(Math.random()-.5)*36;
   this.ashPhase[i]=Math.random()*Math.PI*2;
  }
  this.ashGeometry=new THREE.BufferGeometry();
  this.ashGeometry.setAttribute('position',new THREE.BufferAttribute(this.ashData,3));
  this.ashGeometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
  this.ash=new THREE.Points(this.ashGeometry,new THREE.PointsMaterial({color:0xffa36c,size:this.mobile ? .045 : .065,transparent:true,opacity:.48,depthWrite:false,blending:THREE.AdditiveBlending}));
  this.ash.frustumCulled=false;scene.add(this.ash);
  this.clock=0;
 }
 resetRain(i,initial=false){
  const j=i*6,x=(Math.random()-.5)*44,y=initial?Math.random()*17:10+Math.random()*9,z=(Math.random()-.5)*36;
  this.rainData[j]=x;this.rainData[j+1]=y;this.rainData[j+2]=z;
  this.rainData[j+3]=x-.18;this.rainData[j+4]=y+.78;this.rainData[j+5]=z-.08;
 }
 update(dt){
  this.clock+=dt;
  for(let i=0;i<this.rainCount;i++){
   const j=i*6;
   this.rainData[j]-=dt*1.5;this.rainData[j+1]-=dt*22;this.rainData[j+2]-=dt*.7;
   this.rainData[j+3]-=dt*1.5;this.rainData[j+4]-=dt*22;this.rainData[j+5]-=dt*.7;
   if(this.rainData[j+1]<-.4)this.resetRain(i);
  }
  this.rainGeometry.attributes.position.needsUpdate=true;
  for(let i=0;i<this.ashCount;i++){
   const j=i*3;this.ashData[j]+=Math.sin(this.clock*.7+this.ashPhase[i])*dt*.32;
   this.ashData[j+1]+=dt*(.12+Math.sin(this.clock+this.ashPhase[i])*.07);
   this.ashData[j+2]+=Math.cos(this.clock*.55+this.ashPhase[i])*dt*.22;
   if(this.ashData[j+1]>9)this.ashData[j+1]=.2;
  }
  this.ashGeometry.attributes.position.needsUpdate=true;
 }
 dispose(){
  this.scene.remove(this.rain,this.ash);
  this.rainGeometry.dispose();this.ashGeometry.dispose();
  this.rain.material.dispose();this.ash.material.dispose();
 }
}
