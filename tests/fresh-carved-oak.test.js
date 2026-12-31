// Carved oak is the oak beside it, in light as well. The leaf bands of the grand staircase
// looked like pewter: the stuff was right, but what hung on a wall kept .62 to .78 of its
// light, and it mirrored the dome 14 times as bright as all the light that came to it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MATERIALS} from '../fresh/ship/materials.mjs';
import * as S from '../fresh/ship/palette/store.mjs';
import {read, write} from '../fresh/ends.mjs';
import {openTo, overOpen} from '../fresh/stood.mjs';

const page = readFileSync(new URL('../fresh/app/scene.wgsl', import.meta.url), 'utf8');
const colour = n => MATERIALS[n].tint.map((v, i) => v * S.meanOf(MATERIALS[n].tex)[i]), light = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
// The limit as the page has it, with its own numbers.
const found = /let wide = min\(([\d.]+) \* rough \* rough, ([\d.]+)\); let part = wide \* wide \/ \(1\.0 \+ wide \* wide\) \* max\(dot\(r, gn\), ([\d.]+) \* wide\);\s+about \*= min\(1\.0, have \/ max\(part \* dot\(about, vec3f\(0\.333\)\), 1e-9\)\);/.exec(page);
const partOf = (rough, cos) => { const [k, most, flat] = found.slice(1).map(Number), w = Math.min(k * rough * rough, most); return w * w / (1 + w * w) * Math.max(cos, flat * w); };

test('carved oak has the colour of the plain oak beside it', () => {
  const oak = colour('store/oak');
  for (const n of ['store/oak-carved', 'stairsCarved', 'stairsLeafBeam', 'stairsLeafRail', 'loungeCarved', 'secondCarved', 'secondSmokeCarved']) {
    const c = colour(n), k = light(c) / light(oak);
    // A flat face with a drawn pattern has its hollows in the drawing, and nowhere else.
    assert.ok(k > (MATERIALS[n].tex === 'scroll' ? .7 : .85) && k < 1.05, `${n}: ${k.toFixed(2)} of plain oak`);
    assert.ok(Math.abs(c[0] / c[2] / (oak[0] / oak[2]) - 1) < .05, `${n} has another hue than plain oak`);
  }
});

test('a carving on a wall is as light as the wall, whichever way it leans', () => {
  // As the page adds it up: own light, by the light of the room on that side.
  for (const up of [0, -.7, .4]) {
    const b = Buffer.alloc(8), folds = .93; write(b, 0, [1, 1, 1].map(v => v * folds * openTo(up))); overOpen(b, 1, () => up);
    const k = read(b, 0)[1]; assert.ok(k > .9 && k < 1, `leaning by ${up} it keeps ${k.toFixed(2)}, its folds leave it ${folds}`);
  }
});

test('a dome over the edge of the view counts in the light a wall gets', () => {
  // comesFrom() with the page's own cones, against the true sum over the half sphere.
  const f = /fn comesFrom[\s\S]*?\n}/.exec(page)?.[0]; assert.ok(f, 'comesFrom() is gone from fresh/app/scene.wgsl'); assert.match(page, /clamp\(have \/ max\(comesFrom\(at\), vec3f\(1e-6\)\)/, 'each colour is scaled for itself');
  const mid = +/sum = ([\d.]+) \*/.exec(f)[1], [, wide, turn, up, out] = /sum \+= ([\d.]+)/.exec(f) && [0, +/sum \+= ([\d.]+)/.exec(f)[1], +/let a = ([\d.]+)/.exec(f)[1], +/([\d.]+) \* facing/.exec(f)[1], +/([\d.]+) \* \(cos/.exec(f)[1]];
  assert.ok(Math.abs(mid + 5 * wide - 1) < 1e-9, 'the shares make one'); assert.ok(Math.abs(5 * turn - 2 * Math.PI) < 1e-5 && Math.abs(up * up + out * out - 1) < 1e-5);
  // A wall looks along x in a hall of 1; a dome of 40 fills all that is 35 degrees and more above the level.
  const L = d => d[2] > Math.sin(35 * Math.PI / 180) ? 40 : 1; let all = 0, true_ = 0;
  for (let i = 0; i < 300; i++) for (let j = 0; j < 600; j++) { const c = (i + .5) / 300, s = Math.sqrt(1 - c * c), a = (j + .5) / 600 * 2 * Math.PI; all += c; true_ += c * L([c, s * Math.cos(a), s * Math.sin(a)]); }
  // The soft picture of the page has some 45 degrees to a look: the mean over such a cone.
  const soft = d => { let n = 0, t = 0; for (let i = 0; i < 40; i++) for (let j = 0; j < 80; j++) { const z = (i + .5) / 40 * 2 - 1, s = Math.sqrt(1 - z * z), a = (j + .5) / 80 * 2 * Math.PI, e = [s * Math.cos(a), s * Math.sin(a), z]; if (e[0] * d[0] + e[1] * d[1] + e[2] * d[2] > Math.cos(Math.PI / 6)) { n++; t += L(e); } } return t / n; };
  // `side` for a wall is level, `over` upright.
  let sum = mid * soft([1, 0, 0]); for (let i = 0; i < 5; i++) { const a = turn * i; sum += wide * soft([up, out * Math.sin(a), out * Math.cos(a)]); }
  const k = sum / (true_ / all); assert.ok(k > .6 && k < 1.6, `the page finds ${k.toFixed(2)} of what comes`); assert.ok(soft([1, 0, 0]) / (true_ / all) < .3, 'one look straight ahead misses the dome: that was the fault');
});

test('nothing dull mirrors more light than comes to it', () => {
  assert.ok(found, 'the limit is gone from shade() in fresh/app/scene.wgsl');
  // The part of a cone in all that comes, summed up afresh: rays over the half sphere.
  for (const rough of [.3, .4, .484]) for (const deg of [0, 30, 50]) {
    const half = Math.atan(Math.min(2.6 * rough * rough, .65)), lean = deg * Math.PI / 180, ax = [Math.sin(lean), 0, Math.cos(lean)]; let sum = 0, all = 0;
    for (let i = 0; i < 4000; i++) for (let j = 0; j < 180; j++) { const z = (i + .5) / 4000, s = Math.sqrt(1 - z * z), a = (j + .5) / 180 * 2 * Math.PI; all += z; if (s * Math.cos(a) * ax[0] + z * ax[2] > Math.cos(half)) sum += z; }
    assert.ok(Math.abs(partOf(rough, Math.cos(lean)) / (sum / all) - 1) < .04, `rough ${rough}, ${deg} degrees: ${partOf(rough, Math.cos(lean)).toFixed(3)}, ${(sum / all).toFixed(3)} is right`);
  }
  assert.ok(1 / partOf(.484, 1) < 4, 'carved oak under the dome: 14 times was the fault');
  assert.ok(1 / partOf(.12, .5) > 1000, 'varnish and glass are left alone');
});
