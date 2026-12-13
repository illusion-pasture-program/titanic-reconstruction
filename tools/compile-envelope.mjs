// Independently project the ink. Do not run the physical solve on the trial
// sheets or feed the candidate back into the review that supplied its cuts.
import {envelopeSources} from '../src/review/envelopeChecks.js';
import {compileEnvelope} from '../src/ship/envelope.js';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {approvedStairs} from '../alignment/stair-source.mjs';
import {approvedAft} from '../alignment/aft-source.mjs';
import {approvedFire} from '../alignment/fire-source.mjs';
import {approvedStructures} from '../alignment/structure-source.mjs';
import {fullAlignment} from '../alignment/published-electric.mjs';
import {fitDeck,project} from '../alignment/deck-fit.mjs';
import {scan,metres} from '../alignment/network.mjs';
import {meshMap,registerSheet} from '../alignment/registration.mjs';
import {auditGrid} from '../alignment/distortion.mjs';
import {reviewBay,buildBay,engineRoom} from '../src/ship/deckBay.js';
import {turbineBay} from '../src/ship/turbine.js';
import {boilerBay} from '../src/ship/boilerBay.js';
import {SHIP} from '../src/ship/shipDef.js';
import {deckZ,halfBreadth} from '../src/ship/hull.js';
import {invert} from '../src/planWarp.js';

const root=process.cwd();
if(process.argv.includes('--windows')){
  mkdirSync('evidence/envelope',{recursive:true});
  for(const {path,origin,window:[x,y,w,h]} of Object.values(envelopeSources)){
    execFileSync('ffmpeg',['-v','error','-y','-i',origin,'-vf','crop='+[w,h,x,y].join(':')+':exact=1','-frames:v','1','evidence/'+path],{windowsHide:true});
  }
}
let state;
await workspaceStore(root)({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
const decisions=approvedStructures(root);
const live=fullAlignment(state,...[approvedStairs,approvedAft,approvedFire].map(f=>f(root)?.edits),
  Object.fromEntries(Object.entries(decisions).map(([k,r])=>[k,r.edits])));
if(!live.structuralReadings?.electric||live.wallResults.some(w=>w.issue))throw Error('Review the parent publication');
const bay=reviewBay(state),turbine=turbineBay(bay,state.plans),boilers=boilerBay(bay,state);
for(const [name,group,folder] of [['turbine',turbine,'accepted/turbine'],['boilers',boilers,'accepted/boilers']]){
  const r=JSON.parse(readFileSync('data/'+folder+'.json'));
  if(r.status!=='approved'||r.revision!==state.revision||r.scope!==r.approval.scope)throw Error(name+' decision changed');
  for(const row of group.rows)group[name].apply(row,r.edits[row.deck]);
}
const sheets={},hull=[],moves=[],checks=[],oldMap={};
for(const [d,p] of Object.entries(state.plans)){
  if(p.plane!=='deck')continue;
  const fit=fitDeck(state,d),old=live.reconciliation[d];
  // Two isolated casing centres leave ~50 m of extrapolation to the aft
  // lift on the top two NARA sheets. The lift box comes from other plans.
  // B and C have additional hatch anchors. Keep their lift as a check.
  const lift={'nara-boat':[2175,461],'nara-a':[2174,461],'nara-b':[2168,481],'nara-c':[2167,500]}[d];
  if(lift){
    const [u,v]=scan(p,[p.x0+lift[0]/p.pxPerM,p.yTop-lift[1]/p.pxPerM]);
    const x=live.consensus['stern elevator'].x.reduce((a,b)=>a+b)/2;
    const axis=u+project(fit,[u,v])[1]*fit.scale*fit.skew;
    const alt={...fit,stations:[...fit.stations,[axis,x,'aft lift']].sort((a,b)=>a[0]-b[0])};
    const held=live.stairControls.filter(o=>o.deck===d&&o.anchor.axis===0&&o.anchor.value<110&&!o.feature.startsWith('second '));
    const errors=f=>held.map(o=>project(f,o.points[0])[0]-o.anchor.value);
    fit.lift={pixel:[u,v],error:project(fit,[u,v])[0]-x,original:errors(fit),alternative:errors(alt),used:fit.stations.length===2};
    if(fit.lift.used)fit.stations=alt.stations;
  }
  const at=(x,y)=>project(fit,scan(p,[x,y]));
  const grid=registerSheet(p,at,[],{independent:true});
  const before=auditGrid(p,null,old),after=auditGrid(p,null,grid),delta=auditGrid(p,old,grid);
  if(!(grid.minDet>0)||after.bow.value>.1)throw Error('Deck axis failed on '+d);
  const value=(g,pt)=>meshMap(g,...metres(p,pt));
  oldMap[d]=(x,y)=>scan(p,invert({map:(a,b)=>meshMap(old,a,b)},x,y));
  const summary=a=>({bend:a.bow.value,at:a.bow.pixel,change:a.change.value});
  sheets[d]={fit,plan:{file:p.file,toScan:p.toScan,pxPerM:p.pxPerM,x0:p.x0,yTop:p.yTop},
    before:summary(before),after:summary(after),moved:delta.move.value,det:grid.minDet};
  for(const o of state.observations){
    if(o.deck!==d||o.hold||!live.geometry[o.id])continue;
    const pairs=o.points.map(pt=>[value(old,pt),value(grid,pt)]);
    const move=Math.max(...pairs.map(([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1])));
    moves.push({d,id:o.id,name:o.feature,move});
    if(o.feature==='hull, dashed line')for(const pair of pairs){
      if(pair.every(([x])=>x>10&&x<248))hull.push({d,errors:pair.map(([x,y])=>Math.abs(y)-halfBreadth(x,deckZ(d,x)))});
    }
  }
  for(const o of live.stairControls.filter(o=>o.deck===d)){
    const {axis,value:target}=o.anchor;
    checks.push({d,id:o.id,name:o.feature,axis,target,pixel:o.points[0],
      related:!!fit.lift?.used&&o.feature.startsWith('second '),errors:[old,grid].map(g=>value(g,o.points[0])[axis]-target)});
  }
}
const cuts=[];
const add=(deck,name,kind,a,b,lo,hi,more={})=>cuts.push({deck,name,kind,a,b,lo,hi,...more});
for(const r of turbine.rows)add(r.deck,'Turbine','well',r.x0,r.x1,r.y0,r.y1,{corner:r.corner});
for(const r of boilers.rows)for(const c of r.cuts)add(r.deck,'Uptake '+c.n,'well',c.x0,c.x1,-c.h,c.h);
for(const c of Object.values(live.consensus)){
  const name=c.feature;
  const uptake=/^uptake [123]$/.test(name);
  if(name==='engine casing'||uptake||/^No\. [56] hatch$/.test(name)||name.endsWith(' elevator')){
    const rows=Object.entries(c.perDeck).filter(([d])=>sheets[d]&&
      (name==='engine casing'||c.footprintDecks.includes(d))&&(!uptake||['boat','A','B'].includes(d)));
    for(const [d,r] of rows){
      if(name.endsWith(' elevator')&&d===(name==='bow elevator'?'E':'F'))continue;
      add(d,uptake?'U'+name.slice(1):name,name.endsWith('hatch')?'cargo':name.endsWith('elevator')?'lift':'well',...r.x,...r.y);
    }
  }
  if(c.kind==='circle'&&c.footprintDecks.length>1){
    for(const d of c.footprintDecks){
      if(d==='tankTop'||name==='steer engineer stair'&&d==='D')continue;
      const r=c.radius;
      add(d,name+(c.y>0?' port':' starboard'),'shaft',c.x-r,c.x+r,c.y-r,c.y+r,{r});
    }
  }
}
for(const m of live.structures){
  for(const c of m.cuts)add(c.d,m.kind==='wings'?'No. 4 '+c.key:'No. '+c.key[1]+' hatch','cargo',c.a,c.b,c.lo,c.hi);
  for(const f of m.flights)add(f.top,m.id+(f.y>0?' port':f.y<0?' starboard':''),'stairs',f.a,f.b,f.lo,f.hi,{from:f.d});
}
const climbs=[];
for(const m of live.structures)for(const f of m.flights){
  const {start,end,y,clear,z,high,n}=f;
  const treads=Array.from({length:n},(_,i)=>{
    const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n;
    return {z:z+(high-z)*(i+1)/n,polygon:[[a,y-clear/2],[b,y-clear/2],[b,y+clear/2],[a,y+clear/2]]};
  });
  climbs.push({name:m.id,from:f.d,to:f.top,bottom:z,top:high,
    flights:[{start:[start,y],finish:[end,y],lo:z,hi:high,treads}]});
}
for(const u of live.units)for(const r of u.rises){
  const points=[...r.landing,...r.flights.flatMap(f=>f.treads.flatMap(t=>t.polygon))];
  const extent=k=>[Math.min(...points.map(p=>p[k])),Math.max(...points.map(p=>p[k]))];
  const [a,b]=extent(0),[lo,hi]=extent(1);
  // Leave the second class lift intact between the two parallel flights.
  if(u.core==='second'){
    add(r.top,u.core,'stairs',u.turn,b,lo,hi,{from:r.d});
    for(const sign of [-1,1])add(r.top,u.core,'stairs',a,u.turn,...[sign*u.inner,sign*u.edge].sort((a,b)=>a-b),{from:r.d});
  }else add(r.top,u.core,'stairs',a,b,lo,hi,{from:r.d});
  climbs.push({name:u.core,from:r.d,to:r.top,bottom:r.bottom,top:r.topZ,landing:r.landing,
    z:r.z,flights:r.flights.map(({start,finish,lo,hi,treads})=>({start,finish,lo,hi,treads:treads.map(({z,polygon})=>({z,polygon}))}))});
}
const spirals=live.fire.shafts.map(s=>s.treads.map(({polygon,z})=>({polygon,z})));
const {run,openings,floor,roof,entry,D,a,w,h}=live.fire;
const passage={run,openings,floor,roof,entry,D,a,w,h,
  exits:live.fire.shafts.map(s=>({polygon:s.landing,z:s.levels[0]}))};
// Keep the approved wall shapes, including the non-linear bunker shoulders,
// internal fan trunks and stepped turbine. Never duplicate their old floors.
const engine=engineRoom.levels.map(deck=>{
  const {a:x0,b:x1,lo:y0,hi:y1}=cuts.find(c=>c.deck===deck&&c.name===engineRoom.opening);
  const ends=[engineRoom.aft,engineRoom.forward].map(id=>SHIP.bulkheads.find(b=>b.id===id).x);
  return {deck,x0,x1,y0,y1,ends};
});
const casings=[];
for(const [name,rows] of [['Turbine',turbine.geometry],['Boilers',boilers.geometry],
  [engineRoom.opening,buildBay(engine,engineRoom.shoulder)]]){
  for(const [i,{deck,walls,trunks=[],platformRim}] of rows.entries()){
    if(!rows[i+1])continue;
    casings.push({name,from:deck,to:rows[i+1].deck,walls,trunks,platformRim});
  }
}
const report={casings,passage,spirals,floorDrop:live.structuralReadings.floorDrop,revision:state.revision,scope:live.structuralReadings.electric.scope,sheets,moves,checks,hull,cuts,climbs,
  wallCount:live.wallResults.length,roofs:live.structuralReadings.roofs};
const trial=compileEnvelope(report);
report.lines={};
for(const floor of trial.floors){
  // Both overlays use one immutable model. Store the previous inverse on
  // each ring so it can be compared against the proposed station fit.
  const d=floor.d,alt='nara-'+d.toLowerCase();
  const paths=[...floor.holes.map(c=>[c.name,c.outline]),...floor.edges.map(e=>[e.name,e.points]),
    ...trial.walls.filter(w=>w.d===d).map(w=>['Deckhouse',w.ring])];
  for(const key of [d,alt].filter(k=>sheets[k])){
    report.lines[key]=paths.map(([name,points])=>{
      const sample=points.flatMap(([x,y],i)=>{
        const [u,v]=points[(i+1)%points.length],n=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)/.55));
        return Array.from({length:n},(_,j)=>[x+(u-x)*j/n,y+(v-y)*j/n]);
      });
      return {name,old:sample.map(([x,y])=>oldMap[key](x,y).map(Math.round)),points:sample.map(p=>p.map(v=>+v.toFixed(4)))};
    });
  }
}
const rms=i=>Math.sqrt(hull.reduce((sum,h)=>sum+h.errors[i]**2,0)/hull.length);
console.table(Object.entries(sheets).map(([d,s])=>[d,s.before.bend.toFixed(3),s.after.bend.toFixed(3),s.after.change.toFixed(3),s.moved.toFixed(2)]));
console.log({hull:hull.length,rms:[rms(0),rms(1)],checks:checks.length,outliers:checks.filter(o=>Math.abs(o.errors[1])>.25).length,
  moves:moves.length,over:moves.filter(o=>o.move>.25).length,cuts:cuts.length});
const file='data/evidence/envelope.json';
const data=JSON.stringify(report,(_,v)=>typeof v==='number'?+v.toFixed(7):v)+'\n';
if(process.argv.includes('--write'))writeFileSync(file,data);
else if(readFileSync(file,'utf8').replace(/\r\n/g,'\n')!==data)throw Error('Rebuild envelope measurements');