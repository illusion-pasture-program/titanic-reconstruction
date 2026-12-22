import test from 'node:test';
import assert from 'node:assert/strict';
import {MeshBasicMaterial} from 'three';
import {Batch} from '../src/walk/batch.js';

test('material views expose only populated vertices and edits survive growth and upload',()=>{
  const b=new Batch(),points=[[173.1234567,0,1],[174,0,1],[174,1,1]];
  b.face('paint',points);
  const g=b.groups.get('paint');
  assert.ok(g.pos instanceof Float32Array);
  assert.equal(g.pos.length,9);
  assert.equal(g.shade.length,9);
  assert.equal(g.uv.length,6);
  g.pos[1]=.25;
  for(let i=0;i<100;i++)b.face('paint',points);
  assert.equal(g.pos.length,909);
  assert.equal(g.pos[1],.25);
  assert.ok(g.uv.every(Number.isFinite));
  const mesh=b.finish({paint:new MeshBasicMaterial()}).children[0];
  assert.deepEqual(mesh.geometry.attributes.position.array,g.pos);
});

test('design measurements retain precision while both paths upload identical floats',()=>{
  const build=Storage=>{
    const b=new Batch(Storage);
    b.face('oak',[[173.1234567,0,1],[174,0,1],[174,1,1]]);
    const measured=b.groups.get('oak').pos[0];
    const gpu=b.finish({oak:new MeshBasicMaterial()}).children[0].geometry.attributes.position.array;
    return {measured,gpu};
  };
  const live=build(),drawing=build(Float64Array);
  assert.equal(drawing.measured,173.1234567);
  assert.equal(live.measured,Math.fround(drawing.measured));
  assert.deepEqual(live.gpu,drawing.gpu);
  assert.ok(live.gpu instanceof Float32Array);
});
