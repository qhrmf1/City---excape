export class RobberySystem {
  constructor(buildings,state){
    this.state=state;
    this.facilities=buildings.filter(b=>b.type==='bank'||b.type==='jewel').map((b,id)=>({...b,id,remaining:b.type==='bank'?6:2,capacity:b.type==='bank'?6:2,interval:b.type==='bank'?1.15:.65,entrance:{x:b.x+b.w/2,y:b.y+b.h+35}}));
    this.target=null;this.progress=0;
  }
  update(dt,position,holding,moving){
    const nearest=this.facilities.find(f=>Math.hypot(position.x-f.entrance.x,position.y-f.entrance.y)<95)||null;
    if(nearest!==this.target){this.target=nearest;this.progress=0;}
    if(!nearest||nearest.remaining===0||!holding||moving||this.state.phase!=='collect'){this.progress=0;return 0;}
    this.progress+=dt;
    let earned=0;
    while(this.progress+1e-9>=nearest.interval&&nearest.remaining>0){
      this.progress=Math.max(0,this.progress-nearest.interval);
      if(!this.state.addGem())break;
      nearest.remaining--;earned++;
    }
    if(nearest.remaining===0)this.progress=0;
    return earned;
  }
  get fraction(){return this.target&&this.target.remaining>0?Math.min(1,this.progress/this.target.interval):0;}
}
