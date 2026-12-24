import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const glow=(color,opacity)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
const stone=(color,roughness=.88,metalness=.08)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
export class DomainEnvironment{
 constructor(scene,lights){
  this.scene=scene;this.lights=lights;this.mode=null;this.weight=0;this.target=0;this.clock=0;
  this.base={bg:scene.background.clone(),fog:scene.fog?.color.clone()||new THREE.Color(0x10182a),density:scene.fog?.density||.018,hemi:lights.hemi.intensity,key:lights.key.intensity,rim:lights.rim.intensity,red:lights.redRim.intensity,rimColor:lights.rim.color.clone(),redColor:lights.redRim.color.clone()};
  this.colors={voidBg:new THREE.Color(0x02051d),shrineBg:new THREE.Color(0x17030b),voidFog:new THREE.Color(0x111b58),shrineFog:new THREE.Color(0x4a0718),voidRim:new THREE.Color(0x4e8cff),shrineRim:new THREE.Color(0xff1b4d),voidRed:new THREE.Color(0x68bfff),shrineRed:new THREE.Color(0xff1b4d)};
  this.void=this.makeVoid();this.shrine=this.makeShrine();scene.add(this.void,this.shrine);
  this.voidMaterials=this.materials(this.void);this.shrineMaterials=this.materials(this.shrine);this.voidSpin=this.spinners(this.void);this.shrineSpin=this.spinners(this.shrine);this.shrineAnimated=this.animated(this.shrine);
 }
 mesh(g,geo,mat,p=V(),r=V(),s=V(1,1,1)){const m=new THREE.Mesh(geo,mat);m.position.copy(p);m.rotation.set(r.x,r.y,r.z);m.scale.copy(s);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
 makeVoid(){
  const g=new THREE.Group();g.visible=false;
  const shell=this.mesh(g,new THREE.SphereGeometry(20,40,28),new THREE.MeshBasicMaterial({color:0x142a75,wireframe:true,transparent:true,opacity:.12,depthWrite:false,side:THREE.BackSide}),V(0,5,0));
  shell.userData.spin=.012;
  for(let i=0;i<9;i++){const ring=this.mesh(g,new THREE.TorusGeometry(7+i*1.35,.018,6,128),glow(i%2?0x5a9dff:0xc3f4ff,.5-i*.035),V(0,1.2+i*.42,0),V(Math.PI/2+(i%3)*.12,i*.42,0));ring.userData.spin=(i%2?1:-1)*(.08+i*.018);}
  const count=220,pos=new Float32Array(count*3);for(let i=0;i<count;i++){const r=3+Math.random()*17,a=Math.random()*Math.PI*2;pos.set([Math.cos(a)*r,1+Math.random()*13,Math.sin(a)*r],i*3);}
  const stars=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:0x9cdbff,size:.075,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending}));stars.geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));g.add(stars);
  for(const [r1,r2,color] of [[8.5,19,0x246dff],[4.8,5.05,0x9ceaff]]){const ring=this.mesh(g,new THREE.RingGeometry(r1,r2,128),glow(color,.24),V(0,.05,0),V(-Math.PI/2,0,0));ring.userData.spin=r1>8?-.012:.035;}
  return g;
 }
 makeShrine(){
  const g=new THREE.Group();g.visible=false;
  const dark=stone(0x100d17,.94,.04),rock=stone(0x21151d,.9,.12),vermilion=stone(0x4b0b20,.72,.18),bronze=stone(0x9a5b42,.48,.55),blood=glow(0xff174b,.68);
  this.mesh(g,new THREE.CylinderGeometry(12.8,13.4,.32,96),dark,V(0,-.12,0));
  this.mesh(g,new THREE.CircleGeometry(12.6,96),stone(0x1b0b16,.98,.02),V(0,.05,0),V(-Math.PI/2,0,0));
  for(let i=0;i<6;i++){const ring=this.mesh(g,new THREE.TorusGeometry(2.7+i*1.72,.025+i*.006,6,128),glow(i%2?0xff174b:0x8d1433,.5-i*.055),V(0,.075+i*.003,0),V(Math.PI/2,0,0));ring.userData.spin=(i%2?1:-1)*(.06+i*.018);}
  // Raised altar with an open, layered Japanese shrine silhouette.
  this.mesh(g,new THREE.BoxGeometry(9.2,.65,5.2),rock,V(0,.36,-13));this.mesh(g,new THREE.BoxGeometry(8.5,.22,4.7),bronze,V(0,.79,-13));
  for(const x of [-3.35,-1.12,1.12,3.35])for(const z of [-14.65,-11.35]){this.mesh(g,new THREE.CylinderGeometry(.19,.24,4.1,12),rock,V(x,2.9,z));this.mesh(g,new THREE.CylinderGeometry(.24,.24,.16,12),bronze,V(x,4.88,z));this.mesh(g,new THREE.CylinderGeometry(.24,.24,.16,12),bronze,V(x,.88,z));}
  this.mesh(g,new THREE.BoxGeometry(9.2,.28,5.5),dark,V(0,5.02,-13));
  this.mesh(g,new THREE.CylinderGeometry(.35,1,1,4,1),vermilion,V(0,5.65,-13),V(0,Math.PI/4,0),V(5.7,.72,3.6));
  this.mesh(g,new THREE.BoxGeometry(10.2,.16,6.2),bronze,V(0,5.2,-13));
  this.mesh(g,new THREE.CylinderGeometry(.16,.22,2.1,8),bronze,V(0,6.9,-13));this.mesh(g,new THREE.ConeGeometry(.42,.8,8),bronze,V(0,8.35,-13));
  const torii=(x,z,scale=1)=>{const t=new THREE.Group();t.position.set(x,0,z);t.scale.setScalar(scale);g.add(t);for(const px of [-1.65,1.65]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.16,.23,4.8,10),vermilion);p.position.set(px,2.4,0);p.castShadow=true;t.add(p);const foot=new THREE.Mesh(new THREE.BoxGeometry(.72,.28,.72),bronze);foot.position.set(px,.18,0);t.add(foot);}for(const [w,y,h,mat] of [[4.8,4.55,.34,dark],[5.45,4.95,.25,vermilion],[3.65,4.12,.2,bronze]]){const beam=new THREE.Mesh(new THREE.BoxGeometry(w,h,.62),mat);beam.position.y=y;beam.castShadow=true;t.add(beam);}return t;};
  torii(-10,-8,.9);torii(10,-8,.9);torii(-10,8,.9);torii(10,8,.9);
  for(let i=0;i<6;i++){const x=-7+i*2.8,z=-7-(i%2)*.6;const banner=this.mesh(g,new THREE.PlaneGeometry(.8,2.5),new THREE.MeshBasicMaterial({color:i%2?0x7f102c:0x32101f,side:THREE.DoubleSide,transparent:true,opacity:.82}),V(x,3.4,z),V(0,0,i%2?-.08:.08));banner.userData.sway=.5+i*.09;this.mesh(g,new THREE.BoxGeometry(.88,.08,.08),bronze,V(x,4.7,z));}
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2,r=10.7;const line=this.mesh(g,new THREE.BoxGeometry(1.4,.035,.045),blood,V(Math.cos(a)*r,.11,Math.sin(a)*r),V(0,-a,0));line.userData.pulse=.8+i*.13;}
  const count=150,pos=new Float32Array(count*3);for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,r=2+Math.random()*16;pos.set([Math.cos(a)*r,.2+Math.random()*8,Math.sin(a)*r],i*3);}
  const embers=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:0xff3157,size:.085,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending}));embers.geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));g.add(embers);
  const aura=new THREE.PointLight(0xff1747,0,38,2);aura.position.set(0,5,0);g.add(aura);g.userData.aura=aura;return g;
 }
 materials(g){const out=[];g.traverse(o=>{if(o.isMesh||o.isPoints){const list=Array.isArray(o.material)?o.material:[o.material];for(const m of list)if(m&&'opacity'in m)out.push({material:m,opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite});}});return out;}
 spinners(g){const out=[];g.traverse(o=>{if(o.userData.spin)out.push(o);});return out;}
 animated(g){const out=[];g.traverse(o=>{if(o.userData.sway||o.userData.pulse)out.push(o);});return out;}
 activate(character){this.mode=character==='gojo'?'void':'shrine';this.target=1;this.void.visible=this.mode==='void';this.shrine.visible=this.mode==='shrine';}
 deactivate(){this.target=0;}
 update(dt){
  this.clock+=dt;this.weight=THREE.MathUtils.damp(this.weight,this.target,1.35,dt);const w=this.weight,voidMode=this.mode==='void',c=this.colors;
  this.scene.background.copy(this.base.bg).lerp(voidMode?c.voidBg:c.shrineBg,w);
  if(this.scene.fog){this.scene.fog.color.copy(this.base.fog).lerp(voidMode?c.voidFog:c.shrineFog,w);this.scene.fog.density=THREE.MathUtils.lerp(this.base.density,voidMode?.009:.032,w);}
  const l=this.lights;l.hemi.intensity=THREE.MathUtils.lerp(this.base.hemi,voidMode?1.9:.72,w);l.key.intensity=THREE.MathUtils.lerp(this.base.key,voidMode?2.1:1.45,w);
  l.rim.color.copy(this.base.rimColor).lerp(voidMode?c.voidRim:c.shrineRim,w);l.rim.intensity=THREE.MathUtils.lerp(this.base.rim,voidMode?4.8:1.15,w);
  l.redRim.color.copy(this.base.redColor).lerp(voidMode?c.voidRed:c.shrineRed,w);l.redRim.intensity=THREE.MathUtils.lerp(this.base.red,voidMode?3:34,w);
  this.void.visible=voidMode&&w>.015;this.shrine.visible=!voidMode&&w>.015;
  for(const e of (voidMode?this.voidMaterials:this.shrineMaterials)){const fading=w<.999;e.material.opacity=e.opacity*w;e.material.transparent=e.transparent||fading;e.material.depthWrite=fading?false:e.depthWrite;}
  for(const o of (voidMode?this.voidSpin:this.shrineSpin))o.rotation.z+=o.userData.spin*dt;
  if(this.shrine.userData.aura)this.shrine.userData.aura.intensity=voidMode?0:34*w;
  for(const o of this.shrineAnimated){if(o.userData.sway)o.rotation.z=Math.sin(this.clock*1.7+o.position.x)*.035;if(o.userData.pulse&&o.material)o.material.opacity=(.38+Math.sin(this.clock*2+o.userData.pulse)*.18)*w;}
  if(w<.002&&this.target===0){this.mode=null;this.void.visible=false;this.shrine.visible=false;}
 }
 dispose(){this.scene.remove(this.void,this.shrine);for(const g of [this.void,this.shrine])g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});}
}