import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {checks,buildRoute,defaults,sheets,routeLines} from '../src/ship/fireRoute.js';
import {fireParts} from '../src/ship/fireMesh.js';
import {meshMap} from '../alignment/registration.mjs';
import {metres,scan} from '../alignment/network.mjs';
import {rawPoint} from '../src/ship/reviewEdges.js';
import {fireReferences,fireContext,fireFit,fireRegistration,shipAlignment,validFire} from '../alignment/fire-master.mjs';
import {fireSource,publishedFire} from '../alignment/fire-source.mjs';
import {reviewDraft} from '../alignment/review-notes.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
let state;
await workspaceStore(root)({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});


const ctx=fireContext(state,{},{}),u=buildRoute(ctx.fit);
test('Port and starboard wind continuously between the passage and D',()=>{
  const [p,s]=u.shafts;
  assert.equal(p.x,s.x);assert.equal(p.y,-s.y);
  assert.equal(p.hand,-s.hand);
  for(const q of u.shafts){
    assert.equal(q.x,ctx.fit.consensus[q.key].x);
    assert.equal(q.r,ctx.fit.consensus[q.key].radius);
    assert.equal(q.treads.length,94);
    assert.equal(q.treads.at(-1).z,q.levels[0]);
    for(let i=0;i<6;i++){
      const turn=q.treads.filter(t=>t.turn===i);
      assert.equal(turn.length,defaults.steps['n'+i]);
      assert.ok(Math.abs(turn.at(-1).z-q.levels[i])<1e-8);
    }
    q.treads.forEach((t,i)=>{
      const prev=q.treads[i-1];
      assert.ok(t.z>(prev?.z??u.floor));
      if(prev)assert.ok(Math.hypot(...prev.polygon[4].map((v,i)=>v-t.polygon[0][i]))<1e-8);
    });
  }
  assert.ok(u.shaftGap>.08&&u.hullGap>.3);
  assert.ok(u.B<u.hatches[0].x[0]&&u.a<u.B);
  assert.ok(u.entry<u.D&&u.D<u.C&&u.C<u.a);
  assert.ok(u.hatches[1].perDeck.profile.z[0]>u.roof);
  assert.equal(u.openings[1].x,u.D);assert.equal(u.openings[2].x,u.C);
  assert.ok(u.floor>u.tank&&u.roof>u.doorTop);
});
test('The same bounded edits change the solids, angles and paper',()=>{
  const edits={spiral:{reverse:1,same:1,head:15},steps:{n3:16},passage:{width:2.88},entry:{depth:3}};
  assert.ok(validFire(edits)&&validFire(defaults));
  for(const bad of [{steps:{n1:16.5}},{entry:{depth:10}},{'ink.fire.C':{0:1}},{'ink.fire.D':{1:0}},{spiral:{reverse:2}}])assert.ok(!validFire(bad));
  const next=buildRoute(ctx.fit,edits);
  assert.equal(next.shafts[0].hand,-u.shafts[0].hand);
  assert.equal(next.shafts[0].hand,next.shafts[1].hand);
  assert.equal(next.shafts[0].treads.length,92);
  assert.notDeepEqual(routeLines(u,'tankTop'),routeLines(next,'tankTop'));
  const counts={};
  fireParts(next,(g,k)=>{
    const v=g.getAttribute('position').array;
    assert.ok(v.length&&v.every(Number.isFinite));
    counts[k]=(counts[k]??0)+1;
    g.dispose();
  },{context:true,arrows:true,section:true});
  assert.ok(counts.cut&&counts.hull&&counts.door&&counts.roof);
  assert.equal(counts.port,93);assert.equal(counts.starboard,93);
});
test('Native coordinates, prior pins and the master solve match on all nine sheets',()=>{
  const fit=shipAlignment(state,{},{},{}),joint=fireFit(ctx,u,{});
  assert.equal(joint.controls.length,62);
  assert.equal(fit.stairControls.length,352);
  assert.deepEqual(fit.stairControls.slice(0,290),ctx.fit.stairControls);
  assert.deepEqual(fit.consensus,ctx.fit.consensus);
  assert.deepEqual(fit.wallResults,ctx.fit.wallResults);
  assert.equal(fit.diagnostics.summary.foldWarnings.length,0);
  for(const d of sheets){
    const g=fit.reconciliation[d],old=ctx.fit.reconciliation[d];
    const review=fireRegistration(ctx,u,d,{},joint.fields);
    assert.deepEqual(g.offsets,review.grid.offsets);
    assert.ok(g.minDet>=.15);
    for(const {point,axis} of ctx.pins[d]){
      assert.ok(Math.abs(meshMap(g,...point)[axis]-meshMap(old,...point)[axis])<.0001,d);
    }
    for(const t of review.ties){
      if(state.plans[d].plane==='profile'){
        assert.ok(g.calibration);
        assert.equal(t.after,t.before,t.id);
        assert.ok(Number.isFinite(t.after));
      }else assert.ok(Math.abs(t.after)<.02,t.id);
      assert.ok(validFire({[t.key]:{[t.n]:null}}));
      const plan=state.plans[d],p=meshMap(g,...metres(plan,t.raw)),back=scan(plan,rawPoint(g,p));
      assert.ok(Math.hypot(...t.raw.map((v,i)=>v-back[i]))<.001,t.id);
    }
  }
  const controls=fireFit(ctx,u,{'ink.fire.tankTop':{0:3,1:null}}).controls;
  assert.equal(controls.length,61);
  assert.equal(controls.find(c=>c.id==='ink.fire.tankTop.0').points[0][1],4873);
});

test('Only a decision publishes. Later unrelated marks retain it, changed parent marks and withdrawal do not',async t=>{
  const data=mkdtempSync(join(tmpdir(),'stairs-review-'));
  t.after(()=>rmSync(data,{recursive:true,force:true}));
  const file=join(data,'accepted','firemen.json');
  let base={...fireSource(root),parentVersion:7},calls=0;
  const endpoint=reviewDraft(data,'firemen',()=>base,{checklist:checks,validate:validFire,
    publication:{file,read:publishedFire,changed:()=>calls++}});
  async function request(method,body={}){
    let result;
    const req={method,async *[Symbol.asyncIterator](){yield JSON.stringify({...base,...body});}};
    await endpoint(req,{writeHead(code){assert.equal(code,200);},end(v){result=JSON.parse(v);}});
    return result;
  }
  const edits={steps:{n0:18}};
  await request('PUT',{edits,confirmed:checks.map(c=>c.id),version:0});
  assert.equal(publishedFire(file,base),null);
  await request('POST',{action:'approve',version:1});
  const original=JSON.parse(readFileSync(file));
  assert.deepEqual(original.edits,edits);
  const other=structuredClone(state);
  other.observations.push({id:'added',feature:'local passage'});
  assert.equal(fireReferences(other),fireReferences(state));
  other.observations.find(o=>o.feature==='No. 1 hatch').points[0][0]+=1;
  assert.notEqual(fireReferences(other),fireReferences(state));
  base={...base,scope:'new workspace',revision:base.revision+1};
  const next=await request('GET');
  assert.equal(next.status,'approved');
  assert.deepEqual(next.approval,original.approval);
  assert.equal(publishedFire(file,{...base,basis:'new parent'}),null);
  await request('POST',{action:'reopen',version:2});
  assert.equal(publishedFire(file,base),null);
  assert.equal(calls,2);
  assert.equal((await request('GET')).status,'draft');
});
