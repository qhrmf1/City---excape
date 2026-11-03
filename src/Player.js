import { faceTravel } from './TopViewArt.js';
import Phaser from 'phaser';
import { SPAWN, SPEED, direction } from './worldData.js';
import { PlayerVitals } from './PlayerVitals.js';
export class Player {
  constructor(scene) {
    this.scene=scene;
    this.sprite=scene.physics.add.sprite(SPAWN.x,SPAWN.y,'thief');
    // Centered overhead sprite; retain the original 22 x 23 world collision footprint.
    this.sprite.setScale(1.4).setOrigin(.5);
    this.sprite.body.setSize(22/1.4,23/1.4).setOffset(32-11/1.4,32-11.5/1.4);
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
    faceTravel(this.sprite,x,y);
    this.phase+=dt*(this.running?21:13);
    this.sprite.setTexture(this.moving?'thief-step-'+(Math.floor(this.phase)%2):'thief');
    // Per-frame body animation; physics body retains a constant footprint.
    // Rotation follows travel; Arcade collision remains axis-aligned.
  }
  reset() {this.sprite.body.reset(SPAWN.x,SPAWN.y);this.sprite.setVelocity(0);}
}
