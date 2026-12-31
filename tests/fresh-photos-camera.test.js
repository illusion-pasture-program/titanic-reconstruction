// The solver finds a camera that is known, from points, single readings and
// edges, also when the plate was shifted in the camera as the builders' were.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const eye = [150, 2, 27], yaw = .12, tip = -.03, focal = 1100, mid = [597, 369], dots = [1200, 905];
const f = [Math.cos(tip) * Math.cos(yaw), Math.cos(tip) * Math.sin(yaw), Math.sin(tip)], r = [Math.sin(yaw), -Math.cos(yaw), 0];
const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const put = p => { const d = p.map((v, i) => v - eye[i]), t = dot(d, f); return [mid[0] + focal * dot(d, r) / t, mid[1] - focal * dot(d, u) / t]; };

function solve(marks, more = {}) {
  const at = mkdtempSync(join(tmpdir(), 'photo-fit-')), file = join(at, 'set.json');
  try {
    writeFileSync(file, JSON.stringify({dots, marks, start: {eye: [151, 1.5, 27.4], target: [160, 2, 27], fov: 50}, ...more}));
    execFileSync('python', [join(import.meta.dirname, '../fresh/crew/photos.py'), 'fit', file], {encoding: 'utf8'}); return JSON.parse(readFileSync(file, 'utf8')).camera;
  } finally { rmSync(at, {recursive: true}); }
}
const point = p => ({what: 'corner', xyz: p, uv: put(p)}), post = p => ({what: 'post', xyz: p, uv: [put(p)[0], null]});
const edge = (a, b) => ({what: 'edge', xyz: [a, b], line: [.1, .5, .8].map(t => put(a.map((v, i) => v + (b[i] - v) * t)))});
const marks = [point([158, 4, 28]), point([163, -1, 26]), point([170, 5, 29]), point([161, 1, 29]), post([156, 3, 27]), post([166, 0, 27]), edge([157, 4, 25.5], [175, 4, 25.5]), edge([158, 0, 25], [158, 0, 29]), edge([159, 0, 29.5], [174, 5, 29.5])];

test('a shifted plate: camera and middle are found', () => {
  const c = solve(marks, {middle: 'free'});
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(c.eye[i] - eye[i]) < .03, `eye ${c.eye}`);
  assert.ok(Math.abs(c.focal - focal) < 6, `focal ${c.focal}`);
  assert.ok(Math.hypot(c.size[0] / 2 - mid[0], c.size[1] / 2 - mid[1]) < 6, `middle ${c.size}`);
});

test('held at the middle of the print, the same plate does not fit, and the miss says so', () => assert.ok(solve(marks).rms > 1));

test('a place in doubt is found, and edges known only by their direction hold the camera', () => {
  const plumb = p => ({what: 'plumb', along: 'z', line: [0, 1, 2.5].map(d => put([p[0], p[1], p[2] + d]))}), run = p => ({what: 'fore and aft', along: 'x', line: [0, 4, 9].map(d => put([p[0] + d, p[1], p[2]]))});
  const c = solve([point([158, 4, 28]), point([163, -1, 26]), point([170, 5, 29]), {what: 'ours is wrong', xyz: ['post', 1, 29], uv: put([161, 1, 29])}, {what: 'its foot', xyz: ['post+0.5', 1, 25.5], uv: put([161.5, 1, 25.5])},
    plumb([157, 3.5, 26]), plumb([159, -1, 26]), run([157, 5, 29.5]), run([158, -1.5, 25.4])], {middle: 'free', unknown: {post: 160}});
  assert.ok(Math.abs(c.found.post[0] - 161) < .05, `post ${c.found.post}`);
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(c.eye[i] - eye[i]) < .05, `eye ${c.eye}`);
});

test('too few readings are refused', () => assert.throws(() => solve(marks.slice(0, 4)), /too few/));
