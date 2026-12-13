import {fullAlignment as prior,currentFrame} from './published-tunnels.mjs';
export {currentFrame,accessName,accessLines,enclosureMark,hatchOpenings} from './published-tunnels.mjs';
import {acceptedSection} from '../src/ship/acceptedWallM.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';
import {tankTopZ,tankTopHalfBreadth} from '../src/ship/structures.js';
import {halfBreadth} from '../src/ship/hull.js';
import {electricChecks} from '../src/review/electricBay.js';
import survey from '../data/evidence/electric-bay.json' with {type:'json'};
import receipt from '../data/accepted/electric-bay.json' with {type:'json'};

if(receipt.status!=='approved'||receipt.approval?.unit!=='electric-bay'||
   receipt.approval.scope!==receipt.scope||receipt.approval.draftVersion+1!==receipt.version||
   receipt.revision!==survey.revision||receipt.approval.revision!==receipt.revision||
   !electricChecks.every(q=>receipt.confirmed.includes(q.id)))throw Error('Check electric room approval');

export const electricName='Electric engine room';
const path='N-M / electric engine room';
const xyz=(key,i,j=1)=>survey.data[key][i].points[j].xyz;
const mean=(a,b)=>(a+b)/2;
const bedRise=mean(xyz('beds',0)[2],xyz('beds',1)[2])-survey.bay.z;
const inner=mean(xyz('shoulder',0,2)[1],-xyz('lower',0)[1]);
const outer=mean(xyz('shoulder',0)[1],-xyz('lower',0,2)[1]);
const edge=mean(xyz('dividerA',0)[1],xyz('dividerB',0)[1]);
const fail=(part,axis,msg)=>{throw new LayoutConflict(path+'/'+part,axis,msg);};

// The two pairs belong to opposite ends of the bay. Preserve measured
// footprint sizes and offsets. Do not stretch the machinery with the bay.
export function electricRoom(frame=currentFrame){
  const N=frame.station('N'),M=frame.station('M');
  if(!(M>N))fail('bay','X','Bulkheads reversed');
  // sternFrame already terminates the local orlop at the accepted shelf.
  const section=acceptedSection({x:M,level:d=>frame.level(d,M),drop:0});
  const fore=M+section.dx,z=tankTopZ(M),shelf=section.bottom;
  const dividers=['dividerA','dividerB'].map((key,i)=>{
    const x=xyz(key,0)[0];
    return i?M+(x-survey.bay.M):N+(x-survey.bay.N);
  });
  if(!(N<dividers[0]&&dividers[0]<dividers[1]&&dividers[1]<fore))fail('tank divisions','X','Check bay length');
  if(!(inner>0&&inner<outer&&outer<edge&&edge<tankTopHalfBreadth(N)))fail('shoulders','Y','Outside available floor');
  if(!(z>0&&z+bedRise<shelf&&shelf<frame.level('G',M)))fail('beds','Z','No overhead clearance');
  const beds=survey.footprints.map(({number,outline})=>{
    const aft=number===2||number===3;
    const shift=aft?N-survey.bay.N:M-survey.bay.M;
    const ring=outline.map(([x,y])=>[x+shift,y]);
    const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]);
    const a=Math.min(...xs),b=Math.max(...xs),lo=Math.min(...ys),hi=Math.max(...ys);
    if(!(N<a&&a<b&&b<M))fail('set '+number,'X','Outside bulkheads');
    if(!(lo*hi>0&&lo>-edge&&hi<edge))fail('set '+number,'Y','Outside machinery space');
    const base=tankTopZ((a+b)/2,(lo+hi)/2);
    if(!Number.isFinite(base)||ring.some(([x,y])=>Math.abs(tankTopZ(x,y)-base)>.001))
      fail('set '+number,'Z','Check foundation support');
    return {number,aft,a,b,lo,hi,ring,base,top:base+bedRise};
  });
  if(Math.max(...beds.filter(b=>b.aft).map(b=>b.b))>=Math.min(...beds.filter(b=>!b.aft).map(b=>b.a)))
    fail('beds','X','Opposing foundations overlap');
  const boundary=[[fore,edge],[fore,outer],[M,inner],[M,-inner],[fore,-outer],[fore,-edge]];
  // Only the extent supported by the tank top is shown. The outer marks
  // are retained separately as plan readings, with no inferred wall height.
  const tanks=[1,-1].flatMap(s=>[
    [[N,s*edge],[fore,s*edge]],...dividers.map(x=>[[x,s*edge],[x,s*tankTopHalfBreadth(x)]])
  ]);
  return {N,M,fore,section,shelf,z,inner,outer,edge,boundary,dividers,tanks,beds,scope:receipt.scope};
}

export const liveRoom=electricRoom();
export function electricLines(room,d){
  if(!room)return [];
  if(d==='tankTop')return [{points:room.boundary},...room.tanks.map(points=>({points,reference:true})),
    ...room.beds.map(b=>({points:[...b.ring,b.ring[0]],number:b.number}))];
  if(['profile','profileIII'].includes(d))return room.beds.map(b=>({number:b.number,
    points:[[b.a,b.base],[b.a,b.top],[b.b,b.top],[b.b,b.base],[b.a,b.base]]}));
  return [];
}

// One M plate. The centre steps forward at the approved shelf. Between
// that shelf and F the gallery side follows the long orlop and G uprights.
// The extent out to the shell is inferred. The original narrow review
// slice stays available in its own historic comparison.
export function mCut(room,z){
  if(!Number.isFinite(z))return null;
  const {M,fore,shelf,section,inner,outer}=room;
  const x=z>=section.top?M:fore,w=halfBreadth(x,z);
  if(z<shelf)return [[x,w],[x,outer],[M,inner],[M,-inner],[x,-outer],[x,-w]];
  return [[x,w],[x,-w]];
}
export function mPanels(room,levels){
  const {M,fore,shelf,section,outer,inner}=room;
  const panels=[],zs=[...new Set([...levels,shelf,section.top])].sort((a,b)=>a-b);
  for(let j=1;j<zs.length;j++){
    const a=zs[j-1],b=zs[j],x=a>=section.top?M:fore;
    const row=z=>a<shelf?mCut(room,z===shelf?z-1e-9:z):[[x,halfBreadth(x,z)],[x,-halfBreadth(x,z)]];
    const bottom=row(a),top=row(b);
    for(let i=1;i<bottom.length;i++)panels.push([[...bottom[i-1],a],[...bottom[i],a],[...top[i],b],[...top[i-1],b]]);
  }
  panels.push([[M,-inner,shelf],[M,inner,shelf],[fore,outer,shelf],[fore,-outer,shelf]]);
  const a=halfBreadth(M,section.top),b=halfBreadth(fore,section.top);
  panels.push([[M,-a,section.top],[M,a,section.top],[fore,b,section.top],[fore,-b,section.top]]);
  return panels;
}
export function fullAlignment(...args){
  const result=prior(...args),prev=result.structuralReadings;
  if(!prev?.tunnelScope)return result;
  const traces=electricChecks.flatMap(q=>q.panels.map((p,i)=>{
    const {d,points}=survey.data[q.id][i];
    return {sheet:d==='fig'?'fig122-'+q.plane:d,id:'electric-bay.'+q.id,role:'electric room comparison',
      raw:p[5].trace,xyz:points.map(pt=>pt.xyz)};
  }));
  return {...result,structuralReadings:{...prev,electric:liveRoom,traces:[...prev.traces,...traces]}};
}
