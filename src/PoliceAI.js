import { refugeAt } from './worldData.js';
export const SEARCH_SECONDS=4;
export const PATROL_POINTS=[{x:120,y:700},{x:1190,y:700},{x:1925,y:700},{x:2780,y:1300},{x:1925,y:1840},{x:1190,y:1840},{x:120,y:1840},{x:1190,y:2300},{x:1145,y:2924},{x:2805,y:2924},{x:3605,y:2924},{x:4225,y:2360},{x:3605,y:704},{x:4225,y:3524}];
export { reinforcement } from './Reinforcements.js';
export function spawnPoint(nav,player,others,id){
  let best=null,score=Infinity;
  for(let i=(id*17)%31;i<nav.nodes.length;i+=31){
    const p=nav.nodes[i],distance=Math.hypot(p.x-player.x,p.y-player.y);
    if(distance<800||others.some(o=>Math.hypot(o.x-p.x,o.y-p.y)<120))continue;
    const value=Math.abs(distance-1050)+((i+id*47)%211);
    if(value<score){score=value;best=p;}
  }
  return best;
}
export class PoliceAI {
  constructor(nav,id){this.nav=nav;this.id=id;this.mode='patrol';this.patrol=id%PATROL_POINTS.length;this.lastKnown=null;this.alert=0;this.lost=0;this.search=0;this.repath=id*.041;this.route=[];this.previous=null;this.stuck=0;}
  hear(position){this.lastKnown={x:position.x,y:position.y};this.lost=0;this.repath=0;if(this.mode==='patrol'||this.mode==='search'){this.mode='alert';this.alert=.35;}}
  update(dt,position,player,task){
    if(task){
      this.role=task.role;this.mode=task.phase==='patrol'?'patrol':task.phase==='search'?'search':'chase';
      let target=task.goal;
      const near=Math.hypot(player.x-position.x,player.y-position.y);
      const visible=!refugeAt(player)&&near<700&&this.nav.clear(position,this.nav.project(player));
      // Only the pressure team follows a visible target freely. Other teams
      // keep their posts, with a short arrest radius at the assigned position.
      const atPost=Math.hypot(position.x-task.goal.x,position.y-task.goal.y)<200;
      const arrestRadius=140;
      if(task.phase==='contain'&&visible&&(task.role==='pressure'||(atPost&&near<arrestRadius)))target=player;
      if(this.taskSlot!==task.slot){this.repath=0;this.route=[];this.taskSlot=task.slot;}
      this.goal={x:target.x,y:target.y};
      return this.follow(dt,position,target);
    }
    const playerGoal=this.nav.project(player);
    const visible=!refugeAt(player)&&Math.hypot(player.x-position.x,player.y-position.y)<700&&this.nav.clear(position,playerGoal);
    if(visible){
      this.lastKnown={x:player.x,y:player.y};this.lost=0;
      if(this.mode==='patrol'||this.mode==='search'){this.mode='alert';this.alert=.35;this.repath=0;}
    }
    if(this.mode==='alert'){this.alert-=dt;if(this.alert<=0)this.mode='chase';else return {x:0,y:0};}
    let target;
    if(this.mode==='chase'){
      if(!visible)this.lost+=dt;
      if(this.lost>2.8){this.mode='search';this.search=SEARCH_SECONDS;return this.follow(dt,position,this.lastKnown);}
      target=this.lastKnown;
    }
    if(this.mode==='search'){
      this.search-=dt;target=this.lastKnown;
      if(this.search<=0){this.mode='patrol';this.route=[];this.repath=0;}
    }
    if(this.mode==='patrol'){
      target=PATROL_POINTS[this.patrol];
      if(Math.hypot(target.x-position.x,target.y-position.y)<45){this.patrol=(this.patrol+1)%PATROL_POINTS.length;target=PATROL_POINTS[this.patrol];this.repath=0;}
    }
    return this.follow(dt,position,target);
  }
  follow(dt,position,target){
    if(!target)return {x:0,y:0};
    target=this.nav.project(target);
    this.repath-=dt;
    if(this.nav.clear(position,target))this.route=[target];
    else if(this.repath<=0){this.route=this.nav.path(position,target);this.repath=.4+(this.id%4)*.055;}
    while(this.route.length>1&&this.nav.clear(position,this.route[1]))this.route.shift();
    const next=this.route[0];if(!next)return {x:0,y:0};
    const dx=next.x-position.x,dy=next.y-position.y,d=Math.hypot(dx,dy);
    if(d<4&&this.route.length===1)return {x:0,y:0};
    if(this.previous&&Math.hypot(position.x-this.previous.x,position.y-this.previous.y)<dt*12)this.stuck+=dt;else this.stuck=0;
    this.previous={x:position.x,y:position.y};
    if(this.stuck>1){this.repath=0;this.route=[];this.stuck=0;}
    const approach=this.route.length>1?Math.min(1,d/8):1;
    return {x:dx/d*approach,y:dy/d*approach};
  }
}
