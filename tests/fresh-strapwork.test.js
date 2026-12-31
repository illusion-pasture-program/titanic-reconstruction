// The moulded ceiling of the first-class smoking room, after H1548 and H1549 (Olympic).
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {smoking, floor} from '../fresh/ship/smoking.mjs';
import {CEIL} from '../fresh/ship/joinery.mjs';
import {first, star, second, round, between, strip, area, CASE, HALF} from '../fresh/ship/strapwork.mjs';
import {deckZ} from '../fresh/ship/readings.mjs'; // as the room does; plan.mjs rounds it, .0012 off at x 72
import {girdersUnder, pillarsOn} from '../fresh/ship/steel.mjs';

const s = new Ship(); smoking(s, {whole: true});
const points = id => { const p = s.byId.get(id), out = []; for (let t = p.from; t < p.to; t++) out.push(s.pos.slice(s.idx[t] * 3, s.idx[t] * 3 + 3)); return out; };
const cross = ([a, b], [c, d]) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < -1e-9 && o(c, d, a) * o(c, d, b) < -1e-9; };
const sides = r => r.map((p, i) => [p, r[(i + 1) % r.length]]);

test('no figure of the pattern crosses itself or its neighbour', () => {
  const field = between(2.33), all = {first: first(2.33), star: star(), second: second(HALF - .4), beyond: second(HALF + .4), round: round(.62, -.05), field, tongue: between(2.33, {square: true}), stopped: between(2.65, {stop: 3.3})};
  for (const [name, r] of Object.entries(all)) { const S = sides(r); for (let i = 0; i < S.length; i++) for (let j = i + 2; j < S.length; j++) assert.ok(!cross(S[i], S[j]), `${name}: sides ${i} and ${j}`); assert.ok(Math.abs(area(r)) > 1, name); }
  for (const [p, q] of [['first', 'field'], ['first', 'star'], ['second', 'field'], ['round', 'field'], ['first', 'second']]) for (const a of sides(all[p])) for (const b of sides(all[q])) assert.ok(!cross(a, b), `${p} and ${q}`);
});

test('straps lie under the plaster and turn their faces down', () => {
  for (const [x, , z] of points('smoke/ribs')) { const h = deckZ('A', x) + CEIL - z; assert.ok(h > -.001 && h < .045, `${h.toFixed(3)} under the ceiling at x ${x.toFixed(2)}`); }
  // Straps only narrow downward, so nothing of them looks up. The case of a girder has three ledges
  // a side, .004, .010 and .019 broad, whose upper faces do: two sides, two girders, 66.673 to 76.045.
  for (const [id, ledges] of [['smoke/ribs', 0], ['smoke/beams', .033 * 4 * 9.372]]) {
    const q = points(id); let down = 0, up = 0;
    for (let t = 0; t < q.length; t += 3) { const [a, b, c] = q.slice(t, t + 3), n = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (n < 0) down -= n / 2; else up += n / 2; }
    assert.ok(down > 1 && Math.abs(up - ledges) < .01, `${id}: ${down.toFixed(2)} square metres face down, ${up.toFixed(2)} up`);
  }
});

test('the room follows the sheer of its deck', () => {
  const by = (a, b) => points('smoke/floor').filter(p => p[0] > a && p[0] < b);
  for (const [x, , z] of points('smoke/floor')) assert.ok(Math.abs(z - deckZ('A', x) - .002) < .002, `floor ${(z - deckZ('A', x)).toFixed(3)} over the deck at x ${x.toFixed(2)}`);
  assert.ok(Math.max(...by(65, 66).map(p => p[2])) - Math.min(...by(84.5, 85.3).map(p => p[2])) > .1); assert.ok(Math.abs(floor - deckZ('A', 75.2)) < 1e-6);
});

test('its two girders and two pillars are those of the steel list, and none runs athwart', () => {
  const G = girdersUnder('roof', 66, 77); assert.deepEqual(G.map(g => g.y).sort((a, b) => a - b), [-3.17, 3.17]);
  for (const [x, y, z] of points('smoke/beams')) { assert.ok(Math.abs(Math.abs(y) - 3.17) < .2, `a case at y ${y.toFixed(2)}`); assert.ok(z > deckZ('A', x) + CEIL - CASE.deep - .001); }
  for (const g of G) for (const [x, , z] of g.path) assert.ok(z - g.size[1] / 2 > deckZ('A', x) + CEIL - CASE.deep, 'the tee ends within its case');
  assert.deepEqual(pillarsOn('A', 70, 73).map(p => +p.x.toFixed(2)), [71.32, 71.32]);
});

test('lamps: as many of nine and of three lights as the sale of 1935, and each hangs from the plaster', () => {
  const n = {}; for (const p of s.placed) if (/electrolier/.test(p.kind)) n[p.kind.split('-')[1]] = (n[p.kind.split('-')[1]] ?? 0) + 1;
  assert.deepEqual(n, {3: 20, 5: 12, 9: 8}); // the sale has eleven of five
  for (const p of s.placed) if (/electrolier/.test(p.kind) && Math.abs(p.p[1]) < 8) assert.ok(Math.abs(p.p[2] - deckZ('A', p.p[0]) - CEIL) < .001);
});
