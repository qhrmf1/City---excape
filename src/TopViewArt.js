// Orthographic art: geometry never extends a facade toward the camera.
// The sun is fixed in world space, from the north-west, for every object.
function box(c,x,y,w,h,color,lift=5){
  c.fillStyle='rgba(15,27,25,.26)';c.fillRect(x+lift,y+lift*1.25,w,h);
  c.fillStyle=color;c.fillRect(x,y,w,h);
  c.fillStyle='rgba(255,255,235,.5)';c.fillRect(x,y,w,2);c.fillRect(x,y,2,h);
  c.fillStyle='rgba(20,35,35,.4)';c.fillRect(x+w-2,y,2,h);c.fillRect(x,y+h-2,w,2);
}
export function makeActorTexture(scene,key,police=false,pose=0){
  if(scene.textures.exists(key))return;
  const t=scene.textures.createCanvas(key,64,64),c=t.context;
  const ellipse=(x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
  // Looking down: boots, shoulders, hands, crown and cap brim. No frontal face.
  const step=pose===1?3:pose===2?-3:0;
  ellipse(24,44+step,7,9,'#19272c');ellipse(40,44-step,7,9,'#19272c');
  ellipse(17,33-step,7,12,police?'#255f8a':'#c5c5b2');ellipse(47,33+step,7,12,police?'#255f8a':'#c5c5b2');
  ellipse(17,23-step,5,5,'#d5ad83');ellipse(47,23+step,5,5,'#d5ad83');
  const g=c.createLinearGradient(19,21,45,45);g.addColorStop(0,police?'#418bb2':'#ece4c9');g.addColorStop(1,police?'#173e61':'#929789');
  ellipse(32,33,16,15,g);
  if(!police){c.fillStyle='#3e4b4b';c.fillRect(20,33,24,4);c.fillRect(23,42,18,3);ellipse(42,43,9,10,'#b99459');c.strokeStyle='#e0c28b';c.lineWidth=2;c.strokeRect(38,38,7,8);}
  else{box(c,22,31,20,12,'#224968',1);c.fillStyle='#ebcc6b';c.fillRect(23,29,4,5);c.fillStyle='#182e38';c.fillRect(43,33,4,10);}
  ellipse(33,25,12,12,'#172c3260');ellipse(32,21,11,12,police?'#29618a':'#27353b');
  ellipse(29,18,7,8,police?'#397da3':'#3d4b4d');
  ellipse(32,11,10,4,police?'#17374f':'#1c2a2f');
  if(police){c.fillStyle='#ebd485';c.fillRect(30,13,4,4);}
  t.refresh();
  if(!pose){makeActorTexture(scene,key+'-step-0',police,1);makeActorTexture(scene,key+'-step-1',police,2);}
}

export function faceTravel(sprite,x,y){
  if(Math.hypot(x,y)>.01)sprite.setRotation(Math.atan2(y,x)+Math.PI/2);
}
