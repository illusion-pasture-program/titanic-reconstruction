import {upperDivisions} from './escapeStudy.js';
import {side,sides,testRun} from './accommodation.js';
import {fullSpan,toShell,clearJamb} from './shellRooms.js';
import {design} from './endFurniture.js';

const source='Shipbuilder 1911 · Plate IV and inquiry report p. 19';

// 54 in each watch, two independent approaches to the spiral pair.
// The transverse alley abreast of the hatch gives access to the two
// inner rows. Each bunk has a side aisle. No berth fixes a structural wall.
function watch(room,s,hatch){
  const put=design(room,'Two watches · positions inferred');
  const start=hatch.b-room.a;
  const row=(x,y,n,sign)=>{
    for(let j=0;j<n;j++)put('steerage',x+.9525+1.957*j,s*y-room.lo,s*sign===1?0:2,0);
  };
  row(start+.147,.428,6,1);
  row(start+1.472,1.728,5,-1);
  row(.126,2.594,2,1);
  row(start+1.472,2.594,5,1);
  row(.85,4.196,5,-1);
  row(.85,4.879,3,1);
  row(.85,6.478,1,-1);
}
function washrooms(p,hatch,x,inner){
  for(const s of sides){
    const port=s>0,flip=side(s),id=port?'d-crew-wash':'d-crew-wc';
    const stair=p.m.report.climbs.find(t=>t.from==='D'&&t.name===(port?'fire-p':'fire-s'));
    const pts=stair.flights[0].treads.flatMap(t=>t.polygon);
    const end=clearJamb(p,hatch.a-.719,'Firemen’s washroom',s),l=Math.min(...pts.map(t=>t[0]))-.125;
    const limit=Math.max(...pts.map(t=>s*t[1]))+.116;
    const q=toShell(p,s,[[x,inner],[l,inner],[l,limit],[end,limit]]);
    const r=p.space(id,port?'Firemen’s wash place':'Firemen’s WCs',port?'crew washroom':'crew lavatory',q.shape,{
      ...q.opt,finish:'tile',source,contents:Array.from({length:3},()=>({kind:port?'wash':'wc',side:flip})),
      note:'Stair bounds follow the accepted ladder. Arrangement and number of fittings are inferred.'});
    p.door(r,'fore',s*(limit+.678),.747,false);
  }
}

export function saloonFore(p,first){
  const hatch=p.enclosure('No. 1 hatch');
  const x=clearJamb(p,p.trace('d-crew-wash').a,'Promenade forward wall');
  const over=p.trace('d3-ladder'),u=over.b,inner=3.023;
  const q=fullSpan(p,first.b,x,[],[[x,-inner],[u,-inner],[u,inner],[x,inner]]);
  const walk=p.space('d3-promenade','Third-class covered promenade','covered third-class promenade',q.shape,
    {...q.opt,source,skin:'cream',finish:'cork',view:[.508,.114,2.642,-.102],
      note:'Sheltered by C deck. Benches and supports are illustrative. The four ladderways are independent of the firemen’s quarters.'});
  const set=design(walk,'Third-class promenade · inferred seating and pillars');
  for(const s of sides){
    for(const i of [2,5,8,11,14,17])set('settle',i,s*(11.903-.15*i)-walk.lo,s>0?2:0);
    for(const i of [5.96,9.26,13.87,17.883])set('pier',i,s*8.312-walk.lo);
  }
  // A possible central stair appears on C and D. Keep the signed
  // floor continuous and leave this strip empty pending a through check.
  p.reserve(over.id,'Central stair symbol by the washrooms. No signed cut.');
  washrooms(p,hatch,x,inner);
  const aft=hatch.a,fore=upperDivisions('D',p.frame).find(t=>t.id==='A').x;
  testRun('D','Watch berths',hatch.b,fore,11.847);
  const rooms=[];
  for(const s of sides){
    const span=toShell(p,s,[[aft,hatch.hi+.041],[hatch.b+.045,hatch.hi+.041],[hatch.b+.045,0],[fore,0]]);
    span.opt.shellEdges.push(3); // existing collision bulkhead
    const r=p.space('d-watch-'+side(s)[0],'Firemen · '+side(s)+' watch','firemen’s sleeping quarters',span.shape,
      {...span.opt,source,skin:'cream',finish:'cork',berths:54,short:'54 firemen',
        note:'Both Plate IV and the inquiry support two watches of 54 here. The positions and estimated 6 ft 3 in bunks are proposals.',
        view:[.034,s>0?.46:.54,s*.068,-.128]});
    p.door(r,'aft',s*3.505,.774,true);
    watch(r,s,hatch);
    rooms.push(r);
  }
  const last=p.deck.strips.at(-1).b;
  // Finish short of the mathematical point at which both rims coincide.
  const tip=fullSpan(p,fore,last-.723);
  tip.opt.shellEdges.push(tip.shape.length-1);
  const store=p.space('d-fore-store','Bow store','stores at the stem',tip.shape,{...tip.opt,source,finish:'cork',
    contents:['shelves','shelves','cabinet'],note:'Store is legible. No door through the collision bulkhead. Access from above unresolved.'});
  return {rooms,store,walk};
}
