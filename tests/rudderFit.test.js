import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {checks,assembly,fit,diameters,photoErrors} from '../src/ship/rudderFit.js';
import {parts} from '../src/ship/rudderFitMesh.js';
import {ruler} from '../src/ship/sternStudy.js';
import {rudder} from '../src/ship/rudder.js';
import {keelZ,inAperture,halfBreadth} from '../src/ship/hull.js';
import {reviewDraft} from '../alignment/review-notes.mjs';
import {fitSource} from '../alignment/stern-source.mjs';

const near=(a,b,d=1e-6)=>assert.ok(Math.abs(a-b)<d,a+' vs '+b);
test('Assembly heights and diameters agree with independent unit conversions',()=>{
  near(diameters.pin,.2794);near(diameters.stock,.5969);
  assert.equal(photoErrors.length,3);assert.ok(photoErrors.every(e=>Math.abs(e)<1));
  assert.equal(fit.ribs.length,5);assert.equal(fit.bearings.length,6);
  const rows=[576,715,854,991,1129,1270];
  fit.bearings.forEach((b,i)=>{
    near(b.joint,10.541+(710-rows[i])*10/625);
    assert.ok(b.top>b.joint&&b.bottom<b.joint);
    assert.ok(i===0||fit.bearings[i-1].bottom>b.top+.18);
  });
  near(fit.sole[1][1],keelZ(0));
  near(fit.sole[2][1],keelZ(.4));
  for(const [d,p] of [['profile',[1565,3911]],['profileIII',[870,2856]]])
    near(ruler(d).read(p)[1],fit.post.base,.04);
  assert.ok(halfBreadth(fit.axis,fit.stock.top)>fit.stock.radius);
});
test('Move the post and its neighbours together, raise the counter, and reject impossible fits',()=>{
  const moved=assembly({postX:1,aperture:1.4,postTop:fit.post.top+.4});
  near(moved.axis-fit.axis,1);near(moved.stock.top-fit.stock.top,.4);
  near(moved.tip(7)-fit.tip(7),1);
  near(moved.post.width,fit.post.width);near(moved.stock.radius,fit.stock.radius);
  assert.deepEqual(moved.ribs,fit.ribs);
  assert.throws(()=>assembly({postTop:14}),/stock · Z/);
  assert.throws(()=>assembly({heel:1.2}),/heel · Z/);
  assert.throws(()=>assembly({aperture:.1}),/post · X/);
  assert.throws(()=>assembly({outline:rudder.outline.map(([,z])=>[-.31,z])}),/attachment 1 · X/);
});
test('Ribs, pins and hull supports compile into finite meshes clear of propeller aperture',()=>{
  const counts={};
  parts((role,id,g)=>{
    counts[role]=(counts[role]??0)+1;
    const p=g.attributes.position;
    assert.ok(p.array.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite));
    for(let i=0;i<p.count;i++)assert.ok(!inAperture(p.getX(i),p.getZ(i)));
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    if(role==='pin'){
      near((min.x+max.x)/2,fit.axis);near(max.y-min.y,diameters.pin);
    }
    if(role==='rib'){
      const rib=fit.ribs[id-1];
      near(max.z,rib.top);near(min.z,rib.bottom);near(max.x,fit.root);
      assert.ok(min.x<fit.root-1);
    }
    g.dispose();
  });
  assert.equal(counts.pin,6);assert.equal(counts.rib,5);assert.equal(counts.heel,1);
});
test('Assembly decisions are separate, versioned and require all checks',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'rudder-fit-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const base=fitSource(process.cwd());
  const draft=reviewDraft(dir,'rudder-fit',()=>base,{checklist:checks,validate:e=>Object.keys(e).length===0});
  async function request(method='GET',data,expected=200){
    const req=Readable.from(data?[JSON.stringify(data)]:[]);req.method=method;
    let result;
    await draft(req,{writeHead(n){assert.equal(n,expected);},end(s){result=JSON.parse(s);}});
    return result;
  }
  const first=await request();
  const partial=await request('PUT',{...first,confirmed:['ribs']});
  await request('POST',{...partial,action:'approve'},409);
  await request('PUT',first,409);
  const ready=await request('PUT',{...partial,confirmed:checks.map(c=>c.id)});
  const saved=await request('POST',{...ready,action:'approve'});
  assert.equal(saved.approval.unit,'rudder-fit');
  assert.equal((await request()).approval.scope,base.scope);
  assert.equal((await request('POST',{...saved,action:'reopen'})).status,'draft');
});
