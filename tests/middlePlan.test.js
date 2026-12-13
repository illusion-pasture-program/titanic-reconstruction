import test from 'node:test';
import assert from 'node:assert/strict';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {currentFrame} from '../alignment/published-electric.mjs';
import {compileWalk} from '../src/walk/assembly.js';
import {berthCount} from '../src/ship/furniture.js';
import {inside} from '../src/ship/partitions.js';
import {planAudit} from '../src/walk/planAudit.js';
import {middlePlan} from '../src/ship/middlePlan.js';
import {poolOpening,middleLights} from '../src/ship/bathFloors.js';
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
  for(const x of [pool.a-.44,pool.x,pool.b+.44]){
    for(const y of [pool.lo-.384,pool.hi+.384]){
      const q=nav.at(x,y,bathing.d);
      assert.ok(q&&!nav.reason(q)&&paths.label(q));
    }
  }
});
