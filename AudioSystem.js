// Procedural combat audio, optional original/licensed voice clips, and mobile-safe ambience.
export class AudioSystem {
 constructor(){
  this.ctx=null;this.master=null;this.sfx=null;this.voices=null;this.buffers=new Map();
  this.enabled=true;this.unlocked=false;this.voiceLast=new Map();this.ambientNodes=[];
  this.paths={
   gojo:{blue:'./assets/audio/voices/gojo_blue.ogg',red:'./assets/audio/voices/gojo_red.ogg',purple:'./assets/audio/voices/gojo_purple.ogg',domain:'./assets/audio/voices/gojo_domain.ogg',hit:'./assets/audio/voices/gojo_hit.ogg'},
   sukuna:{dismantle:'./assets/audio/voices/sukuna_dismantle.ogg',cleave:'./assets/audio/voices/sukuna_cleave.ogg',domain:'./assets/audio/voices/sukuna_domain.ogg',hit:'./assets/audio/voices/sukuna_hit.ogg'}
  };
 }
 async unlock(){
  if(this.unlocked){if(this.ctx?.state==='suspended')await this.ctx.resume();return;}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  this.ctx=new AC();this.master=this.ctx.createGain();this.sfx=this.ctx.createGain();this.voices=this.ctx.createGain();
  this.sfx.gain.value=.72;this.voices.gain.value=.9;this.master.gain.value=this.enabled ? 0.8 : 0;
  this.sfx.connect(this.master);this.voices.connect(this.master);this.master.connect(this.ctx.destination);
  await this.ctx.resume();this.unlocked=true;this.startAmbience();this.loadVoices();
 }
 async suspend(){if(this.ctx&&this.ctx.state==='running')try{await this.ctx.suspend();}catch{}}
 async resume(){if(this.ctx&&this.unlocked&&this.ctx.state==='suspended')try{await this.ctx.resume();}catch{}}
 startAmbience(){
  if(!this.ctx||this.ambientNodes.length)return;
  const osc=this.ctx.createOscillator(),low=this.ctx.createBiquadFilter(),gain=this.ctx.createGain();
  osc.type='sine';osc.frequency.value=43;low.type='lowpass';low.frequency.value=105;gain.gain.value=.018;
  osc.connect(low);low.connect(gain);gain.connect(this.sfx);osc.start();this.ambientNodes.push(osc,low,gain);
  const length=Math.floor(this.ctx.sampleRate*2),buffer=this.ctx.createBuffer(1,length,this.ctx.sampleRate),samples=buffer.getChannelData(0);
  for(let i=0;i<length;i++)samples[i]=(Math.random()*2-1)*.42;
  const wind=this.ctx.createBufferSource(),windFilter=this.ctx.createBiquadFilter(),windGain=this.ctx.createGain();
  wind.buffer=buffer;wind.loop=true;windFilter.type='lowpass';windFilter.frequency.value=420;windGain.gain.value=.012;
  wind.connect(windFilter);windFilter.connect(windGain);windGain.connect(this.sfx);wind.start();
  this.ambientNodes.push(wind,windFilter,windGain);
 }
 async loadVoices(){
  const jobs=[];
  for(const [who,clips] of Object.entries(this.paths))for(const [key,url] of Object.entries(clips)){
   jobs.push((async()=>{try{const r=await fetch(url);if(r.ok)this.buffers.set(who+':'+key,await this.ctx.decodeAudioData(await r.arrayBuffer()));}catch{}})());
  }
  await Promise.allSettled(jobs);
 }
 setEnabled(value){
  this.enabled=!!value;
  if(this.master&&this.ctx)this.master.gain.setTargetAtTime(this.enabled?0.8:0,this.ctx.currentTime,.04);
 }
 voice(who,key){
  const id=who+':'+key,b=this.buffers.get(id);if(!b||!this.ctx||!this.enabled)return false;
  const now=this.ctx.currentTime;if(now-(this.voiceLast.get(id)||-10)<1.1)return false;
  this.voiceLast.set(id,now);
  const source=this.ctx.createBufferSource(),gain=this.ctx.createGain();source.buffer=b;gain.gain.value=.92;
  source.connect(gain);gain.connect(this.voices);source.start();return true;
 }
 tone(start,end,duration,type='sawtooth',volume=.12,delay=0){
  if(!this.ctx||!this.enabled)return;
  const t=this.ctx.currentTime+delay,osc=this.ctx.createOscillator(),gain=this.ctx.createGain();
  osc.type=type;osc.frequency.setValueAtTime(Math.max(1,start),t);osc.frequency.exponentialRampToValueAtTime(Math.max(1,end),t+duration);
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.connect(gain);gain.connect(this.sfx);osc.start(t);osc.stop(t+duration+.03);
 }
 noise(duration,volume=.12,cutoff=1000){
  if(!this.ctx||!this.enabled)return;
  const length=Math.max(1,Math.floor(this.ctx.sampleRate*duration)),buffer=this.ctx.createBuffer(1,length,this.ctx.sampleRate),data=buffer.getChannelData(0);
  for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(1-i/length);
  const source=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter(),gain=this.ctx.createGain();
  source.buffer=buffer;filter.type='lowpass';filter.frequency.value=cutoff;gain.gain.setValueAtTime(volume,this.ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(.0001,this.ctx.currentTime+duration);source.connect(filter);filter.connect(gain);gain.connect(this.sfx);
  source.start();source.stop(this.ctx.currentTime+duration);
 }
 playMove(who,move){
  if(!this.ctx||!this.enabled)return;
  if(['blue','red','purple','domain','dismantle','cleave'].includes(move))this.voice(who,move);
  if(move==='blue'){this.tone(150,760,.72,'sine',.16);this.tone(480,90,.8,'triangle',.08,.04);this.noise(.42,.055,1800);}
  else if(move==='red'){this.tone(95,680,.34,'sawtooth',.16);this.noise(.28,.14,1200);}
  else if(move==='purple'){this.tone(70,980,1.15,'sine',.2);this.tone(420,55,1.25,'triangle',.12,.12);this.noise(.8,.12,2400);}
  else if(move==='domain'){this.tone(62,42,1.6,'sawtooth',.2);this.tone(180,520,1.25,'sine',.1,.16);this.noise(.9,.1,650);}
  else if(move==='dismantle'){this.noise(.22,.16,5200);this.tone(1100,260,.2,'sawtooth',.055);}
  else if(move==='cleave'){this.noise(.32,.2,2600);this.tone(260,65,.28,'sawtooth',.12);}
  else if(move==='fuga'){this.tone(48,420,.72,'sawtooth',.2);this.tone(180,62,.9,'sine',.14,.06);this.noise(.7,.2,1800);}
  else if(move==='light'){this.tone(210,90,.13,'triangle',.09);this.noise(.09,.08,1700);}
 }
 hit(heavy=false,blocked=false){
  if(blocked){this.tone(420,150,.12,'square',.07);this.noise(.12,.08,1200);return;}
  this.noise(heavy ? 0.28 : 0.14,heavy ? 0.2 : 0.12,heavy ? 1000 : 1800);this.tone(heavy ? 95 : 180,heavy ? 38 : 70,heavy ? 0.26 : 0.13,'sine',heavy ? 0.18 : 0.1);
 }
 dash(){this.noise(.18,.07,3200);this.tone(320,110,.16,'sine',.06);}
 infinity(){this.tone(980,1480,.22,'sine',.065);this.tone(640,1120,.34,'triangle',.045,.035);this.noise(.18,.035,6800);}
 parry(){this.tone(920,1800,.16,'sine',.12);this.tone(620,1240,.22,'triangle',.075,.025);this.noise(.12,.06,6800);}
 guard(){this.tone(170,220,.08,'triangle',.035);}
 guardBreak(){this.tone(88,28,.42,'sawtooth',.22);this.noise(.38,.24,720);this.tone(520,95,.3,'square',.08,.03);}
}