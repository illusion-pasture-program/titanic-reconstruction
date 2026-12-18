import bow from '../../data/evidence/middle-bow.json' with {type:'json'};
import {thirdSaloon} from './thirdSaloon.js';
import {bathPlan,bathStations} from './baths.js';
import {middleBow} from './middleBow.js';
import sheet from '../../data/evidence/middle.json' with {type:'json'};
import {currentFrame} from '../../alignment/published-electric.mjs';
import {accommodation} from './accommodation.js';
import {passages} from './crossings.js';
import {assignLights} from './shellRooms.js';
import {berthRows} from './berthRows.js';
import {middleService} from './middleService.js';
import {middleEngineers} from './middleEngineers.js';
import {middleForward} from './middleForward.js';
import {middleAft} from './middleAft.js';

export function middlePlan(m,frame=currentFrame){
  const p=accommodation(m,'F',frame,sheet.marks.concat(bow.marks.map(q=>({...q,source:bow.source}))));
  const {through,list}=passages(p);
  const cross=(ref,y,width)=>through(ref,y,width,2.012,'Shipbuilder 1911 · Plate V');
  const w=berthRows(p,sheet,n=>'f-aft-room-'+String(n).padStart(3,'0'),n=>'aft row '+n);
  const aft=middleAft(p,w,cross);
  middleService(p,w,aft);
  const engineers=middleEngineers(p,w);
  const fore=middleForward(p,sheet,cross);
  const peak=middleBow(p,fore,cross);
  const mess=thirdSaloon(p,w,cross,fore);
  cross('F',-2.176,.933);
  cross('F',5.929,.857);
  const baths=bathPlan(p,w,fore);
  const plan={...p.finish(),passages:list,aft,engineers,fore,peak,mess,baths,thresholds:w.compare.concat(fore.thresholds,fore.no2.compare)};
  const near=assignLights(plan,m.ports);
  baths.bathing.frames=bathStations(p,baths.bathing);
  plan.lights={near,cut:near.filter(t=>t.clearance<.042)};
  return plan;
}
