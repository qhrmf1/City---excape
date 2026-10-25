import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILDINGS, SPAWN, WORLD, SPEED, HELIPAD, direction } from '../src/worldData.js';
test('diagonal walking and running have the same speed as cardinal movement',()=>{
  for(const speed of Object.values(SPEED))for(const [x,y]of [[1,0],[1,1],[-1,1],[-1,-1],[0,-1]])assert.ok(Math.abs(Math.hypot(...Object.values(direction(x,y,speed)))-speed)<1e-9);
  assert.deepEqual(direction(0,0,SPEED.walk),{x:0,y:0});
});
test('facilities are distributed within the city and the spawn is clear',()=>{
  assert.equal(BUILDINGS.filter(b=>b.type==='bank').length,3);
  assert.equal(BUILDINGS.filter(b=>b.type==='jewel').length,6);
  for(const b of BUILDINGS){
    assert.ok(b.x>24&&b.y>24&&b.x+b.w<WORLD.width-24&&b.y+b.h+15<WORLD.height-24);
    assert.ok(!(SPAWN.x>b.x-15&&SPAWN.x<b.x+b.w+15&&SPAWN.y>b.y-25&&SPAWN.y<b.y+b.h+40));
  }
});
test('all future facility entrances and the helipad are connected to the bakery',()=>{
  // Flood fill a conservative 20px grid with footprints expanded for the player.
  const step=20, cols=WORLD.width/step,rows=WORLD.height/step;
  const blocked=(x,y)=>x<44||y<44||x>WORLD.width-44||y>WORLD.height-44||BUILDINGS.some(b=>x>b.x-22&&x<b.x+b.w+22&&y>b.y-30&&y<b.y+b.h+45);
  const key=(x,y)=>y*cols+x;
  const start=[Math.round(SPAWN.x/step),Math.round(SPAWN.y/step)], queue=[start],visited=new Set([key(...start)]);
  for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){
    const nx=x+dx,ny=y+dy,k=key(nx,ny);if(nx<0||ny<0||nx>=cols||ny>=rows||visited.has(k)||blocked(nx*step,ny*step))continue;
    visited.add(k);queue.push([nx,ny]);
  }}
  for(const p of [...BUILDINGS.map(b=>({x:b.x+b.w/2,y:b.y+b.h+70})),HELIPAD])assert.ok(visited.has(key(Math.round(p.x/step),Math.round(p.y/step))),`unreachable: ${p.x}, ${p.y}`);
});
