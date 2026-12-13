import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {buildStairs,stairChecks,validStairs} from '../src/ship/aftStairs.js';
import {meshMap} from '../alignment/registration.mjs';
import {metres,scan} from '../alignment/network.mjs';
import {rawPoint} from '../src/ship/reviewEdges.js';
import {combinedAlignment,aftReferences,stairSheets,stairFit,stairContext,stairRegistration} from '../alignment/aft-master.mjs';
import {aftSource,publishedAft} from '../alignment/aft-source.mjs';
import {reviewDraft} from '../alignment/review-notes.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
let state;
await workspaceStore(root)({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});


const ctx=stairContext(state,{}),units=buildStairs(ctx);
test('The two after stairs meet their parent structures and stop at the drawn decks',()=>{
  const [grand,second]=units;
  assert.deepEqual(stairChecks.map(c=>c.label),['B → A','C → B','C → B','D → C','E → D','F → E']);
  assert.deepEqual([grand.foot,grand.end],ctx.grand.x);
  assert.equal(grand.edge,ctx.grand.halfBreadth);
  assert.equal(second.foot,ctx.fit.consensus['No. 5 hatch'].x[1]);
  assert.ok(!grand.lift&&!second.lift);
  for(const r of grand.rises){
    const [centre,port,starboard]=r.flights;
    assert.deepEqual(centre.finish,[grand.turn,0]);
    assert.equal(port.start[1],-starboard.start[1]);
    assert.equal(port.finish[1],grand.edge);
    assert.equal(starboard.finish[1],-grand.edge);
  }
  for(const r of second.rises){
    const [s,p]=r.flights;
    assert.ok(s.start[1]<0&&s.start[0]>s.finish[0]);
    assert.ok(p.start[1]>0&&p.start[0]<p.finish[0]);
    assert.equal(s.finish[0],second.turn);
    assert.equal(p.start[0],second.turn);
    assert.ok(r.landing.every(([x])=>x>=second.foot&&x<=second.turn));
    for(const f of r.flights)for(const t of f.treads)assert.ok(t.polygon.every(([,y])=>Math.abs(y)>=second.inner));
  }
});
test('Shared edits, reversal and single-rise edits change physical treads',()=>{
  const edits={aftSecond:{span:6.3},'aftSecond.C':{reverse:1},'aftGrand.C':{first:11,reverse:1}};
  assert.ok(validStairs(edits)&&validStairs(ctx.defaults));
  for(const bad of [{'ink.aftSecond.A':{0:1}},{'ink.aftGrand.nara-c':{8:3}},{'aftGrand.F':{first:5}},{aftSecond:{gap:-1}}])
    assert.ok(!validStairs(bad));
  const [g,s]=buildStairs(ctx,edits);
  assert.equal(g.rises[0].flights[0].count,10);
  assert.equal(g.rises[1].flights[0].count,11);
  assert.equal(g.rises[1].flights.at(-1).name,'Centre');
  assert.equal(s.rises[0].flights[0].name,'Port');
  assert.equal(s.rises[1].flights[0].name,'Starboard');
  assert.ok(s.rises.every(r=>r.landing.some(([,y])=>y===3.15)));
  for(const r of [...g.rises,...s.rises])for(const f of r.flights){
    assert.equal(f.treads[0].base,f.first?r.bottom:r.z);
    assert.equal(f.treads.at(-1).z,f.first?r.z:r.topZ);
    assert.ok(f.treads.every(t=>t.z>t.base));
  }
});

test('The same 114 native readings reach the master plans without moving prior pins',()=>{
  const fit=combinedAlignment(state,{},{}),fields=stairFit(ctx,units,{}).fields;
  assert.equal(fit.units.length,4);
  assert.equal(fit.stairControls.length,290);
  assert.equal(new Set(fit.stairControls.map(c=>c.id)).size,290);
  assert.equal(fit.stairControls.filter(c=>c.origin==='Review 07').length,114);
  assert.deepEqual(fit.consensus,ctx.fit.consensus);
  assert.deepEqual(fit.wallResults,ctx.fit.wallResults);
  assert.equal(fit.diagnostics.summary.foldWarnings.length,0);
  for(const d of stairSheets){
    const g=fit.reconciliation[d],old=ctx.fit.reconciliation[d];
    const review=stairRegistration(ctx,units,d,{},fields);
    assert.deepEqual(g.offsets,review.grid.offsets);
    assert.ok(g.minDet>=.15);
    assert.ok(review.moved<.0001);
    for(const {point,axis} of ctx.pins[d]){
      assert.ok(Math.abs(meshMap(g,...point)[axis]-meshMap(old,...point)[axis])<.0001,d);
    }
    for(const t of review.ties){
      if(state.plans[d].plane==='profile'){
        assert.ok(g.calibration);
        assert.equal(t.after,t.before,t.id);
        assert.ok(Number.isFinite(t.after));
      }else assert.ok(Math.abs(t.after)<.05,t.id);
      assert.ok(validStairs({[t.key]:{[t.n]:null}}));
      const plan=state.plans[d],p=meshMap(g,...metres(plan,t.raw)),back=scan(plan,rawPoint(g,p));
      assert.ok(Math.hypot(...t.raw.map((v,i)=>v-back[i]))<.001,t.id);
    }
  }
  const station=fit=>meshMap(fit.reconciliation['nara-b'],70,1);
  assert.ok(Math.hypot(...station(fit).map((v,i)=>v-station(ctx.fit)[i]))>.01);
  const edits={'ink.aftGrand.nara-b':{0:2,1:null}};
  const moved=stairFit(ctx,units,edits);
  assert.equal(moved.controls.length,113);
  assert.equal(moved.controls.find(c=>c.id==='ink.aftGrand.nara-b.0').points[0][0],5306);
  assert.ok(!moved.controls.some(c=>c.id==='ink.aftGrand.nara-b.1'));
});

test('Only a decision publishes. Later unrelated marks retain it, changed parent marks and withdrawal do not',async t=>{
  const data=mkdtempSync(join(tmpdir(),'stairs-review-'));
  t.after(()=>rmSync(data,{recursive:true,force:true}));
  const file=join(data,'accepted','aft-stairs.json');
  let base={...aftSource(root),parentVersion:13},calls=0;
  const endpoint=reviewDraft(data,'aft-stairs',()=>base,{checklist:stairChecks,validate:validStairs,
    publication:{file,read:publishedAft,changed:()=>calls++}});
  async function request(method,body={}){
    let result;
    const req={method,async *[Symbol.asyncIterator](){yield JSON.stringify({...base,...body});}};
    await endpoint(req,{writeHead(code){assert.equal(code,200);},end(v){result=JSON.parse(v);}});
    return result;
  }
  const edits={'aftGrand.B':{first:12}};
  await request('PUT',{edits,confirmed:stairChecks.map(c=>c.id),version:0});
  assert.equal(publishedAft(file,base),null);
  await request('POST',{action:'approve',version:1});
  const original=JSON.parse(readFileSync(file));
  assert.deepEqual(original.edits,edits);
  const other=structuredClone(state);
  other.observations.push({id:'added',feature:'local passage'});
  assert.equal(aftReferences(other),aftReferences(state));
  other.observations.find(o=>o.feature==='No. 5 hatch').points[0][0]+=1;
  assert.notEqual(aftReferences(other),aftReferences(state));
  base={...base,scope:'new workspace',revision:base.revision+1};
  const next=await request('GET');
  assert.equal(next.status,'approved');
  assert.deepEqual(next.approval,original.approval);
  assert.equal(publishedAft(file,{...base,basis:'new parent'}),null);
  await request('POST',{action:'reopen',version:2});
  assert.equal(publishedAft(file,base),null);
  assert.equal(calls,2);
  assert.equal((await request('GET')).status,'draft');
});
