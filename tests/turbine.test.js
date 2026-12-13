import {meshMap} from '../alignment/registration.mjs';
import {checkHull} from '../src/ship/turbineEvidence.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {reviewBay} from '../src/ship/deckBay.js';
import {deckZ,halfBreadth} from '../src/ship/hull.js';
import {bulkhead,flatZ,tankTopZ,tankTopHalfBreadth} from '../src/ship/structures.js';
import {turbineBay,validTurbine,turbineChecks} from '../src/ship/turbine.js';
import {insideCasing,openAt,slice,outline} from '../src/ship/steppedBay.js';

let state;
const root=fileURLToPath(new URL('../',import.meta.url));
await workspaceStore(root)({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
const before=JSON.stringify(state);
const bay=turbineBay(reviewBay(state),state.plans);
const {rows,geometry,neighbor,turbine}=bay;
const [M,L]=rows[0].ends;
const close=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b);
const center=t=>[0,1,2].map(i=>t.reduce((sum,p)=>sum+p[i]/3,0));
const area=ring=>Math.abs(ring.slice(1).reduce((s,[x,y],i)=>s+ring[i][0]*y-x*ring[i][1],0))/2;

test('turbine review uses the marked G, F and E openings and independent profile',()=>{
  assert.equal(JSON.stringify(state),before);
  assert.equal(M,bulkhead('M').x);
  assert.equal(L,bulkhead('L').x);
  for(const r of rows.slice(0,3)){
    const base=bay.fit.consensus['turbine casing'].perDeck[r.deck];
    close(r.x0,r.deck==='E'?turbine.evidence.aft:base.x[0]);close(r.y1,base.halfBreadth);
    close(r.x1,base.x[1],r.deck==='F'?.005:1e-8);
  }
  assert.notEqual(bay.fit.reconciliation.profile,neighbor.fit.reconciliation.profile);
  assert.ok(bay.fit.reconciliation.D.minDet>.15);
  for(const [x,y] of [[2282,66],[2282,386],[2285,578],[2285,904]])
    close(meshMap(bay.fit.reconciliation.D,x/30-12,16-y/30)[0],M,.002);
  assert.equal(flatZ('orlop',(M+L)/2),null);
});

test('plates meet the hull, exclude each opening and retain corner plating',()=>{
  geometry.forEach((g,i)=>{
    const r=rows[i];
    for(const [x,y,z] of g.outer){
      close(z,deckZ(r.deck,x));close(Math.abs(y),halfBreadth(x,z));
    }
    let total=0;
    for(const t of [...g.plates,...g.platform]){
      assert.ok(!openAt(r,...center(t)));
      total+=area([...t,t[0]]);
    }
    close(r.area,area(outline(r)));
    close(area(g.opening),r.area);
    close(total+r.area,area(g.outer));
  });
  assert.ok(!openAt(rows[0],66,9));
  assert.ok(!openAt(rows[3],81,2));
  assert.ok(openAt(rows[3],81,-2));
});

test('both shell meshes meet along L, and the tank wings follow the shell',()=>{
  for(const [i,g] of geometry.entries()){
    assert.deepEqual(g.ribs[1],neighbor.geometry[i].ribs[0]);
    assert.equal(rows[i].ends[1],neighbor.rows[i].ends[0]);
    for(const [x,y,z] of g.hull.flat())close(Math.abs(y),halfBreadth(x,z));
    for(const t of g.hull){
      const [x,y,z]=center(t);
      close(Math.abs(y),halfBreadth(x,z),.01);
    }
    for(const [x,y,z] of g.tank.flat()){
      close(z,tankTopZ(x,y));
      if(Math.abs(y)===tankTopHalfBreadth(x))close(Math.abs(y),halfBreadth(x,z));
    }
    assert.ok(g.ends.every(t=>t.every(([x])=>x===M)||t.every(([x])=>x===L)));
    assert.ok(!g.walls.some(t=>t.every(([x])=>x===L||x===M)));
  }
});

test('each interdeck wall separates the open well from solid plating on both decks',()=>{
  geometry.forEach((g,i)=>{
    for(const t of g.walls){
      const [x,y]=center(t);
      const dx=t.every(p=>p[0]===t[0][0]) ? .00001 : 0;
      const dy=dx?0:.00001;
      const voidAt=s=>[rows[i],rows[i+1]].some(r=>insideCasing(r,x+s*dx,y+s*dy));
      assert.notEqual(voidAt(-1),voidAt(1));
      for(const [u,,z] of t)assert.ok(z===deckZ(g.deck,u)||z===deckZ(rows[i+1].deck,u));
    }
  });
});

test('live sections distinguish the G platform from the E passage at the shared boundary',()=>{
  for(const [i,g] of geometry.entries()){
    for(const x of [M+.1,66,71,77,80.2,L-.1]){
      const section=slice([...g.plates,...g.platform],0,x);
      const covered=section.some(([a,b])=>a[0]*b[0]<=0);
      assert.equal(covered,!openAt(rows[i],x,0));
    }
    assert.equal(openAt(rows[i],L-.1,0),['F','D'].includes(g.deck));
  }
});

test('linked edits rebuild both decks and restore without changing paper or prior review',()=>{
  assert.equal(new Set(turbineChecks.map(c=>c.id)).size,8);
  assert.equal(validTurbine({D:{width:4}}),false);
  assert.equal(validTurbine({F:{forward:80}}),false);
  assert.equal(validTurbine({G:{width:20}}),false);
  const edit={width:3.5,aft:76};
  assert.ok(validTurbine({E:edit}));
  turbine.apply(rows[2],edit);
  for(const i of [2,3]){
    assert.equal(rows[i].y1,3.5);assert.equal(rows[i].x0,76);
    close(area(bay.geometry[i].opening),rows[i].area);
  }
  assert.ok(turbine.affected(rows[2]).some(c=>c.id==='D.corner'));
  assert.deepEqual(turbine.path.find(c=>c.id==='D.corner').point.slice(0,2),[76,3.5]);
  turbine.apply(rows[2],{});
  assert.deepEqual(bay.geometry.map(g=>g.opening),geometry.map(g=>g.opening));
  assert.equal(JSON.stringify(state),before);
});

test('upper wall uses one reading per level with the A inset kept as evidence',()=>{
  const {aft,sources,corner,gRise}=turbine.evidence;
  const at=d=>sources.find(s=>s.d===d).x;
  const combined=[at('D'),at('E'),at('profile'),(at('B')+at('nara-b'))/2,(at('C')+at('nara-c'))/2];
  close(aft,combined.sort((a,b)=>a-b)[2]);
  close(rows[2].x0,aft);close(rows[3].x0,aft);
  for(const d of ['A','nara-a'])close(sources.find(s=>s.d===d&&s.inset).x-at(d),.65,.03);
  assert.ok(Math.hypot(corner[0]-rows[0].corner.x,corner[1]-rows[0].corner.y)<.12);
  assert.ok(gRise>.35&&gRise<.45);
});

test('D and E follow the casing strokes while the short G floor remains an independent comparison',()=>{
  const grids=bay.fit.reconciliation;
  for(const d of ['D','E','profile']){
    assert.ok(grids[d].minDet>.15);
    if(d==='profile'){
      assert.deepEqual(grids[d].offsets,reviewBay(state).fit.reconciliation.profile.offsets);
      const gap=grids[d].residuals['G-floor'];
      assert.ok(gap>.42&&gap<.45);
    }else assert.ok(Math.max(...Object.values(grids[d].residuals))<.002);
  }
  for(const [deck,x,y,axis,value] of [
    ['D',2622,481,0,rows[3].x0],['D',2670,384.5,1,rows[3].y1],
    ['E',2641.5,480,0,rows[2].x0],['profile',2630,1700,0,rows[2].x0],
    ['profile',2280,1900.8,1,deckZ('G',64.6)]]){
    const actual=meshMap(grids[deck],x/30-12,state.plans[deck].yTop-y/30);
    if(deck==='profile'){
      const gap=grids.profile.residuals[axis?'G-floor':'upper-aft'];
      const local=Math.abs(actual[axis]-(axis?deckZ('G',actual[0]):value));
      assert.ok(local<=gap+1e-7);
      if(axis)close(local,.40,.01);
      else close(local,gap,.012);
    }else close(actual[axis],value,.012);
  }
});

test('automatic hull check catches a displaced deck edge or a displaced drawing',()=>{
  const audit=bay.turbine.hull;
  assert.ok(audit.ok&&audit.join===0&&audit.samples===24&&audit.scan<1/30);
  const plan=state.plans.G,grid=bay.fit.reconciliation.G;
  const bad=structuredClone(geometry[0].outer);
  bad[0][1]+=.1;
  assert.equal(checkHull(plan,grid,[{outer:bad}]).ok,false);
  const offsets=grid.offsets.map((v,i)=>i%2?v+.1:v);
  assert.equal(checkHull(plan,{...grid,offsets},geometry).ok,false);
  assert.ok(!turbineChecks.some(c=>c.id==='G.hull'));
});

test('G has a platform inside the full casing up to L with no intervening wall',()=>{
  const g=geometry[0],r=rows[0],x=(r.x1+L)/2;
  close(r.platformEnd,L);
  for(const y of [0,8,-8]){
    assert.ok(insideCasing(r,x,y));
    assert.ok(!openAt(r,x,y));
  }
  assert.ok(!insideCasing(rows[2],x,0));
  assert.ok(g.platform.length>0&&geometry.slice(1).every(other=>!other.platform.length));
  assert.ok(g.plates.every(t=>!insideCasing(r,...center(t))));
  assert.ok(g.platform.every(t=>insideCasing(r,...center(t))&&!openAt(r,...center(t))));
  assert.ok(!g.walls.some(t=>t.every(p=>p[0]===r.x1)));
  close(g.platform.reduce((sum,t)=>sum+area([...t,t[0]]),0),(L-r.x1)*(r.y1-r.y0));
  close(area(g.platformRim),(L-r.x1)*(r.y1-r.y0));
  const sides=slice(g.walls,0,x).flat();
  assert.ok(sides.length&&sides.every(([y])=>Math.abs(y)===r.y1));
  assert.ok(slice(g.platform,1,0).length>0);
  assert.equal(slice(g.platform,0,r.x1-.01).length,0);
});

test('the profile correction preserves straight runs aft of the switchboard',()=>{
  const grid=bay.fit.reconciliation.profile;
  for(const v of [1890,1900.8]){
    const z=u=>meshMap(grid,u/30-12,72-v/30)[1];
    for(let u=2100;u<2270;u+=5){
      assert.ok(Math.abs(z(u+5)-z(u))<.01);
      assert.ok(Math.abs(z(u+5)+z(u-5)-2*z(u))<.004);
    }
  }
});
