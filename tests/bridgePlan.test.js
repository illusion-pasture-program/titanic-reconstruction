import test from 'node:test';
import assert from 'node:assert/strict';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk,roomAt} from '../src/walk/assembly.js';
import {planAudit} from '../src/walk/planAudit.js';
import {destinations} from '../src/walk/places.js';
import {reach} from '../src/walk/reach.js';
import {currentFrame} from '../alignment/published-electric.mjs';
import {outfit} from '../src/ship/furniture.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';
import {bridgePlan} from '../src/ship/bridgePlan.js';

const {model:m,nav,panels}=await compileWalk(spec),p=m.houses.B;
const stops=destinations(m,nav).filter(t=>t.d==='B');
const rooms=p.rooms.filter(r=>r.id.startsWith('cabin-b-'));

test('B retains every paper region, 99 numbered sleeping rooms and two sitting rooms',()=>{
  assert.equal(p.marks.length,227);
  assert.equal(p.reserved.length,1);
  assert.equal(p.reserved[0].observation.id,'b-service-early-restaurant-promenade');
  assert.equal(p.comparisons.length,226);
  assert.deepEqual(p.missing,[]);
  assert.ok(!panels.some(q=>q.d==='B'&&q.kind==='house'));
  assert.ok(p.rooms.every(t=>t.purpose&&t.bays.length));
  assert.equal(rooms.length,101);
  for(let i=1;i<=102;i++){
    const r=p.ids.get('cabin-b-'+i);
    if(i===13){assert.ok(!r);continue;}
    if(i===51||i===52){assert.equal(r.purpose,'private sitting room');continue;}
    const list=r.furnishings.map(t=>t.kind);
    assert.ok(list.includes('wash'),r.name);
    assert.equal(list.reduce((n,k)=>n+({bed:1,bedstead:1,bunk:2,berth:1}[k]??0),0),r.berths,r.name);
  }
  for(const r of p.rooms.filter(q=>q.purpose.includes('bathroom')))
    assert.ok(r.furnishings.some(t=>t.kind==='bath'),r.name);
  const revised=t=>p.ids.get(t.id).status==='Revised suite arrangement';
  assert.equal(p.comparisons.filter(revised).length,16);
  for(const q of p.comparisons.filter(revised)){
    assert.ok(q.max>1&&q.max<1.31,q.id);
    assert.ok(Math.max(...q.axis.slice(2).map(Math.abs))<.31);
  }
  const shifts=p.comparisons.filter(t=>t.max>.3&&!revised(t)).map(t=>t.id);
  assert.deepEqual(shifts.sort(),['cabin-b-48','cabin-b-44','cabin-b-42','cabin-b-21','cabin-b-15','cabin-b-17',
    'b-port-private-promenade-by-b52-b54-b56','b-restaurant-pantry'].sort());
  const panel=m.ship.spans.find(t=>t.from==='B'&&t.name==='Turbine');
  assert.equal(p.ids.get('b-restaurant-pantry').lo,Math.max(...panel.walls.flat(1).map(t=>t[1])));
  const bow=p.walls.filter(t=>t.shared.includes('b-cafe')&&t.shared.includes('b-restaurant')&&!t.axis);
  assert.equal(bow.length,12);
});

test('B ends and every served room are walkable in their own deck sections',()=>{
  assert.deepEqual(planAudit(m,nav,'B'),[]);
  const route=reach(nav,'B',.18);
  for(const origin of ['grand-B','second-B','bow','stern']){
    const start=stops.find(t=>t.id===origin).p;
    route.flood(start,origin);
    assert.equal(route.label(start),origin);
  }
  // The breakwater reaches both waterways. The foremast side is entered
  // from the well stairs, while the windlass side has its own stop.
  const stairs=m.report.climbs.filter(t=>t.to==='B'&&t.name.startsWith('fore-'));
  assert.equal(stairs.length,2);
  for(const c of stairs){
    const [x,y]=c.flights.at(-1).finish;
    const p=nav.at(x+.292,y,'B');
    assert.equal(nav.reason(p),'');
    if(c===stairs[0])route.flood(p,'well');
    assert.equal(route.label(p),'well');
  }
  for(const [id,origin] of [['docking','stern'],['cargo-6','stern'],['foremast','well'],['anchor','bow']])
    assert.equal(route.label(stops.find(t=>t.id===id).p),origin,id);
  for(const t of stops){
    assert.ok(route.label(t.p),t.id);
    if(t.room)assert.equal(roomAt(m,'B',t.p.x,t.p.y),t.room);
  }
  const served=new Set(stops.map(t=>t.room));
  for(const o of p.openings.filter(o=>o.type==='door'))assert.ok(served.has(o.owner),o.owner.id);
  assert.equal(stops.filter(t=>t.room).length,248);
});

test('B plate and stair landings remain continuous across the 74 photographed lights',()=>{
  for(const s of [-1,1]){
    const row=p.walls.filter(t=>t.axis==='X'&&t.p[1]*s>13).sort((a,b)=>a.p[0]-b.p[0]);
    let x=p.side.a;
    for(const t of row){
      assert.ok(Math.abs(t.p[0]-x)<.0001,t.owner.id);
      x=t.q[0];
    }
    assert.ok(Math.abs(x-p.side.b)<.0001);
  }
  const errors=p.photo.filter(t=>!t.control).map(t=>Math.abs(t.delta)).sort((a,b)=>a-b);
  assert.equal(errors.length,71);
  assert.ok(errors[35]<.2&&errors.at(-1)<.56);
});

test('a revised B section carries its room, both beds and window centres. Impossible partitions fail by axis',()=>{
  const shifted=n=>bridgePlan(m,{...currentFrame,station:k=>currentFrame.station(k)+(k==='K'?n:0)});
  const next=shifted(.12);
  outfit(next);
  const id='cabin-b-89',r=p.ids.get(id),q=next.ids.get(id);
  assert.ok(q.a-r.a>.04);
  assert.ok(next.photo.find(t=>t.owner===id).model-p.photo.find(t=>t.owner===id).model>.04);
  for(const bed of r.furnishings.filter(t=>t.kind==='bed'||t.kind==='bedstead')){
    const f=q.furnishings.find(t=>t.id===bed.id);
    assert.ok(f.x-bed.x>.04);
    assert.equal(bed.length,f.length);
    assert.equal(bed.breadth,f.breadth);
  }
  assert.throws(()=>shifted(-28),e=>e instanceof LayoutConflict&&e.axis==='X'&&!!e.path);
});

test('the revised suite divisions carry the actual furnishings. Broad dining seats cannot block a door',()=>{
  for(const n of [51,52]){
    const r=p.ids.get('cabin-b-'+n);
    assert.ok(r.w>4.9&&r.w<5.1);
    assert.equal(r.furnishings.length,11);
    assert.ok(r.furnishings.some(t=>t.kind===(r.id==='cabin-b-51'?'parlourHearth':'hearth')));
  }
  for(const id of ['b-cafe','b-second-smoke']){
    const r=p.ids.get(id);
    assert.ok(r.arrangement.every(t=>t.inferred&&!t.point));
    assert.equal(r.furnishings.length,r.arrangement.length);
  }
  const restaurant=p.ids.get('b-restaurant');
  assert.equal(restaurant.arrangement.length,202);
  assert.ok(restaurant.furnishings.length>=201);
  assert.equal(restaurant.furnishings.filter(q=>q.kind==='pier').length,4);
  for(const t of p.outfit.items)if(t.adjustment)
    assert.ok(Math.hypot(...t.adjustment)<=t.rule.limit+.00001);
  const other=bridgePlan(m,{...currentFrame,station:id=>currentFrame.station(id)+(id==='M'?.126:0)});
  outfit(other);
  const pieces=other.ids.get(restaurant.id).furnishings;
  const table=restaurant.furnishings.find(q=>q.kind==='cover6');
  const next=pieces.find(q=>q.id===table.id);
  assert.deepEqual(next.rule.point,table.rule.point);
  assert.ok(next.x>table.x+.006);
  assert.equal(next.length,table.length);
});

test('B finish geometry compiles and foliage keeps a physical scale across wide walls',async()=>{
  const {hotelCeiling,hotelLining}=await import('../src/walk/hotelFinish.js');
  const {Batch}=await import('../src/walk/batch.js');
  for(const r of p.rooms.filter(t=>t.arrangement)){
    const b=new Batch(),c=new Batch();
    hotelCeiling(b,c,m,r);
    for(const w of p.walls.filter(w=>w.shared.includes(r.id)))hotelLining(b,m,r,w);
    for(const data of [b,c])for(const [name,{pos}] of data.groups){
      assert.ok(pos.every(Number.isFinite),name);
      if(name==='leaf'){
        for(let j=0;j<pos.length;j+=9){
          const a=pos.slice(j,j+3);
          for(const k of [3,6])assert.ok(Math.hypot(...a.map((v,i)=>v-pos[j+i+k]))<.24);
        }
      }
    }
    if(r.id==='b-cafe')assert.ok(b.groups.get('leaf').pos.length>500);
  }
});
