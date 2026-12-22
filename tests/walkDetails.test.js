import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group, MeshBasicMaterial} from 'three';
import {Batch} from '../src/walk/batch.js';
import {compileWalk,roomAt} from '../src/walk/assembly.js';
import {inSightRange} from '../src/walk/sightline.js';
import {liftBanks,nearbyLift,liftDisplay} from '../src/walk/lifts.js';
import {stairHouses} from '../src/walk/stairHouses.js';
import {traversals} from '../src/walk/traverse.js';
import {fitSurfaces} from '../src/walk/surfaceFit.js';
import {launchGear} from '../src/walk/launches.js';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};

const {model:m,nav}=await compileWalk(spec);
test('a traverse of D dining keeps its tables and both pantry doors in range',()=>{
  const doors=m.doors.leaves.filter(t=>/^d-pantry1-(port|starboard)$/.test(t.id));
  const props=m.houses.D.outfit.items.filter(q=>q.parent==='d-dining');
  assert.equal(doors.length,2);
  assert.ok(props.length>0);
  for(const x of [138.38,137,135.6]){
    const eye={x,z:4.12},room=roomAt(m,'D',x,-eye.z);
    assert.equal(room.id,'d-dining');
    for(const q of props)assert.ok(inSightRange(eye,q.x,q.y,26,room));
    for(const t of doors)assert.ok(inSightRange(eye,t.cx,t.cy,28,room));
    assert.ok(!inSightRange(eye,10,0,28,room));
  }
});
const signed=ring=>ring.reduce((a,[x,y],i)=>{
  const [u,v]=ring[(i+1)%ring.length];return a+x*v-y*u;
},0)/2;
function area(pos,level){
  let a=0;
  for(let i=0;i<pos.length;i+=9){
    const tri=[0,3,6].map(j=>pos.slice(i+j,i+j+3));
    if(tri.every(p=>Math.abs(p[2]-level)<1e-5))a+=Math.abs(signed(tri));
  }
  return a;
}
test('the full docking bridge is planked with an open stair notch',()=>{
  const {z,ring}=m.moorings.bridge,b=new Batch(Float64Array);
  b.prism('teak',ring.map(p=>[...p,z-.128]),.128);
  assert.ok(ring.length>4);
  const {pos}=b.groups.get('teak');
  for(const h of [z,z-.128])assert.ok(Math.abs(area(pos,h)-Math.abs(signed(ring)))<1e-6);
  const x=(ring[0][0]+ring[1][0])/2,y=(ring[1][1]+ring[2][1])/2;
  for(let i=0;i<pos.length;i+=9){
    const t=[0,3,6].map(j=>pos.slice(i+j,i+j+3));
    if(!t.every(p=>Math.abs(p[2]-z)<1e-6))continue;
    const parts=t.map((p,j)=>Math.abs(signed([p,t[(j+1)%3],[x,y]])));
    assert.ok(parts.reduce((a,b)=>a+b)>Math.abs(signed(t))+1e-5);
  }
});
test('return stairs bear on three panels, with entry and exit clear in both directions',()=>{
  assert.equal(m.stairHouses.length,10);
  for(const h of m.stairHouses){
    assert.equal(h.walls.length,3);
    assert.equal(h.walls[0].a[0],h.x);
    assert.ok(Math.abs(h.walls[1].a[0]-h.far)<.05);
    assert.ok(h.walls.every(w=>w.h0>w.z0+2.2&&w.h1>w.z1+2.2));
  }
  assert.deepEqual(traversals(m,nav).filter(t=>!t.ok),[]);
  const c=m.report.climbs.find(c=>c.name==='aftSecond');
  const alter=p=>[p[0]+.36,p[1]];
  const copy={...c,landing:c.landing.map(alter),flights:c.flights.map(f=>({...f,start:alter(f.start),finish:alter(f.finish)}))};
  const moved=stairHouses({...m,report:{climbs:[copy]}})[0];
  assert.ok(Math.abs(moved.far-m.stairHouses.find(h=>h.id===moved.id).far-.36)<1e-6);
  assert.throws(()=>stairHouses({...m,report:{climbs:[{...c,top:c.bottom+1}]}}),/headroom/);
});
test('all four cages have clear thresholds and use the accepted shafts',()=>{
  assert.deepEqual(m.lifts.map(t=>[t.n,t.levels.at(0),t.levels.at(-1)]),[[3,'E','A'],[1,'F','boat']]);
  for(const bank of m.lifts)for(const car of bank.cars)for(const q of car.landings){
    const near=nearbyLift(m.lifts,q.p);
    assert.equal(near?.car.id,car.id);
    assert.equal(near?.at.d,q.d);
    assert.ok(!nav.reason(q.p));
  }
  const spans=m.ship.spans.map(s=>s.name==='stern elevator'&&s.from==='D'?
    {...s,walls:s.walls.map(w=>w.map(([x,y])=>[x+.2,y]))}:s);
  assert.throws(()=>liftBanks({...m,ship:{...m.ship,spans}},nav),/shaft/);
  const pal=new Proxy({},{get:()=>new MeshBasicMaterial()});
  const display=liftDisplay(m,pal,new Group());
  for(const v of display.views){
    const q=v.car.landings[0];
    display.move(v.car,q.z,q,1);
    assert.equal(v.box.position.z,q.z);
    for(const row of v.panels)for(const g of row.gates)assert.equal(g.scale.y<.1,row.q===q);
    display.mode(true,q.d);
    assert.ok(!v.lid.visible&&!v.shaft.visible&&v.box.visible);
    assert.equal(v.panels.filter(t=>t.section.visible).length,1);
    display.mode(true,v.car.landings[1].d);
    assert.ok(!v.box.visible);
    display.mode(false,q.d);
    assert.ok(v.lid.visible&&v.shaft.visible&&v.box.visible);
    assert.ok(v.panels.every(t=>!t.section.visible));
    display.move(v.car,q.z+.5);
    assert.ok(v.panels.every(row=>row.gates.every(g=>g.scale.y===1)));
  }
});
test('surface fitting keeps each hull intact under canvas, after uncovering and on rewind',()=>{
  const root=new Group(),batch=new Batch();
  const material=new MeshBasicMaterial(),palette=new Proxy({},{get:()=>material});
  const gear=launchGear(batch,m,palette);
  const rails=batch.finish(palette,'boat rails');
  rails.add(gear.group);root.add(rails);
  const hull=group=>group.getObjectByName('white').geometry.attributes.position;
  const positions=new Map();
  for(const {cover,open} of gear.rigs)for(const state of [cover,open]){
    assert.ok(hull(state).count>0);
    positions.set(state,hull(state).array.slice());
  }
  const fit=fitSurfaces(root);
  const check=()=>{
    for(const [state,points] of positions)assert.deepEqual(hull(state).array,points,state.name);
  };
  check();
  const boat=id=>gear.rigs.find(r=>r.p.id===id);
  const seek=time=>gear.update({collision:true,pose:{time,d:10,sx:0,sy:0}});
  for(const time of [454,2910,454]){
    seek(time);
    for(const id of ['7','8']){
      assert.equal(boat(id).open.visible,time===2910);
      assert.equal(boat(id).cover.visible,time!==2910);
    }
    assert.ok(boat('1').open.visible&&boat('2').open.visible);
    assert.ok(boat('C').cover.visible&&boat('D').cover.visible);
    fit.section(true);check();
    fit.section(false);check();
  }
});

test('a finish wins only its own footprint, preserving UVs and isolated deck cuts',()=>{
  const root=new Group(),pal={paint:new MeshBasicMaterial(),brass:new MeshBasicMaterial()};
  const add=(key,name,x,w,z)=>{
    const f=new Batch();
    f.face(key,[[x,0,z],[x+w,0,z],[x+w,2,z],[x,2,z]],1,[[x,0],[x+w,0],[x+w,2],[x,2]]);
    const obj=f.finish(pal,name);root.add(obj);return obj.children[0];
  };
  const under=add('paint','C structure',0,4,3);
  add('brass','B surface',1,2,3);
  add('paint','B structure',0,4,3.01);
  const solved=fitSurfaces(root);
  assert.ok(solved.overlaps>0);
  const size=()=>area(under.geometry.attributes.position.array,3);
  assert.equal(size(),4);
  const {position,uv}=under.geometry.attributes;
  for(let i=0;i<position.count;i++)assert.equal(uv.getX(i),position.getX(i));
  solved.section(true);assert.equal(size(),8);
  solved.section(false);assert.equal(size(),4);
});
