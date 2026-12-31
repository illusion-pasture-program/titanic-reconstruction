// The light of repeated things is kept by shape (fresh/kept.mjs).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync, utimesSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Kept, nameOf, pieces, spotOf} from '../fresh/kept.mjs';

// Two equal triangles as parts 0 and 1, and a third of another shape.
const things = () => ({parts: [{}, {}, {}], vpart: [0, 0, 0, 1, 1, 1, 2, 2, 2], vmat: [4, 4, 4, 4, 4, 4, 4, 4, 4], idx: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  pos: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 2, 0, 0, 0, 1, 0], nrm: Array.from({length: 27}, (_, i) => i % 3 === 2 ? 1 : 0)});
const names = (s, surfaces = {4: 'oak', 5: 'brass'}, baker = 'a') => pieces(s).map(p => nameOf(s, p, surfaces, baker));

test('equal shapes share one light, wherever they stand in the list', () => {
  const [a, b, c] = names(things()); assert.equal(a, b); assert.notEqual(a, c);
});
test('shape, order of the points, surface, its colour and the baker all count', () => {
  const [a] = names(things()), s = things(); s.pos[4] += .001; assert.notEqual(names(s)[0], a);
  const n = things(); n.nrm[0] = .1; assert.notEqual(names(n)[0], a);
  const t = things(); t.idx = [1, 2, 0, 3, 4, 5, 6, 7, 8]; assert.notEqual(names(t)[0], a);
  const m = things(); m.vmat[2] = 5; assert.notEqual(names(m)[0], a);
  assert.notEqual(names(things(), {4: 'darker oak'})[0], a); assert.notEqual(names(things(), undefined, 'b')[0], a);
});
test('parts whose points lie mixed are refused', () => {
  const s = things(); s.vpart = [0, 1, 0, 1, 0, 1, 2, 2, 2]; assert.throws(() => pieces(s), /mixed/);
});
test('things stand clear of each other and near enough for exact numbers', () => {
  const at = Array.from({length: 2720}, (_, i) => spotOf(i, 2720)); assert.equal(new Set(at.map(String)).size, 2720);
  for (const p of at) for (const v of p) assert.ok(Math.abs(Math.fround(v + .1234) - v - .1234) < 2e-4, `${p}`);
});
test('light comes back byte for byte, and goes when nobody asked for days', () => {
  const dir = mkdtempSync(join(tmpdir(), 'kept-')), k = new Kept(dir);
  try {
    assert.equal(k.get('x'), null); k.put('x', Buffer.from([1, 2, 3])); k.put('y', Buffer.from([4])); assert.deepEqual([...k.get('x')], [1, 2, 3]);
    const old = new Date(Date.now() - 5 * 864e5); utimesSync(join(dir, 'y'), old, old); assert.equal(k.tidy(), 1); assert.equal(k.get('y'), null); assert.ok(k.get('x'));
  } finally { rmSync(dir, {recursive: true}); }
});
