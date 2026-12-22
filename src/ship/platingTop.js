import {PROFILE,deckZ,hullTop,lerp} from './hull.js';

// Keep the approved longitudinal deck datums. Plate III shows four
// curved returns in the plating. The other profile corroborates both
// forward returns and the one at the poop. The run is estimated from
// the proportion of each return to the B/C deck spacing.
export const wellReturn=1.32;
export function platingTop(x){
  const {poopEnd,bridgeStart,bridgeEnd,fcStart}=PROFILE;
  const edge=hullTop(x);
  const distance=x>=poopEnd&&x<bridgeStart?Math.min(x-poopEnd,bridgeStart-x):
    x>bridgeEnd&&x<fcStart?Math.min(x-bridgeEnd,fcStart-x):Infinity;
  if(distance>=wellReturn)return edge;
  const u=distance/wellReturn;
  return lerp(deckZ('B',x),edge,Math.sqrt(u*(2-u)));
}
