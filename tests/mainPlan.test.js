import test from 'node:test';
import assert from 'node:assert/strict';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {currentFrame} from '../alignment/published-electric.mjs';
import {compileWalk} from '../src/walk/assembly.js';
import {inside} from '../src/ship/partitions.js';
import {planAudit} from '../src/walk/planAudit.js';
import {mainPlan} from '../src/ship/mainPlan.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';
import {crossingCuts} from '../src/ship/crossings.js';
import {traversals} from '../src/walk/traverse.js';
import {reach,walkEdge} from '../src/walk/reach.js';
import {destinations} from '../src/walk/places.js';

const {model:m,nav,panels}=await compileWalk(spec),p=m.houses.E;
const cabins=p.rooms.filter(t=>t.id.startsWith('cabin-e-'));
const stops=destinations(m,nav).filter(t=>t.d==='E');
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' vs '+b);

test('All numbered E rooms have a purpose, their berths and a washstand',()=>{
  assert.equal(cabins.length,91);
  assert.equal(cabins.reduce((n,t)=>n+t.berths,0),238);
  assert.equal(cabins.filter(t=>t.sidelights).length,60);
  for(const r of cabins){
    assert.ok(r.purpose&&r.bays.length&&r.source&&r.observation);
    if(r.shellSpan)assert.ok(r.sidelights.length,r.name);
    assert.ok(r.furnishings.some(t=>t.kind==='wash'),r.name);
    const beds=r.furnishings.reduce((n,t)=>n+({bed:1,berth:1,bunk:2,sofaBerth:1}[t.kind]??0),0);
    assert.equal(beds,r.berths,r.name);
  }
  // The older E68 polygon includes a separate cell marked S.
  for(const t of p.comparisons.filter(t=>t.id.startsWith('cabin-e-')))
    assert.ok(t.max<(t.id==='cabin-e-68'?1.36:.603),t.id);
  assert.equal(p.lights.fitted.length,82);
  assert.equal(p.lights.retired.filter(t=>t.side===-1).length,60);
  assert.deepEqual(p.lights.retired.filter(t=>t.side===1).map(t=>t.id),['E-032']);
  assert.deepEqual(p.lights.cut,[]);
  const observed=p.lights.fitted.filter(t=>t.comparison);
  assert.equal(observed.length,52);
  assert.ok(observed.every(t=>Math.abs(t.comparison.delta)<.79));
});

test('Main deck thresholds, inclined casing faces and all stair approaches clear',()=>{
  assert.deepEqual(planAudit(m,nav,'E'),[]);
  assert.deepEqual(traversals(m,nav).filter(t=>!t.ok),[]);
  assert.ok(!nav.reason(nav.at(178.45,-5.595,'E')));
  assert.equal(nav.blocked(178.45,-5.43,12.2),'Boilers');
  for(const wall of panels.filter(t=>t.d==='E'&&t.door)){
    const x=(wall.a[0]+wall.b[0])/2,y=wall.door.y;
    const a=nav.at(x-.3,y,'E'),b=nav.at(x+.3,y,'E');
    assert.ok(a&&b&&walkEdge(nav,a,b)&&walkEdge(nav,b,a),wall.id+' '+y);
    assert.ok(nav.blocked(x,wall.a[1],a.z));
  }
  assert.throws(()=>crossingCuts({id:'M'},8,[{ref:'M',y:7.62,width:.91,height:2}],'E'),
    t=>t instanceof LayoutConflict&&t.axis==='Y');
});

test('Both passenger runs are reachable from the Grand Staircase through real wall gaps',()=>{
  const paths=reach(nav,'E',.18);
  paths.flood(stops.find(t=>t.id==='grand-E').p,'Grand');
  assert.equal(stops.filter(t=>cabins.includes(t.room)).length,91);
  assert.deepEqual(stops.filter(t=>t.p.x>=currentFrame.station('P')&&t.p.x<p.fore.B&&!paths.label(t.p)).map(t=>t.id),[]);
  for(const t of panels)if(t.d==='E'&&t.door)assert.ok(!['A','B','P'].includes(t.door.ref));
  for(const id of ['e-firemen-washroom','e-peak-port-fore']){
    const local=stops.find(t=>t.id===id);
    assert.ok(local&&!paths.label(local.p));
    paths.flood(local.p,id);
  }
  assert.deepEqual(stops.filter(t=>!paths.label(t.p)).map(t=>t.id),[]);
});

test('When G moves, both outer cabins and the return lights follow the same bay',()=>{
  const changed=dx=>mainPlan(m,m.houses.D.lights.all,{...currentFrame,
    station:id=>currentFrame.station(id)+(id==='G'?dx:0)});
  const trial=changed(.24);
  const room=trial.ids.get('cabin-e-32'),before=p.ids.get(room.id);
  near(room.a-before.a,.24);
  near(room.sidelights[0].x-before.sidelights[0].x,.24*18.5/19);
  assert.throws(()=>changed(12),t=>t instanceof LayoutConflict&&t.axis==='X');
});

test('Each double cot and tubular crew rack has reachable access from its door',()=>{
  let tested=0;
  for(const r of p.rooms){
    const racks=r.furnishings?.filter(t=>t.kind==='steerage'||t.kind==='cot');
    if(!racks?.length)continue;
    const local=stops.find(t=>t.room===r);
    assert.ok(local,r.id);
    const paths=reach({...nav,supports:(x,y,d)=>inside([x,y],r.ring)?nav.supports(x,y,d):[]},'E',.05);
    paths.flood(local.p,'room');
    for(const q of racks){
      const co=Math.cos(q.angle),si=Math.sin(q.angle);
      assert.ok([-.62,-.25,0,.25,.62].some(u=>[.527,.565].some(v=>{
        const a=nav.at(q.x+u*co-v*si,q.y+u*si+v*co,'E');
        return a&&!nav.reason(a)&&paths.label(a);
      })),q.id);
      tested++;
    }
  }
  assert.ok(tested>=380);
});

test('Three watches of trimmers, 44 seamen and a separate tally of fitted vs printed places',()=>{
  assert.equal(p.fore.crew.racks,22);
  assert.deepEqual(p.rooms.filter(t=>t.id.startsWith('e-trimmers-')).map(t=>t.racks),[12,12,12]);
  assert.deepEqual(p.missing,[]);
  const gaps=[];
  for(const r of p.rooms){
    assert.ok(r.source&&r.purpose&&r.bays.length,r.id);
    if(!r.berths)continue;
    const count=(r.furnishings??[]).reduce((n,q)=>n+({cot:2,steerage:2,bed:1,bunk:2,berth:1,sofaBerth:1}[q.kind]??0),0);
    if(count!==r.berths)gaps.push([r.id,count,r.berths]);
  }
  assert.deepEqual(gaps,[['e-port-unlabelled-5',4,6]]);
});
