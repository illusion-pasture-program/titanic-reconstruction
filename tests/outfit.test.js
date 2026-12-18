import {test} from 'node:test';
import assert from 'node:assert/strict';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk,roomAt} from '../src/walk/assembly.js';
import {destinations} from '../src/walk/places.js';
import {traversals} from '../src/walk/traverse.js';
import {reach,walkEdge} from '../src/walk/reach.js';
import {sizes,furnishing,overlaps,outfit} from '../src/ship/furniture.js';
import {prototypeBatch} from '../src/walk/furnish.js';
import {glassPlane,plateCamera} from '../src/walk/lookingGlass.js';
import {PerspectiveCamera} from 'three';
import {macroFrame,LayoutConflict} from '../src/ship/relativeLayout.js';
import {boatPlan} from '../src/ship/boatPlan.js';
import {funnelPlan} from '../src/ship/funnelGuys.js';
import {footprint,axisPoint} from '../src/ship/partitions.js';

const {model:m,nav}=await compileWalk(spec);
const bp=m.houses.boat,items=bp.outfit.items;
const destinationsOnBoat=destinations(m,nav).filter(t=>t.d==='boat');
const shifted=macroFrame({station:k=>macroFrame().station(k)+(k==='E'?.12:0)});

test('the reflected eye projects all four corners onto the moving glass and clips its back',()=>{
  const q=m.houses.C.ids.get('cabin-c-98').furnishings.find(t=>t.kind==='wash');
  const a=glassPlane(q),b=glassPlane({...q,x:q.x+1.7,z:q.z-.24});
  assert.ok(Math.abs(b.centre.x-a.centre.x-1.7)<1e-7);
  assert.ok(Math.abs(b.centre.y-a.centre.y+.24)<1e-7);
  assert.throws(()=>glassPlane({...q,height:.92}),/Plate outside stand/);
  const camera=new PerspectiveCamera();
  for(const angle of [0,.047,Math.PI/2,Math.PI,Math.PI*1.5]){
    const plate=glassPlane({...q,angle});
    const {centre,normal,across,width,height}=plate;
    const eye=centre.clone().addScaledVector(across,.551).addScaledVector(normal,1.09);
    eye.y+=.23;
    assert.ok(plateCamera(camera,eye,plate));
    for(const x of [-1,1])for(const y of [-1,1]){
      const p=centre.clone().addScaledVector(across,x*width/2);
      p.y+=y*height/2;p.project(camera);
      assert.ok(Math.abs(p.x-x)<1e-7&&Math.abs(p.y-y)<1e-7&&p.z< -1);
    }
    assert.ok(!plateCamera(camera,centre.clone().sub(normal),plate));
  }
});

test('incomplete staterooms try a joint layout without losing a berth or relaxing fixed marks',()=>{
  const plan=m.houses.A,r=plan.ids.get('cabin-a-33');
  const free=['bed','wash','wardrobe','desk'];
  const prior=furnishing(r,plan.openings,free,{strict:true});
  assert.deepEqual(prior.items.map(q=>q.kind),free);
  const first=prior.items[0];
  const req=[{kind:'bed',fixed:first.rule},'wash','wardrobe','desk'];
  const result=furnishing(r,plan.openings,req,{strict:true});
  assert.deepEqual(result.items[0].ring,first.ring);
  for(const item of result.items)assert.deepEqual([item.length,item.breadth,item.height],sizes[item.kind]);
  const short={...footprint('short',{a:0,b:1.42,lo:0,hi:1.79}),d:'A',purpose:r.purpose};
  assert.throws(()=>furnishing(short,[],req,{strict:true}),e=>e.path==='A/short/bed-1');
  const layout=x=>furnishing({...footprint('shift',{a:x,b:x+3.65,lo:0,hi:3.7}),d:'B',purpose:r.purpose},[],req);
  const a=layout(0),b=layout(1.3);
  assert.equal(a.items.length,4);
  for(const [i,t] of a.items.entries())assert.ok(Math.abs(b.items[i].x-t.x-1.3)<1e-8);
});

test('a room moves, fittings follow, fixed sizes and failed fit remain explicit',()=>{
  const changed=outfit(boatPlan(m,shifted));
  const bed=items.find(q=>q.parent==='boat-captain-bedroom'&&q.kind==='bed');
  const next=changed.items.find(q=>q.id===bed.id);
  assert.ok(next.x>bed.x+.09);
  assert.equal(next.length,bed.length);
  assert.equal(next.breadth,bed.breadth);
  assert.deepEqual(items.find(p=>p.kind==='horse'),{...changed.items.find(p=>p.kind==='horse'),
    z:items.find(p=>p.kind==='horse').z});
  const box={...footprint('bath',{a:0,b:1,lo:0,hi:1}),d:'C'};
  assert.throws(()=>furnishing(box,[],['bath'],{strict:true}),
    e=>e instanceof LayoutConflict&&e.path==='C/bath/bath-1'&&['X','Y'].includes(e.axis));
  const tall={...footprint('low',{a:0,b:4,lo:0,hi:4}),d:'B'};
  assert.throws(()=>furnishing(tall,[],['wardrobe'],{strict:true,clearance:1.7}),e=>e.axis==='Z');
});

test('every modeled fitting stays inside its declared physical envelope',()=>{
  for(const [k,[w,d,h]] of Object.entries(sizes))for(const first of ['bed','bedstead'].includes(k)?[false,true]:[false]){
    const b=prototypeBatch(k,first);
    assert.ok(b.groups.size>0,k);
    for(const [material,g] of b.groups){
      assert.equal(g.pos.length%9,0);
      assert.ok(g.uv.every(Number.isFinite)&&g.shade.every(Number.isFinite));
      for(let i=0;i<g.pos.length;i+=3){
        const x=g.pos[i],y=g.pos[i+1],z=g.pos[i+2];
        if(!(Math.abs(x)<=w/2+.0001&&Math.abs(y)<=d/2+.0001&&z>=-.0001&&z<=h+.0001))
          assert.fail([k,material,x,y,z].join(' '));
      }
    }
  }
});

test('places, common geometry, approach discs and door clearances remain consistent',()=>{
  assert.ok(items.length>=107);
  assert.ok(bp.rooms.every(r=>r.purpose&&r.purpose!=='room'));
  const lights=bp.openings.filter(t=>t.arched);
  assert.equal(lights.filter(t=>t.axis==='X'&&t.owner===bp.gymnasium).length,6);
  assert.equal(lights.filter(t=>t.entranceLight).length,9);
  assert.equal(lights.filter(t=>t.axis==='Y'&&t.shared.includes('gymnasium')).length,1);
  assert.ok(bp.openings.some(t=>t.shared.includes('grand-starboard')&&t.shared.includes('gymnasium')));
  assert.ok(bp.outfit.conflicts.every(t=>t.reason&&t.path&&t.axis));
  for(const [i,q] of items.entries()){
    assert.equal(roomAt(m,'boat',q.x,q.y)?.id,q.parent);
    assert.equal(nav.blocked(q.x,q.y,q.z),q.id);
    assert.ok(!items.slice(i+1).some(other=>overlaps(q,other,0)),q.id);
  }
  for(const o of bp.openings.filter(t=>t.type==='door')){
    const [x,y]=axisPoint(o.axis,o.centre,o.k);
    const dx=o.axis==='Y'?.32:0,dy=dx?0:.32;
    const p=nav.at(x-dx,y-dy,'boat'),q=nav.at(x+dx,y+dy,'boat');
    assert.ok(walkEdge(nav,p,q)&&walkEdge(nav,q,p),o.owner.id);
  }
  assert.deepEqual(traversals(m,nav).filter(t=>!t.ok).map(t=>t.id),[]);
});

test('every listed Boat deck stop is physically connected to the open promenade',()=>{
  const paths=reach(nav,'boat',.18);
  assert.ok(destinationsOnBoat.filter(t=>t.room).length>=47);
  paths.flood(destinationsOnBoat.find(t=>t.id==='boat').p,'boat');
  for(const f of bp.stairs){
    const p=nav.at(f.start[0]-f.dx*.32,f.start[1]-f.dy*.32,'boat');
    const q=nav.at(f.finish[0]+f.dx*.32,f.finish[1]+f.dy*.32,'boat');
    assert.ok(paths.label(p),f.id);
    assert.ok(walkEdge(nav,p,q)&&walkEdge(nav,q,p),f.id);
    if(!paths.label(q))paths.flood(q,f.id);
  }
  for(const t of destinationsOnBoat){
    assert.ok(paths.label(t.p),t.id);
    if(t.room)assert.equal(roomAt(m,t.d,t.p.x,t.p.y),t.room);
  }
});

test('Plate III stay sets clear the occupied weather deck and have supported feet',()=>{
  const {stack,stays}=m.funnels;
  assert.equal(stays.length,48);
  assert.ok(stack.every(f=>f.band>.66&&f.band<.72));
  for(const {foot,head,id} of stays){
    const p=nav.at(foot[0],foot[1],'boat');
    assert.ok(Math.abs(p.z-foot[2])<.005,id);
    for(let i=0;i<=80;i++){
      const [x,y,z]=foot.map((v,k)=>v+(head[k]-v)*i/80);
      const r=roomAt(m,'boat',x,y);
      if(r)assert.ok(z>p.z+r.rise,id+' crosses '+r.id);
    }
  }
  assert.notEqual(funnelPlan(bp,shifted).stack[3].x,stack[3].x);
  assert.throws(()=>funnelPlan(bp,macroFrame(),7),e=>e.axis==='Y');
})

test('finishes respect openings in actual floors and track a moved wall',async()=>{
  const {covering}=await import('../src/walk/finishes.js');
  const {planArea}=await import('../src/ship/bays.js');
  const floor=m.ship.floors.find(t=>t.d==='boat');
  const area=(r)=>covering(floor,r).reduce((n,t)=>n+planArea(t),0);
  const r=bp.grand;
  const hole=floor.holes.find(t=>t.name==='grand');
  assert.ok(Math.abs(area(r)+planArea(hole.outline)-planArea(r.ring))<1e-6);
  const moved=boatPlan(m,shifted).ids.get('boat-captain-bedroom');
  assert.ok(Math.abs(area(moved)-moved.w*moved.h)<1e-6);
  const prop=footprint('slide',{a:hole.a+.2,b:hole.b-.2,lo:-.8,hi:.8});
  assert.equal(area(prop),0);
});

test('Grand upper gallery, curved nosings and aft light enter the real deck cuts',async()=>{
  const {balcony}=await import('../src/ship/entranceWells.js');
  const {trial}=await import('../src/ship/interdeckTrial.js');
  const {planArea,surfaceAt}=await import('../src/ship/bays.js');
  const {after,parent,forward,sources,seats,removed}=m.wells;
  const aft=m.report.cuts.find(c=>c.name===after.name);
  const prior=trial({...m.report,cuts:m.report.cuts.filter(c=>c!==aft).map(c=>
    c.name==='grand'&&c.deck==='boat'?parent:c)});
  const sum=f=>f.faces.reduce((n,p)=>n+planArea(p),0);
  const delta=sum(prior.ship.floors.at(-1))-sum(m.ship.floors.at(-1));
  assert.ok(Math.abs(delta-removed)<.0001&&removed>34);
  for(const c of [forward,after]){
    const x=c.a+.16;
    assert.ok(!nav.at(x,0,'boat')&&nav.at(c.a-.1,0,'boat'));
    assert.ok(!m.net.cells.some(t=>t.d==='boat'&&surfaceAt(t,x,0)!=null));
  }
  assert.equal(seats.length,4);
  for(const c of seats)for(const [x,y] of c.brow.slice(2)){
    assert.ok(nav.at(x-.004,y,c.deck));
    assert.ok(!nav.at(x+.004,y,c.deck));
  }
  for(const {points} of sources)for(const k of ['raw','local','axis'])
    assert.ok(Math.abs(points[5][k][0]-points[0][k][0]-(parent.a-forward.a))<.11);
  const moved=balcony({...parent,a:parent.a+.15,b:parent.b+.15});
  assert.ok(Math.abs(moved.a-forward.a-.15)<1e-6);
  assert.throws(()=>balcony({...parent,lo:-2,hi:2}),e=>e.axis==='Y');
  assert.throws(()=>balcony(parent,{reach:.7}),e=>e.axis==='X');
});
