import test from 'node:test';
import assert from 'node:assert/strict';
import { GameAudio } from '../src/GameAudio.js';

class Param {
  constructor(value=0){this.value=value;}
  setValueAtTime(value,time){assert.ok(Number.isFinite(value)&&Number.isFinite(time));this.value=value;}
  setTargetAtTime(value,time){this.setValueAtTime(value,time);}
  exponentialRampToValueAtTime(value,time){assert.ok(value>0);this.setValueAtTime(value,time);}
  cancelScheduledValues(){}
}
class Node {
  constructor(context){this.context=context;this.gain=new Param(1);this.frequency=new Param(440);for(const name of ['threshold','knee','ratio','attack','release'])this[name]=new Param();context.nodes.push(this);}
  connect(){}
  disconnect(){this.disconnected=true;}
  start(time){this.startTime=time;}
  stop(time=this.context.currentTime){this.stopTime=time;}
  getFloatTimeDomainData(array){array.fill(0);}
}
class Context {
  static created=0;
  constructor(){Context.created++;this.currentTime=0;this.sampleRate=8000;this.state='suspended';this.nodes=[];this.destination={};}
  createGain(){return new Node(this);}
  createOscillator(){return new Node(this);}
  createBufferSource(){return new Node(this);}
  createBiquadFilter(){return new Node(this);}
  createDynamicsCompressor(){return new Node(this);}
  createAnalyser(){return new Node(this);}
  createBuffer(channels,length){const samples=new Float32Array(length);return {getChannelData:()=>samples};}
  async resume(){this.state='running';}
  async close(){this.state='closed';}
  advance(dt){this.currentTime+=dt;for(const node of this.nodes)if(!node.ended&&node.stopTime<=this.currentTime){node.ended=true;node.onended?.();}}
}
const memory=()=>{const data=new Map();return {getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};};

test('vehicle loops require active nearby vehicles, remain bounded and stop on mute and pause',async()=>{
  const a=new GameAudio({Context,storage:null});await a.unlock();
  const vehicles={carEngine:.8,carSiren:.7,tankEngine:.6};
  a.update(.016,{active:true,vehicles});
  for(const name of ['car-engine','car-siren','tank-engine'])assert.equal(a.events[name],1);
  const car=a.events['car-engine'];
  a.context.advance(.2);a.update(.2,{active:true,vehicles:{}});assert.equal(a.events['car-engine'],car);
  for(let i=0;i<1000;i++){a.context.advance(.016);a.update(.016,{active:true,vehicles});assert.ok(a.voices.size<=64);}
  const before={...a.events};a.update(.016,{active:false,vehicles});assert.equal(a.voices.size,0);
  a.context.advance(300);a.update(.1,{active:false,vehicles});assert.deepEqual(a.events,before);
  a.toggle();a.update(.1,{active:true,vehicles});assert.equal(a.voices.size,0);assert.deepEqual(a.events,before);
  a.reset();assert.equal(a.carWait,0);assert.equal(a.carSirenWait,0);assert.equal(a.trackWait,0);a.destroy();
});
test('vehicle cues honor distance level, locked audio, mute and scene shutdown',async()=>{
  const a=new GameAudio({Context,storage:null}),cues=['car-door','car-start','tank-aim','tank-reload','cannon'];
  for(const cue of cues)a.play(cue);assert.deepEqual(a.events,{});
  await a.unlock();a.setActive(true);
  for(const cue of cues){a.play(cue,{level:0});assert.equal(a.events[cue],undefined);a.play(cue,{level:.4});assert.equal(a.events[cue],1);}
  a.setVolume(0);assert.equal(a.voices.size,0);
  for(const cue of cues)a.play(cue);assert.equal(a.events.cannon,1);
  a.toggle();a.setActive(false);for(const cue of cues)a.play(cue);assert.equal(a.voices.size,0);
  a.destroy();
});

test('audio is created only after user unlock and reuses one context across restarts',async()=>{
  const before=Context.created,a=new GameAudio({Context,storage:null});
  assert.equal(Context.created,before);assert.equal(a.context,null);
  assert.equal(await a.unlock(),true);
  for(let i=0;i<8;i++){a.setActive(true);a.play('start');a.reset();await a.unlock();}
  assert.equal(Context.created,before+1);assert.equal(a.metrics().contextsCreated,1);assert.equal(a.voices.size,0);
  a.destroy();assert.equal(a.context,null);
});
test('music and continuous effects stop during pause and never catch up a long hidden tab',async()=>{
  const a=new GameAudio({Context,storage:null});await a.unlock();
  a.update(.016,{active:true,moving:true,robbing:true,threat:1,helicopter:true});
  assert.ok(a.musicSteps>0);assert.ok(a.voices.size>0);
  a.update(.016,{active:false});assert.equal(a.voices.size,0);
  const steps=a.musicSteps;a.context.advance(300);
  a.update(1,{active:false});assert.equal(a.musicSteps,steps);
  a.update(.016,{active:true});assert.ok(a.musicSteps-steps<=2);
  a.destroy();
});
test('mute and zero volume silence all voices, then unmute restores playback and settings',async()=>{
  const storage=memory(),a=new GameAudio({Context,storage});await a.unlock();
  a.setVolume(.27);a.update(.016,{active:true});a.play('gem');assert.ok(a.voices.size>0);
  a.toggle();assert.equal(a.enabled,false);assert.equal(a.voices.size,0);
  const count=a.events.gem;a.play('gem');assert.equal(a.events.gem,count);
  a.toggle();assert.equal(a.enabled,true);assert.equal(a.volume,.27);
  a.setVolume(0);assert.equal(a.enabled,false);assert.equal(a.voices.size,0);
  a.toggle();assert.equal(a.volume,.27);
  a.setVolume(99);assert.equal(a.volume,1);a.setVolume(-1);assert.equal(a.volume,0);
  const b=new GameAudio({Context,storage});assert.equal(b.volume,0);
  a.destroy();
});
test('victory and defeat cues play after loops stop, with bounded voice count and cleanup',async()=>{
  const a=new GameAudio({Context,storage:null});await a.unlock();a.setActive(true);
  for(const name of ['start','gem','reinforcement','damage','tired','helicopter','boarding']){a.play(name);assert.equal(a.events[name],1);}
  a.finish(true);assert.equal(a.active,false);assert.equal(a.events.win,1);assert.ok(a.voices.size>0);
  a.update(.1,{active:false});assert.ok(a.voices.size>0,'result music should not be cancelled by the next frame');
  a.context.advance(3);assert.equal(a.voices.size,0);
  a.finish(false);assert.equal(a.events.lose,1);assert.ok(a.voices.size>0);
  for(let i=0;i<100;i++)a.play('win',{force:true});assert.ok(a.voices.size<=64);
  a.context.advance(5);assert.equal(a.voices.size,0);a.destroy();
});
test('unsupported audio and blocked file settings do not prevent the game from running',async()=>{
  const a=new GameAudio({Context:null,storage:{getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}}});
  assert.equal(await a.unlock(),false);a.toggle();a.setVolume(.5);a.update(.1,{active:true});a.play('gem');a.reset();
  assert.equal(a.metrics().supported,false);assert.equal(a.voices.size,0);
});
