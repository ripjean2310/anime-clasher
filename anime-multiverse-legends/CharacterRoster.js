import * as THREE from 'three';

export const ROSTER = [
 {id:'gojo',name:'GOJO SATORU',tag:'JUJUTSU KAISEN · SPECIAL GRADE',short:'GOJO',initial:'五',color:0x77cfff,accent:0x15253d,hp:1180,energy:100,style:'CONTROL',moves:[
  {id:'strike',name:'Limitless Jab',type:'STRIKE',cost:0,damage:68,range:2.6,cd:.38,desc:'Close pressure'},
  {id:'blast',name:'Cursed Pulse',type:'BLAST',projectile:true,cost:16,damage:95,range:10,cd:1.0,desc:'Ranged burst'},
  {id:'special',name:'Blue: Lapse',type:'SPECIAL',projectile:true,cost:28,damage:155,range:9,cd:3.2,desc:'Spatial attraction'},
  {id:'support',name:'Infinity',type:'SUPPORT',cost:22,damage:0,range:0,cd:7,desc:'Brief auto-guard'}
 ],ultimate:{name:'Hollow Purple',cost:100,damage:390,range:14}},
 {id:'sukuna',name:'RYOMEN SUKUNA',tag:'JUJUTSU KAISEN · KING OF CURSES',short:'SUKUNA',initial:'呪',color:0xff536d,accent:0x521e35,hp:1260,energy:100,style:'EXECUTION',moves:[
  {id:'strike',name:'Cursed Claw',type:'STRIKE',cost:0,damage:76,range:2.7,cd:.42,desc:'Savage melee'},
  {id:'blast',name:'Dismantle',type:'BLAST',projectile:true,cost:14,damage:105,range:12,cd:1.1,desc:'Flying slash'},
  {id:'special',name:'Cleave',type:'SPECIAL',cost:26,damage:178,range:3.3,cd:3.1,desc:'Adaptive cut'},
  {id:'support',name:'Malevolent Intent',type:'SUPPORT',cost:20,damage:0,range:0,cd:7,desc:'Power up next strike'}
 ],ultimate:{name:'Malevolent Shrine',cost:100,damage:410,range:12}},
 {id:'luffy',name:'MONKEY D. LUFFY',tag:'ONE PIECE · GEAR FIFTH',short:'LUFFY',initial:'麦',color:0xffd16d,accent:0x9a3b37,hp:1320,energy:100,style:'UNPREDICTABLE',moves:[
  {id:'strike',name:'Gum-Gum Pistol',type:'STRIKE',cost:0,damage:82,range:3.5,cd:.38,desc:'Elastic punch'},
  {id:'blast',name:'Dawn Rocket',type:'BLAST',projectile:true,cost:17,damage:110,range:9,cd:1.1,desc:'Stretching strike'},
  {id:'special',name:'White Star Gun',type:'SPECIAL',cost:30,damage:190,range:4.2,cd:3.4,desc:'Gear Fifth impact'},
  {id:'support',name:'Toon Force',type:'SUPPORT',cost:24,damage:0,range:0,cd:8,desc:'Recover and evade'}
 ],ultimate:{name:'Bajrang Impact',cost:100,damage:430,range:14}},
 {id:'goku',name:'SON GOKU',tag:'DRAGON BALL · SAIYAN WARRIOR',short:'GOKU',initial:'悟',color:0xffa14d,accent:0x2457a3,hp:1240,energy:100,style:'BALANCED',moves:[
  {id:'strike',name:'Dragon Combo',type:'STRIKE',cost:0,damage:74,range:2.8,cd:.36,desc:'Martial arts chain'},
  {id:'blast',name:'Ki Blast',type:'BLAST',projectile:true,cost:15,damage:100,range:12,cd:.9,desc:'Focused ki shot'},
  {id:'special',name:'Kamehameha',type:'SPECIAL',projectile:true,speed:22,cost:30,damage:185,range:14,cd:3.2,desc:'Charged beam'},
  {id:'support',name:'Instant Transmission',type:'SUPPORT',cost:25,damage:0,range:0,cd:8,desc:'Perfect reposition'}
 ],ultimate:{name:'Spirit Bomb',cost:100,damage:420,range:15}}
];

const toonGradient=new THREE.DataTexture(new Uint8Array([36,42,58,255,118,130,148,255,255,255,255,255]),3,1,THREE.RGBAFormat);
toonGradient.minFilter=THREE.NearestFilter;toonGradient.magFilter=THREE.NearestFilter;toonGradient.generateMipmaps=false;toonGradient.needsUpdate=true;
const mat=(color)=>new THREE.MeshToonMaterial({color,gradientMap:toonGradient});
function capsule(parent,a,b,r,color){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),dir=end.clone().sub(start),mesh=new THREE.Mesh(new THREE.CapsuleGeometry(r,Math.max(.01,dir.length()-r*2),4,8),mat(color));mesh.position.copy(start).add(end).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());mesh.castShadow=true;parent.add(mesh);return mesh;}
function sphere(parent,pos,scale,color,segments=16){const m=new THREE.Mesh(new THREE.SphereGeometry(1,segments,12),mat(color));m.position.set(...pos);m.scale.set(...scale);m.castShadow=true;parent.add(m);return m;}
function cone(parent,pos,r,h,color,rot=0){const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,7),mat(color));m.position.set(...pos);m.rotation.z=rot;m.castShadow=true;parent.add(m);return m;}
function makeFighter(def){
 const root=new THREE.Group(),rig=new THREE.Group();root.add(rig);
 const skin=def.id==='sukuna'?0xf0b1a0:def.id==='goku'?0xf0c19b:0xf4d5c2;
 const dark=def.id==='gojo'?0x101a31:def.id==='sukuna'?0x3c1729:def.id==='luffy'?0x9d292c:0x2056a3;
 const body=def.id==='goku'?0xff8c24:def.id==='luffy'?0xd94236:def.id==='sukuna'?0x30202a:0x17233d;
 sphere(rig,[0,1.52,0],[.43,.56,.28],body);
 sphere(rig,[0,1.12,0],[.31,.24,.24],dark);
 sphere(rig,[0,2.28,0],[.34,.39,.31],skin,20);
 // Distinctive hair silhouettes and head accessories.
 if(def.id==='gojo'){
  sphere(rig,[0,2.56,-.02],[.37,.22,.34],0xe9f5ff);
  for(let i=0;i<9;i++){const a=i/9*Math.PI*2;cone(rig,[Math.cos(a)*.23,2.73+Math.sin(i*2)*.035,Math.sin(a)*.2],.12,.42,0xf4f8ff,Math.sin(a)*.7);}
  sphere(rig,[0,2.32,.286],[.34,.105,.07],0x101a2a);
 }else if(def.id==='sukuna'){
  sphere(rig,[0,2.54,-.01],[.36,.19,.32],0x241927);
  for(let i=0;i<7;i++)cone(rig,[(i-3)*.085,2.68+Math.abs(i-3)*.015,-.04],.09,.34,0x281927,(i-3)*.13);
  for(const side of [-1,1]){const mark=sphere(rig,[side*.19,2.34,.275],[.07,.018,.012],0x8d3349,8);mark.rotation.z=side*.45;}
 }else if(def.id==='luffy'){
  sphere(rig,[0,2.56,-.03],[.35,.17,.32],0x241b17);
  const hat=new THREE.Mesh(new THREE.CylinderGeometry(.39,.31,.13,20),mat(0xdcae61));hat.position.set(0,2.72,-.015);hat.castShadow=true;rig.add(hat);
  sphere(rig,[0,2.82,-.015],[.24,.11,.25],0xc9954d);
  sphere(rig,[0,2.25,.29],[.37,.09,.035],0x4b1d1c);
 }else{
  sphere(rig,[0,2.58,-.02],[.37,.18,.34],0x241c1b);
  for(let i=0;i<8;i++)cone(rig,[(i-3.5)*.09,2.72+Math.sin(i*2)*.07,-.02],.13,.43,0x211a18,(i-3.5)*.18);
 }
 // Neck, arms, gloves, legs and boots; pivots remain independently animatable.
 sphere(rig,[0,1.91,0],[.14,.18,.14],skin);
 const limbs={arms:[],legs:[]};
 for(const side of [-1,1]){
  const armPivot=new THREE.Group();armPivot.position.set(side*.43,1.79,0);rig.add(armPivot);
  capsule(armPivot,[0,0,0],[side*.19,-.37,.02],.13,body);
  capsule(armPivot,[side*.19,-.37,.02],[side*.19,-.66,.12],.105,skin);
  sphere(armPivot,[side*.19,-.66,.12],[.13,.12,.13],def.id==='goku'?0xf0d0a7:skin,10);
  limbs.arms.push(armPivot);
  const legPivot=new THREE.Group();legPivot.position.set(side*.19,1.02,0);rig.add(legPivot);
  capsule(legPivot,[0,0,0],[side*.04,-.44,.03],.15,dark);
  capsule(legPivot,[side*.04,-.44,.03],[side*.05,-.85,.13],.12,body);
  sphere(legPivot,[side*.05,-.88,.19],[.15,.1,.24],def.id==='goku'?0x25212a:dark,10);
  limbs.legs.push(legPivot);
 }
 if(def.id==='goku'){sphere(rig,[0,1.48,.285],[.24,.32,.025],0x253e86,10);sphere(rig,[0,1.16,.25],[.18,.08,.025],0xf0d7a0,10);}
 if(def.id==='luffy'){sphere(rig,[0,1.57,.28],[.29,.28,.025],0xffd0a0,10);}
 if(def.id==='sukuna'){for(let i=0;i<3;i++){const line=sphere(rig,[.08+i*.035,1.67,.29],[.13,.018,.01],0x8d3349,8);line.rotation.z=.4;}}
 if(def.id==='gojo'){const collar=new THREE.Mesh(new THREE.TorusGeometry(.25,.035,6,16),mat(0x263b60));collar.position.set(0,1.93,0);collar.rotation.x=Math.PI/2;rig.add(collar);}
 // Inked silhouette outline and hard three-band cel shading.
 rig.traverse(obj=>{if(obj.isMesh&&obj.material?.isMeshToonMaterial){const outline=new THREE.Mesh(obj.geometry,new THREE.MeshBasicMaterial({color:0x0a1220,side:THREE.BackSide,depthWrite:false}));outline.scale.setScalar(1.035);outline.renderOrder=-1;outline.userData.outline=true;obj.add(outline);}});
 // Ground shadow + aura ring.
 const aura=new THREE.Mesh(new THREE.TorusGeometry(.75,.018,5,40),new THREE.MeshBasicMaterial({color:def.color,transparent:true,opacity:.42}));aura.rotation.x=Math.PI/2;aura.position.y=.035;root.add(aura);
 const shadow=new THREE.Mesh(new THREE.CircleGeometry(.55,24),new THREE.MeshBasicMaterial({color:0x02050b,transparent:true,opacity:.5}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.02;shadow.scale.set(1.3,.7,1);root.add(shadow);
 root.userData={rig,limbs,aura,def,phase:Math.random()*6};
 return root;
}
export {makeFighter};
