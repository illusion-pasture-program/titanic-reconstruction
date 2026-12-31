// Ceiling lamps of the plain rooms and passages hang from the deck above them.
// Before 23 December twenty hung up to half a metre below it: rooms took one
// height for their whole length, and two lamps of the G deck passage hung in
// the swimming bath, whose tank goes down through F.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {plan, headAt, deckZ, DECKS} from '../fresh/ship/plan.mjs';
import {dropAt, placeOver} from '../fresh/ship/bare-steel.mjs';
import {ceilingAt} from '../fresh/ship/passage-trunks.mjs';

const s = new Ship(); await assemble(s, {only: ['front', 'hull', 'cabins']});
const lamps = s.placed.filter(p => p.kind === 'cabins/lamp');

test('no lamp hangs in the swimming bath', () => {
  const bath = plan.cuts.find(c => c.kind === 'pool'), z = deckZ(bath.deck, bath.x);
  assert.ok(lamps.length > 1000, `${lamps.length} lamps`);
  assert.deepEqual(lamps.filter(({p}) => p[0] > bath.a && p[0] < bath.b && p[1] > bath.lo && p[1] < bath.hi && p[2] > bath.bottom - .1 && p[2] < z).map(l => l.p), []);
});
test('below the boat deck every lamp touches the deck above it', () => {
  // The underside a lamp may hang from is that of any deck that lies over it.
  // Or the panel between cased beams, or the flat lining, that hangs under it: ship/bare-steel.mjs.
  // Or the lower ceiling that boxes in what hangs under that lining, in the passages of B and C: passage-trunks.mjs.
  const loose = lamps.filter(({p}) => p[2] < deckZ('boat', p[0]) - .3 && !DECKS.some(d => { const h = headAt(d, p[0]) - p[2], low = ceilingAt(d, p[0], p[1]); return Math.abs(h) < .03 || low !== null && placeOver(d, p[0], p[1]) === null && Math.abs(deckZ(d, p[0]) + low - p[2]) < .03 ||Math.abs(h - dropAt(d, placeOver(d, p[0], p[1]), p[0], p[1])) < .03; }));
  assert.deepEqual(loose.map(l => l.p.map(v => +v.toFixed(2))), []);
});
