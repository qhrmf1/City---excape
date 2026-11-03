import { OFFICER_SPAWNS, REFUGES, refugeAt, refugeEntrance } from './worldData.js';
import { makeActorTexture, faceTravel } from './TopViewArt.js';
import { Navigation } from './Navigation.js';
import { PoliceAI, reinforcement } from './PoliceAI.js';
import { PoliceTactics, ROLE_STYLE } from './PoliceTactics.js';
import { VehicleFleet } from './Vehicles.js';

function policeTexture(scene){
  makeActorTexture(scene,'police',true);
}

export class Police {
  constructor(scene,nav,id,point){
    this.nav=nav;this.id=id;this.ai=new PoliceAI(nav,id);this.phase=0;
    this.sprite=scene.physics.add.sprite(point.x,point.y,'police').setScale(1.4).setOrigin(.5).setDepth(10);
    this.shadow=scene.add.ellipse(point.x+12,point.y+16,45,40,0x172e2b,.28).setDepth(9);
    this.sprite.once('destroy',()=>this.shadow.destroy());
    const size=22/1.4;
    this.sprite.body.setSize(size,size).setOffset(32-size/2,32-size/2);
    this.sprite.setCollideWorldBounds(true);
    this.mark=scene.add.circle(point.x,point.y,31,0x7bbbe0,.2).setStrokeStyle(3,0x89c9ec,.8).setDepth(8);
    this.badge=scene.add.text(point.x,point.y+28,'순찰',{fontFamily:'Arial',fontStyle:'bold',color:'#d8edf2',backgroundColor:'#203b40',padding:{x:3,y:1}}).setOrigin(.5,0).setDepth(12);
    this.scene=scene;
  }
  update(dt,player,squad,speed,active,task){
    const p=this.sprite;
    this.shadow.setPosition(p.x+12,p.y+16);
    if(!active){p.setVelocity(0);return;}
    let dir;
    if(!this.nav.valid(p)){
      const exit=this.nav.project(p),distance=Math.hypot(exit.x-p.x,exit.y-p.y);
      dir=distance?{x:(exit.x-p.x)/distance,y:(exit.y-p.y)/distance}:{x:0,y:0};
    }else{
      dir=this.ai.update(dt,p,player,task);
      // Gentle steering spreads a crowd. Physics collisions provide a second guard.
      let sx=0,sy=0;
      for(const other of squad){if(other===this)continue;const q=other.sprite,dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy);if(d>0&&d<62){sx+=dx/d*(1-d/62)*.65;sy+=dy/d*(1-d/62)*.65;}}
      const x=dir.x+sx,y=dir.y+sy,len=Math.hypot(x,y);
      if(len){const amount=Math.max(Math.hypot(dir.x,dir.y),Math.min(.3,Math.hypot(sx,sy)));const mixed={x:x/len*amount,y:y/len*amount};if(this.nav.clear(p,{x:p.x+mixed.x*speed*dt*2,y:p.y+mixed.y*speed*dt*2}))dir=mixed;}
    }
    p.setVelocity(dir.x*speed,dir.y*speed);
    this.phase+=dt*13;
    p.setTexture(Math.hypot(dir.x,dir.y)>.1?'police-step-'+(Math.floor(this.phase)%2):'police');
    faceTravel(p,dir.x,dir.y);
    const style=ROLE_STYLE[this.ai.role||'patrol'];
    this.mark.setPosition(p.x,p.y).setStrokeStyle(3,style.color,.9);
    this.badge.setPosition(p.x,p.y+28).setText(style.label).setFontSize(Math.round(8/this.scene.cameras.main.zoom)).setColor('#'+style.color.toString(16).padStart(6,'0'));
  }
}

export class PoliceSquad {
  constructor(scene,map,player,onHit){
    this.scene=scene;this.player=player;this.officers=[];
    this.nav=new Navigation([...map.obstacles,...REFUGES]);
    this.tactics=new PoliceTactics(this.nav);
    policeTexture(scene);
    this.group=scene.physics.add.group();
    scene.physics.add.collider(this.group,map.solids);
    scene.physics.add.collider(this.group,map.policeBarriers);
    scene.physics.add.collider(this.group,this.group);
    scene.physics.add.overlap(player.sprite,this.group,()=>{if(!refugeAt(player.sprite.body.center))onHit('police');});
    this.fleet=new VehicleFleet(scene,map,player,onHit,this.nav);this.map=map;this.mapRevision=map.revision;
    scene.physics.add.collider(this.group,this.fleet.vehicleGroup);
    this.add(OFFICER_SPAWNS[0]);
  }
  add(point){
    if(!point)return;
    const officer=new Police(this.scene,this.nav,this.officers.length,this.nav.project(point));
    this.officers.push(officer);this.group.add(officer.sprite);
  }
  sync(gems){
    const {count}=reinforcement(gems),before=this.officers.length;
    while(this.officers.length<count)this.add(OFFICER_SPAWNS[this.officers.length]);
    return this.officers.length-before+this.fleet.sync(gems);
  }
  alarm(position){this.tactics.alarm(position);}
  update(dt,gems,active){
    if(this.mapRevision!==this.map.revision){
      this.nav=new Navigation([...this.map.obstacles,...REFUGES]);this.mapRevision=this.map.revision;
      this.tactics.nav=this.nav;this.tactics.gates=this.tactics.gates.filter(p=>this.nav.valid(p));this.tactics.planIn=0;
      for(const o of this.officers){o.nav=this.nav;o.ai.nav=this.nav;o.ai.route=[];o.ai.repath=0;}
      this.fleet.rebuild(this.nav);
    }
    const target=this.player.sprite.body.center,speed=reinforcement(gems).speed;
    const refuge=refugeAt(target);
    let tasks=this.tactics.plans;
    if(active){
      const visibleGoal=this.nav.project(target);
      const sightings=refuge?[]:[...this.officers.filter(o=>Math.hypot(o.sprite.x-target.x,o.sprite.y-target.y)<700&&this.nav.clear(o.sprite,visibleGoal)).map(o=>({id:o.id,position:{x:target.x,y:target.y}})),...this.fleet.sightings(target)];
      tasks=this.tactics.update(dt,this.officers.map(o=>({id:o.id,position:{x:o.sprite.x,y:o.sprite.y}})),sightings,refuge?{id:refuge.id,entrance:refugeEntrance(refuge,target)}:null);
    }
    for(const officer of this.officers)officer.update(dt,target,this.officers,speed,active,tasks.get(officer.id));
    const report=this.tactics.report;
    this.fleet.update(dt,report,active,this.tactics.phase);
  }
  stop(){for(const o of this.officers)o.sprite.setVelocity(0);this.fleet.stop();}
  get totalUnits(){return this.officers.length+this.fleet.cars.length+this.fleet.tanks.length;}
}
