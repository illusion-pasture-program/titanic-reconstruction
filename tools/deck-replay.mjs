// Run in a separate Node process. Keep published solver inputs and
// their signed approval scopes unchanged while testing a new datum.
import {registerHooks} from 'node:module';
const candidate=process.argv.includes('--candidate');
if(candidate)registerHooks({resolve(spec,ctx,next){
  if(spec==='./profile-datum.mjs'&&/\/alignment\/(registration|network)\.mjs$/.test(ctx.parentURL??''))
    return {url:new URL('../alignment/deck-projection.mjs',import.meta.url).href,shortCircuit:true};
  return next(spec,ctx);
}});

// Read-only. Rebuild the actual published comparison and the candidate
// from current source inputs. Keep check rows separate from fitted rows.
const {readFileSync}=await import('node:fs');
const {workspaceStore}=await import('../alignment/alignment-store.mjs');
const {approvedStairs}=await import('../alignment/stair-source.mjs');
const {approvedAft}=await import('../alignment/aft-source.mjs');
const {approvedFire}=await import('../alignment/fire-source.mjs');
const {approvedStructures}=await import('../alignment/structure-source.mjs');
const {fullAlignment}=await import('../alignment/structure-master.mjs');
const {auditGrid}=await import('../alignment/distortion.mjs');


const root=process.cwd();
let state;
await workspaceStore(root,null,{historical:!process.argv.includes('--live')})({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
const {fitDeck,correctWall,project,engine,wallAt}=await import('../alignment/deck-fit.mjs');
const {scan,metres}=await import('../alignment/network.mjs');
const {meshMap}=await import('../alignment/registration.mjs');
const {reviewBay}=await import('../src/ship/deckBay.js');
const {turbineBay}=await import('../src/ship/turbine.js');
const {invert}=await import('../src/planWarp.js');
const decks=Object.keys(state.plans).filter(d=>state.plans[d].plane==='deck');
const fits=Object.fromEntries(decks.map(d=>[d,fitDeck(state,d)]));
if(candidate){
  for(const d of decks)state.plans[d].deckFit=fits[d];
  state.observations=state.observations.map(correctWall);
}
const accepted=approvedStructures(root);
const live=fullAlignment(state,...[approvedStairs,approvedAft,approvedFire].map(f=>f(root)?.edits),
  Object.fromEntries(Object.entries(accepted).map(([k,r])=>[k,r.edits])));

const bay=reviewBay(state),turbine=turbineBay(bay,state.plans);
const changes=JSON.parse(readFileSync('data/accepted/turbine.json')).edits;
for(const row of turbine.rows)turbine.turbine.apply(row,changes[row.deck]);
const {boilerBay}=await import('../src/ship/boilerBay.js');
const {plateVI}=await import('../src/ship/plateVI.js');
const previous=JSON.parse(readFileSync('data/accepted/boilers.json'));
if(previous.status!=='approved'||previous.revision!==state.revision)throw Error('Check boiler approval');
const boilers=boilerBay(reviewBay(state),state);
for(const r of boilers.rows)if(previous.edits[r.deck])boilers.boilers.apply(r,previous.edits[r.deck]);
const machinery=plateVI(boilers,state);
const result={revision:state.revision,accepted:Object.keys(accepted),links:live.wallResults.length,sheets:{},marks:{},controls:{},bays:{}};
const {deckZ,halfBreadth}=await import('../src/ship/hull.js');
result.cuts=boilers.rows.flatMap(r=>r.cuts.map(({feature,x0,x1,h,core})=>({deck:r.deck,feature,edges:[x0,x1,h,...(core??[])]})));
result.transitions=Object.entries(boilers.boilers.traces).flatMap(([n,t])=>Object.keys(t.measured).map(d=>({n,d,
  gaps:t.measured[d].map((v,i)=>v-t.inner[d][i])})));
result.machinery={...boilers.boilers.audit,clearance:Math.min(...machinery.clearances.map(c=>c.min)),shells:machinery.shells.length};
if(!(result.machinery.clearance>0&&machinery.clearances.every(c=>c.count)))throw Error('Plate VI clearance conflict');
result.fire={hull:live.fire.hullGap,shaft:live.fire.shaftGap};
result.units=live.units.map(u=>({core:u.core,rises:u.rises.map(r=>({d:r.d,landing:r.landing,z:r.z,
  flights:r.flights.map(f=>({start:f.start,finish:f.finish,lo:f.lo,hi:f.hi,treads:f.treads.map(t=>({front:t.front,back:t.back,z:t.z}))}))}))}));
result.structures=live.structures.map(m=>({id:m.id,gap:m.gap,flights:m.flights,cuts:m.cuts}));
result.rings=bay.geometry.map((g,i)=>({deck:g.deck,opening:g.opening,adjacent:turbine.geometry[i].opening,
  platform:turbine.geometry[i].platformRim}));
result.hull=[];
if(live.wallResults.some(w=>w.issue))throw Error('Shared wall conflict');
for(const d of decks){
  const p=state.plans[d],grid=live.reconciliation[d];
  if(!grid||!(grid.minDet>0)||candidate&&!grid.calibration)throw Error('Missing datum or invalid grid on '+d);
  // Check the datum against unrounded nodes, including both overhangs.
  if(candidate){
    for(let j=0;j<=grid.rows;j+=4)for(let i=0;i<=grid.cols;i+=4){
      const x=grid.x0+i*grid.dx,y=grid.y0+j*grid.dy;
      const xy=project(fits[d],scan(p,[x,y]));
      if(meshMap(grid,x,y).some((v,a)=>Math.abs(v-xy[a])>1e-7))throw Error('Local correction on '+d);
    }
  }
  const map=(x,y)=>meshMap(grid,x,y),native=(x,y)=>scan(p,invert({map},x,y));
  if(candidate)grid.calibration='trial-deck-axis';
  const audit=auditGrid(p,null,grid);
  const sheet=result.sheets[d]={bow:audit.bow.value,change:audit.change.value,det:grid.minDet,peak:audit.bow.pixel};
  if(candidate)sheet.fit=fits[d];
  const f=fits[d];
  sheet.ends=[0,1].map(i=>{
    const u=f.centre.at(-i)[0],pixel=[u,f.centre.at(-i)[1]];
    return {pixel,xy:map(...metres(p,pixel))};
  });
  for(const o of state.observations){
    if(o.deck!==d||o.hold||!live.geometry[o.id])continue;
    if(o.feature==='hull, dashed line')for(const pt of o.points){
      const [x,y]=map(...metres(p,pt));
      if(x>10&&x<248)result.hull.push({d,x,error:Math.abs(y)-halfBreadth(x,deckZ(d,x))});
    }
    result.marks[o.id]={deck:d,name:o.feature,points:live.geometry[o.id],raw:o.points,reading:o.points.map(r=>map(...metres(p,r)))};
  }
  for(const o of live.stairControls.filter(o=>o.deck===d)){
    const {axis,value}=o.anchor,raw=o.points[0],xy=map(...metres(p,raw));
    const paper=xy.slice();paper[axis]=value;
    const target=native(...paper);
    if(result.controls[o.id])throw Error('Duplicate '+o.id);
    result.controls[o.id]={d,name:o.feature,origin:o.origin,target,raw,xy,axis,value,error:xy[axis]-value};
  }
  if(d==='tankTop')sheet.centreChecks=[[8360,4911],[8990,4907]].map(pt=>map(...metres(p,pt))[1]);
  if(d==='D')sheet.landingWall=map(...metres(p,[3241,3540]))[0]-64.008;
  if(engine[d]||d==='D'){
    const r=bay.rows.find(r=>r.deck===d),t=turbine.rows.find(r=>r.deck===d);
    const path=(a,b)=>Array.from({length:65},(_,i)=>native(...a.map((v,j)=>v+(b[j]-v)*i/64)));
    result.bays[d]={m:path([t.ends[0],9],[t.ends[0],-9]),r,t,port:path([r.x0,r.y1],[r.x1,r.y1]),starboard:path([r.x0,r.y0],[r.x1,r.y0]),
      wall:path([r.ends[0],12],[r.ends[0],-12]),aft:path([t.x1,t.y1],[t.x1,t.y0]),
      gaps:(engine[d]??[]).slice(1,-1).flatMap(([u,v,w])=>[map(...metres(p,[u,v]))[1]-r.y1,map(...metres(p,[u,w]))[1]-r.y0])};
  }
}
console.log(JSON.stringify(result));