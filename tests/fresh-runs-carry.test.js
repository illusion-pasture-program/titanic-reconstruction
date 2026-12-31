// A tool that lays a list afresh must not lose what others have put into it (25 December, 08:05).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {carry, verdict} from '../fresh/crew/tools/runs-carry.mjs';

// A copy of the real list, as electrical-runs.mjs would lay it again: without what others have laid.
const live = JSON.parse(readFileSync(new URL('../fresh/crew/runs/electrical.json', import.meta.url), 'utf8')).entries, copy = () => structuredClone(live), own = () => copy().filter(e => !e.laid), others = live.filter(e => e.laid).map(e => e.id);

test('what others have laid is carried over, none lost', () => {
  assert.ok(others.length > 100); const got = carry(own(), copy());
  assert.deepEqual(got.carried.sort(), [...others].sort()); assert.deepEqual(new Set(got.entries.map(e => e.id)), new Set(live.map(e => e.id)));
  assert.equal(got.entries.length, live.length); assert.equal(verdict(got).stop, false);
});
test('an entry that somebody has mended stops the tool, until it is named', () => {
  const fresh = own(), e = fresh.find(e => e.path && /^el\/feeder/.test(e.id)); e.path[1][2] += .1;
  const got = carry(fresh, copy()); assert.deepEqual(got.changed, [e.id]); assert.ok(verdict(got).stop); assert.match(verdict(got).text, new RegExp(e.id));
  assert.equal(verdict(carry(fresh, copy(), {renew: new RegExp(`^${e.id}$`)})).stop, false);
  assert.ok(verdict(carry(fresh, copy(), {renew: /^el\/lamp/})).stop, 'another pattern lets it through');
});
test('the order of the words is no change', () => {
  const e = {id: 'a', size: .1, at: [1, 2, 3]}; assert.deepEqual(carry([{at: [1, 2, 3], id: 'a', size: .1, note: undefined}], [e]).changed, []);
});
test('what is carried but would hang loose stops the tool', () => {
  const before = [{id: 'box', from: ['one', 'two']}, {id: 'one', from: []}, {id: 'two', from: ['tray'], laid: 'leads'}, {id: 'tray'}], all = {renew: /./};
  assert.deepEqual(carry([{id: 'box', from: ['one', 'two']}, {id: 'one', from: []}], before, all).loose, []); // the tray is carried too
  const got = carry([{id: 'box', from: ['one']}, {id: 'one', from: []}, {id: 'tray'}], before, all); assert.deepEqual(got.loose, ['box is no longer fed by two']); assert.ok(verdict(got).stop);
});
test('electrical-runs.mjs asks before it writes', () => {
  const s = readFileSync(new URL('../fresh/crew/tools/electrical-runs.mjs', import.meta.url), 'utf8'), ask = s.indexOf('carry('), write = s.indexOf('writeFileSync(OUT');
  assert.ok(ask > 0 && ask < write, 'the list is written before it is compared');
});
