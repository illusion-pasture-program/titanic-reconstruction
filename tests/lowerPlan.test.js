import test from 'node:test';
import assert from 'node:assert/strict';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {currentFrame} from '../alignment/published-electric.mjs';
import {compileWalk} from '../src/walk/assembly.js';
import {berthCount} from '../src/ship/furniture.js';
import {inside} from '../src/ship/partitions.js';
import {planAudit} from '../src/walk/planAudit.js';
import {courtLevel,workingDivisions} from '../src/ship/court.js';
import {lowerPlan} from '../src/ship/lowerPlan.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';
import {traversals} from '../src/walk/traverse.js';
import {reach} from '../src/walk/reach.js';
import {destinations} from '../src/walk/places.js';

const {model:m,nav}=await compileWalk(spec),p=m.houses.G;
const stops=destinations(m,nav).filter(t=>t.d==='G');
const stop=id=>stops.find(t=>t.id===id).p;
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' vs '+b);

test('No travel through watertight steel on G, no passage blocked by a berth or stair',()=>{
  assert.deepEqual(p.passages,[]);
  assert.deepEqual(p.lights.cut,[]);
  assert.deepEqual(planAudit(m,nav,'G'),[]);
  assert.deepEqual(traversals(m,nav).filter(t=>!t.ok||t.backstep).map(t=>t.id),[]);
  for(const r of p.rooms)assert.ok(r.purpose&&r.name&&r.bays.length,r.id);
});

test('Retain all 62 marks but compile the 60 rooms for 186 in the inquiry between P and N',()=>{
  const {P,O,N}=p.aft;
  const all=p.marks.filter(t=>t.id.startsWith('g-aft-room-'));
  const rooms=p.rooms.filter(t=>t.id.startsWith('g-aft-room-'));
  assert.equal(all.length,62);
  assert.equal(all.reduce((n,t)=>n+t.places,0),198);
  assert.equal(rooms.length,60);
  assert.equal(rooms.reduce((n,t)=>n+t.berths,0),186);
  const paths=reach(nav,'G',.14);
  paths.flood(stop('aft-third-G'),'aft');
  assert.ok(!paths.label(stop('second-g-G')));
  paths.flood(stop('second-g-G'),'forward');
  assert.equal(paths.label(stop('aft-gf-G')),'forward');
  for(const r of rooms){
    assert.ok(r.a>=P&&r.b<=N&&r.observation,r.id);
    assert.equal(berthCount(r),r.observation.places,r.id);
    if(r.shellSide)assert.ok(r.sidelights.length,r.id);
    assert.equal(paths.label(stop(r.id)),r.a<O?'aft':'forward',r.id);
  }
  for(const t of p.thresholds.filter(t=>t.id.startsWith('g-aft-room-')))assert.ok(t.axis<.84&&t.raw&&t.local);
});

test('Walk to the open side of each double berth from the threshold, including the staggered pairs',()=>{
  let count=0;
  for(const r of p.rooms){
    const racks=r.furnishings?.filter(t=>['cot','steerage','singleRack'].includes(t.kind));
    if(!racks?.length)continue;
    const path=reach({...nav,supports:(x,y,d)=>inside([x,y],r.ring)?nav.supports(x,y,d):[]},'G',.05);
    path.flood(stop(r.id),'door');
    for(const t of racks){
      const x=Math.cos(t.angle),y=Math.sin(t.angle);
      assert.ok([-.62,-.25,0,.25,.62].some(u=>[.527,.565].some(v=>{
        const q=nav.at(t.x+u*x-v*y,t.y+u*y+v*x,'G');
        return q&&!nav.reason(q)&&path.label(q);
      })),t.id);
      count++;
    }
  }
  assert.ok(count>=92);
});

test('A shifted division moves both adjoining rows. An impossible bay is reported',()=>{
  const changed=dx=>lowerPlan(m,{...currentFrame,station:id=>currentFrame.station(id)+(id==='O'?dx:0)});
  const shifted=changed(.098);
  for(const [id,k] of [['g-aft-room-022','b'],['g-aft-room-025','a']])
    near(shifted.ids.get(id)[k]-p.ids.get(id)[k],.098);
  assert.throws(()=>changed(4),e=>e instanceof LayoutConflict&&e.axis==='X');
});

test('Lower provision spaces retain insulation, measured tank pairs and segregated access',()=>{
  const {N,M,K}=p.div;
  const cells=p.rooms.filter(t=>t.a>=N-.001&&t.b<K+.001);
  const paths=reach(nav,'G',.156);
  paths.flood(stop('stores-g-G'),'cold');
  assert.ok(!paths.label(stop('g-flour')));
  assert.equal(p.stores.jackets.length,10);
  for(const t of cells){
    assert.equal(p.outfit.conflicts.filter(q=>q.path.includes('/'+t.id+'/')).length,0,t.id);
    const check=p.comparisons.find(q=>q.id===t.id);
    if(check)assert.ok(check.max<.601&&check.local&&check.raw,t.id);
    if(t.cold&&t.a<M)assert.equal(paths.label(stop(t.id)),'cold',t.id);
  }
  for(const t of p.thresholds.filter(t=>cells.some(q=>q.id===t.id)))assert.ok(t.axis<.28,t.id);
  const eq=p.stores.oil.furnishings;
  assert.equal(eq.length,6);
  for(const [j,mark] of p.stores.tanks.entries()){
    near(eq[j].x,mark.x);near(eq[j].y,mark.y);
    assert.ok(mark.readings.every(t=>t.axis&&t.raw&&t.local));
  }
  paths.flood(stop('g-workshop'),'work');
  assert.equal(paths.label(stop('g-engineers-starboard')),'work');
  assert.ok(!paths.label(stop('g-engineers-port')));
  paths.flood(stop('g-engineers-port'),'oil');
  for(const k of ['paint','brine-tank','engine-oil-tank-room'])assert.equal(paths.label(stop('g-'+k)),'oil');
});

test('Court and gallery occupy the same watertight compartment. Follow the real flight to both doorways',()=>{
  const {court,back}=p;
  const {from,to}=m.net.routes.find(t=>t.name==='gallery');
  assert.deepEqual(from,['D-C/G']);
  assert.deepEqual(to,['D-C/F']);
  assert.ok(Math.abs(court.w-30*.3048)<.017);
  near(court.h,20*.3048);
  const tread=traversals(m,nav).find(q=>q.id==='gallery'&&q.dir===1);
  const lower=reach(nav,'G',.11),upper=reach(nav,'F',.11);
  lower.flood(stop('gallery-G'),'lower');
  upper.flood(tread.q,'upper');
  assert.equal(lower.label(stop(court.id)),'lower');
  for(const id of ['gallery','court-side-F']){
    const where=destinations(m,nav).find(t=>t.id===id);
    assert.equal(upper.label(where.p),'upper',id);
  }
  for(const x of [court.a+.43,court.b-.42])near(nav.at(x,-1,'G').z,court.z);
  const moved={...currentFrame,station:id=>currentFrame.station(id)+(id==='D'?.067:0)};
  near(workingDivisions('G',moved).find(q=>q.id==='D').offsets[1][1],back+.067);
  assert.throws(()=>courtLevel(court,x=>x*.06,()=>18),e=>e instanceof LayoutConflict&&e.axis==='Z');
});

test('G forward capacity and access. Keep the open-berth plate separate from the partition study',()=>{
  const paths=reach(nav,'G',.14);
  assert.deepEqual(p.missing,[]);
  for(const [key,total,rooms,id] of [['DC',34,7,'port-g-G'],['CB',106,26,'forward-third-G-s']]){
    const row=p.forward.third.filter(t=>t.group===key);
    assert.equal(row.length,rooms);
    assert.equal(row.reduce((n,r)=>n+berthCount(r),0),total);
    assert.ok(!paths.label(stop(id)));
    paths.flood(stop(id),key);
    for(const r of row){
      assert.equal(paths.label(stop(r.id)),key,r.id);
      assert.match(r.status,/Inferred/);
      assert.ok(!r.observation);
    }
  }
  assert.equal(berthCount(p.forward.lead),15);
  assert.equal(berthCount(p.forward.grease),30);
  assert.equal(p.ids.get('g-chain-locker').a,m.houses.F.ids.get('f-chain-locker').a);
  const t=traversals(m,nav).find(t=>t.id==='port-g'&&t.dir===1),f=reach(nav,'F',.144);
  f.flood(t.q,'port');
  assert.equal(f.label(destinations(m,nav).find(s=>s.id==='open-f-F').p),'port');
  for(const q of m.port.readings)for(const [i,v] of q.points.entries()){
    assert.ok(v.raw&&v.local);
    assert.ok(Math.abs(v.axis[0]-(i?m.port.b:m.port.a))<.132);
    assert.ok(Math.abs(v.axis[1]-(i?m.port.lo:m.port.hi))<.435);
  }
});

test('Both mail stairs, letters office and baggage store can be reached from the same vestibule',()=>{
  const path=reach(nav,'G',.12);
  path.flood(stop('mail-f-G'),'mail');
  const t=traversals(m,nav).find(t=>t.id==='mail-o'&&t.dir===1);
  assert.equal(path.label(t.q),'mail');
  for(const key of ['letters','lobby','office','bag'])assert.equal(path.label(stop(p.mail[key].id)),'mail');
  for(const key of ['gallery-G','port-g-G'])assert.ok(!path.label(stop(key)));
  assert.equal(p.mail.office.furnishings.filter(q=>q.kind==='sorting').length,4);
  assert.equal(p.mail.bag.furnishings.length,41);
  assert.equal(p.outfit.conflicts.filter(t=>t.mark).length,0);
});
