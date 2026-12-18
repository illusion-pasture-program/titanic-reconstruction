import {test} from 'node:test';
import assert from 'node:assert/strict';
import {acceptedAccess} from '../src/ship/acceptedAccess.js';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {lifeboats,boatMarks} from '../src/ship/lifeboats.js';
import {boatPlan} from '../src/ship/boatPlan.js';
import {promenades} from '../src/ship/weatherFront.js';
import {LayoutConflict,macroFrame} from '../src/ship/relativeLayout.js';
import {partitions} from '../src/ship/partitions.js';
import {boundaries,registerStructure} from '../src/walk/structure.js';
import {navigation} from '../src/walk/navigation.js';
import {boatObstacles} from '../src/walk/boats.js';
import {registerWeather} from '../src/walk/upperWorks.js';
import {traversals} from '../src/walk/traverse.js';
const m=await acceptedAccess(spec);
const frame=macroFrame(),marks=boatMarks(m),plan=boatPlan(m);
m.houses={boat:plan};
m.weather=promenades(m);
const basis={edge:m.weather.width,roofWidth:plan.quarters.edge,roofRise:plan.quarters.depth};
const boats=m.boats=lifeboats(marks,basis);
const nav=navigation(m);
registerStructure(m,nav,boundaries(m));boatObstacles(m,nav);registerWeather(m,nav);
const near=(actual,expected,eps=1e-6)=>assert.ok(Math.abs(actual-expected)<eps,actual+' vs '+expected);
const moveE=dx=>({...frame,station:k=>frame.station(k)+(k==='E'?dx:0)});
test('1912 inventory, measured dimensions, support, placement and side numbering',()=>{
  assert.equal(boats.length,20);
  assert.equal(boats.reduce((sum,t)=>sum+t.seats,0),1178);
  assert.deepEqual(boats.filter(t=>t.placement==='roof').map(t=>t.id),['A','B']);
  assert.deepEqual(boats.filter(t=>t.placement==='outboard').map(t=>t.id),['1','2']);
  for(const [i,t] of boats.entries()){
    assert.equal(t.side,i%2?1:-1);
    if(t.kind==='lifeboat'){
      near(t.length,30*.3048);near(t.beam,109*.0254);
      assert.ok(Math.abs(t.y)+t.beam/2<t.edge);
    }
    if(t.kind==='cutter')assert.ok(Math.abs(t.y)-t.beam/2>t.edge);
    if(t.placement==='roof'){
      assert.ok(t.box.a>plan.quarters.roof.a&&t.box.b<plan.quarters.roof.b);
      assert.ok(Math.abs(t.y)+t.beam/2<plan.quarters.edge);
    }
    if(i%2)near(t.x,boats[i-1].x);
  }
  const shifted=lifeboats(marks,{...basis,frame:moveE(.25),edge:basis.edge+.1});
  assert.ok(shifted[2].x>boats[2].x);
  near(shifted[2].beam,boats[2].beam);
  near(shifted[2].y,boats[2].y-.1);
  near(shifted[16].x,boats[16].x+.25);
  assert.throws(()=>lifeboats(marks,{...basis,roofWidth:4}),e=>e instanceof LayoutConflict&&e.axis==='Y');
  assert.throws(()=>lifeboats(marks,{...basis,roofRise:2}),e=>e instanceof LayoutConflict&&e.axis==='Z');
});
test('A deck screen stays 192 feet, including the larger interval on the departure photo',()=>{
  const {length,gap,windows}=m.weather;
  near(length,192*.3048);assert.equal(gap,29);assert.equal(windows.length,42);
  assert.ok(windows[29].x-windows[28].x>2);
  assert.throws(()=>promenades(m,13),e=>e instanceof LayoutConflict&&e.axis==='Y');
});
test('boat deck rooms keep purposes, share partitions and recompile around a moved E',()=>{
  assert.ok(plan.rooms.every(r=>r.name&&r.purpose));
  const changed=boatPlan(m,moveE(.18));
  assert.ok(changed.ids.get('boat-captain-bedroom').a>plan.ids.get('boat-captain-bedroom').a+.15);
  assert.equal(changed.grand.a,plan.grand.a);
  assert.equal(changed.ids.get('boat-silent').lo,plan.ids.get('boat-silent').lo);
  assert.throws(()=>boatPlan(m,moveE(18)),e=>e instanceof LayoutConflict&&e.axis==='X');
  const test=partitions('boat');
  const r=test.space('left','L','office',{a:1,b:4,lo:0,hi:3},{rise:2.5});
  test.space('right','R','mess',{a:4,b:6,lo:0,hi:3},{rise:2.5});
  test.cut(r,'fore',1,.8);
  assert.throws(()=>test.cut(r,'aft',.2,1),e=>e.axis==='Y');
  const shared=test.finish().walls.filter(w=>w.shared.length===2);
  assert.equal(shared.length,3);
  assert.equal(shared.filter(w=>w.opening).length,1);
});
test('all 61 door centres are crossable, including 15 imported and eleven newly read plan doors',()=>{
  const doors=plan.openings.filter(q=>q.type==='door');
  assert.equal(doors.length,61);assert.equal(doors.filter(t=>t.status==='plan door').length,11);assert.equal(doors.filter(t=>t.status==='symbol').length,15);
  for(const o of doors){
    const [x,y]=o.axis==='X'?[o.centre,o.k]:[o.k,o.centre];
    for(const sign of [-1,1]){
      const dx=o.axis==='Y'?.32*sign:0,dy=dx?0:.32*sign;
      const p=nav.at(x-dx,y-dy,'boat');
      assert.ok(p&&!nav.reason(p),o.owner.id);
      const q=nav.move(p,dx*2,dy*2,false);
      near(q.x,x+dx);near(q.y,y+dy);
    }
  }
});
test('nine roof stairs work both ways and all interdeck approaches stay clear',()=>{
  assert.equal(plan.stairs.length,9);
  for(const f of plan.stairs)for(const s of [-1,1]){
    const {dx,dy,start,finish,run}=f,t=s===1?start:finish;
    const p=nav.at(t[0]-s*dx*.32,t[1]-s*dy*.32,'boat');
    assert.ok(p&&!nav.reason(p),f.id);
    const q=nav.move(p,dx*s*(run+.64),dy*s*(run+.64),false);
    near(Math.hypot(p.x-q.x,p.y-q.y),run+.64);
    near(s*(q.z-p.z),f.rise,.05);
  }
  assert.deepEqual(traversals(m,nav).filter(t=>!t.ok),[]);
});
