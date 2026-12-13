import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {deckZ} from '../src/ship/hull.js';
import {stairContext,buildStairs,stairRegistration,measurements,levels,validStairs,stairChecks} from '../src/ship/stairAnchors.js';
import {pieces,plate,rails} from '../src/ship/stairMesh.js';
import {meshMap} from '../alignment/registration.mjs';

let state;
await workspaceStore(fileURLToPath(new URL('../',import.meta.url)))({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
const ctx=stairContext(state),units=buildStairs(ctx);
const [grand,second]=units;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
const allSheets=[...Object.keys(measurements.second),'profile'];
test('Two six-rise stairwells meet the measured lift envelopes and M',()=>{
  assert.equal(stairChecks.length,12);
  for(const u of units){
    assert.deepEqual(u.rises.map(r=>r.d),levels.slice(1));
    assert.deepEqual(u.rises.map(r=>r.top),levels.slice(0,-1));
  }
  close(grand.end,ctx.lifts.grand.x[0]);close(grand.edge,ctx.lifts.grand.halfBreadth);
  close(second.foot,ctx.lifts.second.x[0]);close(second.turn,ctx.lifts.second.x[1]);
  close(second.inner,ctx.lifts.second.halfBreadth);
  for(const d of ['E','F'])close(second.end,ctx.fit.consensus['bulkhead M'].perDeck[d].x);
});
test('Up arrows follow the actual treads, with an independent F connection',()=>{
  for(const r of grand.rises.slice(0,-1)){
    const [a,b,c]=r.flights;
    assert.ok(a.start[0]<a.finish[0]);
    assert.ok(b.start[1]<b.finish[1]&&c.start[1]>c.finish[1]);
    close(b.finish[1],-c.finish[1]);
  }
  const [cross,port]=grand.rises.at(-1).flights;
  assert.ok(cross.start[1]<0&&cross.finish[1]>0&&port.finish[0]<port.start[0]);
  for(const r of second.rises){
    const [s,p]=r.flights;
    assert.ok(s.start[0]<s.finish[0]&&s.start[1]<0);
    assert.ok(p.start[0]>p.finish[0]&&p.start[1]>0);
  }
});
test('Every tread touches its neighbours and meets the actual landing and deck height',()=>{
  for(const reverse of [0,1]){
    const all=buildStairs(ctx,Object.fromEntries(stairChecks.map(c=>[c.id,{reverse}])));
    for(const u of all)for(const r of u.rises){
      for(const f of r.flights){
        close(f.lo,f.first?deckZ(r.d,f.start[0]):r.z);
        close(f.hi,f.first?r.z:deckZ(r.top,f.finish[0]));
        const boundary=f.first?f.treads.at(-1).back:f.treads[0].front;
        for(const p of boundary)assert.ok(r.landing.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<1e-6)||
          !u.grand&&p[0]===u.turn&&Math.abs(p[1])<=u.edge);
        for(const [i,t] of f.treads.entries()){
          assert.ok(t.z>t.base);
          close(t.base,i===0?f.lo:f.treads[i-1].z);
          if(i)assert.deepEqual(t.front,f.treads[i-1].back);
        }
        close(f.treads.at(-1).z,f.hi);
      }
      const finite=g=>{assert.ok(g.getAttribute('position').array.every(Number.isFinite));g.dispose();};
      for(const t of pieces(r))finite(plate(t.polygon,t.z,t.base));
      rails(r,finite);
    }
  }
});
test('All native readings lie within the exported windows. Registration preserves every old tie and positive area',()=>{
  const windows=JSON.parse(readFileSync(new URL('../evidence/stairs/windows.json',import.meta.url)));
  for(const k of allSheets){
    const {grid,ties}=stairRegistration(ctx,units,k);
    assert.ok(grid.minDet>=.15,k);
    for(const {point,axis} of ctx.pins[k]){
      const change=meshMap(grid,...point)[axis]-meshMap(ctx.fit.reconciliation[k],...point)[axis];
      assert.ok(Math.abs(change)<.0001,k+' old tie '+change);
    }
    for(const t of ties){
      const origin=windows[t.core+'-'+k];
      assert.ok(t.raw.every((v,i)=>v>=origin[i]&&v-origin[i]<(k==='profile'?[620,1020]:[660,500])[i]));
      if(state.plans[k].plane==='profile'){
        assert.ok(grid.calibration);
        assert.equal(t.after,t.before,t.id);
        assert.ok(Number.isFinite(t.after));
      }else if(t.comparison){
        assert.ok(state.plans[k].reviewed);
        assert.ok(Number.isFinite(t.after));
        assert.ok(Math.abs(t.after)>.10,t.id+' must remain a measurable disagreement');
      }else assert.ok(Math.abs(t.after)<.05,k+' '+t.id+' '+t.after);
    }
  }
});
test('Shared, individual and paper edits are independent, reversible and validated',()=>{
  const edits={grand:{run:3.27},'second.A':{reverse:1,first:9},'ink.grand.F':{0:null,1:4}};
  assert.ok(validStairs(edits)&&validStairs(ctx.defaults));
  for(const bad of [{second:{setback:-1}},{'second.A':{first:2.3}},{'grand.C':{width:100}},{'grand.Z':{}},{'ink.grand.F':{1:61}},{'ink.grand.foo':{}}])assert.ok(!validStairs(bad));
  const next=buildStairs(ctx,edits);
  close(next[0].foot,grand.turn-3.27);
  assert.deepEqual(next[0].rises[5],grand.rises[5]);
  assert.equal(next[1].rises[0].flights[0].name,'Port');
  assert.equal(next[1].rises[0].flights[0].count,9);
  assert.deepEqual(next[1].rises.slice(1),second.rises.slice(1));
  const {ties}=stairRegistration(ctx,next,'F',edits);
  assert.ok(ties[0].disabled);assert.equal(ties[1].raw[0],ties[1].origin[0]+4);
  assert.deepEqual(buildStairs(ctx),units);
});
