import test from 'node:test';
import assert from 'node:assert/strict';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk,roomAt} from '../src/walk/assembly.js';
import {planAudit} from '../src/walk/planAudit.js';
import {destinations} from '../src/walk/places.js';
import {reach} from '../src/walk/reach.js';
import {height} from '../src/walk/structure.js';
import {planArea} from '../src/ship/bays.js';
import {rectangle} from '../src/ship/paperRegions.js';
import {promenadePlan} from '../src/ship/promenadePlan.js';
import {currentFrame} from '../alignment/published-electric.mjs';
import {outfit} from '../src/ship/furniture.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';
import {exposed,ceilingPanels} from '../src/ship/saloonCeilings.js';

const {model:m,nav,panels}=await compileWalk(spec),p=m.houses.A;
const stops=destinations(m,nav).filter(t=>t.d==='A');

test('A accounts for the NARA set, with purpose, five explicit comparisons, no silent omission',()=>{
  assert.equal(p.marks.length,70);
  assert.equal(p.reserved.length,5);
  assert.equal(p.comparisons.length,65);
  assert.deepEqual(p.missing,[]);
  assert.ok(p.rooms.every(r=>r.purpose&&r.purpose!=='room'&&r.bays.length));
  assert.ok(!panels.some(q=>q.d==='A'&&q.kind==='house'));
  const cabins=p.rooms.filter(q=>q.berths);
  assert.equal(cabins.length,36);
  assert.ok(!p.ids.has('cabin-a-13')&&p.ids.has('cabin-a-37'));
  assert.equal(p.openings.filter(t=>t.owner.berths&&t.type==='window').length,46);
  for(const r of cabins){
    const list=r.furnishings.map(t=>t.kind);
    assert.ok([r.forwardPair?'bedstead':'bed','wash','wardrobe'].every(k=>list.includes(k)),r.name);
    assert.equal(list.reduce((n,k)=>n+({bed:1,bedstead:1,bunk:2}[k]??0),0),r.berths);
  }
  for(const r of p.rooms.filter(q=>q.purpose.includes('bathroom')))
    assert.ok(r.furnishings?.find(q=>q.kind.endsWith('bath')),r.id);
  for(const id of ['a-fore-bath-port-2','a-fore-bath-forward-2']){
    const r=p.ids.get(id);
    assert.ok(r.lo<-.95&&r.hi>.9&&r.h>1.98);
    assert.ok(!p.walls.some(t=>t.owner===r&&t.axis==='X'&&Math.abs(t.p[1])<.5));
  }
  const shifts=p.comparisons.filter(t=>t.max>.30).map(t=>t.id);
  assert.deepEqual(shifts.sort(),['a-fore-bath-port-2','a-fore-bath-forward-2','a-starboard-cloakroom-adjoining-lounge','a-smoking-room-lavatory','a-first-class-smoking-room-bar'].sort());
});

test('A furniture avoids casings. Door thresholds and all served destinations work in both directions',()=>{
  assert.deepEqual(planAudit(m,nav,'A'),[]);
  const route=reach(nav,'A',.18);
  route.flood(stops.find(t=>t.id==='promenade').p,'outside');
  for(const t of stops){
    if(t.id==='second-A')continue;
    assert.ok(route.label(t.p),t.id);
    if(t.room)assert.equal(roomAt(m,'A',t.p.x,t.p.y),t.room);
  }
  const rooms=new Set(stops.map(s=>s.room));
  for(const t of p.openings.filter(o=>o.type==='door'))assert.ok(rooms.has(t.owner),t.owner.id);
});

test('a moved bay carries A cabins and Fig. 80 furniture. Fixed furniture keeps its size',()=>{
  const moved=(k,n)=>promenadePlan(m,{...currentFrame,station:id=>currentFrame.station(id)+(id===k?n:0)});
  for(const [k,id] of [['E','cabin-a-24'],['J','a-lounge']]){
    const next=moved(k,.12);
    outfit(next);
    const r=p.ids.get(id),q=next.ids.get(id);
    const t=r.furnishings.find(f=>f.kind==='books'||f.kind==='bed'),v=q.furnishings.find(f=>t.id===f.id);
    assert.ok(Math.abs(q.x-r.x)>.025&&Math.abs(t.x-v.x)>.012);
    assert.equal(t.length,v.length);
    assert.equal(t.breadth,v.breadth);
    if(t.rule.point)assert.deepEqual(t.rule.point,v.rule.point);
    if(r.single)assert.ok(Math.abs((r.b-t.x)-(q.b-v.x))<1e-8);
  }
  assert.throws(()=>moved('E',-25),e=>e instanceof LayoutConflict&&e.axis==='X');
  const designs=p.rooms.filter(t=>t.arrangement&&!t.berths);
  const cabins=p.rooms.filter(t=>t.arrangement&&t.berths);
  assert.equal(cabins.length,32);
  for(const r of cabins)assert.equal(r.arrangement.length,r.furnishings.length);
  assert.equal(designs.length,6);
  const n=designs.reduce((n,r)=>n+r.arrangement.length,0);
  const fitted=designs.flatMap(r=>r.furnishings);
  assert.equal(n,373);
  assert.equal(p.ids.get('a-entrance').furnishings.length,12);
  assert.equal(fitted.length+p.outfit.conflicts.filter(t=>t.mark).length,n);
  assert.ok(fitted.length>=368);
  for(const t of fitted)assert.ok(Math.hypot(...t.adjustment)<=t.rule.limit+.0001);
});

test('high ceilings are supported by real roof platforms and their projected areas close',()=>{
  const floor=m.ship.floors.at(-1);
  const sum=faces=>faces.reduce((n,q)=>n+planArea(q),0);
  const before=sum(floor.faces);
  const after=sum(floor.faces.flatMap(q=>exposed(q,p.coffers)));
  assert.ok(Math.abs(before-after-sum(p.coffers.map(rectangle)))<1e-6);
  for(const q of p.coffers){
    const x=(q.a+q.b)/2,y=(q.lo+q.hi)/2;
    const z=height(m,'boat',x,y)+q.rise;
    assert.ok(Math.abs(z-.086-height(m,'A',x,y)-12.25*.3048)<.16);
    const roof=nav.surfaces.find(t=>t.id&&t.d==='boat'&&t.id===m.houses.boat.platforms.find(t=>t.id===q.roof).name);
    assert.ok(roof);
  }
  const reduced={...m.houses.boat,platforms:m.houses.boat.platforms.map(q=>({...q,rise:.021}))};
  assert.throws(()=>ceilingPanels({...p,ids:new Map(p.rooms.map(t=>[t.id,{...t}]))},reduced),e=>e.axis==='Z');
});
