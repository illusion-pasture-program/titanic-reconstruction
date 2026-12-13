import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {edgeSource} from '../alignment/f-edges-source.mjs';
import {runSource} from '../alignment/structure-run-source.mjs';
import {edgeChecks,edgeWindows} from '../src/review/fEdges.js';
import {floorDrop,structuralReadings,localRise} from '../alignment/live-alignment.mjs';
import {toPaper} from '../src/review/deckStairGuide.js';
import {macroReceipt,interpolate} from '../alignment/profile-datum.mjs';
const read=path=>JSON.parse(readFileSync(path));
const report=read('data/evidence/f-edges.json');
const approx=(a,b,epsilon=1e-6)=>assert.ok(Math.abs(a-b)<epsilon,a+' vs '+b);
test('All twelve decisions survive publication with all three height qualifications',()=>{
  assert.equal(structuralReadings.scope,runSource(process.cwd()).scope);
  assert.equal(new Set(structuralReadings.traces.map(t=>t.id)).size,12);
  assert.deepEqual(Object.keys(structuralReadings.limits),['down','stair','up']);
  assert.ok(floorDrop>.40&&floorDrop<.43);
  const {scale,keel}=macroReceipt.calibrated.profile;
  const z=(interpolate(keel,8192)-3490)/scale;
  approx(report.stair.bottom,z,.03);
  approx(report.stair.landing,(interpolate(keel,8191)-3434)/scale,.03);
});
test('The complete rise follows its floor and preserves plan, upper contact and counts',()=>{
  const make=(base,top)=>({id:'grand.F',bottom:base,topZ:top,v:{split:45},flights:[7,8].map((count,i)=>({
    count,first:!i,treads:Array.from({length:count},(_,j)=>({front:[[j,0],[j,1]]}))
  }))});
  const a=localRise(make(11.5,14)),b=localRise(make(11.65,14.15));
  assert.deepEqual(localRise(a),a);
  for(const [i,f] of a.flights.entries()){
    const next=b.flights[i];
    assert.equal(f.treads.length,i?8:7);
    approx(f.lo,i?a.z:a.bottom);
    approx(f.hi,i?a.topZ:a.z);
    f.treads.forEach((t,j)=>{
      approx(t.base,j?f.treads[j-1].z:f.lo);
      approx(next.treads[j].z,t.z+.15);
      assert.deepEqual(t.front,next.treads[j].front);
      assert.ok(t.z>t.base);
    });
  }
  assert.throws(()=>localRise(make(14.5,14)),/Grand .*Z/);
});
test('Every edge is inside its native crop and the independent plan transforms round-trip',()=>{
  const base=edgeSource(process.cwd());
  assert.equal(base.revision,report.revision);
  assert.equal(new Set(edgeChecks.map(q=>q.id)).size,12);
  for(const q of edgeChecks){
    q.panels.forEach(([key,,u,v,,{trace,ref}],i)=>{
      const [,x,y,w,h]=edgeWindows[key],png=readFileSync('evidence/f-edges/'+key+'.png');
      assert.equal(png.readUInt32BE(16),w);assert.equal(png.readUInt32BE(20),h);
      assert.deepEqual([u,v],trace[1]);
      for(const [a,b] of [...trace,...ref])assert.ok(a>=x&&a<x+w&&b>=y&&b<y+h);
      const {points}=report.data[q.id][i];
      assert.equal(points.length,trace.length);
      if(q.plan)points.forEach(({xyz},j)=>{
        const p=toPaper(report.axes[key])(xyz);
        p.forEach((value,k)=>approx(value,trace[j][k],.01));
      });
    });
  }
});
test('Plan width, model, and profile stay separate and lower wall endpoints do not define shelf length',()=>{
  const {data,spans,stair}=report;
  const width=data.stop[1].points[1].xyz[0]-data.stop[0].points[1].xyz[0];
  approx(width,1.77,.02);
  assert.ok(stair.profileWidth-stair.width>.40);
  for(const pair of spans)for(const s of pair)approx(s.low+s.high,s.right-s.left,.00003);
  assert.ok(Math.abs(spans[0][0].high-spans[0][1].high)>.3);
  assert.ok(Math.abs(spans[1][0].low-spans[1][1].low)<.03);
});
import {liftSpans} from '../src/review/fEdgeView.js';

test('Lift wall check follows the right E stroke and distinguishes both divider junctions',()=>{
  const {lift}=report,check=edgeChecks.find(q=>q.id==='lift');
  for(const [d,,,,,{trace}] of check.panels){
    for(const {near,far,alternative} of lift[d]){
      const inverse=toPaper(report.axes[d]);
      for(const p of [near,far,alternative].filter(Boolean)){
        const [u,v]=inverse([p.x,p.y]);
        approx(u,p.u,.01);approx(v,p.v,.01);
      }
      approx(interpolate(trace.map(([u,v])=>[v,u]),near.v),near.u,1);
      assert.ok(far.u>near.u);
      if(d==='E')assert.ok(near.u-alternative.u>=8);
    }
  }
  const a=liftSpans(lift),b=liftSpans(lift,'prior');
  approx(a.E.wall,2.34,.01);approx(a.E.stair,2.56,.01);
  approx(a.E.wall,a.D.wall,.01);
  approx(b.E.wall,b.D.wall,.02);
  approx(a.C.wall,a.B.wall,.04);
  for(const pair of [[a.E,a.D],[b.E,b.D],[a.C,a.B]])assert.ok(pair[0].stair-pair[1].wall>.18);
  // Agreement in local span is not an alignment constraint on the sheets.
  assert.ok(lift.D[0].near.x-lift.E[0].near.x>.2);
});
