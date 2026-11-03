import { Navigation } from './Navigation.js';
import { WORLD, ROAD_X, ROAD_Y, ROAD_START, ROAD_END } from './worldData.js';
import { BOARD_SECONDS, ALIGHT_SECONDS, TANK_AIM_SECONDS, TANK_RELOAD_SECONDS } from './Reinforcements.js';

export const ROADS=[
  ...ROAD_X.map(x=>({x,y:0,w:130,h:WORLD.height})),
  ...ROAD_Y.map(y=>({x:ROAD_START,y,w:ROAD_END-ROAD_START,h:128}))
];
export class RoadNavigation extends Navigation {
  constructor(obstacles,clearance=48){super(obstacles,{cell:16,clearance});}
  valid(p){return super.valid(p)&&ROADS.some(r=>p.x>=r.x+this.clearance&&p.x<=r.x+r.w-this.clearance&&p.y>=r.y+this.clearance&&p.y<=r.y+r.h-this.clearance);}
  clear(a,b){
    if(!super.clear(a,b))return false;
    // Cover the entire segment with road intervals. Sampling can miss tiny
    // off-road gaps at intersection corners and cause repeated steering stalls.
    const intervals=[];
    for(const r of ROADS){
      let lo=0,hi=1;
      for(const [origin,delta,min,max]of [[a.x,b.x-a.x,r.x+this.clearance,r.x+r.w-this.clearance],[a.y,b.y-a.y,r.y+this.clearance,r.y+r.h-this.clearance]]){
        if(Math.abs(delta)<1e-9){if(origin<min||origin>max){hi=-1;break;}continue;}
        const t1=(min-origin)/delta,t2=(max-origin)/delta;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));
      }
      if(lo<=hi)intervals.push([lo,hi]);
    }
    intervals.sort((u,v)=>u[0]-v[0]);let covered=0;
    for(const [lo,hi]of intervals){if(lo>covered+1e-9)return false;covered=Math.max(covered,hi);if(covered>=1-1e-9)return true;}
    return false;
  }
}

export class RoadFollower {
  constructor(nav){this.nav=nav;this.route=[];this.target=null;this.repath=0;}
  update(dt,p,target,speed){
    this.repath-=dt;const goal=this.nav.project(target);
    if(!this.nav.valid(p))return {x:p.x,y:p.y};
    if(!this.target||Math.hypot(goal.x-this.target.x,goal.y-this.target.y)>60||this.repath<=0){this.route=this.nav.path(p,goal);this.target=goal;this.repath=.7;}
    let current={x:p.x,y:p.y},budget=speed*dt;
    while(budget>1e-7&&this.route.length){
      while(this.route.length>1&&this.nav.clear(current,this.route[1]))this.route.shift();
      const q=this.route[0],dx=q.x-current.x,dy=q.y-current.y,d=Math.hypot(dx,dy);
      if(d<.1){this.route.shift();continue;}
      const step=Math.min(d,budget,8),next={x:current.x+dx/d*step,y:current.y+dy/d*step};
      if(!this.nav.clear(current,next)){this.repath=0;break;}
      if(!this.nav.clear(p,next))break;
      current=next;budget-=step;
    }
    return current;
  }
}

export class CarCycle {
  constructor(){this.state='boarding';this.remaining=BOARD_SECONDS;}
  update(dt,{close=false,far=false,atCar=false}={}){
    if(this.state==='boarding'||this.state==='alighting'){
      this.remaining=Math.max(0,this.remaining-dt);
      if(this.remaining<1e-8){this.remaining=0;this.state=this.state==='boarding'?'driving':'foot';}
    }else if(this.state==='driving'&&close){this.state='alighting';this.remaining=ALIGHT_SECONDS;}
    else if(this.state==='foot'&&far)this.state='returning';
    else if(this.state==='returning'){
      if(!far)this.state='foot';
      else if(atCar){this.state='boarding';this.remaining=BOARD_SECONDS;}
    }
    return this.state;
  }
}

export class TankAim {
  constructor(){this.phase='ready';this.remaining=0;this.point=null;}
  update(dt,visible,target){
    if(this.phase==='cooldown'){
      this.remaining=Math.max(0,this.remaining-dt);
      if(this.remaining<1e-8){this.remaining=0;this.phase='ready';}
      return null;
    }
    if(!visible){this.phase='ready';this.remaining=0;this.point=null;return null;}
    if(this.phase==='ready'){this.phase='aiming';this.point={x:target.x,y:target.y};this.remaining=TANK_AIM_SECONDS;return null;}
    this.remaining=Math.max(0,this.remaining-dt);
    if(this.remaining>1e-8)return null;
    const shot={...this.point};this.phase='cooldown';this.remaining=TANK_RELOAD_SECONDS;return shot;
  }
}

// Earliest segment hit prevents a fast shell from tunneling through small trees.
export function segmentRect(a,b,r,padding=0){
  let lo=0,hi=1;
  for(const [origin,delta,min,max]of [[a.x,b.x-a.x,r.x-padding,r.x+r.w+padding],[a.y,b.y-a.y,r.y-padding,r.y+r.h+padding]]){
    if(Math.abs(delta)<1e-9){if(origin<min||origin>max)return null;continue;}
    const t1=(min-origin)/delta,t2=(max-origin)/delta;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>hi)return null;
  }
  return lo;
}
export function firstShellHit(a,b,obstacles,player){
  let hit=null;
  for(const obstacle of obstacles){const t=segmentRect(a,b,obstacle,4);if(t!==null&&(!hit||t<hit.t))hit={kind:'terrain',obstacle,t};}
  if(player){
    const dx=b.x-a.x,dy=b.y-a.y,fx=a.x-player.x,fy=a.y-player.y,r=16,A=dx*dx+dy*dy,B=2*(fx*dx+fy*dy),C=fx*fx+fy*fy-r*r,disc=B*B-4*A*C;
    let t=C<=0?0:null;
    if(t===null&&A>0&&disc>=0){const root=(-B-Math.sqrt(disc))/(2*A);if(root>=0&&root<=1)t=root;}
    if(t!==null&&(!hit||t<hit.t))hit={kind:'player',t};
  }
  return hit?{...hit,x:a.x+(b.x-a.x)*hit.t,y:a.y+(b.y-a.y)*hit.t}:null;
}
export function tankCanSee(position,player,obstacles){
  return Math.hypot(position.x-player.x,position.y-player.y)<=1000&&!obstacles.some(o=>!o.destructible&&segmentRect(position,player,o)!==null);
}
