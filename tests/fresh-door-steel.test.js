// No beam, girder, bracket or deep web stands in a hinged door: not in the leaf, not in the frame,
// not in the way of the leaf as it opens. fresh/crew/tools/door-steel.mjs; the owner, 25 December.
// By hand: node --max-old-space-size=14000 --test tests/fresh-door-steel.test.js      Draws the whole ship.
import test from 'node:test';
import assert from 'node:assert/strict';
import {drawnDoors, met, steel} from '../fresh/crew/tools/door-steel.mjs';
import {deckZ} from '../fresh/ship/plan.mjs';

const OVERHEAD = /beam|girder|bracket|knee|carling|trunk coaming|web|stringer|coal shoot|rail/, members = steel();
const tell = h => `${h.deck} ${h.at.map(v => v.toFixed(2)).join(' ')} ${h.by}: ${h.what} ${h.deep.toFixed(3)} in ${h.steel}`;
const box = (y, z0, z1, hung = 'a', o = {}) => ({by: 'try', a: [210.64, y, z0], b: [211.19, y, z0], z0, z1, t: .02, hung, frame: null, ...o});

test('the door of the owner is found as it was, and passes as it is', () => {
  const z = deckZ('orlop', 211.2), was = met([box(3.089, z + .02, z + 2.10), {...box(3.089, z + .02, z + 2.10, 'b'), a: [211.21, 3.089, z], b: [211.76, 3.089, z]}], members).filter(h => h.kind === 'beam');
  assert.ok(was.some(h => h.what === 'leaf' && h.steel === 'beam/G/90F-1'), 'a leaf 2.10 high runs into the beam and is not told');
  assert.deepEqual(met([box(3.089, z + .02, z + 1.93)], members).filter(h => h.kind === 'beam').map(tell), []);
});
test('a beam in the swing alone is found, on the side the leaf goes to and not on the other', () => {
  // A beam .4 beside the wall, its foot .1 under the head of the leaf.
  const m = [{id: 'try/beam', what: 'beam', path: [[209, 3.489, 9.6], [213, 3.489, 9.6]], side: [0, 1, 0], section: [[-.05, -.1, .05, .1]]}], d = box(3.089, 7.66, 9.6), way = k => [{d: 'orlop', at: [210.915, 3.089, 7.66], to: [0, k]}];
  assert.deepEqual(met([d], m, way(1)).map(h => h.what), ['swing']); assert.deepEqual(met([d], m, way(-1)), []);
  assert.equal(met([d], m, []).length, 1, 'where nobody knows the way both sides are asked');
});
test('a frame that is cut and a leaf that is not are told apart', () => {
  const m = [{id: 'try/beam', what: 'beam', path: [[210.9, 2, 9.7], [210.9, 4, 9.7]], side: [1, 0, 0], section: [[-.05, -.1, .05, .1]]}], d = box(3.089, 7.66, 9.58), at = [(d.a[0] + d.b[0]) / 2, 3.089, 8.66];
  const frame = {top: 9.65, foot: 7.66, box: {o: at, X: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], half: [.32, .06, .99], lo: [at[0] - .32, 3.029, 7.67], hi: [at[0] + .32, 3.149, 9.65]}};
  assert.deepEqual(met([{...d, frame}], m, []).map(h => h.what), ['frame']);
});

const doors = await drawnDoors(), all = met(doors, members);
test('no beam, girder, bracket or web stands in a hinged door of the ship', () => {
  assert.ok(doors.length > 2000, `only ${doors.length} leaves were read`); assert.ok(doors.filter(d => d.frame).length > 1400);
  assert.deepEqual(all.filter(h => OVERHEAD.test(h.kind)).map(tell), []);
});
// Pillars, side frames and stiffeners that stand in a doorway: posts of the plan against posts of the ship's
// framing. They were there before this test and wait for their makers (the board, 25 December). Only fewer.
test('doors that share their place with a pillar, a frame or a stiffener only grow fewer', () => {
  const l = all.filter(h => !OVERHEAD.test(h.kind)), n = new Set(l.map(h => h.door)).size; assert.ok(n <= 46, `${n}:\n${l.map(tell).join('\n')}`);
});
