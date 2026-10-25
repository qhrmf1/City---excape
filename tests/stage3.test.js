import test from 'node:test';
import assert from 'node:assert/strict';
import { PlayerVitals } from '../src/PlayerVitals.js';
import { CityMap } from '../src/CityMap.js';
import { Navigation } from '../src/Navigation.js';
import { PoliceAI, reinforcement, spawnPoint } from '../src/PoliceAI.js';
import { GameState } from '../src/GameState.js';
import { BUILDINGS } from '../src/worldData.js';

// Execute the real map builder with only its drawing methods stubbed; this keeps
// navigation tests tied to every actual static collision footprint.
function obstacles(){
  const chain=new Proxy({}, {get:()=>()=>chain});
  const scene={physics:{add:{staticGroup:()=>({add(){}})}},add:{graphics:()=>chain,rectangle:()=>({}),text:()=>chain}};
  return new CityMap(scene).obstacles;
}
const nav=new Navigation(obstacles());
test('stamina drains, exhausts, recovers and stays frozen while paused',()=>{
  const v=new PlayerVitals();
  for(let i=0;i<240;i++)v.update(1/60,{moving:true,sprint:true});
  assert.equal(v.stamina,0);assert.equal(v.exhausted,true);assert.equal(v.running,false);
  for(let i=0;i<60;i++)v.update(1/60,{active:false});assert.equal(v.stamina,0);
  for(let i=0;i<180;i++)v.update(1/60,{moving:true});
  assert.ok(v.stamina>25);v.update(1/60,{moving:true,sprint:true});assert.equal(v.running,true);
  for(let i=0;i<600;i++)v.update(1/60);assert.equal(v.stamina,100);
});
test('contact removes one heart, protects for 1.5 seconds, and health zero ends the run',()=>{
  const v=new PlayerVitals(),s=new GameState();assert.equal(v.hit(),true);assert.equal(v.health,2);
  for(let i=0;i<89;i++){v.update(1/60);assert.equal(v.hit(),false);}
  v.update(.03);assert.equal(v.hit(),true);assert.equal(v.health,1);
  v.update(1.51);assert.equal(v.hit(),true);assert.equal(v.health,0);assert.equal(v.hit(),false);
  s.lose();s.tick(30);assert.equal(s.phase,'lost');assert.equal(s.elapsed,0);assert.equal(s.addGem(),false);
  const fresh=new PlayerVitals();assert.equal(fresh.health,3);assert.equal(fresh.stamina,100);
});
test('reinforcements add exactly one officer per three gems, reaching 12 at 30, with capped speed',()=>{
  for(let gems=0;gems<=30;gems++){const r=reinforcement(gems);assert.equal(r.count,2+Math.floor(gems/3));assert.ok(Math.abs(r.speed-155*(1+.04*Math.floor(gems/3)))<1e-9);}
  assert.deepEqual(reinforcement(300),reinforcement(30));
});
test('all reinforcements spawn clear of physical obstacles and at least 800px away',()=>{
  for(const player of [{x:470,y:700},{x:60,y:60},{x:2800,y:2300},{x:1510,y:1330}]){
    const others=[];
    for(let id=0;id<12;id++){const p=spawnPoint(nav,player,others,id);assert.ok(p);assert.ok(nav.valid(p));assert.ok(Math.hypot(p.x-player.x,p.y-player.y)>=800);assert.ok(others.every(o=>Math.hypot(o.x-p.x,o.y-p.y)>=120));assert.ok(nav.path(p,player).length,'spawn must connect to the player');others.push(p);}
  }
});
test('A* routes around actual buildings, car, fountain and trees without corner cutting',()=>{
  const pairs=[
    [{x:1925,y:700},{x:2180,y:1240}],
    [{x:1137,y:1470},{x:1137,y:1640}],
    [{x:1511,y:940},{x:1511,y:1100}],
    [{x:1200,y:890},{x:1380,y:890}],
    ...BUILDINGS.filter(b=>['bank','jewel'].includes(b.type)).map(b=>[{x:470,y:700},{x:b.x+b.w/2,y:b.y+b.h+45}])
  ];
  for(const [a,b] of pairs){
    const path=nav.path(a,b);assert.ok(path.length,`no route to ${JSON.stringify(b)}`);
    let current=a;for(const node of path){assert.ok(nav.clear(current,node),`blocked edge ${JSON.stringify([current,node])}`);current=node;}
    assert.ok(Math.hypot(current.x-b.x,current.y-b.y)<2);
  }
});
test('targets touching a wall are projected to a reachable nearby point',()=>{
  const player={x:855,y:586.5},p=nav.project(player);
  assert.ok(nav.valid(p));assert.ok(Math.hypot(p.x-player.x,p.y-player.y)<22);
  assert.ok(nav.path({x:1190,y:700},player).length);
});
test('police follow the robbery alarm around a bank and reach the player without crossing walls',()=>{
  const ai=new PoliceAI(nav,0),p={x:1925,y:700},target={x:2180,y:1240};
  assert.equal(nav.clear(p,target),false);ai.hear(target);
  let nearest=Infinity;
  for(let i=0;i<900;i++){
    const d=ai.update(1/60,p,target),next={x:p.x+d.x*155/60,y:p.y+d.y*155/60};
    assert.ok(nav.clear(p,next));Object.assign(p,next);
    nearest=Math.min(nearest,Math.hypot(p.x-target.x,p.y-target.y));
    if(nearest<20)break;
  }
  assert.ok(nearest<20,`stalled at ${JSON.stringify(p)} in ${ai.mode}`);
});
test('police switch from detection to pursuit, search after losing sight, then reacquire',()=>{
  const ai=new PoliceAI(nav,1),p={x:1925,y:700},near={x:1925,y:800},far={x:2800,y:2200};
  ai.update(.1,p,near);assert.equal(ai.mode,'alert');ai.update(.4,p,near);assert.equal(ai.mode,'chase');
  for(let i=0;i<31;i++)ai.update(.1,p,far);assert.equal(ai.mode,'search');
  ai.update(.1,p,near);assert.equal(ai.mode,'alert');ai.update(.4,p,near);assert.equal(ai.mode,'chase');
});
test('12 controllers at maximum speed make progress along collision-clear routes',()=>{
  const target={x:855,y:608.5},positions=[];
  for(let id=0;id<12;id++){
    const start=spawnPoint(nav,target,positions,id);positions.push(start);
    const p={...start},ai=new PoliceAI(nav,id);ai.hear(target);
    let travel=0;
    for(let frame=0;frame<180;frame++){
      const d=ai.update(1/60,p,target),next={x:p.x+d.x*217/60,y:p.y+d.y*217/60};
      assert.ok(nav.clear(p,next),`officer ${id} crossed an obstacle`);
      travel+=Math.hypot(next.x-p.x,next.y-p.y);Object.assign(p,next);
    }
    assert.ok(travel>250,`officer ${id} stalled`);
  }
});
