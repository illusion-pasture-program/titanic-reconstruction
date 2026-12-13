import {flatZ,isFlat} from '../src/ship/structures.js';
import {macroFrame} from '../src/ship/relativeLayout.js';
import {SHIP} from '../src/ship/shipDef.js';
import {previousDeckZ as deckZ,deckZ as proposedZ} from '../src/ship/hull.js';
import {metres,scan} from './network.mjs';
import {registerSheet,meshMap} from './registration.mjs';

export const profiles=['profile','profileIII'];
const mean=arr=>arr.reduce((a,b)=>a+b,0)/arr.length;
import {interpolate} from './profile-datum.mjs';
const median=values=>{
  const sorted=values.slice().sort((a,b)=>a-b),n=sorted.length;
  return (sorted[(n-1)>>1]+sorted[n>>1])/2;
};
const station=id=>SHIP.bulkheads.find(b=>b.id===id).x;
export {proposedZ};
export const previousFrame=()=>macroFrame({level:(deck,x)=>{
  if(!isFlat(deck))return deckZ(deck,x);
  const flat=SHIP.flats.find(f=>f.deck===deck&&station(f.from)<=x&&station(f.to)>=x);
  return flat?.belowG!==undefined?deckZ('G',x)-flat.belowG:flatZ(deck,x);
}});
export function proposedLevel(deck,x){
  if(!isFlat(deck))return proposedZ(deck,x);
  const flat=SHIP.flats.find(f=>f.deck===deck&&station(f.from)<=x&&station(f.to)>=x);
  return flat?.belowG!==undefined?proposedZ('G',x)-flat.belowG:flatZ(deck,x);
}
export const proposalFrame=()=>macroFrame({level:proposedLevel});
export const stages=[
  {id:'datum',label:'Keel & scale',x:105,deck:'keel',range:54,question:'Does the teal guide follow the bottom edge of the boxes in both drawings?'},
  {id:'aft',label:'Aft rise',x:35,deck:'G',range:29,question:'Which line follows G deck more closely near the stern?'},
  {id:'bow',label:'Forward rise',x:214,deck:'D',range:37,question:'Which line follows D deck more closely near the bow?'},
  {id:'step',label:'F level',x:165,deck:'F',range:50,question:'Does the black line drop below the teal F deck guide in both drawings?'}
];
export function stationFit(state,d){
  const marks=state.observations.filter(o=>o.deck===d&&!o.hold&&!o.pendingMirror);
  const keel=marks.find(o=>o.feature==='keel line')?.points.slice().sort((a,b)=>a[0]-b[0]);
  const stations=marks.filter(o=>o.anchor?.axis===0&&/^(bulkhead [A-P]|(aft|forward) perpendicular)$/.test(o.feature))
    .map(o=>[mean(o.points.map(p=>p[0])),o.anchor.value,o.feature]).sort((a,b)=>a[0]-b[0]);
  if(!keel||keel.length<2||stations.length<4)throw Error('Missing macro controls for '+d);
  for(const rows of [keel,stations])for(let i=1;i<rows.length;i++){
    if(!(rows[i][0]>rows[i-1][0])||(rows===stations&&!(rows[i][1]>rows[i-1][1])))throw Error('Reversed or duplicate axis on '+d);
  }
  const x=u=>interpolate(stations,u),zero=u=>interpolate(keel,u);
  const mid=marks.filter(o=>o.feature.endsWith(' deck, amidships')).map(o=>{
    const deck=o.feature.split(' ')[0];
    const ratios=o.points.map(([u,v])=>(zero(u)-v)/deckZ(deck,x(u)));
    return {deck,scale:mean(ratios),pixels:o.points};
  });
  if(mid.length<4||mid.some(r=>!(r.scale>0)))throw Error('Missing amidships levels on '+d);
  // Each deck votes once. Neither the ends nor the review ties set scale.
  const scale=median(mid.map(r=>r.scale));
  const project=([u,v])=>[x(u),(zero(u)-v)/scale];
  const invert=([station,z])=>{
    const u=interpolate(stations.map(([a,b])=>[b,a]),station);
    return [u,zero(u)-z*scale];
  };
  const loo=stations.slice(1,-1).map(([u,s,id],i)=>({id,delta:interpolate(stations.filter((_,j)=>j!==i+1),u)-s}));
  return {mid,keel,stations,scale,project,invert,loo};
}

export function profileGrid(state,d,fit=stationFit(state,d)){
  const plan=state.plans[d];
  return registerSheet(plan,(x,y)=>fit.project(scan(plan,[x,y])),[],{independent:true});
}

export function checkProfiles(state,d,source,live){
  const fit=stationFit(state,d),grid=profileGrid(state,d,fit),plan=state.plans[d];
  const {origin,pitch,rows}=source[d],points=[];
  function sample(group,deck,pixel,nominal){
    const [x,z]=fit.project(pixel);
    const target=deckZ(deck,x);
    const [ox,oz]=meshMap(live,...metres(plan,pixel));
    const candidate=proposedZ(deck,x);
    const context=group==='strip'&&d==='profile'&&(
      (nominal===235&&deck==='C')?'Raised hatch outline':
      ((nominal===150||nominal===185)&&deck==='D')?'Uptake junction':'');
    const step=deck==='F'&&x>station('G')&&x<station('E');
    points.push({candidate,gap:z-candidate,context:context||(step?'Bunker step':''),group,deck,pixel,nominal,x,z,target,delta:z-target,prior:oz-deckZ(deck,ox),ox,oz});
  }
  for(const [nominal,...strokes] of rows){
    strokes.forEach((v,i)=>{
      if(v!=null)sample('strip',source.order[i],[Math.round(origin+nominal*pitch),v],nominal);
    });
  }
  for(const [nominal,...strokes] of source[d].verify){
    strokes.forEach((v,i)=>{
      if(v!=null)sample('verify',source.verifyOrder[i],[Math.round(origin+nominal*pitch),v],nominal);
    });
  }
  for(const {deck,pixels} of fit.mid)for(const p of pixels)sample('scale',deck,p);
  const names={forecastle:'B',poop:'B',shelter:'C',saloon:'D',upper:'E',middle:'F',lower:'G'};
  for(const o of state.observations.filter(o=>o.deck===d&&!o.hold)){
    if(o.feature==='tank top, boiler rooms')for(const p of o.points)sample('tank','tankTop',p);
    if(/deck, at the (bow|stern)$/.test(o.feature)&&!o.feature.includes('orlop')){
      for(const p of o.points)sample('ends',names[o.feature.split(' ')[0]],p);
    }
  }
  return {fit,grid,points};
}
export function stats(points,field='delta'){
  const errors=points.map(p=>Math.abs(p[field])).sort((a,b)=>a-b);
  if(!errors.length)return null;
  return {n:errors.length,median:median(errors),p90:errors[Math.ceil(.9*errors.length)-1],max:errors.at(-1),mean:mean(errors)};
}
