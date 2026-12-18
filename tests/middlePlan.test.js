import test from 'node:test';
import assert from 'node:assert/strict';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {currentFrame} from '../alignment/published-electric.mjs';
import {compileWalk} from '../src/walk/assembly.js';
import {berthCount} from '../src/ship/furniture.js';
import {inside} from '../src/ship/partitions.js';
import {planAudit} from '../src/walk/planAudit.js';
import {middlePlan} from '../src/ship/middlePlan.js';
import {height} from '../src/walk/structure.js';
import {weatherSides} from '../src/walk/weatherFront.js';
import {bathCeiling} from '../src/walk/bathFinish.js';
import {Batch} from '../src/walk/batch.js';
import {bathReturn,boxHead} from '../src/ship/baths.js';
import {poolFlights,stepGrip} from '../src/walk/pool.js';
import {poolOpening,middleLights,poolPosts} from '../src/ship/bathFloors.js';
import {checkCrossings} from '../src/ship/crossings.js';
import {upperDivisions} from '../src/ship/escapeStudy.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';
import {traversals} from '../src/walk/traverse.js';
import {reach,walkEdge} from '../src/walk/reach.js';
import {destinations} from '../src/walk/places.js';

const {model:m,nav,panels}=await compileWalk(spec),p=m.houses.F;
const stops=destinations(m,nav).filter(t=>t.d==='F');
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' vs '+b);

test('Each double cot and tubular crew rack has reachable access from its door',()=>{
  let tested=0;
  for(const r of p.rooms){
    const racks=r.furnishings?.filter(t=>['steerage','cot','singleRack'].includes(t.kind));
    if(!racks?.length)continue;
    const local=stops.find(t=>t.room===r);
    assert.ok(local,r.id);
    const paths=reach({...nav,supports:(x,y,d)=>inside([x,y],r.ring)?nav.supports(x,y,d):[]},'F',.05);
    paths.flood(local.p,'room');
    for(const q of racks){
      const co=Math.cos(q.angle),si=Math.sin(q.angle);
      assert.ok([-.62,-.25,0,.25,.62].some(u=>[.527,.565].some(v=>{
        const a=nav.at(q.x+u*co-v*si,q.y+u*si+v*co,'F');
        return a&&!nav.reason(a)&&paths.label(a);
      })),q.id);
      tested++;
    }
  }
  assert.ok(tested>=368);
});


test('F thresholds, occupied floors, bulkhead openings and landing continuity',()=>{
  assert.deepEqual(planAudit(m,nav,'F'),[]);
  assert.deepEqual(traversals(m,nav).filter(t=>!t.ok).map(t=>t.id),[]);
  assert.deepEqual(p.lights.cut,[]);
  for(const wall of panels.filter(t=>t.d==='F'&&t.door)){
    const x=(wall.a[0]+wall.b[0])/2,y=wall.door.y;
    const a=nav.at(x-.3,y,'F'),b=nav.at(x+.3,y,'F');
    assert.ok(!['A','B','P'].includes(wall.door.ref));
    assert.ok(a&&b&&walkEdge(nav,a,b)&&walkEdge(nav,b,a),wall.id+' '+y);
  }
});

test('Report p. 14 constrains through doors even where the printed passages line up',()=>{
  for(const [d,letters] of [['E','KKLLMMNNO'],['F','CDFFHHJJMN'],['G','']]){
    const list=panels.filter(q=>q.d===d&&q.door).map(t=>t.door);
    assert.equal(list.map(t=>t.ref).sort().join(''),letters);
    assert.throws(()=>checkCrossings(d,list.concat({ref:'A'})),LayoutConflict);
    if(list.length)assert.throws(()=>checkCrossings(d,list.slice(1)),LayoutConflict);
  }
  for(const d of ['C','D','E','F','G']){
    const all=m.ports.filter(t=>t.d===d);
    for(const q of upperDivisions(d).filter(t=>t.active))
      for(const t of all)assert.ok(Math.abs(t.x-q.x)>t.rx+.04,t.id);
  }
  const light=m.ports.find(t=>t.id==='F-085');
  assert.ok(light.comparison.delta<-.15&&light.comparison.delta>-.21);
  assert.throws(()=>middleLights([{...light.comparison.original,x:light.x+1}]),LayoutConflict);
});

test('After accommodation has separate stairs either side of O and no assumed through route behind P',()=>{
  const paths=reach(nav,'F',.18);
  const after=stops.filter(t=>t.p.x<currentFrame.station('K'));
  paths.flood(stops.find(t=>t.id==='second-F').p,'Second');
  const third=stops.find(t=>t.id==='aft-third-F');
  assert.ok(!paths.label(third.p));
  paths.flood(third.p,'Third');
  const officer=stops.find(t=>t.id==='office-F');
  const starboard=stops.find(t=>t.id==='f-chief-engineer-quarters');
  assert.ok(!paths.label(officer.p)&&!paths.label(starboard.p));
  paths.flood(officer.p,'Office');
  assert.ok(!paths.label(starboard.p));
  paths.flood(starboard.p,'Chief');
  const aft=after.filter(t=>!paths.label(t.p));
  assert.equal(aft.length,4);
  assert.ok(aft.every(t=>t.p.x<p.aft.P));
  paths.flood(aft[0].p,'Local');
  assert.deepEqual(after.filter(t=>!paths.label(t.p)).map(t=>t.id),[]);
  const cabins=p.rooms.filter(t=>t.id.startsWith('f-aft-room-'));
  assert.equal(cabins.length,95);
  assert.equal(cabins.reduce((n,t)=>n+t.berths,0),322);
  assert.ok(cabins.every(t=>t.observation&&t.source&&t.purpose&&t.bays.length));
  assert.ok(p.thresholds.filter(t=>p.ids.get(t.id).a<p.engineers.K-.01).every(t=>t.axis<1.36&&t.read.raw&&t.read.local));
  for(const o of p.openings.filter(t=>t.owner.purpose==='water closet'))
    assert.ok(!o.shared.some(k=>p.ids.get(k)?.berths));
});

test('Move N then run out of space for the next cabin',()=>{
  const changed=dx=>middlePlan(m,{...currentFrame,station:id=>currentFrame.station(id)+(id==='N'?dx:0)});
  const r=changed(.127).ids.get('f-aft-room-045');
  near(r.b-p.ids.get(r.id).b,.127);
  assert.throws(()=>changed(12),e=>e instanceof LayoutConflict&&e.axis==='X');
});

test('Forward passenger bays connect on the port side. Mail and firemen have separate routes',()=>{
  const paths=reach(nav,'F',.14);
  const lane=stops.filter(t=>t.p.x>=p.fore.E&&t.p.x<p.fore.B);
  paths.flood(stops.find(t=>t.id==='open-f-F').p,'Court');
  const mail=stops.find(t=>t.id==='court-side-F');
  assert.ok(!paths.label(mail.p));
  paths.flood(mail.p,'Mail');
  assert.ok(lane.length>=87);
  assert.deepEqual(lane.filter(t=>!paths.label(t.p)).map(t=>t.id),[]);
  const fire=stops.find(t=>t.id==='f-watch-three');
  assert.ok(fire&&!paths.label(fire.p));
  paths.flood(fire.p,'Watch');
  assert.deepEqual(stops.filter(t=>t.p.x>=p.fore.B&&!paths.label(t.p)).map(t=>t.id),[]);
  const watch=fire.room;
  assert.equal(berthCount(watch),53);
  assert.equal(watch.furnishings.filter(t=>t.kind==='singleRack').length,1);
  const r=p.rooms.filter(t=>t.a>=p.fore.E-.01&&t.berths);
  assert.equal(r.reduce((n,t)=>n+berthCount(t),0),401);
  assert.ok(p.comparisons.filter(t=>p.ids.get(t.id).a>=p.fore.E-.01).every(t=>t.max<1));
  assert.ok(p.thresholds.filter(t=>p.ids.get(t.id).a>=p.fore.E-.01).every(t=>t.axis<1.5));
});

test('Working landing has two return risers. The signed Grand stair rises without a backwards step',()=>{
  assert.deepEqual(traversals(m,nav).filter(t=>t.backstep),[]);
  const {a,b,hi,lo,mid}=m.baths.landing;
  const at=y=>nav.at((a+b)/2,y,'F');
  const start=at(lo-.183),end=at(hi-.139);
  near(start.z-end.z,m.report.floorDrop);
  near(start.z-at((lo+mid)/2).z,m.report.floorDrop/2);
  assert.ok(walkEdge(nav,start,end)&&walkEdge(nav,end,start));
});

test('The 30 × 14 ft well follows its frames, clears G and removes only F plate',()=>{
  const q=m.baths.pool;
  near(q.length,9.144);near(q.width,4.2672);
  assert.ok(!nav.at(q.x,q.y,'F'));
  const low=nav.at(q.x,q.y,'G');
  assert.ok(low.z<q.bottom-.12&&nav.reason(low)===q.name);
  const shifted=dx=>({...currentFrame,station:id=>currentFrame.station(id)+dx});
  const v=poolOpening(m,m.ship,shifted(.27));
  near(v.a-q.a,.27);near(v.b-v.a,q.length);
  assert.throws(()=>poolOpening(m,m.ship,currentFrame,2.25),e=>e instanceof LayoutConflict&&e.axis==='Z');
});

test('the ruler constrains the well, not the water, and leaves supporting space on G',()=>{
  const q=m.baths.pool;
  const scale=6*.3048/(404-270);
  assert.ok(Math.abs(q.rim[1]-q.bottom-(404-240)*scale)<.028);
  near(q.rim[0]-q.line,.21);
  for(const [x,y] of q.outline)assert.ok(q.bottom-.09-height(m,'G',x,y)>.10);
  const lifted={...m.ship,floors:m.ship.floors.map(f=>f.d==='F'?{
    ...f,strips:f.strips.map(s=>({...s,z:(...args)=>s.z(...args)+.02}))
  }:f)};
  const changed=poolOpening(m,lifted);
  near(changed.bottom,q.bottom+.02);
  near(changed.rim[1]-changed.bottom,q.rim[1]-q.bottom);
  const [after,fore]=poolFlights(q);
  near(after.at(.484,after.n)[2],fore.at(.484,fore.n)[2]);
});

test('the casing side has six pillars, low box fronts and a clear passage',()=>{
  const q=m.baths.pool,r=p.ids.get('f-swimming'),posts=poolPosts(q);
  assert.equal(posts.length,6);
  for(const [i,{x,y,radius}] of posts.entries()){
    assert.ok(y-radius>q.hi+.076);
    near(x,q.a+(2*i+1)*.762);
    // Probe on the aisle side, outside the tank's own collision margin.
    assert.equal(nav.reason(nav.at(x,y+.14,'F')),'F/swimming/post');
    assert.equal(nav.reason(nav.at(x,(y+r.hi)/2,'F')),'');
  }
  const shifted=poolPosts({...q,a:q.a+.28,hi:q.hi-.057});
  near(shifted[0].x,posts[0].x+.28);near(shifted[0].y,posts[0].y-.057);
  const doors=m.doors.leaves.filter(t=>t.o.shared.includes(r.id));
  assert.equal(doors.filter(t=>t.o.dressingScreen).length,15);
  assert.equal(doors.find(t=>t.id===r.id).hinge,1);
  for(const t of doors.filter(t=>t.o.dressingScreen)){
    near(t.o.height,boxHead);
    assert.ok(height(m,'E',t.cx,t.cy)-t.low-t.h>.78);
    assert.ok(t.room.dressingScreen);
  }
  assert.equal(m.doors.leaves.filter(t=>t.o.dressingScreen&&!t.o.shared.includes(r.id)).length,0);
});

test('exposed rivet crowns project into the bath and both sides of the A promenade',()=>{
  const batch=new Batch(),heads=[];
  const rod=batch.rod.bind(batch);
  batch.rod=(key,a,b,r,...rest)=>{
    if(key==='white'&&Math.abs(r-.014*.94)<1e-8)heads.push([a,b]);
    rod(key,a,b,r,...rest);
  };
  weatherSides(batch,m,'A');
  for(const s of [-1,1]){
    const side=heads.filter(([a])=>Math.abs(a[1]*s-m.weather.width+.1225+.014*.23)<1e-6);
    assert.ok(side.length>12);
    for(const [a,b] of side)assert.ok((a[1]-b[1])*s>.007);
  }
  const wall=new Batch(),top=new Batch(),lamps=[],r=p.ids.get('f-swimming');
  const fasteners=[],emit=wall.rod.bind(wall);
  wall.rod=(key,a,b,r,...rest)=>{
    if(key==='paint'&&r<.02&&b[0]<a[0])fasteners.push(a);
    emit(key,a,b,r,...rest);
  };
  bathCeiling(wall,top,m,r,lamps);
  const first=m.baths.pool.hi+.133;
  const front=r.b-.057+.012;
  const plate=fasteners.filter(([x,y])=>x>front-.05&&y<first&&y>first-4*.762);
  const rows=Map.groupBy(plate,([,,z])=>Math.round(100*z));
  assert.ok(rows.size>=4&&rows.size<10);
  for(const row of rows.values()){
    const ys=row.map(([,y])=>y);
    assert.ok(Math.max(...ys)-Math.min(...ys)>2.5);
    assert.ok(row.every(([x])=>Math.abs(x-front)<.001));
  }
  assert.equal(lamps.length,10);
  assert.equal(lamps.filter(t=>t.x>m.baths.pool.b&&t.y>m.baths.pool.lo&&t.y<m.baths.pool.hi).length,2);
  assert.ok(lamps.every(t=>t.fixture==='bareBulb'&&t.r===r));
});

test('the pool return follows the forward wall and blocks only its own corner',()=>{
  const r=p.ids.get('f-swimming'),q=m.baths.pool,c=r.poolReturn;
  near(bathReturn({...r,b:r.b+.17},q).a,c.a+.17);
  near(bathReturn(r,{...q,lo:q.lo+.08}).hi,c.hi+.08);
  assert.throws(()=>bathReturn({...r,b:q.b+1},q),e=>e instanceof LayoutConflict&&e.axis==='X');
  assert.throws(()=>bathReturn(r,{...q,lo:r.lo+.17}),e=>e instanceof LayoutConflict&&e.axis==='Y');
  assert.equal(nav.reason(nav.at(c.a+.29,c.hi-.32,'F')),'F/swimming/return');
  assert.equal(nav.reason(nav.at(c.a-.44,c.hi-.32,'F')),'');
  for(const light of r.sidelights)assert.ok(light.x+light.rx<c.a);
});

test('the pale grip joins the deck posts at both flights and runs level between them',()=>{
  const q=m.baths.pool,pts=stepGrip(q,poolFlights(q));
  near(pts[6][2],pts[7][2]);
  for(const end of [pts,pts.slice().reverse()]){
    for(let k=2;k<=6;k++)assert.ok(end[k][2]<end[k-1][2]);
    assert.ok(end[0][1]<q.lo&&end[4][1]>q.lo);
  }
  const lifted={...q,bottom:q.bottom+.08,rim:q.rim.map(z=>z+.08)};
  stepGrip(lifted,poolFlights(lifted)).forEach((p,i)=>near(p[2],pts[i][2]+.08));
});

test('Third-class dining preserves 100 feet, 473 seats, pantry access and both reserved approaches',()=>{
  const {aftRoom,forward,start,G,reserve}=p.mess;
  near(G-start,30.48);
  const rows=[aftRoom,forward];
  const all=rows.flatMap(r=>r.furnishings);
  assert.equal(all.filter(t=>t.kind==='spindle').length,473);
  assert.equal(all.filter(t=>t.kind.startsWith('refectory')).length,24);
  assert.equal(p.outfit.conflicts.filter(t=>t.path.includes('f-third-dining')).length,0);
  const paths=reach(nav,'F',.173);
  paths.flood(stops.find(t=>t.id==='wing-3-F').p,'Galley');
  for(const t of stops.filter(t=>t.p.x>=p.mess.J&&t.p.x<G))assert.ok(paths.label(t.p),t.id);
  for(const [i,x] of reserve.limits.entries()){
    for(const [a,b] of reserve.lanes){
      const q=nav.at(x+(i?.419:-.419),(a+b)/2,'F');
      assert.ok(q&&!nav.reason(q)&&paths.label(q));
    }
  }
  const flange=p.lights.near.filter(t=>t.light==='F-053');
  assert.equal(flange.length,2);
  assert.ok(flange.every(t=>t.clearance>.042));
});

test('F baths serve all rooms, including both wings and the full row of dressing boxes',()=>{
  const area=p.rooms.filter(t=>t.a>=p.mess.G&&t.b<=p.fore.E);
  assert.equal(area.length,47);
  const {cold,cooks,stewards,bathing,pool}=p.baths;
  assert.equal(berthCount(cooks)+berthCount(stewards),57);
  assert.equal(cold.furnishings.filter(t=>t.kind==='divan').length,4);
  assert.equal(area.filter(t=>t.purpose==='dressing cubicle').length,13);
  assert.equal(p.outfit.conflicts.filter(q=>area.some(r=>q.path.includes('/'+r.id+'/'))).length,0);
  const paths=reach(nav,'F',.14);
  const flood=id=>paths.flood(stops.find(t=>t.id===id).p,id);
  flood('grand-F');
  assert.ok(paths.label(stops.find(t=>t.id==='wing-1-F').p));
  assert.ok(!paths.label(stops.find(t=>t.id==='wing-2-F').p));
  flood('wing-2-F');
  for(const t of area){
    const s=stops.find(u=>u.room===t);
    assert.ok(s&&paths.label(s.p),t.id);
    const diff=p.comparisons.find(c=>c.id===t.id);
    if(diff)assert.ok(diff.max<.78&&diff.local&&diff.raw,t.id);
  }
  // A visitor centred on the previous inboard probe would now pass
  // through the rail. Prove that it blocks them and that the full
  // route at the same distance from the rail as before stays connected.
  assert.equal(nav.reason(nav.at(pool.x,pool.hi+.384,'F')),'F/swimming/rail');
  for(let i=0;i<=40;i++){
    const x=pool.a-.44+(pool.length+.88)*i/40;
    for(const y of [pool.lo-.384,pool.hi+.46]){
      const q=nav.at(x,y,bathing.d);
      assert.ok(q&&!nav.reason(q)&&paths.label(q));
    }
  }
});
