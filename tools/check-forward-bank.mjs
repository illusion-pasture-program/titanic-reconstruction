import {bankChecks,bankSources} from '../src/review/forwardBank.js';
import {macroReceipt,interpolate,previousGrid} from '../alignment/profile-datum.mjs';
import {writeFileSync,readFileSync} from 'node:fs';
import {levelZ} from '../src/ship/structures.js';
const {workspaceStore}=await import('../alignment/alignment-store.mjs');
const {approvedStairs}=await import('../alignment/stair-source.mjs');
const {approvedAft}=await import('../alignment/aft-source.mjs');
const {approvedFire}=await import('../alignment/fire-source.mjs');
const {approvedStructures}=await import('../alignment/structure-source.mjs');
const {fullAlignment}=await import('../alignment/published-junctions.mjs');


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



const old=previousGrid('profile',readFileSync(macroReceipt.previous.grids.profile.path));
const flights=live.structures.find(u=>u.id==='forward-third').flights;
const hatches=live.structures.find(u=>u.id==='forward-hatches').cuts.filter(u=>u.key==='h2');
const axes={};
function measure([sheet,,,,,{trace,flight}]){
  const {d}=bankSources[sheet],plan=state.plans[d],side=d==='profile';
  const level=d==='nara-c'?'C':d;
  if(!side){
    const {scale,skew,centre,stations}=fits[d];
    if(stations.some(row=>/stairs|No. 2 hatch/i.test(row[2])))throw Error('Dependent fit on '+d);
    axes[d]={scale,skew,centre,stations};
  }
  const points=trace.map(([u,v])=>{
    const paper=metres(plan,[u,v]),grid=live.reconciliation[d];
    const earlier=meshMap(side?old:grid,...paper);
    let x,y,z;
    if(side){
      const {stations,keel,scale}=macroReceipt.calibrated.profile;
      x=interpolate(stations,u);z=(interpolate(keel,u)-v)/scale;y=0;
      const now=meshMap(grid,...paper);
      if(Math.hypot(now[0]-x,now[1]-z)>.03)throw Error('Profile disagreement');
    }else{
      [x,y]=project(fits[d],[u,v]);z=levelZ(level,x);
    }
    if(![x,y,z,...earlier].every(Number.isFinite))throw Error('Unprojectable '+sheet);
    return {earlier,xyz:[x,y,z]};
  });
  return {d,flight,level,points};
}
const data=Object.fromEntries(bankChecks.map(q=>[q.id,q.panels.map(measure)]));
const x=(k,i)=>data[k][i].points[1].xyz[0];
const comparisons=['nara-c','C','F','G'].map((d,j)=>{
  const i=j%2,upper=j<2;
  const rim=x(upper?'rim':'lowerRim',i),start=x(upper?'entry':'near',i);
  const f=flights.find(a=>a.key===(upper?'DS':d+'S'));
  return {d,rim,start,gap:start-rim,modelGap:f.a-hatches[0].b,offset:start-f.a,
    ...(!upper?{length:x('far',i)-start,width:data.far[i].points[0].xyz[1]-data.far[i].points[2].xyz[1]}:{})};
});
for(const [id,pair] of Object.entries(data))console.log(id,pair.map(({points})=>{
  const {earlier,xyz}=points[1];return earlier.map(x=>x.toFixed(2)).join(',')+' -> '+xyz.map(x=>x.toFixed(2)).join(',');
}).join(' / '));
console.table(comparisons);
const path='data/evidence/forward-bank.json';
const content=JSON.stringify({revision:state.revision,axes,data,flights,hatches,comparisons},(_,v)=>typeof v==='number'?+v.toFixed(5):v,2)+'\n';
if(process.argv.includes('--write'))writeFileSync(path,content);
else if(readFileSync(path,'utf8').replace(/\r\n/g,'\n')!==content)throw Error('Recheck forward bank readings');
