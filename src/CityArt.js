import { WORLD, ROAD_X, ROAD_Y, ROAD_START, ROAD_END, REFUGES, HELIPAD } from './worldData.js';
// One light direction, orthographic materials. Textures are generated once and
// reused; buildings, trees and vehicles remain independent physical objects.
const circle=(c,x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
const plate=(c,x,y,w,h,color,lift=6)=>{
  c.fillStyle='#13231f45';c.fillRect(x+lift,y+lift*1.3,w,h);
  c.fillStyle=color;c.fillRect(x,y,w,h);
  c.fillStyle='#fff7db90';c.fillRect(x,y,w,2);c.fillRect(x,y,2,h);
  c.fillStyle='#17251e66';c.fillRect(x+w-3,y,3,h);c.fillRect(x,y+h-3,w,3);
};
const texture=(s,key,w,h,draw)=>{if(!s.textures.exists(key)){const t=s.textures.createCanvas(key,w,h);draw(t.context,w,h);t.refresh();}return key;};
export function cityGround(scene){
  const {width:w,height:h}=WORLD;
  for(const x of [0,w/2])for(const y of [0,h/2]){
    const key=texture(scene,'city-ground-'+x+'-'+y,w/2,h/2,c=>{
      c.save();
      c.translate(-x,-y);
      drawGround(c,w,h);
      c.restore();
    });
    scene.add.image(x,y,key).setOrigin(0);
  }
}
function drawGround(c,w,h){
    c.fillStyle='#799451';c.fillRect(0,0,w,h);
    for(let i=0;i<18000;i++){c.fillStyle=i%2?'#d6e59715':'#304a2714';c.fillRect((i*137.37)%w,(i*83.61)%h,3,2);}
    const xs=ROAD_X,ys=ROAD_Y;
    c.fillStyle='#dedec9';for(const x of xs)c.fillRect(x-25,30,180,h-55);for(const y of ys)c.fillRect(35,y-25,w-50,178);
    c.strokeStyle='#a8b09a';c.lineWidth=1;
    for(const x of xs)for(let y=35;y<h-30;y+=25){c.beginPath();c.moveTo(x-24,y);c.lineTo(x+155,y);c.stroke();}
    for(const y of ys)for(let x=35;x<w-20;x+=25){c.beginPath();c.moveTo(x,y-24);c.lineTo(x,y+153);c.stroke();}
    c.fillStyle='#373e40';for(const x of xs)c.fillRect(x,30,130,h-60);for(const y of ys)c.fillRect(ROAD_START,y,ROAD_END-ROAD_START,128);
    for(let i=0;i<14000;i++){const x=(i*91.71)%w,y=(i*163.39)%h;if(xs.some(v=>x>=v&&x<=v+130)||ys.some(v=>y>=v&&y<=v+128)){c.fillStyle=i%2?'#e2e7da08':'#101b1d10';c.fillRect(x,y,2,2);}}
    c.fillStyle='#c4c6ab';for(const x of xs)for(let y=36;y<h-30;y+=70)if(!ys.some(v=>y>v-50&&y<v+160))c.fillRect(x+64,y,2,30);
    for(const y of ys)for(let x=65;x<w-30;x+=70)if(!xs.some(v=>x>v-50&&x<v+160))c.fillRect(x,y+63,30,2);
    for(const x of xs)for(const y of ys){
      c.fillStyle='#373e40';c.fillRect(x-3,y-3,136,134);
      c.fillStyle='#e3e6d8';for(let n=0;n<9;n++){
        c.fillRect(x+3+n*14,y-22,7,18);c.fillRect(x+3+n*14,y+132,7,18);
        if(x>60)c.fillRect(x-22,y+3+n*14,18,7);if(x<ROAD_X.at(-1))c.fillRect(x+134,y+3+n*14,18,7);
      }
      // Street light viewed from above, with a consistent cast shadow.
      for(const [px,py] of [[x-15,y-15],[x+145,y+145]]){
        c.strokeStyle='#24332c55';c.lineWidth=5;c.beginPath();c.moveTo(px,py);c.lineTo(px+19,py+27);c.stroke();
        circle(c,px,py,4,'#4d5c4e');c.fillStyle='#f3eecb';c.fillRect(px-3,py-7,6,11);
      }
    }
    // Open park: paths, flower beds and benches are ground decoration.
    plate(c,1220,820,590,390,'#ded9bc',2);c.fillStyle='#87a75d';c.fillRect(1232,832,566,366);
    c.fillStyle='#cec7a6';c.fillRect(1232,995,566,42);c.fillRect(1490,832,42,366);
    for(const [x,y] of [[1350,865],[1610,865],[1350,1158],[1610,1158]]){
      plate(c,x,y,92,18,'#504b32',3);c.fillStyle='#6b9149';c.fillRect(x+3,y+3,86,12);
      for(let n=0;n<9;n++)circle(c,x+8+n*9,y+8,2,n%2?'#f0bd95':'#e7dcb2');
    }
    for(const [x,y] of [[1400,975],[1600,1055]]){plate(c,x,y,60,14,'#a78c5b',5);c.fillStyle='#d2b57d';c.fillRect(x+3,y+3,54,2);}
    circle(c,1511,1016,57,'#eee6cc');circle(c,1511,1016,49,'#365e66');circle(c,1508,1013,43,'#78bcc1');
    for(let n=0;n<4;n++){c.strokeStyle='#c5e9de66';c.lineWidth=2;c.beginPath();c.arc(1508,1013,12+n*9,0,Math.PI*2);c.stroke();}circle(c,1508,1013,8,'#e7e6cb');
    for(const r of REFUGES){
      c.fillStyle='#316e64';c.fillRect(r.x,r.y,r.w,r.h);
      c.strokeStyle='#89e8cf';c.lineWidth=4;c.strokeRect(r.x+3,r.y+3,r.w-6,r.h-6);
      c.fillStyle='#b2ebd3';c.textAlign='center';c.font='bold 23px Arial';
      c.fillText('↓',r.x+r.w/2,r.y+32);c.fillText('↑',r.x+r.w/2,r.y+r.h-10);
    }
    plate(c,3750,3406,370,54,'#647f92',2);
    plate(c,2975,3110,585,280,'#545d57',2);c.strokeStyle='#d9d9ba';c.lineWidth=3;
    for(let x=2995;x<3540;x+=75)c.strokeRect(x,3125,65,55);
    circle(c,HELIPAD.x,HELIPAD.y,100,'#394c40');c.strokeStyle='#d2ddad';c.lineWidth=5;c.beginPath();c.arc(HELIPAD.x,HELIPAD.y,89,0,Math.PI*2);c.stroke();
    c.fillStyle='#d9e2b9';c.textAlign='center';c.font='bold 80px Arial';c.fillText('H',HELIPAD.x,HELIPAD.y+28);
    c.strokeStyle='#b4c294';c.lineWidth=8;c.strokeRect(25,25,w-50,h-50);
}
export function cityRoof(scene,b){
  return texture(scene,`city-roof-${b.x}-${b.y}`,b.w,b.h+15,(c,w,h)=>{
    const seed=Math.floor(b.x/10+b.y/10),bank=b.type==='bank',jewel=b.type==='jewel';
    const colors=b.type==='station'?['#869db9','#4e6786']:bank?['#8c9b87','#66776d']:jewel?['#acb3ad','#737e81']:b.type==='bakery'?['#c09a70','#8b6e50']:[['#b4b49c','#7e8270'],['#9caaad','#647a7d'],['#b5a18c','#887565']][seed%3];
    c.fillStyle='#e2dfca';c.fillRect(0,0,w,h);
    const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,colors[0]);g.addColorStop(1,colors[1]);c.fillStyle=g;c.fillRect(9,9,w-18,h-18);
    c.fillStyle='#2030w-50';c.fillRect(9,9,w-18,8);c.fillRect(9,9,8,h-18);
    for(let n=0;n<1800;n++){c.fillStyle=n%2?'#f5f6dd15':'#182a2418';c.fillRect(12+(n*73.17%(w-24)),12+(n*39.31%(h-24)),1.5,1.5);}
    c.strokeStyle='#303c3625';c.lineWidth=1;for(let y=20;y<h-12;y+=38){c.beginPath();c.moveTo(10,y);c.lineTo(w-10,y);c.stroke();}
    c.fillStyle='#f5f0d7';c.fillRect(0,0,w,4);c.fillRect(0,0,4,h);c.fillStyle='#586556';c.fillRect(w-5,0,5,h);c.fillRect(0,h-5,w,5);
    // Different roof plans: service core and ducts, skylights and solar arrays.
    plate(c,25,24,Math.min(w-50,105),60,'#c3c8b6',12);
    for(let n=0;n<2;n++){const x=48+n*42;plate(c,x-14,36,30,32,'#d5d9c9',3);circle(c,x+1,52,11,'#475b59');
      c.strokeStyle='#9baba3';c.lineWidth=2;for(let k=0;k<6;k++){const a=k*Math.PI/3;c.beginPath();c.moveTo(x+1,52);c.lineTo(x+1+Math.cos(a)*9,52+Math.sin(a)*9);c.stroke();}}
    plate(c,120,48,Math.min(45,w-145),13,'#a5b6a6',4);
    const count=Math.max(2,Math.floor((h-70)/70));
    for(let n=0;n<count;n++){
      const x=w-78,y=25+n*63;plate(c,x,y,49,35,'#c8d1c3',6);
      const glass=c.createLinearGradient(x,y,x+40,y+30);glass.addColorStop(0,'#c8e4db');glass.addColorStop(.45,'#7caab4');glass.addColorStop(1,'#3e6573');c.fillStyle=glass;c.fillRect(x+4,y+4,41,27);
      c.fillStyle='#e0ecdc';c.fillRect(x+23,y+3,2,29);
    }
    if(w>300){
      if(seed%3===0){for(let row=0;row<2;row++)for(let n=0;n<3;n++){const x=26+n*43,y=110+row*37;plate(c,x,y,38,31,'#294e61',4);c.strokeStyle='#8cb5bf';c.lineWidth=1;for(let k=1;k<4;k++){c.beginPath();c.moveTo(x+k*9,y);c.lineTo(x+k*9,y+30);c.stroke();}c.strokeRect(x,y,38,31);}}
      else{plate(c,28,115,105,65,'#d6d3bd',10);for(let n=0;n<8;n++){c.fillStyle='#6e8078';c.fillRect(34+n*12,123,5,47);}}
    }
    if(w>480){plate(c,w/2-45,36,100,h-95,'#c9cbb5',4);c.fillStyle='#70915b';c.fillRect(w/2-39,42,88,h-107);for(let n=0;n<10;n++)circle(c,w/2-23+n%3*24,57+Math.floor(n/3)*32,11,'#4d764c');}
    plate(c,30,h-75,68,42,'#cac7ae',9);c.fillStyle='#5f7063';c.fillRect(38,h-66,50,25);
    const accent=bank?'#357d72':jewel?'#8e6d90':b.type==='bakery'?'#d5aa70':'#5e7679';
    plate(c,16,h-29,w-32,20,accent,3);
    if(b.type==='bakery')for(let x=20;x<w-20;x+=25){c.fillStyle='#f3dfae';c.fillRect(x,h-28,12,17);}
    c.fillStyle='#fff4ce';c.font=`bold ${bank||jewel?17:14}px Arial`;c.textAlign='center';c.fillText(bank?'BANK':jewel?'DIAMONDS':b.type==='bakery'?'BAKERY':b.name,w/2,h-13);
    if(bank||jewel){circle(c,w/2,h/2,24,'#eff3cf33');c.font='bold 27px Arial';c.fillStyle='#f1e7bb';c.fillText(bank?'$':'◆',w/2,h/2+9);}
  });
}
export function treeTexture(scene){
  return texture(scene,'city-tree-v2',150,160,c=>{
    c.save();c.shadowColor='#172a1c55';c.shadowBlur=9;c.shadowOffsetX=20;c.shadowOffsetY=27;circle(c,61,61,35,'#34592a');c.restore();
    for(let n=0;n<27;n++){
      const a=n*2.4,r=Math.sqrt(n/27)*27,x=61+Math.cos(a)*r,y=61+Math.sin(a)*r;
      const g=c.createRadialGradient(x-5,y-6,1,x,y,17);g.addColorStop(0,'#a2bd69');g.addColorStop(.45,'#6b964b');g.addColorStop(1,'#345d36');circle(c,x,y,14+n%5,g);
    }
    for(let n=0;n<50;n++)circle(c,35+(n*17.3%55),34+(n*31.7%55),1.4,'#d5dba84d');
  });
}
export function vehicleTexture(scene,key,w=84,h=120,color='#dce5d8',tank=false){
  return texture(scene,key,w,h,c=>{
    if(tank){
      plate(c,4,12,27,112,'#26352e',3);plate(c,79,12,27,112,'#26352e',3);
      for(let y=17;y<122;y+=9){c.fillStyle='#697258';c.fillRect(6,y,23,3);c.fillRect(81,y,23,3);}
      plate(c,25,9,60,113,'#8a9369',5);plate(c,33,33,44,60,'#a5ad7d',6);circle(c,55,69,14,'#5d704f');circle(c,52,65,10,'#aeb786');
      c.fillStyle='#d4cf9e';c.fillRect(34,102,42,5);c.strokeStyle='#485b40';c.strokeRect(34,19,41,9);
    }else{
      c.fillStyle='#182a2e';c.fillRect(4,23,w-8,14);c.fillRect(4,h-33,w-8,14);
      const g=c.createLinearGradient(12,0,w-12,h);g.addColorStop(0,'#f4f4de');g.addColorStop(.22,color);g.addColorStop(.85,color);g.addColorStop(1,'#536b68');
      c.fillStyle=g;c.beginPath();c.roundRect(12,4,w-24,h-8,12);c.fill();
      plate(c,18,28,w-36,27,'#315363',2);plate(c,18,h-40,w-36,19,'#315363',2);c.fillStyle='#8eafb4';c.fillRect(20,30,w-40,5);c.fillRect(20,h-38,w-40,3);
      plate(c,20,59,w-40,22,key==='patrol-car'?'#326695':color,2);
      c.fillStyle='#fff3bb';c.fillRect(16,8,12,6);c.fillRect(w-28,8,12,6);c.fillStyle='#bd5c4a';c.fillRect(16,h-12,12,4);c.fillRect(w-28,h-12,12,4);
      if(key==='patrol-car'){plate(c,20,57,w-40,8,'#182d37',1);c.fillStyle='#ef806e';c.fillRect(22,58,19,6);c.fillStyle='#8addff';c.fillRect(43,58,19,6);}
    }
  });
}
