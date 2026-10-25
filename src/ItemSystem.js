export const ITEM_INTERVAL=10;
export const ITEM_STYLE={drink:{label:'음료수',color:0x79dce6},chocolate:{label:'초콜릿',color:0xe7ac78}};

// Pure gameplay model; the scene owns graphics. Time advances only while active.
export class ItemSystem {
  constructor(facilities,nav,{random=Math.random}={}){
    this.shops=facilities.map(f=>({id:f.id,name:f.name,...nav.project(f.entrance)}));
    this.random=random;this.items=[];this.elapsed=0;this.spawned=0;this.collected=0;
  }
  update(dt,position,vitals,active=true){
    const result={spawned:[],removed:[],collected:[]};
    if(!active)return result;
    this.elapsed+=dt;
    while(this.elapsed+1e-9>=ITEM_INTERVAL){
      this.elapsed=Math.max(0,this.elapsed-ITEM_INTERVAL);
      if(!this.shops.length)continue;
      let available=this.shops.filter(s=>!this.items.some(i=>i.shopId===s.id));
      // One pickup per shop; once all shops are occupied, replace the oldest.
      if(!available.length){const old=this.items.shift();result.removed.push(old);available=this.shops.filter(s=>s.id===old.shopId);}
      const shop=available[Math.min(available.length-1,Math.floor(this.random()*available.length))];
      const type=this.random()<.7?'drink':'chocolate';
      const item={id:++this.spawned,shopId:shop.id,shopName:shop.name,type,x:shop.x,y:shop.y};
      this.items.push(item);result.spawned.push(item);
    }
    for(const item of [...this.items]){
      if(Math.hypot(item.x-position.x,item.y-position.y)>62||!vitals.useItem(item.type))continue;
      this.items.splice(this.items.indexOf(item),1);this.collected++;
      result.collected.push(item);result.removed.push(item);
    }
    return result;
  }
}
