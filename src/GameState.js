export const GEM_GOAL = 30;
export function formatTime(seconds) {
  const total=Math.floor(seconds);
  return `${String(Math.floor(total/60)).padStart(2,'0')}:${String(total%60).padStart(2,'0')}`;
}
export class GameState {
  constructor(){this.gems=0;this.elapsed=0;this.phase='collect';}
  addGem(){
    if(this.phase!=='collect'||this.gems>=GEM_GOAL)return false;
    this.gems++;
    if(this.gems===GEM_GOAL)this.phase='escape';
    return true;
  }
  tick(dt){if(this.phase!=='won'&&this.phase!=='lost')this.elapsed+=dt;}
  lose(){if(this.phase==='collect'||this.phase==='escape')this.phase='lost';}
  finish(){if(this.phase==='departing')this.phase='won';}
}
