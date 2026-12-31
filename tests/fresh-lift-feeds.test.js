// The current of the lift engines (crew/tools/lift-cables.mjs): each passenger lift hangs by an unbroken line on the
// feeder board, by a switch and fuse box, and the cable ends in the box of its controller. The goods lifts have no
// feed yet; they are named here, and the list may only get shorter.
import test from 'node:test';
import assert from 'node:assert/strict';
import {IDS, lift} from '../fresh/ship/hoist/numbers.mjs';
import {FEED} from '../fresh/ship/hoist/rest.mjs';
import {entries, lineOf} from '../fresh/ship/networks.mjs';
import {plan} from '../fresh/ship/plan.mjs';
import {LIFT_HOUSE} from '../fresh/ship/house-plan.mjs';
import {resolve} from '../fresh/ship/systems.mjs';

const all = entries(), byId = new Map(all.map(e => [e.id, e])), list = v => v == null ? [] : [v].flat(), OWED = ['stores', 'restaurant', 'engineers', 'officers', 'mail'];
// Where the conduit of a lift waits, in the ship.
const feedAt = id => { const q = lift(id), f = FEED(q), [x, y, z, t] = q.place, c = Math.cos(t), n = Math.sin(t); return [x + f[0] * c - f[1] * n, y + f[0] * n + f[1] * c, z + f[2]]; };

test('every lift has its feed but those that are named as owed', () => assert.deepEqual(IDS.filter(id => !byId.has('el/lift/' + id)), OWED));

test('from the feeder board to the controller, by a master box and a box with switch and fuses', () => {
  for (const id of IDS.filter(id => !OWED.includes(id))) {
    const way = []; for (let e = byId.get('el/lift/' + id); e; e = byId.get(list(e.from)[0])) { assert.ok(!way.includes(e.id), e.id); way.push(e.id); }
    assert.ok(way.some(i => /^el\/box\/lift/.test(i)) && way.some(i => /^el\/master\//.test(i)) && way.some(i => /^el\/(board|dynamo)/.test(i)), `${id}: ${way.join(' < ')}`);
    const end = byId.get(way[1]).path.at(-1), at = feedAt(id); assert.ok(Math.hypot(...end.map((v, k) => v - at[k])) < .01, `${id}: the cable ends at ${end}, the box is at ${at.map(v => v.toFixed(3))}`);
  }
});

test('no feeder or master box gives more than it has', () => {
  for (const id of ['el/box/lifts-first', 'el/box/lift-second']) { const b = byId.get(id), out = all.filter(e => /^el\/lift\//.test(e.id) && list(byId.get(list(e.from)[0]).from)[0] === id); assert.equal(b.amps, out.reduce((s, e) => s + e.amps, 0), id);
    const m = byId.get(list(byId.get(list(b.from)[0]).from)[0]), given = m.amps + all.filter(e => /^el\/feeder\/cable\//.test(e.id) && list(e.from).includes(m.id)).reduce((s, e) => s + (e.amps ?? 0), 0); assert.ok(given <= list(m.from).length * 520, `${m.id}: ${given} A`); }
});

// The first box hung on the oak of the lift lobby, and a cable stood free in the second-class entrance (#3707).
const inBox = (p, lo, hi) => p.every((v, k) => v >= lo[k] && v <= hi[k]), points = e => lineOf(e.id).line.flatMap((b, i, L) => { if (!i) return [b]; const a = L[i - 1], n = Math.ceil(Math.hypot(...b.map((v, k) => v - a[k])) / .05); return Array.from({length: n}, (_, k) => a.map((v, j) => v + (b[j] - v) * (k + 1) / n)); });
const SHAFT = Object.fromEntries(plan.lifts.map(l => [l.id, l])), GEAR = {first: [[165.96, -3.03, 28.4], [170, 3.03, 31.06]], second: [[LIFT_HOUSE.a, -LIFT_HOUSE.half, 31], [LIFT_HOUSE.b, LIFT_HOUSE.half, 31.06 + LIFT_HOUSE.h]]};
const OF = [['first', 'el/box/lifts-first', 'el/feeder/cable/lifts-first', ['first-0', 'first-1', 'first-2'], 16.8 /* the head of E */], ['second', 'el/box/lift-second', 'el/feeder/cable/lift-second', ['second'], 11.25 /* the deck F */]];
test('box and last cables stand with the engines, and over the working decks the feeder is nowhere but in the shaft', () => {
  for (const [k, box, feeder, ids, over] of OF) { const [lo, hi] = GEAR[k], s = SHAFT[k];
    for (const p of [byId.get(box).at, ...ids.flatMap(id => points(byId.get('el/deck/cable/lift-' + id)))]) assert.ok(inBox(p, lo, hi), `${box}: ${p} is not with the engines`);
    for (const p of points(byId.get(feeder))) if (p[2] > over) assert.ok(inBox(p, lo, hi) || inBox(p, [s.a, s.l, 0], [s.b, s.h, hi[2]]), `${feeder}: in sight at ${p.map(v => v.toFixed(2))}`); }
});
test('in the shaft it keeps clear of car and balance weight on their whole way', () => {
  for (const [, , feeder, ids] of OF) { const e = byId.get(feeder); let met = 0; for (const id of ids) { const q = lift(id), [x, y, z, t] = q.place, c = Math.cos(t), n = Math.sin(t);
    for (const p of points(e)) { const u = (p[0] - x) * c + (p[1] - y) * n, v = -(p[0] - x) * n + (p[1] - y) * c, h = p[2] - z; if (Math.abs(u) > 1.4 || Math.abs(v) > 1.4) continue;
      const gap = (cu, cv, l, b) => Math.hypot(Math.max(0, Math.abs(u - cu) - l / 2), Math.max(0, Math.abs(v - cv) - b / 2)) - e.size / 2;
      if (h > q.floor && h < q.high + q.car.high) { met++; assert.ok(gap(q.car.cu, q.car.cv, q.car.long, q.car.broad) > .05, `${feeder} at the car of ${id}: ${p}`); }
      if (h < q.wTop) assert.ok(gap(q.w, q.vw, q.weight[0], q.weight[1]) > .05, `${feeder} at the weight of ${id}: ${p}`); } } assert.ok(met > 100, `${feeder}: ${met}`); }
});

test('their cables have no fault',() => { const mine = new Set(all.filter(e => e.laid === 'lifts').map(e => e.id)); assert.ok(mine.size >= 12); assert.deepEqual(resolve(all).faults.filter(t => mine.has(t.split(': ')[0])), []); });
