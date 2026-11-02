import { SUN, isPilotBuilding, roofTexture } from './TopViewArt.js';
import { WORLD, BUILDINGS, HELIPAD } from './worldData.js';
export class CityMap {
  constructor(scene) {
    this.scene = scene;
    this.obstacles=[];this.revision=0;this.nextObstacleId=0;
    this.solids = scene.physics.add.staticGroup();
    const g = scene.add.graphics();
    g.fillStyle(0x547763).fillRect(0,0,WORLD.width,WORLD.height);
    // A continuous street grid with broad pavements and narrower connecting alleys.
    for (const x of [60,1080,1860,2740]) {
      g.fillStyle(0xa9ad95).fillRoundedRect(x-27,0,184,WORLD.height,12);
      g.fillStyle(0x3c5052).fillRect(x,0,130,WORLD.height);
      for(let y=20;y<WORLD.height;y+=68) g.fillStyle(0xadb49e).fillRect(x+63,y,4,29);
    }
    for (const y of [80,640,1260,1830,2290]) {
      g.fillStyle(0xa9ad95).fillRect(60,y-28,2810,184);
      g.fillStyle(0x3c5052).fillRect(60,y,2810,128);
      for(let x=90;x<2800;x+=68) g.fillStyle(0xadb49e).fillRect(x,y+62,29,4);
      for(const x of [72,1092,1872,2752]) for(let k=0;k<7;k++) g.fillStyle(0xd3cdb0).fillRect(x+k*15,y-25,9,21);
    }
    for(const b of BUILDINGS) {
      g.fillStyle(0xb0b29a).fillRoundedRect(b.x-18,b.y-18,b.w+36,b.h+55,7);
      this.building(b);
    }
    // Walkable central park. Trees and furnishings have small physical footprints.
    g.fillStyle(0xb7b59a).fillRoundedRect(1220,820,590,390,25);
    g.fillStyle(0x6f956c).fillRoundedRect(1232,832,566,366,20);
    g.fillStyle(0xc1b998).fillRect(1232,995,566,42).fillRect(1490,832,42,366);
    g.fillStyle(0x486e67).fillCircle(1511,1016,57);
    g.fillStyle(0x9bc3b8).fillCircle(1511,1016,43);
    g.lineStyle(4,0xd8d0ac).strokeCircle(1511,1016,54);
    this.solid(1470,975,82,82);
    this.label(1510,865,'센트럴 파크',15,0xe3edd0);
    for (const [x,y] of [[1290,890],[1740,895],[1285,1130],[1750,1130],[280,780],[900,780],[2600,760],[1350,1380],[2650,1390],[500,1930],[2100,1930],[2580,1940],[200,2340],[1700,2340]]) this.tree(x,y);
    // Parking lot and future escape location are scenery only in this phase.
    g.fillStyle(0x687a70).fillRoundedRect(2070,1970,590,270,10);
    g.lineStyle(3,0xc3c8a6);
    for(let x=2090;x<2650;x+=75) g.strokeRect(x,1985,65,72);
    g.fillStyle(0x435f57).fillCircle(HELIPAD.x,HELIPAD.y,100);
    g.lineStyle(5,0xc4d995).strokeCircle(HELIPAD.x,HELIPAD.y,89);
    this.label(HELIPAD.x,HELIPAD.y,'H',80,0xd2e6a6);
    this.label(HELIPAD.x,2255,'이스트포트 헬기장',14,0xe3edd0);
    // Decorative cars are separate world objects, not a background image.
    for (const [x,y,c] of [[780,130,0xd6b76e],[1920,440,0xa1b8ba],[1137,1550,0xbd7963],[80,1620,0xe4d9b1],[2540,1900,0x8babad]]) this.car(x,y,c);
    this.label(600,710,'B A K E R Y   S T R E E T',12,0xc9d0b5);
    this.label(1510,1330,'C E N T R A L   A V E N U E',12,0xc9d0b5);
    // City boundary is visible and solid through world bounds.
    g.lineStyle(24,0x365647).strokeRect(12,12,WORLD.width-24,WORLD.height-24);
  }
  solid(x,y,w,h,{kind='wall',destructible=false,visual=null}={}) {
    const obj = this.scene.add.rectangle(x+w/2,y+h/2,w,h,0,0);
    this.obstacles.push({id:this.nextObstacleId++,x,y,w,h,kind,destructible,visual,object:obj});
    this.solids.add(obj); return obj;
  }
  destroyObstacle(id){
    const obstacle=this.obstacles.find(o=>o.id===id);
    if(!obstacle?.destructible)return false;
    obstacle.visual?.destroy();obstacle.object.destroy?.();
    this.obstacles=this.obstacles.filter(o=>o!==obstacle);this.revision++;
    return true;
  }
  label(x,y,text,size,color=0xffffff) {
    return this.scene.add.text(x,y,text,{fontFamily:'Arial, sans-serif',fontSize:size,color:'#'+color.toString(16).padStart(6,'0'),fontStyle:'bold'}).setOrigin(.5).setDepth(3);
  }
  building(b) {
    if(isPilotBuilding(b)){
      const shadow=this.scene.add.graphics();
      shadow.fillStyle(0x14251e,.18).fillRect(b.x+SUN.x+5,b.y+SUN.y+5,b.w,b.h+15);
      shadow.fillStyle(0x14251e,.24).fillRect(b.x+SUN.x,b.y+SUN.y,b.w,b.h+15);
      this.scene.add.image(b.x,b.y,roofTexture(this.scene,b)).setOrigin(0);
      this.label(b.x+b.w/2,b.y+b.h+36,b.name,14,0xf2eddb);
      this.solid(b.x,b.y,b.w,b.h+15,{kind:'building'});
      return;
    }
    const g=this.scene.add.graphics();
    g.fillStyle(0x233b36,.25).fillRoundedRect(b.x+12,b.y+15,b.w+5,b.h+12,7);
    g.fillStyle(0x435d59).fillRoundedRect(b.x,b.y,b.w,b.h+14,6);
    g.fillStyle(b.color).fillRoundedRect(b.x,b.y,b.w,b.h-12,6);
    g.lineStyle(5,0xffffff,.13).strokeRoundedRect(b.x+12,b.y+12,b.w-24,b.h-36,3);
    g.fillStyle(0x000000,.08).fillRect(b.x+25,b.y+26,b.w-50,b.h-80);
    // Rooftop skylights and vents.
    for(let x=b.x+35;x<b.x+b.w-45;x+=68) {
      g.fillStyle(0x536e70).fillRoundedRect(x,b.y+45,44,35,3);
      g.fillStyle(0xa9c9c2).fillRect(x+4,b.y+49,36,7);
      g.lineStyle(2,0x74918e).lineBetween(x+22,b.y+50,x+22,b.y+76);
    }
    g.fillStyle(0xd4cdb3).fillRoundedRect(b.x+b.w-70,b.y+b.h-100,42,30,4);
    g.lineStyle(2,0x8c9c8d);for(let n=0;n<4;n++)g.lineBetween(b.x+b.w-66,b.y+b.h-94+n*5,b.x+b.w-32,b.y+b.h-94+n*5);
    const doorX=b.x+b.w/2;
    g.fillStyle(0x253e41).fillRect(doorX-19,b.y+b.h-9,38,24);
    g.fillStyle(0xe2d8b5).fillRect(doorX-25,b.y+b.h+15,50,8);
    const awning=b.type==='bakery'?0xe6b77d:b.type==='bank'?0x467c76:b.type==='jewel'?0x805d7d:0x536c77;
    g.fillStyle(awning).fillRoundedRect(b.x+16,b.y+b.h-41,b.w-32,34,3);
    if(b.type==='bakery') for(let x=b.x+20;x<b.x+b.w-20;x+=32)g.fillStyle(0xf3dbaf).fillRect(x,b.y+b.h-41,15,34);
    this.label(doorX,b.y+b.h-24,b.name,14,b.type==='bakery'?0x473f32:0xf2eddb);
    this.solid(b.x,b.y,b.w,b.h+15,{kind:'building'});
  }
  tree(x,y) {
    const g=this.scene.add.graphics().setDepth(2);
    g.fillStyle(0x213d33,.22).fillEllipse(x+9,y+14,62,35);
    g.fillStyle(0x685941).fillRect(x-4,y,8,21);
    g.fillStyle(0x315e48).fillCircle(x,y-10,28);
    g.fillStyle(0x477d54).fillCircle(x-7,y-18,24);
    g.fillStyle(0x60915d).fillCircle(x-10,y-24,14);
    this.solid(x-11,y-7,22,25,{kind:'tree',destructible:true,visual:g});
  }
  car(x,y,color) {
    const g=this.scene.add.graphics();
    g.fillStyle(0x233c35,.35).fillRoundedRect(x-19,y-31,46,79,9);
    g.fillStyle(0x243535).fillRect(x-24,y-22,48,12).fillRect(x-24,y+22,48,12);
    g.fillStyle(color).fillRoundedRect(x-20,y-39,40,78,8);
    g.fillStyle(0x395960).fillRoundedRect(x-16,y-14,32,39,5);
    g.fillStyle(0x8eafac).fillRect(x-14,y-12,28,9);
    g.fillStyle(0xf5db9c).fillRect(x-15,y-36,8,5).fillRect(x+7,y-36,8,5);
    this.solid(x-23,y-39,46,78,{kind:'parked-car',destructible:true,visual:g});
  }
}
