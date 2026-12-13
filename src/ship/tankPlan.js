import data from '../../data/evidence/holds.json' with {type:'json'};
import {currentFrame,liveRoom} from '../../alignment/published-electric.mjs';
import {buildTunnels} from '../../alignment/published-tunnels.mjs';
import {workingDivisions} from './court.js';
import {accommodation,box,centre,side} from './accommodation.js';
import {region,rectangle,bounds} from './paperRegions.js';
import {LayoutConflict} from './relativeLayout.js';
import {tankTopZ,tankTopHalfBreadth} from './structures.js';
import {design} from './endFurniture.js';

const source='1911 · Plate V, tank top';
const wt='British inquiry pp. 13–14, table and both footnotes';
const deck='tankTop';

export function fireEntrance(q){
  const depth=.263,n=4,x=q.entry-n*depth;
  const z=tankTopZ(x);
  if(!(z<q.floor&&q.floor-z<n*.226))throw new LayoutConflict('Firemen / entrance','Z','Recheck rise over inner bottom');
  return Array.from({length:n},(_,j)=>{
    const a=x+depth*j,b=a+depth;
    return {ring:rectangle(box(a,b,-.68,.68)),z:z+(q.floor-z)*(j+1)/n};
  });
}
function compartments(p,div){
  const {B,C,D,A}=div,q=p.m.report.passage;
  const {floor,roof,entry,a,run,w}=q;
  if(Math.abs(run[5][0]-B)+Math.abs(q.D-D)+Math.abs(q.openings[2].x-C)>.001)
    throw new LayoutConflict('Firemen / D to B','X','Recompile trunk with D, C and B');
  const route=p.zone('tank-firemen-tunnel','Firemen’s passage','pipe tunnel and crew access',run,{
    top:'orlop',view:[.169,.5,.004,-.046],source:'Accepted firemen’s passage · 1911 Plate V',
    note:'The raised deck runs beneath the holds. C is a sealed penetration. The last steps to boiler room 6 are inferred.'});
  p.reserve('low-wt-d-firemen-tunnel','The end door is separate from the sliding door on D. Match to the raised firemen’s route.');
  const stairs=fireEntrance(q);
  const walk=[[entry,-q.h],[D,-q.h],[D,-w],[a,-w],[a,w],[D,w],[D,q.h],[entry,q.h]];
  const inner=run[6][1];
  for(const s of [1,-1]){
    const u=p.trace('tank-cargo-reserve-coal-'+side(s));
    const edge=(x,offset=.065)=>s*(tankTopHalfBreadth(x)-offset);
    const tapered=(x,h,y)=>[[x,s*h],[y,s*h],[y,edge(y)],[x,edge(x)]];
    const fore=[[a,s*w],[a,s*inner],[B,s*inner],[B,edge(B)],[a,edge(a)],[C,edge(C)],[C,s*w]];
    for(const [id,name,ring] of [[u.id,'Cargo or reserve coal',tapered(D,w,u.b)],['tank-no2-hold-'+side(s),'No. 2 lower hold',fore]]){
      const hold=p.zone(id,name+' · '+side(s),'lower hold',ring,{top:'orlop',view:[.124,s>0?.245:.755,s*.16,-.219],
        note:'The Plate V interior splay is a comparison. Stowage stays within the compiled tank top.'});
      const put=design(hold,'Inferred freight beside the firemen’s tunnel');
      for(let i=0;i<6;i++)put('boxes',3.98+1.429*i,s*(w+1.031)-hold.lo);
    }
  }
  const end=p.zone('tank-no1-cargo-hold','No. 1 · Inner bottom','forward cargo hold',
    [[B,-2.56],[A,-1.53],[A,1.53],[B,2.56]],{top:'lowerOrlop',view:[.275,.417,.06,-.211]});
  const put=design(end,'Inferred freight');
  for(const s of [1,-1])for(let i=0;i<5;i++)put('boxes',1.021+i*1.616,end.h/2+1.329*s);
  return {route,stairs,walk,run,floor,roof,entry,q};
}

// In the five transverse bunkers the sliding door is at the end of
// a short enclosed throat. The plate shows the jamb pair at the aft
// bunker face. The long symbol includes an approach on the other side.
export function bunkerThroat(ref,wall,mark){
  const {a,b}=mark;
  const y=-2.91,lo=y-.818,hi=y+.818;
  if(!(wall>a+1.86&&wall<b-1.86))
    throw new LayoutConflict('Tank / '+ref+' / bunker passage','X','Bulkhead no longer between bunker faces');
  return {ref,a,b,y,lo,hi,x:wall,top:tankTopZ(wall)+2.352,mark};
}
function tunnels(p,div){
  const t=buildTunnels(p.frame);
  const pts=t.divisions.slice(0,2).flatMap(([a,b],i)=>i?[b]:[a,b]).map(t=>t.slice(0,2));
  p.zone('tank-aft-tunnel','Central tunnel','centre shaft tunnel',[...pts,...pts.map(([x,y])=>[x,-y]).reverse()],{
    view:[.848,.406,-3.112,-.109],top:'orlop',source:'Published stern tunnel limits',
    note:'Two roof levels at O. The WT doorway sits to starboard of the centre shaft.'});
  for(const s of [1,-1]){
    const xs=[div.P,...pts.map(t=>t[0])],edge=xs.map(x=>[x,s*(tankTopHalfBreadth(x)-.025)]);
    p.zone('tank-aft-'+side(s)+'-shaft-tunnel','Wing tunnel · '+side(s),'wing shaft passage',
      [...pts.map(([x,y])=>[x,s*y]),...edge.reverse(),[div.P,0],[pts[0][0],0]],{top:'orlop'});
  }
  return t;
}

export function tankPlan(m,frame=currentFrame){
  const p=accommodation(m,deck,frame,data.marks);
  const details=data.detail.filter(t=>t.d===deck).map(t=>region(m,t,frame));
  const div=Object.fromEntries(workingDivisions(deck,frame).map(t=>[t.id,t.x]));
  const passages=[],doors=[],throats=[];
  p.zone=(id,title,purpose,g,opt={})=>p.space(id,title,purpose,g,{noWalls:true,zone:true,top:'G',finish:null,
    source,note:'Limits follow the reconstructed bay. Fittings and working clearances are inferred.',...opt});
  const fire=compartments(p,div);
  const stern=tunnels(p,div);
  const add=(ref,x,y,width,height=2.026,base=tankTopZ(x,y),extra={})=>{
    const item={ref,x,y,d:deck,width,height,base,source:wt,status:'Inferred jambs',...extra};
    if(!item.transit)doors.push(item);
    if(!item.remote)passages.push(item);
    return item;
  };
  for(const [id,y,width] of [['O',-1.073,.861],['N',-1.048,.964],['M',-4.199,1.035],['L',-1.493,.912],['K',-2.781,.978]])
    add(id,div[id],y,width);
  for(const id of 'JHGFE'){
    const mark=p.trace('low-wt-passage-'+id.toLowerCase());
    const t=bunkerThroat(id,div[id],mark);
    throats.push(t);
    p.zone(mark.id,'Bunker passage · '+id,'watertight access tunnel',box(t.a,t.b,t.lo,t.hi),
      {source:wt,note:'Door on the aft face. The opening on the bulkhead is inside the passage.'});
    add(id,t.x,t.y,t.hi-t.lo,t.top-tankTopZ(t.x),undefined,{transit:true});
    add(id,t.a,t.y,.992,2.038,undefined,{remote:true});
  }
  for(const [j,v] of fire.q.openings.entries()){
    const ref=['D','D','C'][j];
    add(ref,v.x,0,v.half*2,v.top-fire.floor,fire.floor,{remote:j===0,transit:j===2});
  }
  if(doors.length!==12)throw new LayoutConflict('Tank / doors','X','Check inquiry count');
  const room=(key,name,purpose,g,opt)=>p.zone(key,name,purpose,g,{...opt,source});
  const {N,M,L,K}=div;
  room('electrical-engine-room','Electric engine room','power generation',[[N,-liveRoom.edge],
    ...liveRoom.boundary.slice().reverse(),[N,liveRoom.edge]],{top:'orlop',view:[.534,.53,-.594,.09]});
  room('turbine-engine-room','Turbine room','low-pressure turbine and condensers',box(M,L,-10.13,10.13),
    {view:[.865,.287,2.154,.186]});
  room('reciprocating-engine-room','Reciprocating engines','main propulsion',box(L,K,-11.59,11.59),{view:[.058,.5,.199,.469]});
  const rooms=Array.from({length:6},(_,j)=>{
    const a=j?throats[j-1].b:K,b=j===5?fire.entry:throats[j].a;
    const id='boiler-room-'+(j+1),mark=p.trace(id);
    if(!(b>a+5))throw new LayoutConflict(id,'X','Boiler room too short');
    return room(id,'Boiler room '+(j+1),'steam generation',box(a,b,mark.lo,mark.hi),{view:[.897,.393,2.718,.216]});
  });
  return {...p.finish(),div,roomsByNumber:rooms,passages,doors,throats,fire,stern,details,gear:[]};
}
