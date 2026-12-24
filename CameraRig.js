import * as THREE from 'three';

export class CameraRig {
  constructor(camera, controlsTarget){
    this.camera=camera;
    this.target=controlsTarget;
    this.look=new THREE.Vector3();
    this.desired=new THREE.Vector3();
    this.shake=0;
    this.shakeSeed=0;
    this.baseFov=camera.fov;
    this.fovPulse=0;
    this.mode='combat';
    this.cinematic=null;
    this.orbitYaw=0;
    this.orbitPitch=.28;
    this.cinematicLook=new THREE.Vector3();
    this.cinematicStartPosition=new THREE.Vector3();
    this.cinematicStartLook=new THREE.Vector3();
    this.combatLook=new THREE.Vector3();
    this.initialized=false;
  }
  impact(strength=1){
    this.shake=Math.max(this.shake,strength);
    this.shakeSeed+=17.13;
    this.fovPulse=Math.max(this.fovPulse,Math.min(5.5,strength*2.8));
  }
  dashPulse(){this.fovPulse=Math.max(this.fovPulse,2.4);this.shake=Math.max(this.shake,.22);}
  technique(name){const amount=name==='purple'||name==='fuga'||name==='domain'?5.2:name==='red'||name==='cleave'?3.7:2.2;this.fovPulse=Math.max(this.fovPulse,amount);if(name==='purple'||name==='fuga'||name==='domain')this.shake=Math.max(this.shake,.42);}
  orbit(dx,dy){
    this.orbitYaw-=dx*.004;
    this.orbitPitch=THREE.MathUtils.clamp(this.orbitPitch+dy*.003,-.05,.8);
  }
  cancelCinematic(){
    if(!this.cinematic)return;
    this.look.copy(this.cinematicLook);
    this.mode='combat';
    this.cinematic=null;
    this.initialized=true;
  }
  playCinematic(data){
    this.cinematicStartPosition.copy(this.camera.position);
    this.cinematicStartLook.copy(this.look);
    if(!this.initialized){
      this.cinematicStartLook.set(0,1.3,0);
      this.initialized=true;
    }
    this.cinematic={
      position:new THREE.Vector3(...data.position),
      lookAt:new THREE.Vector3(...data.lookAt),
      duration:Math.max(.2,data.duration||1),
      t:0
    };
    this.mode='cinematic';
  }
  update(dt,a,b){
    const nextFov=this.baseFov+this.fovPulse;
    if(Math.abs(this.camera.fov-nextFov)>.015){this.camera.fov=nextFov;this.camera.updateProjectionMatrix();}
    this.fovPulse=Math.max(0,this.fovPulse-dt*8.5);
    const mid=new THREE.Vector3().addVectors(a.position,b.position).multiplyScalar(.5);
    const distance=a.position.distanceTo(b.position);
    if(this.mode==='cinematic'&&this.cinematic){
      const c=this.cinematic;
      c.t=Math.min(c.duration,c.t+dt);
      const linear=c.t/c.duration;
      const eased=linear*linear*(3-2*linear);
      this.camera.position.lerpVectors(this.cinematicStartPosition,c.position,eased);
      this.cinematicLook.lerpVectors(this.cinematicStartLook,c.lookAt,eased);
      this.camera.lookAt(this.cinematicLook);
      if(c.t>=c.duration){
        this.mode='combat';
        this.cinematic=null;
        this.look.copy(this.cinematicLook);
      }
    }else{
      const back=THREE.MathUtils.clamp(10+distance*.55,11,22);
      const yaw=this.orbitYaw,pitch=this.orbitPitch;
      this.desired.set(
        mid.x+Math.sin(yaw)*back,
        mid.y+5.1+pitch*back,
        mid.z+Math.cos(yaw)*back
      );
      const positionBlend=1-Math.exp(-dt*3.2);
      const lookBlend=1-Math.exp(-dt*5);
      this.camera.position.lerp(this.desired,positionBlend);
      this.combatLook.set(mid.x,mid.y+1.3,mid.z);
      this.look.lerp(this.combatLook,lookBlend);
      this.camera.lookAt(this.look);
      this.initialized=true;
    }
    if(this.shake>0){
      this.shake=Math.max(0,this.shake-dt*5.5);
      const s=this.shake;
      this.camera.position.x+=Math.sin(this.shakeSeed+=dt*47)*s*.035;
      this.camera.position.y+=Math.cos(this.shakeSeed*1.7)*s*.025;
    }
  }
}
