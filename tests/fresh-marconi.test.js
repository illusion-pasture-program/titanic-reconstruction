// The wireless rooms: what her photograph measured, sizes that were withheld from its camera,
// true ratios of the machines, and both ends of every lead.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JOINTS, STRIP, DESK, SHELF, LEADS, views, before} from '../fresh/ship/trades/marconi.mjs';
import {DISC} from '../fresh/ship/props/marconi-generator.mjs';
import {roomOf} from '../fresh/ship/plan.mjs';

const read = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const P = read('../fresh/crew/photos/marconi.json'), LIST = read('../fresh/crew/props/list.json').objects.filter(o => o.place === 'marconi');
const c = P.camera, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => a.map(v => v / Math.hypot(...a)), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const f = unit(c.forward), r = unit(X(f, c.up)), u = X(r, f), see = p => { const d = p.map((v, i) => v - c.eye[i]), t = dot(d, f); return [c.size[0] / 2 + c.focal * dot(d, r) / t, c.size[1] / 2 - c.focal * dot(d, u) / t]; };

test('the camera stands in the forward doorway, which it was not told', () => {
  assert.ok(Math.abs(c.eye[0] - roomOf('boat-marconi').box[2]) < .31, `eye at x ${c.eye[0]}`);
  assert.ok(c.eye[1] > .317 && c.eye[1] < 1.087, `eye at y ${c.eye[1]}`);
});
test('joints of the boards fall where the plate has them', () => {
  for (const [y, at] of JOINTS.map((y, i) => [y, [355, 617, 879][i]])) { const [x] = see([170.027, y, 30.4]); assert.ok(Math.abs(x - at) < 14, `joint at y ${y} is drawn at ${x.toFixed(0)}, hers ${at}`); }
  assert.ok(Math.abs(STRIP - .035) < .006);
});
test('desk for a sitting man, shelf under the boxes, walls of the plan', () => {
  const R = roomOf('boat-marconi'); assert.ok(Math.abs(DESK.top - R.floor(170.5) - .76) < .03); assert.ok(DESK.front < R.box[2] - 1.2);
  assert.ok(SHELF.y[0] > R.box[1] && SHELF.y[1] < 0 && Math.abs(SHELF.top - R.floor(170.1) - 1.5) < .03);
});
test('the discharger makes 560 sparks a second on the shaft of the machine', () => {
  assert.equal(DISC.studs * DISC.turns / 60, 560); assert.ok(Math.abs(DISC.r * 2 - .254) < .001);
});
test('sizes of the instruments are those of the museums', () => {
  const size = n => LIST.find(o => o.name === 'marconi-' + n).size;
  assert.ok(Math.abs(size('coil')[1] - .625) < .003); assert.ok(Math.abs(size('tuner')[1] - .48) < .01);
});
test('every lead has two ends, and none ends in the word unknown', () => {
  for (const l of LEADS) { assert.equal(l.length, 3, l[0]); for (const e of l.slice(1)) assert.ok(e && !/unknown|\?/.test(e), l[0]); }
  assert.equal(new Set(LEADS.map(l => l[0])).size, LEADS.length);
});
test('what is not made yet is named as waiting and has a size', () => {
  const left = LIST.filter(o => o.state === 'waiting'); assert.ok(left.length >= 7);
  for (const o of LIST) { assert.equal(o.size.length, 3, o.name); assert.ok(o.sizeFrom, o.name); }
  assert.equal(typeof before, 'function'); assert.ok(Object.keys(views).length >= 6);
});
