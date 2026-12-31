// The owner's feedback is kept whole, and the review tour names only what exists.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {places, piece} from '../fresh/app/compare.ts';
import {pairs as list} from '../fresh/crew/compare.mjs';
import {add, all, change} from '../fresh/crew/notes.mjs';

const pairs = list();
const root = join(import.meta.dirname, '..'), tour = JSON.parse(readFileSync(join(root, 'fresh/crew/tour.json'), 'utf8'));
const inside = f => { const dir = mkdtempSync(join(tmpdir(), 'notes-')); try { f(dir); } finally { rmSync(dir, {recursive: true, force: true}); } };

test('a note keeps its words, its thing and its picture', () => inside(dir => {
  const n = add({kind: 'note', text: '  too <b>red</b> “here”\nand there  ', about: ['Colour'], pack: 'fresh-x', thing: {name: 'Table'}, stop: 'b58'}, Buffer.from([1, 2, 3]), dir), [r] = all(dir);
  assert.equal(n.id, 1); assert.equal(r.text, 'too <b>red</b> “here”\nand there'); assert.deepEqual(r.about, ['Colour']); assert.equal(r.thing.name, 'Table'); assert.equal(r.stop, 'b58'); assert.equal(r.state, 'open');
  assert.deepEqual([...readFileSync(join(dir, r.picture))], [1, 2, 3]);
}));
test('notes never take each other’s number', () => inside(dir => {
  for (let i = 0; i < 12; i++) add({text: 'n' + i}, null, dir);
  assert.deepEqual(all(dir).map(n => n.id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]); assert.equal(all(dir)[11].text, 'n11');
}));
test('empty notes and odd verdicts are refused', () => inside(dir => {
  assert.throws(() => add({text: '  '}, null, dir), /empty/); assert.throws(() => add({kind: 'verdict', verdict: 'fine', stop: 'b58'}, null, dir), /good or work/);
  assert.equal(add({about: ['Light']}, null, dir).text, ''); assert.equal(add({kind: 'verdict', verdict: 'work', stop: 'b58'}, null, dir).verdict, 'work');
}));
test('only the owner accepts, reopens or takes back, and nothing is lost', () => inside(dir => {
  add({text: 'x'}, null, dir);
  for (const state of ['accepted', 'withdrawn', 'open']) assert.throws(() => change(1, {state}, 'crew', dir), /only the owner/);
  assert.equal(change(1, {state: 'done', text: 'mended'}, 'crew', dir).answer, 'mended'); change(1, {state: 'open'}, 'owner', dir); change(1, {state: 'withdrawn'}, 'owner', dir);
  const [n] = all(dir); assert.equal(n.state, 'withdrawn'); assert.equal(n.text, 'x'); assert.deepEqual(n.history.map(h => h.to), ['done', 'open', 'withdrawn']); assert.deepEqual(readdirSync(dir), ['0001.json']);
  assert.throws(() => change(1, {state: 'gone'}, 'owner', dir), /no such state/); assert.throws(() => change(9, {state: 'open'}, 'owner', dir), /no note/);
}));
test('every stop of the tour has something to show and to ask', () => {
  assert.equal(new Set(tour.stops.map(s => s.id)).size, tour.stops.length);
  for (const s of tour.stops) {
    assert.ok(s.title && s.text && (s.shots.length || s.compare), s.id); assert.ok(!s.compare || pairs.some(p => p.id === s.compare), `${s.id}: no photograph ${s.compare}`);
    for (const q of s.shots) assert.ok(q.view || q.eye?.length === 3 && q.target?.length === 3, s.id);
  }
});
test('every photograph has a true camera and says what it is', () => {
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0); assert.equal(new Set(pairs.map(p => p.id)).size, pairs.length);
  for (const p of pairs) {
    const c = p.camera; assert.ok(p.title && p.ship && p.credit && Array.isArray(p.differs), p.id); assert.ok(p.film ? p.page && p.make : existsSync(join(root, 'fresh/crew/tour', p.id + '.jpg')), p.id + ' has no picture');
    assert.ok(Math.abs(Math.hypot(...c.forward) - 1) < 1e-3 && Math.abs(Math.hypot(...c.up) - 1) < 1e-3 && Math.abs(dot(c.forward, c.up)) < 1e-3, p.id + ': the camera is bent'); assert.ok(c.focal > 0 && c.crop[2] > 0 && c.crop[3] > 0 && c.up[2] > .9, p.id);
    if (p.film) continue;
    // The picture on the page has the shape of the camera, or the two would not lie on each other.
    const b = readFileSync(join(root, 'fresh/crew/tour', p.id + '.jpg')); let i = 2; while (!(b[i + 1] >= 0xc0 && b[i + 1] <= 0xc2)) i += 2 + b.readUInt16BE(i + 2);
    assert.ok(Math.abs(b.readUInt16BE(i + 7) / b.readUInt16BE(i + 5) / (c.crop[2] / c.crop[3]) - 1) < .005, p.id + ' has another shape than its camera');
  }
});
test('two pictures lie beside or on each other, and zoom about the pointer', () => {
  const wide = places({x: 354, y: 12, w: 1554, h: 1000}, 1.36, 'side'), tall = places({x: 0, y: 0, w: 600, h: 1400}, 1.6, 'side'); assert.equal(wide[0].y, wide[1].y); assert.equal(tall[0].x, tall[1].x);
  for (const [a, b] of [wide, tall]) { assert.ok(b.x >= a.x + a.w || b.y >= a.y + a.h, 'they overlap'); assert.deepEqual([a.w, a.h], [b.w, b.h]); }
  const [a, b] = places({x: 0, y: 0, w: 900, h: 500}, 1.36, 'wipe'); assert.deepEqual(a, b); assert.ok(a.h <= 500.001 && a.w <= 900.001);
  const whole = [0, 0, 5000, 3677], z = piece(whole, whole, 4, .25, .6), at = (c, u, v) => [c[0] + u * c[2], c[1] + v * c[3]];
  assert.ok(at(z, .25, .6).every((v, i) => Math.abs(v - at(whole, .25, .6)[i]) < 1e-6)); assert.equal(z[2], 1250); assert.deepEqual(piece(whole, z, .01, .5, .5), whole);
  const far = piece(whole, z, 1, 0, 0, -9, -9); assert.deepEqual(far.slice(0, 2).map(Math.round), [3750, Math.round(3677 * .75)]); assert.ok(piece(whole, z, 1e6, .5, .5)[2] > 300);
});
const pack = join(root, 'public', process.env.PACK ?? 'fresh-draft', 'ship.json'); // the build the owner is shown
test('the ship has every view the tour asks for', {skip: !existsSync(pack) && 'not built'}, () => {
  const {views} = JSON.parse(readFileSync(pack, 'utf8')); assert.deepEqual(tour.stops.flatMap(s => s.shots).filter(q => q.view && !views[q.view]).map(q => q.view), []);
});
