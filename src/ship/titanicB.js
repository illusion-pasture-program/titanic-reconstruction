// The Shipbuilder VI, April 1912, printed pp. 222–223, Fig. 2.
// Original 3000 px crops. Each page remains an independent comparison.
// No adjustment to the master grid, ship geometry or accepted coordinates.
import {SHIP} from './shipDef.js';
import {X_BOW} from './hull.js';
export function titanicB(ship,report){
  const cuts=ship.floors.find(f=>f.d==='B').holes;
  const opening=name=>cuts.find(t=>t.name===name);
  const mid=n=>{const {a,b}=opening('Uptake '+n);return (a+b)/2;};
  const rear=opening('Uptake 3');
  // Control strokes cross the blank casing rectangles at rows 485–679.
  // The two unconnected crops have different effective printed scales.
  function page(no,height,first,last,centre,beam){
    const sx=(last[0]-first[0])/(last[1]-first[1]),sy=beam/SHIP.beam;
    const station=u=>first[1]+(u-first[0])/sx;
    const pixel=([x,y])=>[first[0]+(x-first[1])*sx,centre-y*sy];
    return {no,file:'evidence/shipbuilder-volumes/figures/v6_p0'+(no+15)+'_fig_2.jpg',
      width:3000,height,sx,sy,centre,x:[station(0),station(3000)],station,pixel,checks:[]};
  }
  const aft=page(222,1161,[1749.5,rear.a],[2294.4,rear.b],585,1060);
  const fore=page(223,1168,[(318.5+875.5)/2,mid(2)],[(1744.8+2299.6)/2,mid(1)],595,1072);
  function check(p,name,u,target){
    const x=p.station(u);
    p.checks.push({name,u,x,target,gap:x-target});
  }
  for(const [p,name,foot,turn] of [[aft,'aftGrand',1085,1206],[fore,'grand',1095,1207]]){
    const f=report.climbs.find(c=>c.from==='B'&&c.name===name).flights[0];
    check(p,'Foot post',foot,f.start[0]);check(p,'Turn post',turn,f.finish[0]);
  }
  check(aft,'Engine casing · forward',1594,opening('engine casing').b);
  check(fore,'Lift bank · aft',1285.6,opening('bow elevator').a);
  check(fore,'Lift bank · forward',1369,opening('bow elevator').b);
  const end=Math.max(...ship.walls.find(w=>w.d==='B').ring.map(q=>q[0]));
  check(fore,'Forward room face',2731.5,end);
  check(fore,'Outer deck edge',2847.5,ship.floors.find(f=>f.d==='B').strips.find(s=>s.name==='Bridge deck').b);
  return {aft,fore,bowNote:X_BOW-189*.3048,end,overlap:aft.x[1]-fore.x[0]};
}
