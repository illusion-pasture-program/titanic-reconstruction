import {electricChecks} from '../src/review/electricBay.js';
import {currentFrame} from '../alignment/published-tunnels.mjs';
import {acceptedSection} from '../src/ship/acceptedWallM.js';
import {writeFileSync} from 'node:fs';
import {macroReceipt,interpolate} from '../alignment/profile-datum.mjs';
import {levelZ,tankTopZ,tankTopHalfBreadth} from '../src/ship/structures.js';

const {readFileSync}=await import('node:fs');
const {workspaceStore}=await import('../alignment/alignment-store.mjs');
const {approvedStairs}=await import('../alignment/stair-source.mjs');
const {approvedAft}=await import('../alignment/aft-source.mjs');
const {approvedFire}=await import('../alignment/fire-source.mjs');
const {approvedStructures}=await import('../alignment/structure-source.mjs');
const {fullAlignment}=await import('../alignment/published-tunnels.mjs');


const root=process.cwd();
let state;
await workspaceStore(root,null,{historical:false})({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
const {fitDeck,project}=await import('../alignment/deck-fit.mjs');
const {metres}=await import('../alignment/network.mjs');
const {meshMap}=await import('../alignment/registration.mjs');
const decks=['tankTop'];
const fits=Object.fromEntries(decks.map(d=>[d,fitDeck(state,d)]));

const accepted=approvedStructures(root);
const live=fullAlignment(state,...[approvedStairs,approvedAft,approvedFire].map(f=>f(root)?.edits),
  Object.fromEntries(Object.entries(accepted).map(([k,r])=>[k,r.edits])));



const N=currentFrame.station('N'),M=currentFrame.station('M');
const {scale,skew,centre,stations}=fits.tankTop;
if(stations.some(r=>/tank|dynamo|electric|bulkhead M/i.test(r[2])))throw Error('Dependent plan control');
const axes={tankTop:{scale,skew,centre,stations}};
const wall=acceptedSection();
const bay={N,M,outer:M+wall.dx,shelf:wall.bottom,top:wall.top,z:tankTopZ(N),G:levelZ('G',M)};
// Print p.108 gives the approximate length. Anchor to N and test which
// face on the drawing best explains the 63 ft span. Never use tank T's.
const length=63*.3048;
const scales={inner:(3409-624)/length,outer:(3535-624)/length};
const line=(x,a,b,c,d)=>b+(x-a)*(d-b)/(c-a);
function figure(plane,u,v,k){
  if(plane==='section')return [(u-1997)/k,0,bay.z+(line(u,1360,4856,2600,4846)-v)/k];
  const x=N+(u-624)/k;
  return plane==='plan'?[x,(line(u,955,3075,3120,3053)-v)/k,bay.z]:
    [x,0,bay.z+(line(u,1100,1676,3350,1662)-v)/k];
}
function measure([d,,,,,{trace}],q){
  const points=trace.map(([u,v])=>{
    if(d==='fig')return {xyz:figure(q.plane,u,v,scales.inner),alt:figure(q.plane,u,v,scales.outer)};
    const earlier=meshMap(live.reconciliation[d],...metres(state.plans[d],[u,v]));
    let xyz,overhang;
    if(d==='profile'){
      const {stations,keel,scale}=macroReceipt.calibrated[d];
      xyz=[interpolate(stations,u),0,(interpolate(keel,u)-v)/scale];
      if(Math.hypot(earlier[0]-xyz[0],earlier[1]-xyz[2])>.03)throw Error('Profile mismatch');
    }else{
      const [x,y]=project(fits[d],[u,v]);
      // A plan view also shows the upper reaches of the wing tanks.
      // Draw comparison ink in one plane and retain excess over floor breadth.
      overhang=Math.max(0,Math.abs(y)-tankTopHalfBreadth(x));
      xyz=[x,y,bay.z];
    }
    if(![...xyz,...earlier].every(Number.isFinite))throw Error('Off sheet or outside shell '+q.id);
    return {xyz,alt:xyz,earlier,overhang};
  });
  return {d,points};
}
const data=Object.fromEntries(electricChecks.map(q=>[q.id,q.panels.map(p=>measure(p,q))]));
const pairs=['dividerA','dividerB'];
const validation=pairs.map(id=>{
  const [a,b]=data[id].map(p=>p.points[1]);
  return {id,inner:b.xyz[0]-a.xyz[0],outer:b.alt[0]-a.xyz[0]};
});
// General-plan outlines alone define the four envelope comparisons.
// Preserve the original traces and distinguish them from the machinery itself.
const footprints=[
  [[2207,4796],[2230,4787],[2305,4787],[2342,4799],[2437,4799],[2439,4872],[2341,4873],[2299,4888],[2228,4888],[2208,4874]],
  [[2212,5029],[2235,5011],[2306,5011],[2340,5021],[2441,5021],[2443,5096],[2342,5097],[2307,5112],[2253,5111],[2213,5103]],
  [[2546,4796],[2652,4795],[2671,4783],[2747,4783],[2767,4803],[2767,4854],[2736,4882],[2673,4882],[2646,4871],[2546,4871]],
  [[2548,5018],[2650,5017],[2675,5004],[2752,5004],[2770,5019],[2771,5081],[2751,5106],[2678,5106],[2649,5093],[2549,5093]]
].map((pixels,i)=>({number:[3,2,4,1][i],pixels,outline:pixels.map(p=>project(fits.tankTop,p))}));
const output={revision:state.revision,axes,data,bay,scales,validation,footprints};
console.table(Object.entries(data).map(([id,pair])=>[id,...pair.map(({points})=>points[1].xyz.map(v=>v.toFixed(2)).join(','))]));
console.log(validation);
const path='data/evidence/electric-bay.json';
const content=JSON.stringify(output,(_,v)=>typeof v==='number'?+v.toFixed(6):v,2)+'\n';
if(process.argv.includes('--write'))writeFileSync(path,content);
else if(readFileSync(path,'utf8').replace(/\r\n/g,'\n')!==content)throw Error('Check electric bay measurements');
