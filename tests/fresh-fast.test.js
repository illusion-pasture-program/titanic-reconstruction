// The Rust engine (fresh/fast) says what the JavaScript it stands in for says. With only a few
// triangles its search tree is a single leaf, and a fault in the way down the tree does not show:
// on 31 December it lost most of the ship, and 1,700 sound pipes seemed to end in the air.
import test from 'node:test';
import assert from 'node:assert/strict';
import {hasRust, rustFiner} from '../fresh/crew/fast.mjs';
import {openEnds} from '../fresh/crew/tools/open-ends.mjs';

const skip = hasRust() ? false : 'fresh/fast has not been compiled';
let seed = 7; const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647, some = (a, b) => a + (b - a) * chance();

test('the ends of pipes among thousands of plates are judged alike in Rust and in JavaScript', {skip}, () => {
  // Plates of half a metre lying about in a space of 24 by 12 by 8 m, in two chunks, and pipes between them.
  const chunk = n => { const pos = [], idx = []; for (let i = 0; i < n; i++) { const c = [some(0, 24), some(0, 12), some(0, 8)]; for (let k = 0; k < 3; k++) { idx.push(pos.length / 3); pos.push(...c.map(v => v + some(-.7, .7))); } } return {pos: Float32Array.from(pos), idx: Int32Array.from(idx)}; };
  const faces = {chunks: [chunk(9000), chunk(5000)], kinds: new Map([['box', [chunk(40)]]])}, part = {id: 'x'};
  const placed = Array.from({length: 12}, () => ({kind: 'box', p: [some(-10, 10), some(-5, 5), some(-3, 3)], scale: [.5, .5, .5], turn: some(0, 6)}));
  const list = Array.from({length: 400}, () => { const a = [some(0, 24), some(0, 12), some(0, 8)], b = a.map(v => v + some(-2, 2)), r = some(.02, .15); return {part, kind: false, pts: [a, b], r, ends: [r, r], long: 2, mat: 'white', how: 'tube', own: null}; });
  const ask = () => openEnds(list, faces, placed).map(f => `${f.what} ${f.p.map(v => v.toFixed(4))}`).sort();
  const was = process.env.FRESH_NO_RUST, rust = ask(); let js; process.env.FRESH_NO_RUST = '1';
  try { js = ask(); } finally { if (was === undefined) delete process.env.FRESH_NO_RUST; else process.env.FRESH_NO_RUST = was; }
  assert.ok(js.length > 20 && js.length < 780, `${js.length} of 800 ends are open: the trial would show nothing`);
  assert.deepEqual(rust, js);
});

test('a ship whose points and triangles together are odd in number is taken too', {skip}, () => {
  for (const extra of [0, 1]) {
    const pos = [0, 0, 0, 1, 0, 0, 0, 1, 0, ...Array(extra * 3).fill(5)], n = pos.length / 3;
    const ship = {pos, nrm: Array.from({length: n}, () => [0, 0, 1]).flat(), uv: Array(n * 2).fill(0), vmat: Array(n).fill(0), vpart: Array(n).fill(0), vleaf: Array(n).fill(0), idx: [0, 1, 2], parts: [{from: 0, to: 3}]};
    rustFiner(ship, [[.5, .5, 2]], [[.2, .2, 0, .1]], {REACH: 3, LEAST: .1, SHARE: .5, THIN: .05, FOOT: .3});
    assert.equal(ship.parts[0].from, 0); assert.equal(ship.parts[0].to, ship.idx.length); assert.ok(ship.idx.length >= 3);
  }
});
