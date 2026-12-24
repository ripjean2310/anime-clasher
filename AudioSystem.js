// Procedural combat sound design and optional licensed voice clips.
export class AudioSystem{
 constructor(){this.ctx=null;this.master=null;this.sfx=null;this.voices=null;this.buffers=new Map();this.enabled=true;this.unlocked=false;
 this.paths={gojo:{blue:'./assets/audio/voices/gojo_blue.ogg',red:'./assets/audio/voices/gojo_red.ogg',purple:'./assets/audio/voices/gojo_purple.ogg',domain:'./assets/audio/voices/gojo_domain.ogg',hit:'./assets/audio/voices/gojo_hit.ogg'},sukuna:{dismantle:'./assets/audio/voices/sukuna_dismantle.ogg',cleave:'./assets/audio/voices/sukuna_cleave.ogg',domain:'./assets/audio/voices/sukuna_domain.ogg',hit:'./assets/audio/voices/sukuna_hit.ogg'}};}
 async unlock(){if(this.unlocked)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;this.ctx=new AC();this.master=this.ctx.createGain();this.sfx=this.ctx.createGain();this.voices=this.ctx.createGain();this.sfx.gain.value=.72;this.voices.gain.value=.95;this.sfx.connect(this.master);this.voices.connect(this.master);this.master.gain.value=.8;this.master.connect(this.ctx.destination);await this.ctx.resume();this.unlocked=true;this.loadVoices();}
 async loadVoices(){for(const [who,clips] of Object.entries(this.paths))for(const [key,url] of Object.entries(clips)){try{const r=await fetch(url);if(r.ok)this.buffers.set(who+':'+key,await this.ctx.decodeAudioData(await r.arrayBuffer()));}catch{}}}
 setEnabled(v){this.enabled=!!v;if(this.master)this.master.gain.setTargetAtTime(v?.8:0,this.ctx.currentTime,.04);}
 tone(a,b,d,type='sawtooth',vol=.12,delay=0){if(!this.ctx||!this.enabled)return;const t=this.ctx.currentTime+delay,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(Math.max(1,a),t);o.frequency.exponentialRampToValueAtTime(Math.max(1,b),t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(this.sfx);o.start(t);o.stop(t+d+.03);}
 noise(d,vol=.12,cut=1000){if(!this.ctx||!this.enabled)return;const n=Math.max(1,Math.floor(this.ctx.sampleRate*d)),b=this.ctx.createBuffer(1,n,this.ctx.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*(1-i/n);const s=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=cut;g.gain.setValueAtTime(vol,this.ctx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,this.ctx.currentTime+d);s.connect(f);f.connect(g);g.connect(this.sfx);s.start();s.stop(this.ctx.currentTime+d);}
 voice(who,key){const b=this.buffers.get(who+':'+key);if(!b||!this.ctx||!this.enabled)return;const s=this.ctx.createBufferSource(),g=this.ctx.createGain();s.buffer=b;g.gain.value=.92;s.connect(g);g.connect(this.voices);s.start();}
 playMove(who,move){if(!this.ctx||!this.enabled)return;if(['blue','red','purple','domain','dismantle','cleave'].includes(move))this.voice(who,move);
 if(move==='blue'){this.tone(150,760,.72,'sine',.16);this.tone(480,90,.8,'triangle',.08,.04);this.noise(.42,.055,1800);}
 else if(move==='red'){this.tone(95,680,.34,'sawtooth',.16);this.noise(.28,.14,1200);}
 else if(move==='purple'){this.tone(70,980,1.15,'sine',.2);this.tone(420,55,1.25,'triangle',.12,.12);this.noise(.8,.12,2400);}
 else if(move==='domain'){this.tone(62,42,1.6,'sawtooth',.2);this.tone(180,520,1.25,'sine',.1,.16);this.noise(.9,.1,650);}
 else if(move==='dismantle'){this.noise(.22,.16,5200);this.tone(1100,260,.2,'sawtooth',.055);}
 else if(move==='cleave'){this.noise(.32,.2,2600);this.tone(260,65,.28,'sawtooth',.12);}
 else if(move==='light'){this.tone(210,90,.13,'triangle',.09);this.noise(.09,.08,1700);}}
 hit(heavy=false,blocked=false){if(blocked){this.tone(420,150,.12,'square',.07);this.noise(.12,.08,1200);return;}this.noise(heavy?.28:.14,heavy?.2:.12,heavy?1000:1800);this.tone(heavy?95:180,heavy?38:70,heavy?.26:.13,'sine',heavy?.18:.1);}
 dash(){this.noise(.18,.07,3200);this.tone(320,110,.16,'sine',.06);}
 guard(){this.tone(170,220,.08,'triangle',.035);}
}