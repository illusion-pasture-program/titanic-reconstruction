import {accommodation} from './accommodation.js';
import {upperCabins} from './upperCabins.js';
import {upperInner} from './upperInner.js';
import {upperFurniture} from './upperFurniture.js';
import {upperEnds} from './upperEnds.js';
import {endLights} from './endLights.js';
import {endFurniture} from './endFurniture.js';
import {assignLights} from './shellRooms.js';
import {currentFrame} from '../../alignment/published-electric.mjs';
import sheet from '../../data/evidence/upper-ends.json' with {type:'json'};
import {upperLights} from './upperLights.js';

export function upperPlan(m,ports,frame=currentFrame){
  const p=accommodation(m,'C',frame,sheet.marks.map(t=>({...t,source:sheet.source})));
  const first=upperCabins(p);
  upperInner(p,first);
  upperFurniture(p);
  upperEnds(p,first);
  endFurniture(p);
  const plan=p.finish();
  plan.first=first;
  plan.lights=upperLights(plan,ports,frame);
  const ends=endLights(plan.lights.all,frame,m.houses.B.photo);
  plan.ends={retired:ends.retired,fitted:ends.fitted};
  plan.lights.all=ends.keep.concat(ends.fitted).sort((a,b)=>a.d.localeCompare(b.d)||a.x-b.x||a.side-b.side);
  plan.lights.cut=assignLights(plan,plan.lights.all);
  return plan;
}
