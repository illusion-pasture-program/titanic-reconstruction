import test from 'node:test';
import assert from 'node:assert/strict';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk,roomAt} from '../src/walk/assembly.js';
import {planAudit} from '../src/walk/planAudit.js';
import {destinations} from '../src/walk/places.js';
import {reach} from '../src/walk/reach.js';
import {traversals} from '../src/walk/traverse.js';
import {currentFrame} from '../alignment/published-electric.mjs';
import {outfit} from '../src/ship/furniture.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';
import {upperPlan} from '../src/ship/upperPlan.js';
import {sidelights} from '../src/ship/sidelights.js';
import {skin,shellLining} from '../src/walk/plating.js';
import {height} from '../src/walk/structure.js';
import {ceilingAt} from '../src/walk/joinery.js';
import {axisPoint} from '../src/ship/partitions.js';
import {Batch} from '../src/walk/batch.js';

const {model:m,nav}=await compileWalk(spec),p=m.houses.C;
const stops=destinations(m,nav).filter(t=>t.d==='C');
const rooms=p.rooms.filter(r=>r.id.startsWith('cabin-c-'));
test('C keeps every original reading, every berth, and four-foot No. 1 bedsteads in all listed rooms',()=>{
  assert.equal(p.marks.length,293);
  assert.equal(p.comparisons.length,293);
  assert.deepEqual(p.missing,[]);
  assert.ok(p.comparisons.every(t=>t.max<(p.ids.get(t.id).x>p.first.b?1.53:t.id==='c-3lobby'?1.12:.47)));
  assert.equal(rooms.length,137);
  assert.equal(rooms.reduce((n,r)=>n+r.berths,0),313);
  assert.ok(p.rooms.every(t=>t.purpose&&t.bays.length));
  for(const r of rooms){
    const n=Number(r.id.slice(8));
    if(n===55||n===62){
      assert.equal(r.purpose,'private sitting room');
      assert.equal(r.furnishings.filter(t=>t.kind==='rose').length,4);
      continue;
    }
    const list=r.furnishings.map(t=>t.kind);
    assert.ok(list.includes('wash'),r.name);
    assert.equal(list.reduce((n,k)=>n+({bedstead:1,bed:1,bunk:2,berth:1}[k]??0),0),r.berths,r.name);
    const wide=r.furnishings.find(q=>q.kind==='bedstead');
    if(n%2?n>=57&&n<=93:n>=64&&n<=102){
      assert.equal(wide.breadth,1.2192);
      assert.equal(wide.rule.side,r.y>0?'starboard':'port');
    }else assert.ok(!wide,r.id);
  }
  for(const r of p.rooms.filter(q=>q.purpose.includes('bathroom')))
    assert.ok(r.furnishings.some(t=>t.kind==='bath'),r.name);
  const maids=p.ids.get('c-maids').furnishings;
  assert.equal(maids.filter(t=>t.kind==='cane').length,40);
  assert.equal(maids.filter(t=>t.kind==='staffTable').length,6);
  for(const q of maids)assert.ok(q.rule.point&&Math.hypot(...q.adjustment)<=q.rule.limit+.00001);
});

test('C room lights and lining match the hull apertures while retaining 1911 and photographic checks',()=>{
  const {fitted,retired,cut}=p.lights;
  assert.equal(retired.length,148);
  assert.equal(fitted.length,164);
  assert.equal(fitted.filter(t=>t.kind==='round').length,34);
  assert.equal(fitted.filter(t=>t.mirrored).length,82);
  assert.deepEqual(cut.filter(q=>q.light.startsWith('C-photo-')),[]);
  for(const t of fitted){
    assert.ok(m.ports.includes(t));
    const owner=p.ids.get(t.owner)??p.alleyEnds.find(e=>e.id===t.owner);
    assert.ok(owner.sidelights.includes(t));
    assert.equal(t.side>0,t.comparison===null);
    if(t.kind==='oval'){
      assert.equal(t.w,17*.0254);
      assert.equal(t.b,22*.0254);
    }
  }
  const errors=fitted.filter(t=>t.comparison&&!t.comparison.control).map(t=>Math.abs(t.comparison.delta)).sort((a,b)=>a-b);
  assert.equal(errors.length,76);
  assert.ok(errors[38]<.27&&errors.at(-1)<.90);
  const b=new Batch();
  skin(b,m.ports);
  assert.equal(p.alleyEnds.length,12);
  for(const r of [...p.alleyEnds,...p.rooms.filter(q=>q.shellSpan)])
    shellLining(b,r,x=>height(m,r.d,x),x=>ceilingAt(m,r,x,r.y));
  for(const g of b.groups.values())assert.ok(g.pos.every(Number.isFinite));
});

test('C supports every served first-class room and all stair approaches both ways',()=>{
  assert.deepEqual(planAudit(m,nav,'C'),[]);
  assert.deepEqual(traversals(m,nav).filter(t=>!t.ok),[]);
  const route=reach(nav,'C',.18);
  route.flood(stops.find(t=>t.id==='grand-C').p,'grand');
  const served=new Set();
  for(const t of stops.filter(t=>t.room&&t.room.x>p.first.a&&t.room.x<p.first.b)){
    assert.equal(route.label(t.p),'grand',t.id);
    assert.equal(roomAt(m,'C',t.p.x,t.p.y),t.room);
    served.add(t.room);
  }
  for(const o of p.openings.filter(q=>q.type==='door'&&q.owner.x>p.first.a&&q.owner.x<p.first.b))
    assert.ok(served.has(o.owner),o.owner.id);
  assert.equal(served.size,278);
  // The forward well is open to the forecastle. Its connection to
  // the enclosed deck runs via other decks.
  route.flood(stops.find(t=>t.id==='bridge-fore-C').p,'well');
  for(const t of stops)assert.ok(route.label(t.p),t.id);
  assert.equal(stops.filter(t=>t.room).length,302);
  for(const o of p.openings.filter(q=>q.type==='door')){
    assert.ok(route.label(nav.at(...axisPoint(o.axis,o.centre,o.k),'C')),o.owner.id);
  }
});

test('Moving L carries a suite, both lights and its fixed-width bedstead',()=>{
  const move=n=>upperPlan(m,sidelights(),{...currentFrame,station:k=>currentFrame.station(k)+(k==='L'?n:0)});
  const next=move(.12);
  outfit(next);
  const id='cabin-c-89',r=p.ids.get(id),q=next.ids.get(id);
  assert.ok(q.x-r.x>.1);
  assert.equal(q.sidelights.length,2);
  for(const [j,t] of q.sidelights.entries()){
    assert.ok(t.x-r.sidelights[j].x>.1);
    assert.equal(t.w,r.sidelights[j].w);
  }
  const bed=t=>t.furnishings.find(v=>v.kind==='bedstead');
  assert.ok(bed(q).x-bed(r).x>.08);
  assert.equal(bed(q).breadth,bed(r).breadth);
  assert.throws(()=>move(-25),e=>e instanceof LayoutConflict&&e.axis==='X'&&!!e.path);
});

test('Ends follow documented dimensions and distinct deck and overhead contours',()=>{
  const lib=p.ids.get('c-library');
  assert.ok(Math.abs(lib.w-40*.3048)<1e-6);
  assert.ok(Math.abs(lib.h-58*.3048)<1e-6);
  assert.equal(lib.furnishings.filter(t=>t.kind==='books').length,4);
  assert.equal(p.openings.filter(q=>q.owner===lib&&q.type==='window').length,12);
  for(const r of p.rooms.filter(t=>t.arrangement)){
    assert.equal(r.arrangement.length,r.furnishings.length,r.id);
  }
  for(const id of ['c-3general','c-3smoke']){
    assert.ok(Math.abs(p.ids.get(id).w-36*.3048)<1e-6);
  }
  const bow=p.rooms.filter(t=>t.shellSpan&&t.a>220);
  assert.equal(bow.length,7);
  const upper=m.ship.floors.find(t=>t.d==='B').strips.at(-1);
  for(const r of bow){
    const y=Math.max(Math.abs(r.observation.lo),Math.abs(r.observation.hi));
    assert.ok(Math.abs(upper.width(r.a)-y)<.43,r.id);
    assert.ok(y-Math.max(Math.abs(r.lo),Math.abs(r.hi))>.45,r.id);
  }
  assert.deepEqual(p.lights.cut,[]);
});
test('A forward frame carries both sides of a light, but only one is a photographic reading',()=>{
  const next=upperPlan(m,sidelights(),{...currentFrame,station:k=>currentFrame.station(k)+(k==='B'?.15:0)});
  const bow=plan=>plan.ends.fitted.filter(t=>t.afterFrame&&t.side<0);
  const row=bow(p);
  assert.equal(row.length,15);
  assert.equal(p.ends.fitted.filter(t=>t.kind==='box'&&t.side<0).length,12);
  for(const [i,q] of row.entries()){
    const mirror=p.ends.fitted.find(t=>t.side>0&&t.id===q.id);
    assert.equal(q.x,mirror.x);
    assert.equal(mirror.comparison,null);
    assert.ok(Math.abs(q.comparison.delta)<.49,q.id);
    assert.equal(bow(next)[i].w,q.w);
    if(q.afterFrame<134)assert.ok(bow(next)[i].x>q.x);
    else assert.equal(bow(next)[i].x,q.x);
  }
});
