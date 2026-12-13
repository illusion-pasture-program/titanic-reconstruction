import {fullAlignment as previous} from './live-alignment.mjs';
import receipt from '../data/accepted/f-edges.json' with {type:'json'};
import report from '../data/evidence/f-edges.json' with {type:'json'};
import {edgeChecks} from '../src/review/fEdges.js';
import {bulkhead,bulkheadX,levelZ} from '../src/ship/structures.js';

if(receipt.status!=='approved'||receipt.approval?.unit!=='f-edges'||
  receipt.approval.scope!==receipt.scope||receipt.approval.draftVersion+1!==receipt.version||
  receipt.revision!==report.revision||!edgeChecks.every(q=>receipt.confirmed.includes(q.id)))
  throw Error('Check F edge approval');

const pair=(id,j)=>report.data[id].map(({points})=>points[j].xyz);
const avg=([a,b])=>(a+b)/2;
const [left,right]=pair('stop',1);
export const treadReading={width:Math.hypot(right[0]-left[0],right[1]-left[1]),footY:avg([left[1],right[1]])};

// Preserve the common landing axis. The 1911 symbol is displaced as a
// whole relative to the upper stair. Use its local span, not its station.
export function fitCrossFlight(row,{width,footY}=treadReading){
  if(row.id!=='grand.F')return row;
  const x=row.landing.map(p=>p[0]),mid=(Math.min(...x)+Math.max(...x))/2;
  const turn=Math.min(...row.landing.map(p=>p[1]));
  if(!(width>0&&width<=Math.max(...x)-Math.min(...x)))throw Error('Grand / F / cross flight / X outside landing');
  if(!(Number.isFinite(footY)&&footY<turn))throw Error('Grand / F / cross flight / Y outside run');
  const flights=row.flights.map(f=>{
    if(f.name!=='Cross flight')return f;
    const a=f.first?footY:turn,b=f.first?turn:footY;
    const edge=i=>[mid-width/2,mid+width/2].map(u=>[u,a+(b-a)*i/f.count]);
    const treads=f.treads.map((t,i)=>{
      const front=edge(i),back=edge(i+1);
      return {...t,front,back,polygon:[...front,...back.slice().reverse()]};
    });
    return {...f,start:[mid,a],finish:[mid,b],treads};
  });
  return {...row,flights};
}

// The profile only defines a section. Take the two independent offsets
// from the step, preserving the measured disagreement on the master sheets.
export function roofSection(id,{station,high,floor}={}){
  if(!['G','E'].includes(id))throw Error('Unknown roof');
  const g=id==='G',index=g?0:1,rows=report.spans[index];
  const wall=bulkhead(id);
  const x=station??bulkheadX(wall,levelZ('F',wall.x));
  high??=levelZ('F',x);
  floor??=levelZ('G',x);
  const left=avg(rows.map(r=>r.left-r.mid)),right=avg(rows.map(r=>r.right-r.mid));
  const at=(key,j)=>avg(pair(key,j).map(p=>p[2]));
  const drop=g?at('gLeft',2)-at('gRight',0):at('eRight',0)-at('eLeft',2);
  const low=high-drop;
  const bend=(key,j,start,startZ)=>{
    const bends=pair(key,j),origins=pair(key,start);
    return [x+avg(bends.map((p,i)=>p[0]-rows[i].mid)),startZ+avg(bends.map((p,i)=>p[2]-origins[i][2]))];
  };
  const path=g?[[x+left,high],[x,high],[x,low],[x+right,low],
    [x+avg(pair('gFlare',1).map((p,i)=>p[0]-rows[i].mid)),low+at('gFlare',1)-at('gRight',1)]]:
    [bend('eFlare',1,2,low),[x+left,low],[x,low],[x,high],[x+right,high],bend('eFlare',6,5,high)];
  if(!(high>low&&low>floor&&path.flat().every(Number.isFinite)))throw Error(id+' / bunker roof / Z outside bay');
  if(path.some(([u],i)=>i&&u<path[i-1][0]))throw Error(id+' / bunker roof / X reversed');
  return {id,name:g?'Boilers 3–4 roof section':'Boilers 5–6 roof section',x,high,low,path,breadth:null};
}

export function fullAlignment(...args){
  const result=previous(...args);
  if(!result.units)return result;
  const units=result.units.map(u=>u.core==='grand'?{...u,rises:u.rises.map(r=>fitCrossFlight(r))}:u);
  const traces=edgeChecks.flatMap(q=>q.panels.map(([sheet,,,,,{trace}],i)=>({
    sheet,id:q.id,raw:trace,role:q.id==='lift'?'lift wall':'edge comparison',
    xyz:report.data[q.id][i].points.map(p=>p.xyz)
  })));
  const prior=result.structuralReadings;
  return {...result,units,structuralReadings:{...prior,edgeScope:receipt.scope,
    traces:[...prior.traces,...traces],roofs:['G','E'].map(id=>roofSection(id))}};
}