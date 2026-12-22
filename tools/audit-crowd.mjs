// Compare the scheduled and steered paths on the same hydraulic replay.
// No visitor or camera offset. Count each close pair once per sample.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {compileWalk} from '../src/walk/assembly.js';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {hydroHull} from '../src/ship/floodHydro.js';
import {floodLayout} from '../src/ship/floodDoors.js';
import {hydraulicInput,hydraulicRun} from '../src/ship/hydraulicRun.js';
import {hydraulicMap} from '../src/walk/hydraulicMap.js';
import {population} from '../src/walk/population.js';
import {signature} from '../src/walk/routeGrid.js';

const {model,panels,nav}=await compileWalk(spec);
const data=JSON.parse(gunzipSync(readFileSync('data/population.gz')));
if(data.key!==signature(nav))throw Error('Rebuild the walking grid and population routes');
const hull=hydroHull({layout:floodLayout(model,panels)});
const map=hydraulicMap(model,panels,hull,'ship');
const run=hydraulicRun(...hydraulicInput(hull,map));
const company=population(model,data,map,run,nav);
function check(t,get,counts){
  const bins=new Map();
  for(const p of company.people){
    const q=get(p,t);
    if(!q.d||['handling','unresolved','carried'].includes(q.status))continue;
    const key=Math.floor(q.x)*64+Math.floor(q.y);
    for(const i of [-64,0,64])for(const j of [-1,0,1]){
      for(const {a,r} of bins.get(key+i+j)??[]){
        if(Math.abs(q.z-r.z)>.56)continue;
        const clearance=2*Math.hypot(q.x-r.x,q.y-r.y)/(a.scale+p.scale);
        if(clearance<.46){
          counts.close++;
          if(q.walk||r.walk)counts.moving++;
          if(clearance<.26)counts.deep++;
        }
      }
    }
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push({a:p,r:q});
  }
}
const planned={close:0,moving:0,deep:0},steered={...planned};
let samples=0;
for(let t=180;t<run.end;t+=57.123){
  check(t,company.planned,planned);
  check(t,company.sample,steered);
  samples++;
}
const held=company.people.filter(p=>p.at.length===1).map(p=>[p.id,p.room,p.blocked]);
console.log({samples,planned,steered,held,outcomes:company.outcomes});
console.table(Array.from(company.boats,([boat,seats])=>({
  boat,boarded:seats.length,estimated:seats.filter(s=>s.person.evidence.startsWith('estimated')).length
})));
if(company.outcomes.missed||steered.close>=planned.close)process.exitCode=1;
