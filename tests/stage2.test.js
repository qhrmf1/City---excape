import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILDINGS, HELIPAD, WORLD } from '../src/worldData.js';
import { GameState, formatTime } from '../src/GameState.js';
import { RobberySystem, ROBBERY_RADIUS } from '../src/RobberySystem.js';
import { EscapeSystem } from '../src/EscapeSystem.js';
import { cityView } from '../src/viewport.js';

function setup(){const state=new GameState();return {state,robbery:new RobberySystem(BUILDINGS,state),escape:new EscapeSystem(state)};}
test('releasing E discards only the unfinished gem; revisiting preserves earned gems',()=>{
  const {state,robbery}=setup(),bank=robbery.facilities[0];
  assert.equal(robbery.update(bank.interval*1.5,bank.entrance,true,false),1);
  assert.equal(state.gems,1);assert.equal(bank.remaining,5);
  robbery.update(.2,bank.entrance,false,false);assert.equal(robbery.fraction,0);
  robbery.update(5,{x:0,y:0},true,false);assert.equal(state.gems,1);
  robbery.update(bank.interval,bank.entrance,true,false);assert.equal(state.gems,2);assert.equal(bank.remaining,4);
});
test('distant input and input without E cannot collect gems',()=>{
  const {state,robbery}=setup(),f=robbery.facilities[0];
  robbery.update(100,f.entrance,false,false);
  robbery.update(100,{x:0,y:0},true,false);
  assert.equal(state.gems,0);
});
test('moving inside the same circle preserves partial progress and continues collecting while E is held',()=>{
  const {state,robbery}=setup(),f=robbery.facilities[0],p=f.entrance;
  robbery.update(.2,{x:p.x-80,y:p.y},true,true);
  robbery.update(.2,{x:p.x,y:p.y+80},true,true);
  assert.ok(Math.abs(robbery.progress-.4)<1e-9);
  assert.equal(robbery.update(.2,{x:p.x+ROBBERY_RADIUS-.01,y:p.y},true,true),1);
  assert.equal(state.gems,1);assert.equal(f.remaining,5);
});
test('leaving the circle or changing shops resets only the unfinished gem',()=>{
  const {state,robbery}=setup(),f=robbery.facilities[0],other=robbery.facilities[1];
  robbery.update(.8,f.entrance,true);assert.equal(state.gems,1);assert.ok(robbery.progress>0);
  robbery.update(0,{x:f.entrance.x+ROBBERY_RADIUS,y:f.entrance.y},true);assert.equal(robbery.progress,0);
  robbery.update(.2,f.entrance,true);robbery.update(0,other.entrance,true);assert.equal(robbery.progress,0);
  robbery.update(.1,other.entrance,true);assert.equal(state.gems,1);
});
test('a bank empties in 3.6 seconds and a jeweler in 0.7 seconds without extra gems',()=>{
  const {state,robbery}=setup(),bank=robbery.facilities[0],jewel=robbery.facilities.find(f=>f.type==='jewel');
  assert.equal(robbery.update(3.59,bank.entrance,true),5);assert.equal(robbery.update(.01,bank.entrance,true),1);assert.equal(bank.remaining,0);
  assert.equal(robbery.update(.69,jewel.entrance,true),1);assert.equal(robbery.update(.01,jewel.entrance,true),1);assert.equal(jewel.remaining,0);assert.equal(state.gems,8);
});
test('all nine facilities total exactly 30 gems; empty facilities cannot be robbed twice',()=>{
  const {state,robbery}=setup();
  assert.equal(robbery.facilities.length,9);
  for(const f of robbery.facilities){
    robbery.update(99,f.entrance,true,false);assert.equal(f.remaining,0);
    const count=state.gems;robbery.update(99,f.entrance,true,false);assert.equal(state.gems,count);
  }
  assert.equal(state.gems,30);assert.equal(state.phase,'escape');assert.equal(state.addGem(),false);
});
test('helicopter is locked below 30, lands at 30 and wins only after arrival and departure',()=>{
  const {state,escape}=setup();
  escape.update(10,HELIPAD);assert.equal(escape.phase,'locked');
  for(let i=0;i<29;i++)state.addGem();escape.update(10,HELIPAD);assert.equal(escape.phase,'locked');
  state.addGem();escape.update(.6,{x:0,y:0});assert.equal(escape.phase,'arriving');
  escape.update(.6,{x:0,y:0});assert.equal(escape.phase,'ready');assert.equal(state.phase,'escape');
  escape.update(.1,HELIPAD);assert.equal(state.phase,'departing');
  escape.update(2,HELIPAD);assert.equal(state.phase,'won');
  state.tick(10);assert.equal(state.elapsed,0);
});
test('restart creates independent facility inventories and an unspawned helicopter',()=>{
  const first=setup();first.robbery.update(99,first.robbery.facilities[0].entrance,true,false);
  const second=setup();assert.equal(second.state.gems,0);assert.equal(second.robbery.facilities[0].remaining,6);assert.equal(second.escape.phase,'locked');
});
test('the complete city fits beside the right HUD at common PC and small viewport sizes',()=>{
  for(const [w,h]of [[2560,1314],[1920,954],[1366,642],[1280,594],[800,486],[600,486]]){
    const v=cityView(w,h);
    assert.ok(WORLD.width*v.zoom<=v.width-23.99);
    assert.ok(WORLD.height*v.zoom<=h-23.99);
    assert.ok(v.width<=w-v.sidebar);
  }
  assert.equal(formatTime(125.9),'02:05');
});
