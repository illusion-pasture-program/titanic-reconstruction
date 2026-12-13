// mark.html shows the plans corrected and keeps each mark as drawn as well:
// the correction has to run backwards exactly, and a stair has to land where
// tools/connections.mjs puts it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tiedTargets } from '../src/ship/ties.js';
import { solvePlan } from '../src/ship/planSolve.js';
import { invert, mapBox } from '../src/planWarp.js';

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const profile = read('../data/controls/profile.json');
const fitOf = (plan) => solvePlan(tiedTargets(plan, profile), read(`../data/controls/${plan}.json`));

test('the correction runs backwards to within a millimetre, all over every deck plan', () => {
  for (const plan of ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'orlop', 'lowerOrlop', 'tankTop']) {
    const fit = fitOf(plan);
    for (let X = 0; X <= 260; X += 20) {
      for (const Y of [-12, -5, 0, 5, 12]) {
        const [x, y] = invert(fit, X, Y), [bx, by] = fit.map(x, y);
        assert.ok(Math.hypot(bx - X, by - Y) < 0.001, `${plan} at ${X}, ${Y}: back to ${bx.toFixed(4)}, ${by.toFixed(4)}`);
      }
    }
  }
  assert.deepEqual(invert(null, 3, 4), [3, 4], 'a plan with no correction is left as drawn');
});

test('a find is shown in mark.html where connections.json has it', () => {
  const finds = read('../data/evidence/stair-finds.json').finds, placed = read('../data/evidence/connections.json');
  // Stairs drawn as a single find on a plan, so the box is that find's alone.
  for (const [plan, id, name] of [['F', 'F-17', 'third class dining saloon'], ['D', 'D-23', 'third class, forward, starboard aft'], ['E', 'E-49', 'third class, forward, port aft']]) {
    const f = finds[plan].find((q) => q.id === id), fit = fitOf(plan), b = mapBox(f, (x, y) => fit.map(x, y));
    const want = placed.known[name].drawnOn[plan];
    [b.x0, b.x1, b.y0, b.y1].forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 0.006, `${id} side ${i}: ${v.toFixed(3)} against ${want[i]}`));
  }
});

test('a box put through the correction and back is the same box', () => {
  const fit = fitOf('E'), b = { x0: 61.2, x1: 63, y0: 8.9, y1: 10.4 };
  const back = mapBox(mapBox(b, (x, y) => fit.map(x, y)), (X, Y) => invert(fit, X, Y));
  for (const k of ['x0', 'x1', 'y0', 'y1']) assert.ok(Math.abs(back[k] - b[k]) < 0.01, `${k}: ${back[k]}`);
});
