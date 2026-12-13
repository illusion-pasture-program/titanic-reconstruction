import {structureModel} from '../src/ship/structureModel.js';
import {reviews} from '../src/ship/structureReviews.js';
import {writeFileSync} from 'node:fs';
import {tunnelChecks} from '../src/review/tunnelLimits.js';
import {previousGrid,macroReceipt,interpolate} from '../alignment/profile-datum.mjs';
import {levelZ,tankTopZ} from '../src/ship/structures.js';

const {readFileSync}=await import('node:fs');
const {workspaceStore}=await import('../alignment/alignment-store.mjs');
const {approvedStairs}=await import('../alignment/stair-source.mjs');
const {approvedAft}=await import('../alignment/aft-source.mjs');
const {approvedFire}=await import('../alignment/fire-source.mjs');
const {approvedStructures}=await import('../alignment/structure-source.mjs');
const {fullAlignment}=await import('../alignment/published-hatches.mjs');


const root=process.cwd();
let state;
await workspaceStore(root,null,{historical:false})({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
const {fitDeck,project}=await import('../alignment/deck-fit.mjs');
const {metres}=await import('../alignment/network.mjs');
const {meshMap}=await import('../alignment/registration.mjs');
const decks=['tankTop','orlop'];
const fits=Object.fromEntries(decks.map(d=>[d,fitDeck(state,d)]));

const accepted=approvedStructures(root);
const live=fullAlignment(state,...[approvedStairs,approvedAft,approvedFire].map(f=>f(root)?.edits),
  Object.fromEntries(Object.entries(accepted).map(([k,r])=>[k,r.edits])));


const old=Object.fromEntries(['profile','profileIII'].map(d=>[d,previousGrid(d,readFileSync(macroReceipt.previous.grids[d].path))]));

const axes={};
function measure([key,,,,,{trace}],plan){
  const d=key,sheet=state.plans[d],grid=live.reconciliation[d];
  if(plan){
    const {scale,skew,centre,stations}=fits[d];
    if(stations.some(row=>/tunnel|closure/i.test(row[2])))throw Error('Tunnel-derived control on '+d);
    axes[d]={scale,skew,centre,stations};
  }
  const points=trace.map(([u,v])=>{
    const a=metres(sheet,[u,v]),earlier=meshMap(old[d]??grid,...a);
    let x,y,z;
    if(plan){
      [x,y]=project(fits[d],[u,v]);z=d==='tankTop'?tankTopZ(x,y):levelZ('orlop',x);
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

const data=Object.fromEntries(tunnelChecks.map(q=>[q.id,q.panels.map(p=>measure(p,q.plan))]));
const model=structureModel({},'stern-tunnels');
const roof=model.lines.find(l=>l.d==='profile'&&l.key==='step').points;
const {divisions}=model;
const sections=reviews['stern-tunnels'];
// Compare both NARA edges against Plate III, using the local keel on
// each print. Intermediate dashes are withheld from the end-to-end line.
const height=(d,[u,v])=>{
  const {keel,scale,stations}=macroReceipt.calibrated[d];
  return [interpolate(stations,u),(interpolate(keel,u)-v)/scale];
};
const profile=(d,rows)=>rows.map(p=>height(d,p));
const upper=profile('profile',[[2725,3659],[2780,3660.5],[2820,3661.5],[2860,3662],[2920,3662.5],[3140,3665],[3240,3664.5],[3280,3666],[3330,3666],[3350,3666.5]]);
const [aft,lower]=sections.traces.profile.map(t=>profile('profile',t));
const [aftIII,forwardIII]=sections.traces.profileIII.map(t=>profile('profileIII',t));
const delta=(series,other)=>series.filter(([x])=>x>=other[0][0]&&x<=other.at(-1)[0])
  .map(([x,z])=>Math.abs(z-interpolate(other,x)));
const avg=v=>v.reduce((a,b)=>a+b,0)/v.length;
const stats={upper:avg(delta(forwardIII,upper)),lower:avg(delta(forwardIII,lower)),
  aft:avg(delta(aftIII,aft)),drop:upper[0][1]-upper.at(-1)[1],dropIII:forwardIII[0][1]-forwardIII.at(-1)[1]};
const ends=t=>[t[0],t.at(-1)];
const checkRun=t=>Math.max(...delta(t,ends(t)));
stats.bend=Math.max(...[aft,lower,upper,aftIII,forwardIII].map(checkRun));
const lines=model.lines.filter(l=>l.key!=='step'||l.d==='profile');
const output={revision:state.revision,axes,data,lines,roof,divisions,upper,lower,aft,aftIII,forwardIII,stats};
console.table(Object.entries(data).map(([id,pair])=>[id,...pair.map(({points})=>{
  const {earlier,xyz}=points[1];return earlier.map(v=>v.toFixed(2)).join(',')+' -> '+xyz.map(v=>v.toFixed(2)).join(',');
})]));
console.log(stats);
const path='data/evidence/tunnel-limits.json';
const content=JSON.stringify(output,(_,v)=>typeof v==='number'?+v.toFixed(6):v,2)+'\n';
if(process.argv.includes('--write'))writeFileSync(path,content);
else if(readFileSync(path,'utf8').replace(/\r\n/g,'\n')!==content)throw Error('Check the tunnel evidence');
