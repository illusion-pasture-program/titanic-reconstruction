import {fullAlignment as prior} from './published-bank.mjs';
import {accessPreview} from '../src/ship/hatchAccess.js';
import {hatchChecks} from '../src/review/hatchLimits.js';
import receipt from '../data/accepted/hatch-limits.json' with {type:'json'};
import survey from '../data/evidence/hatch-limits.json' with {type:'json'};

if(receipt.status!=='approved'||receipt.approval?.unit!=='hatch-limits'||
   receipt.approval.scope!==receipt.scope||receipt.approval.draftVersion+1!==receipt.version||
   receipt.revision!==survey.revision||receipt.approval.revision!==receipt.revision||
   !hatchChecks.every(q=>receipt.confirmed.includes(q.id)))throw Error('Check hatch approval');

export const accessName='No. 5 cargo access';
const hatch='No. 5 hatch';
const formerTie='["orlop","No. 5 hatch",218]';
export function enclosureMark(o){
  return o.id===formerTie&&o.deck==='orlop'&&o.feature===hatch;
}
export function fullAlignment(state,...args){
  // The original box describes the inside walls, not a sixth deck cut.
  // Release it before both solves, leaving the historical workspace intact.
  const observations=state.observations.map(o=>enclosureMark(o)?
    {...o,feature:accessName,tie:false,hold:true}:o);
  const result=prior({...state,observations},...args);
  const previous=result.structuralReadings;
  if(!previous)return result;
  const traces=hatchChecks.flatMap(q=>q.panels.map((p,i)=>{
    const {d,points}=survey.data[q.id][i];
    return {sheet:d,id:'hatch-limits.'+q.id,role:'hatch and access comparison',raw:p[5].trace,xyz:points.map(pt=>pt.xyz)};
  }));
  return {...result,structuralReadings:{...previous,traces:[...previous.traces,...traces],
    hatchScope:receipt.scope,access:accessPreview(survey)}};
}

export function accessLines(room,deck){
  if(!room)return [];
  const {a,b,lo,hi,z,top,gauge,walls,doors}=room;
  const box=(x,u,y,v)=>[[x,y],[u,y],[u,v],[x,v],[x,y]];
  if(['profile','profileIII'].includes(deck))return [{points:box(a-gauge,b+gauge,z,top)}];
  if(deck!=='orlop')return [];
  return [...walls.filter(w=>w[4]===z).map(w=>({points:box(...w)})),
    ...doors.flatMap(d=>[{points:[d.pivot,d.endPoint],door:true},{points:d.arc,arc:true}])];
}

export function hatchOpenings(rows,deck,solved){
  const c=solved.consensus[hatch];
  if(!solved.structuralReadings?.access||!c?.x||!c?.y)return rows;
  const rest=rows.filter(r=>r.id!=='No. 5');
  if(c.footprintDecks.includes(deck)){
    const [x0,x1]=c.x,[y0,y1]=c.y;
    rest.push({id:'No. 5',kind:'hatch',x0,x1,y0,y1});
  }
  return rest;
}
