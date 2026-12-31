// The nine lifts by Waygood as machines (fresh/ship/hoist): the ratios are those of the wheels that are drawn, the
// ropes lie on their wheels and keep their length, the brake lets go before the motor turns, nothing meets anything
// on the whole way, and no piece of metal hangs free. Parts, sources and doubts: fresh/crew/props/hoist.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {IDS, ROPE, brakeAt, hoistWorks, lift} from '../fresh/ship/hoist/numbers.mjs';
import {joined, meshOf, passes, ropes, trip} from '../fresh/ship/hoist/check.mjs';

const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a}, not ${b}`);
const triangles = m => m.mesh.idx.length / 3;
const drawn = new Map(), near_ = async id => { if (!drawn.has(id)) drawn.set(id, await meshOf(id)); return drawn.get(id); };

test('five goods lifts and four passenger lifts', () => assert.deepEqual(IDS, ['stores', 'restaurant', 'engineers', 'officers', 'mail', 'first-0', 'first-1', 'first-2', 'second']));

test('worm and wheel: as many turns to one as the wheel has teeth, their axes as far apart as the teeth need', () => {
  for (const id of IDS) {
    const q = lift(id), {m} = q, w = hoistWorks({lift: id}), a = w.at(0), b = w.at(3); near(q.ratio, m.teeth / m.starts, 0, id);
    near(Math.abs((b.motor - a.motor) / (b.wheel - a.wheel)), m.teeth / m.starts, 1e-9, `${id}, turns of the worm to one of the wheel`);
    near(Math.abs(q.zw - q.D.z), m.teeth * m.module / 2 + m.rw, 1e-12, `${id}, distance of the axes`);
  }
});

test('speeds: 100 feet a minute at 500 turns for the passenger lifts, as printed', () => { for (const id of IDS.slice(5)) { assert.equal(lift(id).m.rpm, 500); near(lift(id).fpm, 100, 2, id); } });

test('ropes leave every wheel along the tangent and keep their length', () => {
  for (const id of IDS) {
    const r = ropes(id); near(r.stretch, 0, 1e-9, `${id}, change of length`); if (r.kink !== undefined) near(r.kink, 0, 1e-9, `${id}, kink at a wheel`);
    // On a drum the rope walks along its grooves: it may hang out of plumb by one in fifty, and two ropes never share a groove.
    if (r.lean !== undefined) { assert.ok(r.lean < .02, `${id} leans ${r.lean}`); assert.ok(r.apart > ROPE.d, `${id}, ropes ${r.apart} apart`); }
  }
});

test('one record moves all: motor, worm wheel, sheaves, car and weight agree, and the car arrives', () => {
  for (const id of IDS) { const t = trip(id); near(t.train, 0, 1e-6, `${id}, train`); near(t.car, 0, 1e-9, `${id}, car against weight`); near(t.pulleys, 0, 1e-9, `${id}, pulleys`); near(t.reaches, 0, 1e-9, `${id}, landing`); }
});

test('the brake is off whenever the motor turns, and on when the car stands', () => {
  for (const id of IDS) {
    const t = trip(id); assert.ok(t.open > .999, `${id} turns with the brake ${t.open} open`); near(t.shut, 0, 1e-9, `${id}, brake at the stop`);
    const w = hoistWorks({lift: id}), B = brakeAt(lift(id)), v = w.at(3); assert.ok(v['arm-a'] * v['arm-b'] < 0, `${id}: the arms open away from each other`); assert.ok(v.plunger > 0 && v.plunger <= B.stroke * 1.02, id); assert.ok(v.spring > 0, `${id}: the spring is stretched while the brake is off`);
  }
});

test('nothing meets anything on the whole way, closed and with the gear case open', async () => {
  for (const id of ['stores', 'mail', 'restaurant', 'engineers', 'officers', 'first-0', 'second']) assert.deepEqual(passes(await near_(id)), [], id);
  // The worm wheel is only drawn with the case open: closed, it could go through its case unseen.
  for (const id of ['stores', 'mail', 'restaurant', 'first-0']) assert.deepEqual(passes(await meshOf(id, 'near', {open: true})), [], `${id}, open`);
});

test('no piece of metal hangs free', async () => { for (const id of ['stores', 'restaurant', 'mail', 'first-0', 'second']) assert.deepEqual(joined(await near_(id), id).free, [], id); });

test('the check sees a piece that does hang free', async () => {
  const {mesh, works} = await near_('restaurant'), n = mesh.pos.length / 3, q = lift('restaurant'), at = [q.shaft[0] * .5, 0, q.D.z + 3];
  const more = {pos: [...mesh.pos, ...at, at[0] + .02, at[1], at[2], at[0], at[1] + .02, at[2], at[0], at[1], at[2] + .02], idx: [...mesh.idx, n, n + 1, n + 2, n, n + 1, n + 3, n, n + 2, n + 3, n + 1, n + 2, n + 3], leaf: [...mesh.leaf, 0, 0, 0, 0], mat: [...mesh.mat, 'nut', 'nut', 'nut', 'nut']};
  assert.equal(joined({mesh: more, works}, 'restaurant').free.length, 1);
});

test('the rods of the platform end at the balls of a post of the stair that stands there, clear of the platform', async () => {
  const [{plan, deckZ}, {pieces, SIZE}, {POST}] = await Promise.all(['plan', 'ways-rails', 'hoist/rest'].map(n => import(`../fresh/ship/${n}.mjs`))), q = lift('stores'), r = plan.runs.find(r => r.id === 'stores-d'), t = pieces(r).find(t => t.side === 'port');
  const x = q.place[0] - POST.v, y = q.place[1] + POST.u, n = Math.max(1, Math.round(Math.hypot(t.q[0] - t.p[0], t.q[1] - t.p[1]) / 1.25)), at = Array.from({length: n + 1}, (_, i) => [0, 1].map(k => t.p[k] + (t.q[k] - t.p[k]) * i / n));
  assert.ok(at.some(p => Math.hypot(p[0] - x, p[1] - y) < .01), `no post at ${x.toFixed(3)}, ${y.toFixed(3)}`); [SIZE.low, SIZE.high].forEach((h, i) => near(POST.balls[i], deckZ('D', x) + .004 + h - q.place[2], .01, 'ball'));
});

test('light enough: about 60,000 triangles near by, 1,500 far off', async () => {
  for (const id of ['stores', 'restaurant', 'mail', 'first-0', 'second']) { const a = triangles(await near_(id)), b = triangles(await meshOf(id, 'plain')), c = triangles(await meshOf(id, 'far')); assert.ok(a < 63000, `${id} near ${a}`); assert.ok(b < 22000, `${id} plain ${b}`); assert.ok(c <= 1500, `${id} far ${c}`); }
});
