// Nothing of a room stands out through the ship's side: walls, linings, bare plating, floors and
// casings of every cabin on C to G, against the shell as it is drawn (flat faces under the counter,
// #2657) and not against the fitted lines alone. Up to .359 before, in 207 pieces of 19020.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {netHalf} from '../fresh/ship/hull.mjs';
import {half} from '../fresh/ship/sheets.mjs';

// Corners, middles of the edges and the middle of every triangle, taken as each piece is drawn.
const s = new Ship(), pieces = [], piece = s.piece;
s.piece = function (name, draw) {
  const from = this.idx.length, r = piece.call(this, name, draw);
  if (/^cabins\/[CDEFG]\//.test(this.current.id)) { const T = []; for (let t = from; t < this.idx.length; t++) { const k = this.idx[t] * 3; T.push([this.pos[k], this.pos[k + 1], this.pos[k + 2]]); } pieces.push([`${this.current.id}#${name}`, T]); }
  return r;
};
await assemble(s, {only: ['hull', 'cabins']});

test('no wall, lining, plating or floor of a cabin stands outside the drawn shell', () => {
  assert.ok(pieces.length > 10000, `${pieces.length} pieces`);
  for (const w of ['wall', 'shell', 'floor']) assert.ok(pieces.some(([id, T]) => id.endsWith('#' + w) && T.length), w);
  const bad = new Map();
  for (const [id, T] of pieces) for (let t = 0; t < T.length; t += 3) {
    const V = T.slice(t, t + 3), mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
    for (const [x, y, z] of [...V, mid(V[0], V[1]), mid(V[1], V[2]), mid(V[2], V[0]), V[0].map((_, i) => (V[0][i] + V[1][i] + V[2][i]) / 3)]) {
      // .01: at the tip of the stem plating is held .02 from the middle line.
      // Under the counter the net alone: the fitted lines have a dent of .1 there that is not drawn.
      const net = netHalf(x, z), out = Math.abs(y) - (Number.isFinite(net) ? net : half(x, z)); if (out > .01 && out > (bad.get(id)?.out ?? 0)) bad.set(id, {out, at: [x, y, z].map(v => +v.toFixed(2))});
    }
  }
  assert.deepEqual([...bad].map(([id, b]) => `${id} ${b.out.toFixed(3)} at ${b.at}`), []);
});
