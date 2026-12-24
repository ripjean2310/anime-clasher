import * as THREE from 'three';

const vertex = `
varying vec2 vUv;
void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`;
const blueFragment = `
uniform float uTime; uniform float uStrength; varying vec2 vUv;
void main(){
 vec2 p=vUv-.5; float r=length(p);
 float swirl=sin(atan(p.y,p.x)*8.0-r*32.0-uTime*5.0);
 float core=1.0-smoothstep(0.0,.25,r);
 float ring=exp(-abs(r-(.22+.018*sin(uTime*3.0)))*55.0);
 float n=smoothstep(.3,.9,swirl*.5+.5);
 vec3 col=mix(vec3(.04,.18,.55),vec3(.25,.85,1.0),core+ring*.7+n*.22);
 float alpha=(core*.9+ring*.8+n*.2)*uStrength;
 gl_FragColor=vec4(col,alpha);
}`;
const redFragment = `
uniform float uTime; uniform float uStrength; varying vec2 vUv;
void main(){
 vec2 p=vUv-.5; float r=length(p);
 float pulse=.025*sin(uTime*8.0);
 float shell=exp(-abs(r-(.34+pulse))*35.0);
 float core=1.0-smoothstep(.0,.22,r);
 float arcs=pow(max(0.0,sin(atan(p.y,p.x)*11.0+uTime*2.0)),18.0)*smoothstep(.48,.2,r);
 vec3 c=mix(vec3(.35,.015,.045),vec3(1.0,.36,.18),core+shell+arcs);
 gl_FragColor=vec4(c,(core*.85+shell+arcs*.7)*uStrength);
}`;
const purpleFragment = `
uniform float uTime; uniform float uStrength; varying vec2 vUv;
void main(){
 vec2 p=vUv-.5; float r=length(p);
 float band=exp(-abs(p.x+.12*sin(p.y*9.0+uTime*2.0))*.0-abs(r-.24)*22.0);
 float core=1.0-smoothstep(.02,.25,r);
 float split=smoothstep(-.04,.04,p.x);
 vec3 c=mix(vec3(.12,.55,1.0),vec3(.72,.22,1.0),split);
 c=mix(c,vec3(1.0,.9,1.0),core*.75);
 gl_FragColor=vec4(c,(core*.9+band*.5)*uStrength);
}`;
function shaderMaterial(fragment,color){return new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uTime:{value:0},uStrength:{value:1}},blending:THREE.AdditiveBlending});}
export class VFXSystem{
 constructor(scene){this.scene=scene;this.effects=[];this.blue=shaderMaterial(blueFragment);this.red=shaderMaterial(redFragment);this.purple=shaderMaterial(purpleFragment);}
 spawn(type,position,direction=new THREE.Vector3(0,0,1)){
  const group=new THREE.Group();group.position.copy(position);group.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),direction.clone().normalize());
  let mesh,material,duration=1;
  if(type==='blue'||type==='red'||type==='purple'){
   material=type==='blue'?this.blue.clone():type==='red'?this.red.clone():this.purple.clone();
   mesh=new THREE.Mesh(new THREE.PlaneGeometry(type==='purple'?5.8:type==='red'?3.8:3.2,type==='purple'?5.8:type==='red'?3.8:3.2),material);
   mesh.rotation.y=0;duration=type==='purple'?2.2:1.1;
   if(type==='blue')group.scale.setScalar(.7);
  }else if(type==='dismantle'||type==='cleave'){
   const geo=new THREE.PlaneGeometry(type==='cleave'?5.5:7.5,.09);
   const mat=new THREE.MeshBasicMaterial({color:type==='cleave'?0xff4a65:0xffc5d0,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false});
   mesh=new THREE.Mesh(geo,mat);mesh.rotation.z=type==='cleave'?.45:-.22;duration=.32;
  }else if(type==='infinity'){
   const geo=new THREE.SphereGeometry(1.65,48,32);
   const mat=new THREE.MeshPhysicalMaterial({color:0x77dfff,transparent:true,opacity:.13,roughness:.05,metalness:.2,transmission:.8,thickness:.8,wireframe:false,side:THREE.DoubleSide});
   mesh=new THREE.Mesh(geo,mat);duration=.65;
  }else if(type==='domain'){
   const geo=new THREE.TorusGeometry(7,.12,12,100);
   const mat=new THREE.MeshBasicMaterial({color:0xff354e,transparent:true,opacity:.9});
   mesh=new THREE.Mesh(geo,mat);mesh.rotation.x=Math.PI/2;duration=4.5;
  }
  if(!mesh)return;
  group.add(mesh);this.scene.add(group);this.effects.push({group,mesh,material,duration,t:0,type});
  return group;
 }
 update(dt){for(let i=this.effects.length-1;i>=0;i--){const e=this.effects[i];e.t+=dt;const k=e.t/e.duration;if(e.material?.uniforms){e.material.uniforms.uTime.value=e.t;e.material.uniforms.uStrength.value=Math.sin(Math.PI*Math.min(1,k))*.95+.05;}if(e.type==='blue')e.group.scale.setScalar(.7+Math.sin(e.t*9)*.12);if(e.type==='domain'){e.mesh.rotation.z+=dt*.3;e.mesh.scale.setScalar(1+Math.sin(e.t*4)*.025);}if(k>=1){this.scene.remove(e.group);e.group.traverse(o=>{if(o.isMesh){o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();}});this.effects.splice(i,1);}}}
 clear(){for(const e of this.effects){this.scene.remove(e.group);e.group.traverse(o=>{if(o.isMesh){o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();}});}this.effects.length=0;}
}
