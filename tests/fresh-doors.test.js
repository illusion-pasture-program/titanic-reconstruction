// The drop doors of the tank top as objects, before they stand in the ship:
// ship/props/_watertight-door.mjs and one short file for each size.
import test from 'node:test';
import assert from 'node:assert/strict';
import {check} from '../fresh/ship/works-check.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps} from '../fresh/ship/props.mjs';
import '../fresh/ship/modules.mjs';

// Clear openings as trades/openings.mjs has them.
const SIZES = {'watertight-door': [.992, 2.038], 'watertight-door-e': [.992, 2.038], 'watertight-door-k': [.978, 2.026], 'watertight-door-l': [.912, 2.026], 'watertight-door-m': [1.035, 2.026], 'watertight-door-n': [.964, 2.026], 'watertight-door-o': [.861, 2.026], 'watertight-door-d-aft': [1.2, 2.0], 'watertight-door-d': [1.2, 2.03]};
const was = {...SETTINGS}; Object.assign(SETTINGS, {mesh: true, sheets: 'own'}); test.after(() => Object.assign(SETTINGS, was));
const props = await loadProps({only: Object.keys(SIZES)}), made = (name, w = {}) => { const got = props.make(new Ship(), name, {with: w}); assert.equal(got.error, undefined, `${name}: ${got.error}`); return got; };
const near = (a, b, e, what) => assert.ok(Math.abs(a - b) <= e, `${what}: ${a}, not ${b}`);

// Whether any triangle of a part, moved up by dz, covers the point y, z as seen along x.
function covers({pos, idx, leaf}, part, dz, y, z) {
  for (let i = 0; i < idx.length; i += 3) {
    if (leaf[idx[i]] !== part) continue; const [a, b, c] = [0, 1, 2].map(k => [pos[idx[i + k] * 3 + 1] - y, pos[idx[i + k] * 3 + 2] + dz - z]);
    const s = [[a, b], [b, c], [c, a]].map(([p, q]) => p[0] * q[1] - p[1] * q[0]); if (s.every(v => v > 0) || s.every(v => v < 0)) return true;
  }
  return false;
}

for (const [name, [w, h]] of Object.entries(SIZES)) test(`${name}: open it leaves the way free, let go it shuts it, by gearing that never cuts`, () => {
  const {mesh} = made(name), W = props.found.get(name).def.works, plate = W.names.indexOf('plate') + 1; assert.ok(plate > 0);
  near(W.at(0).plate, 0, 1e-9, 'it is drawn raised');
  const down = -(h + .04), points = [.03, .27, .5, .73, .97].flatMap(u => [.02, .25, .5, .75, .98].map(v => [(u - .5) * w, v * h]));
  for (const [y, z] of points) {
    if (z < h - .06) assert.ok(!covers(mesh, plate, 0, y, z), `raised, the plate hangs in the way at ${y.toFixed(2)}, ${z.toFixed(2)}`);
    assert.ok(covers(mesh, plate, down, y, z), `let down, it leaves a hole at ${y.toFixed(2)}, ${z.toFixed(2)}`);
  }
  // Slow at first, free for the last two feet, down in 25 to 30 seconds; then raised by hand.
  const n = [{t: 0, drive: 'fall'}, {t: 3600, drive: 'raise'}], at = t => W.night(n, t).plate; near(at(-1), 0, 1e-9, 'before');
  const last = [...Array(400).keys()].map(i => i / 10).find(t => at(t) <= down + 1e-6); assert.ok(last >= 25 && last <= 30, `down after ${last} s`);
  const slow = at(5) - at(6), quick = Math.max(...[...Array(300).keys()].map(i => at(i / 10) - at(i / 10 + .1))) * 10; assert.ok(quick > 2 * slow, `${slow} and ${quick} m a second`);
  near(at(9000), 0, 1e-6, 'raised again');
  const bad = check(W, {mesh, steps: 25}).filter(c => !c.ok).map(c => `${c.what} ${c.is ?? ''}`); assert.deepEqual(bad, []);
});

test('each form keeps to its budget', () => {
  for (const name of Object.keys(SIZES)) for (const [form, most] of [['plain', 18000], ['near', 54000], ['far', 3600]]) { const n = made(name, {form}).mesh.idx.length / 3; assert.ok(n <= most, `${name} ${form}: ${n}`); }
});
