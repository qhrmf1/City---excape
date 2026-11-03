import { VEHICLE_SPAWNS, refugeAt } from './worldData.js';
import { vehicleTexture } from './CityArt.js';
import { makeActorTexture, faceTravel } from './TopViewArt.js';
import { Navigation } from './Navigation.js';
import { PoliceAI, PATROL_POINTS } from './PoliceAI.js';
import { RoadNavigation, RoadFollower, CarCycle, TankAim, firstShellHit, tankCanSee } from './VehicleAI.js';
import { FOOT_SPEED, CAR_SPEED, TANK_SPEED, SHELL_SPEED, reinforcement } from './Reinforcements.js';

const LABELS={boarding:'승차 중',driving:'고속 추격',alighting:'하차 중',foot:'도보 추격',returning:'차량 복귀'};
const point=p=>({x:p.x,y:p.y});
function textures(scene){
  vehicleTexture(scene,'patrol-car');
  vehicleTexture(scene,'pursuit-tank',110,134,'#8a9369',true);
  makeActorTexture(scene,'vehicle-officer',true);
}
function chassis(scene,texture,p,scale,size){
  const sprite=scene.physics.add.sprite(p.x,p.y,texture).setScale(scale).setDepth(13).setImmovable(true);
  const w=sprite.width,h=sprite.height,s=size/scale;
  sprite.body.setSize(s,s).setOffset((w-s)/2,(h-s)/2);sprite.body.moves=false;
  return sprite;
}

class PatrolCar {
  constructor(fleet,p,id){
    this.fleet=fleet;this.id=id;this.cycle=new CarCycle();this.follower=new RoadFollower(fleet.carNav);
    const scene=fleet.scene;
    this.sprite=chassis(scene,'patrol-car',p,1.3,64);
    this.driver=scene.physics.add.sprite(p.x,p.y,'vehicle-officer').setScale(1.4).setOrigin(.5).setDepth(14);
    this.driverShadow=scene.add.ellipse(p.x+12,p.y+16,45,40,0x172e2b,.28).setDepth(13);
    this.driver.once('destroy',()=>this.driverShadow.destroy());
    const s=22/1.4;this.driver.body.setSize(s,s).setOffset(32-s/2,32-s/2);this.driver.setCollideWorldBounds(true);
    this.driverAI=new PoliceAI(fleet.footNav,100+id);
    this.label=scene.add.text(p.x,p.y+80,'승차 중',{fontFamily:'Arial',fontStyle:'bold',color:'#8ddaf5',backgroundColor:'#19353c'}).setOrigin(.5,0).setDepth(15);
    fleet.driverGroup.add(this.driver);fleet.vehicleGroup.add(this.sprite);this.setDriver(false);
    this.patrol=id%PATROL_POINTS.length;
  }
  setDriver(visible){this.driver.setVisible(visible);this.driverShadow.setVisible(visible);this.driver.body.enable=visible;if(!visible)this.driver.setVelocity(0);}
  resetNavigation(){this.follower=new RoadFollower(this.fleet.carNav);this.driverAI.nav=this.fleet.footNav;this.driverAI.route=[];this.driverAI.repath=0;}
  update(dt,player,report,active,phase){
    this.moving=false;
    this.driverShadow.setPosition(this.driver.x+12,this.driver.y+16);
    if(!active){this.driver.setVelocity(0);return;}
    const distance=Math.hypot(this.driver.x-player.x,this.driver.y-player.y);
    const before=this.cycle.state;
    this.cycle.update(dt,{close:!refugeAt(player)&&Math.hypot(this.sprite.x-player.x,this.sprite.y-player.y)<200,far:phase!=='search'&&distance>450,atCar:Math.hypot(this.driver.x-this.sprite.x,this.driver.y-this.sprite.y)<70});
    const state=this.cycle.state;
    if(before!==state){
      if(state==='boarding'||state==='alighting')this.fleet.cue('car-door',this.sprite);
      if(state==='driving')this.fleet.cue('car-start',this.sprite);
    }
    if(state==='foot'&&before==='alighting'){
      const p=this.fleet.footNav.project({x:this.sprite.x+76,y:this.sprite.y});
      this.driver.body.reset(p.x,p.y);this.setDriver(true);
    }
    if(state==='boarding'&&before==='returning')this.setDriver(false);
    if(state==='driving'){
      let goal=report?.position||PATROL_POINTS[this.patrol];
      const roadGoal=this.fleet.carNav.project(goal);
      if(!report&&Math.hypot(this.sprite.x-roadGoal.x,this.sprite.y-roadGoal.y)<35)this.patrol=(this.patrol+1)%PATROL_POINTS.length;
      const next=this.follower.update(dt,this.sprite,goal,CAR_SPEED),dx=next.x-this.sprite.x,dy=next.y-this.sprite.y;
      this.moving=Math.hypot(dx,dy)>.01;
      if(Math.hypot(dx,dy)>.01)this.sprite.rotation=Math.atan2(dy,dx)+Math.PI/2;
      this.sprite.body.reset(next.x,next.y);
    }else if(state==='foot'||state==='returning'){
      const target=state==='returning'&&phase!=='search'?this.sprite:report?.position;
      let dir={x:0,y:0};
      if(!this.fleet.footNav.valid(this.driver)){
        const q=this.fleet.footNav.project(this.driver),d=Math.hypot(q.x-this.driver.x,q.y-this.driver.y);if(d)dir={x:(q.x-this.driver.x)/d,y:(q.y-this.driver.y)/d};
      }else if(state==='returning'&&phase!=='search')dir=this.driverAI.follow(dt,this.driver,target);
      else if(target)dir=this.driverAI.update(dt,this.driver,player,{phase,role:phase==='search'?'search':'pressure',slot:'driver-'+phase,goal:target});
      else dir=this.driverAI.update(dt,this.driver,player);
      this.driver.setVelocity(dir.x*FOOT_SPEED,dir.y*FOOT_SPEED);
      this.driver.setTexture(Math.hypot(dir.x,dir.y)>.1?'vehicle-officer-step-'+(Math.floor(this.fleet.elapsed*13)%2):'vehicle-officer');
      faceTravel(this.driver,dir.x,dir.y);
    }else this.driver.setVelocity(0);
    this.label.setPosition(this.sprite.x,this.sprite.y+82).setFontSize(Math.round(8/this.fleet.scene.cameras.main.zoom)).setText(LABELS[state]+(this.cycle.remaining>0?` ${this.cycle.remaining.toFixed(1)}초`:''));
    this.sprite.setTint(state==='driving'&&Math.floor(this.fleet.elapsed*8)%2?0xb6e3ff:0xffffff);
  }
  snapshot(){return {type:'car',id:this.id,...point(this.sprite),state:this.cycle.state,remaining:this.cycle.remaining,speed:CAR_SPEED,driver:{...point(this.driver),active:this.driver.body.enable}};}
}

class PursuitTank {
  constructor(fleet,p,id){
    this.fleet=fleet;this.id=id;this.follower=new RoadFollower(fleet.tankNav);this.aim=new TankAim();this.patrol=(id+2)%PATROL_POINTS.length;
    this.sprite=chassis(fleet.scene,'pursuit-tank',p,1.4,88);fleet.vehicleGroup.add(this.sprite);
    this.barrel=fleet.scene.add.rectangle(p.x,p.y,13,82,0xb9c393).setOrigin(.5,1).setDepth(15);
    this.warning=fleet.scene.add.graphics().setDepth(16);
    this.label=fleet.scene.add.text(p.x,p.y+95,'탱크',{fontFamily:'Arial',fontStyle:'bold',color:'#f5c488',backgroundColor:'#3a3027'}).setOrigin(.5,0).setDepth(15);
  }
  resetNavigation(){this.follower=new RoadFollower(this.fleet.tankNav);}
  update(dt,player,report,active,phase){
    this.moving=false;
    if(!active)return;
    const visible=!refugeAt(player)&&tankCanSee(this.sprite,player,this.fleet.map.obstacles);
    const before=this.aim.phase;
    const shot=this.aim.update(dt,visible,player);
    if(this.aim.phase==='aiming'&&before!=='aiming')this.fleet.cue('tank-aim',this.sprite);
    if(before==='cooldown'&&this.aim.phase==='ready')this.fleet.cue('tank-reload',this.sprite);
    this.warning.clear();
    if(this.aim.phase==='aiming'){
      const target=this.aim.point;this.warning.lineStyle(5,0xff9974,.8).lineBetween(this.sprite.x,this.sprite.y,target.x,target.y).strokeCircle(target.x,target.y,28);
    }else if(!visible||Math.hypot(this.sprite.x-player.x,this.sprite.y-player.y)>400){
      const goal=report?.position||PATROL_POINTS[this.patrol],projected=this.fleet.tankNav.project(goal);
      if(!report&&Math.hypot(this.sprite.x-projected.x,this.sprite.y-projected.y)<35)this.patrol=(this.patrol+1)%PATROL_POINTS.length;
      const next=this.follower.update(dt,this.sprite,goal,TANK_SPEED),dx=next.x-this.sprite.x,dy=next.y-this.sprite.y;
      this.moving=Math.hypot(dx,dy)>.01;
      if(Math.hypot(dx,dy)>.01)this.sprite.rotation=Math.atan2(dy,dx)+Math.PI/2;
      this.sprite.body.reset(next.x,next.y);
    }
    const target=this.aim.phase==='aiming'?this.aim.point:visible?player:report?.position;
    this.barrel.setPosition(this.sprite.x,this.sprite.y);
    this.barrel.rotation=target?Math.atan2(target.y-this.sprite.y,target.x-this.sprite.x)+Math.PI/2:this.sprite.rotation;
    if(shot)this.fleet.fire(this.sprite,shot);
    this.label.setPosition(this.sprite.x,this.sprite.y+94).setFontSize(Math.round(8/this.fleet.scene.cameras.main.zoom)).setText(this.aim.phase==='aiming'?`발포 ${this.aim.remaining.toFixed(1)}초`:this.aim.phase==='cooldown'?'탱크 · 재장전':'탱크');
  }
  snapshot(){return {type:'tank',id:this.id,...point(this.sprite),state:this.aim.phase,remaining:this.aim.remaining,speed:TANK_SPEED};}
}

export class VehicleFleet {
  constructor(scene,map,player,onHit,footNav){
    Object.assign(this,{scene,map,player,onHit});this.cars=[];this.tanks=[];this.shells=[];this.elapsed=0;this.destroyed=0;this.shots=0;this.mapRevision=map.revision;
    this.footNav=footNav||new Navigation(map.obstacles);this.carNav=new RoadNavigation(map.obstacles,36);this.tankNav=new RoadNavigation(map.obstacles,48);
    textures(scene);this.vehicleGroup=scene.physics.add.group();this.driverGroup=scene.physics.add.group();
    scene.physics.add.collider(this.driverGroup,map.solids);scene.physics.add.collider(this.driverGroup,map.policeBarriers);scene.physics.add.collider(this.driverGroup,this.vehicleGroup);
    scene.physics.add.collider(player.sprite,this.vehicleGroup,(_p,v)=>{if(v.getData('tank'))onHit('tank-contact');});
    scene.physics.add.overlap(player.sprite,this.driverGroup,()=>{if(!refugeAt(player.sprite.body.center))onHit('police');});
  }
  rebuild(footNav){
    this.footNav=footNav||new Navigation(this.map.obstacles);this.carNav=new RoadNavigation(this.map.obstacles,36);this.tankNav=new RoadNavigation(this.map.obstacles,48);this.mapRevision=this.map.revision;
    for(const v of [...this.cars,...this.tanks])v.resetNavigation();
  }
  addCar(p){const car=new PatrolCar(this,this.carNav.project(p),this.cars.length);this.cars.push(car);return car;}
  addTank(p){const tank=new PursuitTank(this,this.tankNav.project(p),this.tanks.length);tank.sprite.setData('tank',true);this.tanks.push(tank);return tank;}
  sync(gems){
    const desired=reinforcement(gems),before=this.cars.length+this.tanks.length;
    while(this.cars.length<desired.cars)this.addCar(VEHICLE_SPAWNS[0]);
    while(this.tanks.length<desired.tanks)this.addTank(VEHICLE_SPAWNS[1+this.tanks.length]);
    return this.cars.length+this.tanks.length-before;
  }
  sightings(player){
    const goal=this.footNav.project(player),result=[];
    for(const v of this.cars){const p=v.driver.body.enable?v.driver:v.sprite;if(Math.hypot(p.x-player.x,p.y-player.y)<700&&this.footNav.clear(p,goal))result.push({id:100+v.id,position:point(player)});}
    for(const v of this.tanks)if(tankCanSee(v.sprite,player,this.map.obstacles))result.push({id:200+v.id,position:point(player)});
    return result;
  }
  burst(x,y){
    const g=this.scene.add.circle(x,y,40,0xffcb8b,.85).setDepth(25);
    this.scene.tweens.add({targets:g,scale:2,alpha:0,duration:300,onComplete:()=>g.destroy()});
  }
  soundLevel(origin){return Math.max(0,1-Math.hypot(origin.x-this.player.sprite.x,origin.y-this.player.sprite.y)/1200)**2;}
  cue(name,origin){this.scene.audio?.play(name,{level:this.soundLevel(origin)});}
  audioState(){
    const levels={carEngine:0,carSiren:0,tankEngine:0};
    for(const car of this.cars)if(car.cycle.state==='driving'){
      const level=this.soundLevel(car.sprite);levels.carSiren=Math.max(levels.carSiren,level);
      if(car.moving)levels.carEngine=Math.max(levels.carEngine,level);
    }
    for(const tank of this.tanks)if(tank.moving)levels.tankEngine=Math.max(levels.tankEngine,this.soundLevel(tank.sprite));
    return levels;
  }
  fire(origin,target){
    const dx=target.x-origin.x,dy=target.y-origin.y,d=Math.hypot(dx,dy);if(!d)return;
    const view=this.scene.add.ellipse(origin.x,origin.y,22,11,0xffdca2).setRotation(Math.atan2(dy,dx)).setDepth(22);
    this.shells.push({x:origin.x,y:origin.y,vx:dx/d*SHELL_SPEED,vy:dy/d*SHELL_SPEED,life:2,view});this.shots++;this.cue('cannon',origin);
  }
  update(dt,report,active,phase=report?'contain':'patrol'){
    const p=this.player.sprite.body.center;
    if(active)this.elapsed+=dt;
    for(const car of this.cars)car.update(dt,p,report,active,phase);
    for(const tank of this.tanks)tank.update(dt,p,report,active,phase);
    if(!active)return;
    for(const shell of [...this.shells]){
      const step=Math.min(dt,shell.life),next={x:shell.x+shell.vx*step,y:shell.y+shell.vy*step};
      const hit=firstShellHit(shell,next,this.map.obstacles,p);shell.life-=step;
      if(hit){
        this.burst(hit.x,hit.y);
        if(hit.kind==='player')this.onHit('shell');
        else if(this.map.destroyObstacle(hit.obstacle.id)){this.destroyed++;this.scene.audio?.play('terrain');}
      }
      if(hit||shell.life<=0){shell.view.destroy();this.shells.splice(this.shells.indexOf(shell),1);}
      else{shell.x=next.x;shell.y=next.y;shell.view.setPosition(next.x,next.y);}
    }
  }
  stop(){for(const v of this.cars)v.driver.setVelocity(0);}
  snapshot(){return {cars:this.cars.map(v=>v.snapshot()),tanks:this.tanks.map(v=>v.snapshot()),shells:this.shells.map(s=>({x:s.x,y:s.y})),destroyed:this.destroyed,shots:this.shots};}
}
