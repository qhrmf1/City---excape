import { PATROL_POINTS, SEARCH_SECONDS } from './PoliceAI.js';
import { TACTICAL_GATES } from './worldData.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const copy=p=>({x:p.x,y:p.y});
const unit=(x,y)=>{const d=Math.hypot(x,y);return d?{x:x/d,y:y/d}:{x:1,y:0};};
export const ROLE_STYLE={
  patrol:{label:'순찰',color:0x89c9ec},respond:{label:'출동',color:0x8adcf1},
  pressure:{label:'추격',color:0xf28b7c},intercept:{label:'요격',color:0xf3c46d},
  block:{label:'차단',color:0xbf9ee9},
  search:{label:'수색',color:0x91c8cc}
};

// Shared command blackboard: only alarms and actual sightings can update intel.
// This class never receives the real player's position or input/velocity.
export class PoliceTactics {
  constructor(nav){
    this.nav=nav;this.time=0;this.phase='patrol';this.plans=new Map();this.planIn=0;
    this.report=null;this.lastSighting=null;this.velocity={x:0,y:0};this.heading={x:1,y:0};
    this.incident=null;this.witnesses=0;this.trap=null;this.patrolIndices=new Map();this.generation=0;this.refugeId=null;
    this.gates=TACTICAL_GATES.filter(p=>nav.valid(p));
  }
  alarm(position){
    const fresh=!this.incident||distance(this.incident.position,position)>240||this.time-this.incident.lastAlarm>10;
    if(fresh){this.incident={position:copy(position),started:this.time,lastAlarm:this.time};this.lastSighting=null;this.velocity={x:0,y:0};}
    else this.incident.lastAlarm=this.time;
    this.report={position:copy(position),time:this.time,source:'alarm'};
    if(fresh||this.phase==='patrol')this.planIn=0;
  }
  observe(sightings){
    this.witnesses=sightings.length;
    if(!sightings.length)return;
    const point=sightings[0].position;
    if(this.lastSighting){
      const dt=this.time-this.lastSighting.time;
      if(dt>.002&&dt<.6){
        let vx=(point.x-this.lastSighting.position.x)/dt,vy=(point.y-this.lastSighting.position.y)/dt;
        const speed=Math.hypot(vx,vy);if(speed>320){vx*=320/speed;vy*=320/speed;}
        this.velocity={x:this.velocity.x*.55+vx*.45,y:this.velocity.y*.55+vy*.45};
        if(Math.hypot(this.velocity.x,this.velocity.y)>40)this.heading=unit(this.velocity.x,this.velocity.y);
      }else this.velocity={x:0,y:0};
    }
    this.lastSighting={position:copy(point),time:this.time};
    this.report={position:copy(point),time:this.time,source:'sighting'};
  }
  update(dt,units,sightings=[],refuge=null){
    this.time+=dt;
    if(refuge&&this.refugeId!==refuge.id){
      this.report={position:copy(refuge.entrance),time:this.time-2.4,source:'refuge'};
      this.incident=null;
      this.lastSighting=null;
      this.velocity={x:0,y:0};
      this.planIn=0;
    }
    this.refugeId=refuge?.id??null;
    this.observe(refuge?[]:sightings);
    const age=this.report?this.time-this.report.time:Infinity;
    const phase=!this.report||age>=2.4+SEARCH_SECONDS-1e-8?'patrol':this.incident&&this.time-this.incident.started<1.6?'respond':age<2.4-1e-8?'contain':'search';
    if(phase!==this.phase||units.length!==this.plans.size)this.planIn=0;
    if(phase==='patrol'&&this.report){this.report=null;this.lastSighting=null;this.velocity={x:0,y:0};}
    this.phase=phase;this.planIn-=dt;
    if(this.planIn<=0){this.plan(units,age);this.planIn=.85;}
    return this.plans;
  }
  escapeHeading(anchor){
    const raw=this.heading;
    let result=raw,best=-Infinity;
    for(const angle of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI,Math.PI*.75,-Math.PI*.75]){
      const x=raw.x*Math.cos(angle)-raw.y*Math.sin(angle),y=raw.x*Math.sin(angle)+raw.y*Math.cos(angle);
      const probe={x:anchor.x+x*140,y:anchor.y+y*140};
      if(!this.nav.clear(anchor,probe))continue;
      const long={x:anchor.x+x*280,y:anchor.y+y*280};
      const score=Math.cos(angle)*100+(this.nav.clear(anchor,long)?12:0);
      if(score>best){best=score;result={x,y};}
    }
    return result;
  }
  chooseGate(anchor,heading){
    let best=null,score=Infinity;
    for(const gate of this.gates){
      const dx=gate.x-anchor.x,dy=gate.y-anchor.y,d=Math.hypot(dx,dy);
      if(d<180||d>850)continue;
      const forward=(dx*heading.x+dy*heading.y)/d;if(forward<.2)continue;
      let open=0;for(const [x,y]of [[1,0],[-1,0],[0,1],[0,-1]])if(this.nav.clear(gate,{x:gate.x+x*80,y:gate.y+y*80}))open++;
      const value=d*.32-forward*140+open*14+(this.nav.clear(anchor,gate)?0:55);
      if(value<score){score=value;best=gate;}
    }
    return best?copy(best):this.nav.project({x:anchor.x+heading.x*330,y:anchor.y+heading.y*330});
  }
  separated(preferred,used,anchor){
    const candidates=[this.nav.project(preferred)];
    for(const r of [96,192,288])for(let i=0;i<8;i++)candidates.push(this.nav.project({x:preferred.x+Math.cos(i*Math.PI/4)*r,y:preferred.y+Math.sin(i*Math.PI/4)*r}));
    const available=candidates.filter(p=>used.every(other=>distance(p,other)>105)&&distance(p,anchor)>115);
    available.sort((a,b)=>distance(a,preferred)-distance(b,preferred));
    const goal=available[0]||candidates.find(p=>used.every(other=>distance(p,other)>60))||candidates[0];
    used.push(goal);return goal;
  }
  assign(slot,remaining,previous,anchor,corridor){
    const field=this.nav.distanceField(slot.goal);
    let selected=null,best=Infinity;
    for(const u of remaining){
      let cost=this.nav.clear(u.position,slot.goal)?distance(u.position,slot.goal):this.nav.distance(u.position,field);
      if(!Number.isFinite(cost))continue;
      if(slot.role==='pressure'){
        const dx=u.position.x-anchor.x,dy=u.position.y-anchor.y,forward=dx*corridor.x+dy*corridor.y,side=Math.abs(-dx*corridor.y+dy*corridor.x);
        cost+=Math.max(0,forward)*1.5+side*.7-Math.max(0,-forward)*.35;
      }
      const prior=previous.get(u.id);
      if(prior?.slot===slot.slot)cost-=this.time-prior.assignedAt<2.2?180:85;
      if(cost<best){best=cost;selected=u;}
    }
    return selected;
  }
  plan(units,age){
    const previous=this.plans,next=new Map();this.generation++;
    if(this.phase==='patrol'){
      this.trap=null;
      for(const u of units){
        let index=this.patrolIndices.get(u.id)??u.id%PATROL_POINTS.length;
        if(distance(u.position,PATROL_POINTS[index])<45)index=(index+1)%PATROL_POINTS.length;
        this.patrolIndices.set(u.id,index);
        next.set(u.id,{phase:'patrol',role:'patrol',goal:copy(PATROL_POINTS[index]),slot:`patrol-${u.id}`,assignedAt:this.time});
      }
    }else if(this.phase==='respond'){
      this.trap=null;
      for(const u of units)next.set(u.id,{phase:'respond',role:'respond',goal:this.nav.project(this.incident.position),slot:`respond-${u.id}`,report:copy(this.report.position),assignedAt:this.time});
    }else{
      const anchor=this.nav.project(this.report.position);
      const lead=this.nav.project({x:anchor.x+this.velocity.x*Math.min(1.2,.65+age),y:anchor.y+this.velocity.y*Math.min(1.2,.65+age)});
      const heading=this.escapeHeading(anchor),gate=this.chooseGate(lead,heading),corridor=unit(gate.x-anchor.x,gate.y-anchor.y),side={x:-corridor.y,y:corridor.x};
      this.trap=this.phase==='contain'?gate:null;
      let slots;
      if(this.phase==='search'){
        const used=[],epoch=Math.floor((age-2.4)/1.7),radius=220+Math.min(160,age*18);
        slots=units.map((u,i)=>{
          const angle=((i+epoch*.7)/units.length)*Math.PI*2;
          const goal=this.separated({x:lead.x+Math.cos(angle)*radius,y:lead.y+Math.sin(angle)*radius},used,anchor);
          return {slot:`search-${i}`,role:'search',goal};
        });
      }else{
        const used=[anchor],point=(forward,lateral)=>({x:anchor.x+corridor.x*forward+side.x*lateral,y:anchor.y+corridor.y*forward+side.y*lateral});
        const specs=[
          ['pressure',anchor],['intercept',gate],['block',point(70,-220)],['block',point(70,220)],
          ['pressure',anchor],['block',point(440,-160)],['block',point(-250,0)],
          ['block',point(-90,-330)],['block',point(-90,330)],['block',point(440,180)],
          ['intercept',point(600,0)],['block',point(-280,200)]
        ];
        slots=specs.slice(0,units.length).map(([role,preferred],i)=>({slot:`${role}-${i}`,role,goal:role==='pressure'?anchor:this.separated(preferred,used,anchor)}));
      }
      const remaining=[...units];
      for(const slot of slots){
        const selected=this.assign(slot,remaining,previous,anchor,corridor)||remaining[0];if(!selected)break;
        remaining.splice(remaining.indexOf(selected),1);
        const prior=previous.get(selected.id);
        next.set(selected.id,{...slot,phase:this.phase,report:copy(this.report.position),assignedAt:prior?.slot===slot.slot?prior.assignedAt:this.time});
      }
    }
    this.plans=next;
  }
  snapshot(){
    const roles={pressure:0,intercept:0,block:0,search:0,respond:0,patrol:0};for(const p of this.plans.values())roles[p.role]++;
    const searchRemaining=this.phase==='search'?Math.min(SEARCH_SECONDS,Math.max(0,2.4+SEARCH_SECONDS-(this.time-this.report.time))):0;
    return {phase:this.phase,searchRemaining,refugeId:this.refugeId,age:this.report?Number((this.time-this.report.time).toFixed(2)):null,source:this.report?.source||null,known:this.report?copy(this.report.position):null,velocity:{x:Math.round(this.velocity.x),y:Math.round(this.velocity.y)},witnesses:this.witnesses,trap:this.trap?copy(this.trap):null,roles,generation:this.generation};
  }
}
