// Every entry of every list of runs says what vouches for it and how far. Ship.tie refuses one
// that does not, but only when it is drawn: 1,338 ends of drains stood without until 25 December.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {STATUS} from '../fresh/ship/core.mjs';
import {LISTS, RUNS_AT, listOf} from '../fresh/ship/networks.mjs';
import {evidenceOf} from '../fresh/crew/tools/waste-evidence.mjs';

const faults = e => [typeof e.evidence === 'string' && e.evidence.trim().length > 3 ? null : 'no evidence', STATUS.includes(e.status) ? null : `status ${e.status}`].filter(Boolean);

test('no entry of any list is without evidence and status', () => {
  let n = 0; const bad = [];
  // A list may be named before its maker has had the turn to lay it (signs-wires); one that is there is not empty.
  for (const list of LISTS) { if (!existsSync(new URL(`${list}.json`, RUNS_AT))) { console.log(`${list}: not laid yet`); continue; } const l = [...listOf(list).values()]; assert.ok(l.length, `${list} is empty`); n += l.length; for (const e of l) for (const f of faults(e)) bad.push(`${list}: ${e.id}: ${f}`); }
  assert.ok(n > 15000, `${n} entries`); assert.deepEqual(bad.slice(0, 20), [], `${bad.length} faults`);
});

test('the fault is found when it is there', () => {
  assert.deepEqual(faults({status: 'inferred'}), ['no evidence']); assert.deepEqual(faults({evidence: 'Plate IV'}), ['status undefined']);
  assert.deepEqual(faults({evidence: ' ', status: 'sure'}), ['no evidence', 'status sure']); assert.deepEqual(faults({evidence: 'Plate IV', status: 'sister'}), []);
});

test('the end of a drain is never more than inferred, and says how well its fixture is known', () => {
  const reg = new Map(JSON.parse(readFileSync(new URL('fixtures.json', RUNS_AT), 'utf8')).fixtures.map(f => [f.id, f]));
  for (const f of reg.values()) { const e = evidenceOf({id: f.id, what: f.kind === 'wc' ? 'closet' : 'fixture'}, reg); assert.equal(e.status, 'inferred'); assert.ok(e.evidence.startsWith(f.evidence) && e.evidence.includes(`(the fixture: ${f.status})`), f.id); }
  assert.throws(() => evidenceOf({id: 'waste/unheard-of', what: 'funnel'}, reg), /nothing is known/);
});
