import {test} from 'node:test';
import assert from 'node:assert/strict';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk} from '../src/walk/assembly.js';
import {Batch} from '../src/walk/batch.js';
import {drawCargo} from '../src/walk/cargo.js';
import {deckGear,cargoLids} from '../src/ship/cargo.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';
import {currentFrame} from '../alignment/published-electric.mjs';

const {model:m,nav}=await compileWalk(spec);
const {hatches,gear,checks}=m.cargo;

test('covers follow the clear opening on every level, including the divided hatch',()=>{
  assert.equal(hatches.length,42);
  assert.equal(hatches.filter(q=>q.upper).length,7);
  assert.equal(hatches.filter(q=>q.material==='steel').length,1);
  for(const q of hatches){
    const cut=m.ship.floors.find(f=>f.d===q.d).holes.find(t=>t.name===q.name);
    assert.deepEqual(q.ring,cut.outline);
    assert.ok(nav.obstacles.some(o=>o.id===q.path&&o.a===q.a&&o.h===q.hi));
    for(const a of q.additions){
      const p=nav.at((a.a+a.b)/2,(a.lo+a.hi)/2,q.d);
      assert.equal(nav.blocked(p.x,p.y,p.z),q.path);
    }
  }
  const fifth=hatches.find(t=>t.n===5&&t.upper);
  assert.equal(fifth.b,m.houses.C.ids.get('c-second-aft').a);
  assert.equal(checks.length,7);
  for(const q of checks){
    assert.ok(Math.max(...q.axis.map(Math.abs))<.32);
    assert.ok(Math.max(...q.local.map(Math.abs))<.38);
    assert.ok(q.raw.every(Number.isFinite));
  }
});

test('working radii, independent gear counts, physical bases and render data',()=>{
  const cranes=gear.filter(t=>t.kind==='crane');
  assert.equal(cranes.length,8);
  assert.equal(cranes.filter(t=>t.capacity===2.5).length,6);
  assert.equal(gear.filter(t=>t.steam).length,3);
  assert.equal(gear.filter(t=>t.steam===false).length,4);
  for(const t of gear){
    const p=nav.at(t.x,t.y,t.d);
    assert.equal(nav.blocked(t.x,t.y,p.z),t.path);
  }
  for(const t of cranes){
    assert.ok(Math.abs(Math.hypot(t.tip[0]-t.x,t.tip[1]-t.y)-Math.hypot(t.working-t.pivot,t.radius))<1e-6);
    assert.equal(cranes.find(q=>q.n===t.n&&q.s!==t.s).y,-t.y);
  }
  for(const {d} of m.ship.floors){
    const b=new Batch();
    drawCargo(b,m,d);
    for(const g of b.groups.values())assert.ok(g.pos.every(Number.isFinite)&&g.uv.every(Number.isFinite));
  }
});

test('moving a station carries the crane, a sheared hatch or missing deck is rejected',()=>{
  const first=gear.find(q=>q.n===5);
  const shifted=deckGear(m,{...currentFrame,station:k=>currentFrame.station(k)+(['N','O'].includes(k)?.08:0)});
  const t=shifted.gear.find(q=>q.path===first.path);
  assert.ok(Math.abs(t.x-first.x-.08)<1e-6);
  assert.equal(t.radius,first.radius);
  const floors=m.ship.floors.map(f=>({...f,holes:f.holes.map(t=>
    f.d==='C'&&t.name==='No. 1 hatch'?{...t,a:t.a+.06}:t)}));
  assert.throws(()=>cargoLids({floors}),e=>e instanceof LayoutConflict&&e.path.includes('No. 1')&&e.axis==='X');
  const narrow=m.ship.floors.map(f=>({...f,strips:f.strips.map(t=>({...t,width:()=>1}))}));
  assert.throws(()=>deckGear({...m,ship:{floors:narrow}}),e=>e instanceof LayoutConflict&&e.axis==='Y');
});

import {moorings,dockingBridge} from '../src/ship/mooring.js';
import {drawMoorings} from '../src/walk/mooring.js';
import {destinations} from '../src/walk/places.js';

test('dock stair reaches the wheel and returns to the poop by actual steps',()=>{
  const q=m.moorings.bridge,y=(q.side+q.inner)/2;
  const start=nav.at(q.start-.33,y,'B');
  const forward=nav.move(start,q.end+.39-start.x,0,false);
  assert.equal(forward.id,q.id);
  assert.equal(forward.z,q.z);
  const back=nav.move(forward,start.x-forward.x,0,false);
  assert.ok(Math.abs(back.z-start.z)<.001);
  const across=nav.move(forward,0,-.838-y,false);
  assert.ok(Math.abs(across.y+.838)<.01);
  assert.equal(across.z,q.z);
  assert.equal(nav.at(q.centre,0,'B').z,q.z);
  const places=destinations(m,nav);
  for(const id of ['stern','docking','bow','foremast','anchor']){
    const t=places.find(t=>t.id===id);
    assert.ok(t&&!nav.reason(t.p),id);
  }
  assert.equal(places.find(t=>t.id==='docking').p.z,q.z);
});

test('metrical fittings and level bridge follow the local deck height and flag an impossible stair',()=>{
  const b=new Batch();
  drawMoorings(b,m);
  for(const g of b.groups.values())assert.ok(g.pos.every(Number.isFinite)&&g.uv.every(Number.isFinite));
  const {bridge,items,lines}=m.moorings;
  const floors=m.ship.floors.map(f=>f.d!=='B'?f:{...f,strips:f.strips.map(t=>({...t,z:(...p)=>t.z(...p)+.13}))});
  const trial=moorings({floors},m.cargo);
  assert.ok(Math.abs(trial.bridge.z-bridge.z-.13)<1e-6);
  assert.equal(items.filter(t=>t.kind==='capstan').length,8);
  assert.equal(lines.filter(t=>t.kind==='chain').length,2);
  for(const [i,t] of items.entries()){
    assert.ok(Math.abs(trial.items[i].z-t.z-.13)<1e-6);
    assert.equal(trial.items[i].w,t.w);
    assert.ok(nav.blocked(t.x,t.y,t.z),t.id);
  }
  const poop=floors.find(t=>t.d==='B').strips[0];
  assert.throws(()=>dockingBridge({...poop,width:()=>2},m.cargo.traces),
    e=>e instanceof LayoutConflict&&e.axis==='Y'&&e.path===bridge.id);
});
