import { WORLD } from './worldData.js';
export function cityView(width,height){
  const sidebar=width<=640?155:width<=900?205:300;
  const left=width<=640?52:76;
  const available=Math.max(1,width-sidebar-left);
  const zoom=Math.min(Math.max(1,available-24)/WORLD.width,Math.max(1,height-24)/WORLD.height);
  return {width:available,height,zoom,sidebar,left};
}
