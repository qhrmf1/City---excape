export const WORLD = { width: 2880, height: 2400 };
export const SPAWN = { x: 470, y: 690 };
export const SPEED = { walk: 190, run: 300 };
// Building footprints are the single source for rendering, collision and map markers.
export const BUILDINGS = [
  {x:180,y:270,w:370,h:290,type:'bakery',name:'달빛 베이커리',color:0xc6845d},
  {x:690,y:220,w:330,h:340,type:'bank',name:'시티 은행',color:0x79aaa0},
  {x:1210,y:240,w:240,h:270,type:'jewel',name:'루미에르 보석상',color:0xb58aab},
  {x:1520,y:240,w:280,h:270,type:'house',name:'시티 아파트',color:0x8da9bd},
  {x:2040,y:240,w:250,h:300,type:'jewel',name:'오팔 스튜디오',color:0xc29b9f},
  {x:2370,y:240,w:300,h:300,type:'house',name:'선셋 호텔',color:0xb69e71},
  {x:180,y:850,w:310,h:340,type:'house',name:'블루버드 서점',color:0x8da6b4},
  {x:590,y:850,w:430,h:340,type:'jewel',name:'미드나잇 주얼리',color:0xb896aa},
  {x:2040,y:850,w:280,h:340,type:'bank',name:'센트럴 은행',color:0x79aaa0},
  {x:2390,y:850,w:280,h:340,type:'house',name:'모퉁이 레코드',color:0xc58b6e},
  {x:180,y:1470,w:370,h:290,type:'jewel',name:'별빛 보석상',color:0xb896aa},
  {x:640,y:1470,w:380,h:290,type:'house',name:'시티 마켓',color:0xbdac76},
  {x:1230,y:1470,w:270,h:290,type:'bank',name:'리버 은행',color:0x79aaa0},
  {x:1580,y:1470,w:230,h:290,type:'jewel',name:'에메랄드 하우스',color:0xb896aa},
  {x:2040,y:1470,w:630,h:290,type:'house',name:'시립 미술관',color:0x8f9dad},
  {x:180,y:1990,w:370,h:240,type:'house',name:'올드타운 창고',color:0xb0957b},
  {x:640,y:1990,w:380,h:240,type:'jewel',name:'로즈 골드',color:0xb896aa},
  {x:1230,y:1990,w:580,h:240,type:'house',name:'도시 연구소',color:0x869aab},
];
export const HELIPAD = { x: 2360, y: 2110 };
// Known intersections and alley entrances used as tactical posts. Navigation
// validates these positions; they carry no information about the hidden player.
export const TACTICAL_GATES = [
  ...[125,1145,1925,2805].flatMap(x=>[144,704,1324,1894,2354].map(y=>({x,y}))),
  {x:620,y:430},{x:1485,y:400},{x:2330,y:420},
  {x:540,y:1030},{x:2355,y:1030},{x:595,y:1600},
  {x:1540,y:1600},{x:595,y:2140},{x:1145,y:2140}
];
export function direction(x, y, speed) {
  const length = Math.hypot(x, y);
  return length ? { x:x/length*speed, y:y/length*speed } : {x:0,y:0};
}
