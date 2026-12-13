import {writeFileSync} from 'node:fs';
import {junctionChecks,junctionSources} from '../src/review/stairJunctions.js';
import {previousGrid,macroReceipt,interpolate} from '../alignment/profile-datum.mjs';
import {levelZ} from '../src/ship/structures.js';

const {readFileSync}=await import('node:fs');
const {workspaceStore}=await import('../alignment/alignment-store.mjs');
const {approvedStairs}=await import('../alignment/stair-source.mjs');
const {approvedAft}=await import('../alignment/aft-source.mjs');
const {approvedFire}=await import('../alignment/fire-source.mjs');
const {approvedStructures}=await import('../alignment/structure-source.mjs');
const {fullAlignment}=await import('../alignment/published-edges.mjs');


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

const axes={};
function measure([key,,,,,{trace,level}],plan){
  const {d}=junctionSources[key],sheet=state.plans[d],grid=live.reconciliation[d];
  if(plan){
    const {scale,skew,centre,stations}=fits[d];
    if(stations.some(row=>/stairs|lift|elevator/i.test(row[2])))throw Error('Stair-derived control on '+d);
    axes[d]={scale,skew,centre,stations};
  }
  const points=trace.map(([u,v])=>{
    const a=metres(sheet,[u,v]),earlier=meshMap(old[d]??grid,...a);
    let x,y,z;
    if(plan){
      [x,y]=project(fits[d],[u,v]);z=levelZ(level,x);
    }else{
      const {stations,keel,scale}=macroReceipt.calibrated.profile;
      x=interpolate(stations,u);z=(interpolate(keel,u)-v)/scale;y=0;
      const now=meshMap(grid,...a);
      if(Math.hypot(now[0]-x,now[1]-z)>.03)throw Error('Profile disagreement '+d);
    }
    if(![x,y,z,...earlier].every(Number.isFinite))throw Error('Unprojectable '+d);
    return {earlier,xyz:[x,y,z]};
  });
  return {d,level,points};
}
const data=Object.fromEntries(junctionChecks.map(q=>[q.id,q.panels.map(p=>measure(p,q.plan))]));
const stairs={};
for(const {core,turn,foot,end,rises} of live.units.filter(u=>['aftGrand','second'].includes(u.core))){
  stairs[core]={turn,foot,end,rises:rises.map(r=>({d:r.d,top:r.top,z:r.z,landing:r.landing,
    flights:r.flights.map(f=>f.treads.map(t=>({z:t.z,front:t.front,back:t.back})))}))};
}
const x=(k,j)=>data[k][j].points[1].xyz[0];
const comparisons=[0,1].map(i=>({
  landingDepth:x('landingEnd',i)-x('liftFront',i),
  shortFlight:x('firstBar',i)-x('landingEnd',i),
  profileLanding:data.landing[i].points[2].xyz[0]-x('landing',i),
  profileTurnMiss:x('turn',i)-stairs.aftGrand.turn,
  profileStation:x('boundary',i),profileWidth:x('boundary',i)-x('turn',i)
}));
for(const [key,pair] of Object.entries(data))console.log(key,pair.map(({points})=>{
  const {xyz,earlier}=points[1];return [earlier[0],xyz[0]].map(x=>x.toFixed(2)).join(' -> ');
}).join(' / '));
console.log('Live',Object.entries(stairs).map(([k,{foot,turn,end}])=>[k,foot,turn,end]),comparisons);
const path='data/evidence/stair-junctions.json';
const content=JSON.stringify({revision:state.revision,axes,comparisons,data,stairs},(_,v)=>typeof v==='number'?+v.toFixed(5):v,2)+'\n';
if(process.argv.includes('--write'))writeFileSync(path,content);
else if(readFileSync(path,'utf8').replace(/\r\n/g,'\n')!==content)throw Error('Recheck the stair junctions');
