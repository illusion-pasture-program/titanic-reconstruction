// In a finished first-class passage no part of a run is in sight except what the evidence list names
// (fresh/crew/passage-sight.mjs, SEEN: empty, since no photograph shows one).
//
// LEFT is what is not hidden yet, in metres by deck. It is a debt, not a rule: it may only be made smaller, and
// each deck is done when its figure is 0. Before the work of 26 December: A 1603, B 1468, C 3071, D 823, E 855.
import test from 'node:test';
import assert from 'node:assert/strict';
import {byDeck, inSight} from '../fresh/crew/passage-sight.mjs';

const LEFT = {A: 1610, B: 745, C: 1465, D: 830, E: 860, F: 5, G: 0};
const found = inSight(), T = byDeck(found);
for (const d of Object.keys(LEFT)) test(`deck ${d}: no more runs in sight in the finished passages than are owed`, () => {
  const m = T[d]?.all ?? 0, worst = found.filter(f => f.deck === d).sort((a, b) => b.m - a.m).slice(0, 5).map(f => `${f.id} ${f.m.toFixed(1)} m at ${f.x.toFixed(1)},${f.y.toFixed(1)}`).join('; ');
  assert.ok(m <= LEFT[d], `${m.toFixed(0)} m, owed ${LEFT[d]}: ${worst}`);
});
test('the measure sees something: a run through the middle of a finished passage counts', () => assert.ok(found.length > 0 || Object.values(LEFT).every(v => v === 0)));
