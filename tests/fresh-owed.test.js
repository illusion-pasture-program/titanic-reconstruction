// What each class of room is owed, against what stands in the built ship, room by room.
// The rule with its sources is the table OWED in fresh/crew/owed.mjs; what is missing is
// listed in fresh/crew/owed-missing.json, which may only grow shorter. After a build with
// new things in it: node fresh/crew/owed.mjs --shrink. PACK=<pack> looks at another build.
import test from 'node:test';
import assert from 'node:assert/strict';
import {rooms} from '../fresh/ship/plan.mjs';
import {CLASSES, OWED, PACK, SEEN, SHARED, against, classOf, flatRooms, list, listedRooms, missing, packed, pictured, standing} from '../fresh/crew/owed.mjs';
import {PHOTO} from '../fresh/crew/tools/ventilation-rooms.mjs';

const skip = packed ? false : `${PACK} is not built`, show = a => a.length ? `${a.length}:\n  ` + a.slice(0, 40).join('\n  ') : '';
const laid = new Set(OWED.filter(o => o.laid).map(o => o.what)), part = (o, yes) => Object.fromEntries(Object.entries(o).filter(([k]) => laid.has(k) === yes));
const now = missing(), was = listedRooms(list());

test('the rule gives every class its answer, with a source', () => {
  const kinds = ['measured', 'photograph', 'sister', 'maker', 'similar', 'film', 'inferred', 'unresolved'];
  for (const o of OWED) { assert.ok(kinds.includes(o.status) && o.source.length > 20 && o.kind, o.what); for (const c of CLASSES) assert.ok(o.to[c] || o.not?.[c] || c === 'uncertain', `${o.what}: nothing said of ${c}`); }
  for (const c of CLASSES) assert.ok(rooms.some(r => classOf(r.purpose) === c), c);
  for (const id in SEEN) assert.ok(PHOTO.has(id), id);
  for (const r of rooms) if (pictured(r) && classOf(r.purpose)) assert.ok(SEEN[r.id], `${r.id} is made after a photograph: say in SEEN what it shows`);
});

test('every line of the list has its reason and its number on the board', () => {
  for (const o of list().rooms) { assert.ok(OWED.some(q => q.what === o.what), o.what); assert.ok(o.issue > 0 && o.reason?.length > 12, o.what); }
});

test('air: no room is missing it that is not on the list, and none is on the list that has it', () => {
  const {grew, built} = against(flatRooms(part(was, true)), flatRooms(part(now, true)));
  assert.equal(show(grew), '', 'missing and not on the list'); assert.equal(show(built), '', 'built since: node fresh/crew/owed.mjs --shrink');
});

test('nothing is missing from a room that is not on the list', {skip}, () => {
  assert.equal(show(against(flatRooms(part(was, false)), flatRooms(part(now, false))).grew), '', `missing in ${PACK} and not on the list`);
});

test('nothing is on the list that has since been built', {skip}, t => {
  const {built} = against(flatRooms(part(was, false)), flatRooms(part(now, false)));
  // A maker's own pack runs ahead of the shared one. The list is struck when that is built.
  if (PACK !== SHARED) return t.diagnostic(`${built.length} on the list stand in ${PACK}`);
  assert.equal(show(built), '', 'built since: node fresh/crew/owed.mjs --shrink');
});

test('the count sees what is known to stand: B-58, and the lamps', {skip}, () => {
  const b58 = standing().byId.get('cabin-b-58');
  assert.ok(b58.things.get('first/heater') || [...b58.things.keys()].some(k => /heater/.test(k)));
  assert.ok(b58.lamps > 0);
});
