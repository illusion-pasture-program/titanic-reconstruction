// Every system from its source to all its ends, against the number of record. The table is
// SYSTEMS in fresh/crew/owed.mjs; what is short, or has no run at all, is listed in
// fresh/crew/owed-missing.json, which may only grow shorter: node fresh/crew/owed.mjs --shrink.
// That the bells had no list at all was found only by asking this.
import test from 'node:test';
import assert from 'node:assert/strict';
import {SYSTEMS as PREFIXES} from '../fresh/ship/systems.mjs';
import {PACK, SHARED, SYSTEMS, against, flatSystems, list, listedSystems, packed, systems} from '../fresh/crew/owed.mjs';

const show = a => a.length ? `${a.length}:\n  ` + a.slice(0, 40).join('\n  ') : '';
const now = systems(), was = flatSystems(listedSystems(list())), is = flatSystems(now), stands = k => k.endsWith('> standing');
const pick = (o, yes) => Object.fromEntries(Object.entries(o).filter(([k]) => stands(k) === yes));

test('every system is asked for, each number with its source', () => {
  const kinds = ['measured', 'photograph', 'sister', 'maker', 'similar', 'film', 'inferred', 'unresolved'];
  for (const s of SYSTEMS) assert.ok(kinds.includes(s.status) && s.source.length > 10 && PREFIXES.includes(s.sys), s.what);
  // The steel is held by its own tests; nothing flows in it.
  assert.deepEqual(PREFIXES.filter(p => p !== 'steel' && !SYSTEMS.some(s => s.sys === p)), []);
  for (const o of list().systems) { assert.ok(SYSTEMS.some(s => s.what === o.what), o.what); assert.ok(o.issue > 0 && o.reason?.length > 12, `${o.what}: reason and board number`); }
});

test('every end that is laid leads back to a source', () => {
  assert.equal(show(now.flatMap(s => s.loose.map(id => `${s.what}: ${id}`))), '');
});

test('no system is without runs, and no end is missing from the lists, that is not named', () => {
  const {grew, built} = against(pick(was, false), pick(is, false));
  assert.equal(show(grew), '', 'missing and not named'); assert.equal(show(built), '', 'laid since: node fresh/crew/owed.mjs --shrink');
});

test('no more ends than there were', () => {
  for (const [i, s] of SYSTEMS.entries()) if (s.most) assert.ok(now[i].ends <= s.record, `${s.what}: ${now[i].ends} laid, ${s.record} on record`);
});

test('what stands in the built ship', {skip: packed ? false : `${PACK} is not built`}, t => {
  const {grew, built} = against(pick(was, true), pick(is, true));
  assert.equal(show(grew), '', `missing in ${PACK} and not named`);
  if (PACK !== SHARED) return t.diagnostic(`${built.length} systems are further on in ${PACK}`);
  assert.equal(show(built), '', 'built since: node fresh/crew/owed.mjs --shrink');
});
