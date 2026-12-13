import {test} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {ids,reviews,windowsFor} from '../src/ship/structureReviews.js';
import {structureModel,schemaFor,reviewedOpenings,linesOn} from '../src/ship/structureModel.js';
import {structureParts} from '../src/ship/structureMesh.js';
import {deckOpenings,bulkhead} from '../src/ship/structures.js';
import {structureContext,includeStructures,structureRegistration,structureTies,validStructure,inkKey} from '../alignment/structure-master.mjs';
import {structureHandlers,structureSource,publishedStructure} from '../alignment/structure-source.mjs';
import {meshMap} from '../alignment/registration.mjs';
import {metres,scan} from '../alignment/network.mjs';
import {rawPoint} from '../src/ship/reviewEdges.js';

const root=fileURLToPath(new URL('../',import.meta.url));
let state;
await workspaceStore(root)({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
const stateBefore=JSON.stringify(state);
const ctx=structureContext(state,{},{},{}),empty=Object.fromEntries(ids.map(id=>[id,{}]));
const all=includeStructures(ctx,empty);
const get=id=>all.structures.find(m=>m.id===id);

test('Each reading is a valid native pixel, and the fit preserves the accepted constraints',()=>{
  const origins=JSON.parse(readFileSync(join(root,'evidence/structures/windows.json')));
  assert.equal(all.structureControls.length,196);
  assert.equal(new Set(all.structureControls.map(c=>c.id)).size,all.structureControls.length);
  for(const id of ids){
    const r=reviews[id],m=get(id);
    assert.ok(validStructure(id,schemaFor(id).defaults));
    assert.ok(!validStructure(id,{[inkKey(id,'bad')]:{0:0}}));
    assert.ok(!validStructure(id,{other:{}}));
    assert.ok(!validStructure(id,{[inkKey(id,r.sheets[0])]:{0:61}}));
    for(const name of windowsFor(r)){
      const d=name.slice(2);
      assert.ok(linesOn(m,d).length,name);
      const [x,y]=origins[name],pic=readFileSync(join(root,'evidence/structures',name+'.png'));
      const g=all.reconciliation[d];
      assert.ok(g.minDet>=.15,d);
      for(const {point,axis} of ctx.pins[d]){
        assert.ok(Math.abs(meshMap(g,...point)[axis]-meshMap(ctx.fit.reconciliation[d],...point)[axis])<.0001,d);
      }
      for(const t of structureTies(ctx,m,d,{})){
        assert.ok(validStructure(id,{[t.key]:{[t.n]:null}}));
        const [u,v]=t.raw;
        assert.ok(u>=x&&v>=y&&u<x+pic.readUInt32BE(16)&&v<y+pic.readUInt32BE(20),name);
        const p=meshMap(g,...t.point);
        if(ctx.plans[d].plane==='profile'){
          assert.ok(g.calibration);
          assert.deepEqual(p,meshMap(ctx.fit.reconciliation[d],...t.point));
          assert.ok(Math.abs(p[t.axis]-t.target)<=g.residuals[t.key+'.'+t.n]+1e-7);
        }else if(t.comparison){
          const id=t.key+'.'+t.n;
          assert.ok(ctx.plans[d].reviewed.checks[id]);
          assert.ok(Math.abs(p[t.axis]-t.target)>.5,id+' must retain the measured gap');
          assert.ok(Math.abs(p[t.axis]-t.target)<=g.residuals[id]+1e-7);
        }else assert.ok(Math.abs(p[t.axis]-t.target)<.05,name+' '+t.id);
        const back=scan(ctx.plans[d],rawPoint(g,p));
        assert.ok(Math.hypot(u-back[0],v-back[1])<.001,name);
      }
    }
  }
  assert.equal(JSON.stringify(state),stateBefore);
});

test('Apertures, rises, mirror plane, tunnel widths and ship meshes agree',()=>{
  const fore=get('forward-hatches'),aft=get('aft-hatches'),wing=get('wing-hatches');
  assert.equal(fore.cuts.length,20);
  assert.equal(aft.cuts.length,10);
  assert.equal(aft.walls.filter(w=>w.enclosed).length,6);
  for(const m of [fore,aft])for(const cut of m.cuts){
    const c=ctx.fit.consensus['No. '+cut.key[1]+' hatch'];
    assert.deepEqual([cut.a,cut.b],c.x);assert.deepEqual([cut.lo,cut.hi],c.y);
  }
  for(const c of wing.cuts.filter(q=>q.key==='port')){
    const other=wing.cuts.find(q=>q.key==='starboard'&&q.d===c.d);
    assert.deepEqual([other.a,other.b,other.lo,other.hi],[c.a,c.b,-c.hi,-c.lo]);
    assert.equal(c.a,bulkhead('N').x);
  }
  const orlop=reviewedOpenings(deckOpenings('orlop'),'orlop',all.structures);
  assert.deepEqual(orlop.filter(o=>o.kind==='hatch').map(o=>o.id).sort(),['No. 1','No. 2','No. 3']);
  const F=reviewedOpenings(deckOpenings('F'),'F',all.structures);
  assert.equal(F.filter(o=>o.id==='third class, aft').length,1);
  assert.equal(F.find(o=>o.id==='third class, aft').x0,get('aft-third').flights.at(-1).a);
  for(const f of get('forward-third').flights)assert.ok(f.end<f.start&&f.high>f.z);
  for(const f of get('aft-third').flights)assert.ok(f.end>f.start&&f.high>f.z);
  assert.equal(get('forward-third').flights.filter(f=>f.y>0).length,1);
  const walls=get('stern-tunnels').divisions;
  assert.equal(walls.length,5);
  assert.ok(Math.abs(walls[1][3][2]-walls[0][2][2]-.6)<.001);
  for(const model of all.structures){
    assert.ok(model.gap>0);
    for(const context of [true,false]){
      let count=0;
      structureParts(model,g=>{
        assert.ok(g.attributes.position.array.every(Number.isFinite),model.id);
        count++;g.dispose();
      },context);
      assert.ok(count>0);
    }
  }
});

test('The assumed orlop does not refit its own evidence or bend the paper beyond N',()=>{
  const solo=includeStructures(ctx,{'stern-tunnels':{}});
  const model=get('stern-tunnels');
  assert.equal(get('aft-hatches').comparisons.profile.length,2);
  assert.equal(model.comparisons.profile.length,32);
  assert.equal(model.comparisons.profileIII.length,27);
  assert.ok(!get('aft-hatches').readings.profile.some(t=>t.id.includes('orlop')));
  for(const d of ['profile','profileIII']){
    assert.equal(model.readings[d],undefined);
    assert.equal(solo.reconciliation[d],ctx.fit.reconciliation[d]);
    assert.deepEqual(model.comparisons[d].filter(t=>t.axis===0).map(t=>t.id),['O','N']);
    const z=(fit,p)=>meshMap(fit.reconciliation[d],...metres(ctx.plans[d],p))[1];
    for(const fit of [solo,all]){
      for(const t of [...model.comparisons[d],...(get('aft-hatches').comparisons[d]??[])]){
        assert.ok(Math.abs(z(fit,t.origin)-z(ctx.fit,t.origin))<.04,d+' '+t.id);
      }
      if(d==='profile'){
        const n=[3381,3679.5],beyond=[3530,3684.5];
        for(let u=n[0];u<=beyond[0];u++){
          const p=[u,n[1]+(u-n[0])*5/149];
          assert.ok(Math.abs(z(fit,p)-z(ctx.fit,p))<.025,'forward of N at '+u);
        }
        assert.ok(Math.abs(z(fit,n)-z(fit,beyond)-.1055)<.01);
        assert.ok(model.comparisons.profile.find(t=>t.id==='N'&&t.axis===1).target-z(fit,n)>.60);
      }
    }
  }
});

test('No. 5 has an intact orlop and two clear doorways below the existing G hatch',()=>{
  const m=get('aft-hatches'),room=m.cargoAccess;
  assert.ok(room.z<room.top&&room.height<room.top-room.z);
  assert.ok(room.a<room.left&&room.left<room.right&&room.right<room.b);
  assert.equal(linesOn(m,'orlop').filter(l=>l.type==='door').length,2);
  assert.ok(!m.cuts.some(q=>q.d==='orlop'));
  let jambs=0;
  structureParts(m,(g,kind,key,deck)=>{
    if(key!=='h5'||deck!=='orlop')return;
    if(kind==='jamb')jambs++;
    if(kind==='wall'){
      g.computeBoundingBox();
      const {min,max}=g.boundingBox;
      assert.ok(max.x<=room.left+.001||min.x>=room.right-.001||min.z>=room.z+room.height-.001);
    }
  });
  assert.equal(jambs,6);
  for(const bottom of [{h5:1},{enclosure:0}]){
    const other=structureModel(ctx.fit,m.id,{bottom});
    assert.equal(other.cargoAccess,undefined);
    assert.deepEqual(other.cuts.filter(q=>q.d!=='orlop'),m.cuts);
  }
});

test('Excluding or editing any one group leaves all sibling 3D inputs, targets and apertures intact',()=>{
  assert.equal(includeStructures(ctx,{}),ctx.fit);
  const edits=[{h1:{B:0}},{bottom:{h5:1}},{wing:{width:2.12}},{bank:{port:0}},{steps:{revG:1}},{fan:{n:3.8}}];
  for(const [i,id] of ids.entries()){
    const partial={...empty};delete partial[id];
    const change=edits[i];
    assert.ok(validStructure(id,change));
    const left=includeStructures(ctx,partial),updated=includeStructures(ctx,{...partial,[id]:change});
    const remaining=all.structures.filter(m=>m.id!==id);
    assert.deepEqual(left.structures,remaining);
    assert.deepEqual(updated.structures.filter(m=>m.id!==id),remaining);
    assert.notDeepEqual(updated.structures.find(m=>m.id===id),get(id));
    const other=c=>!c.id.startsWith('ink.'+id+'.');
    assert.deepEqual(left.structureControls,all.structureControls.filter(other));
    assert.deepEqual(updated.structureControls.filter(other),left.structureControls);
    for(const d of Object.keys(ctx.plans))if(!get(id).readings[d]){
      // Unaffected drawings that no other proposal ties stay exactly at baseline.
      if(!left.structureControls.some(c=>c.deck===d))assert.equal(left.reconciliation[d],ctx.fit.reconciliation[d]);
    }
    const single=includeStructures(ctx,{[id]:{}});
    for(const d of Object.keys(get(id).readings)){
      const ties=structureTies(ctx,get(id),d,{});
      const {grid}=structureRegistration(ctx,d,ties,single.fields);
      assert.deepEqual(grid.offsets,single.reconciliation[d].offsets);
    }
    assert.equal(JSON.stringify(state),stateBefore);
  }
});

test('Separate saved receipts survive withdrawal, stale writes, draft edits and feedback on another review',async t=>{
  const data=mkdtempSync(join(tmpdir(),'independent-reviews-'));
  t.after(()=>rmSync(data,{recursive:true,force:true}));
  let changes=0;
  const handlers=Object.fromEntries(ids.map(id=>[id,structureHandlers(root,data,id,()=>changes++)]));
  const read=id=>publishedStructure(id,join(data,'accepted',id+'.json'),structureSource(root,id));
  async function request(id,method,body={},code=200,kind='draft'){
    let result,status;
    const req={method,async *[Symbol.asyncIterator](){yield JSON.stringify({...structureSource(root,id),...body});}};
    await handlers[id][kind](req,{writeHead(c){status=c;},end(v){result=JSON.parse(v);}});
    assert.equal(status,code,JSON.stringify(result));return result;
  }
  for(const id of ids){
    const confirmed=reviews[id].path.map(c=>c.id);
    const sheet=Object.keys(get(id).readings)[0],edits={[inkKey(id,sheet)]:{0:null}};
    await request(id,'PUT',{version:0,edits,confirmed:[]});
    await request(id,'POST',{version:1,action:'approve'},409);
    await request(id,'PUT',{version:1,edits,confirmed});
    assert.equal(read(id),null);
    await request(id,'POST',{version:2,action:'approve'});
    assert.deepEqual(read(id).edits,edits);
    await request(id,'PUT',{version:2,edits:{}},409);
    await request(id,'POST',{view:'model',deck:sheet,point:[1,2,3],text:id},200,'notes');
  }
  const records=ids.map(read);
  for(const [i,id] of ids.entries()){
    await request(id,'POST',{version:3,action:'reopen'});
    assert.equal(read(id),null);
    const r=await request(id,'GET');
    assert.equal(r.status,'draft');assert.deepEqual(r.edits,records[i].edits);
    await request(id,'PUT',{version:4,edits:{},confirmed:[]});
    for(let j=i+1;j<ids.length;j++)assert.deepEqual(read(ids[j]),records[j]);
    assert.equal((await request(id,'GET',{},200,'notes'))[0].text,id);
  }
  assert.equal(changes,2*ids.length);
});
