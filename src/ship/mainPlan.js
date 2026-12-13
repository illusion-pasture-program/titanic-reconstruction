import {currentFrame} from '../../alignment/published-electric.mjs';
import {accommodation} from './accommodation.js';
import {passages} from './crossings.js';
import {standardFrames} from './standardFrames.js';
import staff from '../../data/evidence/main-staff.json' with {type:'json'};
import {mainStewards} from './mainStewards.js';
import aftSheet from '../../data/evidence/main-aft.json' with {type:'json'};
import {mainSecond} from './mainSecond.js';
import {mainAft} from './mainAft.js';
import {mainService} from './mainService.js';
import {mainFore} from './mainFore.js';
import {mainStaff} from './mainStaff.js';
import {mainCabins} from './mainCabins.js';
import {mainLights} from './mainLights.js';

export function mainPlan(m,ports,frame=currentFrame){
  const p=accommodation(m,'E',frame,staff.marks.concat(aftSheet.marks.map(q=>({...q,source:aftSheet.source}))));
  const x=standardFrames(p),first=mainCabins(p,x);
  const {through,list:passagesE}=passages(p);
  const engine=p.enclosure('engine casing');
  // Port working passage and the passenger route on the opposite side.
  for(const id of ['L','K']){
    through(id,(engine.hi+9.19)/2,1.094);
    through(id,(engine.lo-first.aisle(-74))/2,.914);
  }
  through('M',4.19,1.04);
  through('M',-7.62,.915);
  const service=mainStaff(p,x);
  const road=mainStewards(p,service,first);
  const fore=mainFore(p,service);
  const aft=mainAft(p,service,through);
  const second=mainSecond(p,service,aft);
  const services=mainService(p,service,x);
  const plan={...p.finish(),first,road,fore,second,services,passages:passagesE};
  plan.lights=mainLights(plan,ports,frame,x);
  return plan;
}
