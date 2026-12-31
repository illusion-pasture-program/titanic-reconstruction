// Light is worked out at the points of a piece. A long thin one whose only points lie inside the walls
// at its two ends comes out black from end to end: the cornice of third class did on 25 December 2026,
// seen in third-g. So of every piece that runs along a wall of a room at least one point is in the open.
//   node --max-old-space-size=8000 --test tests/fresh-lit-strips.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {roomOf, rooms} from '../fresh/ship/plan.mjs';
import {strip} from '../fresh/ship/cabins.mjs';
import {cornice, THIRD_PANELS} from '../fresh/ship/panels.mjs';

// Faces of walls stand .05 in from the plan. What runs along a wall stands up to WALL before it, and
// a point is buried when it lies within END of a second wall, or behind its face.
const FACE = .05, END = .0125, WALL = .1;
// Pieces of a room by shared points: [{P: points, l: length, h: height}].
function pieces(pos, idx, from, to) {
  const up = new Map(), root = v => { while (up.get(v) !== v) { up.set(v, up.get(up.get(v))); v = up.get(v); } return v; };
  for (let i = from; i < to; i++) if (!up.has(idx[i])) up.set(idx[i], idx[i]);
  for (let i = from; i < to; i += 3) { const a = root(idx[i]); up.set(root(idx[i + 1]), a); up.set(root(idx[i + 2]), a); }
  const out = new Map(); for (const v of up.keys()) { const r = root(v); (out.get(r) ?? out.set(r, []).get(r)).push([pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]]); }
  return [...out.values()].map(P => { const box = [0, 1, 2].map(k => Math.max(...P.map(p => p[k])) - Math.min(...P.map(p => p[k]))); return {P, l: Math.hypot(box[0], box[1]), h: box[2]}; });
}
// The walls of an outline: how far a point stands before the face of each.
const facesOf = ring => { const A = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1; return Object.assign(ring.map((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return {l, e, before: P => A * (e[0] * (P[1] - p[1]) - e[1] * (P[0] - p[0])) - FACE, at: P => e[0] * (P[0] - p[0]) + e[1] * (P[1] - p[1])}; }), {way: A}); };
// Black: it runs along one wall and every point of it lies in the wall before or after that one.
function black({P, l, h}, W) {
  if (l < .2 || h > .3) return false;   // shorter than two cornices are deep, .085 each and a little: all of it is corner
  const i = W.findIndex(w => P.every(p => w.before(p) > -.03 && w.before(p) < WALL && w.at(p) > -.1 && w.at(p) < w.l + .1)); if (i < 0) return false;
  // Only where two walls meet in a corner of the room, not round one that stands out into it. What
  // runs along the next wall stands out as far as this piece does.
  const turn = (u, v) => W.way * (u.e[0] * v.e[1] - u.e[1] * v.e[0]), last = W[(i + W.length - 1) % W.length], next = W[(i + 1) % W.length], near = [turn(last, W[i]) > .3 && last, turn(W[i], next) > .3 && next].filter(Boolean), out = Math.max(END, ...P.map(p => W[i].before(p)));
  return near.length > 0 && P.every(p => near.some(w => w.before(p) < out - .002 && w.at(p) > -.1 && w.at(p) < w.l + .1));
}
const bench = () => { const g = {pos: [], idx: [], mat() {}, vertex(p) { this.pos.push(...p); return this.pos.length / 3 - 1; }, tri(...t) { this.idx.push(...t); }, quad(p, du, dv) { const v = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => this.vertex(p.map((c, k) => c + du[k] * a + dv[k] * b))); this.tri(v[0], v[1], v[2]); this.tri(v[0], v[2], v[3]); }}; return g; };
const ROOM = [[0, 0], [.8, 0], [.8, 2], [0, 2]], W = facesOf(ROOM);

test('the test sees a black strip, and the shared makers lay none', () => {
  const bad = bench(); bad.quad([.05, .062, 2.2], [.7, 0, 0], [0, 0, .03]); assert.ok(pieces(bad.pos, bad.idx, 0, bad.idx.length).every(p => black(p, W)), 'a strip with its two ends alone is not seen');
  const g = bench(); strip(g, [.05, .062, 2.2], [.7, 0, 0], [0, 0, .03]); cornice(g, o => ([s, t]) => [.05 + s, .05 + o, t], [0, 1], THIRD_PANELS.cornice, 2.3, 0, .7);
  const all = pieces(g.pos, g.idx, 0, g.idx.length); assert.ok(all.length > 5); assert.deepEqual(all.filter(p => black(p, W)).length, 0);
});

test('no skirting, cornice or rail of a room has all its points inside a wall', async () => {
  const s = new Ship(); await assemble(s, {only: ['hull', 'cabins']}); const known = new Map(rooms.map(r => [r.id, r])), bad = new Map(); let asked = 0;
  for (const p of s.parts) { const id = p.id.split('/')[2], r = /^cabins\//.test(p.id) && known.has(id) && roomOf(id); if (!r) continue; const w = facesOf(r.ring); for (const c of pieces(s.pos, s.idx, p.from, p.to)) { asked++; if (black(c, w)) bad.set(id, [...bad.get(id) ?? [], `${c.l.toFixed(2)} long at ${c.P[0].map(v => v.toFixed(2))}`]); } }
  assert.ok(asked > 20000, `${asked} pieces`); assert.deepEqual([...bad].map(([id, l]) => `${id}: ${l.length}, ${l[0]}`), []);
});
