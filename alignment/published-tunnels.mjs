import {fullAlignment as prior,accessLines as originalLines,hatchOpenings as originalCuts} from './published-hatches.mjs';
export {accessName,enclosureMark} from './published-hatches.mjs';
import {macroFrame,LayoutConflict} from '../src/ship/relativeLayout.js';
import {accessPreview} from '../src/ship/hatchAccess.js';
import {acceptedSection} from '../src/ship/acceptedWallM.js';
import {halfBreadth} from '../src/ship/hull.js';
import {tankTopZ} from '../src/ship/structures.js';
import {trialRoof} from '../src/review/tunnelView.js';
import {tunnelChecks} from '../src/review/tunnelLimits.js';
import survey from '../data/evidence/tunnel-limits.json' with {type:'json'};
import cargo from '../data/evidence/hatch-limits.json' with {type:'json'};
import receipt from '../data/accepted/tunnel-limits.json' with {type:'json'};

if(receipt.status!=='approved'||receipt.approval?.unit!=='tunnel-limits'||
   receipt.approval.scope!==receipt.scope||receipt.approval.draftVersion+1!==receipt.version||
   receipt.revision!==survey.revision||receipt.approval.revision!==receipt.revision||
   !tunnelChecks.every(q=>receipt.confirmed.includes(q.id)))throw Error('Check tunnel approval');

const path='P-O-N / stern tunnels',id='stern-tunnels';
const fail=(axis,msg)=>{throw new LayoutConflict(path,axis,msg);};
const surveyed=trialRoof(survey);
const at=(k,i)=>survey.data[k][i].points[1].xyz;
const span=k=>(at(k,0)[1]-at(k,1)[1])/2;
const fromP=x=>x-survey.roof[0][0];
const endOffset=fromP(at('cross',1)[0]);
const [tip,o,n]=['closure','throughO','throughN'].map(span);
const linear=([[a,z],[b,h]],x)=>z+(x-a)/(b-a)*(h-z);

// Each station retains its measured offset from the original parent level.
// Preserve separate aft and forward limits at O. N to M is a provisional
// connection between the approved N height and the switchboard return.
export function sternFrame(parent=macroFrame()){
  const [P,O,N,M]=['P','O','N','M'].map(parent.station);
  const start=P+fromP(surveyed[0][0]),end=P+endOffset;
  if(!(P<start&&start<end&&end<O&&O<N&&N<M))fail('X','Check cargo return, closure and bulkheads');
  const roof=[P,O,O,N].map((x,i)=>{
    const z=parent.level('orlop',i===2?x+1e-6:x);
    if(!Number.isFinite(z))fail('Z','Missing parent flat');
    return [i?x:start,z+surveyed[i][1]-survey.roof[i][1]];
  });
  const join=[M,acceptedSection({x:M,level:d=>parent.level(d,M)}).bottom];
  const runs=[roof.slice(0,2),roof.slice(2),[roof[3],join]];
  if(!(roof[1][1]<roof[2][1]))fail('Z','Step at O lost');
  for(const run of runs)for(const [x,z] of run){
    if(!(z>tankTopZ(x)&&z<parent.level('G',x)))fail('Z','Roof outside tank top to G');
  }
  function level(d,x){
    if(d!=='orlop'||x<P||x>M)return parent.level(d,x);
    if(x<start)return null;
    return linear(runs[x<=O?0:x<=N?1:2],x);
  }
  return {station:parent.station,level,runs,roof,end};
}
export const currentFrame=sternFrame();

export function buildTunnels(frame=currentFrame){
  const {runs,roof,end}=frame,[[start],[O],,[N]]=roof;
  const divisions=[],lines=[],skin=[];
  const draw=(d,key,points,type='outline')=>lines.push({d,key,points,type});
  draw('profile','step',roof);
  draw('profile','join',runs[2],'over');
  draw('profile','end',[[end,tankTopZ(end)],[end,frame.level('orlop',end)]]);
  draw('orlop','return',[[start,-halfBreadth(start,roof[0][1])],[start,halfBreadth(start,roof[0][1])]]);
  const stations=[[end,tip],[O,o],[N,n]];
  let gap=Infinity;
  for(const side of [1,-1]){
    draw('tankTop','fan',stations.map(([x,w])=>[x,side*w]));
    for(let j=0;j<2;j++){
      const [a,w]=stations[j],[b,h]=stations[j+1];
      for(let k=0;k<=60;k++){
        const x=a+(b-a)*k/60,y=w+(h-w)*k/60,z=tankTopZ(x,y);
        if(!Number.isFinite(z))fail('Y','Divider outside tank top');
        gap=Math.min(gap,halfBreadth(x,z)-y);
      }
      divisions.push([[a,side*w,tankTopZ(a,w)],[b,side*h,tankTopZ(b,h)],
        [b,side*h,linear(runs[j],b)],[a,side*w,linear(runs[j],a)]]);
    }
  }
  const z=frame.level('orlop',end),floor=tankTopZ(end,tip);
  divisions.push([[end,-tip,floor],[end,tip,floor],[end,tip,z],[end,-tip,z]]);
  draw('tankTop','end',[[end,-tip],[end,tip]]);
  for(const run of runs.slice(0,2)){
    const [[a],[b]]=run;
    const edge=(x,s)=>{const z=linear(run,x);return [x,s*halfBreadth(x,z),z];};
    for(let i=0;i<48;i++){
      const x=a+(b-a)*i/48,u=a+(b-a)*(i+1)/48;
      skin.push([edge(x,-1),edge(u,-1),edge(u,1),edge(x,1)]);
    }
  }
  return {id,kind:'tunnels',scope:receipt.scope,lines,divisions,skin,gap,runs,stations,
    readings:{},cuts:[],flights:[],walls:[],replaces:[]};
}

// Keep manufactured leaves rectangular. Seat the sill at the higher
// jamb so the low edge of either leaf clears the floor throughout its arc.
export function cargoOnFlat(frame=currentFrame,angle=32){
  const base=accessPreview(cargo,angle,frame);
  const floor=x=>frame.level('orlop',x);
  const sill=Math.max(floor(base.left),floor(base.right));
  const room=accessPreview(cargo,angle,{...frame,level:(d,x)=>d==='orlop'?sill:frame.level(d,x)});
  const sections=room.walls.map(([a,b,l,h,z,top])=>{
    const bottom=x=>z===room.z?floor(x):z;
    if(!(bottom(a)<top&&bottom(b)<top))fail('Z','Cargo enclosure crosses G');
    const ring=[[a,l],[b,l],[b,h],[a,h]];
    return [...ring.map(([x,y])=>[x,y,bottom(x)]),...ring.map(([x,y])=>[x,y,top])];
  });
  return {...room,sections};
}
export function accessLines(room,d){
  if(room?.sections&&['profile','profileIII'].includes(d)){
    const [a,b]=room.sections,[x,,z]=a[0],[u,,h]=b[1];
    return [{points:[[x,z],[u,h],[u,room.top],[x,room.top],[x,z]]}];
  }
  return originalLines(room,d);
}
export function hatchOpenings(rows,d,result){
  const cuts=originalCuts(rows,d,result);
  return d==='orlop'&&result.structuralReadings?.tunnelScope?cuts.filter(c=>c.id!=='No. 6'):cuts;
}

export function fullAlignment(state,...args){
  const result=prior(state,...args),prev=result.structuralReadings;
  if(!prev?.access)return result;
  const traces=tunnelChecks.flatMap(q=>q.panels.map((p,i)=>{
    const {d,points}=survey.data[q.id][i];
    return {sheet:d,id:'tunnel-limits.'+q.id,role:'tunnel comparison',raw:p[5].trace,xyz:points.map(pt=>pt.xyz)};
  }));
  // The dashed No. 6 on Plate V remains a registration witness for
  // the opening overhead. The continuous watertight flat has no cut.
  const consensus={...result.consensus},key='No. 6 hatch',h=consensus[key];
  if(h)consensus[key]={...h,footprintDecks:h.footprintDecks.filter(d=>d!=='orlop')};
  return {...result,consensus,structures:[...(result.structures??[]).filter(m=>m.id!==id),buildTunnels()],
    structuralReadings:{...prev,traces:[...prev.traces,...traces],access:cargoOnFlat(),tunnelScope:receipt.scope}};
}
