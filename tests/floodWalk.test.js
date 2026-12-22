import {test} from 'node:test';
import assert from 'node:assert/strict';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk} from '../src/walk/assembly.js';
import {floodFlow,openingFlow} from '../src/walk/floodFlow.js';
import {roomFlow,baySurface,surfaceLevel} from '../src/walk/shipFlow.js';
import {clearFraction,gateBlocks,floodLayout,dropTime,relief} from '../src/ship/floodDoors.js';
import {doorView} from '../src/walk/watertight.js';
import {Mesh,MeshBasicMaterial,DoubleSide,Raycaster,Vector3} from 'three';
import {hydroHull,simulateShip,waterAt,sample} from '../src/ship/floodHydro.js';
import {floodGrid} from '../src/walk/floodGrid.js';
import {skin} from '../src/walk/floodSurface.js';
import {watchPoint} from '../src/walk/floodWalk.js';
import {tankTopZ} from '../src/ship/structures.js';

const {model,nav,panels}=await compileWalk(spec);
const layout=floodLayout(model,panels),ship=hydroHull({layout}),trial=simulateShip(ship);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);
const run=(sim,grid,time)=>{
  while(sim.seconds<time)sim.step();
  near(sim.volume(),sim.admitted);
  assert.ok(sim.depth.every(x=>x>=0&&Number.isFinite(x)));
};

test('no head, dry sill, submerged slot, free spill and reverse flow',()=>{
  near(openingFlow(2,2,0,4),0);
  near(openingFlow(.3,.1,.33,1),0);
  near(openingFlow(1.2,.4,.1,.3),.62*.2*Math.sqrt(2*9.81*.8));
  near(openingFlow(1,0,0,2),.62*2/3*Math.sqrt(2*9.81));
  near(openingFlow(1,.34,.1,2),-openingFlow(.34,1,.1,2));
});

test('a level pond over a sloping floor stays still and reversing the gradient conserves volume',()=>{
  const cells=[{},...[0,.1,.4].map(bed=>({area:.01,bed}))];
  const edges=[1,2].map(a=>({a,b:a+1,distance:.1,width:.1,drag:.04}));
  const f=floodFlow({cells,edges,dt:.01,head:()=>0});
  f.depth.set([0,.3,.2,0]);
  for(let i=0;i<150;i++)f.step();
  near(f.depth[1],.3);near(f.depth[3],0);
  f.depth[3]=.48;
  for(let i=0;i<400;i++)f.step();
  near(f.volume(),.0098);assert.ok(f.depth[1]>.3);
});

test('C-102 wets from the door, responds to the actual undercut and restarts dry',()=>{
  const g=floodGrid(model,'cabin-c-102'),open=floodFlow(g),shut=floodFlow(g);
  const watch=watchPoint(g,nav),feet=g.locate(watch.p.x,watch.p.y);
  assert.ok(feet&&g.reservoir.length);
  const inlet=g.edges.filter(e=>!e.a);
  near(inlet.reduce((v,e)=>v+e.width,0),g.control.span);
  shut.closed=true;
  run(open,g,3);
  assert.equal(open.depth[feet],0);
  assert.ok(inlet.some(e=>open.depth[e.b]>.01));
  run(open,g,15);run(shut,g,15);
  assert.ok(open.depth[feet]>.02);
  assert.ok(shut.volume()>0&&shut.volume()<open.volume()/5);
  const low=shut.rate;
  shut.closed=false;shut.step();assert.ok(shut.rate>low*5);
  run(shut,g,35);
  open.reset();
  assert.equal(open.volume(),0);assert.equal(open.seconds,0);
  assert.ok(open.q.every(x=>x===0));
});

test('only the open end of mail-o feeds G, then water passes through three real doors',()=>{
  const g=floodGrid(model,'mail'),sim=floodFlow(g);
  for(const key of ['mail','letters'])assert.ok(watchPoint(g,nav,key));
  const entry=g.edges.filter(e=>!e.a);
  near(entry.reduce((v,e)=>v+e.width,0),g.hole.hi-g.hole.lo);
  for(const e of entry)near(g.cells[e.b].x-g.cells[e.b].w/2,g.hole.b);
  for(const e of g.edges)if(e.a&&g.cells[e.a].room!==g.cells[e.b].room){
    assert.ok(e.gate?.door);
    assert.ok([e.a,e.b].every(k=>e.gate.door.o.shared.includes(g.cells[k].room.id)));
  }
  run(sim,g,4);near(sim.volume(),0);
  run(sim,g,5);assert.ok(sim.volume(g.rooms[0])>0);
  for(const r of g.rooms.slice(1))near(sim.volume(r),0);
  run(sim,g,30);
  for(const r of g.rooms)assert.ok(sim.volume(r)>.5);
  assert.ok(Math.max(...sim.depth)<1);
});

test('the floor under the G to F return floods and the wet edge joins the Orlop stair',()=>{
  const g=floodGrid(model,'mail'),patch=roomFlow(ship,trial,g),{flow}=patch;
  const {a,b,hi}=g.hole,lobby=g.rooms.find(r=>r.id==='g-post-office-stair-vestibule');
  const corners=[a+.12,(a+b)/2,b-.12].flatMap(x=>[hi+.1,lobby.hi-.12].map(y=>g.locate(x,y)));
  assert.ok(corners.every(k=>k&&g.cells[k].room===lobby));
  assert.equal(g.locate((a+b)/2,hi-.1),0);
  patch.seek(patch.arrival+140);
  assert.ok(corners.every(k=>flow.depth[k]>.1));
  near(flow.volume(),flow.admitted);
  const surface=skin(g);
  surface.update(flow);
  const p=surface.geometry.attributes.position;
  assert.ok(p.array.every(Number.isFinite));
  const lip=g.locate(b+.04,(g.hole.lo+hi)/2);
  const level=g.cells[lip].bed+flow.depth[lip];
  for(let k=0;k<p.count;k++)if(p.getX(k)>a&&p.getX(k)<b&&p.getY(k)>g.hole.lo&&p.getY(k)<hi)
    assert.ok(p.getZ(k)<level+.1,'upstream pressure must not appear as a hump over the stair');
  for(const x of g.xs.filter(x=>x>a&&x<b)){
    const heights=[];
    for(let k=0;k<p.count;k++)if(Math.abs(p.getX(k)-x)<.00002&&Math.abs(p.getY(k)-hi)<.00002)heights.push(p.getZ(k));
    assert.equal(heights.length,2);
    near(...heights);
  }
  patch.seek(patch.arrival-1);
  assert.ok(corners.every(k=>flow.depth[k]===0));
});

test('a changed parent deck moves the water datum and a missing threshold reports a conflict',()=>{
  const id='cabin-c-102',grid=floodGrid(model,id);
  const floors=model.ship.floors.map(f=>f.d!=='C'?f:{...f,strips:f.strips.map(s=>({...s,z:(x,y)=>s.z(x,y)+.38}))});
  const leaves=model.doors.leaves.map(t=>t.id!==id?t:{...t,z:t.z+.38,low:t.low+.38});
  const shifted=floodGrid({...model,ship:{...model.ship,floors},doors:{leaves}},id);
  near(shifted.head(12),grid.head(12)+.38);
  near(shifted.cells[1].bed,grid.cells[1].bed+.38);
  assert.throws(()=>floodGrid({...model,doors:{leaves:[]}},id),e=>e.axis==='XY');
});

test('changing trim drives the actual stair and cabin sills, with reversible seeking and no second water load',()=>{
  const hull=ship,run=trial,short=simulateShip(hull,'contained');
  for(const id of ['mail','cabin-d-7','g-forward-CB-16']){
    const grid=floodGrid(model,id),patch=roomFlow(hull,run,grid);
    const {arrival,flow}=patch,at=watchPoint(grid,nav,id);
    assert.ok(at);
    const i=grid.locate(at.p.x,at.p.y);
    const x=grid.hole?grid.hole.b:grid.control.cx;
    const y=grid.hole?(grid.hole.hi+grid.hole.lo)/2:grid.control.cy;
    const f=sample(run,arrival+36),mass=f.v;
    patch.seek(arrival-3);near(flow.volume(),0);
    patch.seek(arrival+36);
    near(flow.source,waterAt(hull,f,x,y,grid.sill));
    near(flow.volume(),flow.admitted);
    const vol=flow.volume();
    assert.ok(vol>0&&flow.depth[i]>0,id);
    patch.seek(arrival-3);near(flow.volume(),0);
    patch.seek(arrival+36);near(flow.volume(),vol);
    near(sample(run,arrival+36).v,mass);
    if(id==='mail')assert.equal(roomFlow(hull,short,grid),null);
  }
});

test('bridge release seats twelve vertical doors and leaves transit cuts clear',()=>{
  const lower=trial.gates.filter(g=>g.vertical);
  assert.equal(lower.length,12);
  assert.equal(trial.gates.length,32);
  for(const g of lower){
    near(clearFraction(g,0),1);
    near(clearFraction(g,dropTime/2),.5);
    near(clearFraction(g,dropTime),0);
    assert.ok(doorView(nav,g));
    const point=x=>({d:g.d,x:g.x+x,y:g.y,z:g.sill});
    assert.ok(!gateBlocks(g,0,point(.24),point(-.06)));
    assert.ok(gateBlocks(g,30,point(.24),point(-.06)));
    assert.ok(!gateBlocks(g,30,point(.05),point(.1)));
  }
  const f=trial.gates.find(g=>g.d==='F'&&g.ref==='D');
  near(clearFraction(f,600),1);near(clearFraction(f,1300),0);
  assert.ok(!lower.some(g=>g.ref==='C'));
  assert.equal(lower.filter(g=>g.trunk).length,2);
  assert.throws(()=>floodLayout(model,panels.filter(p=>p.id!=='Doorway E')),/twelve sliding doors/);
});

test('crew route stops before No. 5, aft relief precedes full lift, float releases follow rising water',()=>{
  const door=ref=>trial.gates.find(g=>g.vertical&&g.ref===ref);
  for(const ref of 'KJHG'){
    near(clearFraction(door(ref),1800),1);
    near(clearFraction(door(ref),6000),1);
  }
  for(const ref of 'FE')near(clearFraction(door(ref),6000),0);
  near(clearFraction(door('O'),1900)*door('O').height,relief);
  for(const ref of 'LMNO')near(clearFraction(door(ref),3600),1);
  const g=door('G');
  assert.ok(Number.isFinite(g.trip)&&g.exchange>0);
  near(clearFraction(g,g.trip+dropTime),0);
  near(clearFraction(g,1800),1);
  assert.ok(trial.peakError<1e-6);
  const compare=simulateShip(ship,'aft');
  assert.ok(compare.gates.every(g=>clearFraction(g,2000)===0));
});

test('E seats before water reaches the working plates, but a sill down on the inner bottom passes water',()=>{
  const e=trial.gates.find(g=>g.vertical&&g.ref==='E');
  const level=waterAt(ship,sample(trial,dropTime),e.x+.1,e.y,e.sill);
  const bottom=tankTopZ(e.x,e.y);
  near(e.sill,model.houses.tankTop.fire.floor);
  assert.ok(bottom<level&&level<e.sill);
  near(e.exchange,0);
  const lowered={...layout,gates:layout.gates.map(g=>g.id===e.id?{...g,sill:bottom}:g)};
  const control=simulateShip(hydroHull({layout:lowered}));
  assert.ok(control.gates.find(g=>g.id===e.id).exchange>0);
});

test('above submerged bulkheads the free surface is continuous, without levelling sealed compartments',()=>{
  const i=ship.walls.findIndex(w=>w.id==='F'),w=ship.walls[i];
  const sim={pose:sample(trial,9470)};
  const surface=baySurface(model,{state:{cut:'D',mode:'walk'}},ship,sim);
  for(const time of [9350,9400,9445,9470,9490,9510,9531]){
    const p=sim.pose=sample(trial,time);
    const levels=[...p.levels];
    surface.update();
    const pos=surface.geometry.attributes.position;
    for(const side of [0,1]){
      const y=side?5:-5;
      const z=surfaceLevel(ship,p,i,side,w.x,y);
      assert.ok(z>w.z);
      near(z,surfaceLevel(ship,p,i+1,side,w.x,y));
      near(z-(w.x-158)*p.sx,surfaceLevel(ship,p,i,side,158,y));
      const hits=[];
      for(let j=0;j<pos.count;j++)if(Math.abs(pos.getX(j)-w.x)<.00002&&pos.getY(j)===y)hits.push(pos.getZ(j));
      assert.ok(hits.length>=2&&hits.every(v=>Math.abs(v-z)<.00002));
    }
    assert.deepEqual(p.levels,levels);
  }
  const closed={...sim.pose,sx:0,sy:0,levels:ship.zones.map(()=>w.z-1)};
  closed.levels[2*i+2]=w.z+.6;
  near(surfaceLevel(ship,closed,i,0,w.x,0),w.z-1);
  near(surfaceLevel(ship,closed,i+1,0,w.x,0),w.z+.6);
  surface.geometry.dispose();
});

test('drawn water, soundings and dry side all change at the aft jamb, never mid-passage',()=>{
  const pose={...trial.frames[0],levels:Array(32).fill(-60)};
  const mat=new MeshBasicMaterial({side:DoubleSide});
  const ray=new Raycaster();
  for(const t of layout.throats){
    const gate=trial.gates.find(g=>g.vertical&&g.ref===t.ref);
    pose.levels.fill(-60);pose.levels[gate.index+2]=2.45;
    const skin=baySurface(model,{state:{cut:'tankTop',mode:'walk'}},ship,{pose});
    skin.update();const mesh=new Mesh(skin.geometry,mat);
    const y=gate.y;
    for(const x of [gate.x-.05,gate.x+.05,t.x-.05,t.x+.05]){
      ray.set(new Vector3(x,y,3),new Vector3(0,0,-1));
      const wet=x>gate.x;
      assert.equal(waterAt(ship,pose,x,y,gate.sill)>2,wet);
      assert.equal(ray.intersectObject(mesh).some(h=>h.point.z>2),wet,t.ref+' at '+x);
    }
    assert.ok(waterAt(ship,pose,t.x-.2,t.hi+.12,gate.sill)<0);
    skin.geometry.dispose();
  }
  const wet={...pose,levels:Array(32).fill(3)};
  near(waterAt(ship,wet,210,0,2.3),-60);near(waterAt(ship,wet,210,2,2.3),3);
  mat.dispose();
});

test('the current carries across the C-102 threshold into the cabin and stops at the closed leaf',()=>{
  const grid=floodGrid(model,'cabin-c-102'),sim=floodFlow(grid);
  run(sim,grid,19);
  const surface=skin(grid),{cx,cy,nx,ny,dx,dy}=grid.control;
  const {position:p,drift:v}=surface.geometry.attributes;
  function currents(){
    surface.update(sim);
    const speeds=[];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)-cx,y=p.getY(i)-cy;
      if(Math.abs(x*dx+y*dy)<.05&&Math.abs(x*nx+y*ny)<.00002)
        speeds.push(v.getX(i)*nx-v.getY(i)*ny);
    }
    return speeds;
  }
  const open=currents();
  assert.ok(open.length>=2&&open.every(v=>v>.3));
  sim.closed=true;
  assert.ok(currents().some(v=>v===0));
  surface.geometry.dispose();
});

import {passageGrid} from '../src/walk/floodGrid.js';

test('the post-office stair plume meets the return without piling velocity head across its back edge',()=>{
  const grid=floodGrid(model,'mail'),sim=floodFlow(grid),water=skin(grid);
  const {a,b,lo,hi}=grid.hole;
  assert.equal(grid.below.id,'orlop-mail');
  for(const t of [20,28.32,45,87.88,120]){
    run(sim,grid,t);
    water.update(sim);
    const rim=water.stairLevel(a,hi);
    const lip=water.stairLevel(b,(hi+lo)/2);
    assert.ok(Number.isFinite(lip)&&rim>9.95);
    for(let j=0;j<=16;j++){
      const y=lo+(hi-lo)*j/16;
      near(water.stairLevel(a,y),rim);
      const limit=Math.max(rim,water.stairLevel(b,y))+.052;
      for(let k=1;k<10;k++)assert.ok(water.stairLevel(a+(b-a)*k/10,y)<limit);
    }
    if(t===87.88)assert.ok(water.stairLevel(205.527,-5.367)>10.65);
  }
  water.geometry.dispose();
});

test('C-102 feeds neighbouring doors through their own gaps, holds an opened leaf and preserves the room loads',()=>{
  const g=passageGrid(model,'cabin-c-102'),sim=floodFlow(g);
  const side=g.doors.find(t=>t.id==='cabin-c-100');
  const opposite=g.doors.find(t=>t.id==='c-aft-service-room-beside-chief-steward');
  assert.ok(side&&opposite);
  assert.equal(sim.swing(side,1),1);
  assert.equal(sim.swing(side,0),0);
  run(sim,g,28);
  for(const t of [side,opposite]){
    assert.equal(sim.angle(t),0);
    assert.ok(sim.volume(t.room)>0&&sim.volume(t.room)<sim.volume(g.focus)/6);
    assert.ok(sim.thrust(t)>70);
  }
  const initial=sim.volume(side.room);
  sim.swing(side,1);
  assert.equal(sim.swing(side,0),1);
  run(sim,g,30);
  assert.ok(sim.volume(side.room)>initial*2);
  assert.equal(sim.angle(opposite),0);
  assert.ok(sim.volume(opposite.room)<sim.volume(side.room));
  const surface=skin(g);
  surface.update(sim);
  for(const a of Object.values(surface.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
  surface.geometry.dispose();
  sim.reset();
  assert.equal(sim.angle(side),0);assert.equal(sim.volume(),0);
});

test('the advancing passage supply crosses the former 18 metre crop and runs out on the floor',()=>{
  const g=floodGrid(model,'cabin-c-102'),sim=floodFlow(g);
  const {cx,cy}=g.control;
  const point=g.supply.sample(86.65,7.7);
  assert.ok(86.65>cx+18);
  assert.ok(sim.supply(57.29,point.delay,point.bed)>point.bed);
  assert.ok(sim.supply(5,point.delay,point.bed)<point.bed);
  for(const [x,y,u,v] of g.reservoir)for(const [a,b] of [[x,y],[u,v]]){
    if(Math.max(Math.abs(cx-a),Math.abs(cy-b))<30)continue;
    const q=g.supply.sample(a,b);
    assert.ok(sim.supply(120,q.delay,q.bed)<=q.bed);
  }
});

import {drawPartitions} from '../src/walk/joinery.js';
import {Batch} from '../src/walk/batch.js';
test('the free end of the G mail-stair partition has two faces and a return inside its navigation width',()=>{
  const b=new Batch(),plan=model.houses.G;
  const {b:x,lo:y}=floodGrid(model,'mail').hole;
  drawPartitions(b,model,plan,new Set(),panels);
  const pos=b.groups.get('paint').pos.subarray();
  let cap=false;
  for(let k=0;k<pos.length;k+=9){
    const yy=[1,4,7].map(j=>pos[k+j]);
    if([0,3,6].every(j=>Math.abs(pos[k+j]-x)<.0001)&&
       Math.abs(Math.min(...yy)-y+.03)<.0001&&Math.abs(Math.max(...yy)-y-.03)<.0001)cap=true;
  }
  assert.ok(cap);
});
