import test from 'node:test';
import assert from 'node:assert/strict';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {currentFrame} from '../alignment/published-electric.mjs';
import {saloonPlan} from '../src/ship/saloonPlan.js';
import {banks} from '../src/ship/shellRooms.js';
import {outfit} from '../src/ship/furniture.js';
import {axisPoint} from '../src/ship/partitions.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';
import {compileWalk,roomAt} from '../src/walk/assembly.js';
import {furnishedPlan} from '../src/walk/atlas.js';
import {Batch} from '../src/walk/batch.js';
import {planAudit} from '../src/walk/planAudit.js';
import {destinations} from '../src/walk/places.js';
import {reach} from '../src/walk/reach.js';
import {traversals} from '../src/walk/traverse.js';
import {shellLining} from '../src/walk/plating.js';
import {height} from '../src/walk/structure.js';
import {ceilingAt} from '../src/walk/joinery.js';

const {model:m,nav}=await compileWalk(spec),plan=m.houses.D;
const {dining,reception}=plan.halls;
const stops=destinations(m,nav).filter(t=>t.d==='D');
const close=(a,b)=>assert.ok(Math.abs(a-b)<.000001,a+' vs '+b);

test('Dining dimensions, seated places, supporting beams and the independent Fig. 76 plate',()=>{
  close(dining.w,114*.3048);
  close(reception.banks[0].shellSpan[1]-reception.a,54*.3048);
  const map=furnishedPlan(m,'fig76');
  const [x,y]=map.world(map.pixel([128,-6]));
  close(x,128);close(y,-6);
  // Withheld fore wall and No 2 uptake width, read in Fig. 76.
  assert.ok(Math.abs(map.world([1983,850])[0]-dining.b)<.46);
  const width=map.world([0,660])[1]-map.world([0,1035])[1];
  assert.ok(Math.abs(width-2*m.ship.floors.find(t=>t.d==='D').holes.find(t=>t.name==='Uptake 2').hi)<.33);
  assert.equal(dining.seating.length,115);
  assert.equal(dining.seating.reduce((n,g)=>n+g.count,0),554);
  assert.equal(dining.furnishings.filter(t=>t.kind==='host').length,554);
  for(const [i,t] of dining.seating.entries()){
    const family=dining.furnishings.filter(q=>q.rule.group===i);
    assert.equal(family.length,t.count+1);
    assert.equal(family[0].kind,t.kind);
    for(const q of family)assert.ok(Math.hypot(...q.adjustment)<=q.rule.limit+.00001);
  }
  assert.equal(reception.furnishings.filter(t=>t.kind==='piano').length,1);
  for(const r of [dining,reception]){
    assert.equal(r.furnishings.length,r.arrangement.length);
    assert.ok(r.furnishings.some(t=>t.kind==='fluted'));
  }
});

test('D first-class rooms retain the original photo readings and complete the berth count',()=>{
  const rooms=plan.rooms.filter(q=>q.id.startsWith('cabin-d-'));
  assert.equal(rooms.length,49);
  assert.equal(rooms.reduce((n,r)=>n+r.berths,0),117);
  assert.deepEqual(plan.missing,[]);
  assert.ok(plan.rooms.every(t=>t.purpose&&t.bays.length&&t.source));
  assert.ok(plan.comparisons.filter(q=>q.id.startsWith('cabin-d-')).every(q=>q.max<.89));
  for(const r of rooms){
    const list=r.furnishings.map(t=>t.kind);
    assert.ok(r.observation.photoPoints.length>=4);
    assert.equal(list.reduce((n,k)=>n+({bed:1,bunk:2,berth:1}[k]??0),0),r.berths,r.id);
    assert.ok(list.includes('wash'),r.name);
  }
  for(const t of plan.rooms.filter(t=>t.id.startsWith('d-fore-')&&t.purpose==='bathroom'))
    assert.ok(t.furnishings.some(q=>q.kind==='bath'));
});

test('D room linings terminate exactly at the shell apertures on both sides',()=>{
  const {fitted,retired,cut}=plan.lights;
  assert.equal(fitted.length,158);
  assert.equal(retired.length,180);
  assert.equal(dining.sidelights.length,88);
  assert.equal(reception.sidelights.length,32);
  assert.deepEqual(cut,[]);
  const diffs=new Map(fitted.filter(t=>t.comparison&&!t.comparison.control)
    .map(t=>[t.photoU,Math.abs(t.comparison.delta)]));
  assert.equal(diffs.size,46);
  assert.ok(Math.max(...diffs.values())<.49);
  for(const t of fitted)assert.ok(m.ports.includes(t));
  const b=new Batch();
  for(const r of plan.rooms)for(const bank of banks(r))
    shellLining(b,r,x=>height(m,r.d,x),x=>ceilingAt(m,r,x,r.y),bank);
  for(const g of b.groups.values())assert.ok(g.pos.every(Number.isFinite));
});

test('D seats, corridors, stairs and flush thresholds all compile in the walking model',()=>{
  assert.deepEqual(planAudit(m,nav,'D'),[]);
  assert.deepEqual(traversals(m,nav).filter(t=>!t.ok),[]);
  const paths=reach(nav,'D',.18);
  paths.flood(stops.find(t=>t.id==='grand-D').p,'grand');
  assert.equal(paths.label(stops.find(q=>q.id==='aftSecond-D').p),'grand');
  for(const id of ['forward-third-D-p','fire-p-D']){
    const start=stops.find(q=>q.id===id).p;
    assert.ok(!paths.label(start));
    paths.flood(start,id);
  }
  for(const t of stops){
    assert.ok(paths.label(t.p),t.id);
    if(t.room)assert.equal(t.room,roomAt(m,'D',t.p.x,t.p.y));
  }
  for(const r of plan.fore.rooms)for(const t of r.furnishings){
    const p=nav.at(t.x,t.y+Math.cos(t.angle)*.638,'D');
    assert.equal(paths.label(p),'fire-p-D',t.id);
  }
  for(const o of plan.openings.filter(q=>q.type==='door'))
    assert.ok(paths.label(nav.at(...axisPoint(o.axis,o.centre,o.k),'D')),o.owner.id);
});

test('J shifts the saloon, screens, tables and shell without scaling the chairs',()=>{
  const move=dx=>saloonPlan(m,m.houses.C.lights.all,{...currentFrame,station:k=>currentFrame.station(k)+(k==='J'?dx:0)});
  const changed=move(.082);
  outfit(changed);
  const r=changed.halls.dining;
  close(r.a-dining.a,.082);
  close(r.sidelights[0].x-dining.sidelights[0].x,.082);
  const first=r=>r.furnishings.find(q=>q.kind==='host');
  close(first(r).x-first(dining).x,.082);
  close(first(r).length,first(dining).length);
  close(r.w,dining.w);
  assert.throws(()=>move(1.2),e=>e instanceof LayoutConflict&&e.path.startsWith('D/')&&e.axis==='X');
});

test('D second-class capacity fits at full scale, with the engine casing and kitchen kept separate',()=>{
  const {second,kitchen}=plan,room=second.room,galley=kitchen.galley.room;
  close(room.w,71*.3048);
  close(room.b,kitchen.end);
  const counts=(r,k)=>r.furnishings.filter(t=>t.kind===k).length;
  assert.equal(counts(room,'swivel'),394);
  assert.equal(counts(room,'pier'),8);
  assert.equal(room.furnishings.length,room.arrangement.length);
  for(const [k,n] of [['range9',1],['range10',1],['roaster',2],['grill',4]])
    assert.equal(counts(galley,k),n);
  assert.equal(galley.furnishings.length,galley.arrangement.length);
  const casing=m.ship.spans.find(t=>t.from==='D'&&t.name==='engine casing');
  close(galley.b,Math.min(...casing.walls.flat().map(q=>q[0])));
  assert.ok(plan.jambs.every(t=>Math.abs(t.delta)<=.32&&t.lights.length));
  const aft=plan.comparisons.find(t=>t.id===room.id);
  assert.ok(aft.raw[0]>1.1&&Math.max(...aft.local.map(Math.abs))<.34);
});

test('D areas at the ends retain the bed readings even where the counter will not support bunks',()=>{
  const rooms=kind=>plan.rooms.filter(t=>t.purpose===kind+'-class stateroom');
  const second=rooms('second'),third=rooms('third');
  const beds=r=>r.furnishings.filter(t=>['bunk','steerage'].includes(t.kind)).length*2;
  assert.equal(second.length,39);
  assert.equal(second.filter(r=>r.berths===4).length,20);
  assert.equal(second.reduce((n,t)=>n+beds(t),0),118);
  for(const r of second){
    assert.equal(beds(r),r.berths,r.id);
    assert.ok(r.furnishings.some(t=>t.kind==='wash'));
  }
  assert.equal(third.length,11);
  assert.equal(third.reduce((n,t)=>n+t.berths,0),50);
  assert.equal(third.reduce((n,t)=>n+beds(t),0),38);
  const short=third.filter(t=>beds(t)<t.berths);
  assert.equal(short.length,4);
  assert.ok(short.every(t=>t.shellSpan&&t.note.includes('counter')));
  for(const r of plan.fore.rooms){
    assert.equal(beds(r),54);
    close(r.b,plan.fore.store.a);
    close(r.b,248.8592);
  }
  assert.equal(plan.openings.filter(o=>o.owner===plan.fore.store).length,0);
  assert.ok(plan.reserved.some(t=>t.observation.id==='d3-ladder'));
});

test('Moving the collision bulkhead shortens the sleeping quarters without scaling bunks',()=>{
  const shift=dx=>saloonPlan(m,m.houses.C.lights.all,
    {...currentFrame,station:k=>currentFrame.station(k)+(k==='A'?dx:0)});
  const q=shift(-.13);
  outfit(q);
  const room=q.fore.rooms[0];
  close(room.b-plan.fore.rooms[0].b,-.13);
  close(room.b,q.fore.store.a);
  assert.equal(room.furnishings.length,27);
  close(room.furnishings[0].length,plan.fore.rooms[0].furnishings[0].length);
  assert.throws(()=>shift(-1.1),e=>e instanceof LayoutConflict&&e.axis==='X');
});
