// Visible ceilings are the ship's own steel with a case round it: ship/overhead.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {over, footOver, flat, flatOf, casedDepth, caseIn, girderIn, lineOf, falsely, FALSE, CASE, GROUND} from '../fresh/ship/overhead.mjs';
import {deckZ, above, UNDER, RAISED, roomOf, inside} from '../fresh/ship/plan.mjs';
import {LOW, HIGH} from '../fresh/ship/rooms/lounge-saloon.mjs';
import {CEIL as READING} from '../fresh/ship/rooms/lounge-reading.mjs';
import {H as SALOON_H, GIRDER as SALOON_GIRDER} from '../fresh/ship/rooms/dining-walls.mjs';
import {crossAt} from '../fresh/ship/rooms/second-parts.mjs';
import {CEIL} from '../fresh/ship/joinery.mjs';
import {FRAMES, ROOF_UNDER, sectionUnder} from '../fresh/ship/steel.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {BEAMS} from '../fresh/ship/rooms/stairs-parts.mjs';
import drawStairs from '../fresh/ship/rooms/stairs.mjs';

const near = (a, b, e, what) => assert.ok(Math.abs(a - b) <= e, `${what}: ${a.toFixed(4)}, wanted ${b.toFixed(4)}`);
BEAMS.length = FALSE.length = 0; drawStairs(new Ship());
const drawn = BEAMS.slice(), named = FALSE.slice();
// The hall on the boat deck has a roof of its own, whose beams the list does not hold yet.
const HALLS = [['a-entrance', .146], ['b-first-entrance', .172], ['a-after-entrance', .168]].map(([id, deep]) => ({r: roomOf(id), deep}));
const hallOf = b => HALLS.find(h => { const x = (b.p[0] + b.q[0]) / 2, y = (b.p[1] + b.q[1]) / 2; return b.z > h.r.floor(x) + 2 && b.z < h.r.floor(x) + 3.2 && inside(h.r.ring, x, y); });

test('the height under a beam is the same from the rule and from the list of steel', () => {
  for (const [d, a, b] of [['A', 86, 170], ['B', 86, 170], ['C', 86, 170], ['D', 46, 172]]) {
    const B = over(d, a, b).beams; assert.ok(B.length > 40, `${B.length} beams over ${d}`);
    for (const m of B) near(m.foot - deckZ(d, m.x), footOver(d, m.x), .002, m.id);
  }
});

test('every white beam athwart the stair halls is a beam of the ship, and its case ends just under it', () => {
  let n = 0; const wrong = [];
  for (const b of drawn) {
    if (b.sort !== 'white' || Math.abs(b.p[0] - b.q[0]) > .001) continue; const h = hallOf(b); if (!h) continue; n++;
    const y = (b.p[1] + b.q[1]) / 2, m = over(h.r.d, b.p[0] - .02, b.p[0] + .02).beams;
    if (!m.length) { wrong.push(`${h.r.id} x ${b.p[0].toFixed(2)}: no beam there`); continue; }
    if (!m.some(q => q.y0 < y && q.y1 > y)) wrong.push(`${h.r.id} x ${b.p[0].toFixed(2)} y ${y.toFixed(2)}: the beam does not reach there`);
    const foot = b.z - b.t; if (Math.abs(m[0].foot - CASE - foot) > .003) wrong.push(`${h.r.id} x ${b.p[0].toFixed(2)}: case ends ${(m[0].foot - foot).toFixed(3)} under the steel`);
  }
  assert.ok(n > 40, `${n} beams`); assert.deepEqual([...new Set(wrong)], []);
});

test('what runs fore and aft in the halls is a girder of the ship or says why it is not', () => {
  const loose = [];
  for (const b of drawn) {
    if (b.path || Math.abs(b.p[1] - b.q[1]) > .001) continue; const h = hallOf(b); if (!h) continue; const y = b.p[1];
    let real = true; try { lineOf(h.r.d, y, Math.min(b.p[0], b.q[0]), Math.max(b.p[0], b.q[0]), .05); } catch { real = false; }
    if (!real && !named.some(f => f.at.d === h.r.d && f.at.ys.some(v => Math.abs(v - Math.abs(y)) < .15))) loose.push(`${h.r.id} y ${y.toFixed(2)}`);
  }
  assert.deepEqual([...new Set(loose)], []); for (const f of named) assert.ok(f.reason.length > 20, f.what);
});

test('one beam goes through all rooms at the same place', () => {
  // The same station in every room: what is drawn stands on numbered frames only.
  for (const b of drawn) if (b.sort === 'white' && Math.abs(b.p[0] - b.q[0]) < .001 && b.z > 17) assert.ok(FRAMES.some(f => Math.abs(f.x - b.p[0]) < .001), `x ${b.p[0]} is no frame`);
});

test('the lounge and the reading room end under the steel of their roof', () => {
  const at = id => flatOf(id) + GROUND, rule = id => { const r = roomOf(id), x = (r.box[0] + r.box[2]) / 2; return deckZ('boat', x) + RAISED - ROOF_UNDER - sectionUnder('roof', x).deep - r.floor(x); };
  for (const id of ['a-lounge', 'a-reading', 'a-smoke']) near(at(id), rule(id), .004, `${id}: the list and the height of the roof`);
  // No beam of the boat deck goes through these rooms, and the corners round the after dome are plain.
  const boat = over('A').beams; for (const [x, y] of [[124.4, 0], [124.4, 7], [137.2, 5], [70.4, 0], [80, 6], [91.4, 2.9]]) assert.ok(!boat.some(m => Math.abs(m.x - x) < .5 && m.y0 < y && m.y1 > y), `a boat-deck beam at x ${x}, y ${y}`);
  for (const [id, h] of [['a-lounge', LOW], ['a-reading', READING]]) assert.ok(h < at(id), `${id}: ceiling ${h}, foot of the beams ${at(id).toFixed(3)}`);
  assert.ok(HIGH > LOW, 'the middle field of the lounge is the higher one');
  // 11 ft 6 clear in the sale. It lay .023 above the feet of the beams until the roof was given its own
  // covering, planks and plate of .057. What is left holds lath and plaster.
  near(at('a-smoke') - CEIL, .020, .004, 'smoking room, plaster under the foot of the beams');
});

test('the cases of the second-class rooms follow plaster and girder', () => {
  for (const id of ['b-second-smoke', 'c-library']) {
    const r = roomOf(id), h = r.height - .004, y = over(r.d, r.box[0], r.box[2]).girders.find(g => g.y > 0).y;
    near(caseIn(id, h) - caseIn(id, h - .05), .05, 1e-9, id + ', beam');
    near(girderIn(id, y, h) - girderIn(id, y, h - .05), .05, 1e-9, id + ', girder');
    assert.ok(girderIn(id, y, h) > caseIn(id, h) + .05, `${id}: the girder hangs under the beams it carries`);
    assert.throws(() => caseIn(id, 2), /none to case/);
    assert.throws(() => girderIn(id, y + .5, h), /no girder/);
  }
  // 8 ft clear in the sale of Olympic, 1935: under the beams, as it comes out here.
  near(roomOf('b-second-smoke').height - .004 - caseIn('b-second-smoke', roomOf('b-second-smoke').height - .004), 2.438, .01, 'smoking room, clear under its beams');
});

test('the plaster of both saloons on D closes just under the beams', () => {
  // Two photographs solved together give 2.886 over the floor for the first-class saloon, .04 above ours.
  for (const id of ['d-dining', 'd-second']) near(flatOf(id) + GROUND, 2.846, .003, `${id}, foot of the lowest beam`);
  assert.ok(SALOON_H < flatOf('d-dining') + GROUND, 'no steel through the plaster'); near(SALOON_H, 2.886, .045, 'saloon, against the photographs');
  near(SALOON_GIRDER, 2.409, .019, 'girder of the saloon, against the photographs');
});

test('the short pieces between the beams stand midway between girder and wall', () => {
  // Outboard of the columns the rule gives 2.96 and 3.265. H1601 reads 3.00 and H1602 3.28; the .04 in the library is not explained.
  near(crossAt(3.14, 8.84) - 3.14, 2.96, .001, 'library'); near(crossAt(3.14, 9.45) - 3.14, 3.265, .001, 'smoking room');
  assert.equal(crossAt(-3.14, 8.84), -crossAt(3.14, 8.84));
});

test('when the plaster moves the case follows, and what cannot be says so', () => {
  const x = 158.19; near(casedDepth('A', x, .126) - casedDepth('A', x, .146), .02, 1e-9, 'plaster .02 lower, case .02 shallower');
  near(casedDepth('B', x, .126) - casedDepth('A', x, .126), sectionUnder('A', x).deep - sectionUnder('boat', x).deep, 1e-9, 'a deeper beam has a deeper case');
  near(flat('D', 130), deckZ(above('D'), 130) - deckZ('D', 130) - UNDER - .254 - GROUND, 1e-9, 'flat lining over D');
  near(flatOf('d-dining'), 2.811, .003, 'saloon');
  assert.throws(() => casedDepth('A', x, .30), /no beam left to case/);
  assert.throws(() => lineOf('D', 5.7, 113, 146), /no girder of the C deck/);
  near(lineOf('D', 3.2, 113, 146), 3.13, 1e-9, 'line of the saloon');
  assert.throws(() => falsely('a rib', '', {}), /needs its reason/);
});
