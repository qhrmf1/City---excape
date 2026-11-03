export class PlayerVitals {
  constructor(){this.maxHealth=1;this.health=1;this.stamina=100;this.invulnerable=0;this.recoveryDelay=0;this.exhausted=false;this.running=false;this.drinkRemaining=0;}
  useItem(type){
    if(this.health===0||!['drink','chocolate'].includes(type))return false;
    this.stamina=100;this.exhausted=false;this.recoveryDelay=0;
    if(type==='drink')this.drinkRemaining=10;
    return true;
  }
  update(dt,{moving=false,sprint=false,active=true}={}){
    this.running=false;
    if(!active||this.health===0)return;
    this.invulnerable=Math.max(0,this.invulnerable-dt);
    if(this.drinkRemaining>0){
      const protectedTime=Math.min(dt,this.drinkRemaining);
      this.drinkRemaining=Math.max(0,this.drinkRemaining-dt);
      this.stamina=100;this.exhausted=false;this.recoveryDelay=0;
      this.running=moving&&sprint;
      dt-=protectedTime;
      if(dt<1e-9)return;
    }
    if(this.exhausted&&this.stamina>=25)this.exhausted=false;
    this.running=moving&&sprint&&!this.exhausted&&this.stamina>0;
    if(this.running){
      this.stamina=Math.max(0,this.stamina-28*dt);this.recoveryDelay=.65;
      if(this.stamina===0)this.exhausted=true;
    }else{
      this.recoveryDelay=Math.max(0,this.recoveryDelay-dt);
      if(this.recoveryDelay===0)this.stamina=Math.min(100,this.stamina+22*dt);
    }
  }
  hit(){
    if(this.invulnerable>0||this.health===0)return false;
    this.health--;
    this.invulnerable=1.5;
    this.stamina=100;
    this.exhausted=false;
    this.recoveryDelay=0;
    return true;
  }
  kill(){
    if(this.health===0)return false;
    this.health=0;this.running=false;return true;
  }
}
