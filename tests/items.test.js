import test from 'node:test';
import assert from 'node:assert/strict';
import { ItemSystem } from '../src/ItemSystem.js';
import { PlayerVitals } from '../src/PlayerVitals.js';
import { Navigation } from '../src/Navigation.js';
import { CityMap } from '../src/CityMap.js';
import { RobberySystem } from '../src/RobberySystem.js';
import { GameState } from '../src/GameState.js';
import { BUILDINGS } from '../src/worldData.js';
const chain=new Proxy({}, {get:()=>()=>chain});
const scene={textures:{exists:()=>true},physics:{add:{staticGroup:()=>({add(){}})}},add:{image:()=>chain,graphics:()=>chain,rectangle:()=>({}),text:()=>chain}};
const nav=new Navigation(new CityMap(scene).obstacles),facilities=new RobberySystem(BUILDINGS,new GameState()).facilities;
const away={x:41,y:41};
test('first item at 10 seconds, one each interval, pause freezes spawn and restart clears items',()=>{
 const s=new ItemSystem(facilities,nav),v=new PlayerVitals();s.update(9.99,away,v);assert.equal(s.items.length,0);
 s.update(100,away,v,false);assert.equal(s.elapsed,9.99);
 s.update(.01,away,v);assert.equal(s.spawned,1);s.update(20,away,v);assert.equal(s.spawned,3);
 const fresh=new ItemSystem(facilities,nav);assert.equal(fresh.elapsed,0);assert.equal(fresh.items.length,0);
});
test('70% drink / 30% chocolate threshold and exact seeded sample distribution',()=>{
 for(const [r,expected] of [[0,'drink'],[.69999,'drink'],[.7,'chocolate'],[.999,'chocolate']]){const s=new ItemSystem(facilities,nav,{random:()=>r});s.update(10,away,new PlayerVitals());assert.equal(s.items[0].type,expected);}
 let value=0;const s=new ItemSystem(facilities,nav,{random:()=>value});let drinks=0;
 for(let i=0;i<100;i++){value=(i+.5)/100;const e=s.update(10,away,new PlayerVitals());if(e.spawned[0].type==='drink')drinks++;}
 assert.equal(drinks,70);
});
test('spawned pickups use distinct, collision-clear and reachable real shop entrances; storage is bounded',()=>{
 const s=new ItemSystem(facilities,nav,{random:()=>.2}),v=new PlayerVitals();
 for(let i=0;i<100;i++){s.update(10,away,v);assert.ok(s.items.length<=facilities.length);assert.equal(new Set(s.items.map(i=>i.shopId)).size,s.items.length);}
 for(const i of s.items){assert.ok(nav.valid(i));assert.ok(nav.path({x:470,y:690},i).length);}
 assert.equal(s.spawned,100);
});
test('automatic pickup only in range and once; chocolate restores 100 and clears exhaustion',()=>{
 const s=new ItemSystem(facilities,nav,{random:()=>.9}),v=new PlayerVitals();s.update(10,away,v);
 const i=s.items[0];v.stamina=0;v.exhausted=true;v.recoveryDelay=.65;
 s.update(0,{x:i.x+63,y:i.y},v);assert.equal(v.stamina,0);
 assert.equal(s.update(0,i,v).collected.length,1);assert.equal(s.collected,1);assert.equal(v.stamina,100);assert.equal(v.exhausted,false);assert.equal(v.drinkRemaining,0);
 v.update(1,{moving:true,sprint:true});assert.equal(v.stamina,72);assert.equal(s.update(0,i,v).collected.length,0);
});
test('drink locks stamina for exactly 10 active seconds then normal consumption resumes',()=>{
 const v=new PlayerVitals();v.stamina=0;v.exhausted=true;v.useItem('drink');
 for(let i=0;i<600;i++){v.update(1/60,{moving:true,sprint:true});assert.equal(v.stamina,100);assert.equal(v.running,true);}
 assert.ok(v.drinkRemaining<1e-8);v.update(.5,{moving:true,sprint:true});assert.ok(Math.abs(v.stamina-86)<1e-7);
});
test('drink timer freezes on pause; repeat drink refreshes to 10; chocolate does not cancel it',()=>{
 const v=new PlayerVitals();v.useItem('drink');v.update(4,{moving:true,sprint:true});v.update(50,{active:false});assert.equal(v.drinkRemaining,6);assert.equal(v.stamina,100);
 v.useItem('chocolate');assert.equal(v.drinkRemaining,6);v.useItem('drink');assert.equal(v.drinkRemaining,10);
 v.update(10.25,{moving:true,sprint:true});assert.equal(v.drinkRemaining,0);assert.equal(v.stamina,93);
 assert.equal(new PlayerVitals().drinkRemaining,0);
});
test('inactive, dead and invalid pickups cannot change vitals or remove pickups',()=>{
 const s=new ItemSystem(facilities,nav,{random:()=>.1}),v=new PlayerVitals();s.update(10,away,v);const i=s.items[0];v.stamina=20;
 s.update(0,i,v,false);assert.equal(v.stamina,20);assert.equal(s.items.length,1);
 v.health=0;s.update(0,i,v);assert.equal(v.stamina,20);assert.equal(s.items.length,1);
 assert.equal(v.useItem('unknown'),false);
});
