import {metres,mapping,solve} from './network.mjs';
import {meshMap,registerSheet} from './registration.mjs';
import {combinedAlignment} from './aft-master.mjs';
import {buildRoute,parents,settings,sheets} from '../src/ship/fireRoute.js';

const mix=(a,b,t)=>a+(b-a)*t;
export function fireReferences({observations,sharedWalls=[]}){
  const marks=observations.filter(o=>parents.includes(o.feature));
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

export function fireContext(state,prior,aft){
  if(!prior||!aft)throw Error('Review 08 requires approved Reviews 06 and 07.');
  const fit=combinedAlignment(state,prior,aft),pins={};
  const {plans,observations,sharedWalls}=state;
  solve(plans,observations,sharedWalls,pins);
  for(const c of fit.stairControls){
    const {axis}=c.anchor;
    for(const point of samples(plans[c.deck],c.points[0],axis,c.extent))pins[c.deck].push({point,axis,id:c.id});
  }
  return {plans,observations:[...observations,...fit.stairControls],sharedWalls,fit,pins};
}

// These are full-resolution readings. Never fit the schematic spokes
// to individual steps or give another vote to either marked shaft.
function readings(d,u){
  const rows=[];
  const x=(name,a,v)=>rows.push([name,0,a,v]);
  const y=(name,a,v)=>rows.push([name,1,a,v]);
  const cl={D:[9540,3475],E:[9410,4787],F:[9300,986],G:[9285,2301],orlop:[9250,3574],lowerOrlop:[9228,4259]};
  if(cl[d])y('Centreline',cl[d],0);
  if(d==='orlop'||d==='lowerOrlop'){
    const [aft,p,s]=d==='orlop'?[9224,3476,3674]:[9197,4158,4371];
    x('Trunk aft face',[aft,(p+s)/2],u.a);
    y('Port enclosure',[aft+29,p],u.b);
    y('Starboard enclosure',[aft+29,s],-u.b);
  }
  if(d==='tankTop'){
    for(const [a,p,s,c] of [[8050,4870,4972,4915],[8370,4869,4970,4913],[8840,4863,4968,4909],[9110,4861,4967,4907]]){
      y('Port wall',[a,p],u.w);y('Starboard wall',[a,s],-u.w);y('Centreline',[a,c],0);
    }
    for(const sign of [1,-1]){
      const port=sign===1;
      x('Bay shoulder',[9151,port?4838:4992],u.a);
      y('Bay '+(port?'port':'starboard'),[9180,port?4816:5019],sign*u.b);
      y('Entrance '+(port?'port':'starboard'),[7960,port?4823:5007],sign*u.h);
    }
    x('Boiler end',[7916,4914],u.entry);
  }
  if(d==='profile'||d==='profileIII'){
    const nara=d==='profile';
    const lines=nara?[[9780,3775,3870,3899],[10250,3777,3876,3904],[10850,3780,3885,3910]]:
      [[8530,2685,2773,2800],[9000,2682,2772,2799],[9520,2678,2771,2798]];
    for(const [a,p,q,r] of lines){
      y('Roof',[a,p],u.roof);y('Walking floor',[a,q],u.floor);y('Tank top',[a,r],u.tank);
    }
    x('Stair bay',[nara?10895:9584,nara?3705:2610],u.a);
    x('Boiler end',[nara?9587:8360,nara?3820:2720],u.entry);
    const levels=u.shafts[0].levels;
    if(nara){
      [3215,3325,3432,3525,3663].forEach((v,i)=>y(['D','E','F','G','Orlop'][i]+' level',[10867,v],levels[i]));
      for(const v of [3276,3398,3482,3588])x('Shaft envelope',[10897,v],u.a);
    }
  }
  return rows;
}
export function validFire(edits){
  const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
  if(!obj(edits))return false;
  return Object.entries(edits).every(([key,row])=>{
    if(!obj(row))return false;
    if(key.startsWith('ink.fire.')){
      const d=key.slice(9);
      if(!sheets.includes(d))return false;
      const n=readings(d,{shafts:[{levels:[]}]}).length;
      return Object.entries(row).every(([i,v])=>/^(0|[1-9]\d?)$/.test(i)&&+i<n&&(v===null||Number.isInteger(v)&&Math.abs(v)<=60));
    }
    if(!Object.hasOwn(settings,key))return false;
    return Object.entries(row).every(([k,v])=>{
      if(!Object.hasOwn(settings[key],k))return false;
      const [,min,max,int]=settings[key][k];
      return Number.isFinite(v)&&v>=min&&v<=max&&(!int||Number.isInteger(v));
    });
  });
}
export function fireReadings(ctx,u,k,edits={}){
  const key='ink.fire.'+k;
  return readings(k,u).map(([id,axis,origin,target],n)=>{
    const delta=edits[key]?.[n],raw=[...origin];
    raw[axis]+=delta??0;
    return {id,key,n,origin,raw,axis,target,disabled:delta===null,weight:.08,point:metres(ctx.plans[k],raw)};
  });
}

export function fireRegistration(ctx,units,k,edits={},fields=null){
  const ties=fireReadings(ctx,units,k,edits);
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
export function fireFit(ctx,units,edits){
  const controls=sheets.flatMap(deck=>fireReadings(ctx,units,deck,edits)
    .filter(t=>!t.disabled).map(t=>({
      id:t.key+'.'+t.n,deck,feature:t.id,kind:'point',points:[t.raw],
      anchor:{axis:t.axis,value:t.target},extent:t.extent,weight:t.weight,origin:'Review 08'
    })));
  const fit=solve(ctx.plans,[...ctx.observations,...controls],ctx.sharedWalls);
  return {controls,fields:fit.fields,errors:fit.errors,before:fit.before,diagnostics:fit.diagnostics};
}

// Registration is global first, local second. Keep established physical
// dimensions and shared walls intact. Free coordinates follow the new paper.

export function shipAlignment(state,prior,aft,edits){
  if(!prior||!aft||!edits)return combinedAlignment(state,prior,aft);
  const ctx=fireContext(state,prior,aft),fire=buildRoute(ctx.fit,edits);
  const {controls,...joint}=fireFit(ctx,fire,edits);
  const reconciliation={...ctx.fit.reconciliation};
  for(const d of sheets){
    const {grid,ties}=fireRegistration(ctx,fire,d,edits,joint.fields);
    for(const t of ties)if(!t.disabled)grid.residuals[t.key+'.'+t.n]=Math.abs(t.after);
    reconciliation[d]=grid;
  }
  const geometry={...ctx.fit.geometry};
  for(const o of state.observations){
    const d=o.deck;
    if(!geometry[o.id]||!sheets.includes(d)||o.hold||o.kind==='circle')continue;
    const fixed=ctx.pins[d].filter(p=>p.id===o.id);
    geometry[o.id]=geometry[o.id].map((p,i)=>{
      const q=metres(ctx.plans[d],o.points[i]),mapped=meshMap(reconciliation[d],...q);
      return p.map((v,a)=>fixed.some(t=>t.axis===a&&t.point[0]===q[0]&&t.point[1]===q[1])?v:mapped[a]);
    });
  }
  return {...ctx.fit,...joint,reconciliation,geometry,fire,stairControls:[...ctx.fit.stairControls,...controls]};
}
