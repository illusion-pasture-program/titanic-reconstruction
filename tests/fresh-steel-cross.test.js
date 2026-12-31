// No pipe goes through the ship's steel: crew/tools/steel-cross.mjs, tried first on faults
// made for it, then on the third-class saloon, whose photograph the owner read (RMG 20506).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {entries} from '../fresh/ship/networks.mjs';
import {all, crossings} from '../fresh/crew/tools/steel-cross.mjs';
import {clearSteel, moved} from '../fresh/crew/tools/runs-steel.mjs';

// A girder fore and aft: a tee hanging from z 3, .14 deep, .26 broad. A beam athwart over it,
// from z 3 to 3.254, .08 broad.
const girder = {id: 'girder/try', what: 'girder', path: [[0, 0, 3], [20, 0, 3]], side: [0, 1, 0], section: [[-.13, -.012, .13, 0], [-.006, -.14, .006, 0]]};
const beam = {id: 'beam/try', what: 'beam', path: [[10, -8, 3.127], [10, 8, 3.127]], side: [1, 0, 0], section: [[-.04, -.127, .04, .127]]};
const pillar = {id: 'pillar/try', what: 'pillar', path: [[5, 0, 0], [5, 0, 2.86]], side: [1, 0, 0], section: {d: .13}};
const pipe = (path, o = {}) => ({id: 'salt/try', sys: 'salt', what: 'branch', by: 'try', size: .1, bend: .1, path, from: [], ...o});
const met = (runs, made = new Map()) => crossings([].concat(runs), [girder, beam, pillar], {made}).map(f => f.steel).sort();

test('a pipe athwart goes over the girder, not through its web', () => {
  assert.deepEqual(met(pipe([[7, -4, 2.92], [7, 4, 2.92]])), ['girder/try']);
  assert.deepEqual(met(pipe([[7, -4, 3.06], [7, 4, 3.06]])), []);
  assert.deepEqual(met(pipe([[7, -4, 2.80], [7, 4, 2.80]])), []);
});
test('a pipe fore and aft goes under the beam, and round the pillar', () => {
  assert.deepEqual(met(pipe([[6, 2, 3.06], [14, 2, 3.06]])), ['beam/try']);
  assert.deepEqual(met(pipe([[6, 2, 2.94], [14, 2, 2.94]])), []);
  assert.deepEqual(met(pipe([[3, 0, 1], [7, 0, 1]])), ['pillar/try']);
});
test('the lagging counts, and so do the corners of a duct', () => {
  assert.deepEqual(met(pipe([[7, -4, 3.05], [7, 4, 3.05]], {size: .09})), []);
  assert.deepEqual(met(pipe([[7, -4, 3.05], [7, 4, 3.05]], {size: .16})), ['girder/try']);
  assert.deepEqual(met(pipe([[7, -4, 2.75], [7, 4, 2.75]], {sys: 'air', size: [.4, .2], side: [1, 0, 0]})), []);
  assert.deepEqual(met(pipe([[7, -4, 2.80], [7, 4, 2.80]], {sys: 'air', size: [.4, .2], side: [1, 0, 0]})), ['girder/try']);
});
test('only a hole made for that run, wide enough and with its evidence, lets it through', () => {
  const run = pipe([[7, -4, 2.92], [7, 4, 2.92]]), hole = {run: 'salt/try', at: [7, 0, 2.92], d: .12, evidence: 'H1550'}, by = o => met(run, new Map([['girder/try', [{...hole, ...o}]]]));
  assert.deepEqual(by({}), []);
  for (const o of [{run: 'salt/other'}, {d: .08}, {evidence: ''}, {at: [9, 0, 2.92]}]) assert.deepEqual(by(o), ['girder/try'], JSON.stringify(o));
});
test('a straight that is moved keeps its ends where they were', () => {
  assert.deepEqual(moved([[0, 0, 0], [0, 0, 1], [0, 5, 1], [0, 5, 0]], 1, 2, [0, 0, .2]).path, [[0, 0, 0], [0, 0, 1.2], [0, 5, 1.2], [0, 5, 0]]);
  assert.deepEqual(moved([[0, 0, 1], [0, 5, 1]], 0, 1, [0, 0, .2]).path, [[0, 0, 1], [0, 0, 1.2], [0, 5, 1.2], [0, 5, 1]]);
});
test('a pipe in a web is led clear, its branch follows, and a second time nothing changes', () => {
  const X = 130, main = pipe([[X, -4, 12.2], [X, -4, 12.92], [X, 4, 12.92], [X, 4, 12.2]]), branch = pipe([[X, 2, 12.92], [X, 2, 11.6]], {id: 'salt/try/branch', size: .05, bend: .05, from: ['salt/try']});
  const steel = [{...girder, path: [[120, 0, 13], [140, 0, 13]]}], list = [main, branch], first = clearSteel(list, {steel, made: new Map()});
  assert.equal(first.start, 1); assert.equal(first.left, 0); assert.deepEqual(crossings(list, steel, {made: new Map()}), []);
  assert.ok(Math.abs(branch.path[0][2] - main.path[1][2]) < .002, 'the branch still ends on the main');
  const was = JSON.stringify(list); clearSteel(list, {steel, made: new Map()}); assert.equal(JSON.stringify(list), was);
});

const ship = all();
test('the lagged pipe of the third-class saloon passes over both girders', async () => {
  const seen = (await ship).filter(f => ['waste/add.E.bath-11', 'waste/E.e-bath-gentlemen-1.bath-1'].includes(f.run)); assert.deepEqual(seen.map(f => `${f.run} ${f.steel}`), []);
  const e = entries().find(e => e.id === 'waste/add.E.bath-11'); assert.ok(e.path.some(p => p[1] < -9.3), 'it goes on outboard of the outer girder');
});
test('a hole in the steel names a run that is there, and the paper it comes from', () => {
  const ids = new Set(entries().map(e => e.id)); for (const r of JSON.parse(readFileSync(new URL('../fresh/crew/runs/hull.json', import.meta.url), 'utf8')).runs) for (const h of r.through ?? []) assert.ok(ids.has(h.run) && h.evidence, `${r.id}: ${JSON.stringify(h)}`);
});
test('and that run goes through it: a hole left behind by a run that was moved is closed', () => {
  const by = new Map(entries().map(e => [e.id, e])), leg = (p, a, b) => { const d = b.map((v, k) => v - a[k]), t = Math.max(0, Math.min(1, d.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / (d.reduce((s, v) => s + v * v, 0) || 1))); return Math.hypot(...p.map((v, k) => v - a[k] - d[k] * t)); };
  for (const r of JSON.parse(readFileSync(new URL('../fresh/crew/runs/hull.json', import.meta.url), 'utf8')).runs) for (const h of r.through ?? []) { const P = by.get(h.run)?.path; if (P && h.at && h.d) assert.ok(P.some((p, i) => i && leg(h.at, P[i - 1], p) < h.d / 2), `${r.id}: ${h.run} passes beside its hole at ${h.at}`); }
});
// Which and where: node fresh/crew/tools/networks.mjs --steel --list
test('no run of the ship goes through steel', async () => {
  const f = await ship; assert.equal(f.length, 0, `${f.length} crossings of ${new Set(f.map(v => v.run)).size} runs: ${f.slice(0, 12).map(v => `${v.run} ${v.steel}`).join(', ')}`);
});
