import {metres,mapping,solve} from './network.mjs';
import {meshMap,registerSheet} from './registration.mjs';
import {deckZ} from '../src/ship/hull.js';
import {masterAlignment} from './master.mjs';
import {buildStairs,dimensions,centreline,measurements,profile} from '../src/ship/aftStairs.js';

const mix=(a,b,t)=>a+(b-a)*t;
const mean=([a,b])=>(a+b)/2;
export const stairSheets=[...new Set(Object.values(measurements).flatMap(Object.keys)),'profile'];
export function aftReferences({observations,sharedWalls=[]}){
  const marks=observations.filter(o=>['stern grand staircase','No. 5 hatch'].includes(o.feature));
  const ids=new Set(marks.map(o=>o.id));
  return JSON.stringify([marks,sharedWalls.filter(w=>ids.has(w.a.id)||ids.has(w.b.id))]);
}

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
export function stairContext(state,prior){
  if(!prior)throw Error('Review 07 requires approved Review 06 anchors.');
  const fit=masterAlignment(state,prior),pins={};
  const {plans,observations,sharedWalls}=state;
  solve(plans,observations,sharedWalls,pins);
  for(const c of fit.stairControls){
    const {axis}=c.anchor;
    for(const point of samples(plans[c.deck],c.points[0],axis,c.extent))pins[c.deck].push({point,axis,id:c.id});
  }
  return dimensions({plans,observations:[...observations,...fit.stairControls],sharedWalls,fit,pins});
}

export function stairReadings(ctx,units,k,edits={}){
  const old=ctx.fit.reconciliation[k],plan=ctx.plans[k],ties=[];
  for(const unit of units){
    const {core,grand,turn,end,foot,inner,edge}=unit;
    let index=0;
    function tie(u,v,axis,target,name){
      const raw=[u,v],key="ink."+core+"."+k,n=index++,delta=edits[key]?.[n];
      raw[axis]+=delta??0;
      const point=metres(plan,raw);
      ties.push({key,n,disabled:delta===null,origin:[u,v],core,raw,point,axis,target,id:core+' '+name,weight:.08,before:meshMap(old,...point)[axis]-target});
    }
    // A straight edge has more evidence than a single point at its
    // centre. Constrain the measured extent with the same editable tie.
    function line(u,v,axis,target,name,lo,hi){
      tie(u,v,axis,target,name);
      ties.at(-1).extent=[lo,hi];
    }
    if(k==='profile'){
      const {floor,mid,turn:xs,ends,wall,levels}=profile[core];
      mid.forEach((y,i)=>{
        tie(xs[i],y,0,turn,levels[i+1]+' turn');
        tie(wall,y,0,grand?end:foot,levels[i+1]+' landing');
        tie(ends[i],floor[i+1],0,grand?foot:end,levels[i+1]+' start');
      });
      // Landing heights remain independent checks against the profile.
      floor.forEach((y,i)=>{
        const x=grand?turn:end;
        tie(grand?(xs[i]??xs.at(-1))+15:(ends[i]??ends.at(-1))+16,y,1,deckZ(levels[i],x),levels[i]+' level');
      });
    }else if(measurements[core][k]){
      const [a,b,c,p,q,r,s]=measurements[core][k],center=mean([p,s]);
      line(b,center,0,turn,'turn',p,s);
      line(b,q,1,inner,'port inside',b,c);
      line(b,r,1,-inner,'stbd inside',b,c);
      line(mean([a,b]),centreline[core][k],1,0,'centreline',a,c);
      // Three plate outlines of the Grand are already manual controls.
      if(!grand||k.startsWith('nara-')){
        if(grand)tie(a,center,0,foot,'foot');
        // On C–F the hatch face is already pinned by the user's outline.
        else if(k==='B'||k.startsWith('nara-'))line(a,center,0,foot,'landing',p,s);
        line(c,center,0,end,grand?'fore edge':'start',p,s);
        line(mean([b,c]),p,1,edge,'port',b,c);
        line(mean([b,c]),s,1,-edge,'stbd',b,c);
      }
    }
  }
  return ties;
}

export function stairRegistration(ctx,units,k,edits={},fields=null){
  const ties=stairReadings(ctx,units,k,edits);
  const old=ctx.fit.reconciliation[k],plan=ctx.plans[k];
  const guard=ctx.pins[k]
    .map(p=>({...p,target:meshMap(old,...p.point)[p.axis],weight:1000}));
  const pins=ties.filter(t=>!t.disabled).flatMap(t=>{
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

// Fit one equation per measured line in native full-sheet pixels. Do not
// count interpolated edge samples as additional independent observations.
export function stairFit(ctx,units,edits){
  const controls=stairSheets.flatMap(deck=>stairReadings(ctx,units,deck,edits)
    .filter(t=>!t.disabled).map(t=>({
      id:t.key+'.'+t.n,deck,feature:t.id,kind:'point',points:[t.raw],
      anchor:{axis:t.axis,value:t.target},extent:t.extent,weight:t.weight,origin:'Review 07'
    })));
  const fit=solve(ctx.plans,[...ctx.observations,...controls],ctx.sharedWalls);
  return {controls,fields:fit.fields,errors:fit.errors,before:fit.before,diagnostics:fit.diagnostics};
}

// Registration is global first, local second. Keep established physical
// dimensions and shared walls intact. Free coordinates follow the new paper.
export function combinedAlignment(state,prior,edits){
  if(!prior||!edits)return masterAlignment(state,prior);
  const ctx=stairContext(state,prior),units=buildStairs(ctx,edits);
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
  return {...ctx.fit,...joint,reconciliation,geometry,units:[...ctx.fit.units,...units],stairControls:[...ctx.fit.stairControls,...controls]};
}
