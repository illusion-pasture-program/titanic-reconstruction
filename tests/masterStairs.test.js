import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {stairContext,stairRegistration,buildStairs,stairChecks,validStairs} from '../src/ship/stairAnchors.js';
import {meshMap} from '../alignment/registration.mjs';
import {metres,scan} from '../alignment/network.mjs';
import {rawPoint} from '../src/ship/reviewEdges.js';
import {masterAlignment,stairReferences,stairSheets,stairFit} from '../alignment/master.mjs';
import {stairSource,publishedStairs} from '../alignment/stair-source.mjs';
import {reviewDraft} from '../alignment/review-notes.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
let state;
await workspaceStore(root)({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});

test('Review and full sheet agree on scan pixels and preserve established axes',()=>{
  const ctx=stairContext(state),edits={'ink.grand.nara-a':{0:3,2:null},second:{span:6.19}};
  const units=buildStairs(ctx,edits),fields=stairFit(ctx,units,edits).fields;
  const fit=masterAlignment(state,edits);
  assert.equal(fit.stairControls.length,175);
  assert.ok(!fit.stairControls.some(t=>t.id==='ink.grand.nara-a.2'));
  assert.equal(fit.stairControls.find(t=>t.id==='ink.grand.nara-a.0').points[0][0],8077);
  assert.equal(fit.diagnostics.summary.foldWarnings.length,0);
  for(const d of stairSheets){
    const g=fit.reconciliation[d],before=ctx.fit.reconciliation[d];
    const review=stairRegistration(ctx,units,d,edits,fields);
    assert.deepEqual(g.offsets,review.grid.offsets);
    assert.ok(g.minDet>=.15);
    for(const {point,axis} of ctx.pins[d]){
      const change=meshMap(g,...point)[axis]-meshMap(before,...point)[axis];
      assert.ok(Math.abs(change)<.0001,d+' prior pin '+change);
    }
    for(const c of fit.stairControls.filter(c=>c.deck===d)){
      const pixel=c.points[0],plan=state.plans[d],p=meshMap(g,...metres(plan,pixel));
      const back=scan(plan,rawPoint(g,p));
      assert.ok(Math.hypot(...pixel.map((v,i)=>v-back[i]))<.001,c.id);
    }
  }
  // This station lies outside both native crops. A drawing-only overlay
  // or purely local correction could not change it.
  const at=grid=>meshMap(grid,100,1);
  const old=at(ctx.fit.reconciliation['nara-c']),updated=at(fit.reconciliation['nara-c']);
  assert.ok(Math.hypot(...old.map((v,i)=>v-updated[i]))>.01);
});

test('Only a decision publishes. Later unrelated marks retain it, changed parent marks and withdrawal do not',async t=>{
  const data=mkdtempSync(join(tmpdir(),'stairs-review-'));
  t.after(()=>rmSync(data,{recursive:true,force:true}));
  const file=join(data,'accepted','stairs.json');
  let base=stairSource(root),calls=0;
  const endpoint=reviewDraft(data,'stairs',()=>base,{checklist:stairChecks,validate:validStairs,
    publication:{file,read:publishedStairs,changed:()=>calls++}});
  async function request(method,body={}){
    let result;
    const req={method,async *[Symbol.asyncIterator](){yield JSON.stringify({...base,...body});}};
    await endpoint(req,{writeHead(code){assert.equal(code,200);},end(v){result=JSON.parse(v);}});
    return result;
  }
  const edits={'grand.A':{first:12}};
  await request('PUT',{edits,confirmed:stairChecks.map(c=>c.id),version:0});
  assert.equal(publishedStairs(file,base),null);
  await request('POST',{action:'approve',version:1});
  const original=JSON.parse(readFileSync(file));
  assert.deepEqual(original.edits,edits);
  const other=structuredClone(state);
  other.observations.push({id:'added',feature:'local passage'});
  assert.equal(stairReferences(other),stairReferences(state));
  other.observations.find(o=>o.feature==='bow elevator').points[0][0]+=1;
  assert.notEqual(stairReferences(other),stairReferences(state));
  base={...base,scope:'new workspace',revision:base.revision+1};
  const next=await request('GET');
  assert.equal(next.status,'approved');
  assert.deepEqual(next.approval,original.approval);
  assert.equal(publishedStairs(file,{...base,basis:'new parent'}),null);
  await request('POST',{action:'reopen',version:2});
  assert.equal(publishedStairs(file,base),null);
  assert.equal(calls,2);
  assert.equal((await request('GET')).status,'draft');
});
