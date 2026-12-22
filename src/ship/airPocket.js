import {clearFraction} from './floodDoors.js';

// An isothermal pocket would have roughly ten metres of pressure head
// at half its trapped volume. The old 1.2 m effective modulus corresponds
// to a leaky compartment. Interpolate from its effective crown openings.
// This is a sub-grid compliance, not a second stored volume of water.
export const residual=.025, vented=1.2, atmospheric=10.08;
export function crownModulus(c,time){
  if(!c.enclosed)return vented;
  const crown=c.top-residual*c.cap/c.area;
  let area=0;
  for(const e of c.edges){
    if(e.lid||e.burst||!e.h||e.vertical&&e.sill<crown-.12)continue;
    const clear=e.gate?clearFraction(e.gate,time):1;
    const gap=e.vertical?.25:Math.max(0,e.sill+e.h-crown);
    area+=e.width*gap*clear;
  }
  // A small unknown leakage path at deckheads and around penetrations.
  const tight=1/(1+area/Math.max(.001,c.area*.00024));
  return vented+(atmospheric-vented)*tight;
}
export function pocketHead(c,v,time){
  const ratio=residual*c.cap/Math.max(1e-12,c.cap-v);
  return Math.max(0,ratio-1)*crownModulus(c,time);
}
