// The laying of runs among bare steel (fresh/ship/lay.mjs) and the parts that hold it
// (bare-kit.mjs). Numbers of RMG 20506 come from its solved camera, 1.9 dots.
import test from 'node:test';
import assert from 'node:assert/strict';
import {athwart, foreAndAft, riser, faults, steelUnder, overPlate, RULE} from '../fresh/ship/lay.mjs';
import {pieces, proof} from '../fresh/crew/tools/saloon-pieces.mjs';

const near = (a, b, e, what) => assert.ok(Math.abs(a - b) <= e, `${what}: ${a.toFixed(3)} for ${b}, more than ${e} off`);

test('the lagged pipe of RMG 20506 comes out where the print has it', () => {
  const r = athwart({deck: 'E', d: .083, x: 135.0, from: -4.0, to: -9.4}); assert.deepEqual(r.faults, []);
  near(r.path[0][0], 135.0, .06, 'bay'); near(r.over[0].at[2], 13.465, .03, 'height over the girder'); assert.ok(r.over[0].air >= RULE.over - 1e-9);
  assert.equal(r.holds.length, 2); near(Math.abs(r.holds[1].at[1] - r.holds[0].at[1]), 2.67, .1, 'from strap to strap');
});
test('a pipe laid by the rules meets no steel, on three decks', () => {
  for (const [deck, x, from, to] of [['E', 135, -1, -12], ['E', 122, 1, 12], ['C', 13.6, -1, -8], ['D', 100, 1, 10]]) for (const d of [.04, .083, .114]) {
    const r = athwart({deck, d, x, from, to}); assert.deepEqual(r.faults, [], `${deck} ${d}`); assert.ok(r.over.length, `${deck}: crosses a girder`); assert.deepEqual(faults(r, deck), [], `${deck} ${d}`);
    assert.ok(r.path[0][2] > r.path[1][2], 'it falls on its way');
  }
  const r = foreAndAft({deck: 'E', d: .085, girder: -9.1, from: 134, to: 147}); assert.deepEqual(r.faults, []); assert.deepEqual(faults(r, 'E'), []);
});
test('what cannot fit is said, not squeezed in', () => {
  assert.match(athwart({deck: 'E', d: .24, x: 135, from: -1, to: -12}).faults.join(), /does not fit/);
  assert.match(athwart({deck: 'E', d: .083, x: 135, from: 12, to: -12, fall: .02}).faults.join(), /too high/);
  assert.match(foreAndAft({deck: 'E', d: .2, girder: -9.1, beside: .05, from: 134, to: 147}).faults.join(), /web/);
  assert.match(riser({side: -1, d: .3, x: 146.6, z0: 11.3, z1: 13.3}).faults.join(), /in front of the frames/);
});
test('a pipe through the web of the girder is found', () => {
  const bad = faults({path: [[135, -8, 13.42], [135, -10, 13.41]], size: .083}, 'E'); assert.equal(bad.length, 1); assert.equal(bad[0].what, 'girder');
});
test('a riser stands within the depth of the frames, clear of both', () => {
  const r = riser({side: -1, d: .10, x: 146.6, z0: 11.3, z1: 13.3}); assert.deepEqual(r.faults, []);
  for (const [x, y] of r.path) { near(x, 146.6, .2, 'bay'); assert.ok(14.021 + y - .05 > 0 && 14.021 + y + .05 < .254 + .02, `stands ${(14.021 + y).toFixed(3)} from the plating`); }
});
test('the saloon of RMG 20506 stands up piece by piece: beam, girder, post, deck', () => {
  const P = pieces(); assert.deepEqual(proof(P), []);
  assert.match(proof(P.filter(p => p.what !== 'tongue')).join(), /not there/);
  assert.match(proof(P.map(p => p.id === 'strap/-5.37' ? {...p, on: []} : p)).join(), /strap\/-5.37 hangs on nothing/);
});
test('the plate over a girder leaves room beside it in every bay', () => {
  // A beam that an opening cuts in two stands twice in the list, at one station.
  const B = steelUnder('E').beams.filter((b, i, A) => !i || b.x - A[i - 1].x > .1); assert.ok(B.length > 100); for (let i = 1; i < B.length; i++) { const p = overPlate(B[i - 1], B[i]); assert.ok(p.z1 > p.z0); assert.ok(p.b > B[i - 1].x && p.b < B[i].aft); }
});
