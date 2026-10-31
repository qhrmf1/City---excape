// Temporary, session-only controls. Remove this module and its mount to retire them.
export class DeveloperPanel {
  constructor(scene){
    this.scene=scene;this.open=false;
    scene.pilotView=false;
    this.panel=document.getElementById('developer-panel');
    this.life=document.getElementById('dev-life');this.speed=document.getElementById('dev-speed');
    this.life.value=scene.player.vitals.maxHealth;this.speed.value=scene.player.speedMultiplier;
    this.panel.classList.add('hidden');
    document.getElementById('dev-toggle').onclick=()=>this.toggle();
    document.getElementById('dev-close').onclick=()=>this.close();
    document.getElementById('dev-apply').onclick=()=>this.apply();
    document.getElementById('dev-default').onclick=()=>{this.life.value=1;this.speed.value=1;this.apply();};
    document.getElementById('dev-view').textContent='그래픽 확대 보기';
    document.getElementById('dev-view').onclick=()=>{scene.pilotView=!scene.pilotView;scene.fitCity();document.getElementById('dev-view').textContent=scene.pilotView?'도시 전체 보기':'그래픽 확대 보기';this.close();};
    this.key=event=>{
      if(event.code==='F2'||(this.open&&event.code==='Escape')){
        event.preventDefault();event.stopImmediatePropagation();
        if(!event.repeat)this.toggle();
      }
    };
    window.addEventListener('keydown',this.key,true);
    this.render();
  }
  toggle(){
    if(this.open){this.close();return;}
    this.open=true;this.scene.setPause(true);
    this.scene.input.keyboard.resetKeys();this.scene.input.keyboard.enabled=false;
    this.life.value=this.scene.player.vitals.maxHealth;this.speed.value=this.scene.player.speedMultiplier;
    this.panel.classList.remove('hidden');this.render();this.life.focus();
  }
  close(){
    this.open=false;this.panel.classList.add('hidden');
    this.scene.input.keyboard.resetKeys();this.scene.input.keyboard.enabled=true;
    this.scene.game.canvas.focus();
  }
  apply(){
    const scene=this.scene;
    if(!['collect','escape'].includes(scene.state.phase)){this.render();return;}
    const life=Number(this.life.value),speed=Number(this.speed.value);
    if(!Number.isInteger(life)||life<1||life>20||!Number.isFinite(speed)||speed<.25||speed>3){
      document.getElementById('dev-message').textContent='생명은 정수 1~20, 속도는 0.25~3을 입력하세요.';return;
    }
    scene.player.vitals.maxHealth=life;scene.player.vitals.health=life;
    scene.player.vitals.invulnerable=0;scene.player.speedMultiplier=speed;
    this.render();scene.refreshHud();
    document.getElementById('dev-message').textContent=`적용 완료 · 생명 ${life}로 회복 · 이동 속도 ${speed}배`;
  }
  render(){
    const scene=this.scene,locked=!['collect','escape'].includes(scene.state.phase);
    document.getElementById('dev-apply').disabled=locked;
    document.getElementById('dev-default').disabled=locked;
    document.getElementById('dev-message').textContent=locked?'종료·탑승 중에는 변경할 수 없습니다. 다시 시작해 주세요.':'창을 닫은 뒤 계속하기를 누르세요. 적용하면 입력한 생명으로 회복합니다.';
    document.getElementById('dev-status').textContent=`임시 개발자 모드 · 생명 ${scene.player.vitals.maxHealth} · 속도 ${scene.player.speedMultiplier}배`;
  }
  destroy(){window.removeEventListener('keydown',this.key,true);this.panel.classList.add('hidden');}
}
