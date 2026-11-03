import { makeActorTexture } from './TopViewArt.js';
import Phaser from 'phaser';
import { CityMap } from './CityMap.js';
import { Player } from './Player.js';
import { WORLD, BUILDINGS, HELIPAD, ROAD_X, ROAD_Y, ROAD_START, ROAD_END, POLICE_STATION, REFUGES, refugeAt } from './worldData.js';
import { GameState, formatTime } from './GameState.js';
import { RobberySystem, ROBBERY_RADIUS } from './RobberySystem.js';
import { EscapeSystem } from './EscapeSystem.js';
import { cityView } from './viewport.js';
import { PoliceSquad } from './Police.js';
import { GameAudio } from './GameAudio.js';
import { ROLE_STYLE } from './PoliceTactics.js';
import { ItemSystem, ITEM_STYLE } from './ItemSystem.js';
import { DeveloperPanel } from './DeveloperPanel.js';

export class GameScene extends Phaser.Scene {
  constructor(){super('city');}
  create(data={}){
    this.pilotView=false;
    this.started=Boolean(data.autostart);this.paused=false;this.resultShown=false;this.lastHud=-1000;this.toastUntil=0;this.defeatReason='';
    this.audio=this.registry.get('cityAudio');
    if(!this.audio){
      const audio=new GameAudio();this.audio=audio;this.registry.set('cityAudio',audio);
      this.game.events.once(Phaser.Core.Events.DESTROY,()=>audio.destroy());
    }
    this.audio.reset();this.lastAudioPos=null;this.lastEscapeAudio='locked';this.wasExhausted=false;
    this.state=new GameState();
    this.robbery=new RobberySystem(BUILDINGS,this.state);
    this.escape=new EscapeSystem(this.state);
    this.physics.world.setBounds(24,24,WORLD.width-48,WORLD.height-48);
    this.map=new CityMap(this);
    if(!this.textures.exists('thief'))this.makePlayerTexture();
    this.player=new Player(this);
    this.physics.add.collider(this.player.sprite,this.map.solids);
    this.police=new PoliceSquad(this,this.map,this.player,source=>this.takeDamage(source));
    this.items=new ItemSystem(this.robbery.facilities,this.police.nav);this.itemViews=new Map();
    this.robKey=this.input.keyboard.addKey('E');
    this.shadow=this.add.ellipse(0,0,48,43,0x172e2b,.28).setDepth(9);
    this.playerRing=this.add.graphics().setDepth(11);
    this.facilityMarkers=this.robbery.facilities.map(f=>{
      const ring=this.add.graphics().setDepth(4);
      const label=this.add.text(f.x+f.w/2,f.y+f.h/2,'',{fontFamily:'Arial',fontStyle:'bold',color:f.type==='bank'?'#a8eddb':'#f4cee8',backgroundColor:'#1d3437',padding:{x:5,y:3}}).setOrigin(.5).setDepth(5);
      return {f,ring,label};
    });
    this.makeHelicopter();
    this.fitCity();
    this.scale.on('resize',this.fitCity,this);
    for(const id of ['pause','result','interaction','toast'])document.getElementById(id).classList.add('hidden');
    document.getElementById('app').classList.remove('chased','hurt');
    document.getElementById('overlay').classList.toggle('hidden',this.started);
    document.getElementById('objective-title').textContent='도시의 보석을 모으세요';
    document.getElementById('objective-text').textContent='은행 3곳과 보석상 6곳의 입구에서 E를 길게 누르세요.';
    document.getElementById('start').onclick=()=>{
      this.started=true;document.getElementById('overlay').classList.add('hidden');
      this.activateAudio('start');
      this.enterFullscreen();this.game.canvas.focus();
    };
    const restart=()=>{this.audio.unlock();this.input.keyboard.resetKeys();this.scene.restart({autostart:true});};
    document.getElementById('reset').onclick=restart;
    document.getElementById('restart').onclick=restart;
    document.getElementById('resume').onclick=()=>{this.setPause(false);this.game.canvas.focus();};
    document.getElementById('sound-toggle').onclick=()=>this.toggleSound();
    document.getElementById('volume').oninput=event=>{this.audio.setVolume(Number(event.target.value)/100);this.audio.unlock();this.refreshAudioUI();};
    document.getElementById('volume').onkeydown=event=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(event.key))event.stopPropagation();};
    this.input.keyboard.on('keydown-M',event=>{if(!event.repeat)this.toggleSound();});
    document.getElementById('fullscreen').onclick=()=>{
      if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
      else this.enterFullscreen();
      this.game.canvas.focus();
    };
    this.input.keyboard.on('keydown-ESC',()=>{if(this.started&&!this.resultShown)this.setPause(!this.paused);});
    this.onBlur=()=>{this.audio.setActive(false);this.audio.stopAll();if(this.started&&!this.resultShown)this.setPause(true);this.input.keyboard.resetKeys();};
    this.wasFullscreen=Boolean(document.fullscreenElement);
    this.onFullscreen=()=>{
      const full=Boolean(document.fullscreenElement);
      if(this.wasFullscreen&&!full&&this.started&&!this.resultShown)this.setPause(true);
      this.wasFullscreen=full;
      document.getElementById('fullscreen').textContent=full?'⛶ 창 모드':'⛶ 전체 화면';
    };
    window.addEventListener('blur',this.onBlur);
    this.onVisibility=()=>{if(document.hidden)this.onBlur();};
    document.addEventListener('visibilitychange',this.onVisibility);
    document.addEventListener('fullscreenchange',this.onFullscreen);
    this.onFullscreen();
    this.events.once('shutdown',()=>{
      this.audio.setActive(false);this.audio.stopAll();
      window.removeEventListener('blur',this.onBlur);
      document.removeEventListener('visibilitychange',this.onVisibility);
      document.removeEventListener('fullscreenchange',this.onFullscreen);
      this.scale.off('resize',this.fitCity,this);
    });
    this.game.canvas.tabIndex=0;
    this.developer=new DeveloperPanel(this);
    this.events.once('shutdown',()=>this.developer.destroy());
    this.game.canvas.setAttribute('aria-label','도시 전체 게임 화면. WASD 또는 방향키 이동, Shift 달리기, E 시설 털기, ESC 일시정지');
    if(this.started){this.audio.setActive(true);this.audio.play('start');this.game.canvas.focus();}
    this.refreshHud();
  }
  enterFullscreen(){
    if(document.fullscreenElement)return;
    if(document.documentElement.requestFullscreen){
      document.documentElement.requestFullscreen().catch(()=>this.toast('창 전체 화면으로 실행 중 · 브라우저 F11도 사용할 수 있습니다.'));
    }else this.toast('창 전체 화면으로 실행 중 · 브라우저 F11도 사용할 수 있습니다.');
  }
  async activateAudio(cue){
    const ready=await this.audio.unlock();
    if(ready&&this.started&&!this.paused&&!this.resultShown){this.audio.setActive(true);if(cue)this.audio.play(cue);}
    this.refreshAudioUI();
  }
  toggleSound(){this.audio.toggle();this.audio.unlock().then(()=>this.refreshAudioUI());this.refreshAudioUI();this.game.canvas.focus();}
  refreshAudioUI(){
    const audio=this.audio,button=document.getElementById('sound-toggle'),metrics=audio.metrics();
    button.textContent=!metrics.supported?'♪ 소리 미지원':audio.enabled?'♪ 소리 켜짐':'♪ 소리 꺼짐';
    button.setAttribute('aria-label',audio.enabled?'소리 끄기':'소리 켜기');
    button.setAttribute('aria-pressed',String(audio.enabled));button.disabled=!metrics.supported;
    button.title=metrics.unlocked?'M키로 소리 켜기·끄기':'게임 시작 시 소리가 재생됩니다.';
    button.dataset.audio=JSON.stringify(metrics);
    document.getElementById('volume').value=Math.round(audio.volume*100);
    document.getElementById('volume-value').textContent=`${Math.round(audio.volume*100)}%`;
    document.getElementById('volume').disabled=!metrics.supported;
  }
  fitCity(){
    const v=cityView(this.scale.width,this.scale.height);
    if(this.pilotView)v.zoom=Math.min(1.2,v.zoom*3);
    this.cameras.main.stopFollow().setViewport(v.left,0,v.width,v.height).setZoom(v.zoom).centerOn(WORLD.width/2,WORLD.height/2);
    if(this.pilotView)this.cameras.main.startFollow(this.player.sprite,true,1,1);
    this.game.canvas.dataset.cityView=JSON.stringify({canvasWidth:this.scale.width,canvasHeight:this.scale.height,viewWidth:v.width,zoom:v.zoom,worldWidth:WORLD.width,worldHeight:WORLD.height});
    for(const marker of this.facilityMarkers||[])marker.label.setFontSize(Math.round(11/v.zoom)).setPadding(4/v.zoom,2/v.zoom);
  }
  setPause(value){
    if(!this.started||this.resultShown)return;
    this.paused=value;this.player.sprite.setVelocity(0);
    this.audio.setActive(!value&&this.started&&!this.resultShown);
    if(!value)this.activateAudio();
    if(value)this.police.stop();
    document.getElementById('pause').classList.toggle('hidden',!value);
    if(value)document.getElementById('interaction').classList.add('hidden');
  }
  toast(message){
    document.getElementById('toast').textContent=message;
    document.getElementById('toast').classList.remove('hidden');
    this.toastUntil=this.time.now+4200;
  }
  takeDamage(source='police'){
    if(!this.started||this.paused||!['collect','escape'].includes(this.state.phase))return;
    if(!(source==='shell'?this.player.vitals.kill():this.player.vitals.hit()))return;
    this.defeatReason=source;
    this.audio.play('damage');
    document.getElementById('app').classList.add('hurt');
    this.time.delayedCall(250,()=>document.getElementById('app').classList.remove('hurt'));
    if(this.player.vitals.health===0){
      this.state.lose();this.player.sprite.setVelocity(0);
      this.police.stop();
    }else this.toast(`경찰과 접촉! 체력 ${this.player.vitals.health}칸 · 1.5초 무적`);
  }
  makePlayerTexture(){
    makeActorTexture(this,'thief');
  }

  makeHelicopter(){
    const g=this.add.graphics();
    g.lineStyle(8,0x273f43).lineBetween(-45,-30,-45,50).lineBetween(45,-30,45,50);
    g.fillStyle(0xa8c0b8).fillRect(-9,40,18,90).fillRoundedRect(-36,115,72,13,5);
    g.fillStyle(0xe5e9d8).fillEllipse(0,0,80,130);
    g.fillStyle(0x46788a).fillRoundedRect(-30,-45,60,37,12);
    g.lineStyle(4,0x8da9a5).lineBetween(0,-43,0,-10);
    g.fillStyle(0x819b8a).fillRoundedRect(-24,15,48,35,6);
    this.rotor=this.add.rectangle(0,0,250,9,0x263a40).setAlpha(.88);
    const hub=this.add.circle(0,0,10,0xe5edcc);
    this.helicopter=this.add.container(HELIPAD.x,HELIPAD.y,[g,this.rotor,hub]).setDepth(30).setVisible(false);
    this.heliBeacon=this.add.graphics().setDepth(4);
  }
  sparkle(x,y){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const star=this.add.star(x,y,4,3,11,0xe3f2a0).setDepth(40);
      this.tweens.add({targets:star,x:x+Math.cos(a)*95,y:y+Math.sin(a)*95,alpha:0,duration:600,onComplete:()=>star.destroy()});
    }
  }
  makeItemView(item){
    const style=ITEM_STYLE[item.type],g=this.add.graphics();
    g.fillStyle(0x112c34,.9).fillCircle(0,0,47);
    g.lineStyle(4,style.color,.9).strokeCircle(0,0,43);
    if(item.type==='drink'){
      g.fillStyle(0x79dce6).fillRoundedRect(-18,-25,36,51,7);
      g.fillStyle(0xe4f8e0).fillRect(-19,-14,38,25);
      g.fillStyle(0x2b6b7d).fillRect(-12,-32,24,9);
      g.fillStyle(0x42a4bb).fillTriangle(3,-10,-8,3,0,3).fillTriangle(0,3,10,3,-3,14);
    }else{
      g.fillStyle(0xe8ac7a).fillRoundedRect(-22,-28,44,57,4);
      g.fillStyle(0x61372e).fillRect(-18,-24,36,33);
      g.lineStyle(3,0x9e6650).lineBetween(0,-24,0,9).lineBetween(-18,-8,18,-8);
      g.fillStyle(0xf6d8a5).fillTriangle(-22,10,22,10,22,28);
    }
    const label=this.add.text(0,48,style.label,{fontFamily:'Arial',fontStyle:'bold',color:'#'+style.color.toString(16),backgroundColor:'#193039',padding:{x:3,y:1}}).setOrigin(.5,0);
    const view=this.add.container(item.x,item.y,[g,label]).setDepth(7);
    this.itemViews.set(item.id,{view,label});
  }
  updateItems(dt,active){
    const events=this.items.update(dt,this.player.sprite,this.player.vitals,active);
    for(const item of events.spawned)this.makeItemView(item);
    for(const item of events.removed){this.itemViews.get(item.id)?.view.destroy();this.itemViews.delete(item.id);}
    for(const item of events.collected){
      this.sparkle(item.x,item.y);this.audio.play('pickup');
      this.toast(item.type==='drink'?'음료수 획득! 10초 동안 스태미나 100 유지':'초콜릿 획득! 스태미나 100 회복');
    }
    for(const item of this.items.items){
      const entry=this.itemViews.get(item.id);
      entry.view.setY(item.y+Math.sin((this.state.elapsed+item.id)*3)*7);
      entry.label.setFontSize(Math.round(8/this.cameras.main.zoom));
    }
  }
  update(time,delta){
    if(!this.player)return;
    const dt=Math.min(delta,100)/1000;
    const active=this.started&&!this.paused&&!['won','lost'].includes(this.state.phase);
    const canMove=active&&this.state.phase!=='departing';
    this.player.update(dt,canMove);
    const p=this.player.sprite;this.shadow.setPosition(p.x+12,p.y+16);
    if(active){
      this.state.tick(dt);
      const earned=this.robbery.update(dt,p,this.robKey.isDown);
      if(earned){
        this.sparkle(p.x,p.y);
        this.audio.play('gem');
        const added=this.police.sync(this.state.gems);
        if(added)this.audio.play('reinforcement');
        this.police.alarm(p.body.center);
        const units=`경찰 ${this.police.officers.length} · 경찰차 ${this.police.fleet.cars.length} · 탱크 ${this.police.fleet.tanks.length}`;
        this.toast(this.state.gems===30?'보석 30개 확보 · 탱크 추가 증원! 헬기장으로 이동하세요.':added?`증원! ${units} · 보석 ${this.state.gems}/30`:`보석 +${earned} · ${this.state.gems} / 30`);
      }
      this.escape.update(dt,p);
      this.rotor.angle+=dt*1600;
    }
    this.police.update(dt,this.state.gems,canMove);
    this.updateItems(dt,canMove);
    p.setAlpha(this.player.vitals.invulnerable>0&&Math.floor(this.state.elapsed*12)%2===0?.35:1);
    this.helicopter.setVisible(this.escape.phase!=='locked');
    this.heliBeacon.clear();
    if(this.escape.phase!=='locked'){
      const a=this.escape.landing,d=this.escape.departure;
      this.helicopter.setPosition(HELIPAD.x+(1-a)*600+d*450,HELIPAD.y-(1-a)*600-d*1000).setScale(1+(1-a)*.6+d*.5).setAlpha(1-d*.7);
      this.heliBeacon.lineStyle(6,0xd7ed9a,.65).strokeCircle(HELIPAD.x,HELIPAD.y,105+Math.sin(time/250)*10);
    }
    const boarded=this.state.phase==='departing'||this.state.phase==='won';
    p.setVisible(!boarded);this.shadow.setVisible(!boarded);
    this.playerRing.clear();
    if(!boarded)this.playerRing.lineStyle(2/this.cameras.main.zoom,0xffefaa,.9).strokeCircle(p.x,p.y,46).fillStyle(0xffefaa).fillTriangle(p.x,p.y-94,p.x-12,p.y-75,p.x+12,p.y-75);
    const audioActive=this.started&&!this.paused&&!['won','lost'].includes(this.state.phase);
    const moved=this.lastAudioPos&&Math.hypot(p.x-this.lastAudioPos.x,p.y-this.lastAudioPos.y)>.5;
    let threat=0;
    for(const officer of this.police.officers)if(officer.ai.mode==='chase')threat=Math.max(threat,1-Math.hypot(officer.sprite.x-p.x,officer.sprite.y-p.y)/650);
    if(audioActive){
      if(this.player.vitals.exhausted&&!this.wasExhausted)this.audio.play('tired');
      if(this.escape.phase!==this.lastEscapeAudio){
        if(this.escape.phase==='arriving')this.audio.play('helicopter');
        if(this.escape.phase==='departing')this.audio.play('boarding');
      }
    }
    this.wasExhausted=this.player.vitals.exhausted;this.lastEscapeAudio=this.escape.phase;
    this.audio.update(dt,{vehicles:this.police.fleet.audioState(),active:audioActive,moving:canMove&&moved,running:this.player.running,robbing:canMove&&this.state.phase==='collect'&&this.robKey.isDown&&this.robbery.target?.remaining>0,threat,helicopter:['arriving','ready','departing'].includes(this.escape.phase),rotorLevel:.2+Math.max(0,1-Math.hypot(p.x-HELIPAD.x,p.y-HELIPAD.y)/1800)});
    this.lastAudioPos={x:p.x,y:p.y};
    if(['won','lost'].includes(this.state.phase)&&!this.resultShown){
      this.resultShown=true;
      document.getElementById('interaction').classList.add('hidden');
      const won=this.state.phase==='won';
      this.audio.finish(won);
      document.getElementById('result-label').textContent=won?'MISSION COMPLETE':'BUSTED';
      document.getElementById('result-title').textContent=won?'도시 탈출 성공!':'경찰에게 붙잡혔습니다';
      document.getElementById('result-description').textContent=won?'보석 30개를 확보하고 도시를 떠났습니다.':this.defeatReason==='shell'?'탱크 포탄에 맞았습니다. 조준선이 보이면 옆으로 피하거나 건물 뒤로 숨으세요.':'생명이 모두 소진됐습니다. 달리기와 골목을 활용해 추격을 피하세요.';
      document.getElementById('result-gems').textContent=`${this.state.gems} / 30`;
      document.getElementById('result-time-label').textContent=won?'탈출 시간':'생존 시간';
      document.getElementById('result-time').textContent=formatTime(this.state.elapsed);
      document.getElementById('result').classList.remove('hidden');
    }
    if(time>this.toastUntil)document.getElementById('toast').classList.add('hidden');
    if(time-this.lastHud>65){this.lastHud=time;this.refreshHud();}
  }
  refreshHud(){
    this.refreshAudioUI();
    const p=this.player.sprite,f=this.robbery.target;
    document.getElementById('gems').textContent=this.state.gems;
    document.getElementById('timer').textContent=formatTime(this.state.elapsed);
    const vitals=this.player.vitals;
    document.getElementById('health').textContent=vitals.maxHealth>5?`♥ ${vitals.health}/${vitals.maxHealth}`:'♥'.repeat(vitals.health)+'♡'.repeat(vitals.maxHealth-vitals.health);
    document.getElementById('health').setAttribute('aria-label',`생명 ${vitals.health}/${vitals.maxHealth}`);
    document.getElementById('stamina').value=vitals.stamina;
    document.getElementById('stamina-value').textContent=`${Math.round(vitals.stamina)}%`;
    const boost=document.getElementById('boost-status');
    boost.textContent=vitals.drinkRemaining>0?`음료수 ${Math.ceil(vitals.drinkRemaining)}초`:'';
    boost.hidden=vitals.drinkRemaining<=0;
    document.getElementById('stamina').classList.toggle('boosted',vitals.drinkRemaining>0);
    this.game.canvas.dataset.items=JSON.stringify({nextIn:Number((10-this.items.elapsed).toFixed(2)),spawned:this.items.spawned,collected:this.items.collected,drinkRemaining:vitals.drinkRemaining,items:this.items.items});
    document.getElementById('stamina').classList.toggle('exhausted',vitals.exhausted);
    document.getElementById('police-count').textContent=this.police.totalUnits;
    const modes={patrol:0,alert:0,chase:0,search:0};
    for(const officer of this.police.officers)modes[officer.ai.mode]++;
    const tactics=this.police.tactics.snapshot(),r=tactics.roles;
    const squadText=tactics.phase==='respond'?`상점 경보 · 전원 출동 ${r.respond}`:tactics.phase==='contain'?`추격 ${r.pressure} · 요격 ${r.intercept} · 차단 ${r.block}`:tactics.phase==='search'?`분산 수색 ${r.search} · ${Math.ceil(tactics.searchRemaining)}초`:`구역 순찰 ${this.police.officers.length}`;
    document.getElementById('ai-summary').textContent=`경찰 ${this.police.officers.length} · 경찰차 ${this.police.fleet.cars.length} · 탱크 ${this.police.fleet.tanks.length}\n${squadText}`;
    this.game.canvas.dataset.vehicles=JSON.stringify(this.police.fleet.snapshot());
    this.game.canvas.dataset.tactics=JSON.stringify(tactics);
    document.getElementById('app').classList.toggle('chased',this.started&&!this.paused&&!this.resultShown&&this.police.officers.some(o=>o.ai.mode==='chase'&&Math.hypot(o.sprite.x-p.x,o.sprite.y-p.y)<600));
    this.game.canvas.dataset.police=JSON.stringify(this.police.officers.map(o=>({id:o.id,x:Math.round(o.sprite.x),y:Math.round(o.sprite.y),mode:o.ai.mode,role:o.ai.role,goal:o.ai.goal,post:this.police.tactics.plans.get(o.id)?.goal,route:o.ai.route.length})));
    this.game.canvas.dataset.player=JSON.stringify({x:p.x,y:p.y,body:{x:p.body.x,y:p.body.y,width:p.body.width,height:p.body.height},scale:p.scaleX,health:vitals.health,maxHealth:vitals.maxHealth,speedMultiplier:this.player.speedMultiplier,stamina:vitals.stamina,searches:this.police.nav.searches});
    document.getElementById('position').textContent=`${Math.round(p.x)}, ${Math.round(p.y)}`;
    document.getElementById('movement').textContent=!this.started?'준비':this.paused?'일시정지':this.state.phase==='lost'?'체포됨':this.state.phase==='won'?'탈출 성공':this.state.phase==='departing'?'헬기 이륙 중':this.state.phase==='collect'&&this.robKey.isDown&&f?.remaining>0?(this.player.moving?'이동하며 보석 확보 중':'보석 확보 중'):refugeAt(p)?'도둑 전용 골목':this.player.running?'달리기':vitals.exhausted?'기진맥진 · 25%까지 회복':this.player.moving?'걷기':'대기';
    const interact=this.started&&!this.paused&&f&&this.state.phase==='collect';
    document.getElementById('interaction').classList.toggle('hidden',!interact);
    if(interact){
      document.getElementById('interaction-title').textContent=f.name;
      document.getElementById('remaining').textContent=f.remaining?`남은 보석 ${f.remaining}개`:'확보 완료';
      document.getElementById('robbery-progress').value=this.robbery.fraction;
      document.getElementById('interaction-help').textContent=f.remaining?'E를 길게 누르세요 · 원 안에서는 이동 가능 · E를 놓거나 원 밖으로 나가면 현재 게이지만 초기화됩니다':'이 시설의 보석을 모두 확보했습니다. 다음 시설로 이동하세요.';
    }
    if(this.state.phase==='lost'){
      document.getElementById('objective-title').textContent='체력이 모두 소진됐습니다';
      document.getElementById('objective-text').textContent='다시 도전해 경찰을 따돌려 보세요.';
    }else if(this.state.phase!=='collect'){
      document.getElementById('objective-title').textContent=this.state.phase==='won'?'도시 탈출 성공!':'헬기장으로 이동하세요';
      document.getElementById('objective-text').textContent='보석 30개 확보 완료. 남쪽 H 표시에 들어가면 자동으로 탑승합니다.';
    }
    for(const {f,ring,label}of this.facilityMarkers){
      label.setText(f.remaining?`◆ ${f.remaining}`:'✓').setAlpha(f.remaining?1:.55);
      const color=f.remaining?(f.type==='bank'?0x97dcca:0xdfaed0):0x748d79;
      ring.clear();
      if(f.remaining)ring.fillStyle(color,.12).fillCircle(f.entrance.x,f.entrance.y,ROBBERY_RADIUS).lineStyle(1/this.cameras.main.zoom,color,.7).strokeCircle(f.entrance.x,f.entrance.y,ROBBERY_RADIUS);
      ring.fillStyle(color,.7).fillCircle(f.entrance.x,f.entrance.y,29);
    }
    this.drawMinimap();
  }
  drawMinimap(){
    const canvas=document.getElementById('minimap'),ctx=canvas.getContext('2d');
    const sx=canvas.width/WORLD.width,sy=canvas.height/WORLD.height;
    ctx.fillStyle='#3f6050';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#a1aa8f';for(const x of ROAD_X)ctx.fillRect(x*sx,0,130*sx,canvas.height);
    for(const y of ROAD_Y)ctx.fillRect(ROAD_START*sx,y*sy,(ROAD_END-ROAD_START)*sx,128*sy);
    ctx.fillStyle='#6f956c';ctx.fillRect(1220*sx,820*sy,590*sx,390*sy);
    for(const b of BUILDINGS){ctx.fillStyle=b.type==='bank'?'#77c8bc':b.type==='jewel'?'#d0a5be':b.type==='bakery'?'#e6b77d':b.type==='station'?'#79a1cf':'#6e8180';ctx.fillRect(b.x*sx,b.y*sy,b.w*sx,b.h*sy);}
    for(const r of REFUGES){
      ctx.fillStyle='#8de4cd';ctx.fillRect(r.x*sx,r.y*sy,r.w*sx,r.h*sy);
    }
    ctx.font='bold 13px Arial';ctx.textAlign='center';
    for(const facility of this.robbery.facilities){
      const x=(facility.x+facility.w/2)*sx,y=(facility.y+facility.h/2)*sy;
      ctx.fillStyle=facility.remaining?'#17282e':'#384c47';
      ctx.fillRect(x-11,y-9,22,18);
      ctx.fillStyle=facility.remaining?'#ffe9a4':'#98b4a6';
      ctx.fillText(facility.remaining?String(facility.remaining):'✓',x,y+5);
    }
    ctx.fillStyle='#152e45';ctx.fillText('P',(POLICE_STATION.x+POLICE_STATION.w/2)*sx,(POLICE_STATION.y+POLICE_STATION.h/2)*sy+5);
    ctx.strokeStyle=this.state.gems===30?'#efffab':'#91a785';ctx.lineWidth=2;ctx.beginPath();ctx.arc(HELIPAD.x*sx,HELIPAD.y*sy,9,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle='#c4d995';ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.fillText('H',HELIPAD.x*sx,HELIPAD.y*sy+4);
    for(const officer of this.police.officers){
      ctx.fillStyle='#'+ROLE_STYLE[officer.ai.role||'patrol'].color.toString(16).padStart(6,'0');ctx.beginPath();ctx.arc(officer.sprite.x*sx,officer.sprite.y*sy,2.8,0,Math.PI*2);ctx.fill();
    }
    for(const item of this.items.items){ctx.fillStyle='#'+ITEM_STYLE[item.type].color.toString(16);ctx.fillRect(item.x*sx-3,item.y*sy-3,6,6);}
    for(const car of this.police.fleet.cars){ctx.fillStyle='#88d7ff';ctx.fillRect(car.sprite.x*sx-4,car.sprite.y*sy-3,8,6);if(car.driver.body.enable){ctx.beginPath();ctx.arc(car.driver.x*sx,car.driver.y*sy,2.5,0,Math.PI*2);ctx.fill();}}
    for(const tank of this.police.fleet.tanks){ctx.fillStyle='#ffc17b';ctx.beginPath();ctx.moveTo(tank.sprite.x*sx,tank.sprite.y*sy-5);ctx.lineTo(tank.sprite.x*sx+5,tank.sprite.y*sy+4);ctx.lineTo(tank.sprite.x*sx-5,tank.sprite.y*sy+4);ctx.closePath();ctx.fill();}
    if(this.state.phase!=='won'&&this.state.phase!=='departing'){
      const p=this.player.sprite;ctx.fillStyle='#172c2c';ctx.beginPath();ctx.arc(p.x*sx,p.y*sy,6,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#fff2aa';ctx.beginPath();ctx.arc(p.x*sx,p.y*sy,3.5,0,Math.PI*2);ctx.fill();
    }
  }
}
