// No pipe, duct or cable goes through the opening of a door: fresh/crew/tools/doorways.mjs.
// By hand: node --test tests/fresh-doorways.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {doors, through} from '../fresh/crew/tools/doorways.mjs';

const door = {id: 'try', wt: true, a: [150, -1], b: [150, 1], z0: 14, z1: 16}, run = (y, z, o = {}) => ({id: 'salt/try', sys: 'salt', what: 'main', size: .1, bend: .1, status: 'inferred', path: [[145, y, z], [155, y, z]], ...o});
const met = e => through([e], [{...door}]).length;

test('a run through the opening counts, one over the head or beside the frame does not', () => {
  assert.equal(met(run(0, 15)), 1); assert.equal(met(run(0, 16.06)), 0); assert.equal(met(run(1.06, 15)), 0);
});
test('its whole thickness counts, not only its middle line', () => {
  assert.equal(met(run(0, 16.03)), 1); assert.equal(met(run(1.03, 15)), 1);
});
test('only what works a watertight door may pass it', () => {
  assert.equal(met(run(0, 15, {id: 'signal/doors/try', sys: 'signal'})), 0); assert.equal(met(run(0, 15, {id: 'signal/telephone/try', sys: 'signal'})), 1);
});

const all = doors(), hits = through(undefined, all), told = l => l.map(h => `${h.door}: ${h.run} at ${h.at.map(v => v.toFixed(2))}`).slice(0, 20);
test('every watertight door of the ship is looked at, and none is crossed', () => {
  assert.equal(all.filter(d => d.wt).length, 32); assert.deepEqual(told(hits.filter(h => h.wt)), []);
});
// Which and where: node fresh/crew/tools/doorways.mjs --list
test('no other doorway of the ship is crossed', () => {
  assert.ok(all.filter(d => !d.wt).length > 1900); assert.deepEqual(told(hits.filter(h => !h.wt)), []);
});
