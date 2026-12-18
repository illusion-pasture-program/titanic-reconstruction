import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk} from '../src/walk/assembly.js';
import {Batch} from '../src/walk/batch.js';
import {roundRail} from '../src/walk/curves.js';
import {ironTread} from '../src/walk/lowerWorks.js';
import {landingSectors,windingPlan} from '../src/walk/crewWindings.js';
import {clearSight} from '../src/walk/lookingGlass.js';
import {trimRun} from '../src/walk/roomTrim.js';

test('a vertical tangent does not twist a curved rail through itself',()=>{
  const b=new Batch(),n=9;
  const path=Array.from({length:17},(_,i)=>[.01*(i-8)**2,0,.09*i]);
  roundRail(b,'walnut',path,.018,n);
  for(const [,normals] of b.groups.get('walnut').normals){
    const a=new Vector3().fromArray(normals),c=new Vector3().fromArray(normals,15);
    assert.ok(a.dot(c)>.96);
  }
});

test('a passage sight line passes through a doorway but stops at either jamb',()=>{
  const eye=new Vector3(-2,1.6,0),centre=new Vector3(2,1.6,0);
  const walls=[{p:[0,-2],q:[0,-.4]},{p:[0,-.4],q:[0,.4],opening:{type:'door'}},{p:[0,.4],q:[0,2]}];
  assert.ok(clearSight(walls,eye,centre));
  for(const z of [-1,1])assert.ok(!clearSight(walls,new Vector3(-2,1.6,z),centre));
  assert.ok(!clearSight(walls.map(w=>({...w,opening:null})),eye,centre));
});

test('rail shares position and normals across bends with no internal end caps',()=>{
  const b=new Batch();
  roundRail(b,'brass',[[1,0,0],[.7,.7,.1],[0,1,.2]],.023);
  const {pos,normals}=b.groups.get('brass');
  assert.equal(pos.length/9,2*12*2+2*10);
  assert.equal(normals.length,24);
  for(let j=0;j<12;j++){
    const [a,n]=normals[j],[c,m]=normals[j+12];
    assert.deepEqual(pos.slice(a+15,a+18),pos.slice(c,c+3));
    assert.deepEqual(n.slice(-3),m.slice(0,3));
  }
});

test('perpendicular trim meets at the same diagonal through the whole depth',()=>{
  const ends=swap=>{
    const b=new Batch();
    trimRun(b,'oak',(i,u,h)=>swap?[u,i?1:u,h]:[i?1:u,u,h],.054,.041);
    return b.groups.get('oak').pos.slice(-36,-18);
  };
  assert.deepEqual(ends(false),ends(true));
});

test('both fire routes retain their lower trunk and six guarded upper openings',async()=>{
  const {model}=await compileWalk(spec);
  const spans=model.ship.spans.filter(t=>t.name.startsWith('engineer bow stairs '));
  const guards=spans.filter(t=>t.guard);
  assert.equal(guards.length,6);
  for(const s of guards){
    assert.ok(['E','F','G'].includes(s.from));
    assert.equal(s.walls.length,38);
    for(const [p,,,q] of s.walls)assert.ok(Math.abs(q[2]-p[2]-.94)<1e-6);
  }
  assert.equal(spans.filter(s=>s.from==='orlop'&&!s.guard&&s.walls.length===48).length,2);
  for(const [side,run] of model.houses.tankTop.runs.entries()){
    const original=model.report.spirals[side];
    assert.deepEqual(run.steps.slice(0,-1).map(t=>t.z),original.map(t=>t.z));
    const {angle}=run.headGate;
    const arc=t=>{
      const p=t.polygon,a=angle(p[0]),b=angle(p[p.length/2-1]);
      return [a,a+Math.atan2(Math.sin(b-a),Math.cos(b-a))];
    };
    for(const d of ['tankTop','G','F','E','D']){
      const turn=windingPlan(run,d).reduce((sum,t)=>{
        const [a,b]=arc(t);
        return sum+b-a;
      },0);
      assert.ok(Math.abs(turn-2*Math.PI)<1e-5,d);
    }
    for(const gate of run.gates){
      const landing=run.steps[gate.j-2];
      assert.equal(landing.landing,gate.d);
      assert.equal(windingPlan(run,gate.d).at(-1),landing);
      const [a,b]=arc(landing);
      assert.ok(Math.abs(a-gate.a)<1e-6&&Math.abs(b-gate.b)<1e-6);
      assert.ok(b-a>1.2);
    }
    // Compare the entire angular footprints, not just the walking line.
    for(const [i,t] of run.steps.entries()){
      const [a,b]=arc(t);
      for(const above of run.steps.slice(i+1)){
        if(above.z-t.z<.6)continue;
        const [u,v]=arc(above);
        if([-2*Math.PI,0,2*Math.PI].some(d=>Math.min(b,v+d)-Math.max(a,u+d)>.00001))
          assert.ok(above.z-t.z-(above.landing?.048:.035)>=2.04);
      }
    }
    const gates=run.gates.map(g=>({...g}));
    gates[0].b=gates[0].a;
    assert.throws(()=>landingSectors({...run,gates,steps:run.steps.slice(),path:run.path.slice()}),/Insufficient going/);
    const b=new Batch();
    ironTread(b,run.steps[2],run.x,run.y,run.steps[1].z);
    assert.ok(b.groups.has('iron')&&b.groups.has('gunmetal')&&!b.groups.has('steel'));
    assert.ok(b.groups.get('treadIron').uv.every(v=>Math.abs(v)<run.radius));
  }
});
