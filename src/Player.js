import Phaser from 'phaser';
import { SPAWN, SPEED, direction } from './worldData.js';
import { PlayerVitals } from './PlayerVitals.js';
export class Player {
  constructor(scene) {
    this.scene=scene;
    this.sprite=scene.physics.add.sprite(SPAWN.x,SPAWN.y,'thief');
    // Twice the visual size; keep the original foot collision footprint for alleys.
    this.sprite.setScale(2).setOrigin(.5,.74);
    this.sprite.body.setSize(11,11.5).setOffset(18.5,36.5);
    this.vitals=new PlayerVitals();this.speedMultiplier=1;
    this.sprite.setCollideWorldBounds(true).setDepth(10);
    this.keys=scene.input.keyboard.addKeys('W,A,S,D,SHIFT,UP,DOWN,LEFT,RIGHT');
    this.facing=1;this.phase=0;
  }
  update(dt,active) {
    const k=this.keys;
    const x=active?Number(k.D.isDown||k.RIGHT.isDown)-Number(k.A.isDown||k.LEFT.isDown):0;
    const y=active?Number(k.S.isDown||k.DOWN.isDown)-Number(k.W.isDown||k.UP.isDown):0;
    this.moving=!!(x||y);
    this.vitals.update(dt,{moving:this.moving,sprint:k.SHIFT.isDown,active});
    this.running=this.vitals.running;
    const velocity=direction(x,y,(this.running?SPEED.run:SPEED.walk)*this.speedMultiplier);
    this.sprite.setVelocity(velocity.x,velocity.y);
    if(x)this.facing=x;
    this.sprite.setFlipX(this.facing<0);
    this.phase+=dt*(this.running?21:13);
    // Per-frame body animation; physics body retains a constant footprint.
    this.sprite.setAngle(this.moving?Math.sin(this.phase)*5:0);
  }
  reset() {this.sprite.body.reset(SPAWN.x,SPAWN.y);this.sprite.setVelocity(0);}
}
