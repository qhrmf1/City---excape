import { cityGround, cityRoof, treeTexture, vehicleTexture } from './CityArt.js';
import { BUILDINGS, HELIPAD } from './worldData.js';
export class CityMap {
  constructor(scene){
    this.scene=scene;this.obstacles=[];this.revision=0;this.nextObstacleId=0;
    this.solids=scene.physics.add.staticGroup();
    scene.add.image(0,0,cityGround(scene)).setOrigin(0);
    for(const b of BUILDINGS)this.building(b);
    this.solid(1470,975,82,82);
    for(const [x,y] of [[1290,890],[1740,895],[1285,1130],[1750,1130],[280,780],[900,780],[2600,760],[1350,1380],[2650,1390],[500,1930],[2100,1930],[2580,1940],[200,2340],[1700,2340]])this.tree(x,y);
    for(const [x,y,c] of [[780,130,0xd6b76e],[1920,440,0xa1b8ba],[1137,1550,0xbd7963],[80,1620,0xe4d9b1],[2540,1900,0x8babad]])this.car(x,y,c);
    this.label(1510,865,'센트럴 파크',15,0xe3edd0);
    this.label(HELIPAD.x,2255,'이스트포트 헬기장',14,0xe3edd0);
    this.label(600,735,'BAKERY STREET',11,0xbec5af);
    this.label(1510,1353,'CENTRAL AVENUE',11,0xbec5af);
  }
  solid(x,y,w,h,{kind='wall',destructible=false,visual=null}={}){
    const obj=this.scene.add.rectangle(x+w/2,y+h/2,w,h,0,0);
    this.obstacles.push({id:this.nextObstacleId++,x,y,w,h,kind,destructible,visual,object:obj});
    this.solids.add(obj);return obj;
  }
  destroyObstacle(id){
    const o=this.obstacles.find(o=>o.id===id);if(!o?.destructible)return false;
    o.visual?.destroy();o.object.destroy?.();this.obstacles=this.obstacles.filter(v=>v!==o);this.revision++;return true;
  }
  label(x,y,text,size,color=0xffffff){return this.scene.add.text(x,y,text,{fontFamily:'Arial, sans-serif',fontSize:size,color:'#'+color.toString(16).padStart(6,'0'),fontStyle:'bold'}).setOrigin(.5).setDepth(3);}
  building(b){
    const g=this.scene.add.graphics();
    // All shadows are drawn beneath roofs. The cast length varies by height.
    const height=b.type==='bank'?62:b.type==='jewel'?40:48;
    for(let n=8;n>=1;n--){const t=n/8;g.fillStyle(0x15251d,.035).fillRect(b.x+height*t*.7,b.y+height*t,b.w,b.h+15);}
    g.fillStyle(0x182a20,.16).fillRect(b.x+7,b.y+9,b.w,b.h+15);
    this.scene.add.image(b.x,b.y,cityRoof(this.scene,b)).setOrigin(0);
    this.label(b.x+b.w/2,b.y+b.h+35,b.name,14,0xf2eddb);
    this.solid(b.x,b.y,b.w,b.h+15,{kind:'building'});
  }
  tree(x,y){
    const image=this.scene.add.image(x,y,treeTexture(this.scene)).setOrigin(61/150,61/160).setDepth(2);
    this.solid(x-11,y-7,22,25,{kind:'tree',destructible:true,visual:image});
  }
  car(x,y,color){
    const key=vehicleTexture(this.scene,'parked-'+color,84,120,'#'+color.toString(16));
    const image=this.scene.add.image(x,y,key).setDisplaySize(56,84).setDepth(2);
    this.solid(x-23,y-39,46,78,{kind:'parked-car',destructible:true,visual:image});
  }
}
