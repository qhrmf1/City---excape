export const FOOT_SPEED=155;
export const CAR_SPEED=FOOT_SPEED*4;
export const TANK_SPEED=FOOT_SPEED;
export const BOARD_SECONDS=2;
export const ALIGHT_SECONDS=2;
export const TANK_AIM_SECONDS=.9;
export const TANK_RELOAD_SECONDS=3;
export const SHELL_SPEED=720;

export const REINFORCEMENTS=[
  {gems:0,officers:1,cars:0,tanks:0},
  {gems:5,officers:2,cars:0,tanks:0},
  {gems:10,officers:0,cars:1,tanks:0},
  {gems:15,officers:2,cars:0,tanks:0},
  {gems:20,officers:0,cars:0,tanks:1},
  {gems:25,officers:2,cars:0,tanks:0},
  {gems:30,officers:0,cars:0,tanks:1}
];
export function reinforcement(gems){
  const totals={count:0,cars:0,tanks:0,speed:FOOT_SPEED};
  for(const wave of REINFORCEMENTS)if(gems>=wave.gems){totals.count+=wave.officers;totals.cars+=wave.cars;totals.tanks+=wave.tanks;}
  return totals;
}
