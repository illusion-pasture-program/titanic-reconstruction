import {trial} from './interdeckTrial.js';
import {flight} from './access.js';
import {bathFloors} from './bathFloors.js';
import {compileBays,planArea} from './bays.js';
import {workingFlats} from './orlopFlats.js';
import {workingDivisions} from './court.js';
import {LayoutConflict} from './relativeLayout.js';
import {paperPoint} from './paperRegions.js';

// Native tip, intermediate points, ends of arc, shoulders and first tread.
// Original papers and the local strip fit stay available for comparison.
export const balconies=[
  ['nara-boat',[[7958,4944],[7967,4900],[7993,4863],[8026,4836],[8028,4822],
    [8069,4944],[8024,5069],[8024,5047],[7985,5015],[8212,4822],[8281,4944]]],
  ['boat',[[6815,3584],[6824,3534],[6848,3500],[6873,3479],[6873,3469],
    [6914,3583],[6873,3699],[6872,3682],[6841,3654],[7038,3466],[7103,3582]]]
];
export function balcony(parent,{reach=2.67,shoulder=1.10,arc=2.58}={}){
  const a=parent.a-reach,b=parent.a-shoulder;
  const h=b-a,radius=(arc**2+h**2)/(2*h);
  if(!(h>0&&h<arc&&shoulder>0))throw new LayoutConflict('Grand / Boat balcony','X','Reversed arc');
  if(!(arc<(parent.hi-parent.lo)/2))throw new LayoutConflict('Grand / Boat balcony','Y','Arc beyond stair');
  const angle=Math.acos(1-h/radius);
  const steps=72;
  const brow=Array.from({length:steps+1},(_,i)=>{
    if(i===steps)return [b,arc];
    const t=angle*i/steps;
    return [a+radius*(1-Math.cos(t)),radius*Math.sin(t)];
  });
  return {...parent,a,brow,source:'NARA 5722336 and Plate III',status:'working interpretation'};
}

// The signed envelope compiler bounds and validates a rectangular well.
// Add back only the two shoulders inside that rectangle on the working copy.
// Match the winding, station order and Z function of its original floor.
function shoulders(f,c){
  const {a,b,lo,hi,brow}=c,mid=(lo+hi)*.5;
  const at=(x,y)=>{
    const strip=f.strips.find(q=>q.a<=x&&q.b>=x);
    if(!strip)throw new LayoutConflict(f.d+'/'+c.name,'X','Unsupported shoulder');
    return [x,y,strip.z(x,y)];
  };
  const arc=brow.slice(1),end=arc.at(-1)[0];
  c.outline=[[a,mid],...arc.map(([x,h])=>[x,mid-h]),[end,lo],[b,lo],[b,hi],[end,hi],
    ...arc.reverse().map(([x,h])=>[x,mid+h])];
  for(let i=1;i<brow.length;i++){
    const [x,h]=brow[i-1],[u,k]=brow[i];
    f.faces.push([at(x,lo),at(u,lo),at(u,mid-k),at(x,mid-h)],
      [at(x,mid+h),at(u,mid+k),at(u,hi),at(x,hi)]);
  }
}

// The inner port row on F ends beside the No. 3 hatch. Its aft end
// on G is accessible from the seven cabins, inside a sealed compartment.
// Keep the alternative interpretation (baggage stair) unresolved.
export function innerRow(m){
  const hatch=m.report.cuts.find(t=>t.deck==='G'&&t.name==='No. 3 hatch');
  const y=4.867,a=hatch.a-1.608,b=hatch.a+.702;
  const q={id:'port-g',title:'Lower third class · proposed',from:'G',to:'F',count:12,
    a,b,lo:y-.469,hi:y+.469,y,sign:1};
  const cut={deck:q.to,kind:'stairs',name:q.id,a,b,lo:q.lo,hi:q.hi,trial:true};
  const readings=[['F',[[8422,786],[8510,825]]],['G',[[8417,2087],[8508,2126]]]].map(([d,points])=>
    ({d,points:points.map(pt=>paperPoint(m,d,pt))}));
  return {...q,cut,readings,c:{...flight(m.ship,q),hypothesis:'Seven cabins · forward arrival'}};
}

export function entranceWells(m,boat){
  const fore=m.report.cuts.find(c=>c.name==='grand'&&c.deck==='boat');
  const extended=balcony(fore);
  if(extended.a-boat.grand.a<1.2)throw new LayoutConflict('Grand / Boat balcony','X','Lost passage behind balcony');
  const light=boat.afterLight;
  const x=(light.a+light.b)/2,r=2.65;
  if(light.a>x-r||light.b<x+r||light.lo>-r||light.hi<r)
    throw new LayoutConflict('Aft Grand / dome','XY','Insufficient margin inside skylight case');
  const aft={deck:'boat',kind:'light',a:x-r,b:x+r,lo:-r,hi:r,r,name:'After Grand light',
    source:'NARA · Dome over 1st Cl Ent',status:'inferred aperture'};
  // Return the two cheeks of the deck to the nosing of the next flight.
  // The receiving cut remains rectangular where there is no flaring flight.
  const seats=[];
  const cuts=m.report.cuts.map(c=>{
    if(c===fore)return extended;
    if(!['grand','aftGrand'].includes(c.name))return c;
    const stair=m.report.climbs.find(t=>t.name===c.name&&t.from===c.deck);
    const nose=stair?.flights[0].treads[0].polygon;
    if(nose?.length!==34||nose[0][0]<=c.a)return c;
    const brow=nose.slice(8,17);
    if(Math.abs(brow[0][0]-c.a)>.001||brow.at(-1)[1]>=c.hi||brow.some(([x,y],i)=>
      i&&x<=brow[i-1][0]||Math.abs(nose[8-i][0]-x)+Math.abs(nose[8-i][1]+y)>.001))
      throw new LayoutConflict(c.deck+'/'+c.name+'/nosing','XY','Check return at stair foot');
    const entry={...c,brow,seat:true};
    seats.push(entry);
    return entry;
  });
  const port=innerRow(m);
  const report={...m.report,cuts:[...cuts,aft,port.cut],climbs:[...m.report.climbs,port.c]};
  const {ship}=trial(report);
  for(const f of ship.floors)for(const c of f.holes)if(c.brow)shoulders(f,c);
  const flats=workingFlats(ship);
  const baths=bathFloors(m,ship);
  const net=compileBays(ship,report,undefined,undefined,workingDivisions);
  const cut=name=>ship.floors.at(-1).holes.find(t=>t.name===name);
  const forward=cut('grand'),after=cut(aft.name);
  const removed=planArea(forward.outline)+planArea(after.outline)-(fore.b-fore.a)*(fore.hi-fore.lo);
  const sources=balconies.map(([d,points])=>({d,points:points.map(p=>paperPoint(m,d,p))}));
  return {...m,report,ship,net,port,flats,workingDivisions,baths,wells:{seats,sources,forward,after,removed,parent:fore}};
}
