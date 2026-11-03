import test from 'node:test';
import assert from 'node:assert/strict';
import { Navigation } from '../src/Navigation.js';
import { CityMap } from '../src/CityMap.js';
import { PoliceAI, spawnPoint } from '../src/PoliceAI.js';
import { PoliceTactics } from '../src/PoliceTactics.js';
import { WORLD, SPAWN, REFUGES, OFFICER_SPAWNS, VEHICLE_SPAWNS, refugeAt, refugeEntrance } from '../src/worldData.js';
import { RoadNavigation } from '../src/VehicleAI.js';
import { PlayerVitals } from '../src/PlayerVitals.js';
const chain=new Proxy({}, {get:()=>()=>chain});
const scene={textures:{exists:()=>true},physics:{add:{staticGroup:()=>({add(){}})}},add:{image:()=>chain,graphics:()=>chain,rectangle:()=>({}),text:()=>chain}};
const nav=new Navigation(new CityMap(scene).obstacles);
const anchor={x:855,y:608.5};
const units=Array.from({length:12},(_,id)=>({id,position:spawnPoint(nav,anchor,[],id)}));
const seen=p=>[{id:0,position:p}];
test('shop response rallies everyone, repeated gems preserve rally deadline, a new crime rallies again',()=>{
 const t=new PoliceTactics(nav);t.alarm(anchor);t.update(.1,units);
 assert.ok([...t.plans.values()].every(p=>p.role==='respond'&&p.goal.x===anchor.x));
 t.update(1,units);t.alarm(anchor);t.update(.6,units,seen(anchor));assert.equal(t.phase,'contain');
 t.alarm({x:1925,y:1324});t.update(.1,units);assert.equal(t.phase,'respond');
});
test('12 roles have at most two pressure officers and distinct reachable intercept and blocking posts',()=>{
 const t=new PoliceTactics(nav);t.update(.1,units,seen(anchor));
 assert.equal(t.phase,'contain');const posts=[...t.plans.values()];assert.equal(posts.filter(p=>p.role==='pressure').length,2);
 assert.deepEqual(new Set(posts.map(p=>p.role)),new Set(['pressure','intercept','block']));
 const others=posts.filter(p=>p.role!=='pressure');
 for(const p of others){assert.ok(nav.valid(p.goal));assert.ok(nav.path(units.find(u=>t.plans.get(u.id)===p).position,p.goal).length);}
 for(let i=0;i<others.length;i++)for(let j=i+1;j<others.length;j++)assert.ok(Math.hypot(others[i].goal.x-others[j].goal.x,others[i].goal.y-others[j].goal.y)>60);
});
test('expanded world station exits connect to city roads and only thieves can route through both alleys',()=>{
 assert.deepEqual(WORLD,{width:4320,height:3600});
 const obstacles=new CityMap(scene).obstacles;
 const thief=new Navigation(obstacles),police=new Navigation([...obstacles,...REFUGES]);
 const road=new RoadNavigation(obstacles);
 for(const point of OFFICER_SPAWNS){
  assert.ok(police.valid(point));
  assert.ok(police.path(point,SPAWN).length);
 }
 for(const point of VEHICLE_SPAWNS){
  assert.ok(road.valid(point));
  assert.ok(road.path(point,{x:125,y:704}).length);
 }
 for(const refuge of REFUGES){
  const center={x:refuge.x+refuge.w/2,y:refuge.y+refuge.h/2};
  const top=refugeEntrance(refuge,{y:refuge.y}),bottom=refugeEntrance(refuge,{y:refuge.y+refuge.h});
  assert.equal(refugeAt(center),refuge);
  assert.ok(thief.clear(top,bottom));
  assert.equal(police.clear(top,bottom),false);
  assert.equal(police.valid(center),false);
  assert.ok(police.path(top,bottom).length);
 }
});
test('entering an alley starts a single four-second search and suppresses sightings inside',()=>{
 const t=new PoliceTactics(new Navigation([...new CityMap(scene).obstacles,...REFUGES]));
 const refuge=REFUGES[0],entrance=refugeEntrance(refuge,{y:refuge.y});
 const nearby=[{id:0,position:{x:620,y:608}}];
 const hiding={id:refuge.id,entrance};
 const seenInside=seen({x:620,y:400});
 t.update(.1,nearby,seen(anchor));
 t.update(.1,nearby,seenInside,hiding);
 assert.equal(t.phase,'search');
 assert.equal(t.snapshot().searchRemaining,4);
 assert.deepEqual(t.snapshot().known,entrance);
 t.update(3.99,nearby,seenInside,hiding);assert.equal(t.phase,'search');
 t.update(.01,nearby,seenInside,hiding);assert.equal(t.phase,'patrol');
 t.update(5,nearby,seenInside,hiding);assert.equal(t.phase,'patrol');
 t.update(.1,nearby,seen(anchor));assert.equal(t.phase,'contain');
});
test('police contact restores stamina only when a life is lost',()=>{
 const v=new PlayerVitals();v.health=3;v.stamina=0;v.exhausted=true;v.recoveryDelay=.65;
 assert.equal(v.hit(),true);assert.equal(v.health,2);assert.equal(v.stamina,100);
 assert.equal(v.exhausted,false);assert.equal(v.recoveryDelay,0);
 v.stamina=40;assert.equal(v.hit(),false);assert.equal(v.stamina,40);
});
test('shared reports stay at last sighting, then search fans out and patrol resumes',()=>{
 const t=new PoliceTactics(nav);t.update(.1,units,seen(anchor));const known={...t.snapshot().known};
 t.update(2.5,units);assert.equal(t.phase,'search');assert.deepEqual(t.snapshot().known,known);
 assert.ok([...t.plans.values()].every(p=>p.role==='search'));
 t.update(8,units);assert.equal(t.phase,'patrol');
});
test('assignment remains stable with stationary sightings and small position changes',()=>{
 const t=new PoliceTactics(nav);t.update(.1,units,seen(anchor));const first=[...t.plans].map(([id,p])=>[id,p.slot]);
 t.update(.9,units.map(u=>({...u,position:{x:u.position.x+1,y:u.position.y}})),seen(anchor));
 assert.deepEqual([...t.plans].map(([id,p])=>[id,p.slot]),first);
});
test('observed velocity is capped and a front officer intercepts while rear officer applies pressure',()=>{
 const open=new Navigation([]),t=new PoliceTactics(open),pair=[{id:0,position:{x:800,y:700}},{id:1,position:{x:1400,y:700}}];
 t.update(.1,pair,seen({x:1000,y:700}));t.update(.1,pair,seen({x:1020,y:700}));
 assert.equal(t.plans.get(0).role,'pressure');assert.equal(t.plans.get(1).role,'intercept');
 t.update(.1,pair,seen({x:2700,y:2200}));assert.ok(Math.hypot(t.velocity.x,t.velocity.y)<=320.001);
});
test('a blocking officer holds its post instead of chasing a distant visible player',()=>{
 const ai=new PoliceAI(new Navigation([]),0),p={x:1000,y:700},task={phase:'contain',role:'block',slot:'b',goal:{...p}};
 assert.deepEqual(ai.update(.016,p,{x:1250,y:700},task),{x:0,y:0});
 const d=ai.update(.016,p,{x:1050,y:700},task);assert.ok(d.x>.9);
});
test('tactical controllers at maximum speed route around real buildings and reach assigned posts',()=>{
 const t=new PoliceTactics(nav);t.update(.1,units,seen(anchor));
 for(const u of units){const p={...u.position},ai=new PoliceAI(nav,u.id),task=t.plans.get(u.id);let travel=0;
  for(let f=0;f<1200;f++){const d=ai.update(1/60,p,{x:2800,y:2300},task),next={x:p.x+d.x*217/60,y:p.y+d.y*217/60};assert.ok(nav.clear(p,next),`wall crossing ${u.id}`);travel+=Math.hypot(next.x-p.x,next.y-p.y);Object.assign(p,next);}
  assert.ok(travel>100);assert.ok(Math.hypot(p.x-task.goal.x,p.y-task.goal.y)<8,`stalled ${u.id}: ${JSON.stringify(p)} -> ${JSON.stringify(task.goal)}`);
 }
});
test('distance fields account for obstacle detours and reuse cached computation',()=>{
 const a={x:1925,y:700},b={x:2180,y:1240},field=nav.distanceField(b),before=nav.fieldsBuilt;
 assert.ok(nav.distance(a,field)>Math.hypot(a.x-b.x,a.y-b.y));assert.equal(nav.distanceField(b),field);assert.equal(nav.fieldsBuilt,before);
});
