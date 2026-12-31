// The electrician's list of lamps, found again by place in a newer build.
import test from 'node:test';
import assert from 'node:assert/strict';
import {renumber} from '../fresh/crew/tools/electrical-match.mjs';

const at = Array.from({length: 10}, (_, i) => [i * 3, 0, 5]);
const list = {at, boxes: [{box: 'a', em: 'e', ways: [{use: 'rooms', lamps: [0, 1, 2, 3, 4, 5, 6, 7], em: [2]}, {use: 'rooms', lamps: [8, 9], em: []}]}]};
const lamps = ps => ps.map((p, n) => ({n, p, part: 'x'}));

test('the same ship gives the same list', () => {
  const r = renumber(list, lamps(at)); assert.equal(r.kept, 10); assert.equal(r.fresh.length + r.none.length + r.lost.length + r.bare.length, 0);
  assert.deepEqual(r.boxes[0].ways.map(w => [...w.lamps].sort((a, b) => a - b)), [[0, 1, 2, 3, 4, 5, 6, 7], [8, 9]]); assert.deepEqual(r.boxes[0].ways[0].em, [2]);
});

test('lamps added in front, moved a little and taken away keep the others on their ways', () => {
  // One new lamp first, so that every number shifts; lamp 2 moves 40 cm; lamp 9 goes.
  const r = renumber(list, lamps([[25, 1.5, 5], ...at.slice(0, 9).map((p, i) => i === 2 ? [6.4, 0, 5] : p)]));
  assert.equal(r.kept, 9); assert.deepEqual(r.boxes[0].ways[0].em, [3]); assert.deepEqual([...r.boxes[0].ways[0].lamps].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(r.lost.map(o => o.n), [9]); assert.deepEqual(r.fresh.map(l => [l.n, l.way]), [[0, 2]], 'the first way is full: eight lamps at most');
});

test('a lamp of another deck, or far from any, is not guessed at', () => {
  const r = renumber(list, lamps([[0, 0, 7.6], [200, 0, 5]])); assert.equal(r.kept, 0); assert.equal(r.none.length, 2);
});
