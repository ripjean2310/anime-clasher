import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';

const REQUIRED = ['Idle','Walk','Run','Dash','Guard','HitLight','HitHeavy','Knockdown','GetUp'];
export class CharacterLoader {
  constructor(){ this.loader = new GLTFLoader(); }
  async load(url, label){
    const gltf = await this.loader.loadAsync(url);
    const root = gltf.scene;
    root.name = label;
    root.traverse(o=>{
      if(o.isMesh){
        o.castShadow = true; o.receiveShadow = true;
        o.frustumCulled = true;
        if(o.material){o.material.userData = {...o.material.userData, animeClashMaterial:true};}
      }
    });
    const clips = new Map(gltf.animations.map(c=>[c.name,c]));
    const missing = REQUIRED.filter(n=>!clips.has(n));
    const mixer = new THREE.AnimationMixer(root);
    const actions = new Map();
    for(const [name,clip] of clips) actions.set(name,mixer.clipAction(clip));
    return {root,mixer,actions,clips,missing,meta:gltf.userData||{}};
  }
  play(actor, name, {fade=.12, loop=true}={}){
    const action = actor.actions.get(name);
    if(!action) return false;
    for(const [key,other] of actor.actions) if(key!==name && other.isRunning()) other.fadeOut(fade);
    action.reset().fadeIn(fade);
    action.setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce, loop?Infinity:1);
    action.clampWhenFinished = !loop;
    action.play();
    return true;
  }
}
