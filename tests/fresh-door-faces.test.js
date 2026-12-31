// A shut door shows a face to whoever stands on either side of it. The page draws no face from behind,
// so a leaf made from inside its room only is a hole from the passage: C-55 and C-57, board #3719.
// Drawn from the makers' files, without a pack. Of a finished pack: fresh/crew/tools/door-faces.mjs.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {farSide} from '../fresh/ship/door-back.mjs';
import {place} from '../fresh/ship/core.mjs';
import {knobs} from '../fresh/crew/door-knobs.mjs';

const s = new Ship(); await assemble(s, {only: ['hull', 'cabins', 'restaurant', 'second', 'stairs', 'smoking', 'lounge', 'dining', 'baths', 'ways', 'purser']}); // deck-walls needs the whole upper works; its doors were measured with the whole ship
// Per leaf: how much of its size its faces cover on each side of it.
const size = s.leaves.map(l => { const e = [l.b[0] - l.a[0], l.b[1] - l.a[1]], long = Math.hypot(...e); return {...l, long, n: [-e[1] / long, e[0] / long], m: [(l.a[0] + l.b[0]) / 2, (l.a[1] + l.b[1]) / 2, l.a[2]], front: 0, back: 0}; });
const at = i => [0, 1, 2].map(k => s.pos[3 * i + k]);
for (let i = 0; i < s.idx.length; i += 3) {
  const l = size[s.vleaf[s.idx[i]] - 1]; if (!l) continue;
  const [p, q, r] = [0, 1, 2].map(k => at(s.idx[i + k])), u = q.map((v, k) => v - p[k]), w = r.map((v, k) => v - p[k]);
  const flat = ((u[1] * w[2] - u[2] * w[1]) * l.n[0] + (u[2] * w[0] - u[0] * w[2]) * l.n[1]) / 2; if (flat > 0) l.front += flat; else l.back -= flat;
}
// Two makers may each draw their half of one door, and cabins.mjs sets whole doors.
const whole = s.placed.filter(p => /^cabins\/door-/.test(p.kind)), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .2 && Math.abs(a[2] - b[2]) < 1;
const seen = l => { let {front, back} = l; for (const o of size) if (o !== l && near(o.m, l.m)) { const k = o.n[0] * l.n[0] + o.n[1] * l.n[1] > 0; front += k ? o.front : o.back; back += k ? o.back : o.front; } return Math.min(front, back) / (l.long * 1.9); };
const where = l => `${s.parts[l.part].id} at ${l.m.map(v => v.toFixed(2)).join(', ')}`;
// A turning door has wings about its middle, and each room draws its own half of it (lounge-palm.mjs, smoking.mjs).
const makers = size.filter(l => l.hung !== 'mid' && /^(restaurant|second|stairs|smoke\/doors|baths\/court\/door)/.test(s.parts[l.part].id));

test('every leaf of the restaurant, the suites, the second-class rooms and the stairs has two faces', () => {
  assert.ok(makers.length > 60, `${makers.length} leaves`);
  const bare = makers.filter(l => seen(l) < .6 && !whole.some(p => near(p.p, l.m)));
  assert.deepEqual(bare.map(where), []);
});

test('the knobs of a leaf stand at one edge on both sides, away from the hinge', () => {
  const K = knobs(s), at = k => `${k.id} at ${k.at.map(v => v.toFixed(2)).join(', ')}: ${k.sides.map(v => v.u.toFixed(2)).join(' and ')}`;
  assert.ok(K.filter(k => k.sides.length).length > 200, `${K.length} leaves measured`); assert.ok(K.filter(k => k.sides.length === 2).length > 60, 'too few with a knob on both sides');
  assert.deepEqual(K.filter(k => k.sides.some(v => v.u < .5)).map(at), []);
  assert.deepEqual(K.filter(k => k.sides.length === 2 && Math.abs(k.sides[0].u - k.sides[1].u) > .3).map(at), []);
});

test('C-55, C-57, C-62 and C-64 have a door to the passage', () => {
  for (const [x, y] of [[152.75, -8.33], [148.66, -8.33], [152.75, 8.33], [148.66, 8.33]]) {
    const l = makers.find(v => near(v.m, [x, y, 19.9])); assert.ok(l, `no leaf at ${x}, ${y}`); assert.ok(seen(l) > .8, `${where(l)}: ${seen(l)}`);
  }
});

test('the far side has the look of its neighbours, and none where another maker draws his own', () => {
  const look = (x, y, turn, z) => { let r; s.at(place(x, y, z, turn), () => { r = farSide(s, 0, 0); }); return r; };
  assert.equal(look(152.75, -8.33, Math.PI, 19.85), 'first'); // from C-55 to the passage
  assert.equal(look(152.75, -8.33, 0, 19.85), null);           // from the passage into C-55
});
