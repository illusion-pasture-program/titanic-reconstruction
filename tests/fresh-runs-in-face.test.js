// Two faults that look alike on a wall. A run half sunk in its face: crew/tools/runs-in-face.mjs finds those.
// And a bare cable on the face: the dark line of walk-2, note 184, was one, 3 mm before the panelling, so
// that tool does NOT find it; the second test holds that one cable out of the passage.
import test from 'node:test';
import assert from 'node:assert/strict';
import {inFace, liveRuns} from '../fresh/crew/tools/runs-in-face.mjs';

// The end wall of the officers' passage, its lining at x 169.912, looking aft: two triangles.
const X = 169.912, [y0, y1, z0, z1] = [.9, 4, 28.5, 30.95], wall = [[[X, y0, z0], [X, y0, z1], [X, y1, z1], 'wall'], [[X, y0, z0], [X, y1, z1], [X, y1, z0], 'wall']];
const run = (x, r = .009) => [{id: 'r', line: [[x, 1, 30.7], [x, 3.5, 30.7]], r}];

test('a run half sunk in a wall is found; one clear of it, let in whole, or square through it is not', () => {
  const sunk = inFace(wall, run(X - .002)); assert.equal(sunk.length, 1); assert.ok(Math.abs(sunk[0].long - 2.5) < .1, `${sunk[0].long} m`);
  for (const [name, x] of [['clear', X - .03], ['on the face', X - .012], ['let in whole', X + .03]]) assert.equal(inFace(wall, run(x)).length, 0, name);
  assert.equal(inFace(wall, [{id: 'r', line: [[169, 2, 30], [171, 2, 30]], r: .009}]).length, 0, 'square through');
});

test('no part of the cable of the message tubes hangs in the passage behind the door by the clock', () => {
  const [r] = liveRuns().filter(r => r.id === 'el/signal/message-tube'), bad = [];
  for (let i = 1; i < r.line.length; i++) for (let k = 0; k <= 40; k++) { const p = r.line[i].map((v, j) => v + (r.line[i - 1][j] - v) * k / 40); if (p[0] > 166 && p[0] < 169.92 && p[1] > 3.04 && p[1] < 3.93) bad.push(p.map(v => v.toFixed(2)).join()); }
  assert.deepEqual(bad, []);
});
