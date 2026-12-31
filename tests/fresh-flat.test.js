// Two faults of the ship herself that showed in the film, on her own modules: faces that lay in
// one plane and flickered, and columns that ended below their beam. The finder that looks for
// both in the whole ship is tested on made-up rooms in fresh-clash.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship, MATERIALS} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {deckZ} from '../fresh/ship/plan.mjs';
import {bandLines} from '../fresh/ship/rooms/stairs.mjs';
import {goesOn} from '../fresh/ship/cabins.mjs';

const ship = new Ship(); await assemble(ship, {only: ['hull', 'stairs', 'restaurant']});
const names = Object.keys(MATERIALS), at = v => [0, 1, 2].map(k => ship.pos[v * 3 + k]), sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// The triangles of a part that `want` takes, by material and corners.
function faces(id, want = () => true) {
  const p = ship.parts.find(p => p.id === id), out = []; assert.ok(p, `there is a part ${id}`);
  for (let t = p.from; t < p.to; t += 3) { const v = [0, 1, 2].map(k => ship.idx[t + k]), c = v.map(at), n = cross(sub(c[1], c[0]), sub(c[2], c[0])), l = Math.hypot(...n); if (l < 1e-9) continue; const f = {m: names[ship.vmat[v[0]]], c, n: n.map(q => q / l), area: l / 2, mid: [0, 1, 2].map(k => (c[0][k] + c[1][k] + c[2][k]) / 3)}; if (want(f)) out.push(f); }
  return out;
}
const within = (f, p) => { let s = 0; for (let k = 0; k < 3; k++) { const e = dot(cross(sub(f.c[(k + 1) % 3], f.c[k]), sub(p, f.c[k])), f.n); if (Math.abs(e) < 1e-9) continue; if (s && Math.sign(e) !== s) return false; s = Math.sign(e); } return true; };
// Area of the faces of a whose middle lies in the plane of a face of b, .3 mm or less apart.
const shared = (a, b) => a.filter(f => b.some(g => Math.abs(dot(f.n, g.n)) > .9999 && Math.abs(dot(sub(f.mid, g.c[0]), g.n)) < .0003 && within(g, f.mid))).reduce((q, f) => q + f.area, 0);

test('the carved strips of the restaurant stand clear of the panelling', () => {
  const upright = f => Math.abs(f.n[2]) < .01, strips = faces('restaurant/room-cornice', f => f.m === 'restGiltCarved' && upright(f)).filter(f => f.area > 1e-4), walls = faces('restaurant/room-walls', f => upright(f) && /^restWalnut/.test(f.m));
  assert.ok(strips.length > 20, `${strips.length} faces of the frieze`); assert.ok(walls.length > 100);
  assert.equal(shared(strips, walls), 0);
  // And the measure itself finds them where they were.
  const [f] = strips, back = {...f, c: f.c.map(p => p.map((v, k) => v))}; assert.ok(shared([f], [back]) > 0);
});

test('a dark band of the floor does not lie over itself at a sharp corner of the well', () => {
  // A side of the well, a short bow in the corner, and the next side at less than a right angle.
  const bow = [[0, 0], [2, 0], ...Array.from({length: 7}, (_, i) => { const t = -Math.PI / 2 + (i + 1) / 8 * 2.2; return [2 + .06 * Math.cos(t), .06 + .06 * Math.sin(t)]; })], e = bow.at(-1), t = -Math.PI / 2 + 2.2; bow.push([e[0] - Math.sin(t) * 2, e[1] + Math.cos(t) * 2]);
  for (const side of [-1, 1]) {
    const [a, b] = bandLines(bow, side * .12, side * .22); assert.equal(a.length, b.length);
    const turn = a.slice(1).flatMap((q, i) => { const o = a[i], u = sub([...q, 0], [...o, 0]), v = sub([...b[i], 0], [...o, 0]), w = sub([...b[i + 1], 0], [...q, 0]); return [cross(u, v)[2], cross(u, w)[2]].filter(x => Math.abs(x) > 1e-9).map(Math.sign); });
    assert.equal(new Set(turn).size, 1, 'every piece is wound the same way');
  }
});

test('the floor bands of the boat deck entrance are all wound upwards and none covers another', () => {
  const band = faces('stairs/boat', f => Math.abs(f.n[2]) > .99 && Math.abs(f.mid[0] - 158.87) < .5 && Math.abs(Math.abs(f.mid[1]) - 2.89) < .5 && Math.abs(f.mid[2] - deckZ('boat', f.mid[0], f.mid[1])) < .02);
  assert.ok(band.length > 4); for (const f of band) { const over = band.filter(g => g !== f && Math.abs(dot(sub(f.mid, g.c[0]), g.n)) < .0003 && within(g, f.mid)); assert.equal(over.length, 0, `${f.m} at ${f.mid.map(v => v.toFixed(3))} under ${over[0]?.m}`); }
});

test('every capital of the grand staircase meets what it carries', () => {
  const oak = []; for (const p of ship.parts.filter(p => /^stairs\//.test(p.id))) for (const f of faces(p.id, f => Math.abs(f.n[2]) > .9)) oak.push(f);
  let n = 0; for (const q of ship.placed.filter(q => /^stairs\/capital|column-capital/.test(q.kind) && q.p[0] > 156 && q.p[0] < 166 && Math.abs(q.p[1]) < 4)) {
    const k = ship.kinds.byId.get('kind/' + q.kind), top = q.p[2] + k.hi[2] * q.scale[2], over = oak.filter(f => f.mid[2] > top - .5 && f.mid[2] < top + .5).flatMap(f => { const [x, y] = q.p, z = f.c[0][2] - ((x - f.c[0][0]) * f.n[0] + (y - f.c[0][1]) * f.n[1]) / f.n[2]; return z > top - .06 && z < top + .3 && within(f, [x, y, z]) ? [z - top] : []; }); if (!over.length) continue;
    // Under 10 mm the finder calls it a trifle: the faults were 20 to 92.
    n++; assert.ok(Math.min(...over) < .01, `capital at ${q.p.map(v => v.toFixed(2))} ends ${(Math.min(...over) * 1000).toFixed(0)} mm short`);
  }
  assert.ok(n >= 10, `${n} capitals looked at`);
});

test('a wall does not reach on into one that goes on in its own plane', () => {
  const face = (from, to, y = 0, k = 1) => ({base: [0, y], e: [1, 0], right: [0, 1], k, runs: [{a: from, b: to}]}), f = face(0, 2);
  const next = (...q) => goesOn([f, ...q], f, 2, 1);
  assert.equal(next(face(2, 5)), true); assert.equal(next(face(1.9, 5)), true, 'laid over its end');
  assert.equal(next(), false); assert.equal(next(face(2.5, 5)), false, 'a doorway between'); assert.equal(next(face(2, 5, .1)), false, 'another plane'); assert.equal(next(face(2, 5, 0, -1)), false, 'the other side of the wall');
  assert.equal(goesOn([f, face(-3, 0)], f, 0, -1), true); assert.equal(goesOn([f, face(2, 5)], f, 0, -1), false);
});
