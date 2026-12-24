import * as THREE from 'three';

export function buildShinjukuStage(){
 const root=new THREE.Group();root.name='SHINJUKU_RUINS_FALLBACK';
 const asphalt=new THREE.MeshStandardMaterial({color:0x171c27,roughness:.96,metalness:.04});
 const concrete=new THREE.MeshStandardMaterial({color:0x343846,roughness:.94});
 const darkConcrete=new THREE.MeshStandardMaterial({color:0x242b39,roughness:.98});
 const glass=new THREE.MeshStandardMaterial({color:0x152d43,emissive:0x17354b,emissiveIntensity:.34,roughness:.28,metalness:.42});
 const warmGlass=new THREE.MeshStandardMaterial({color:0x463b38,emissive:0x9a5132,emissiveIntensity:.18,roughness:.45});
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(90,90),asphalt);
 ground.rotation.x=-Math.PI/2;ground.position.y=-.12;ground.receiveShadow=true;root.add(ground);
 const arena=new THREE.Mesh(new THREE.PlaneGeometry(34,28),new THREE.MeshStandardMaterial({color:0x252b38,roughness:.92,metalness:.08}));
 arena.rotation.x=-Math.PI/2;arena.position.y=-.015;arena.receiveShadow=true;root.add(arena);

 // Faded road markings and a broken central intersection.
 const markings=new THREE.Group();root.add(markings);
 const lineMat=new THREE.MeshBasicMaterial({color:0x9aa0a8,transparent:true,opacity:.28});
 for(let z=-10;z<=10;z+=4){
  const dash=new THREE.Mesh(new THREE.BoxGeometry(.12,.012,1.45),lineMat);
  dash.position.set(0,.002,z);markings.add(dash);
 }
 const crosswalkMat=new THREE.MeshBasicMaterial({color:0x7d8793,transparent:true,opacity:.17});
 for(let i=0;i<7;i++){
  const stripe=new THREE.Mesh(new THREE.BoxGeometry(3.8,.01,.16),crosswalkMat);
  stripe.position.set(-10+i*.62,.003,-10.5);markings.add(stripe);
 }

 // Ruined mid-rise blocks frame the arena without blocking the fight camera.
 const buildings=[
  [-25,-15,9,19,8],[-27,2,8,14,7],[-23,20,11,22,9],
  [25,-18,10,22,8],[27,1,8,16,7],[23,20,12,24,9],
  [-11,-29,12,17,8],[10,-30,14,21,9],[-9,29,13,18,8],[11,29,11,20,8]
 ];
 const windowMatrices=[],windowColors=[];
 const dummy=new THREE.Object3D();
 let seed=9127;const random=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
 for(let n=0;n<buildings.length;n++){
  const [x,z,w,h,d]=buildings[n];
  const material=new THREE.MeshStandardMaterial({color:[0x343b49,0x292f3c,0x3d3c43,0x252e3b][n%4],roughness:.96});
  const tower=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  tower.position.set(x,h/2-.08,z);tower.castShadow=true;tower.receiveShadow=true;root.add(tower);
  const floors=Math.floor(h/3.1),cols=Math.max(2,Math.floor(w/1.8));
  for(let floor=0;floor<floors;floor++)for(let col=0;col<cols;col++){
   const px=x-w/2+.9+col*((w-1.8)/Math.max(1,cols-1)),py=1.25+floor*2.75;
   for(const side of [-1,1]){
    dummy.position.set(px,py,z+side*(d/2+.035));dummy.rotation.set(0,side<0?Math.PI:0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();windowMatrices.push(dummy.matrix.clone());windowColors.push(random()>.84?0x7c9baf:0x253b4c);
   }
   for(const side of [-1,1]){
    dummy.position.set(x+side*(w/2+.035),py,z-d/2+.8+col*((d-1.6)/Math.max(1,cols-1)));dummy.rotation.set(0,side*Math.PI/2,0);dummy.scale.set(1,1,1);dummy.updateMatrix();windowMatrices.push(dummy.matrix.clone());windowColors.push(random()>.9?0x8d6a53:0x253b4c);
   }
  }
  // Broken roofline chunks create an irregular silhouette.
  for(let piece=0;piece<3;piece++){
   const chunk=new THREE.Mesh(new THREE.BoxGeometry(w*(.18+random()*.22),.55+random()*.7,d*.3),darkConcrete);
   chunk.position.set(x-w*.35+random()*w*.7,h+.12+random()*.22,z-d*.25+random()*d*.5);
   chunk.rotation.set((random()-.5)*.16,random()*.3,(random()-.5)*.2);chunk.castShadow=true;root.add(chunk);
  }
 }
 const windows=new THREE.InstancedMesh(new THREE.BoxGeometry(.48,.68,.075),glass,windowMatrices.length);
 for(let i=0;i<windowMatrices.length;i++){windows.setMatrixAt(i,windowMatrices[i]);windows.setColorAt(i,new THREE.Color(windowColors[i]));}
 windows.instanceMatrix.needsUpdate=true;if(windows.instanceColor)windows.instanceColor.needsUpdate=true;root.add(windows);

 // Broken concrete, slabs and asphalt fragments around the playable center.
 const rubbleGeo=new THREE.DodecahedronGeometry(1,0),rubbleMat=new THREE.MeshStandardMaterial({color:0x62616a,roughness:1});
 const rubble=new THREE.InstancedMesh(rubbleGeo,rubbleMat,72);
 for(let i=0;i<72;i++){
  const angle=random()*Math.PI*2,radius=12+random()*14;
  dummy.position.set(Math.cos(angle)*radius,.12+random()*.25,Math.sin(angle)*radius);
  dummy.rotation.set(random()*Math.PI,random()*Math.PI,random()*Math.PI);
  const size=.22+random()*.85;dummy.scale.set(size,size*(.35+random()*.6),size);dummy.updateMatrix();rubble.setMatrixAt(i,dummy.matrix);
 }
 rubble.instanceMatrix.needsUpdate=true;rubble.castShadow=true;root.add(rubble);
 const slabGeo=new THREE.BoxGeometry(1.7,.24,.95),slabs=new THREE.InstancedMesh(slabGeo,concrete,22);
 for(let i=0;i<22;i++){
  const angle=random()*Math.PI*2,radius=10+random()*13;
  dummy.position.set(Math.cos(angle)*radius,.12,Math.sin(angle)*radius);dummy.rotation.set(0,random()*Math.PI,random()*.18);dummy.scale.set(.55+random(),.7+random()*.5,.65+random());dummy.updateMatrix();slabs.setMatrixAt(i,dummy.matrix);
 }
 slabs.instanceMatrix.needsUpdate=true;slabs.castShadow=true;root.add(slabs);

 // Concrete traffic barriers define the combat zone.
 for(let i=0;i<12;i++){
  const angle=i/12*Math.PI*2;
  const barrier=new THREE.Mesh(new THREE.BoxGeometry(2.6,.72,.55),i%2?concrete:darkConcrete);
  barrier.position.set(Math.cos(angle)*16,.36,Math.sin(angle)*13);barrier.rotation.y=-angle;barrier.castShadow=true;root.add(barrier);
 }

 // Four damaged street lights provide warm/cool contrast against the blue arena key light.
 for(const [x,z,sign] of [[-13,-13,1],[13,-13,-1],[-14,13,1],[14,13,-1]]){
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,6.2,8),darkConcrete);
  pole.position.set(x,3.1,z);pole.castShadow=true;root.add(pole);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(1.8,.12,.14),darkConcrete);
  arm.position.set(x+sign*.82,6.05,z);arm.rotation.z=-sign*.12;root.add(arm);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),new THREE.MeshBasicMaterial({color:0x9bdcff}));
  bulb.position.set(x+sign*1.55,5.96,z);root.add(bulb);
  const light=new THREE.PointLight(0x75bfff,5,13,2);light.position.copy(bulb.position);root.add(light);
 }

 // Hairline fractures across the asphalt are drawn as a single lightweight line object.
 const crackPoints=[];
 for(let i=0;i<24;i++){
  const x=(random()-.5)*29,z=(random()-.5)*23,angle=random()*Math.PI*2,length=.7+random()*2.8;
  const steps=4;let px=x,pz=z;
  for(let j=0;j<steps;j++){
   const nx=px+Math.cos(angle+(random()-.5)*.8)*length/steps,nz=pz+Math.sin(angle+(random()-.5)*.8)*length/steps;
   crackPoints.push(new THREE.Vector3(px,.012,pz),new THREE.Vector3(nx,.012,nz));px=nx;pz=nz;
  }
 }
 const crackGeo=new THREE.BufferGeometry().setFromPoints(crackPoints);
 root.add(new THREE.LineSegments(crackGeo,new THREE.LineBasicMaterial({color:0x090d15,transparent:true,opacity:.82})));

 const boundary=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(34,.03,28)),new THREE.LineBasicMaterial({color:0x5b8eb7,transparent:true,opacity:.25}));
 boundary.position.y=.025;root.add(boundary);
 return root;
}
