import {deckZ} from '../src/ship/hull.js';
import {meshMap} from './registration.mjs';

// NARA side elevation, center of the galley floor stroke in profile.jpg.
// Stop at the slope aft and the casing forward. No datum through the void.
const floors=[{deck:'D',id:'profile:galley-floor',
  trace:[[2859,1655],[2970,1655],[3030,1654.5],[3050,1654],[3135,1653.5],[3207,1654]]}];

export function floorPins(plan,base){
  if(plan.file!=='profile.jpg'||plan.x0!==-12||plan.yTop!==72||plan.pxPerM!==30)return [];
  const result=[];
  for(const {deck,id,trace} of floors){
    trace.forEach(([u,v],i)=>{
      const [a,b]=trace[i-1]??[u,v];
      const count=Math.max(1,Math.ceil((u-a)/20));
      for(let k=1;k<=count;k++){
        const point=[plan.x0+(a+(u-a)*k/count)/plan.pxPerM,plan.yTop-(b+(v-b)*k/count)/plan.pxPerM];
        const [x]=meshMap(base,...point);
        result.push({id,axis:1,point,target:deckZ(deck,x),weight:1});
      }
    });
  }
  return result;
}
