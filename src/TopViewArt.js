// Orthographic art: geometry never extends a facade toward the camera.
// The sun is fixed in world space, from the north-west, for every object.
export const SUN = { x: 22, y: 28 };
export const isPilotBuilding = b => b.x < 1080 && b.y < 640;

function box(c,x,y,w,h,color,lift=5){
  c.fillStyle='rgba(15,27,25,.26)';c.fillRect(x+lift,y+lift*1.25,w,h);
  c.fillStyle=color;c.fillRect(x,y,w,h);
  c.fillStyle='rgba(255,255,235,.5)';c.fillRect(x,y,w,2);c.fillRect(x,y,2,h);
  c.fillStyle='rgba(20,35,35,.4)';c.fillRect(x+w-2,y,2,h);c.fillRect(x,y+h-2,w,2);
}
export function roofTexture(scene,b){
  const key=`roof-pilot-${b.type}-${b.w}-${b.h}`;
  if(scene.textures.exists(key))return key;
  const t=scene.textures.createCanvas(key,b.w,b.h+15),c=t.context,w=b.w,h=b.h+15;
  c.fillStyle='#c9c9b7';c.fillRect(0,0,w,h);
  const grad=c.createLinearGradient(0,0,w,h);grad.addColorStop(0,b.type==='bank'?'#7f8f87':'#ae8062');grad.addColorStop(1,b.type==='bank'?'#505e59':'#785a46');
  c.fillStyle=grad;c.fillRect(10,10,w-20,h-20);
  // Deterministic gravel, membrane seams, parapet highlights and inner occlusion.
  for(let i=0;i<2300;i++){const x=13+(i*73.13%(w-26)),y=13+(i*41.71%(h-26));c.fillStyle=i%2?'#ffffff09':'#101b1b12';c.fillRect(x,y,1.5,1.5);}
  c.strokeStyle='#24363130';c.lineWidth=1;for(let y=35;y<h-15;y+=42){c.beginPath();c.moveTo(12,y);c.lineTo(w-12,y);c.stroke();}
  c.fillStyle='#1b292c44';c.fillRect(10,10,w-20,6);c.fillRect(10,10,6,h-20);
  c.fillStyle='#f3f0d5';c.fillRect(0,0,w,4);c.fillRect(0,0,4,h);
  c.fillStyle='#5b655b';c.fillRect(w-5,0,5,h);c.fillRect(0,h-5,w,5);
  // Raised utility housing, paired fan units and ducting.
  box(c,28,28,100,65,'#aeb7a6',12);
  for(const x of [48,91]){box(c,x-14,40,30,32,'#d0d5c4',3);c.fillStyle='#435251';c.beginPath();c.arc(x+1,56,11,0,Math.PI*2);c.fill();c.strokeStyle='#9ba9a1';c.lineWidth=2;for(let n=0;n<6;n++){const a=n*Math.PI/3;c.beginPath();c.moveTo(x+1,56);c.lineTo(x+1+Math.cos(a)*9,56+Math.sin(a)*9);c.stroke();}}
  box(c,126,51,51,13,'#a5b5ad',4);box(c,164,51,13,64,'#a5b5ad',4);
  // Blue glass skylights with thin metal mullions.
  for(let i=0;i<3;i++){const x=w-85,y=30+i*53;box(c,x,y,51,36,'#c1c9bb',7);const glass=c.createLinearGradient(x,y,x+40,y+30);glass.addColorStop(0,'#b6ded8');glass.addColorStop(.45,'#6f9fa9');glass.addColorStop(1,'#365b67');c.fillStyle=glass;c.fillRect(x+4,y+4,43,28);c.strokeStyle='#dce7d4';c.lineWidth=2;c.strokeRect(x+4,y+4,43,28);c.beginPath();c.moveTo(x+25,y+4);c.lineTo(x+25,y+32);c.stroke();}
  box(c,31,h-112,70,56,'#dbdac6',9);c.fillStyle='#485c58';c.fillRect(39,h-101,54,36);
  for(let x=43;x<90;x+=7){c.fillStyle='#a8b7a7';c.fillRect(x,h-98,2,30);}
  // Roof access and safety path, all contained in the original solid footprint.
  box(c,w/2-24,h-80,48,42,'#c2bfac',9);c.fillStyle='#59635c';c.fillRect(w/2-15,h-70,30,24);
  c.setLineDash([5,6]);c.strokeStyle='#d6cfa781';c.strokeRect(23,22,w-46,h-44);c.setLineDash([]);
  const awning=b.type==='bank'?'#276b64':'#e5c395';box(c,17,h-30,w-34,23,awning,3);
  if(b.type==='bakery'){c.fillStyle='#9d4d36';for(let x=19;x<w-20;x+=26)c.fillRect(x,h-28,12,19);}
  t.refresh();return key;
}

export function makeActorTexture(scene,key,police=false){
  if(scene.textures.exists(key))return;
  const t=scene.textures.createCanvas(key,64,64),c=t.context;
  const ellipse=(x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
  // Looking down: boots, shoulders, hands, crown and cap brim. No frontal face.
  ellipse(24,44,7,11,'#19272c');ellipse(40,44,7,11,'#19272c');
  ellipse(17,33,7,12,police?'#255f8a':'#c5c5b2');ellipse(47,33,7,12,police?'#255f8a':'#c5c5b2');
  ellipse(17,23,5,5,'#d5ad83');ellipse(47,23,5,5,'#d5ad83');
  const g=c.createLinearGradient(19,21,45,45);g.addColorStop(0,police?'#418bb2':'#ece4c9');g.addColorStop(1,police?'#173e61':'#929789');
  ellipse(32,33,16,15,g);
  if(!police){c.fillStyle='#3e4b4b';c.fillRect(20,33,24,4);c.fillRect(23,42,18,3);ellipse(42,43,9,10,'#b99459');c.strokeStyle='#e0c28b';c.lineWidth=2;c.strokeRect(38,38,7,8);}
  else{box(c,22,31,20,12,'#224968',1);c.fillStyle='#ebcc6b';c.fillRect(23,29,4,5);c.fillStyle='#182e38';c.fillRect(43,33,4,10);}
  ellipse(33,25,12,12,'#172c3260');ellipse(32,21,11,12,police?'#29618a':'#27353b');
  ellipse(29,18,7,8,police?'#397da3':'#3d4b4d');
  ellipse(32,11,10,4,police?'#17374f':'#1c2a2f');
  if(police){c.fillStyle='#ebd485';c.fillRect(30,13,4,4);}
  t.refresh();
}

export function faceTravel(sprite,x,y){
  if(Math.hypot(x,y)>.01)sprite.setRotation(Math.atan2(y,x)+Math.PI/2);
}
