import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';

const BASE_REQUIRED = ['Idle','Walk','Run','Dash','Guard','HitLight','HitHeavy','Knockdown','GetUp','AttackLight_01','AttackLight_02','AttackLight_03'];
const CHARACTER_REQUIRED = {
 GOJO:['Skill_Blue','Skill_Red','Skill_Purple','Domain_Activate','Domain_Loop','Victory'],
 SUKUNA:['Skill_Dismantle','Skill_Cleave','Domain_Activate','Domain_Loop','Victory']
};
function applyAnimeMaterial(material,rimColor){
  if(!material || !(material.isMeshStandardMaterial || material.isMeshPhysicalMaterial) || material.userData?.animeToonApplied)return;
  material.userData={...material.userData,animeToonApplied:true};
  material.onBeforeCompile=(shader)=>{
    shader.uniforms.uAnimeRimColor={value:new THREE.Color(rimColor)};
    shader.uniforms.uAnimeRimStrength={value:.28};
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
uniform vec3 uAnimeRimColor;
uniform float uAnimeRimStrength;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
float animeLuma=dot(outgoingLight,vec3(0.2126,0.7152,0.0722));
float animeBand=animeLuma>0.76?1.0:(animeLuma>0.42?0.82:0.62);
outgoingLight*=animeBand;
float animeRim=pow(1.0-max(dot(normalize(normal),normalize(vViewPosition)),0.0),3.0);
outgoingLight+=uAnimeRimColor*animeRim*uAnimeRimStrength;`);
  };
  material.customProgramCacheKey=()=> 'anime-clash-toon-v2-'+rimColor.toString(16);
  material.needsUpdate=true;
}
export class CharacterLoader {
  constructor(){ this.loader = new GLTFLoader(); }
  async load(url, label, {requireRig=true,requiredClips=null}={}){
    const gltf = await this.loader.loadAsync(url);
    let meshCount=0,skinnedMeshes=0;
    gltf.scene.traverse(o=>{if(o.isMesh)meshCount++;if(o.isSkinnedMesh)skinnedMeshes++;});
    if(meshCount===0)throw new Error(label+' GLB no contiene geometría de malla.');
    if(requireRig&&skinnedMeshes===0)throw new Error(label+' necesita un modelo 3D riggeado con SkinnedMesh y esqueleto.');
    if(requireRig&&gltf.animations.length===0)throw new Error(label+' no contiene clips de animación.');

    const root = gltf.scene;
    root.name = label;
    root.traverse(o=>{
      if(o.isMesh){
        o.castShadow = true; o.receiveShadow = true;
        o.frustumCulled = true;
        if(o.material){
          const materials=Array.isArray(o.material)?o.material:[o.material];
          for(const material of materials){material.userData={...material.userData,animeClashMaterial:true};applyAnimeMaterial(material,label==='GOJO'?0x8adfff:0xff536e);}
        }
      }
    });
    const clips = new Map(gltf.animations.map(c=>[c.name,c]));
    const required=requiredClips||[...BASE_REQUIRED,...(CHARACTER_REQUIRED[label]||[])];
    const missing = required.filter(n=>!clips.has(n));
    if(requireRig&&missing.length)throw new Error(label+' no cumple el contrato de animaciones. Faltan: '+missing.join(', '));
    const sockets={};
    const socketNames=new Set(['Socket_Hand_R','Socket_Hand_L','Socket_Chest','Socket_Head','Socket_FX_Center']);
    root.traverse(o=>{if(socketNames.has(o.name))sockets[o.name]=o;});
    const mixer = new THREE.AnimationMixer(root);
    const actions = new Map();
    for(const [name,clip] of clips) actions.set(name,mixer.clipAction(clip));
    const sourceRootY=root.position.y;
    const bounds=new THREE.Box3().setFromObject(root),sourceSize=bounds.getSize(new THREE.Vector3());
    if(requireRig&&(sourceSize.y<.6||sourceSize.y>4.5))throw new Error(label+' tiene una altura inválida ('+sourceSize.y.toFixed(2)+' unidades). Se esperaba un personaje humanoide.');
    const normalization=requireRig?1.8/sourceSize.y:1;
    if(requireRig)root.scale.multiplyScalar(normalization);
    const groundOffset=requireRig?-(bounds.min.y-sourceRootY)*normalization:0;
    root.position.y=groundOffset;
    const size=sourceSize.multiplyScalar(normalization);
    return {root,mixer,actions,clips,missing,sockets,meta:{...(gltf.userData||{}),groundOffset,normalization,validation:{meshCount,skinnedMeshes,clipCount:gltf.animations.length,bounds:{x:size.x,y:size.y,z:size.z},sourceBounds:{x:sourceSize.x/normalization,y:sourceSize.y/normalization,z:sourceSize.z/normalization}}}};
  }
  play(actor, name, {fade=.12, loop=true}={}){
    const action = actor.actions.get(name);
    if(!action) return false;
    if(actor.currentAction===name&&action.isRunning())return true;
    for(const [key,other] of actor.actions) if(key!==name && other.isRunning()) other.fadeOut(fade);
    actor.currentAction=name;
    action.reset().fadeIn(fade);
    action.setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce, loop?Infinity:1);
    action.clampWhenFinished = !loop;
    action.play();
    return true;
  }
}
