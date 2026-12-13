import {hatchChecks,hatchSources} from '../src/review/hatchLimits.js';
import {writeFileSync,readFileSync} from 'node:fs';
import {levelZ,bulkhead} from '../src/ship/structures.js';
import {schemaFor} from '../src/ship/structureModel.js';
const {workspaceStore}=await import('../alignment/alignment-store.mjs');
const {approvedStairs}=await import('../alignment/stair-source.mjs');
const {approvedAft}=await import('../alignment/aft-source.mjs');
const {approvedFire}=await import('../alignment/fire-source.mjs');
const {approvedStructures}=await import('../alignment/structure-source.mjs');
const {fullAlignment}=await import('../alignment/published-bank.mjs');


const root=process.cwd();
let state;
await workspaceStore(root,null,{historical:false})({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
const {fitDeck,project}=await import('../alignment/deck-fit.mjs');
const {metres}=await import('../alignment/network.mjs');
const {meshMap}=await import('../alignment/registration.mjs');
const decks=Object.keys(state.plans).filter(d=>state.plans[d].plane==='deck');
const fits=Object.fromEntries(decks.map(d=>[d,fitDeck(state,d)]));

const accepted=approvedStructures(root);
const live=fullAlignment(state,...[approvedStairs,approvedAft,approvedFire].map(f=>f(root)?.edits),
  Object.fromEntries(Object.entries(accepted).map(([k,r])=>[k,r.edits])));



const wing=live.structures.find(m=>m.id==='wing-hatches');
const h5=live.consensus['No. 5 hatch'];
const axes={},references={};
for(const d of Object.keys(hatchSources)){
  const {scale,skew,centre,stations}=fits[d];
  if(stations.some(row=>/No. [45] hatch/i.test(row[2])))throw Error('Dependent fit on '+d);
  axes[d]={scale,skew,centre,stations};
  const level=d.startsWith('nara-')?d.at(-1).toUpperCase():d;
  const rows=Object.fromEntries(['port','starboard'].map(key=>{
    const {a,b,lo,hi}=wing.cuts.find(r=>r.key===key&&r.d===(level==='orlop'?'G':level));
    return [key,{a,b,lo,hi,z:levelZ(level,(a+b)/2)}];
  }));
  const [a,b]=h5.x,[lo,hi]=h5.y;
  references[d]={...rows,h5:{a,b,lo,hi,z:levelZ(level,(a+b)/2)}};
}

function measure([d,,,,,{trace,side}]){
  const plan=state.plans[d],reference=references[d][side];
  const points=trace.map(p=>{
    const earlier=meshMap(live.reconciliation[d],...metres(plan,p));
    const [x,y]=project(fits[d],p);
    if(![x,y,reference.z,...earlier].every(Number.isFinite))throw Error('Unprojectable '+d);
    return {earlier,xyz:[x,y,reference.z]};
  });
  return {d,side,points};
}
const data=Object.fromEntries(hatchChecks.map(q=>[q.id,q.panels.map(measure)]));
const log=Object.entries(data).map(([id,pair])=>[id,...pair.map(({points})=>{
  const {earlier,xyz}=points[1];return earlier.map(x=>x.toFixed(2)).join(',')+' -> '+xyz.slice(0,2).map(x=>x.toFixed(2)).join(',');
})]);
console.table(log);
const levels={O:bulkhead('O').x,N:bulkhead('N').x};
const access=schemaFor('aft-hatches').defaults.bottom;
const path='data/evidence/hatch-limits.json';
const content=JSON.stringify({revision:state.revision,axes,data,references,levels,access},(_,v)=>typeof v==='number'?+v.toFixed(6):v,2)+'\n';
if(process.argv.includes('--write'))writeFileSync(path,content);
else if(readFileSync(path,'utf8').replace(/\r\n/g,'\n')!==content)throw Error('Check the hatch evidence');
