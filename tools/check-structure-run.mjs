import {writeFileSync} from 'node:fs';
import {runChecks} from '../src/review/structureRun.js';
import {previousGrid,macroReceipt,interpolate} from '../alignment/profile-datum.mjs';
import {levelZ} from '../src/ship/structures.js';
import {acceptedSection} from '../src/ship/acceptedWallM.js';
const {readFileSync}=await import('node:fs');
const {workspaceStore}=await import('../alignment/alignment-store.mjs');
const {approvedStairs}=await import('../alignment/stair-source.mjs');
const {approvedAft}=await import('../alignment/aft-source.mjs');
const {approvedFire}=await import('../alignment/fire-source.mjs');
const {approvedStructures}=await import('../alignment/structure-source.mjs');
const {fullAlignment}=await import('../alignment/structure-master.mjs');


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
function measure([key,label,u,v,span,{trace}],group){
  const d=key==='g'?'G':key==='o'?'orlop':key.endsWith('III')?'profileIII':'profile';
  const deck=group===0?d:group===1?'orlop':group===2||label.endsWith(' F')?'F':'G';
  const grid=live.reconciliation[d],plan=state.plans[d];
  const read=p=>{
    const a=metres(plan,p),earlier=meshMap(old[d]??grid,...a);
    let x,y,z;
    if(group===0){[x,y]=project(fits[d],p);z=d==='orlop'?acceptedSection().bottom:levelZ(d,x);}
    else{
      const {stations,keel,scale}=macroReceipt.calibrated[d];
      x=interpolate(stations,p[0]);z=(interpolate(keel,p[0])-p[1])/scale;y=0;
      const now=meshMap(grid,...a);
      if(Math.hypot(now[0]-x,now[1]-z)>.03)throw Error('Profile difference >3 cm '+p);
    }
    if(![x,y,z,...earlier].every(Number.isFinite))throw Error('Unprojectable '+p);
    return {earlier,xyz:[x,y,z],nominal:levelZ(deck,x)};
  };
  return {deck,points:trace.map(read)};
}
const data=Object.fromEntries(runChecks.map(q=>[q.id,q.panels.map(p=>measure(p,q.group))]));
for(const [id,panels] of Object.entries(data))console.log(id,panels.map(r=>r.points.map(({earlier,xyz})=>[...earlier,...(xyz[1]!==0?xyz.slice(0,2):[xyz[0],xyz[2]])].map(v=>v.toFixed(2)).join(' ')).join(' | ')).join(' / '));
const path='data/evidence/structure-run.json';
const content=JSON.stringify({revision:state.revision,data},(_,v)=>typeof v==='number'?+v.toFixed(5):v,2)+'\n';
if(process.argv.includes('--write'))writeFileSync(path,content);
else if(readFileSync(path,'utf8').replace(/\r\n/g,'\n')!==content)throw Error('Measurements changed. Check the source.');
