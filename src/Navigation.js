import { WORLD } from './worldData.js';

class MinHeap {
  constructor(){this.items=[];}
  push(item){let i=this.items.length;this.items.push(item);while(i>0){const p=(i-1)>>1;if(this.items[p].score<=item.score)break;this.items[i]=this.items[p];i=p;}this.items[i]=item;}
  pop(){const root=this.items[0],last=this.items.pop();if(this.items.length){let i=0;while(i*2+1<this.items.length){let c=i*2+1;if(c+1<this.items.length&&this.items[c+1].score<this.items[c].score)c++;if(this.items[c].score>=last.score)break;this.items[i]=this.items[c];i=c;}this.items[i]=last;}return root;}
  get length(){return this.items.length;}
}

// A single static navigation grid is shared by all officers. The obstacle list is
// captured by CityMap.solid(), so paths also avoid actual cars, trees and fountain.
export class Navigation {
  constructor(obstacles,{width=WORLD.width,height=WORLD.height,cell=32,clearance=16,border=24}={}){
    Object.assign(this,{width,height,cell,clearance,border});
    this.rects=obstacles.map(o=>({x:o.x-clearance,y:o.y-clearance,w:o.w+clearance*2,h:o.h+clearance*2}));
    this.cols=Math.ceil(width/cell);this.rows=Math.ceil(height/cell);
    this.free=new Uint8Array(this.cols*this.rows);this.nodes=[];this.searches=0;this.fields=new Map();this.fieldsBuilt=0;
    for(let i=0;i<this.free.length;i++){const p=this.point(i);if(this.valid(p)){this.free[i]=1;this.nodes.push(p);}}
  }
  point(index){return {x:(index%this.cols+.5)*this.cell,y:(Math.floor(index/this.cols)+.5)*this.cell};}
  valid(p){
    const m=this.border+this.clearance;
    return p.x>=m&&p.y>=m&&p.x<=this.width-m&&p.y<=this.height-m&&!this.rects.some(r=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h);
  }
  project(p){
    const m=this.border+this.clearance+1;
    const base={x:Math.max(m,Math.min(this.width-m,p.x)),y:Math.max(m,Math.min(this.height-m,p.y))};
    if(this.valid(base))return base;
    const candidates=[];
    for(const r of this.rects)if(base.x>=r.x&&base.x<=r.x+r.w&&base.y>=r.y&&base.y<=r.y+r.h){
      candidates.push({x:r.x-1,y:base.y},{x:r.x+r.w+1,y:base.y},{x:base.x,y:r.y-1},{x:base.x,y:r.y+r.h+1});
    }
    candidates.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
    return candidates.find(n=>this.valid(n))||this.nodes.reduce((best,n)=>Math.hypot(n.x-p.x,n.y-p.y)<Math.hypot(best.x-p.x,best.y-p.y)?n:best,this.nodes[0]);
  }
  clear(a,b){
    if(!this.valid(a)||!this.valid(b))return false;
    const dx=b.x-a.x,dy=b.y-a.y;
    for(const r of this.rects){
      let enter=0,exit=1;
      if(Math.abs(dx)<1e-9){if(a.x<r.x||a.x>r.x+r.w)continue;}
      else{const t1=(r.x-a.x)/dx,t2=(r.x+r.w-a.x)/dx;enter=Math.max(enter,Math.min(t1,t2));exit=Math.min(exit,Math.max(t1,t2));if(enter>exit)continue;}
      if(Math.abs(dy)<1e-9){if(a.y<r.y||a.y>r.y+r.h)continue;}
      else{const t1=(r.y-a.y)/dy,t2=(r.y+r.h-a.y)/dy;enter=Math.max(enter,Math.min(t1,t2));exit=Math.min(exit,Math.max(t1,t2));}
      if(enter<=exit)return false;
    }
    return true;
  }
  nearest(p){
    const cx=Math.floor(p.x/this.cell),cy=Math.floor(p.y/this.cell);
    for(let radius=0;radius<=5;radius++){
      let best=-1,dist=Infinity;
      for(let y=Math.max(0,cy-radius);y<=Math.min(this.rows-1,cy+radius);y++)for(let x=Math.max(0,cx-radius);x<=Math.min(this.cols-1,cx+radius);x++){
        if(radius&&Math.abs(x-cx)!==radius&&Math.abs(y-cy)!==radius)continue;
        const id=y*this.cols+x;if(!this.free[id])continue;
        const n=this.point(id),d=Math.hypot(p.x-n.x,p.y-n.y);
        if(d<dist&&this.clear(p,n)){best=id;dist=d;}
      }
      if(best>=0)return best;
    }
    return -1;
  }
  path(start,target){
    this.searches++;
    const goal=this.project(target);
    if(this.clear(start,goal))return [goal];
    const from=this.nearest(start),to=this.nearest(goal);
    if(from<0||to<0)return [];
    const length=this.free.length,g=new Float32Array(length).fill(Infinity),parent=new Int32Array(length).fill(-1),closed=new Uint8Array(length),heap=new MinHeap();
    const tx=to%this.cols,ty=Math.floor(to/this.cols);
    const heuristic=id=>Math.abs(id%this.cols-tx)+Math.abs(Math.floor(id/this.cols)-ty);
    g[from]=0;heap.push({id:from,score:heuristic(from)});
    while(heap.length){
      const {id}=heap.pop();if(closed[id])continue;
      if(id===to){const result=[];let n=to;while(n!==-1){result.push(this.point(n));n=parent[n];}result.reverse();if(this.clear(result.at(-1),goal))result.push(goal);return result;}
      closed[id]=1;const x=id%this.cols,y=Math.floor(id/this.cols);
      for(const [nx,ny]of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
        if(nx<0||ny<0||nx>=this.cols||ny>=this.rows)continue;
        const n=ny*this.cols+nx;if(!this.free[n]||closed[n])continue;
        const cost=g[id]+1;if(cost>=g[n])continue;
        g[n]=cost;parent[n]=id;heap.push({id:n,score:cost+heuristic(n)});
      }
    }
    return [];
  }
  distanceField(target){
    const goal=this.project(target),index=this.nearest(goal);
    if(index<0)return null;
    if(this.fields.has(index))return this.fields.get(index);
    const steps=new Int32Array(this.free.length).fill(-1),queue=new Int32Array(this.free.length);
    let read=0,write=1;queue[0]=index;steps[index]=0;
    while(read<write){
      const id=queue[read++],x=id%this.cols,y=Math.floor(id/this.cols);
      for(const [nx,ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
        if(nx<0||ny<0||nx>=this.cols||ny>=this.rows)continue;
        const n=ny*this.cols+nx;if(!this.free[n]||steps[n]>=0)continue;
        steps[n]=steps[id]+1;queue[write++]=n;
      }
    }
    const result={index,steps};this.fields.set(index,result);this.fieldsBuilt++;
    if(this.fields.size>32)this.fields.delete(this.fields.keys().next().value);
    return result;
  }
  distance(position,field){
    if(!field)return Infinity;
    const p=this.project(position),index=this.nearest(p);
    if(index<0||field.steps[index]<0)return Infinity;
    const point=this.point(index);
    return field.steps[index]*this.cell+Math.hypot(p.x-point.x,p.y-point.y);
  }
}
