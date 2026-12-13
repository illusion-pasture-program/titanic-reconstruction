import {fullAlignment as registered} from './structure-master.mjs';
import decision from '../data/accepted/structure-run.json' with {type:'json'};
import notes from '../data/accepted/structure-run-notes.json' with {type:'json'};
import survey from '../data/evidence/structure-run.json' with {type:'json'};
import {runChecks} from '../src/review/structureRun.js';

if(decision.status!=='approved'||decision.approval?.unit!=='structure-run'||
  decision.approval.scope!==decision.scope||decision.approval.draftVersion+1!==decision.version||
  decision.revision!==survey.revision||decision.confirmed.length!==12||
  !runChecks.every(q=>decision.confirmed.includes(q.id))||
  !['down','stair','up'].every(k=>notes.some(n=>n.text.startsWith('['+k+']'))))
  throw Error('Check the accepted structural readings and qualifications');

// Preserve the local difference from F, so a new parent deck carries the
// floor with it. The second view is the same scan, not another vote.
const foot=survey.data.stair[0].points[1];
export const floorDrop=foot.nominal-foot.xyz[2];
export const structuralReadings={
  scope:decision.scope,floorDrop,limits:{down:'height',stair:'floor contact',up:'height'},
  traces:runChecks.flatMap(q=>q.panels.map(([key,,,,,{trace}],i)=>({
    id:q.id,sheet:key==='g'?'G':key==='o'?'orlop':key.endsWith('III')?'profileIII':'profile',
    raw:trace,role:['down','stair','up'].includes(q.id)?'height only':'edge comparison',
    xyz:survey.data[q.id][i].points.map(p=>p.xyz)
  })))
};

// Keep the accepted tread count, direction, plan footprint and landing
// fraction. Recompute the entire rise, including risers and rail supports.
export function localRise(row,drop=floorDrop){
  if(row.id!=='grand.F')return row;
  const nominal=row.generalF??row.bottom;
  const bottom=nominal-drop,z=bottom+(row.topZ-bottom)*row.v.split/100;
  if(!(Number.isFinite(bottom)&&bottom>0&&row.topZ>z&&z>bottom))
    throw Error('Grand / F to E / landing / Z outside rise');
  const flights=row.flights.map(f=>{
    if(f.treads.length!==f.count||f.count<1)throw Error('Grand / F to E / '+f.name+' / Z missing steps');
    const lo=f.first?bottom:z,hi=f.first?z:row.topZ;
    const at=i=>lo+(hi-lo)*i/f.count;
    return {...f,lo,hi,treads:f.treads.map((t,i)=>({...t,base:at(i),z:at(i+1)}))};
  });
  return {...row,bottom,z,flights,generalF:nominal};
}

// Registration and its historical residuals stay immutable. Only the
// published assembly gets the local surface, after the sheet solve.
export function fullAlignment(...args){
  const result=registered(...args);
  if(!result.units)return result;
  const units=result.units.map(u=>u.core==='grand'?{...u,rises:u.rises.map(r=>localRise(r))}:u);
  return {...result,units,structuralReadings};
}