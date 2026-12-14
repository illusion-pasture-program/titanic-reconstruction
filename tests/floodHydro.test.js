import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {SHIP} from '../src/ship/shipDef.js';
import {hydroHull,simulateShip,sample,line,waterAt,rho} from '../src/ship/floodHydro.js';
import {attitude} from '../src/walk/flotation.js';

const hull=hydroHull(),run=simulateShip(hull);
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
test('intact displacement, waterplane and transverse BM match the builder figures before calibration',()=>{
  const {dry}=hull,ref=SHIP.hydrostatics.april14;
  near(dry.v*rho/ref.displacement,1,.005);
  near(dry.area/ref.waterplane,1,.005);
  near(dry.iy/dry.v,ref.bm,.04);
  const f=run.frames[0];
  near(f.d,ref.draft);near(f.sx,0);near(f.sy,0);near(f.v,0);
});
test('simultaneous sea, cross-flood and overtopping flows conserve volume to the large-angle limit',()=>{
  assert.equal(hull.bays.length,16);
  assert.equal(run.reason,'Large-angle limit');
  assert.ok(run.peakError<1e-6);
  assert.ok(run.events.some(e=>e.text.includes('into Boiler room 4')));
  assert.ok(run.events.some(e=>e.text.includes('awash')));
  for(const f of run.frames){
    assert.ok(f.volumes.every((v,i)=>v>=-1e-9&&v<=hull.zones[i].cap+1e-8));
    assert.ok(f.levels.every(Number.isFinite));
    if(f.time<6000)assert.ok(Math.abs(f.residual)<20);
  }
  const before=sample(run,300),after=sample(run,run.events.find(e=>e.text.includes('into Boiler room 4')).time+60);
  assert.ok(before.sx>0&&before.sy<0&&before.d>run.frames[0].d);
  assert.ok(before.volumes[20]>before.volumes[21]);
  assert.ok(before.volumes[18]===0&&after.volumes[18]>0);
  assert.ok(waterAt(hull,before,206,-5,10)<10&&waterAt(hull,after,206,-5,10)>10);
});
test('mirror damage reverses heel and changing ends reverses trim',()=>{
  const port=simulateShip(hull,'ship',{side:1,limit:650});
  for(const f of port.frames){
    const mirror=sample(run,f.time);
    near(f.sx,mirror.sx);near(f.sy,-mirror.sy);near(f.v,mirror.v);
  }
  for(const key of ['aft','contained']){
    const q=simulateShip(hull,key),f=q.frames.at(-1);
    assert.equal(q.reason,'Equilibrium');assert.equal(q.events.length,0);
    assert.ok(key==='aft'?f.sx<0:f.sx>0);
    near(f.rate,0,.0001);near(f.sy,0,.0001);near(f.residual,0,.02);
  }
});
test('every exterior waterline point transforms onto the ocean at the same height',()=>{
  for(const t of [0,300.25,4000,run.end]){
    const f=sample(run,t),a=attitude(f);
    for(const x of [0,120,259])for(const y of [-12,0,12]){
      const world=new Vector3(x,line(f,x,y),-y).applyQuaternion(a.rotation).add(a.shift);
      near(world.y,SHIP.draft);
    }
  }
});
test('halving the timestep and refining hull stations preserves first spill and one-hour trim',()=>{
  const fine=simulateShip(hydroHull({dx:1,strips:18,dz:.05}),'ship',{dt:1,limit:3600});
  const a=sample(run,3600),b=sample(fine,3600);
  near(a.v/b.v,1,.005);near(a.sx,b.sx,.0005);near(a.d,b.d,.05);
  near(run.events[0].time,fine.events[0].time,15);
});
test('moving D recompiles both adjacent capacities and the flood path, reversed order fails by axis',()=>{
  const move=dx=>hydroHull({heads:SHIP.bulkheads.map(b=>b.id==='D'?{...b,x:b.x+dx}:b)});
  const moved=move(.6);
  near(moved.walls[11].x,hull.walls[11].x+.6);
  assert.ok(moved.zones[22].cap>hull.zones[22].cap&&moved.zones[24].cap<hull.zones[24].cap);
  assert.throws(()=>move(18),/Hold 3.*X/);
});
