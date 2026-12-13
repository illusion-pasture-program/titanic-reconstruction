import {solve,metres} from './network.mjs';
import {meshMap} from './registration.mjs';
import {stairContext,buildStairs,stairReadings,stairRegistration,measurements} from '../src/ship/stairAnchors.js';

export const stairSheets=[...Object.keys(measurements.second),'profile'];
const dependsOn=new Set(['bow elevator','stern elevator','bulkhead M']);
export function stairReferences({observations,sharedWalls=[]}){
  const marks=observations.filter(o=>dependsOn.has(o.feature));
  const ids=new Set(marks.map(o=>o.id));
  return JSON.stringify([marks,sharedWalls.filter(w=>ids.has(w.a.id)||ids.has(w.b.id))]);
}

// Fit one equation per measured line in native full-sheet pixels. Do not
// count interpolated edge samples as additional independent observations.
export function stairFit(ctx,units,edits){
  const controls=stairSheets.flatMap(deck=>stairReadings(ctx,units,deck,edits)
    .filter(t=>!t.disabled).map(t=>({
      ...(t.comparison?{comparison:true,hold:true}:{}),id:t.key+'.'+t.n,deck,feature:t.id,kind:'point',points:[t.raw],
      anchor:{axis:t.axis,value:t.target},extent:t.extent,weight:t.weight,origin:'Review 06'
    })));
  const fit=solve(ctx.plans,[...ctx.observations,...controls],ctx.sharedWalls);
  return {controls,fields:fit.fields,errors:fit.errors,before:fit.before,diagnostics:fit.diagnostics};
}

// Registration is global first, local second. Keep established physical
// dimensions and shared walls intact. Free coordinates follow the new paper.
export function masterAlignment(state,edits){
  if(!edits)return solve(state.plans,state.observations,state.sharedWalls);
  const ctx=stairContext(state),units=buildStairs(ctx,edits);
  const {controls,...joint}=stairFit(ctx,units,edits);
  const reconciliation={...ctx.fit.reconciliation};
  for(const d of stairSheets){
    const {grid,ties}=stairRegistration(ctx,units,d,edits,joint.fields);
    for(const t of ties)if(!t.disabled)grid.residuals[t.key+'.'+t.n]=Math.abs(t.after);
    reconciliation[d]=grid;
  }
  const geometry={...ctx.fit.geometry};
  for(const o of state.observations){
    const d=o.deck;
    if(!geometry[o.id]||!stairSheets.includes(d)||o.hold||o.kind==='circle')continue;
    const fixed=ctx.pins[d].filter(p=>p.id===o.id);
    geometry[o.id]=geometry[o.id].map((p,i)=>{
      const q=metres(ctx.plans[d],o.points[i]),mapped=meshMap(reconciliation[d],...q);
      return p.map((v,a)=>fixed.some(t=>t.axis===a&&t.point[0]===q[0]&&t.point[1]===q[1])?v:mapped[a]);
    });
  }
  return {...ctx.fit,...joint,reconciliation,geometry,units,stairControls:controls};
}
