// A shut door is shut: no line of sight goes through beside, over or under its leaf, nor between two
// leaves, straight or slanting. The next room shone in as a bright line there (walk-2, note 184).
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {door} from '../fresh/ship/fittings.mjs';
import {oakDoor} from '../fresh/ship/rooms/stairs-parts.mjs';

// Where a line through (x, z) of the opening, leaning `u` sideways and `v` up, meets nothing.
function open(draw, w, h, at = 0) {
  const s = new Ship(); s.part({id: 'd', name: 'd', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, g => draw(g)); const P = i => [0, 1, 2].map(k => s.pos[i * 3 + k]), T = []; for (let i = 0; i < s.idx.length; i += 3) T.push([P(s.idx[i]), P(s.idx[i + 1]), P(s.idx[i + 2])]);
  const hit = (o, d) => T.some(([a, b, c]) => {
    const u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]), p = [d[1] * v[2] - d[2] * v[1], d[2] * v[0] - d[0] * v[2], d[0] * v[1] - d[1] * v[0]], det = u[0] * p[0] + u[1] * p[1] + u[2] * p[2]; if (Math.abs(det) < 1e-12) return false;
    const t = o.map((q, k) => q - a[k]), m = (t[0] * p[0] + t[1] * p[1] + t[2] * p[2]) / det; if (m < 0 || m > 1) return false; const q = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], n = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; return n >= 0 && m + n <= 1;
  });
  const out = [], near = [...Array(29).keys()].map(i => (i - 14) * .001 + .0003), lines = [...[-w / 2, 0, w / 2].flatMap(x => near.map(e => [x + e, h * .37])), ...near.map(e => [w * .21, h + e]), ...near.filter(e => e > 0).map(e => [w * .21, e])];
  for (const [x, z] of lines) for (const u of [-.6, -.2, 0, .2, .6]) for (const v of [-.3, 0, .3]) if (!hit([x - u, at - 1, z - v], [u, 1, v])) out.push(`x ${(x * 1000).toFixed(0)} z ${(z * 1000).toFixed(0)} leaning ${u} ${v}`);
  return out;
}

test('no point of a shut leaf lies between the two faces of its panels, where the light of the other side reaches it', () => {
  // The back bevel of the bead lay at .0262, the panel's face at .026: a pink line along every panel (184).
  const s = new Ship(); s.part({id: 'd', name: 'd', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, g => door(g, .8, 2));
  const y = [...s.vleaf.keys()].filter(v => s.vleaf[v]).map(v => s.pos[v * 3 + 1]); assert.ok(y.length > 100); assert.deepEqual([...new Set(y.filter(v => v > .02601 && v < .04399).map(v => v.toFixed(4)))], []);
});

for (const [name, draw, w, h, at] of [
  ['the plain door of the houses', g => door(g, .8, 2), .8, 2, .03],
  ['the plain door of the houses, two leaves', g => door(g, 1.4, 2, {leaves: 2}), 1.4, 2, .03],
  ['the oak door of the staircases, one leaf', g => oakDoor(g, .686, 2.13, {carvedCase: true}), .686, 2.13, 0],
  ['the oak door of the staircases, two leaves', g => oakDoor(g, 1.5, 2.1), 1.5, 2.1, 0],
]) test(`${name} lets no light through its seams`, () => { const o = open(draw, w, h, at); assert.deepEqual(o.slice(0, 8), [], `${o.length} lines go through`); });
