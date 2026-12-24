import * as THREE from 'three';
const ramp=(()=>{const t=new THREE.DataTexture(new Uint8Array([35,40,58,255,104,119,145,255,190,205,225,255,255,255,255,255]),4,1,THREE.RGBAFormat);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t;})();
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export function createAnimeFighter(id){
 const gojo=id==='gojo',root=new THREE.Group();root.name=id.toUpperCase()+'_ANIME_RIG';
 const palette=gojo?{skin:0xf0c9b7,hair:0xeaf4ff,hair2:0xb8d7f5,cloth:0x101b31,hi:0x263b60,accent:0x62cfff,eye:0x35caff,mark:0x0b1324,pants:0x10182a,shoe:0x080e1a}:{skin:0xe6a98e,hair:0xf08a9e,hair2:0x9c344d,cloth:0x211b27,hi:0x554052,accent:0xff526c,eye:0xf12e51,mark:0x8c1c37,pants:0x211b27,shoe:0x130f18};
 const m={};for(const k in palette)m[k]=new THREE.MeshToonMaterial({color:palette[k],gradientMap:ramp,emissive:k==='accent'||k==='eye'?palette[k]:0,emissiveIntensity:k==='accent'||k==='eye'?.08:0});
 const edge=new THREE.MeshBasicMaterial({color:0x080b16,side:THREE.BackSide});
 const g={sphere:new THREE.SphereGeometry(1,20,16),capsule:new THREE.CapsuleGeometry(.5,.8,6,12),cylinder:new THREE.CylinderGeometry(1,1,1,12),box:new THREE.BoxGeometry(1,1,1)};
 const rig={};
 const bone=(n,p,x,y,z)=>{const o=new THREE.Group();o.name=n;o.position.set(x,y,z);p.add(o);rig[n]=o;return o;};
 const mesh=(p,geo,mat,pos,scale,rot=[0,0,0])=>{const a=new THREE.Mesh(geo,mat);a.position.copy(pos);a.scale.set(...scale);a.rotation.set(...rot);a.castShadow=true;a.receiveShadow=true;p.add(a);const e=new THREE.Mesh(geo,edge);e.position.copy(a.position);e.rotation.copy(a.rotation);e.scale.copy(a.scale).multiplyScalar(1.022);p.add(e);return a;};
 const sph=(p,mat,pos,sc)=>mesh(p,g.sphere,mat,V(...pos),sc);
 const cap=(p,mat,pos,sc,rot)=>mesh(p,g.capsule,mat,V(...pos),sc,rot);
 const box=(p,mat,pos,sc,rot)=>mesh(p,g.box,mat,V(...pos),sc,rot);
 const pelvis=bone('Rig_Pelvis',root,0,.92,0);sph(pelvis,m.pants,[0,0,0],[.34,.25,.23]);
 const torso=bone('Rig_Torso',pelvis,0,.16,0);cap(torso,m.cloth,[0,.31,0],[.37,.52,.24]);sph(torso,m.hi,[0,.58,0],[.38,.22,.24]);mesh(torso,g.cylinder,m.hi,V(0,.73,0),[.28,.12,.28]);cap(torso,m.cloth,[0,.84,0],[.18,.24,.18]);
 if(gojo){box(torso,m.hi, V(-.24,.4,.02),[.12,.48,.28],[0,0,-.22]);box(torso,m.hi,V(.24,.4,.02),[.12,.48,.28],[0,0,.22]);}
 else{box(torso,m.skin,V(0,.43,.22),[.25,.32,.025]);for(let i=0;i<5;i++){box(torso,m.mark,V(-.17,.3+i*.045,.24),[.045,.016,.012],[0,0,-.3]);box(torso,m.mark,V(.17,.3+i*.045,.24),[.045,.016,.012],[0,0,.3]);}}

 // Character-specific silhouette details: Gojo's high collar / blindfold, Sukuna's robes / markings.
 if(gojo){
  box(torso,m.cloth,V(0,.82,.13),[.46,.2,.22],[0,0,0]);
  box(torso,m.hi,V(-.12,.72,.2),[.12,.22,.06],[0,0,-.32]);
  box(torso,m.hi,V(.12,.72,.2),[.12,.22,.06],[0,0,.32]);
 }else{
  box(torso,m.mark,V(0,.12,.255),[.48,.12,.035]);
  box(torso,m.accent,V(0,.07,.279),[.5,.045,.018]);
  box(torso,m.hi,V(-.27,.45,.02),[.1,.56,.28],[0,0,-.16]);
  box(torso,m.hi,V(.27,.45,.02),[.1,.56,.28],[0,0,.16]);
  for(const side of [-1,1]){
   box(torso,m.mark,V(side*.22,.53,.17),[.025,.28,.025],[0,0,side*.25]);
   box(torso,m.mark,V(side*.3,.34,.09),[.022,.2,.025],[0,0,side*-.35]);
  }
 }
 const neck=bone('Rig_Neck',torso,0,.78,0);mesh(neck,g.cylinder,m.skin,V(0,.08,0),[.105,.18,.105]);
 const head=bone('Rig_Head',neck,0,.19,0);sph(head,m.skin,[0,.12,0],[.225,.285,.205]);sph(head,m.skin,[0,-.01,.04],[.17,.15,.17]);sph(head,m.skin,[-.22,.12,0],[.045,.07,.05]);sph(head,m.skin,[.22,.12,0],[.045,.07,.05]);sph(head,m.skin,[0,.1,.2],[.03,.04,.03]);
 for(const s of [-1,1]){sph(head,m.mark,[s*.09,.155,.18],[.052,.025,.012]);sph(head,m.eye,[s*.09,.155,.195],[.026,.012,.009]);box(head,m.mark,V(s*.09,.198,.18),[.075,.018,.014],[0,0,s*-.12]);}
 if(gojo){box(head,m.mark,V(0,.16,.204),[.405,.115,.052]);box(head,m.hi,V(0,.16,.235),[.33,.022,.014]);box(head,m.mark,V(-.205,.16,.035),[.035,.105,.34],[0,0,-.08]);box(head,m.mark,V(.205,.16,.035),[.035,.105,.34],[0,0,.08]);}
 else{for(const s of [-1,1]){box(head,m.mark,V(s*.145,.12,.185),[.022,.14,.014],[0,0,s*.18]);box(head,m.mark,V(s*.09,.04,.196),[.105,.022,.014],[0,0,s*.3]);box(head,m.mark,V(s*.19,.22,.15),[.022,.08,.014],[0,0,s*.35]);box(head,m.mark,V(s*.055,.25,.178),[.018,.07,.012],[0,0,s*-.28]);}box(head,m.mark,V(0,.27,.175),[.14,.022,.014]);box(head,m.mark,V(0,.08,.205),[.16,.018,.012]);}
 const hair=bone('Rig_Hair',head,0,.31,-.015);sph(hair,m.hair,[0,.01,0],[.235,.18,.215]);
 for(let i=0;i<(gojo?10:12);i++){const a=i/(gojo?10:12)*Math.PI*2;const cone=mesh(hair,new THREE.ConeGeometry(1,1,7),i%3?m.hair:m.hair2,V(Math.cos(a)*.15,.19,Math.sin(a)*.14),[.075,gojo?.3:.27,.075],[Math.sin(a)*.25,0,-Math.cos(a)*.5]);cone.position.y+=.1;}

 // Distinct fringe shapes make the two silhouettes readable even at arena camera distance.
 const spikeGeo=new THREE.ConeGeometry(1,1,7);
 if(gojo){
  for(let i=0;i<7;i++){
   const x=-.18+i*.06;
   const spike=mesh(hair,spikeGeo,i%2?m.hair:m.hair2,V(x,.11,.16),[.055,.22,.052],[.42,0,(i-3)*-.12]);
   spike.position.z+=.025;
  }
  for(let i=0;i<5;i++){
   const x=-.19+i*.095;
   mesh(hair,spikeGeo,m.hair,V(x,.27,-.015),[.07,.2,.07],[0,0,(i-2)*-.22]);
  }
 }else{
  for(let i=0;i<5;i++){
   const x=-.17+i*.085;
   mesh(hair,spikeGeo,i%2?m.hair:m.hair2,V(x,.09,.17),[.06,.19,.055],[.52,0,(i-2)*-.16]);
  }
  for(let i=0;i<4;i++){
   const x=-.18+i*.12;
   mesh(hair,spikeGeo,m.hair,V(x,.24,-.035),[.075,.16,.07],[0,0,(i-1.5)*-.24]);
  }
 }
 const armL=bone('Rig_UpperArm_L',torso,-.42,.62,0),armR=bone('Rig_UpperArm_R',torso,.42,.62,0);
 for(const [s,a] of [[-1,armL],[1,armR]]){cap(a,m.cloth,[0,-.19,0],[.135,.31,.14],[0,0,s*-.18]);sph(a,m.hi,[0,-.37,0],[.14,.15,.14]);const f=bone(s<0?'Rig_Forearm_L':'Rig_Forearm_R',a,0,-.39,0);cap(f,m.cloth,[0,-.19,0],[.115,.29,.12]);sph(f,m.skin,[0,-.39,.015],[.095,.105,.095]);const h=bone(s<0?'Rig_Hand_L':'Rig_Hand_R',f,0,-.43,.025);sph(h,m.skin,[0,0,0],[.09,.105,.065]);for(let j=0;j<4;j++)cap(h,m.skin,[-.055+j*.037,-.095,.015],[.018,.075,.02]);rig[s<0?'Socket_Hand_L':'Socket_Hand_R']=h;if(!gojo)box(f,m.mark,V(0,-.15,.105),[.025,.14,.012],[0,0,s*.3]);}
 const legL=bone('Rig_Thigh_L',pelvis,-.19,-.1,0),legR=bone('Rig_Thigh_R',pelvis,.19,-.1,0);
 for(const [s,l] of [[-1,legL],[1,legR]]){cap(l,m.pants,[0,-.24,0],[.16,.34,.17]);const sh=bone(s<0?'Rig_Shin_L':'Rig_Shin_R',l,0,-.48,0);cap(sh,m.pants,[0,-.22,0],[.125,.31,.13]);sph(sh,m.shoe,[0,-.46,.06],[.14,.09,.22]);}
 if(gojo)for(const s of [-1,1])box(pelvis,m.hi,V(s*.2,-.2,-.12),[.2,.52,.06],[s*.12,0,s*-.12]);
 const chest=bone('Socket_Chest',torso,0,.48,.26),headSocket=bone('Socket_Head',head,0,.2,.1),center=bone('Socket_FX_Center',torso,0,.28,.32);
 const clips=new Map(),track=(n,a,vals,dur)=>new THREE.NumberKeyframeTrack(n+'.rotation['+a+']',[0,dur*.16,dur*.38,dur*.62,dur],vals);
 const pose=(name,dur,entries)=>clips.set(name,new THREE.AnimationClip(name,dur,entries.map(e=>track(e[0],e[1],e[2],dur))));
 const P=(n,a,v)=>[n,a,v];
 pose('Idle',1.2,[P('Rig_Torso','z',[0,.018,-.012,.018,0]),P('Rig_Head','x',[0,-.025,0,.02,0]),P('Rig_UpperArm_L','x',[0,.04,-.02,.04,0]),P('Rig_UpperArm_R','x',[0,-.04,.02,-.04,0])]);
 pose('Walk',.72,[P('Rig_Thigh_L','x',[.48,-.48,.48,-.48,.48]),P('Rig_Thigh_R','x',[-.48,.48,-.48,.48,-.48]),P('Rig_UpperArm_L','x',[-.35,.35,-.35,.35,-.35]),P('Rig_UpperArm_R','x',[.35,-.35,.35,-.35,.35]),P('Rig_Torso','z',[0,.04,0,-.04,0])]);
 pose('Run',.48,[P('Rig_Thigh_L','x',[.8,-.8,.8,-.8,.8]),P('Rig_Thigh_R','x',[-.8,.8,-.8,.8,-.8]),P('Rig_UpperArm_L','x',[-.65,.65,-.65,.65,-.65]),P('Rig_UpperArm_R','x',[.65,-.65,.65,-.65,.65]),P('Rig_Torso','x',[-.18,-.24,-.12,-.2,-.18])]);
 pose('Dash',.34,[P('Rig_Torso','x',[-.42,-.55,-.25,-.12,0]),P('Rig_UpperArm_L','x',[-.8,-.5,.2,.1,0]),P('Rig_UpperArm_R','x',[-.8,-.5,.2,.1,0]),P('Rig_Thigh_L','x',[.9,.55,-.2,-.1,0]),P('Rig_Thigh_R','x',[-.7,-.3,.3,.1,0])]);
 pose('Guard',.5,[P('Rig_Torso','x',[-.08,-.12,-.08,-.1,-.08]),P('Rig_UpperArm_L','x',[-1.1,-1.25,-1.15,-1.1,-1.1]),P('Rig_UpperArm_R','x',[-1.1,-1.25,-1.15,-1.1,-1.1]),P('Rig_Forearm_L','x',[-.6,-.8,-.7,-.6,-.6]),P('Rig_Forearm_R','x',[-.6,-.8,-.7,-.6,-.6])]);
 pose('HitLight',.38,[P('Rig_Torso','z',[0,-.3,-.18,.08,0]),P('Rig_Head','z',[0,-.18,-.1,0,0])]);
 pose('HitHeavy',.55,[P('Rig_Torso','z',[0,-.55,-.35,.15,0]),P('Rig_Head','z',[0,-.3,-.12,0,0]),P('Rig_UpperArm_L','x',[0,.55,.2,0,0])]);
 pose('Knockdown',.7,[P('Rig_Torso','z',[0,-.6,-1.1,-1.35,-1.35]),P('Rig_Thigh_L','x',[0,.8,1.2,1.2,1.2]),P('Rig_Thigh_R','x',[0,-.7,-1,-1,-1])]);
 pose('GetUp',.75,[P('Rig_Torso','z',[-1.2,-.8,-.3,.1,0]),P('Rig_Thigh_L','x',[1.1,.7,.25,0,0]),P('Rig_Thigh_R','x',[-.9,-.6,-.2,0,0])]);
 pose('AttackLight_01',.48,[P('Rig_Torso','y',[0,-.35,-.65,.25,0]),P('Rig_UpperArm_R','x',[-.5,-1.1,-.2,.35,0]),P('Rig_Forearm_R','x',[-.2,-.7,-.15,.1,0]),P('Rig_Thigh_L','x',[0,.2,.4,-.1,0])]);
 pose('AttackLight_02',.5,[P('Rig_Torso','y',[0,.4,.72,-.25,0]),P('Rig_UpperArm_L','x',[-.4,-1.2,-.15,.25,0]),P('Rig_Forearm_L','x',[-.2,-.6,-.1,.1,0])]);
 pose('AttackLight_03',.62,[P('Rig_Torso','x',[0,-.4,-.85,.35,0]),P('Rig_UpperArm_R','x',[-1,-1.5,.25,.4,0]),P('Rig_UpperArm_L','x',[-.5,-.8,.15,.1,0]),P('Rig_Thigh_R','x',[0,-.35,.65,-.1,0])]);
 pose('Skill_Blue',.9,[P('Rig_Torso','x',[0,-.22,-.4,-.12,0]),P('Rig_UpperArm_R','x',[-.6,-1.2,-1.5,-.8,0]),P('Rig_Forearm_R','x',[-.2,-.7,-1.15,-.3,0]),P('Rig_UpperArm_L','x',[-.3,-.7,-.8,-.4,0])]);
 pose('Skill_Red',.95,[P('Rig_Torso','y',[0,-.45,-.8,.25,0]),P('Rig_UpperArm_R','x',[-1.2,-1.4,-.2,.5,0]),P('Rig_Forearm_R','x',[-.4,-.8,.2,.1,0]),P('Rig_Thigh_L','x',[0,.2,.4,-.1,0])]);
 pose('Skill_Purple',1.35,[P('Rig_Torso','x',[0,-.45,-.65,-.25,0]),P('Rig_UpperArm_L','x',[-.3,-1.3,-1.6,-1.2,0]),P('Rig_UpperArm_R','x',[-.3,-1.3,-1.6,-1.2,0]),P('Rig_Forearm_L','x',[-.2,-.8,-1.2,-.7,0]),P('Rig_Forearm_R','x',[-.2,-.8,-1.2,-.7,0])]);
 pose('Skill_Dismantle',.62,[P('Rig_Torso','y',[0,-.4,-.8,.2,0]),P('Rig_UpperArm_R','x',[-.7,-1.2,-.1,.3,0])]);
 pose('Skill_Cleave',.7,[P('Rig_Torso','z',[0,-.35,-.7,.25,0]),P('Rig_UpperArm_R','x',[-.8,-1.35,.25,.3,0]),P('Rig_Thigh_L','x',[0,.2,.5,-.1,0])]);
 pose('Domain_Activate',1.35,[P('Rig_Torso','x',[0,-.25,-.6,-.35,0]),P('Rig_UpperArm_L','x',[-.5,-1.45,-1.7,-1.3,0]),P('Rig_UpperArm_R','x',[-.5,-1.45,-1.7,-1.3,0]),P('Rig_Forearm_L','x',[-.2,-.9,-1.3,-.7,0]),P('Rig_Forearm_R','x',[-.2,-.9,-1.3,-.7,0])]);
 pose('Domain_Loop',1.1,[P('Rig_Torso','z',[0,.08,0,-.08,0]),P('Rig_UpperArm_L','x',[-1.1,-1.2,-1.1,-1.2,-1.1]),P('Rig_UpperArm_R','x',[-1.1,-1.2,-1.1,-1.2,-1.1])]);
 pose('Finisher',1.1,[P('Rig_Torso','x',[0,-.4,-.85,.2,0]),P('Rig_UpperArm_R','x',[-1.3,-1.6,-.1,.55,0]),P('Rig_UpperArm_L','x',[-.6,-.9,.2,.2,0]),P('Rig_Thigh_L','x',[0,.3,.65,-.1,0])]);
 pose('Victory',1.1,[P('Rig_Torso','x',[0,-.2,-.35,-.15,0]),P('Rig_UpperArm_R','x',[-.3,-1.3,-1.6,-1.3,-1.2]),P('Rig_UpperArm_L','x',[-.3,-.8,-1.1,-.8,-.7])]);
 const mixer=new THREE.AnimationMixer(root),actions=new Map();for(const [n,c] of clips)actions.set(n,mixer.clipAction(c));
 const bounds=new THREE.Box3().setFromObject(root);
 return {root,mixer,actions,clips,missing:[],sockets:{Socket_Hand_R:rig.Socket_Hand_R,Socket_Hand_L:rig.Socket_Hand_L,Socket_Chest:chest,Socket_Head:headSocket,Socket_FX_Center:center},meta:{groundOffset:-bounds.min.y,proceduralAnimeRig:true}};
}