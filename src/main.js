import Phaser from 'phaser';
import { GameScene } from './GameScene.js';
import './style.css';
const parent=document.querySelector('#game');
const game=new Phaser.Game({type:Phaser.AUTO,parent:'game',backgroundColor:'#101c26',width:parent.clientWidth,height:parent.clientHeight,audio:{noAudio:true},physics:{default:'arcade',arcade:{debug:false}},scale:{mode:Phaser.Scale.RESIZE,autoCenter:Phaser.Scale.CENTER_BOTH},scene:[GameScene],render:{antialias:true,pixelArt:false},input:{keyboard:true}});
// ResizeObserver may fire before Phaser has attached its canvas on a cold load.
new ResizeObserver(()=>{if(game.isBooted&&game.scale.canvas)game.scale.resize(parent.clientWidth,parent.clientHeight);}).observe(parent);
