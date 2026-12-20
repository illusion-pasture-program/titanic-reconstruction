// Rebuild from the current parent geometry. No stored times or ship poses.
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk} from '../src/walk/assembly.js';
import {hydroHull,damageCases} from '../src/ship/floodHydro.js';
import {floodLayout,clearFraction} from '../src/ship/floodDoors.js';
import {hydraulicRun,atTime,pressure} from '../src/ship/hydraulicRun.js';
import {hydraulicMap} from '../src/walk/hydraulicMap.js';
import {upstream} from '../src/walk/waterInspector.js';
import {auditMotion} from './flood-motion.mjs';
import assert from 'node:assert/strict';

const {model,panels}=await compileWalk(spec);
const hull=hydroHull({layout:floodLayout(model,panels)});
const scenario=process.argv.find(t=>Object.hasOwn(damageCases,t))??'ship';
const nominal=process.argv.includes('--nominal');
const map=hydraulicMap(model,panels,hull,scenario,{historical:scenario==='ship'&&!nominal&&!process.argv.includes('--free'),
  ...(nominal?{damage:damageCases[scenario].holes}:{})});
const {cells,links,faces,gates,holes,issues,audit}=map;
console.log({scenario,nominal,cells:cells.length,links:links.length,faces:faces.length,
  gates:gates.length,issues,isolated:audit.isolated.length,unsampled:audit.unmapped.length});
if(process.argv.includes('--details'))console.log({isolated:audit.isolated,unsampled:audit.unmapped});
console.time('Solve');
const run=hydraulicRun(hull,map);
console.timeEnd('Solve');
const missing=run.active.filter(i=>!upstream(map,run,i).length);
let maxStored=0,maxRateError=0,closed=0;
const outside=links.filter(e=>e.a<0&&run.channels[e.i]>=0);
const plates=links.filter(e=>e.gate).map(e=>[e,run.gates[gates.indexOf(e.gate)]]);
let bytes=0;
for(const f of run.frames){
  let sum=0;
  for(let k=0;k<f.loads.length;k++){
    const v=f.loads[k];
    if(!(v>=0&&v<=cells[run.active[k]].cap+.0001))throw Error('Invalid load at '+f.time+' s in '+run.active[k]);
    sum+=v;
  }
  const rate=e=>f.rates[run.channels[e.i]]??0;
  maxRateError=Math.max(maxRateError,Math.abs(f.rate-outside.reduce((v,e)=>v+rate(e),0)));
  for(const [e,g] of plates)if(rate(e)&&!clearFraction(g,f.time-run.dt)&&!clearFraction(g,f.time))closed++;
  maxStored=Math.max(maxStored,Math.abs(sum-f.v));
  bytes+=f.loads.byteLength+f.rates.byteLength;
}
console.log({end:run.end,reason:run.reason,wet:run.active.length,missing,closed,
  peakError:run.peakError,maxStored,maxRateError,replayMB:bytes/1e6});
console.table(run.events);
auditMotion(run,map,process.argv.includes('--motion'));
const first=(name,d)=>Math.min(...cells.filter(c=>c.name===name&&c.d===d).map(c=>run.birth[c.i]));
const room=id=>Math.min(...faces.filter(f=>f.room?.id===id).map(f=>run.birth[f.cell.i]));
if(scenario==='ship'){
  // Reference windows and proxies are explained in docs/flooding.md.
  // All cases solve the hull motion. --free retains the earlier sealed-shell comparison.
  console.log('British inquiry · Gradual Effect of the Damage · seconds after impact');
  console.table([
    ['Hold 1 · G hatch',1200,first('No. 1 hatch','G')],
    ['Hold 2 · E hatch (report already above E)',2400,first('No. 2 hatch','E')],
    ['Orlop mail room (reported afloat)',1200,room('orlop-mail')],
    ['G post office','1500–1800',room('g-post-office')],
    ['No. 5 coal door',3600,run.burst[links.find(e=>e.burst).i]],
    ['No. 4 boiler room (slight water reported)',6000,room('boiler-room-4')]
  ].map(([point,reference,model])=>({point,reference,model})));
  const e=atTime(run,2400),hatch=cells.filter(c=>c.d==='E'&&c.name==='No. 2 hatch');
  const depth=hatch.map(c=>e.load(c.i)/c.area);
  console.log('No. 2 hatch at 40 min, model depth range in m (account ~0.91 m above E)',Math.min(...depth),Math.max(...depth));
  const p=atTime(run,600);
  console.log('Hydraulic head at the inlet at ten minutes. Includes pressure in full cells.');
  console.table(holes.map(({link:e,area})=>({ref:e.ref,area,head:pressure(p.load(e.b),cells[e.b]).toFixed(3)})));
}
if(process.argv.includes('--refine')){
  const refined=hydraulicRun(hull,map,{limit:run.end,dt:run.step/2});
  console.log('Step sensitivity',run.step,refined.step,'s. Refined stop',refined.end,refined.reason);
  console.table([600,1800,3600,6000,7500,8700,9420,run.end].filter(t=>t<=refined.end).map(time=>{
    const a=atTime(run,time),b=atTime(refined,time);
    return {time,volume:a.v,halfStep:b.v,percent:100*(b.v-a.v)/Math.max(a.v,1),draftChange:b.d-a.d,trimChange:(Math.atan(b.sx)-Math.atan(a.sx))*180/Math.PI,listChange:(Math.atan(b.sy)-Math.atan(a.sy))*180/Math.PI};
  }));
}
assert.deepEqual(issues,[]);
assert.deepEqual(missing,[]);
assert.equal(closed,0);
assert.ok(run.peakError<1e-6&&maxStored<.01&&maxRateError<.001);
