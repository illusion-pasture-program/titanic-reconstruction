import {upperDivisions} from './escapeStudy.js';
import {LayoutConflict} from './relativeLayout.js';
import {box,centre} from './accommodation.js';

// Plate V shows the turn in D on both levels, longer at gallery level.
// No doorway through steel. The small runout avoids duplicate ordinates
// in the piecewise linear bay clipper. Keep the approved flat-wall
// comparison in the original review.
export function workingDivisions(d,frame,room){
  const list=upperDivisions(d,frame,room);
  if(!['G','F'].includes(d))return list;
  const wall=list.find(q=>q.id==='D');
  const x=wall.x,u=x-1.119;
  const [a,b]=d==='G'?[.037,4.365]:[-5.236,3.118];
  wall.offsets=[[a-.00001,x],[a,u],[b,u],[b+.00001,x]];
  return list;
}

export function courtLevel(c,ground,ceiling){
  const z=ground(c.b)+.014;
  const step=z-ground(c.a);
  if(step<0||step>.257)throw new LayoutConflict('G / Squash floor','Z','Check the step up from the entry');
  if(ceiling(c.a)-z<4.52)throw new LayoutConflict('G / Squash court','Z','Lost gallery headroom');
  return {z,step};
}

export function racquetCourt(p,w,{D}){
  const h=p.m.ship.floors.find(t=>t.d==='F').holes;
  const c=h.find(t=>t.name==='Squash court'),flight=h.find(t=>t.name==='gallery');
  if(Math.abs(c.a-D)>.001||Math.abs(flight.b-D+.09)>.01)
    throw new LayoutConflict('G / D / Gallery','X','Update the opening and flight with the bulkhead');
  const [a,b]=workingDivisions('G',p.frame).find(q=>q.id==='D').offsets.slice(1,3);
  const at=d=>x=>p.m.ship.floors.find(t=>t.d===d).strips.find(t=>t.a<=x&&t.b>=x).z(x,0);
  const level=courtLevel(c,at('G'),at('E'));
  const court=p.space('g-squash','Squash racquet court','first-class athletic court',box(D,c.b,c.lo,c.hi),{
    top:'E',finish:'parquet',skin:'white',source:'1911 · Plate V & Fig. 89',...level,view:[.89,.116,2.599,.055],
    note:'30 by 20 ft, two deck heights. The level timber insert, gallery screen and markings are inferred from Fig. 89.'});
  const sill=at('F')(D)-at('G')(D)+.887;
  p.glass(court,'aft',c.lo/2,-c.lo-.122,{glass:'glass',plain:true,sill,height:at('E')(D)-at('G')(D)-sill-.302});
  const stop=D+.938,end=D+2.833;
  p.wall(court,[D,b[0]],[stop,b[0]]);
  p.reserve('g-squash-west-stair-port-landing','Landing inside the return of D. Keep clear all the way to the gallery flight.');
  const lobby=p.space('g-small-open-berths-south-enclosure','Court anteroom','probable players’ entrance',
    box(stop,end,c.hi,b[0]),{finish:'lino',status:'Function inferred',
      note:'Unlabelled enclosure beyond the stair foot. A side doorway is visible in Fig. 89. Its connection here is inferred.'});
  w.door(lobby,'aft',centre(lobby.lo,lobby.hi),.734);
  p.door(court,'port',stop+.514,.806,false,{height:2.208});
  return {court,lobby,flight,back:a[1],side:b[0]};
}
