import {side,centre,sides,testRun} from './accommodation.js';
import {cap} from './hotel.js';
import {fullSpan,toShell} from './shellRooms.js';
import {LayoutConflict} from './relativeLayout.js';

export const pitch=3*.3048;
const source='Shipbuilder 1911 · Plate IV, Figs. 75–77 and White Star Line 1912, sheets 5–6';
const walls={source,finish:'wilton',skin:'cream',panelling:'white'};

// Shell to shell. The issued dimensions 114 ft and 54 ft match 38 and
// 18 nominal frame spaces, with the two doorway positions at the sides
// of No 2 uptake. Keep the absolute runs. End walls are checked against
// the separate master stations rather than pulling on either casing.
export function saloonHalls(p,first){
  const a=p.frame.station('J')-pitch,b=a+38*pitch,c=b+18*pitch;
  if(Math.abs(b-p.frame.station('G')+2*pitch)>.36||
    Math.abs(c-p.frame.station('F')+3*pitch)>.36)
    throw new LayoutConflict('D/dining and reception','X','Check published lengths against G and F');
  const two=p.enclosure('Uptake 2'),three=p.enclosure('Uptake 3');
  const aft=three.b+.079,front=two.a-.079,h=three.hi+.076,k=two.hi+.076;
  testRun('D','central dining section',aft,front,17.96);
  testRun('D','after wings',a,aft,7.68);
  const hall=fullSpan(p,a,b,[[a,h],[aft,h],[aft,-h],[a,-h]],
    [[b,-k],[front,-k],[front,k],[b,k]]);
  const dining=p.space('d-dining','First-class dining saloon','first-class dining saloon',
    hall.shape,{...hall.opt,...walls,central:[aft,front],view:[.738,.353,2.817,.027],
      note:'114 ft long. I count 554 places in the 1912 brochure layout. The 1911 description gives 532. Actual capacity remains uncertain. White panelling and moulded ceiling interpreted from the period illustrations.'});
  for(const s of sides){
    p.door(dining,'fore',s*4.19,1.49,true,{height:2.37});
    for(const [y,w] of [[4.235,1.36],[8.95,2.1]])p.door(dining,'aft',s*y,w,true,{height:2.28});
  }
  for(const [i,n] of [13,25].entries()){
    const id='d-screen'+(i+1);
    p.reserve(id,'T screen projected symmetrically from the saloon frame grid.');
    const x=a+n*pitch;
    for(const s of sides){
      const edge=s*8.88;
      p.wall(dining,[x,edge],[x,s*(dining.hi-.084)]);
      p.wall(dining,[x-3*pitch,edge],[x+3*pitch,edge]);
    }
  }
  const stair=p.hole('beside-grand'),end=first.a;
  const elbow=stair.b+.835,y=8.85,arch=first.core;
  testRun('D','Grand staircase entrance',elbow,end,3.22);
  const wing=two.b+.075;
  const reception=fullSpan(p,b,c,[[b,k],[wing,k],[wing,-k],[b,-k]],
    [[c,-y],[elbow,-y],[elbow,-arch],[end,-arch],[end,arch],[elbow,arch],[elbow,y],[c,y]]);
  const r=p.space('d-reception','First-class reception room','first-class reception and staircase hall',
    reception.shape,{...reception.opt,...walls,view:[.468,.403,-2.532,.004],
      note:'54 ft at the side, continuing inboard around the stair. The piano appears in the later brochure.'});
  for(const s of sides){
    const door=centre(elbow,end),name='d-entry-'+side(s);
    const en=toShell(p,s,[[c,y],[elbow,y],[elbow,arch],[end,arch]],c,end);
    const e=p.space(name,cap(s)+' first-class entrance','first-class gangway entrance',en.shape,
      {...en.opt,...walls,finish:'stars',note:'Return from the 1912 brochure. The broad 1911 vestibule is retained in the comparison. Gangway ports remain closed.'});
    p.opening(e,'X',s*arch,door,2.54,{height:2.37,status:'symbol'});
    p.opening(e,'X',s*y,c+2.01,1.28,{height:2.27,status:'symbol'});
    p.door(e,'fore',s*centre(arch,first.aisle),.96,false,{height:2.13});
  }
  return {a,b,c,dining,reception:r,elbow};
}
