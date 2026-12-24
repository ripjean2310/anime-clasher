import * as THREE from 'three';
export class CameraRig {
  constructor(camera, controlsTarget){
    this.camera=camera; this.target=controlsTarget;
    this.look=new THREE.Vector3(); this.desired=new THREE.Vector3();
    this.shake=0; this.shakeSeed=0; this.mode='combat'; this.cinematicTime=0;
    this.cinematic=null; this.orbitYaw=0; this.orbitPitch=.28; this.orbitDistance=0;
  }
  impact(strength=1){this.shake=Math.max(this.shake,strength);this.shakeSeed+=17.13;}
  orbit(dx,dy){this.orbitYaw-=dx*.004;this.orbitPitch=THREE.MathUtils.clamp(this.orbitPitch+dy*.003,-.05,.8);}
  playCinematic(data){this.mode='cinematic';this.cinematic={...data,t:0};}
  update(dt,a,b){
    const mid=new THREE.Vector3().addVectors(a.position,b.position).multiplyScalar(.5);
    const distance=a.position.distanceTo(b.position);
    if(this.mode==='cinematic'&&this.cinematic){
      this.cinematic.t+=dt;
      const c=this.cinematic, k=Math.min(1,c.t/c.duration);
      const pos=new THREE.Vector3(...c.position), look=new THREE.Vector3(...c.lookAt);
      this.desired.lerpVectors(this.camera.position,pos,Math.min(1,dt*2.5));
      this.camera.position.lerp(pos,Math.min(1,dt*2.2));
      this.camera.lookAt(look);
      if(c.t>=c.duration){this.mode='combat';this.cinematic=null;}
    }else{
      const back=THREE.MathUtils.clamp(10+distance*.55,11,22);
      const yaw=this.orbitYaw, pitch=this.orbitPitch;
      const desired=new THREE.Vector3(mid.x+Math.sin(yaw)*back,mid.y+5.1+pitch*back,mid.z+Math.cos(yaw)*back);
      this.camera.position.lerp(desired,1-Math.exp(-dt*3.2));
      this.look.lerp(new THREE.Vector3(mid.x,mid.y+1.3,mid.z),1-Math.exp(-dt*5));
      this.camera.lookAt(this.look);
    }
    if(this.shake>0){
      this.shake=Math.max(0,this.shake-dt*5.5);
      const s=this.shake;
      this.camera.position.x+=Math.sin(this.shakeSeed+=dt*47)*s*.035;
      this.camera.position.y+=Math.cos(this.shakeSeed*1.7)*s*.025;
    }
  }
}
