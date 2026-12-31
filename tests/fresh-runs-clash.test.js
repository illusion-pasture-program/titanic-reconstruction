// Every pipe, duct and cable is a body, lagging and flanges and all, and no two are in one
// place: they may touch only at a joint that the lists declare, as far as its fitting reaches.
import test from 'node:test';
import assert from 'node:assert/strict';
import {entries} from '../fresh/ship/networks.mjs';
import {clashes, joints} from '../fresh/crew/tools/runs-clash.mjs';
import {work} from '../fresh/ship/systems.mjs';

const run = (id, path, o = {}) => ({id, sys: 'salt', what: 'branch', path, size: .1, bend: .1, ...o});
const pairs = list => clashes(list).map(c => `${c.a} | ${c.b}`);

test('no run of the ship lies in another', () => {
  assert.deepEqual(clashes(entries()).map(c => `${(c.deep * 1000).toFixed(0)} mm at ${c.at.map(v => v.toFixed(2)).join(' ')}: ${c.a}, ${c.b}`), []);
});

test('two that cross are found, two that pass clear are not', () => {
  const a = run('t/a', [[0, 0, 5], [4, 0, 5]]);
  assert.deepEqual(pairs([a, run('t/b', [[2, -2, 5.05], [2, 2, 5.05]])]), ['t/a | t/b']);
  assert.deepEqual(pairs([a, run('t/b', [[2, -2, 5.11], [2, 2, 5.11]])]), []);
});

test('a tee lets off its own place only, and only where it is declared', () => {
  const main = run('t/main', [[0, 0, 5], [6, 0, 5]]), off = [[2, 0, 5], [2, 2, 5]];
  assert.deepEqual(pairs([main, run('t/off', off)]), ['t/main | t/off'], 'not declared');
  assert.deepEqual(pairs([main, run('t/off', off, {from: ['t/main']})]), []);
  // The branch comes back and goes through its main a second time.
  assert.deepEqual(pairs([main, run('t/off', [[2, 0, 5], [2, 1, 5], [4, 1, 5], [4, -1, 5]], {from: ['t/main']})]), ['t/main | t/off']);
});

test('a flange stands out from its pipe and counts', () => {
  const a = run('t/a', [[0, 0, 5], [4, 0, 5]], {flange: {d: .2, every: 1, thick: .02}}), w = work(a);
  assert.ok(w.flanges.length, 'the made-up pipe has flanges'); const x = w.flanges[0].p[0], b = run('t/b', [[x, -2, 5.13], [x, 2, 5.13]]);
  assert.deepEqual(clashes([a, b]).map(c => c.flange), [true]);
});

test('the lists declare their joints', () => {
  const all = entries(), n = {}; for (const l of joints(all, new Map(all.filter(e => e.path).map(e => [e.id, work(e)]))).values()) for (const j of l) n[j.what] = (n[j.what] ?? 0) + 1;
  for (const k of ['flange', 'tee', 'breeches', 'box']) assert.ok(n[k] > 100, `${k}: ${n[k]}`);
});
