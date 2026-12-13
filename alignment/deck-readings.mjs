import decision from '../data/accepted/deck-fit.json' with {type:'json'};
import {correctWall} from './deck-fit.mjs';

const {approval,confirmed,readings}=decision;
if(decision.status!=='approved'||approval?.unit!=='deck-fit'||approval.scope!==decision.scope||
    approval.revision!==decision.revision||approval.draftVersion+1!==decision.version||
    !['casing','landing','grand','forward'].every(id=>confirmed.includes(id)))throw Error('Missing deck reading approval');

// Apply only to the actual source that was reviewed. The old coordinates
// remain available for historical replays. A later hand edit takes priority.
export function withReadings(state){
  const {wall,landing,comparison}=readings;
  const observations=state.observations.map(o=>o.id===wall.id&&JSON.stringify(o.points)===JSON.stringify(wall.original)?correctWall(o):o);
  const plans={...state.plans};
  for(const [deck,p] of Object.entries(plans)){
    if(p.plane!=='deck')continue;
    const onSheet=id=>id.split('.')[2]===deck;
    const checks=Object.fromEntries(Object.entries(comparison).filter(([id])=>onSheet(id)));
    if(onSheet(landing.id)||Object.keys(checks).length){
      plans[deck]={...p,reviewed:{checks,wall:onSheet(landing.id)?landing:null}};
    }
  }
  return {...state,observations,plans};
}

// A comparison contributes a signed residual but never a fitting equation.
export function reviewedTie(plan,t){
  const id=t.key+'.'+t.n,row=plan.reviewed?.checks[id];
  if(id===plan.reviewed?.wall?.id)return {...t,comparison:true};
  if(!row)return t;
  if(row.axis!==t.axis||row.name!==t.id||row.raw.some((v,j)=>v!==t.origin[j]))
    throw Error('Reading changed. Check '+id);
  return {...t,comparison:true};
}
