import { WORLD } from './worldData.js';
export function cityView(width,height){
  const sidebar=width<=900?162:230;
  const available=Math.max(1,width-sidebar);
  const zoom=Math.min(Math.max(1,available-24)/WORLD.width,Math.max(1,height-24)/WORLD.height);
  return {width:available,height,zoom,sidebar};
}
