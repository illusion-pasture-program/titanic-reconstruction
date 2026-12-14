import ink from '../../data/evidence/engine-plates.json' with {type:'json'};
import marks from '../../data/evidence/engine-service-marks.json' with {type:'json'};
import {LayoutConflict} from './relativeLayout.js';
import {rectangle} from './paperRegions.js';
import {tankTopZ,tankTopHalfBreadth} from './structures.js';
import {throwsDeg,stationNames,rodLength,rad} from './engineMotion.js';

const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
function check(ok,path,axis,why){
  if(!ok)throw new LayoutConflict('L–K / '+path,axis,why);
}
function box(a,b,lo,hi,z,id){
  const t={a,b,lo,hi,z,id};
  return {...t,x:(a+b)/2,y:(lo+hi)/2,w:b-a,h:hi-lo,ring:rectangle(t)};
}

// Native VIII pixel pairs, read at the common rod of the valves. On the
// two LP chests the little circles are the lifting covers, not extra bores.
const chests=marks.valveCentres;
export function engineRoom(d,div){
  const {axes,engines}=d,{K,L}=div;
  const levels=ink.elevation.galleries.map(q=>axes.side(q)[1]);
  const mid=avg(levels.slice(0,2)),upper=avg(levels.slice(2));
  const bottom=engines[0].base,start=bottom+1.46;
  const banks=engines.map(e=>{
    const {s,shaft}=e;
    const yaw=Math.atan2(shaft.to[1]-shaft.from[1],shaft.to[0]-shaft.from[0]);
    const slope=Math.atan2((shaft.to[2]-shaft.from[2])*Math.cos(yaw),shaft.to[0]-shaft.from[0]);
    const stations=e.cylinders.map((q,i)=>{
      const [u,v]=chests[i];
      const x=avg([axes.plan([u,ink.plan.cylinders[i][3]])[0],axes.plan([v,ink.plan.cylinders[i][5]])[0]]);
      const reach=(x-q.x)/Math.cos(yaw);
      const r=q.bore/2,phase=throwsDeg[i]*rad;
      const piston=(q.top+q.bottom)/2-q.z-rodLength;
      const valve=shaft.at(x);
      const path=e.id+' / '+stationNames[i];
      check(q.top-q.bottom>q.stroke+.55&&piston>3&&q.bottom>q.z+rodLength+q.stroke/2+.78,path,'Z','Insufficient piston or guide travel');
      check(Math.abs(reach)>r+.53&&Math.abs(reach)<2.43,path,'X','Chest overlaps cylinder or eccentric is beyond its bed');
      const n=i===2?1:2;
      return {...q,path,r,phase,reach,piston,valve,n};
    });
    check(stations[2].valve[0]-stations[1].valve[0]>1.37,e.id,'X','HP and IP valve chests interfere');
    check(e.a-L>.57&&K-e.b>.73,e.id,'X','Turning wheel or forward services foul a bulkhead');
    check(Math.abs(e.y)-e.h/2>2.36,e.id,'Y','Starting platform loses access');
    return {...e,yaw,slope,stations};
  });
  const forward=banks[0].stations[3].x,after=banks[0].stations[0].x;
  const fwd=forward+.205,aft=fwd-4.28;
  check(K-fwd>2.48&&aft-after>11,'Starting platform','X','No landing at K or between stair flights');
  check(mid-start>3&&upper-mid>2.39&&upper<Math.min(...banks[0].stations.map(q=>q.bottom))-.15,
    'Inspection platforms','Z','Check platform strokes against underside of cylinders');
  const flats=[],flights=[],rails=[];
  const flat=(name,a,b,lo,hi,z)=>flats.push(box(a,b,lo,hi,z,name));
  const rail=(a,b,z,h=z)=>rails.push({a:[...a,z],b:[...b,h]});
  function stair(id,x,end,y,w,z,head){
    const count=Math.ceil((head-z)/.22),dx=(end-x)/count,dz=(head-z)/count;
    check(Math.abs(dx)>.196&&Math.abs(dx)<.325,id,'X','Recheck pitch of platform steps');
    const treads=Array.from({length:count},(_,i)=>{
      const u=x+i*dx;
      return box(Math.min(u,u+dx),Math.max(u,u+dx),y-w/2,y+w/2,z+(i+1)*dz,id);
    });
    flights.push({id,x,end,y,w,z,head,treads,dx,dz});
    for(const k of [-1,1])rail([x,y+k*w/2],[end,y+k*w/2],z+dz*.64,head);
  }
  const reach=2.535;
  flat('Starting platform',aft,fwd,-reach,reach,start);
  stair('Starting platform · aft',aft-1.89,aft,0,1.13,bottom,start);
  stair('Starting platform · forward',fwd+1.82,fwd,-.85,1.03,bottom,start);
  // Full-height supports at the three centreline circles on Plate VIII.
  // Keep the much fainter, independent VII elevations as a check only.
  const columns=[[4679,2881,4717],[5506,2886,5543],[6341,2889,6368]].map(([u,v,t],i)=>{
    const [x,y]=axes.plan([u,v]),sample=axes.side([t,4056])[0];
    check(Math.abs(x-sample)<.29&&Math.abs(y)<.06,'Centre pillar '+(i+1),'XY','Check VII against the plan');
    return {x,y:0,r:.178,sample,id:'Engine-room pillar '+(i+1)};
  });
  const midA=aft-4.12,midB=columns[0].x-1.072,highA=midB-3.24;
  const left=Math.min(after-1.32,highA-.967),right=forward+.90;
  check(left>L+.512&&columns[2].x-aft>.973&&columns[1].x<aft-2.451,'Pillar clearances','X','No room between the landings and centre supports');
  flat('Cross gallery',midB,midB+1.14,-1.32,1.32,mid);
  flat('Upper gallery',left,highA,-1.48,1.48,upper);
  flat('Upper gallery',midB,right,-1.48,1.48,upper);
  for(const s of [-1,1]){
    const span=(label,x,u,l,r,z)=>flat(label,x,u,Math.min(s*l,s*r),Math.max(s*l,s*r),z);
    span('Guide gallery',left,midA,1.32,2.52,mid);
    stair('Guide gallery',aft,midA,s*1.92,1.2,start,mid);
    stair('Cylinder tops access',midB,highA,s*.89,1.18,mid,upper);
    rail([left,2.52*s],[midA,2.52*s],mid);
    rail([left,1.32*s],[midB,1.32*s],mid);
    rail([midB+1.14,1.32*s],[midA,1.32*s],mid);
    rail([left,1.32*s],[left,2.52*s],mid);
    rail([aft,.565*s],[aft,1.32*s],start);
    rail([aft,reach*s],[fwd,reach*s],start);
    rail([left,1.48*s],[highA,1.48*s],upper);
    rail([midB,1.48*s],[right,1.48*s],upper);
  }
  // The high return is a central walk between the two exhaust trunks.
  // Leave one continuous lane beside the stairs so both landings connect.
  flat('Upper gallery spine',highA,midB,-.30,.30,upper);
  rail([left,-1.48],[left,1.48],upper);
  rail([right,-1.48],[right,1.48],upper);
  rail([midB+1.14,-1.32],[midB+1.14,1.32],mid);
  rail([fwd,-reach],[fwd,-1.365],start);
  rail([fwd,-.335],[fwd,reach],start);
  const controls=banks.map(({s})=>({s,x:forward-.47,y:s*6*.3048,z:start}));
  const solids=controls.flatMap(({s,x,y,z})=>[
    box(x-.245,x+.245,y-.23,y+.23,z,'Engine order telegraph'),
    box(x-2.35,x-.87,Math.min(s*1.44,s*2.49),Math.max(s*1.44,s*2.49),z,'Reversing stand')
  ]);
  return {banks,columns,flats,flights,rails,controls,solids,mid,upper,start,aft,fwd,L,K,bottom,
    crane:avg(ink.elevation.overhead.map(q=>axes.side(q)[1]))};
}

// Update VIII auxiliary readings without forcing the pair of hotwell
// pumps onto the line of the four main feeds. Each mark is one barrel.
const services=marks.pumpAxes;
export function serviceBeds(axes){
  const result=[];
  for(const [i,axesRead] of services.entries()){
    const s=i?-1:1,tag=i?'Starboard':'Port';
    function seat(key,x,y,w,h,id){
      const a=x-w/2,b=x+w/2;
      const at=s*Math.min(Math.abs(y),tankTopHalfBreadth(a)-h/2-.06);
      const base=tankTopZ(x,at);
      check(Number.isFinite(base)&&Math.abs(at-y)<.35,id,'Y','Outboard pump bed loses its support');
      const r={...box(a,b,at-h/2,at+h/2,base,id),key,base,s,reading:{x,y}};
      result.push(r);return r;
    }
    const seats=axesRead.map((pt,j)=>seat(j<2?'hotwell':'feed',...axes.plan(pt),1.08,1.26,
      tag+(j<2?' hotwell pump '+(j+1):' feed pump '+(j-1))));
    for(const [j,t] of seats.slice(2).entries())t.pair=2*i+Math.floor(j/2);
    seat('control',avg(seats.slice(0,2).map(t=>t.x)),s*(Math.abs(seats[0].y)-1.28),1.19,.88,tag+' hotwell tank');
    for(const j of [0,1]){
      const [x,y]=axes.plan(marks.filters[i][j]);
      seat('filter',x,y,1.83,.774,tag+' feed filter '+(j+1));
    }
  }
  const q=axes.block(ink.plan.auxCondenser);
  const y=-Math.min(Math.abs(q.y),tankTopHalfBreadth(q.a)-.82);
  result.push({...box(q.a,q.b,y-.73,y+.73,tankTopZ(q.x,y),'Auxiliary condenser'),
    key:'auxCondenser',base:tankTopZ(q.x,y),s:-1});
  for(const [i,pt] of marks.auxiliaryReturn.entries()){
    const [x,y]=axes.plan(pt),w=i?.827:1.057,h=.717,base=tankTopZ(x,y);
    const key=i?'auxAir':'auxCooling',id=i?'Auxiliary air pump':'Auxiliary circulating pump';
    const r=box(x-w/2,x+w/2,y-h/2,y+h/2,base,id);
    check(base>0&&r.ring.every(p=>tankTopZ(...p)>0),id,'Z','Unsupported auxiliary condenser pump');
    result.push({...r,base,key,s:-1});
  }
  return result;
}
