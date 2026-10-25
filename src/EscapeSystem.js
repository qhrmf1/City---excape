import { HELIPAD } from './worldData.js';
export class EscapeSystem {
  constructor(state){this.state=state;this.phase='locked';this.landing=0;this.departure=0;}
  update(dt,position){
    if(this.state.phase==='escape'&&this.phase==='locked')this.phase='arriving';
    if(this.phase==='arriving'){
      this.landing=Math.min(1,this.landing+dt/1.2);
      if(this.landing>=1)this.phase='ready';
    }
    if(this.phase==='ready'&&Math.hypot(position.x-HELIPAD.x,position.y-HELIPAD.y)<100){
      this.phase='departing';this.state.phase='departing';
    }
    if(this.phase==='departing'){
      this.departure=Math.min(1,this.departure+dt/2);
      if(this.departure>=1){this.state.finish();this.phase='escaped';}
    }
  }
}
