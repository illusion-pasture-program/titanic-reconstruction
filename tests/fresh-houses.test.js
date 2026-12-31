// The outside of the after deck houses, the open promenades, the flags and the funnels'
// pipes: owner's notes 14, 16, 18 to 27, 29 to 33, 35 and 53. One test for each kind of
// fault, so that it cannot come back elsewhere.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../fresh/ship/front.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {plan, deckZ, COUNTER_LIGHTS} from '../fresh/ship/plan.mjs';
import {FRAMES} from '../fresh/ship/steel.mjs';
import {half, edgeHalf} from '../fresh/ship/sheets.mjs';
import {head} from '../fresh/ship/hull.mjs';
import {surface, afterRail} from '../fresh/ship/topside.mjs';
import {cut, WALL_LAMPS, TRUNKS, LIFT_HOUSE} from '../fresh/ship/house-plan.mjs';
import * as H from '../fresh/ship/houses.mjs';
import flags, {ENSIGN, PENNANT, NOTICE, cloth} from '../fresh/ship/flags.mjs';
import {lining} from '../fresh/ship/funnels.mjs';
import {TALL, SHORT} from '../fresh/ship/props/funnel-gear.mjs';

const s = new Ship(); s.props = await loadProps(); s.step = .6;
for (const id of ['hull', 'hull/white', 'hull/poop-rail', 'deck/boat', 'deck/A', 'deck/B', 'upper/roofs', 'upper/ladders', 'upper/ensign-staff', 'upper/mainmast', 'front/foremast']) s.part({id, parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'});
afterRail(s); H.endRail(s); H.promenades(s); H.houses(s); flags(s);
const part = id => s.byId.get(id), corners = id => { const p = part(id), out = []; for (let i = p.from; i < p.to; i++) out.push(s.pos.slice(s.idx[i] * 3, s.idx[i] * 3 + 3)); return out; };
const walls = plan.houses.boat.walls, open = (k, at, a, b) => walls.filter(w => w.opening && Math.abs(w.p[1 - k] - at) < .02 && Math.abs(w.q[1 - k] - at) < .02 && w.opening.start > a && w.opening.end < b).map(w => ({...w.opening, mid: (w.opening.start + w.opening.end) / 2})).sort((p, q) => p.mid - q.mid);

test('the windows of the after houses have the form and place of the photographs (24, 31)', () => {
  for (const [k, at, a, b, want] of [
    [0, -6, 110, 115.1, [['window', 111.0], ['window', 114.45, 'square']]], [0, -5.066, 107, 110.3, [['window', 108.4]]],
    [0, -6.68, 97, 102.5, [['window', 98.25], ['door', 99.55], ['window', 101.0]]], [1, 55.876, -3.2, 3.2, [['window', 0]]], [1, 94.172, -6.7, 6.7, [['window', -4.68], ['window', 4.216]]],
  ]) {
    const got = open(k, at, a, b); assert.deepEqual(got.map(o => o.type), want.map(w => w[0]), `wall at ${at}`);
    got.forEach((o, i) => { assert.ok(Math.abs(o.mid - want[i][1]) < .1, `opening at ${o.mid}`); if (o.type === 'window') assert.equal(!!o.arched, want[i][2] !== 'square', `the head of the window at ${o.mid}`); });
  }
});

test('a wall keeps its length and its rooms when openings are cut anew', () => {
  const W = [{p: [0, 1], q: [4, 1], room: 'a', rise: 2}, {p: [4, 1], q: [9, 1], room: 'b', rise: 3, opening: {type: 'window', start: 4, end: 9}}];
  cut(W, {k: 0, at: 1, from: 0, to: 9, openings: [{mid: 6, w: 1, type: 'door'}]});
  assert.ok(Math.abs(W.reduce((t, w) => t + w.q[0] - w.p[0], 0) - 9) < 1e-9); assert.equal(W.filter(w => w.opening).length, 1); assert.equal(W.find(w => w.opening).room, 'b');
  assert.throws(() => cut(W, {k: 0, at: 1, from: 0, to: 9, openings: [{mid: 4.2, w: 1, type: 'door'}]}), /does not fit/);
});

test('every wall lamp hangs on a wall, clear of the openings (20, 25, 26)', () => {
  for (const l of WALL_LAMPS) {
    const k = l.out[0] ? 1 : 0, v = [l.x, l.y][k], fixed = [l.x, l.y][1 - k], on = walls.filter(w => Math.abs(w.p[1 - k] - fixed) < .02 && Math.abs(w.q[1 - k] - fixed) < .02 && Math.min(w.p[k], w.q[k]) < v + .01 && Math.max(w.p[k], w.q[k]) > v - .01);
    assert.ok(on.length, `no wall behind the lamp at ${l.x}, ${l.y}`);
    for (const w of walls) if (w.opening && Math.abs(w.p[1 - k] - fixed) < .02 && Math.abs(w.q[1 - k] - fixed) < .02) { const o = w.opening, top = (o.sill ?? 0) + (o.height ?? 2); if (l.h < top + H.LAMP.r) assert.ok(v < o.start - H.LAMP.r || v > o.end + H.LAMP.r, `the lamp at ${l.x}, ${l.y} hangs before an opening`); }
  }
});

test('posts of the promenades stand on frames, in the line of the bulwark (19, 23)', () => {
  const xs = FRAMES.map(f => f.x); for (const x of [...H.A_FRAMES, ...H.B_FRAMES, H.JOINT]) assert.ok(xs.includes(x), `no frame at ${x}`);
  const A = [...H.A_FRAMES, H.JOINT].sort((a, b) => a - b); for (let i = 1; i < A.length; i++) assert.ok(A[i] - A[i - 1] < 2.8, `a gap of ${(A[i] - A[i - 1]).toFixed(2)} at ${A[i]}`);
  assert.ok(A[0] < 57 && A.at(-1) > 130);
  for (const p of corners('upper/a-posts')) assert.ok(edgeHalf(p[0]) - Math.abs(p[1]) < .45 && edgeHalf(p[0]) + .01 > Math.abs(p[1]), `a post stands off the rail at ${p}`);
  // The broad upright at the joint, and none other.
  const wide = corners('upper/a-posts').filter(p => p[2] < deckZ('A', p[0]) + 1.5 && Math.abs(p[0] - H.JOINT) < .4).map(p => p[0]); assert.ok(Math.max(...wide) - Math.min(...wide) > .5);
});

test('a post of A turns under the deck inboard only, as in st0399 (19)', () => {
  const x = H.A_FRAMES[4], P = corners('upper/a-posts').filter(p => Math.abs(p[0] - x) < .5 && p[1] < 0), under = P.filter(p => p[2] > deckZ('boat', x) - .3);
  assert.ok(Math.max(...P.map(p => Math.abs(p[0] - x))) < .07, 'the head spreads along the ship');
  assert.ok(Math.max(...under.map(p => p[1])) - Math.min(...P.map(p => p[1])) > .35, 'no round under the deck');
});

test('the after wall of A has screens, a white iron door and arched windows, and nobody else draws in them', () => {
  const list = H.endWindows(); assert.equal(list.filter(w => w.opening.glass === 'screen').length, 4); assert.equal(list.filter(w => w.opening.arched).length, 2);
  assert.ok(plan.houses.A.walls.some(w => w.opening?.leaf === 'steel' && Math.abs(w.p[0] - 53.161) < .01));
  // What fills them is hung by trades/deck-windows.mjs: tests/fresh-deck-windows.test.js.
  assert.equal(part('houses/a-end-windows'), undefined, 'drawn twice');
  // The mark `housed` stays with these houses: the bays of A keep their joinery.
  for (const d of ['A', 'B', 'boat']) for (const w of plan.houses[d].walls) if (w.opening?.housed) assert.ok(Math.max(w.p[0], w.q[0]) < 116, `${d} ${w.p}`);
});

test('canvas hangs only forward of the double post and leaves the lower half open (19)', () => {
  for (const id of ['upper/a-cloths-starboard']) for (const p of corners(id)) { assert.ok(p[0] > H.JOINT + 1 && p[0] < 133.43); const up = p[2] - deckZ('A', p[0]); assert.ok(up > 2 && p[2] < deckZ('boat', p[0]), `canvas at ${up.toFixed(2)} over A`); }
  assert.equal(part('upper/a-cloths-port'), undefined, 'st0399 shows the port side with none hanging');
});

test('no plate closes the after end of the promenades (29, 35)', () => {
  const x = plan.weather.ends[0].edge; let area = 0;
  for (const id of ['upper/b-end-rail', 'upper/a-end-rail']) assert.ok(part(id), id);
  const T = corners('upper/b-end-rail'); for (let i = 0; i < T.length; i += 3) { const [a, b, c] = T.slice(i, i + 3); area += Math.abs((b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2])) / 2; }
  const wide = 2 * (half(x, deckZ('B', x) + .5) - 3.7); assert.ok(area / 2 < wide * .45, `the rail covers ${(area / 2).toFixed(1)} of ${wide.toFixed(1)} m2`);
});

test('rails stand on the roofs where the photographs have them (14)', () => {
  for (const [id, h] of [['houses/gymnasium-roof-rail', 1.05], ['houses/entrance-roof-rail', 1.0]]) { const P = corners(id), top = Math.max(...P.map(p => p[2] - surface(Math.min(p[0], 155.5), Math.max(-8.3, Math.min(3.1, p[1]))))); assert.ok(Math.abs(top - h) < .15, `${id} is ${top.toFixed(2)} high`); }
  const xs = corners('houses/gymnasium-roof-rail').map(p => p[0]); assert.ok(Math.max(...xs) - Math.min(...xs) > 13);
});

test('the gangway joins the two roofs and is open below (22)', () => {
  const P = corners('houses/gangway'), xs = P.map(p => p[0]); assert.ok(Math.min(...xs) < 102.41 && Math.max(...xs) > 106.14);
  for (const p of P) if (p[0] > 102.5 && p[0] < 106) assert.ok(p[2] > deckZ('boat', p[0]) + 2.2, 'a person walks into the gangway');
});

test('what stands on the entrance house keeps to its roof, both trunks alike (31)', () => {
  const r = plan.houses.boat.roofs.find(t => t.id === 'second-house'); for (const p of [...corners('houses/entrance-trunks'), ...corners('houses/lift-house')]) assert.ok(p[0] > r.a - .06 && p[0] < r.b + .1 && Math.abs(p[1]) < r.hi + .06, `${p}`);
  assert.ok(TRUNKS.b < LIFT_HOUSE.a); const Y = corners('houses/entrance-trunks').map(p => p[1]); assert.ok(Math.abs(Math.min(...Y) + Math.max(...Y)) < .01);
});

test('the lights of the counter are alike on both sides and clear of paint and deck (32)', () => {
  const row = k => plan.ports.filter(p => /^C-counter/.test(p.id) && p.side === k).map(p => p.x).sort((a, b) => a - b), a = row(-1), b = row(1); assert.equal(a.length, 16); a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < .01));
  for (const p of plan.ports.filter(p => /^C-counter/.test(p.id))) assert.ok(deckZ('B', p.x) - p.z > .2 + COUNTER_LIGHTS.w / 2 - .2, `the light at ${p.x} cuts the deck`);
});

test('flags stream one way, are held at the hoist and keep their size (16, 18)', () => {
  for (const [id, F] of [['flags/ensign', ENSIGN], ['flags/house-flag', PENNANT], ['flags/fore-flag', {fly: 2.5}]]) { const P = corners(id), at = P.reduce((m, p) => p[0] > m[0] ? p : m); for (const p of P) assert.ok(p[0] <= at[0] + .01); assert.ok(at[0] - Math.min(...P.map(p => p[0])) > F.fly * .5, id); }
  const c = cloth({head: [0, 0, 10], down: [0, 0, -1], hoist: 1.8, fly: 3.6, droop: .84}); let l = 0, q = c.at(0, .5); for (let i = 1; i <= 400; i++) { const p = c.at(3.6 * i / 400, .5); l += Math.hypot(...p.map((v, k) => v - q[k])); q = p; } assert.ok(Math.abs(l - 3.6) < .02, `the fly is ${l.toFixed(2)} long`);
});

test('the notice hangs on the rail to port and its words stay on the board (33)', () => {
  // Taken in at sunset: the page skips this region at night (build.mjs, BYDAY). The board stays.
  for (const id of ['flags/ensign', 'flags/house-flag', 'flags/fore-flag']) assert.equal(s.byId.get(id).region, 'out-by-day'); assert.equal(s.byId.get('flags/notice').region, 'out-flags');
  const P = corners('flags/notice'); assert.ok(Math.min(...P.map(p => p[1])) > 1.2 && Math.max(...P.map(p => p[1])) < 2.5);
  // The head of the shell was raised once and hid the last line.
  assert.ok(Math.min(...P.map(p => p[2])) > head(-8.8) - .06, 'the board stands behind the plate');
  for (const [t, size, v, wide] of NOTICE.text) assert.ok(wide < NOTICE.w - .04 && v > .02 && v + size < NOTICE.h - .02, `${t} runs over the board`);
  for (let i = 1; i < NOTICE.text.length; i++) assert.ok(NOTICE.text[i][2] + NOTICE.text[i][1] < NOTICE.text[i - 1][2], 'two lines run into each other');
});

test('no funnel shows its lining through its plates (53)', () => {
  // The lining lies on the same corners as the shell and inside it, all the way round.
  const outer = lining(0, 0), inner = lining(-.02, 0); assert.equal(outer.length, inner.length);
  outer.forEach((p, i) => { const q = inner[i]; assert.ok(Math.hypot(p[0], p[1]) - Math.hypot(q[0], q[1]) > .012, `corner ${i}`); });
});

test('the bent pipes on the funnels are as thick as in the photographs (21, 30)', () => {
  // Leg to leg 1.05 and .62; each stouter than the .03 they had.
  assert.ok(Math.abs(2 * TALL.half + (TALL.r[0] + TALL.r[1]) / 2 - 1.04) < .08); assert.ok(SHORT.half < TALL.half); for (const r of [...TALL.r, ...SHORT.r]) assert.ok(r >= .04);
  // Open between the two pipes, legs and crown: the black arc in st0394 and st0395. They touched (30).
  for (const {half, r: [a, b], inner, under} of [TALL, SHORT]) { assert.ok(half - inner - a - b > .05, 'the legs touch'); assert.ok(under - a - b > .07, 'the crowns touch'); }
});
