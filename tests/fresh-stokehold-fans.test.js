// The twelve stokehold fans in their six rooms on F, by The Shipbuilder 1911, p. 49, Figs 44, 49 and 50, and Plate VI.
//
//   node --test tests/fresh-stokehold-fans.test.js        FRESH_RUNS=<folder> for the lists of a copy
//
// They stand as soon as the list has their mouths at the middle line (PAIRED in ship/rooms/stokehold-room.mjs);
// on an older list only the rooms and the machines themselves are asked.
import test from 'node:test';
import assert from 'node:assert/strict';
import {listOf} from '../fresh/ship/networks.mjs';
import {plan, deckZ} from '../fresh/ship/plan.mjs';
import {MOUTH, PAIRS, PAIRED, clearSymbols, controllers, openOf, openShafts, pairOf} from '../fresh/ship/rooms/stokehold-room.mjs';
import fans, {SIZES} from '../fresh/ship/props/stokehold-fans.mjs';

const air = listOf('ventilation'), near = (a, b, by, what) => assert.ok(Math.hypot(...a.map((v, i) => v - b[i])) <= by, `${what}: ${a.map(v => v.toFixed(3))} and ${b.map(v => v.toFixed(3))}`);
const roomAt = x => plan.houses.F.rooms.find(r => /fan-room/.test(r.id) && x > r.a && x < r.b);

test('twelve fans: eight of 55 in, two of 50, two of 40', () => {
  const count = {}; for (const p of PAIRS) count[p.size] = (count[p.size] ?? 0) + 2;
  assert.deepEqual(count, {40: 2, 50: 2, 55: 8});
  for (const [inches, S] of Object.entries(SIZES)) assert.ok(Math.abs(S.wheel * 2 - inches * .0254) < .02, `${inches} in wheel is ${S.wheel * 2}`);
});

test('every pair stands inside its room, casing, motors and controllers', () => {
  for (const {n, x, way, size} of PAIRS) {
    const P = SIZES[size], room = roomAt(x); assert.ok(room, `no fan room at ${x}`);
    const ends = [x - way * P.half, x + way * (P.half + 1.02 * P.m)]; for (const v of ends) assert.ok(v > room.a - .001 && v < room.b + .001, `pair ${n}: ${v.toFixed(3)} is outside ${room.a} to ${room.b}`);
    assert.ok(P.c[0] + P.R <= Math.min(-room.lo, room.hi) + .7, `pair ${n} is broader than its room`);
  }
});

test('each wheel sits on the shaft of its motor, and stops after the order of that night', () => {
  const w = fans.works({size: 55, stop: 900}); assert.ok(w.parts.port && w.parts.starboard && w.parts.flap);
  assert.deepEqual(w.parts.port.at, [0, SIZES[55].s[0], SIZES[55].s[1]]); assert.deepEqual(w.parts.starboard.at, [0, -SIZES[55].s[0], SIZES[55].s[1]]);
});

test('the trunk begins in the mouth of the fan, and the fan draws at its eye', {skip: !PAIRED && 'the pairs are not in this list yet'}, () => {
  for (const {n, x, way, size} of PAIRS) for (const [s, q] of [['p', 1], ['s', -1]]) {
    const P = SIZES[size], f = air.get(`air/fan/stoke-${n}/${s}`), F = f.joints.out[2] - .02;
    assert.ok(Math.abs(F - deckZ('F', x, 0)) < .03, `fan ${n} stands ${(F - deckZ('F', x, 0)).toFixed(3)} over the deck`);
    near(f.joints.out, [x, q * (P.out + .012) / 2, F + .02], .002, `mouth ${n}${s}`);
    near(f.joints.in, [x - way * (P.half + .08), q * P.s[0], F + P.s[1]], .002, `eye ${n}${s}`);
    const run = air.get(`air/duct/stoke-${n}/head/${s}`) ?? air.get(`air/duct/stoke-${n}/cross/${s}`); near(run.path[0], f.joints.out, .001, `trunk ${n}${s}`);
    const hole = run.through.find(t => t.what === 'deck F')?.hole; assert.ok(hole, `no opening in F under fan ${n}${s}`);
    assert.ok(hole[0][0] <= x - openOf(pairOf(n)) && hole[0][1] >= x + openOf(pairOf(n)) && hole[1][0] <= -P.out && hole[1][1] >= P.out, `the opening under pair ${n} is smaller than its trunks`);
  }
});

test('no simplified fan is left where a real one stands, nor where no source shows one', () => {
  clearSymbols(plan); const left = d => plan.houses[d].items.filter(i => /\/(ventilator|apparatus)-\d+$/.test(i.id)).map(i => i.id);
  assert.deepEqual(left('C').filter(i => /restaurant-fan|fan-fore/.test(i)), []);
  assert.ok(!left('F').includes('F/f-third-no3-port-ae/ventilator-2'));
  if (PAIRED) assert.deepEqual(left('F').filter(i => /fan-room/.test(i)), []);
  for (const keep of ['F/f-hot-air/apparatus-2']) assert.ok(left('F').includes(keep), `${keep} is not a fan and stays`);
});

// Until 25 December a closed wall stood here, with a stub of the shaft through it: the fans of five rooms drew from nothing.
test('rooms 2 to 6 are open to their air shaft, over a plate of .42', () => {
  openShafts(plan, deckZ); openShafts(plan, deckZ); // asked twice, cut once
  for (const [n, x] of Object.entries(MOUTH.wall)) {
    const open = plan.houses.F.walls.filter(w => /fan-room/.test(w.room) && w.opening && Math.abs(w.p[0] - x) < .02 && Math.abs(w.q[0] - x) < .02 && Math.abs(w.p[1] + w.q[1]) < .01);
    assert.equal(open.length, 1, `room ${n}`); const {sill, height} = open[0].opening, width = Math.abs(w0(open[0]));
    assert.equal(sill, MOUTH.sill); assert.ok(width > 3.3 && height > 1.9, `the mouth of room ${n} is ${width.toFixed(2)} by ${height}`);
    assert.ok(sill + height < deckZ('E', x, 0) - deckZ('F', x, 0), `the mouth of room ${n} goes through E`);
  }
});
const w0 = w => w.q[1] - w.p[1];

test('a man can stand before every controller', () => {
  for (const {n, x, way, size} of PAIRS) {
    const P = SIZES[size], room = roomAt(x), wall = way > 0 ? room.b : room.a, set = controllers(P, Math.abs(wall - x)); assert.equal(set.length, 2);
    for (const c of set) { const X = x + way * c.at[0]; assert.ok(X > room.a + .2 && X < room.b - .2, `controller of pair ${n} at ${X.toFixed(2)} is in the wall`); }
    assert.ok(Math.abs(set[0].at[1] - set[1].at[1]) >= 1.2, `the controllers of pair ${n} are ${Math.abs(set[0].at[1] - set[1].at[1]).toFixed(2)} apart`);
  }
});
