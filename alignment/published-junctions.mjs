import {fullAlignment as prior} from './published-edges.mjs';
import {buildStairs as buildAft} from '../src/ship/aftStairs.js';
import {junctionChecks} from '../src/review/stairJunctions.js';
import receipt from '../data/accepted/stair-junctions.json' with {type:'json'};
import survey from '../data/evidence/stair-junctions.json' with {type:'json'};

if(receipt.status!=='approved'||receipt.approval?.unit!=='stair-junctions'||
  receipt.approval.scope!==receipt.scope||receipt.approval.draftVersion+1!==receipt.version||
  receipt.revision!==survey.revision||!junctionChecks.every(q=>receipt.confirmed.includes(q.id)))
  throw Error('Check stair junction approval');

const avg=([a,b])=>(a+b)/2;
const X=(key,i)=>survey.data[key][i].points[1].xyz[0];
// The two profile runs set one length from the existing foot. Reserve
// the plan posts for validation. No second copy of a plan enters the mean.
export const fanRun=avg([0,1].map(i=>X('turn',i)-X('foot',i)));
// Deck heights at the lift in the accepted review frame. Preserve the
// ratio if the deck definitions change later, not the absolute heights.
const heights={C:19.78899944,D:16.58859944,E:13.84539944};
export const landingFraction=avg(survey.data.landing.map(({level,points})=>{
  const {top}=survey.stairs.second.rises.find(r=>r.d===level);
  return (points[1].xyz[2]-heights[level])/(heights[top]-heights[level]);
}));

export function fitLanding(r,fraction=landingFraction){
  if(!['second.D','second.E'].includes(r.id))return r;
  const z=r.bottom+(r.topZ-r.bottom)*fraction;
  if(!(z>r.bottom&&z<r.topZ))throw Error(r.id+' / landing / Z outside rise');
  const flights=r.flights.map(f=>{
    if(!f.count||f.count!==f.treads.length)throw Error(r.id+' / flight / Z missing treads');
    const lo=f.first?r.bottom:z,hi=f.first?z:r.topZ;
    const at=i=>lo+(hi-lo)*i/f.count;
    return {...f,lo,hi,treads:f.treads.map((t,i)=>({...t,base:at(i),z:at(i+1)}))};
  });
  return {...r,v:{...r.v,split:fraction*100},z,flights};
}

export function fitAft(units,run=fanRun){
  const grand=units.find(u=>u.core==='aftGrand'),second=units.find(u=>u.core==='aftSecond');
  const {foot,end,edge}=grand,depth=end-foot-run;
  if(!(Number.isFinite(depth)&&run>0&&depth>0))throw Error('aftGrand / landing / X outside opening');
  // Reuse the complete fan generator, including curved nosings, mirrored
  // returns, reverse travel, the shared edge and the original deck heights.
  const defaults={aftGrand:{...grand.base,turn:depth},aftSecond:second.base};
  for(const u of [grand,second])for(const row of u.rises)defaults[row.id]=row.v;
  return buildAft({defaults,wall:second.wall,grand:{x:[foot,end],halfBreadth:edge},
    fit:{consensus:{'No. 5 hatch':{halfBreadth:second.hatchHalfWidth}}}})[0];
}

export function fullAlignment(...args){
  const result=prior(...args);
  if(!result.units?.some(u=>u.core==='aftGrand'))return result;
  const aft=fitAft(result.units);
  const units=result.units.map(u=>u.core==='aftGrand'?aft:
    u.core==='second'?{...u,rises:u.rises.map(r=>fitLanding(r))}:u);
  const traces=junctionChecks.flatMap(q=>q.panels.map((p,i)=>{
    const {d,points}=survey.data[q.id][i];
    return {sheet:d,id:q.id,role:'junction comparison',raw:p[5].trace,xyz:points.map(pt=>pt.xyz)};
  }));
  const stairControls=result.stairControls.map(c=>{
    if(!/^aftGrand (?:[BC] )?turn$/.test(c.feature))return c;
    return {...c,comparison:true,hold:true,registrationTarget:c.anchor.value,anchor:{...c.anchor,value:aft.turn}};
  });
  const previous=result.structuralReadings;
  return {...result,units,stairControls,structuralReadings:{...previous,traces:[...previous.traces,...traces],
    junctionScope:receipt.scope,fanRun,landingFraction}};
}