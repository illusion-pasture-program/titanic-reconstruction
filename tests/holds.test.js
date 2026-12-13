import {test} from 'node:test';
import assert from 'node:assert/strict';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {currentFrame,liveRoom} from '../alignment/published-electric.mjs';
import {workingFlats} from '../src/ship/orlopFlats.js';
import {holdPlan} from '../src/ship/holds.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';
import {compileWalk} from '../src/walk/assembly.js';
import {destinations} from '../src/walk/places.js';
import {reach} from '../src/walk/reach.js';
import {planAudit} from '../src/walk/planAudit.js';
import {height} from '../src/walk/structure.js';
import {planArea} from '../src/ship/bays.js';

const {model:m,nav,panels}=await compileWalk(spec);
const p=m.houses.orlop,stops=destinations(m,nav);
const stop=id=>stops.find(t=>t.id===id).p;
const near=(v,h)=>assert.ok(Math.abs(v-h)<.0001,v+' vs '+h);

test('Orlop bays keep their surfaces, cargo compartments and furniture on the correct side of the steps',()=>{
  for(const d of ['orlop','lowerOrlop']){
    const plan=m.houses[d];
    assert.deepEqual(plan.missing,[]);
    assert.deepEqual(plan.outfit.conflicts,[]);
    assert.deepEqual(planAudit(m,nav,d),[]);
    for(const r of plan.rooms)assert.ok(r.purpose&&r.source&&r.status);
    const f=m.ship.floors.find(f=>f.d===d);
    near(f.faces.reduce((n,t)=>n+planArea(t),0),m.net.cells.filter(t=>t.d===d).reduce((n,t)=>n+t.area,0));
  }
  assert.ok(p.thresholds.every(q=>q.raw&&q.local&&q.axis<.18));
  assert.equal(panels.filter(t=>t.d==='orlop'&&t.door).length,1);
  const {C}=p.div;
  near(height(m,'orlop',C,0,C-1)-height(m,'orlop',C,0,C+1),.8);
  assert.ok(panels.some(t=>t.d==='orlop'&&t.id==='Bulkhead M'&&t.a[0]===liveRoom.fore));
  assert.ok(panels.some(t=>t.d==='orlop'&&t.id==='Bulkhead A'&&t.a[0]===p.div.A));
});

test('Boarding gives access to the specie room from the mail room without filling in the deck',()=>{
  const f=m.ship.floors.find(t=>t.d==='orlop');
  const q=f.holes.find(q=>q.name==='No. 3 hatch');
  const x=(q.a+q.b)/2;
  assert.ok(f.faces.every(([a,b,c])=>a[0]>=x||b[0]<=x||a[1]>0||c[1]<0));
  assert.equal(nav.at(x,0,'orlop').id,'orlop/No. 3 hatch');
  assert.equal(m.cargo.hatches.filter(t=>t.walkable).length,1);
  const path=reach(nav,'orlop',.132);
  path.flood(stop('mail-o-orlop'),'mail');
  for(const id of ['orlop-mail','orlop-baggage','orlop-no3','orlop-specie-room'])assert.equal(path.label(stop(id)),'mail',id);
  assert.ok(!path.label(stop('orlop-cargo-motor-cars')));
});

test('One WT door serves all aft stores, including both leaves at No. 5 and the electric gallery',()=>{
  const path=reach(nav,'orlop',.129);
  path.flood(stop('stores-o-orlop'),'aft');
  for(const t of stops.filter(q=>q.d==='orlop'&&q.p.x>p.div.O&&q.p.x<p.div.M))
    assert.equal(path.label(t.p),'aft',t.id);
  assert.ok(!path.label(stop('orlop-aft-cargo')));
  assert.equal(p.lock.doors.length,2);
  assert.equal(p.board.furnishings.filter(q=>q.kind==='controller').length,4);
  assert.equal(p.board.furnishings.filter(q=>q.kind==='feeder').length,25);
  assert.equal(nav.at(p.gap.a+.3,1,'orlop'),undefined);
});

test('Forepeak and switchboard flats respect changed parents and reject unavailable shelf or chain space',()=>{
  const old=m.ship.floors.find(t=>t.d==='orlop');
  const copy=()=>({floors:[{...old,strips:old.strips.filter(t=>!Object.values(m.flats).includes(t)),edges:[],faces:[]}]});
  const shifted=workingFlats(copy(),currentFrame,{...liveRoom,fore:liveRoom.fore-.12});
  near(shifted.shelf.b,m.flats.shelf.b-.12);
  assert.throws(()=>workingFlats(copy(),currentFrame,{...liveRoom,fore:liveRoom.M-.1}),LayoutConflict);
  assert.throws(()=>holdPlan(m,'orlop',{...currentFrame,station:k=>currentFrame.station(k)+(k==='A'?4:0)}),LayoutConflict);
});
