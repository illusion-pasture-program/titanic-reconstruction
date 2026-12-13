import {test} from 'node:test';
import assert from 'node:assert/strict';
import {auditGrid} from '../alignment/distortion.mjs';

const plan={x0:0,yTop:8,pxPerM:10,toScan:[1,0,100,0,1,200]};
function grid(fn){
  const offsets=[];
  for(let j=0;j<=16;j++)for(let i=0;i<=16;i++)offsets.push(...fn(i/2,j/2));
  return {x0:0,y0:0,cols:16,rows:16,dx:.5,dy:.5,offsets:Float64Array.from(offsets)};
}
const identity=grid(()=>[0,0]);

test('Rigid movement, linear scale changes and curvature are distinguished',()=>{
  const translated=grid(()=>[0,.7]);
  assert.deepEqual(auditGrid(plan,identity,translated).flags,['move']);
  const stretched=grid(x=>[.06*(x-4),0]);
  const a=auditGrid(plan,identity,stretched);
  assert.deepEqual(a.flags,['change']);
  assert.equal(a.change.span,4);
  assert.ok(Math.abs(a.change.value-.24)<1e-8);
  assert.deepEqual(auditGrid(plan,translated,translated).flags,[]);
});

test('A smooth bend outside the last tie is detected even with exact ties and no fold',()=>{
  // All controls up to x=4 agree exactly with a 60 cm lift. Only the
  // displacement beyond the last control falls away. Determinant stays 1.
  const after=grid(x=>[0,.6*Math.max(0,1-Math.max(x-4,0)/2)]);
  const a=auditGrid(plan,identity,after);
  assert.deepEqual(a.flags,['move','change','bow']);
  assert.ok(a.bow.at[0]>=4);
  assert.ok(Math.abs(a.bow.value-.3)<1e-9);
  assert.deepEqual(a.bow.pixel,[140,280]);
  const cross=auditGrid(plan,null,grid((x,y)=>[y===4?.18:0,0]));
  assert.deepEqual(cross.flags,['bow']);
  assert.equal(cross.bow.axis,'vertical');
  assert.throws(()=>auditGrid(plan,identity,{...after,x0:10}),/different sheets/);
});
