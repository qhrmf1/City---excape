export const WORLD = { width: 4320, height: 3600 };
export const ROAD_X = [60,1080,1860,2740,3540,4160];
export const ROAD_Y = [80,640,1260,1830,2290,2860,3460];
export const ROAD_START = 60;
export const ROAD_END = WORLD.width - 10;
export const POLICE_STATION = {x:3780,y:3160,w:300,h:230,type:'station',name:'동남 경찰서',color:0x7596c2};
export const OFFICER_SPAWNS = Array.from({length:7},(_,i)=>({x:3804+i*42,y:3432}));
export const VEHICLE_SPAWNS = [{x:4060,y:3524},{x:3910,y:3524},{x:3760,y:3524}];
export const REFUGES = [
  {id:1,x:550,y:288,w:140,h:260},
  {id:2,x:1500,y:1485,w:80,h:270},
];
export function refugeAt(point){
  return REFUGES.find(r=>point.x>=r.x&&point.x<=r.x+r.w&&point.y>=r.y&&point.y<=r.y+r.h);
}
export function refugeEntrance(refuge,point){
  return {x:refuge.x+refuge.w/2,y:point.y<refuge.y+refuge.h/2?refuge.y-28:refuge.y+refuge.h+28};
}
export const SPAWN = { x: 470, y: 690 };
export const SPEED = { walk: 190, run: 300 };
// Building footprints are the single source for rendering, collision and map markers.
export const BUILDINGS = [
  {x:180,y:270,w:370,h:290,type:'bakery',name:'달빛 베이커리',color:0xc6845d},
  {x:690,y:220,w:330,h:340,type:'bank',name:'시티 은행',color:0x79aaa0},
  {x:1210,y:240,w:240,h:270,type:'jewel',name:'루미에르 보석상',color:0xb58aab},
  {x:1520,y:240,w:280,h:270,type:'house',name:'시티 아파트',color:0x8da9bd},
  {x:2990,y:240,w:250,h:300,type:'jewel',name:'오팔 스튜디오',color:0xc29b9f},
  {x:2370,y:240,w:300,h:300,type:'house',name:'선셋 호텔',color:0xb69e71},
  {x:180,y:850,w:310,h:340,type:'house',name:'블루버드 서점',color:0x8da6b4},
  {x:590,y:850,w:430,h:340,type:'jewel',name:'미드나잇 주얼리',color:0xb896aa},
  {x:3770,y:1480,w:280,h:340,type:'bank',name:'센트럴 은행',color:0x79aaa0},
  {x:2390,y:850,w:280,h:340,type:'house',name:'모퉁이 레코드',color:0xc58b6e},
  {x:180,y:1470,w:370,h:290,type:'jewel',name:'별빛 보석상',color:0xb896aa},
  {x:640,y:1470,w:380,h:290,type:'house',name:'시티 마켓',color:0xbdac76},
  {x:1230,y:1470,w:270,h:290,type:'bank',name:'리버 은행',color:0x79aaa0},
  {x:1580,y:1470,w:230,h:290,type:'jewel',name:'에메랄드 하우스',color:0xb896aa},
  {x:2040,y:1470,w:630,h:290,type:'house',name:'시립 미술관',color:0x8f9dad},
  {x:180,y:1990,w:370,h:240,type:'house',name:'올드타운 창고',color:0xb0957b},
  {x:640,y:3070,w:380,h:240,type:'jewel',name:'로즈 골드',color:0xb896aa},
  {x:1230,y:1990,w:580,h:240,type:'house',name:'도시 연구소',color:0x869aab},
  {x:2060,y:280,w:250,h:230,type:'house',name:'이스트포트 상가',color:0xb4ab91},
  {x:2040,y:850,w:280,h:270,type:'house',name:'도시 기록관',color:0x94a4a1},
  {x:660,y:1990,w:340,h:240,type:'house',name:'남부 우체국',color:0xb4a58a},
  {x:3260,y:255,w:230,h:260,type:'house',name:'동부 전망대',color:0x8da9bd},
  {x:3700,y:240,w:360,h:280,type:'house',name:'시외 터미널',color:0x9ba8b1},
  {x:3000,y:860,w:440,h:290,type:'house',name:'이스트포트 물류센터',color:0x8fa6a0},
  {x:3740,y:870,w:360,h:280,type:'house',name:'동부 문화회관',color:0xb0a39f},
  {x:3000,y:1480,w:430,h:270,type:'house',name:'산업 기술관',color:0x9faab0},
  {x:2980,y:1995,w:470,h:225,type:'house',name:'동부 소방서',color:0xbc977e},
  {x:3730,y:1980,w:360,h:240,type:'house',name:'동부 도서관',color:0x97a49b},
  {x:250,y:2500,w:440,h:240,type:'house',name:'웨스트포트 정비소',color:0x9ca599},
  {x:1240,y:2520,w:500,h:260,type:'house',name:'남부 시장',color:0xb6a887},
  {x:2050,y:2490,w:550,h:260,type:'house',name:'시민 체육관',color:0x9bafb3},
  {x:2990,y:2490,w:440,h:250,type:'house',name:'동부 격납고',color:0xa6a9b3},
  {x:3740,y:2510,w:340,h:235,type:'house',name:'차량 정비 센터',color:0xa1a99b},
  {x:220,y:3070,w:320,h:245,type:'house',name:'남부 배급소',color:0xb8a18a},
  {x:1270,y:3070,w:470,h:250,type:'house',name:'남부 창고',color:0x8e9c9c},
  {x:2070,y:3090,w:540,h:230,type:'house',name:'사우스포트 터미널',color:0x9ca9ba},
  POLICE_STATION
];
export const HELIPAD = { x: 3270, y: 3250 };
// Known intersections and alley entrances used as tactical posts. Navigation
// validates these positions; they carry no information about the hidden player.
export const TACTICAL_GATES = [
  ...ROAD_X.flatMap(x=>ROAD_Y.map(y=>({x:x+65,y:y+64}))),
  {x:620,y:430},{x:1485,y:400},{x:2330,y:420},
  {x:540,y:1030},{x:2355,y:1030},{x:595,y:1600},
  {x:1540,y:1600},{x:595,y:2140},{x:1145,y:2140}
];
export function direction(x, y, speed) {
  const length = Math.hypot(x, y);
  return length ? { x:x/length*speed, y:y/length*speed } : {x:0,y:0};
}
