// The "Asked for" list of the control-point tool (data/requests.json): every
// item has to name a feature that drawing really offers, or the link in the
// tool leads nowhere.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { controlTargets } from '../src/ship/controls.js';

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const asks = read('../data/requests.json'), index = read('../evidence/plans/index.json');

test('everything asked for in the tool is a feature of the drawing it names', () => {
  assert.ok(Array.isArray(asks.items) && Array.isArray(asks.questions)); // (either may be empty: nothing more to ask)
  for (const { deck, feature, why } of asks.items) {
    assert.ok(index.plans[deck], `${deck} is a drawing in the tool`);
    assert.ok(controlTargets(deck).some((t) => t.id === feature), `"${feature}" is a feature of the ${deck} drawing`);
    assert.ok(why && why.length > 3, `"${feature}" on ${deck} says why it is wanted`);
  }
  const keys = asks.items.map((i) => `${i.deck}/${i.feature}`);
  assert.equal(new Set(keys).size, keys.length, 'nothing is asked for twice');
  const ids = asks.questions.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length, 'every question has its own id');
  // A question is one short line, points at a place on a drawing, and can be
  // answered with a click.
  for (const q of asks.questions) {
    assert.ok(q.text.length <= 70 && !q.text.includes('. '), `"${q.id}" is one short line (${q.text.length} characters)`);
    assert.ok(index.plans[q.deck] && Array.isArray(q.at) && q.at.length === 2 && q.r > 0, `"${q.id}" points at a place on a drawing`);
    assert.ok(Array.isArray(q.options) && q.options.length >= 2, `"${q.id}" offers answers to pick from`);
  }
  for (const i of asks.items) assert.ok(i.why.length <= 60, `"${i.feature}" on ${i.deck}: the reason is one short line (${i.why.length} characters)`);
});
