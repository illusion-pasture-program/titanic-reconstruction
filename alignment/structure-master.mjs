import {reviewedTie} from './deck-readings.mjs';
import {metres,mapping,solve} from './network.mjs';
import {meshMap,registerSheet} from './registration.mjs';
import {shipAlignment} from './fire-master.mjs';
import {structureModel,schemaFor} from '../src/ship/structureModel.js';
import {reviews,ids} from '../src/ship/structureReviews.js';

const mix=(a,b,t)=>a+(b-a)*t;
// Freeze the published solution at every existing pin, including samples
// along the edges of the previously approved stair controls.
function samples(plan,raw,axis,extent){
  const points=[metres(plan,raw)];
  if(extent){
    const [lo,hi]=extent,n=Math.max(1,Math.ceil(Math.abs(hi-lo)/40));
    for(let j=0;j<=n;j++)points.push(metres(plan,axis?[mix(lo,hi,j/n),raw[1]]:[raw[0],mix(lo,hi,j/n)]));
  }
  return points;
}


export function structureContext(state,prior,aft,fire){
  const fit=shipAlignment(state,prior,aft,fire),pins={};
  const {plans,observations,sharedWalls}=state;
  solve(plans,observations,sharedWalls,pins);
  for(const c of (fit.stairControls??[])){
    const {axis}=c.anchor;
    for(const point of samples(plans[c.deck],c.points[0],axis,c.extent))pins[c.deck].push({point,axis,id:c.id});
  }
  return {plans,observations:[...observations,...(fit.stairControls??[])],sharedWalls,fit,pins};
}


// A draft has a namespace on each full sheet. Indices are stable even
// when a reviewer chooses to omit the optional forward port flight.
export function inkKey(id,d){return 'ink.'+id+'.'+d;}
export function validStructure(id,edits){
  const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
  if(!obj(edits)||!ids.includes(id))return false;
  const {settings}=schemaFor(id),r=reviews[id];
  if(id==='aft-third'&&(edits.bank?.clear??4.88)>(edits.bank?.width??5.51))return false;
  for(const [k,row] of Object.entries(edits)){
    if(!obj(row))return false;
    const sheet=r.sheets.find(d=>inkKey(id,d)===k);
    if(sheet){
      const n=r.kind==='cargo'?(sheet==='profile'?Object.values(r.heights).reduce((s,a)=>s+a.length-1,0):
        4*Object.values(r.boxes).filter(b=>b[sheet]).length):
        (structureModel({},id).readings[sheet]?.length??0);
      if(!n||!Object.entries(row).every(([i,v])=>/^(0|[1-9]\d?)$/.test(i)&&+i<n&&
        (v===null||(Number.isInteger(v)&&Math.abs(v)<=60))))return false;
    }else{
      if(!Object.hasOwn(settings,k))return false;
      for(const [field,v] of Object.entries(row)){
        if(!Object.hasOwn(settings[k],field))return false;
        const [,min,max,int]=settings[k][field];
        if(!Number.isFinite(v)||v<min||v>max||(int&&!Number.isInteger(v)))return false;
      }
    }
  }
  return true;
}
export function structureTies(ctx,model,k,edits){
  const key=inkKey(model.id,k);
  return (model.readings[k]??[]).map((t,n)=>{
    const delta=edits[key]?.[n],raw=[...t.origin];
    raw[t.axis]+=delta??0;
    return reviewedTie(ctx.plans[k],{...t,key,n,raw,disabled:delta===null,weight:.08,point:metres(ctx.plans[k],raw)});
  });
}

// Same protected-axis and positive determinant test as Review 08.
// Solve all accepted secondary observations simultaneously, never by
// feeding one new review's registration back into another's geometry.
export function structureRegistration(ctx,k,ties,fields){
  const old=ctx.fit.reconciliation[k],plan=ctx.plans[k];
  if(!ties.some(t=>!t.disabled&&!t.comparison)){
    for(const t of ties)t.before=t.after=meshMap(old,...t.point)[t.axis]-t.target;
    return {ties,grid:old,moved:0};
  }
  const guard=ctx.pins[k]
    .map(p=>({...p,target:meshMap(old,...p.point)[p.axis],weight:1000}));
  const pins=ties.filter(t=>!t.disabled&&!t.comparison).flatMap(t=>{
    t.samples=samples(plan,t.raw,t.axis,t.extent);
    return t.samples.map(point=>({...t,point}));
  });
  // If the no-fold limiter would disturb existing marks, progressively
  // soften the secondary readings. Never promote an invalid mesh.
  const before=mapping(plan,ctx.fit.fields[k]),after=mapping(plan,fields?.[k]);
  function corrected(x,y){
    const p=meshMap(old,x,y);
    if(!fields)return p;
    const a=before(x,y),b=after(x,y);
    return [p[0]+b[0]-a[0],p[1]+b[1]-a[1]];
  }
  let grid,moved;
  for(const weight of [.08,.008,.0008,.00008,0]){
    grid=weight?registerSheet(plan,corrected,[...guard,...pins.map(p=>({...p,weight}))]):{...old};
    moved=Math.max(0,...guard.map(p=>Math.abs(meshMap(grid,...p.point)[p.axis]-p.target)));
    if(moved<.0001&&grid.minDet>=.15)break;
  }
  grid.residuals={...old.residuals};
  for(const t of ties){
    const worst=g=>(t.samples??[t.point]).map(p=>meshMap(g,...p)[t.axis]-t.target)
      .reduce((a,b)=>Math.abs(a)>Math.abs(b)?a:b);
    t.before=worst(old);t.after=worst(grid);
  }
  return {ties,grid,moved};
}


export function structureFit(ctx,models,edits){
  const bySheet={},controls=[];
  for(const m of models){
    for(const deck of Object.keys(m.readings)){
      const ties=structureTies(ctx,m,deck,edits[m.id]);
      (bySheet[deck]??=[]).push(...ties);
      for(const t of ties)if(!t.disabled)controls.push({
        ...(t.comparison?{comparison:true,hold:true}:{}),id:t.key+'.'+t.n,deck,feature:t.id,kind:'point',points:[t.raw],
        anchor:{axis:t.axis,value:t.target},weight:t.weight,origin:'Review '+reviews[m.id].number
      });
    }
  }
  const {fields,errors,before,diagnostics}=solve(ctx.plans,[...ctx.observations,...controls],ctx.sharedWalls);
  return {controls,bySheet,fields,errors,before,diagnostics};
}

export function includeStructures(ctx,edits){
  const structures=ids.filter(id=>edits?.[id]).map(id=>structureModel(ctx.fit,id,edits[id]));
  if(!structures.length)return ctx.fit;
  const {controls,bySheet,...joint}=structureFit(ctx,structures,edits);
  const reconciliation={...ctx.fit.reconciliation},sheets=Object.keys(bySheet);
  for(const d of sheets){
    const {grid,ties}=structureRegistration(ctx,d,bySheet[d],joint.fields);
    for(const t of ties)if(!t.disabled)grid.residuals[t.key+'.'+t.n]=Math.abs(t.after);
    reconciliation[d]=grid;
  }
  const geometry={...ctx.fit.geometry};
  for(const o of ctx.observations){
    const d=o.deck;
    if(!geometry[o.id]||!sheets.includes(d)||o.hold||o.kind==='circle')continue;
    const fixed=ctx.pins[d].filter(p=>p.id===o.id);
    geometry[o.id]=geometry[o.id].map((p,i)=>{
      const q=metres(ctx.plans[d],o.points[i]),mapped=meshMap(reconciliation[d],...q);
      return p.map((v,a)=>fixed.some(t=>t.axis===a&&t.point[0]===q[0]&&t.point[1]===q[1])?v:mapped[a]);
    });
  }

  return {...ctx.fit,...joint,reconciliation,geometry,structures,structureControls:controls,
    stairControls:[...(ctx.fit.stairControls??[]),...controls]};
}
export function fullAlignment(state,prior,aft,fire,edits){
  if(!ids.some(id=>edits?.[id]))return shipAlignment(state,prior,aft,fire);
  return includeStructures(structureContext(state,prior,aft,fire),edits);
}
