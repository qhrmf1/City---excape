import test from 'node:test';
import assert from 'node:assert/strict';
import { CityMap } from '../src/CityMap.js';
import { Navigation } from '../src/Navigation.js';
import { RoadNavigation, RoadFollower, CarCycle, TankAim, segmentRect, firstShellHit, tankCanSee } from '../src/VehicleAI.js';
import { FOOT_SPEED,CAR_SPEED,TANK_SPEED,reinforcement } from '../src/Reinforcements.js';
import { PlayerVitals } from '../src/PlayerVitals.js';
import { spawnPoint } from '../src/PoliceAI.js';
function makeMap(){const chain=new Proxy({}, {get:()=>()=>chain});const scene={textures:{exists:()=>true},physics:{add:{staticGroup:()=>({add(){}})}},add:{image:()=>chain,graphics:()=>chain,rectangle:()=>({destroy(){}}),text:()=>chain}};return new CityMap(scene);}
const map=makeMap(),foot=new Navigation(map.obstacles),car=new RoadNavigation(map.obstacles,36),tank=new RoadNavigation(map.obstacles,48);
test('vehicle speeds are 5x and 1x the foot officer speed, and waves do not repeat',()=>{
 assert.equal(CAR_SPEED,FOOT_SPEED*5);assert.equal(TANK_SPEED,FOOT_SPEED);
 for(const g of [4,9,14,19,24,29])assert.deepEqual(reinforcement(g),reinforcement(g-1));
});
test('road navigation excludes alleys and parks even after every destructible object is removed',()=>{
 const empty=new RoadNavigation(map.obstacles.filter(o=>!o.destructible),48);
 for(const p of [{x:620,y:430},{x:1540,y:900}]){assert.ok(foot.valid(p));assert.equal(tank.valid(p),false);assert.equal(empty.valid(p),false);assert.ok(empty.valid(empty.project(p)));}
 assert.equal(empty.clear({x:1145,y:704},{x:1925,y:1324}),false,'diagonal park shortcuts are forbidden');
});
test('vehicle spawns are on accessible roads, separated from the player and one another',()=>{
 for(const nav of [car,tank]){const used=[];for(let i=0;i<3;i++){const p=spawnPoint(nav,{x:470,y:700},used,50+i);assert.ok(p);assert.ok(nav.valid(p));assert.ok(Math.hypot(p.x-470,p.y-700)>=800);assert.ok(nav.path(p,nav.project({x:470,y:700})).length);used.push(p);}}
});
test('car at 775px/s and tanks at 155px/s follow real roads without tunneling through corners',()=>{
 for(const [nav,speed]of [[car,CAR_SPEED],[tank,TANK_SPEED]]){
  const p={...nav.project({x:125,y:700})},goal=nav.project({x:1925,y:1840}),follower=new RoadFollower(nav);let travel=0;
  for(let i=0;i<600;i++){const q=follower.update(.05,p,goal,speed);assert.ok(nav.valid(q));assert.ok(nav.clear(p,q));travel+=Math.hypot(q.x-p.x,q.y-p.y);Object.assign(p,q);}
  assert.ok(travel>1000,`vehicle stalled: ${JSON.stringify(p)}`);assert.ok(Math.hypot(p.x-goal.x,p.y-goal.y)<5);
 }
});
test('boarding and alighting take two seconds and returning requires reaching the parked car',()=>{
 const c=new CarCycle();c.update(1.99);assert.equal(c.state,'boarding');c.update(.01);assert.equal(c.state,'driving');
 c.update(.01,{close:true});assert.equal(c.state,'alighting');c.update(1.99);assert.equal(c.state,'alighting');c.update(.01);assert.equal(c.state,'foot');
 c.update(.1,{far:true});assert.equal(c.state,'returning');c.update(3,{far:true,atCar:false});assert.equal(c.state,'returning');c.update(.1,{far:true,atCar:true});assert.equal(c.state,'boarding');assert.equal(c.remaining,2);
});
test('tank gives a locked aim warning, cancels lost sight, and reloads before another shot',()=>{
 const a=new TankAim(),p={x:500,y:700};assert.equal(a.update(.1,true,p),null);a.update(.4,true,{x:600,y:700});assert.deepEqual(a.point,p);assert.equal(a.update(.49,true,p),null);
 assert.deepEqual(a.update(.01,true,p),p);assert.equal(a.phase,'cooldown');assert.equal(a.update(2.99,true,p),null);assert.equal(a.phase,'cooldown');a.update(.01,true,p);assert.equal(a.phase,'ready');
 a.update(.01,true,p);a.update(.5,false,p);assert.equal(a.phase,'ready');assert.equal(a.point,null);
});
test('low destructible terrain does not hide the target from the tank, buildings do',()=>{
 const p={x:100,y:700},q={x:500,y:700},o={x:250,y:690,w:22,h:25,destructible:true};
 assert.equal(tankCanSee(p,q,[o]),true);assert.equal(tankCanSee(p,q,[{...o,destructible:false}]),false);assert.equal(tankCanSee(p,{x:1200,y:700},[]),false);
});
test('shell trace hits the first obstacle before a player, including thin objects and endpoint hits',()=>{
 const a={x:100,y:700},b={x:1000,y:700},o={id:3,x:250,y:690,w:22,h:25,destructible:true};
 const h=firstShellHit(a,b,[o],{x:500,y:700});assert.equal(h.kind,'terrain');assert.equal(h.obstacle.id,3);assert.ok(h.x<250);
 assert.equal(firstShellHit(a,b,[],{x:500,y:700}).kind,'player');assert.equal(firstShellHit(a,b,[],{x:500,y:750}),null);
 assert.equal(segmentRect(a,{x:250,y:700},o),1);
});
test('destruction removes the real visual and collision footprint once; rebuilding opens the route',()=>{
 const city=makeMap(),tree=city.obstacles.find(o=>o.kind==='tree');let visuals=0,bodies=0;tree.visual={destroy(){visuals++;}};tree.object={destroy(){bodies++;}};
 const center={x:tree.x+tree.w/2,y:tree.y+tree.h/2};assert.equal(new Navigation(city.obstacles).valid(center),false);
 assert.equal(city.destroyObstacle(tree.id),true);assert.equal(city.revision,1);assert.equal(city.destroyObstacle(tree.id),false);assert.equal(visuals,1);assert.equal(bodies,1);assert.ok(new Navigation(city.obstacles).valid(center));
 const wall=city.obstacles.find(o=>o.kind==='building');assert.equal(city.destroyObstacle(wall.id),false);assert.equal(city.revision,1);
});
test('a tank shell is fatal even during an invulnerability period and cannot kill twice',()=>{
 const v=new PlayerVitals();v.invulnerable=20;assert.equal(v.hit(),false);assert.equal(v.kill(),true);assert.equal(v.health,0);assert.equal(v.kill(),false);v.update(20);assert.equal(v.health,0);
});
