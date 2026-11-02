const STORAGE_KEY='cityEscape.audio.v1';
const clamp=value=>Math.max(0,Math.min(1,Number.isFinite(Number(value))?Number(value):.4));
const hz=note=>440*2**((note-69)/12);

// Original procedural soundtrack and sound effects. No downloads, samples or
// timers: the game drives a short Web Audio scheduling window each frame.
export class GameAudio {
  constructor({Context=globalThis.AudioContext||globalThis.webkitAudioContext,storage}={}){
    this.Context=Context;this.storage=storage;
    if(storage===undefined){try{this.storage=globalThis.localStorage;}catch{this.storage=null;}}
    this.volume=.4;this.lastVolume=.4;this.muted=false;
    try{const saved=JSON.parse(this.storage?.getItem(STORAGE_KEY)||'null');if(saved){this.volume=clamp(saved.volume);this.muted=Boolean(saved.muted);this.lastVolume=this.volume||.4;}}catch{/* file:// may disallow storage */}
    this.context=null;this.contextsCreated=0;this.unlocked=false;this.failed=false;this.errors=0;this.lastError='';
    this.voices=new Set();this.events={};this.active=false;this.step=0;this.musicSteps=0;
    this.nextBeat=0;this.threat=0;this.sirenWait=0;this.footWait=0;this.robWait=0;this.rotorWait=0;this.peak=0;
    this.resets=0;this.carWait=0;this.carSirenWait=0;this.trackWait=0;
  }
  get enabled(){return !this.muted&&this.volume>0;}
  save(){try{this.storage?.setItem(STORAGE_KEY,JSON.stringify({volume:this.volume,muted:this.muted}));}catch{/* settings are still kept for this session */}}
  async unlock(){
    if(this.failed||!this.Context){this.failed=true;return false;}
    try{
      if(!this.context){
        const c=this.context=new this.Context();this.contextsCreated++;
        this.master=c.createGain();this.music=c.createGain();this.effects=c.createGain();
        this.music.gain.value=.58;this.effects.gain.value=.8;
        const compressor=c.createDynamicsCompressor();
        compressor.threshold.value=-16;compressor.knee.value=16;compressor.ratio.value=5;compressor.attack.value=.005;compressor.release.value=.14;
        this.analyser=c.createAnalyser();this.analyser.fftSize=512;this.samples=new Float32Array(512);
        this.music.connect(this.master);this.effects.connect(this.master);this.master.connect(compressor);compressor.connect(this.analyser);this.analyser.connect(c.destination);
        this.master.gain.value=this.enabled?this.volume:0;
        this.noiseBuffer=c.createBuffer(1,c.sampleRate,c.sampleRate);
        const data=this.noiseBuffer.getChannelData(0);let seed=74219;
        for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=(seed/4294967296)*2-1;}
      }
      if(this.context.state!=='running')await this.context.resume();
      this.unlocked=this.context.state==='running';
      this.applyVolume();
      return this.unlocked;
    }catch(error){this.errors++;this.lastError=String(error.message||error);return false;}
  }
  applyVolume(){
    if(!this.context||!this.master)return;
    const now=this.context.currentTime,p=this.master.gain;
    p.cancelScheduledValues(now);p.setTargetAtTime(this.enabled?this.volume:0,now,.012);
  }
  setVolume(value){this.volume=clamp(value);if(this.volume>0){this.lastVolume=this.volume;this.muted=false;}this.save();this.applyVolume();if(!this.enabled)this.stopAll();}
  toggle(){
    if(this.enabled)this.muted=true;
    else{this.muted=false;if(this.volume===0)this.volume=this.lastVolume||.4;}
    this.save();this.applyVolume();this.stopAll();this.nextBeat=(this.context?.currentTime||0)+.04;
    return this.enabled;
  }
  setActive(active){
    if(this.active===active)return;
    this.active=active;
    if(active)this.nextBeat=(this.context?.currentTime||0)+.04;
    else this.stopAll();
  }
  reset(){
    this.setActive(false);this.stopAll();this.step=0;this.musicSteps=0;this.events={};this.peak=0;
    this.threat=0;this.sirenWait=0;this.footWait=0;this.robWait=0;this.rotorWait=0;this.carWait=0;this.carSirenWait=0;this.trackWait=0;this.resets++;
  }
  stopAll(){
    const now=this.context?.currentTime||0;
    for(const voice of this.voices){
      try{voice.gain.gain.cancelScheduledValues(now);voice.gain.gain.setTargetAtTime(.0001,now,.004);voice.source.stop(now+.02);}catch{/* source may already have ended */}
    }
    this.voices.clear();
  }
  track(source,gain,nodes){
    if(this.voices.size>=64){const old=this.voices.values().next().value;try{old.source.stop();}catch{}this.voices.delete(old);}
    const voice={source,gain};this.voices.add(voice);
    source.onended=()=>{this.voices.delete(voice);for(const node of nodes){try{node.disconnect();}catch{}}};
  }
  tone(frequency,duration=.15,{at,type='sine',gain=.1,end,filter,bus='effects'}={}){
    if(!this.context||!this.unlocked||!this.enabled)return;
    const c=this.context,t=Math.max(c.currentTime,at??c.currentTime),osc=c.createOscillator(),amp=c.createGain();
    osc.type=type;osc.frequency.setValueAtTime(frequency,t);
    if(end)osc.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+duration);
    amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(Math.max(.0002,gain),t+.008);amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
    const nodes=[osc,amp];
    if(filter){const low=c.createBiquadFilter();low.type='lowpass';low.frequency.value=filter;osc.connect(low);low.connect(amp);nodes.push(low);}else osc.connect(amp);
    amp.connect(this[bus]);this.track(osc,amp,nodes);osc.start(t);osc.stop(t+duration+.015);
  }
  noise(duration=.08,{at,gain=.06,filter=1800,kind='highpass'}={}){
    if(!this.context||!this.unlocked||!this.enabled)return;
    const c=this.context,t=Math.max(c.currentTime,at??c.currentTime),source=c.createBufferSource(),amp=c.createGain(),eq=c.createBiquadFilter();
    source.buffer=this.noiseBuffer;eq.type=kind;eq.frequency.value=filter;
    amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(Math.max(.0002,gain),t+.004);amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
    source.connect(eq);eq.connect(amp);amp.connect(this.effects);this.track(source,amp,[source,eq,amp]);source.start(t);source.stop(t+duration+.015);
  }
  sequence(notes,gap,{gain=.12,type='triangle',duration=.2,at=this.context?.currentTime||0}={}){
    notes.forEach((note,index)=>this.tone(hz(note),duration,{at:at+index*gap,type,gain}));
  }
  play(name,{force=false,level=1}={}){
    if(!this.unlocked||!this.enabled||(!this.active&&!force))return;
    level=Math.max(0,Math.min(1,Number(level)||0));if(!level)return;
    this.events[name]=(this.events[name]||0)+1;
    const now=this.context.currentTime;
    switch(name){
      case 'start':this.sequence([62,69,74],.075,{gain:.09,duration:.17});break;
      case 'gem':this.sequence([86,93],.065,{gain:.12,type:'sine',duration:.22});break;
      case 'pickup':this.sequence([74,81,86],.07,{gain:.1,type:'triangle',duration:.2});break;
      case 'car-engine':this.tone(72,.18,{gain:.045*level,end:96,type:'sawtooth',filter:320});this.tone(144,.13,{gain:.015*level,end:182,type:'triangle'});break;
      case 'car-siren':this.tone(570,.36,{gain:.055*level,end:940});this.tone(940,.4,{at:now+.36,gain:.055*level,end:570});break;
      case 'car-door':this.noise(.07,{gain:.11*level,filter:1100,kind:'lowpass'});this.tone(125,.14,{gain:.055*level,end:65,type:'triangle'});break;
      case 'car-start':this.tone(48,.32,{gain:.05*level,end:125,type:'sawtooth',filter:380});break;
      case 'tank-engine':this.tone(48,.2,{gain:.065*level,end:43,type:'triangle'});this.noise(.14,{gain:.055*level,filter:450,kind:'lowpass'});this.noise(.045,{gain:.025*level,filter:1700});break;
      case 'tank-aim':this.tone(820,.09,{gain:.045*level,type:'square',filter:1500});this.tone(1040,.09,{at:now+.19,gain:.045*level,type:'square',filter:1600});break;
      case 'tank-reload':this.noise(.16,{gain:.07*level,filter:1200,kind:'bandpass'});this.tone(170,.12,{gain:.035*level,end:100,type:'triangle'});break;
      case 'cannon':this.noise(.24,{gain:.16*level,filter:550,kind:'lowpass'});this.tone(100,.42,{gain:.14*level,end:32,type:'triangle'});break;
      case 'terrain':this.noise(.13,{gain:.1,filter:950,kind:'lowpass'});break;
      case 'reinforcement':this.tone(550,.24,{gain:.07,end:830,type:'triangle'});this.tone(830,.26,{at:now+.24,gain:.07,end:550,type:'triangle'});break;
      case 'damage':this.noise(.16,{gain:.15,filter:450,kind:'lowpass'});this.tone(180,.24,{gain:.13,end:55,type:'sawtooth',filter:900});break;
      case 'tired':this.tone(220,.2,{gain:.06,end:120,type:'triangle'});break;
      case 'helicopter':this.sequence([74,77,81,86],.11,{gain:.1,duration:.35});break;
      case 'boarding':this.tone(180,.65,{gain:.07,end:540,type:'triangle'});break;
      case 'win':this.sequence([74,77,81,86,81,86],.145,{gain:.14,duration:.42});[62,65,69].forEach(n=>this.tone(hz(n),1.1,{at:now+.6,gain:.055,type:'triangle'}));break;
      case 'lose':this.sequence([62,58,53,50],.23,{gain:.14,duration:.4});this.tone(73,.65,{at:now+.7,gain:.08,type:'sawtooth',filter:400});break;
    }
  }
  finish(won){this.setActive(false);this.stopAll();this.play(won?'win':'lose',{force:true});}
  musicBeat(at){
    const bar=Math.floor(this.step/8)%8,k=this.step%8,root=[50,50,46,48,50,53,46,48][bar];
    const motif=[12,19,22,24,19,15,22,19];
    this.tone(hz(root+motif[k]),.19,{at,gain:.044,type:'triangle',bus:'music'});
    if(k%2===0){
      this.tone(hz(root-12+(k===6?7:0)),.23,{at,gain:.12,type:'sawtooth',filter:650,bus:'music'});
      this.tone(115,.14,{at,gain:.13+this.threat*.025,end:42,bus:'music'});
    }
    if(k===2||k===6)this.noise(.085,{at,gain:.026+this.threat*.012,filter:1400});
    this.noise(.034,{at,gain:.009+this.threat*.006,filter:6500});
    if(k===0)for(const note of [root+12,root+15,root+19])this.tone(hz(note),1.8,{at,gain:.019,type:'sine',bus:'music'});
    this.step=(this.step+1)%64;this.musicSteps++;
  }
  update(dt,{active=false,moving=false,running=false,robbing=false,threat=0,helicopter=false,rotorLevel=.3,vehicles={}}={}){
    this.setActive(active);
    if(!active||!this.enabled||!this.unlocked||this.context?.state!=='running')return;
    this.threat=Math.max(0,Math.min(1,threat));
    const now=this.context.currentTime;
    this.carWait-=dt;this.carSirenWait-=dt;this.trackWait-=dt;
    if(vehicles.carEngine>0&&this.carWait<=0){this.play('car-engine',{level:vehicles.carEngine});this.carWait=.14;}
    if(vehicles.carSiren>0&&this.carSirenWait<=0){this.play('car-siren',{level:vehicles.carSiren});this.carSirenWait=1.15;}
    if(vehicles.tankEngine>0&&this.trackWait<=0){this.play('tank-engine',{level:vehicles.tankEngine});this.trackWait=.18;}
    // Never catch up minutes of audio after backgrounding a browser tab.
    if(this.nextBeat<now-.15)this.nextBeat=now+.025;
    let scheduled=0;
    while(this.nextBeat<now+.12&&scheduled++<4){this.musicBeat(this.nextBeat);this.nextBeat+=60/(112+this.threat*16)/2;}
    this.footWait-=dt;this.robWait-=dt;this.sirenWait-=dt;this.rotorWait-=dt;
    if(moving&&this.footWait<=0){this.noise(.045,{gain:running?.035:.023,filter:550,kind:'lowpass'});this.footWait=running?.19:.31;}
    if(robbing&&this.robWait<=0){this.tone(740,.055,{gain:.025,type:'square',filter:1200});this.robWait=.32;}
    if(this.threat>.15&&this.sirenWait<=0){
      this.tone(610,.45,{gain:.018+this.threat*.032,end:880,type:'sine'});
      this.tone(880,.5,{at:now+.45,gain:.018+this.threat*.032,end:610,type:'sine'});
      this.sirenWait=2.1;
    }
    if(helicopter&&this.rotorWait<=0){const level=clamp(rotorLevel);this.noise(.11,{gain:.055*level,filter:650,kind:'lowpass'});this.tone(68,.095,{gain:.065*level,end:45,type:'triangle'});this.rotorWait=.11;}
  }
  metrics(){
    let rms=0,peak=0;
    if(this.analyser){this.analyser.getFloatTimeDomainData(this.samples);for(const sample of this.samples){rms+=sample*sample;peak=Math.max(peak,Math.abs(sample));}rms=Math.sqrt(rms/this.samples.length);this.peak=Math.max(this.peak,peak);}
    return {supported:Boolean(this.Context)&&!this.failed,context:this.context?.state||'locked',unlocked:this.unlocked,enabled:this.enabled,volume:this.volume,active:this.active,voices:this.voices.size,musicSteps:this.musicSteps,contextsCreated:this.contextsCreated,resets:this.resets,events:{...this.events},rms:Number(rms.toFixed(6)),peak:Number(this.peak.toFixed(4)),errors:this.errors,lastError:this.lastError};
  }
  destroy(){this.stopAll();this.active=false;const c=this.context;this.context=null;try{c?.close()?.catch(()=>{});}catch{}}
}
