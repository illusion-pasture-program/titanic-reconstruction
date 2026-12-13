import {currentFrame} from '../../alignment/published-electric.mjs';
import {accommodation} from './accommodation.js';
import sheet from '../../data/evidence/saloon.json' with {type:'json'};
import culinarySheet from '../../data/evidence/culinary.json' with {type:'json'};
import secondSheet from '../../data/evidence/second-saloon.json' with {type:'json'};
import {culinary} from './culinary.js';
import {secondSaloon} from './secondSaloon.js';
import secondCabins from '../../data/evidence/second-cabins.json' with {type:'json'};
import thirdSheet from '../../data/evidence/third-aft.json' with {type:'json'};
import {thirdAft} from './thirdAft.js';
import foreSheet from '../../data/evidence/saloon-fore.json' with {type:'json'};
import {saloonFore} from './saloonFore.js';
import {saloonAft} from './saloonAft.js';
import {saloonCabins} from './saloonCabins.js';
import {saloonHalls} from './saloonHalls.js';
import {firstTables,firstReception} from './saloonFurniture.js';
import {saloonLights} from './saloonLights.js';

export function saloonPlan(m,ports,frame=currentFrame){
  const p=accommodation(m,'D',frame,sheet.marks.concat(culinarySheet.marks,secondSheet.marks,secondCabins.marks,thirdSheet.marks,foreSheet.marks).map(t=>({...t,source:sheet.source})));
  const first=saloonCabins(p);
  const halls=saloonHalls(p,first);
  firstTables(halls.dining);
  firstReception(p,halls);
  const kitchen=culinary(p,halls);
  const second=secondSaloon(p,kitchen);
  const aft=saloonAft(p,second);
  const third=thirdAft(p,aft);
  const fore=saloonFore(p,first);
  const plan={...p.finish(),first,halls,kitchen,second,aft,third,fore};
  plan.lights=saloonLights(plan,ports,frame);
  return plan;
}
