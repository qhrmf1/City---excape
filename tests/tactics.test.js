import test from 'node:test';
import assert from 'node:assert/strict';
import { Navigation } from '../src/Navigation.js';
import { CityMap } from '../src/CityMap.js';
import { PoliceAI, spawnPoint } from '../src/PoliceAI.js';
import { PoliceTactics } from '../src/PoliceTactics.js';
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
test('12 roles have at most two pressure officers and distinct reachable flank and blocking posts',()=>{
 const t=new PoliceTactics(nav);t.update(.1,units,seen(anchor));
 assert.equal(t.phase,'contain');const posts=[...t.plans.values()];assert.equal(posts.filter(p=>p.role==='pressure').length,2);
 const others=posts.filter(p=>p.role!=='pressure');
 for(const p of others){assert.ok(nav.valid(p.goal));assert.ok(nav.path(units.find(u=>t.plans.get(u.id)===p).position,p.goal).length);}
 for(let i=0;i<others.length;i++)for(let j=i+1;j<others.length;j++)assert.ok(Math.hypot(others[i].goal.x-others[j].goal.x,others[i].goal.y-others[j].goal.y)>60);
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
test('a flank officer holds its post instead of chasing a distant visible player',()=>{
 const ai=new PoliceAI(new Navigation([]),0),p={x:1000,y:700},task={phase:'contain',role:'flank',slot:'f',goal:{...p}};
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
