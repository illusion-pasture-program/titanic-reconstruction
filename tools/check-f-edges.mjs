import {writeFileSync} from 'node:fs';
import {edgeChecks} from '../src/review/fEdges.js';
import {previousGrid,macroReceipt,interpolate} from '../alignment/profile-datum.mjs';
import {levelZ} from '../src/ship/structures.js';
import {floorDrop} from '../alignment/live-alignment.mjs';
const {readFileSync}=await import('node:fs');
const {workspaceStore}=await import('../alignment/alignment-store.mjs');
const {approvedStairs}=await import('../alignment/stair-source.mjs');
const {approvedAft}=await import('../alignment/aft-source.mjs');
const {approvedFire}=await import('../alignment/fire-source.mjs');
const {approvedStructures}=await import('../alignment/structure-source.mjs');
const {fullAlignment}=await import('../alignment/live-alignment.mjs');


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


const old=Object.fromEntries(['profile','profileIII'].map(d=>[d,previousGrid(d,readFileSync(macroReceipt.previous.grids[d].path))]));
const unit=live.units.find(u=>u.core==='grand');
const rises=unit.rises.filter(r=>['D','E','F'].includes(r.d));
const lower=rises.at(-1);
function measure([d,,,,,{trace}],plan){
  const sheet=state.plans[d],grid=live.reconciliation[d];
  const points=trace.map(([u,v])=>{
    const a=metres(sheet,[u,v]),earlier=meshMap(old[d]??grid,...a);
    let x,y,z;
    if(plan){
      [x,y]=project(fits[d],[u,v]);
      z=levelZ(d,x)-(d==='F'?floorDrop:0);
    }else{
      const {stations,keel,scale}=macroReceipt.calibrated[d];
      x=interpolate(stations,u);z=(interpolate(keel,u)-v)/scale;y=0;
      const now=meshMap(grid,...a);
      if(Math.hypot(now[0]-x,now[1]-z)>.03)throw Error('Profile disagreement '+d);
    }
    if(![x,y,z,...earlier].every(Number.isFinite))throw Error('Unprojectable '+d);
    return {earlier,xyz:[x,y,z]};
  });
  return {d,points};
}
const data=Object.fromEntries(edgeChecks.map(q=>[q.id,q.panels.map(p=>measure(p,q.plan))]));
const at=(id,i,j=1)=>data[id][i].points[j].xyz[0];
const spans=['g','e'].map(prefix=>[0,1].map(i=>{
  const left=at(prefix+'Left',i),right=at(prefix+'Right',i),mid=at(prefix+'Left',i,2);
  if(!(left<mid&&mid<right))throw Error(prefix+' / roof / X reversed');
  return {left,right,mid,low:prefix==='g'?right-mid:mid-left,high:prefix==='g'?mid-left:right-mid};
}));
const stair={turn:unit.turn,end:unit.end,foot:lower.foot,bottom:lower.bottom,landing:lower.z,top:lower.topZ,
  width:unit.end-unit.turn,profileWidth:at('foreGap',0)-at('aftGap',0),
  rises:rises.map(r=>({d:r.d,z:r.z,landing:r.landing,flights:r.flights.map(f=>f.treads.map(t=>({z:t.z,p:[t.front[0],t.front.at(-1),t.back.at(-1),t.back[0]]})))}))};
const axes=Object.fromEntries(['D','E','F'].map(d=>{
  const {scale,skew,stations,centre}=fits[d];
  return [d,{scale,skew,stations,centre}];
}));
// Native Plate IV. The outer wall is the local reference, so a shift of
// the whole sheet cannot decide between the two candidates. The two rows
// follow separate horizontal partitions rather than the ship centreline.
// Columns are scan row, lift-side edge, far wall, optional stair-side edge.
const dividers={
  B:[[943,7106.5,7190],[1026,7106,7190]],
  C:[[2259.5,7089,7173.5,7082],[2335,7089,7173,7082]],
  D:[[3465,7078.5,7166],[3541,7079,7167]],
  E:[[4762.5,6933,7021.5,6924.5],[4840.5,6933,7021.5,6925]]
};
const lift={};
for(const [d,rows] of Object.entries(dividers)){
  if(fits[d].stations.some(p=>/elevator|lift|grand/i.test(p[2])))throw Error('Lift used as control on '+d);
  const map=([u,v])=>{
    const [x,y]=project(fits[d],[u,v]);
    const [prior]=meshMap(live.reconciliation[d],...metres(state.plans[d],[u,v]));
    return {u,v,x,y,prior,z:levelZ(d,x)};
  };
  lift[d]=rows.map(([v,u,other,alt])=>({
    near:map([u,v]),far:map([other,v]),...(alt?{alternative:map([alt,v])}:{})
  }));
}
const output={revision:state.revision,stair,spans,data,axes,lift};
for(const [k,panels] of Object.entries(data))console.log(k,panels.map(({points})=>{
  const {earlier,xyz}=points[1];
  return [...earlier,...xyz].map(x=>x.toFixed(2)).join(' ');
}).join(' / '));
console.log('High and low spans',spans.flat().map(s=>[s.high,s.low].map(v=>v.toFixed(2))));
const path='data/evidence/f-edges.json';
const content=JSON.stringify(output,(_,v)=>typeof v==='number'?+v.toFixed(5):v,2)+'\n';
if(process.argv.includes('--write'))writeFileSync(path,content);
else if(readFileSync(path,'utf8').replace(/\r\n/g,'\n')!==content)throw Error('F measurements changed');
