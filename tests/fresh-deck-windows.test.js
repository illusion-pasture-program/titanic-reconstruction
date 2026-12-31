// Windows and doors to the open decks at arm's length: briefs/decks-close.md, faults 3, 6,
// 7, 14, 17 and 19. Sizes are those read from Titanic's photographs; see the heads of the props.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import '../fresh/ship/front.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {plan, deckZ, roomOf} from '../fresh/ship/plan.mjs';
import {readings} from '../fresh/ship/readings.mjs';
import {resize, VERANDA, PLATE, LOUNGE} from '../fresh/ship/house-plan.mjs';
import {SILL as SALOON} from '../fresh/ship/rooms/lounge-saloon.mjs';
import {SILL as READING} from '../fresh/ship/rooms/lounge-reading.mjs';
import {officers, french, moving, OFFICER_FOOT, FRENCH_FOOT} from '../fresh/ship/props/_deck-window.mjs';
import {ROWS} from '../fresh/ship/houses.mjs';
import {DOORS} from '../fresh/ship/props/deck-door.mjs';
import deckWindows, {officerWindows, frenchWindows, FRONT_POSE} from '../fresh/ship/trades/deck-windows.mjs';

const s = new Ship(); s.props = await loadProps();
for (const id of ['deck/boat', 'deck/A']) s.part({id, parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'});
deckWindows(s);
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} for ${b}`);
const own = id => { const p = s.byId.get(id), out = []; for (let i = p.from; i < p.to; i++) out.push(s.pos.slice(s.idx[i] * 3, s.idx[i] * 3 + 3)); return out; };

test('every officers’ window stands at the height of st0403, hinged forward on both sides (3)', () => {
  const list = officerWindows(); assert.equal(list.length, 29); assert.equal(list.filter(w => w.side < 0).length, 13);
  // By the camera of crew/photos/officers-starboard and by that of officers-port alike.
  near(OFFICER_FOOT, 1.11, .015, 'foot'); near(OFFICER_FOOT + officers(1).h, 2.095, .015, 'head');
  const port = list.filter(w => w.side > 0 && w.x > 186).map(w => w.x).sort((a, b) => a - b); assert.ok(port.some((x, i) => i && Math.abs(x - port[i - 1] - 1.70) < .02), `the pair to port: ${port}`);
  for (const w of list) assert.equal(w.name, w.side > 0 ? 'deck-window-officers-port' : Math.abs(w.x - 183.46) < .1 ? 'deck-window-fixed' : 'deck-window-officers');
  assert.equal(list.filter(w => w.name === 'deck-window-fixed').length, 1);
});

test('the French windows of A are another make: broader, no lug, the ten of the front ajar (17)', () => {
  const list = frenchWindows(), front = list.filter(w => w.face === 'fore'); assert.equal(front.length, 10); assert.equal(list.length, 38);
  assert.ok(french(1).w > officers(1).w + .04 && !french(1).tab && officers(1).tab); near(FRENCH_FOOT, 1.267, .015, 'foot'); near(FRENCH_FOOT + french(1).h, 2.405, .02, 'head');
  // Sash and upper light hang from the same side: the free edge of both stands off alike (st0339).
  const {sash, flap} = moving(french(1)); assert.deepEqual([flap.axis, flap.at], [sash.axis, sash.at], 'the upper light hangs from its head'); assert.notDeepEqual(moving(officers(1)).flap.axis, moving(officers(1)).sash.axis);
  front.sort((a, b) => a.y - b.y).forEach((w, i) => assert.deepEqual([w.sash, w.flap], FRONT_POSE[i])); assert.ok(front.every(w => w.sash >= 5 && w.sash <= 15));
  for (const w of list) if (w.face !== 'fore') assert.equal(w.sash + w.flap, 0);
});

test('the flange covers the hole in the plate, and the hole clears the glass', () => {
  for (const [c, foot, kind, d] of [[officers(1), OFFICER_FOOT, 'officers', 'boat'], [french(1), FRENCH_FOOT, 'french', 'A']]) {
    const holes = readings[d].walls.filter(w => w.opening?.fitted === kind); assert.ok(holes.length >= 29);
    for (const {opening: o} of holes) {
      const w = (o.end - o.start) / 2; assert.ok(w < c.w / 2 - .015 && w > c.sash.hw - .022, `hole ${2 * w}`);
      assert.ok(o.sill > foot + .01 && o.sill < foot + c.sash.z0 + .022 && o.sill + o.height < foot + c.h - .015 && o.sill + o.height > foot + c.flap.z1 - .018);
    }
    // The room has the same opening as the plate.
    for (const {opening: o} of holes) assert.ok(plan.houses[d].walls.some(w => w.opening?.fitted === kind && w.opening.start === o.start && w.opening.sill === o.sill), `the plan has no opening at ${o.start}`);
  }
});

test('a window of the lounge is one opening, inside and outside, and a board lies between it and the dado', () => {
  const of = room => plan.houses.A.walls.filter(w => w.room === room && w.opening?.type === 'window' && Math.max(Math.abs(w.p[1]), Math.abs(w.q[1])) > 8), L = of('a-lounge'); assert.ok(L.length >= 8);
  for (const w of L) { near(w.opening.sill, 1.075, .01, 'foot, st0399'); near(w.opening.sill + w.opening.height, 2.76, .03, 'head, st0399'); }
  // As many to port as to starboard, and the slanting ones narrower (Fig. 80).
  assert.equal(L.filter(w => w.p[1] > 0).length * 2, L.length); const wide = w => Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]), slant = w => Math.min(Math.abs(w.p[0] - w.q[0]), Math.abs(w.p[1] - w.q[1])) > .05;
  assert.ok(L.some(slant) && L.some(w => !slant(w))); for (const w of L) near(wide(w), slant(w) ? LOUNGE.slant : LOUNGE.w, .012, 'breadth');
  // The room sees the same hole as the deck.
  const got = roomOf('a-lounge').walls.flatMap(w => w.openings).filter(o => o.type === 'window'); assert.ok(got.length); for (const o of got) near(o.lo, LOUNGE.sill, .001, 'the hole of the room');
  near(SALOON, .83, .031, 'dado: .80 in Fig. 79, .83 to .86 at Alnwick'); assert.ok(LOUNGE.sill - SALOON > .15); assert.ok(LOUNGE.bar > 2.37 && LOUNGE.bar < 2.43);
  // In the reading room the window stands on the dado (Fig. 81).
  const R = of('a-reading'); assert.ok(R.length); for (const w of R) assert.ok(w.opening.sill >= READING && w.opening.sill - READING < .06, `${w.opening.sill} over ${READING}`);
});

test('what the build loads before the ship makes no room before the plan is mended', () => {
  const at = f => new URL(`../fresh/${f}`, import.meta.url).href, code = `await import('${at('within.mjs')}'); await import('${at('ship/house-plan.mjs')}'); const {roomOf} = await import('${at('ship/plan.mjs')}'); console.log(Math.min(...roomOf('a-lounge').walls.flatMap(w => w.openings).filter(o => o.type === 'window').map(o => o.lo)))`;
  near(+execFileSync(process.execPath, ['--input-type=module', '-e', code], {encoding: 'utf8', env: {...process.env, NODE_TEST_CONTEXT: undefined}}), LOUNGE.sill, .001, 'foot of the hole');
});

test('arched windows of the after houses: two lights by the engine skylight, three rows elsewhere', () => {
  const W = plan.houses.boat.walls.filter(w => w.opening?.arched && w.opening.housed && w.room !== 'gymnasium'), two = W.filter(w => w.opening.panes === 'two');
  assert.equal(two.length, 2); assert.equal(two[0].p[1] * two[1].p[1] < 0, true); for (const w of two) { near(w.p[0], 94.172, .001, 'after wall'); near(w.opening.sill + w.opening.height - 1.95, .30, .03, 'crown over the lamp, st0393 and st0394'); }
  const mid = k => { const w = two.find(w => w.p[1] * k > 0); return Math.abs(w.p[1] + w.q[1]) / 2; }; near(5.71 - mid(-1), .98, .08, 'lamp to window, starboard'); near(5.71 - mid(1), 1.54, .08, 'lamp to window, port'); assert.ok(W.length > two.length + 4); assert.equal(ROWS, 3);
});

test('the iron doors by funnel 4: hand plate aft at the sides and to port in the after wall (2331)', () => {
  const D = plan.houses.boat.walls.filter(w => w.opening?.type === 'door' && w.opening.leaf === 'steel' && w.p[0] > 71 && w.p[0] < 85.4 && w.q[0] < 85.4);
  const side = D.filter(w => Math.abs(w.p[1] - w.q[1]) < .01), aft = D.filter(w => Math.abs(w.p[0] - w.q[0]) < .01 && w.room === 'games-store');
  assert.ok(side.some(w => w.p[1] < 0) && side.some(w => w.p[1] > 0)); for (const w of side) assert.equal(w.opening.hand, 'aft');
  assert.equal(aft.length, 1); assert.equal(aft[0].opening.hand, 'port'); assert.equal(aft[0].opening.grille, 'small'); near((aft[0].p[1] + aft[0].q[1]) / 2, .45, .01, 'middle');
});

test('moving an opening leaves no gap in its wall', () => {
  const W = [{p: [0, 1], q: [2, 1]}, {p: [2, 1], q: [3, 1], opening: {start: 2, end: 3}}, {p: [3, 1], q: [5, 1]}]; resize(W, W[1], 0, 2.2, 2.9);
  assert.deepEqual(W.map(w => [w.p[0], w.q[0]]), [[0, 2.2], [2.2, 2.9], [2.9, 5]]);
  for (const [d, k, at, a, b] of [['boat', 0, 6.79, 166.1, 194], ['A', 1, 199.313, -7.9, 7.9]]) for (const side of k ? [1] : [-1, 1]) {
    const runs = plan.houses[d].walls.filter(w => Math.abs(w.p[1 - k] - at * side) < .002 && Math.abs(w.q[1 - k] - at * side) < .002).map(w => [Math.min(w.p[k], w.q[k]), Math.max(w.p[k], w.q[k])]).sort((p, q) => p[0] - q[0]);
    let to = a; for (const [u, v] of runs) { if (u > b) break; assert.ok(u < to + .012, `a gap in the wall of ${d} at ${to}`); to = Math.max(to, v); }
  }
});

test('the officers’ door is .68 broad on a coaming, its light at 1.63, as one plane in st0403 has it (14)', () => {
  const D = DOORS.officers; near(D.w, .68, .02, 'leaf'); near(D.foot + D.h, 1.925, .02, 'head'); near(D.foot + D.light[0], 1.627, .02, 'light'); near(D.foot + D.knob[1], .888, .02, 'knob');
  for (const side of [-1, 1]) { const o = readings.boat.walls.find(w => w.opening?.leafed && Math.sign(w.p[1]) === side).opening; near(o.end - o.start, D.w + .014 + 2 * .048, .005, 'opening: leaf and frame'); near(o.end, side < 0 ? 180.294 : 179.439, .001, 'forward jamb'); }
  // One stands open, the other can be opened by whoever walks there; the gymnasium's stands open.
  assert.equal(s.leaves.length, 2); assert.ok(s.leaves.some(l => l.a[1] > 6 && l.a[0] > 178) && s.leaves.some(l => l.a[0] < 53.2));
});

test('the gymnasium has three rows of lights inside and outside, seven windows and an open door (6, 14)', () => {
  assert.equal(plan.houses.boat.walls.filter(w => w.room === 'gymnasium' && w.opening?.arched).length, 7);
  const doors = roomOf('gymnasium').walls.flatMap(w => w.openings).filter(o => o.type === 'door'); assert.equal(doors.filter(o => o.leafed).length, 1); near(doors.find(o => o.leafed).hi, 2.17, .01, 'head');
  const hole = plan.houses.boat.walls.find(w => w.room === 'gymnasium' && w.opening?.leafed).opening; near(hole.start, 154.26, .001, 'after jamb'); near(hole.end, 155.04, .001, 'forward jamb');
});

test('the after wall of A: door between two pairs of screens, each pair in one frame (7)', () => {
  // The knob on the inner face reaches farthest in.
  const P = own('deck-windows/a-end'); assert.ok(P.every(p => p[0] < 53.161 + .04), 'something stands inside the wall');
  near(DOORS.after.foot + DOORS.after.h, 2.07, .01, 'head of the door');
  for (const w of plan.houses.A.walls) if (w.opening && Math.abs(w.p[0] - 53.161) < .01 && Math.abs(w.q[0] - 53.161) < .01) assert.ok(w.opening.housed, 'cabins draws there too');
});

test('an arched window looks forward into the recess on both sides, at the edge and heights of st0399', () => {
  for (const k of [-1, 1]) { const w = plan.houses.A.walls.filter(w => w.opening && Math.abs(w.p[0] - 95.07) < .01 && Math.abs(w.q[0] - 95.07) < .01 && w.p[1] * k > 6); assert.equal(w.length, 1); near(Math.max(...[w[0].opening.start, w[0].opening.end].map(Math.abs)), 7.06, .01, 'outer edge'); near(w[0].opening.sill, .87, .001, 'foot'); near(w[0].opening.sill + w[0].opening.height, 2.30, .001, 'crown'); }
  // The boards that close the square hole of the lining (the window itself is a placed object).
  const P = own('deck-windows/recess'), z = P.map(p => p[2] - deckZ('A', 95.07)); near(Math.max(...z), 2.30, .005, 'crown'); assert.ok(P.every(p => p[0] > 95.06 && p[0] < 95.15));
});

test('the veranda doorway lies beside the locker, clear of it, with round corners, both sides (19)', () => {
  for (const [id, k] of [['a-palm-starboard', -1], ['a-palm-port', 1]]) {
    const w = plan.houses.A.walls.filter(w => w.room === id && w.opening?.leafed); assert.equal(w.length, 1); const o = w[0].opening, y = [o.start, o.end].map(Math.abs).sort((a, b) => a - b);
    near(y[0], 5.05, .01, 'inner jamb'); near(y[1], 7.5, .01, 'outer jamb'); assert.ok(y[0] > 4.56 + .3); assert.equal(Math.sign(o.start), k);
    // A length of wall of its own between locker and doorway, or no plate is drawn there.
    assert.ok(plan.houses.A.walls.some(w => !w.opening && Math.abs(w.p[0] - VERANDA.x) < .02 && Math.abs(w.q[0] - VERANDA.x) < .02 && [w.p[1], w.q[1]].map(v => v * k).sort((a, b) => a - b).every((v, i) => Math.abs(v - [4.56, 5.05][i]) < .01)), 'a slot beside the locker');
  }
  const P = own('deck-windows/verandas'), z = deckZ('A', VERANDA.x), x = VERANDA.x - PLATE;
  // Nothing in the middle of the way but its coping: a person walks through.
  for (const p of P) if (Math.abs(Math.abs(p[1]) - VERANDA.y) < .7) assert.ok(p[2] > z + VERANDA.h - .1, `${p} stands in the way`);
  // Both halves show as much face to the deck: a corner turned inside out is a dark hole.
  for (const k of [-1, 1]) {
    const area = [0, 0]; for (let i = 0; i < P.length; i += 3) { const [a, b, c] = P.slice(i, i + 3); if (a[1] * k < 0 || [a, b, c].some(p => p[2] < z + VERANDA.h - VERANDA.r - .01)) continue; const n = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]); if (n < 0) area[Math.abs(a[1] + b[1] + c[1]) / 3 > VERANDA.y ? 1 : 0] -= n / 2; }
    assert.ok(area[0] > .1); near(area[0], area[1], .01, 'face of the two halves');
  }
  assert.ok(P.some(p => p[2] > z + 2.2) && P.every(p => Math.abs(p[0] - x) < .95));
});
