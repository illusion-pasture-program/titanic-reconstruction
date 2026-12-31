// The ceiling lamps of the first-class dining saloon, the reception room and the restaurant hang where
// photographs show them, so what is laid over the ceiling goes round them. On 26 December 20 lamps of the saloon and
// reception and two of the suites on B had a run in them, and by the true breadth of the lamps 24: most of them the
// bank of the D deck feeders, laid for 24 m along a row of lamps. crew/tools/runs-lamp-rows.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {airy} from '../fresh/ship/lamp-air.mjs';
import {entries} from '../fresh/ship/networks.mjs';
import {work} from '../fresh/ship/systems.mjs';

const s = new Ship(); await assemble(s, {only: ['dining', 'restaurant'], mesh: false});
// Half the breadth of each lamp and how far it hangs down, from its drawing.
const SIZE = {'dining/bowl': [.31, .294], 'dining/bowl-small': [.203, .194], 'dining/lantern': [.09, .222], 'restaurant/bowl': [.165, .3], 'restaurant/crown': [.305, .3], 'restaurant/globe': [.05, .3], 'restaurant/cafe-globe': [.052, .3]};
const lamps = s.placed.filter(p => SIZE[p.kind]), place = p => `${p.kind} ${p.p.map(v => v.toFixed(2)).join(',')}`;

test('no pipe, duct or cable comes through a ceiling lamp of the dining saloon, the reception room or the restaurant', () => {
  assert.ok(lamps.length > 240, `${lamps.length} lamps`);
  assert.deepEqual(lamps.filter(p => !airy(...p.p)).map(place), []);
});
test('nor by the true breadth of these lamps, which are wider than the plain bowl', () => {
  const runs = entries().filter(e => e.path && !e.inside).map(e => ({id: e.id, line: work(e).line, half: Math.min(...[e.size ?? .05].flat()) / 2, side: Math.max(...[e.size ?? .05].flat()) / 2})), bad = [];
  for (const q of lamps) { const [x, y, z] = q.p, [R, down] = SIZE[q.kind];
    for (const {id, line, half, side} of runs) for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i]; if (Math.min(a[0], b[0]) > x + 1 || Math.max(a[0], b[0]) < x - 1 || Math.min(a[1], b[1]) > y + 1 || Math.max(a[1], b[1]) < y - 1 || Math.min(a[2], b[2]) > z + half || Math.max(a[2], b[2]) < z - down - half) continue;
      const n = Math.max(1, Math.ceil(Math.hypot(...a.map((v, k) => b[k] - v)) / .02)); for (let k = 0; k <= n; k++) { const c = a.map((v, j) => v + (b[j] - v) * k / n); if (c[2] - half < z && c[2] + half > z - down && Math.hypot(c[0] - x, c[1] - y) < R + side) { bad.push(`${place(q)}: ${id}`); break; } } } }
  assert.deepEqual([...new Set(bad)], []);
});
