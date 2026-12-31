// The froth on the flood water, seen three times by the owner to run backwards. It ran the right way, but it was a
// pattern that drew itself together during the first half of its life and died where froth is born: a film played
// backwards. Here the page's own shader makes the froth of a gutter with a known current, picture by picture of
// film with a camera that stands still (fresh/flood/froth.mjs), and every fleck is followed from birth to death:
// it goes the way and at the speed of the water, is born where the stream strikes, only ever grows longer and
// wider, never turns brighter again, and no end of it ever goes up the stream.
//   node --test tests/fresh-foam.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {EDGE, films} from '../fresh/flood/froth.mjs';

const app = f => readFileSync(new URL('../fresh/app/' + f, import.meta.url), 'utf8');
const NX = 64, NY = 16, N = NX * NY, DX = .25, SHUT = 0xffffffff;

// `at(x, y)` gives {lo: floor, d: depth, v: [forward, to port]} in metres; `wall(i, j)`: that cell is a post; `room`: from floor to ceiling.
function gutter(at, wall = () => false, room = 9) {
  const cells = new Uint32Array(N * 8), f = new Float32Array(cells.buffer), sides = new Uint32Array(N * 8).fill(SHUT), state = new Float32Array(N * 4), P = new ArrayBuffer(64), c = (i, j) => i + j * NX;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = c(i, j), q = at((i + .5) * DX, (j + .5) * DX), post = wall(i, j); f[k * 8] = q.lo; f[k * 8 + 1] = q.lo + room; cells[k * 8 + 2] = i | j << 16; cells.fill(255 << 8, k * 8 + 4, k * 8 + 8); state.set(post ? [q.lo, 0, 0, 0] : [q.lo + q.d, q.d, ...q.v], k * 4);
    [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].forEach(([a, b], z) => { if (a >= 0 && b >= 0 && a < NX && b < NY && !post && !wall(a, b)) { sides[k * 4 + z] = c(a, b); const o = at((a + .5) * DX, (b + .5) * DX).lo; cells[k * 8 + 4 + z] = 255 << 8 | Math.round(Math.max(0, o - q.lo) / .02) << 16; } });
  }
  new Float32Array(P).set([0, DX, 0, 0, -9, 0, 0, 0]); new Uint32Array(P).set([N, 1], 8); return {cells, sides, state, P};
}
// The lives of the flecks: its own number and its size at birth tell each from the others.
function lives(film) { const l = new Map(); film.forEach((p, i) => { for (const [ax, ay, , wide, bx, by, , much, age, own, l0, w0] of p) { const k = [own, l0, w0].join(); if (!l.has(k)) l.set(k, []); l.get(k).push({i, tail: [ax, ay], head: [bx, by], wide, much, age, long: Math.hypot(bx - ax, by - ay)}); } }); return [...l.values()].filter(q => q.length > 4 && q.every((p, i) => !i || p.i === q[i - 1].i + 1 && p.age > q[i - 1].age)); }

const post = (i, j) => i === 10 && j > 4 && j < 11, post2 = (i, j) => i === 50 && j > 4 && j < 11, post3 = (i, j) => j === 3 && i > 20 && i < 40; // froth is torn at them
const swift = v => () => ({lo: 0, d: .3, v});
const CASES = {
  'level floor, forward': [gutter(swift([2, 0]), post), () => [2, 0], post],
  'level floor, aft': [gutter(swift([-2, 0]), post2), () => [-2, 0], post2],
  'level floor, to port': [gutter(swift([0, 1.5]), post3), () => [0, 1.5], post3],
  'down a slope': [gutter(x => ({lo: 3 - x * .15, d: .15, v: [3, 0]}), post), () => [3, 0], post],
  'the ship leaning, water on the slant': [gutter((x, y) => ({lo: 0, d: .2 + .02 * x, v: [2.4, 1]}), post), () => [2.4, 1], post],
  // Fast and shallow, then the pool: as before the grand staircase.
  'a stream strikes a pool': [gutter(x => { const k = Math.max(0, Math.min(1, (x - 7) / 1.25)); return {lo: 0, d: .12 + .8 * k, v: [4.5 - 4.1 * k, 0]}; }), x => [4.5 - 4.1 * Math.max(0, Math.min(1, (x - 7) / 1.25)), 0]],
};
// Water nobody can look down on: the same gutter two decks and more below the eye, and one full to its ceiling.
const HIDDEN = [{...CASES['level floor, forward'][0], eye: [8, 2, 12]}, gutter(swift([2, 0]), post, .3)];
let made; const got = () => made ??= films([...Object.values(CASES).map(q => q[0]), ...HIDDEN]);
const o = {skip: !existsSync(EDGE) && 'no Edge here', timeout: 180000};

for (const [k, name] of Object.keys(CASES).entries()) test(name, o, async t => {
  const all = await got(); if (!all) return t.skip('no graphics card here'); const list = lives(all[k]), flow = CASES[name][1]; assert.ok(list.length > 20, `${list.length} flecks were followed`); let speeds = [], back = 0, shrunk = 0, brighter = 0, steps = 0, swung = 0;
  for (const l of list) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], v = flow(a.head[0]), n = Math.hypot(...v), way = p => (p[0] * v[0] + p[1] * v[1]) / n, on = way(b.head) - way(a.head); steps++;
    // At a wall or the end of the gutter the head is stopped and the fleck swings round it: counted apart.
    const wall = [-1, 0, 1].some(p => [-1, 0, 1].some(q => { const i = Math.floor(b.head[0] / DX) + p, j = Math.floor(b.head[1] / DX) + q; return i < 0 || j < 0 || i >= NX || j >= NY || CASES[name][2]?.(i, j); }));
    if (on < -.004 || way(b.tail) - way(a.tail) < -.012) wall ? swung++ : back++; if (b.long < a.long - .012 || b.wide < a.wide - 1e-4) shrunk++; if (a.age > .1 && b.much > a.much + .02) brighter++;
    // The current of these gutters runs straight at the post and the ends, and what is made there stays there: the speed is taken in open water.
    const c = q => [Math.floor((q[0]) / DX), Math.floor(q[1] / DX)], open = [.02, .15, .3].every(m => { const [i, j] = c([a.head[0] + v[0] / n * m, a.head[1] + v[1] / n * m]); return i >= 0 && j >= 0 && i < NX && j < NY && !CASES[name][2]?.(i, j); });
    if (n > 1.4 && open) speeds.push(on * 24 / n); }
  speeds.sort((a, b) => a - b); t.diagnostic(`${list.length} flecks, ${steps} steps; speed against the water ${speeds[speeds.length >> 1]?.toFixed(2)}; back ${back}, shrunk ${shrunk}, brighter ${brighter}; swung at a wall ${swung}`); assert.ok(swung < steps / 1000);
  assert.equal(back, 0, 'no end of a fleck goes up the stream'); assert.equal(shrunk, 0, 'none draws itself together'); assert.equal(brighter, 0, 'none comes back');
  assert.ok(Math.abs(speeds[speeds.length >> 1] - 1) < .1, 'they go at the speed of the water');
});
test('froth is born where the stream strikes the pool, and dies beyond', o, async t => {
  const all = await got(); if (!all) return t.skip('no graphics card here'); const list = lives(all[5]).filter(l => l[0].age < .1).map(l => l[0].head[0]).sort((a, b) => a - b); const share = list.filter(x => x > 6.8 && x < 9.2).length / list.length;
  t.diagnostic(`${list.length} births, ${(share * 100).toFixed(0)}% between 6.8 and 9.2 m, where it is slowed from 4.5 to .4 m/s`); assert.ok(share > .6, 'most of it is born in the jump');
});
// The list of flecks has an end, and the decks under the eye come first in it: before the grand staircase they once asked for more than all of it, and the hall before the eye went without.
test('water that cannot be looked down on takes no place in the list', o, async t => {
  const all = await got(); if (!all) return t.skip('no graphics card here'); assert.ok(all[0][0].length > 10, `seen from above it has froth: ${all[0][0].length}`); for (const film of all.slice(6)) assert.equal(film[0].length, 0);
});
// The ripples: whole at their birth and drawn out from then on, all their life. Follows `carried` in flood.wgsl.
test('a layer of ripples only draws out, from its birth to its death', () => {
  const water = app('flood.wgsl'); assert.match(water, /let tau = phase\(i\) \* LIFE;/, 'told from its birth, not from the middle of its life'); assert.doesNotMatch(water, /phase\(i\) - 0\.5\) \* LIFE; if \(dot/);
  const LIFE = 5 / 3; for (const [name, v] of [['a stream that slows', x => 4 / (1 + x)], ['a stream that quickens', x => .5 + x]]) { let was = 0;
    const origin = (x, tau) => { let p = x; for (let s = 0; s < 20; s++) p -= v(Math.max(0, p)) * tau * .05; return p; };
    for (let k = 0; k <= 20; k++) { const tau = LIFE * k / 20 * .5, e = .01, bent = Math.abs(Math.log((origin(3 + e, tau) - origin(3 - e, tau)) / 2 / e)); assert.ok(bent >= was - 1e-9, `${name}: at ${tau.toFixed(2)} s it is bent less than before`); was = bent; } assert.ok(was > .1); }
});
