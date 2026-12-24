import * as THREE from 'three';
export class InputController{
 constructor(canvas){this.keys={};this.move=new THREE.Vector2();this.actions=[];this.drag=null;this.bind(canvas);}
 bind(canvas){
  window.addEventListener('keydown',e=>{this.keys[e.key.toLowerCase()]=true;});
  window.addEventListener('keyup',e=>{this.keys[e.key.toLowerCase()]=false;});
  canvas.addEventListener('pointerdown',e=>{this.drag={x:e.clientX,y:e.clientY,pointerId:e.pointerId};});
  window.addEventListener('pointerup',e=>{if(!this.drag||this.drag.pointerId===e.pointerId)this.drag=null;});
  window.addEventListener('pointercancel',()=>{this.drag=null;});
  window.addEventListener('blur',()=>{this.keys={};this.move.set(0,0);this.actions.push({type:'guard',down:false});});
  window.addEventListener('pointermove',e=>{if(this.drag&&this.drag.pointerId===e.pointerId){this.actions.push({type:'orbit',dx:e.clientX-this.drag.x,dy:e.clientY-this.drag.y});this.drag.x=e.clientX;this.drag.y=e.clientY;}});
  const stick=document.getElementById('stick'),nub=stick.querySelector('span');let pid=null;
  stick.addEventListener('pointerdown',e=>{pid=e.pointerId;stick.setPointerCapture(pid);this.updateStick(e,stick,nub);});
  stick.addEventListener('pointermove',e=>{if(e.pointerId===pid)this.updateStick(e,stick,nub);});
  const release=()=>{pid=null;this.move.set(0,0);nub.style.transform='translate(0,0)';};
  stick.addEventListener('pointerup',release);stick.addEventListener('pointercancel',release);
  document.querySelectorAll('[data-action]').forEach(btn=>{
   const action=btn.dataset.action;
   btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);this.actions.push({type:action,down:true});btn.classList.add('pressed');});
   const up=()=>{btn.classList.remove('pressed');if(action==='guard')this.actions.push({type:'guard',down:false});};
   btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('lostpointercapture',up);
  });
 }
 updateStick(e,stick,nub){const r=stick.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2);this.move.set(Math.max(-1,Math.min(1,x)),Math.max(-1,Math.min(1,y)));nub.style.transform=`translate(${this.move.x*25}px,${this.move.y*25}px)`;}
 consume(){const a=this.actions.splice(0);return a;}
 axis(){let x=this.move.x,z=this.move.y;if(this.keys.a||this.keys.arrowleft)x=-1;if(this.keys.d||this.keys.arrowright)x=1;if(this.keys.w||this.keys.arrowup)z=-1;if(this.keys.s||this.keys.arrowdown)z=1;return new THREE.Vector2(x,z).clampLength(0,1);}
 keyActions(){const map={j:'light',u:'blue',i:'red',o:'ultimate',l:'dash',p:'domain',' ':'clash'};for(const [key,type] of Object.entries(map)){if(this.keys[key]&&!this.keys['_'+key]){this.actions.push({type,down:true});this.keys['_'+key]=true;}if(!this.keys[key])this.keys['_'+key]=false;}if(!!this.keys.k!==!!this.keys._guard){this.actions.push({type:'guard',down:!!this.keys.k});this.keys._guard=!!this.keys.k;}}
}
