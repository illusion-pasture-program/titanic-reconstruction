// Ladders for the walker and the packing of surface pictures. The ladders stand
// in a small steel room made here, so no built ship is needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {crc32, deflateSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Solid} from '../fresh/app/solid.ts';
import {Walker, EYE} from '../fresh/app/walker.ts';
import {sheetOf, packedOf, layers, BIG} from '../fresh/app/sheets.ts';
import {Forms, formAt, shareOf, keepBits, inReach, decked, PLAY, SPAN, MOST} from '../fresh/app/forms.ts';
import {AT, ROOMS, choose, doorways, everyRoom, inside, roomAt, sides, write} from '../fresh/app/mirror.ts';
import {narrow} from '../fresh/narrow.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {proper} from '../fresh/ship/props.mjs';
import '../fresh/ship/modules.mjs';

// --- near and far forms, wells, thin strips, beads ----------------------------
// A row of lamps along -z, looked at by a plain camera of 60 degrees.
function row(places, forms) {
  const at = new Float32Array(places.length * 20); places.forEach(([x, y, z], i) => at.set([x, y, z, 0, 1, 1, 1], i * 20));
  const box = {lo: [-.15, -.15, -.15], hi: [.15, .15, .15]}, list = {lamp: {...box, forms}, 'lamp@near': box, 'lamp@far': box};
  const f = 1 / Math.tan(Math.PI / 6), cam = {eye: [0, 0, 0], view: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], proj: [f / 1.7778, 0, 0, 0, 0, f, 0, 0, 0, 0, 0, -1, 0, 0, .1, 0], focal: 540 * f};
  const F = new Forms({kinds: {list}}, at.buffer); const look = (...how) => ({runs: F.pick([{kind: 'lamp', first: 0, count: places.length}], cam, ...how), rows: F.rows, bits: new Uint32Array(F.changing.buffer)});
  return Object.assign(look, {F, from: d => { cam.eye = [0, 0, places[0][2] + d]; return look; }}); // `from`: the eye so far before the first of them
}
const px = d => Math.hypot(.3, .3, .3) * 540 / Math.tan(Math.PI / 6) / d, FORMS = {near: {kind: 'lamp@near', px: px(1.2)}, far: {kind: 'lamp@far', px: px(9)}};

test('the form follows from the size on the screen, and what is out of view is left out', () => {
  const r = row([[0, 0, -.9], [0, 0, -3], [0, 0, -4], [0, 0, -20], [0, 0, 5], [-40, 0, -5]], FORMS)();
  assert.deepEqual(r.runs.map(q => [q.kind, q.first, q.count]), [['lamp@near', 0, 1], ['lamp', 1, 2], ['lamp@far', 3, 1]]); assert.equal(r.rows, 0);
});

const FRAME = 1 / 60, two = r => r.rows > 0;
test('a thing at rest has one form at every size, also to one who comes to stand at the limit', () => {
  for (let d = .8; d < 14; d *= 1.01) {
    assert.ok(!two(row([[0, 0, -d]], FORMS)()), `still at ${d.toFixed(2)} m`);
    const r = row([[0, 0, -20]], FORMS), mem = r.F.memory(); let t = 5; assert.ok(!two(r.from(d)(t, mem)), 'at first sight nothing mixes');
    for (const from of [d * 1.3, d / 1.3]) { r.from(from)(t += FRAME, mem); t += 1; r.from(from)(t, mem); for (let i = 0; i < 17; i++) r.from(d)(t += FRAME, mem); const at = r(t += FRAME, mem); assert.ok(!two(at) && at.runs.length === 1 && !mem.mixing, `come to rest at ${d.toFixed(2)} m`); }
  }
});

test('a change takes a quarter of a second, its shares make one whole, and the page is told to go on', () => {
  for (const [a, b, goes, comes] of [[3, 1, 'lamp', 'lamp@near'], [1, 3, 'lamp@near', 'lamp'], [3, 12, 'lamp', 'lamp@far'], [12, 3, 'lamp@far', 'lamp'], [1, 12, 'lamp@near', 'lamp@far']]) {
    const r = row([[0, 0, -20]], FORMS), mem = r.F.memory(); let t = 0, both = 0, last = 0; r.from(a)(t, mem);
    const first = r.from(b)(t += FRAME, mem); assert.deepEqual(first.runs.map(q => q.kind), [goes], 'begins from what was there'); assert.ok(mem.mixing);
    while (mem.mixing) {
      const {runs, rows, bits} = r(t += FRAME, mem); if (!rows) { assert.deepEqual(runs.map(q => q.kind), [comes]); continue; }
      both++; assert.deepEqual(runs.map(q => q.kind), [comes, goes]); const [x, y] = [bits[7], bits[27]].map(v => v >>> 16 & 511); assert.equal(x & 255, y & 255, 'the same share'); assert.notEqual(x >> 8, y >> 8, 'one comes, one goes'); assert.ok((x & 255) >= last); last = x & 255;
    }
    assert.ok(both * FRAME <= SPAN && both > 8, `${both} pictures of both`);
  }
});

test('who sways at the limit sees no flicker, and what comes back into view does not mix', () => {
  const r = row([[0, 0, -20]], FORMS), mem = r.F.memory(), kinds = new Set(); let t = 0; r.from(9.1)(t, mem); t += 1; // PLAY either way
  for (let i = 0; i < 300; i++) { const q = r.from(9 * (1 + (PLAY - 1.01) * Math.sin(i / 3)))(t += FRAME, mem); assert.ok(!two(q)); kinds.add(q.runs[0].kind); } assert.equal(kinds.size, 1);
  r.from(-5)(t += FRAME, mem); r.from(-5)(t += FRAME, mem); assert.ok(!two(r.from(3)(t += FRAME, mem)) && !mem.mixing);
  r.from(12)(t += FRAME, mem); mem.forget(); const cut = r.from(1)(t += FRAME, mem); assert.ok(!two(cut) && cut.runs[0].kind === 'lamp@near', 'after a cut');
});

test('a film goes by its own clock: a picture drawn again is the same, whatever was drawn between', () => {
  const r = row([[0, 0, -20]], FORMS), film = r.F.memory(), eye = r.F.memory(), take = (d, t) => { const q = r.from(d)(t, film, true); return JSON.stringify([q.runs, [...r.F.changing.slice(0, q.rows * 20)].map(String), [...q.bits.slice(0, q.rows * 20)]]); };
  take(3, 0); const one = take(1, .1), two = take(1, .2); r.from(9)(77, eye); r(); assert.equal(take(1, .2), two); assert.equal(take(1, .1), one); assert.notEqual(one, two); assert.ok(!r(77.1, eye).rows);
});

test('more changes at once than there is room for are done at once', () => {
  const many = MOST / 2 + 72, r = row(Array.from({length: many}, (_, i) => [0, 0, -20 - i * 1e-4]), FORMS), mem = r.F.memory(); r.from(3)(0, mem); r.from(1)(.02, mem); const q = r(.1, mem); assert.equal(q.rows, MOST); assert.equal(q.runs.filter(v => !v.part).reduce((n, v) => n + v.count, 0), 72);
});

test('the share runs evenly from nothing to all, and the play lies on both sides of the limit', () => {
  assert.equal(shareOf(0), 0); assert.equal(shareOf(SPAN), 1); assert.ok(Math.abs(shareOf(SPAN / 2) - .5) < 1e-9);
  const F = {near: {px: 100}, far: {px: 20}}; assert.deepEqual([99, 101].map(p => formAt(p, F)), [2, 1]); assert.deepEqual([103, 97].map((p, i) => formAt(p, F, i ? 1 : 2)), [2, 1]); assert.deepEqual([19.5, 20.5].map((p, i) => formAt(p, F, i ? 3 : 2)), [2, 3]);
  let last = 0; for (let t = 0; t <= SPAN; t += FRAME) { const b = shareOf(t); assert.ok(b >= last && b - last < .12); last = b; }
  for (const s of [0, 1e-4, .5, 1]) assert.ok((keepBits(s, false) >>> 16) > 0, 'a share of nothing would read as whole');
});

test('down a well one sees the floor; decks to the side stay hidden', () => {
  const eye = [196.4, 2.2, 11.35], floor = {lo: [195, -11, 1.6], hi: [206, 11, 4.57]};
  assert.ok(inReach(floor, eye)); assert.ok(!inReach({lo: [150, -11, 1.6], hi: [162, 11, 4.57]}, eye));
  assert.ok(inReach({lo: [150, -11, 9], hi: [162, 11, 12]}, eye), 'its own deck, however far');
});

test('from the boat deck the chairs under it are left out; from the rail, the sea and the well they are not', () => {
  // The open deck: a well at 20 m up to x 40, then the boat deck at 27.9.
  const W = Array.from({length: 120}, (_, i) => i * 2 - 10 < 40 ? 20 : 27.9), chairs = {lo: [70, -11, 25.1], hi: [84, 11, 26.6]};
  assert.ok(decked(chairs, [100, 5, 29.6], W)); assert.ok(decked(chairs, [77, 5, 29.6], W), 'right above them');
  assert.ok(!decked(chairs, [100, 14, 29.6], W), 'at the rail'); assert.ok(!decked(chairs, [100, -60, 40], W), 'from the sea'); assert.ok(!decked(chairs, [20, 2, 29], W), 'over the well one looks in under the deck');
  assert.ok(!decked(chairs, [100, 5, 26.7], W), 'among them'); assert.ok(!decked({lo: [70, -11, 28], hi: [84, 11, 29]}, [100, 5, 29.6], W), 'what stands on the deck itself'); assert.ok(!decked(chairs, [100, 5, 29.6]), 'nothing known of the deck');
});

test('only strips under 20 mm are marked as thin', () => {
  const strip = w => ({pos: [0, 0, 0, 1, 0, 0, 1, w, 0, 0, w, 0], idx: [0, 1, 2, 0, 2, 3]});
  assert.deepEqual([...narrow(strip(.5))], [0, 0, 0, 0]); assert.deepEqual([...narrow(strip(.03))], [0, 0, 0, 0]);
  const five = narrow(strip(.005)); assert.ok(five.every(v => Math.abs(v - 95) < 2), String(five)); assert.ok(narrow(strip(.0001)).every(v => v > 125));
});

test('a bead gives back its middle, its size and the way of its string', () => {
  const rec = {parent: 'ship', evidence: 'test', status: 'inferred', name: 'Bead'}, draw = (material, out) => { const s = new Ship(); s.part({id: 'bead', ...rec, material}, g => g.bead([1, 2, 3], .006, out)); return s; };
  for (const out of [[1, 0, 0], [.6, .3, -.5], [0, -1, .2]]) {
    const s = draw('store/glass-bead', out), l = Math.hypot(...out), n = s.pos.length / 3; assert.equal(n, 4); assert.equal(s.idx.length, 6);
    for (let i = 0; i < 4; i++) {
      const r = Math.abs(s.uv[i * 2]), mid = [0, 1, 2].map(k => s.pos[i * 3 + k] - s.nrm[i * 3 + k] * Math.SQRT2 * r); assert.ok(Math.abs(r - .006) < 1e-6);
      assert.ok(mid.every((v, k) => Math.abs(v - [1, 2, 3][k]) < 1e-5), String(mid)); assert.ok(Math.abs(Math.abs(s.uv[i * 2 + 1]) - 2 - out[2] / l) < 1e-5);
    }
  }
  assert.throws(() => draw('white', [1, 0, 0]), /kind bead/);
});

test('an object that says its forms wrongly is refused', () => {
  const d = {name: 'x', label: 'X', evidence: 'test', status: 'inferred', mount: 'floor', budget: 10, options: {form: 'plain'}, draw() {}};
  assert.ok(!proper({...d, forms: {near: {with: {form: 'near'}, at: 1}, far: {with: {form: 'far'}, at: 6}}}, 'x'));
  assert.match(proper({...d, forms: {middle: {with: {form: 'a'}, at: 1}}}, 'x'), /near and far/); assert.match(proper({...d, forms: {far: {with: {shape: 1}, at: 6}}}, 'x'), /not in/);
  assert.match(proper({...d, forms: {far: {with: {form: 'far'}}}}, 'x'), /distance/); assert.match(proper({...d, forms: {near: {with: {form: 'near'}, at: 5}, far: {with: {form: 'far'}, at: 6}}}, 'x'), /half as far/);
});

const DT = 1 / 60;
// A solid of plain boxes: [x0, y0, z0, x1, y1, z1].
function solidOf(boxes) {
  const v = [], idx = [];
  const quad = (a, b, c, d) => { const n = v.length / 8; for (const p of [a, b, c, d]) v.push(...p, 0, 0, 0, 0, 0); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (const [a, b, c, d, e, f] of boxes) {
    quad([a, b, f], [d, b, f], [d, e, f], [a, e, f]); quad([a, b, c], [a, e, c], [d, e, c], [d, b, c]);
    quad([a, b, c], [d, b, c], [d, b, f], [a, b, f]); quad([a, e, c], [a, e, f], [d, e, f], [d, e, c]);
    quad([a, b, c], [a, b, f], [a, e, f], [a, e, c]); quad([d, b, c], [d, e, c], [d, e, f], [d, b, f]);
  }
  const nv = v.length / 8, buf = new ArrayBuffer(nv * 32 + idx.length * 4); new Float32Array(buf, 0, v.length).set(v); new Uint32Array(buf, nv * 32).set(idx);
  const at = (k, f) => Math[f](...boxes.flatMap(q => [q[k], q[k + 3]])), box = {lo: [0, 1, 2].map(k => at(k, 'min')), hi: [0, 1, 2].map(k => at(k, 'max'))};
  return new Solid({vertices: nv, indices: idx.length, placed: 0, materials: [{}], kinds: {list: {}}, stands: [], groups: [{out: false, glass: false, from: 0, count: idx.length, ...box}]}, buf, new ArrayBuffer(0), new ArrayBuffer(0));
}
// Rungs and strings of a ladder, as solid as a real one.
function iron(l) {
  const H = l.head[2] - l.foot[2], n = Math.round(H / .3), out = [], along = Math.abs(l.side[1]) > .5, at = k => [0, 1, 2].map(i => l.foot[i] + (l.head[i] - l.foot[i]) * k), w = l.wide / 2;
  for (let i = 1; i <= n; i++) { const [x, y, z] = at(i / n - .5 / n); out.push(along ? [x - w, y - .012, z - .012, x + w, y + .012, z + .012] : [x - .012, y - w, z - .012, x + .012, y + w, z + .012]); }
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const [x, y, z] = at((i + .5) / 12), h = H / 24; out.push(along ? [x + s * w - .01, y - .05, z - h, x + s * w + .01, y + .05, z + h] : [x - .05, y + s * w - .01, z - h, x + .05, y + s * w + .01, z + h]); }
  return out;
}
// The way down to boiler room 6 (runs/machinery-floors.json, way6/C and D):
// landing on G, ladder C, a platform, and ladder D that turns back under C.
const C = {id: 'C', foot: [196.75, 4, 5.96], head: [196.75, 2.75, 9.67], wide: .41, side: [0, 1]};
const D = {id: 'D', foot: [196.95, 2.85, 2.362], head: [196.95, 4.05, 5.96], wide: .41, side: [0, -1]};
// An upright one of 3 m against a wall that ends at the deck above.
const U = {id: 'U', foot: [210, 0, 2.362], head: [210, 0, 5.4], wide: .4, side: [-1, 0]};
const room = [
  [190, -5, 2.2, 215, 8, 2.362],
  [195.95, 1.4, 9.6, 197.3, 2.74, 9.67], [195.95, 1.4, 9.6, 196.3, 3.03, 9.67],
  [196.4, 4.02, 5.9, 197.35, 5, 5.96], [196.4, 3.9, 5.9, 196.7, 5, 5.96],
  [210.17, -5, 2.362, 210.3, 5, 5.35], [210.17, -5, 5.3, 215, 5, 5.4], [190, -5, 5.3, 209.2, -1, 5.4],
  // Walls all round, and a second skin so that a leap would show.
  [189.7, -5.3, 2, 190, 8.3, 13], [215, -5.3, 2, 215.3, 8.3, 13], [189.7, -5.3, 2, 215.3, -5, 13], [189.7, 8, 2, 215.3, 8.3, 13],
];
const all = [C, D, U], solid = solidOf([...room, ...all.flatMap(iron)]);
const S = (at, ladders = all) => { const w = new Walker(solid, ladders); assert.ok(w.place([at[0], at[1], at[2] + EYE]), 'something to stand on'); return w; };
const near = (p, q, by = .5) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < by, f = p => p.map(v => v.toFixed(2)).join();
const eyes = (yaw, pitch = 0) => [Math.cos(pitch) * Math.cos(yaw), Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch)];
// Hold keys for a while: `keys` as [forward, right], by where the eyes point.
function hold(w, look, [fw, rt], seconds, {speed = 2.3, jump = false, until} = {}) {
  const l = Math.hypot(look[0], look[1]), c = look[0] / l, s = look[1] / l, n = Math.hypot(fw, rt) || 1, want = [(c * fw + s * rt) / n * speed * +!!(fw || rt), (s * fw - c * rt) / n * speed * +!!(fw || rt)];
  for (let i = 0; i < seconds / DT; i++) { const z = w.at[2]; w.step(DT, want, jump && i === 0, look); assert.ok(w.at.every(Number.isFinite)); assert.ok(w.on || Math.abs(w.at[2] - z) < .5, 'no leap at ' + f(w.at)); if (until?.(w)) return true; }
  return !until;
}
const N = -Math.PI / 2, P = Math.PI / 2, W = [1, 0], BACK = [-1, 0];

test('without its record nobody climbs a steep ladder, with it he does', () => {
  const bare = S([196.75, 4.5, 5.96], []); hold(bare, eyes(N), W, 4); assert.ok(bare.at[2] < 7, 'stopped by the rungs at ' + f(bare.at));
  const w = S([196.75, 4.5, 5.96]); hold(w, eyes(N), W, 9, {until: w => w.ground && w.at[2] > 9.6});
  assert.ok(w.ground && Math.abs(w.at[2] - 9.67) < .02 && w.at[1] < 2.7, 'on the landing at ' + f(w.at));
});

test('the head goes down again, forwards and backwards', () => {
  for (const [look, keys] of [[eyes(P), W], [eyes(P, -.9), W], [eyes(N), BACK]]) {
    const w = S([196.75, 2.1, 9.67]); hold(w, look, keys, 9, {until: w => w.ground && w.at[2] < 6});
    assert.ok(w.ground && near(w.at, [196.75, 4.4, 5.96], .3), `down at ${f(w.at)}`);
    hold(w, look, [0, 0], 1); assert.ok(w.ground && w.still(), 'and stands');
  }
});

test('W and S go by where one looks', () => {
  const w = S([209, 0, 2.362]); hold(w, eyes(0), W, 1.5); assert.ok(w.on && w.at[2] > 2.6);
  const step = (look, keys) => { hold(w, look, [0, 0], .1); const z = w.at[2]; hold(w, look, keys, .3); return Math.sign(+(w.at[2] - z).toFixed(3)); };
  assert.equal(step(eyes(0), W), 1); assert.equal(step(eyes(0), BACK), -1);
  assert.equal(step(eyes(0, 1), W), 1); assert.equal(step(eyes(0, -1), W), -1); assert.equal(step(eyes(0, -1), BACK), 1);
  assert.equal(step(eyes(Math.PI), W), -1, 'level, back to the ladder'); assert.equal(step(eyes(Math.PI, 1), W), 1, 'looking up');
  assert.equal(step(eyes(P), W), 1, 'looking along the wall');
});

test('A and D do not throw him off, and he hangs still', () => {
  for (const l of all) {
    const w = S([l.foot[0] + l.side[0] * .5, l.foot[1] + l.side[1] * .5, l.foot[2]]), look = eyes(Math.atan2(-l.side[1], -l.side[0])); hold(w, look, W, 1.2); assert.ok(w.on, l.id);
    const at = [...w.at]; for (const k of [[0, 1], [0, -1]]) for (const yaw of [0, .8, -.8, 2]) hold(w, eyes(Math.atan2(look[1], look[0]) + yaw), k, 1);
    assert.ok(w.on && near(w.at, at, .02), `${l.id} moved to ${f(w.at)}`); hold(w, look, [0, 0], 1); assert.ok(w.still());
  }
});

test('he can let go, lands below and can take hold again', () => {
  for (const l of all) {
    const w = S([l.foot[0] + l.side[0] * .5, l.foot[1] + l.side[1] * .5, l.foot[2]]), look = eyes(Math.atan2(-l.side[1], -l.side[0])); hold(w, look, W, 2); assert.ok(w.on && w.at[2] > l.foot[2] + 1, l.id);
    hold(w, look, [0, 0], .02, {jump: true}); assert.equal(w.on, null); hold(w, look, [0, 0], 3); assert.ok(w.ground && w.at[2] >= l.foot[2] - .01, `${l.id} landed at ${f(w.at)}`);
    hold(w, look, BACK, .15); hold(w, look, W, 9, {until: w => w.at[2] > l.head[2] - .05}); assert.ok(w.at[2] > l.head[2] - .06, `${l.id} up again to ${f(w.at)}`);
  }
});

test('all the way down and up by two ladders that share a platform', () => {
  const w = S([196.6, 2.1, 9.67]);
  hold(w, eyes(P), W, 9, {until: w => w.ground && w.at[2] < 6}); assert.ok(near(w.at, [196.75, 4.4, 5.96], .4), 'platform ' + f(w.at));
  // C goes up and D down from the same place, both towards -y: the look says which.
  hold(w, eyes(N, -.8), [0, 0], .3); hold(w, eyes(N, -.8), W, 9, {until: w => w.ground && w.at[2] < 2.5}); assert.ok(w.ground && w.at[1] < 2.7, 'plates ' + f(w.at));
  hold(w, eyes(P), [0, 0], .3); hold(w, eyes(P), W, 9, {until: w => w.ground && w.at[2] > 5.9}); assert.ok(near(w.at, [196.95, 4.45, 5.96], .4), 'platform again ' + f(w.at));
  hold(w, eyes(N), [0, 0], .3); hold(w, eyes(N), W, 9, {until: w => w.ground && w.at[2] > 9.6}); assert.ok(w.ground, 'landing ' + f(w.at));
});

test('one who falls into the opening takes hold; one who walks past does not', () => {
  const w = S([196.45, 2.5, 9.67]); let caught = false; hold(w, eyes(.9), W, 2.5, {speed: 1.2, until: w => caught ||= !!w.on}); assert.ok(caught, 'at ' + f(w.at));
  const past = S([209.55, -2, 2.362]); hold(past, eyes(P), W, 2); assert.ok(!past.on && past.at[1] > 1.5, 'walked by to ' + f(past.at));
});

test('a ladder that ends in the air keeps him, and does not drop him', () => {
  const l = {...U, id: 'air', foot: [200, 0, 2.362], head: [200, 0, 5]}, w = S([199.5, 0, 2.362], [l]);
  hold(w, eyes(0), W, 8); assert.ok(w.on && Math.abs(w.at[2] - 5) < .01, f(w.at)); hold(w, eyes(0), BACK, 8); assert.ok(w.ground && w.at[2] < 2.4, f(w.at));
});

test('no way of pressing keys sticks or loses him', () => {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; const seen = new Set();
  for (const from of [[196.75, 4.5, 5.96], [196.6, 2.1, 9.67], [209, 0, 2.362], [211, 0, 5.4]]) for (let n = 0; n < 60; n++) {
    const w = S(from); let yaw = rnd() * 7;
    for (let i = 0; i < 25; i++) { yaw += (rnd() - .5) * 2; hold(w, eyes(yaw, (rnd() - .5) * 2.4), [Math.floor(rnd() * 3) - 1, Math.floor(rnd() * 3) - 1], rnd() * .8, {speed: rnd() > .7 ? 5.2 : 2.3, jump: rnd() > .8}); if (w.on) seen.add(w.on.l.id); assert.ok(w.at[2] > 2.3, 'fell through to ' + f(w.at)); }
    hold(w, eyes(yaw), [0, 0], 4); assert.ok(w.on || w.ground, 'neither stands nor hangs at ' + f(w.at)); assert.ok(w.still());
  }
  assert.equal(seen.size, 3);
});

const dir = new URL('../public/fresh/', import.meta.url), skip = existsSync(new URL('geometry.bin', dir)) ? false : 'the ship has not been built';
test('every ladder in the built ship joins two floors', {skip}, () => {
  const read = n => { const b = readFileSync(new URL(n, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8'));
  if (!pack.ladders?.length) return; // the build does not record them yet
  const w = new Walker(new Solid(pack, read('geometry.bin'), read('kinds.bin'), read('spots.bin'))), bad = pack.ladders.filter(l => w.floors(l).includes(null));
  assert.deepEqual(bad.map(l => l.id), []);
});

// --- what polish mirrors -------------------------------------------------------
// Two cabins side by side, a corridor along both, a cabin on the deck above.
const CUBES = {a: {lo: [0, 0, 0], hi: [4, 4, 2.5], probe: [2, 2, 1.5]}, b: {lo: [4.1, 0, 0], hi: [8, 4, 2.5], probe: [6, 2, 1.5]}, way: {lo: [0, 4.1, 0], hi: [8, 5.5, 2.5], probe: [4, 4.8, 1.5]}, over: {lo: [0, 0, 2.8], hi: [4, 4, 5.3], probe: [2, 2, 4.3]}};
const leafAt = (angle, a = [4.05, 1, 0], b = [4.05, 1.8, 0]) => ({a, b, angle});
test('a leaf knows the rooms on both its sides, and a shut one joins none', () => {
  assert.deepEqual(sides(leafAt(1), CUBES).sort(), ['a', 'b']); assert.deepEqual(sides(leafAt(1, [1, 4.05, 0], [1.8, 4.05, 0]), CUBES).sort(), ['a', 'way']);
  assert.equal(doorways(['a', 'b'], CUBES, [leafAt(0)], [2, 2, 1.6]).length, 0); assert.equal(doorways(['a', 'b'], CUBES, [leafAt(-1)], [2, 2, 1.6]).length, 1);
  assert.equal(doorways(['a', 'way'], CUBES, [leafAt(1)], [2, 2, 1.6]).length, 0, 'a room without a picture has no doorway');
});
test('the room of the eye comes first, then what an open door shows', () => {
  const eye = [2, 2, 1.6];
  assert.deepEqual(choose(CUBES, [], eye, 'a', 6).slice(0, 1), ['a']); assert.ok(!choose(CUBES, [], eye, 'a', 6).includes('over'), 'no room of the deck above');
  assert.equal(choose(CUBES, [leafAt(1, [1, 4.05, 0], [1.8, 4.05, 0])], [2, 2, 1.6], 'a', 6)[1], 'way');
  const many = Object.fromEntries(Array.from({length: 9}, (_, i) => ['r' + i, {lo: [i, 0, 0], hi: [i + 1, 1, 2.5], probe: [i + .5, .5, 1]}])); assert.equal(choose(many, [], [4.5, .5, 1.6], 'r4', 9).length, ROOMS);
});
test('every plain room gets a picture, a named one keeps its own, and a passage waits for one to stand at the door', () => {
  const box = (id, x0, y0, x1, y1, more) => ({id, lo: [x0, y0, 0], hi: [x1, y1, 2.5], ring: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], ...more});
  const P = everyRoom({a: CUBES.a}, [box('cabin-1', 0, 0, 4, 4), box('cabin-2', 4.1, 0, 8, 4), box('passage', 0, 4.1, 30, 5.5), box('deck', 0, 6, 9, 9, {purpose: 'open promenade'}), box('bath', 5, 1, 6.5, 2.5),
    {...box('bent', 10, 0, 14, 4), ring: [[10, 0], [14, 0], [14, 1], [11, 1], [11, 4], [10, 4]]}]);
  assert.deepEqual(Object.keys(P), ['a', 'cabin-2', 'bath']);
  assert.equal(roomAt(P, [4.05, 3, 1.6]), 'cabin-2'); assert.equal(roomAt(P, [5.5, 2, 1.6]), 'bath', 'the smaller of two'); assert.equal(roomAt(P, [20, 20, 1.6]), undefined);
  assert.ok(!choose(P, [], [12, 2, 1.6], undefined, 12).includes('cabin-2')); assert.ok(choose(P, [], [9, 2, 1.6], undefined, 12).includes('cabin-2'));
});
test('the picture of an L-shaped room is taken inside it, not in the cabin next door (#2182)', () => {
  const ell = {id: 'ell', lo: [0, 0, 0], hi: [4, 4, 2.5], ring: [[0, 0], [4, 0], [4, 1.5], [1.5, 1.5], [1.5, 4], [0, 4]]}, next = {id: 'next', lo: [1.6, 1.6, 0], hi: [4, 4, 2.5], ring: [[1.6, 1.6], [4, 1.6], [4, 4], [1.6, 4]]};
  const asked = {lo: [0, 0, 0], hi: [4, 4, 2.5], probe: [2, 2, 1.6]}, got = everyRoom({ell: asked}, [ell, next]).ell.probe, [x, y, z] = got;
  assert.ok(x < 1.5 || y < 1.5, `still outside: ${got}`); assert.ok(x > .5 && y > .5 && Math.min(x, y) < 1, `too near a wall: ${got}`); assert.equal(z, 1.6);
  const well = {...asked, probe: [1, 1, 1.6]}; assert.equal(inside(well, [ell, next]), well, 'a place inside is left alone');
  assert.equal(inside(asked, []), asked, 'a room the plan does not know is left alone');
});
test('what gets no daylight counts as indoors in every pass that asks (#2111, #2182)', () => {
  const read = n => readFileSync(new URL(`../fresh/app/${n}.wgsl`, import.meta.url), 'utf8');
  for (const n of ['scene', 'glass']) for (const l of read(n).split('\n').filter(l => /misted\(/.test(l) && /f\.indoors/.test(l))) assert.match(l, /shut\(f\.indoors, f\.day\)/, `${n}: ${l.trim()}`);
  assert.match(read('scene'), /let indoors = shut\(f\.indoors, f\.day\)/);
});
test('rooms and doorways are written where the shader reads them', () => {
  const f = new Float32Array(AT.end), pictures = {a: {layer: 0, unit: 1}, b: {layer: 7, unit: 4}};
  write(f, ['a', 'way', 'b'], CUBES, n => pictures[n], [leafAt(1)], [2, 2, 1.6], 2);
  assert.deepEqual([...f.slice(AT.rooms, AT.rooms + 12)], [0, 0, 0, 0, 4, 4, 2.5, 2, 2, 2, 1.5, 0]); // the first layer counts too
  assert.equal(f[AT.rooms + 12 + 3], 7); assert.equal(f[AT.rooms + 12 + 7], .5, 'drawn in another unit of light'); assert.equal(f[AT.rooms + 24 + 3], -1);
  assert.equal(f[AT.size + 3], 1); assert.deepEqual([f[AT.doorways + 3], f[AT.doorways + 7]].sort(), [0, 1]); assert.equal(f[AT.doorways + 8 + 3], -9);
  write(f, [], CUBES, n => pictures[n], [leafAt(1)], [2, 2, 1.6]); assert.ok([0, 1, 2, 3].every(i => f[AT.rooms + i * 12 + 3] === -1) && f[AT.size + 3] === 0, 'a picture of a room mirrors no room');
});

// --- surface pictures --------------------------------------------------------
function png(size, note) {
  const chunk = (k, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(k, 4, 'latin1'); d.copy(b, 8); return b; }, head = Buffer.alloc(13); head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head[8] = 8; head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), ...(note ? [chunk('tEXt', Buffer.from(note, 'latin1'))] : []), chunk('IDAT', deflateSync(Buffer.alloc(9)))]);
}
test('a picture says how wide it is and how it is packed', () => {
  assert.deepEqual(sheetOf(png(1024)), {width: 1024, height: 1024, maps: false});
  assert.deepEqual(sheetOf(png(2048, 'maps\0occlusion metal')), {width: 2048, height: 2048, maps: true});
  assert.equal(sheetOf(png(1024, 'maps\0something else')).maps, false); assert.throws(() => sheetOf(Buffer.alloc(40)), /not a PNG/);
  const s = n => ({width: n, height: n, maps: false}), l = layers([['a', 1024], ['b', 2048], ['c', 1024], ['d', 2048]].map(([name, n]) => ({name, color: s(n), normal: s(n)})));
  assert.deepEqual(l.slot, [0, BIG, 1, BIG + 1]); assert.throws(() => layers([{name: 'odd', color: s(1024), normal: s(2048)}]), /odd/);
});

const packer = new URL('../fresh/pack/target/release/fresh-pack' + (process.platform === 'win32' ? '.exe' : ''), import.meta.url);
test('surfaces are packed for the card, all sizes, and only when they changed', {skip: !existsSync(packer) && 'the packer is not built: node fresh/pack.mjs'}, () => {
  const folder = mkdtempSync(join(tmpdir(), 'fresh-pack-')), run = (...a) => spawnSync(fileURLToPath(packer), [folder, ...a], {encoding: 'utf8'});
  // A true PNG of 16 x 16, half white and half black, left and right.
  const chunk = (k, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(k, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const draw = (note, v) => { const head = Buffer.from([0, 0, 0, 16, 0, 0, 0, 16, 8, 6, 0, 0, 0]), row = Buffer.from([0, ...Array.from({length: 64}, (_, i) => i < 32 ? v : 0)]); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), ...(note ? [chunk('tEXt', Buffer.from('maps\0occlusion metal', 'latin1'))] : []), chunk('IDAT', deflateSync(Buffer.concat(Array(16).fill(row)))), chunk('IEND', Buffer.alloc(0))]); };
  try {
    writeFileSync(join(folder, 'a.color.png'), draw(false, 255)); writeFileSync(join(folder, 'a.normal.png'), draw(true, 255));
    assert.equal(run('--check').status, 1); assert.match(run().stdout, /2 of 2 pictures packed/); assert.match(run().stdout, /0 of 2/); assert.equal(run('--check').status, 0);
    const read = n => { const b = readFileSync(join(folder, n)); return packedOf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }, c = read('a.color.bin'), n = read('a.normal.bin');
    assert.deepEqual([c.width, c.maps, n.maps, c.png], [16, false, true, statSync(join(folder, 'a.color.png')).size]);
    assert.deepEqual(c.levels.map(l => [l.size, l.bytes]), [[16, 256], [8, 64], [4, 16], [4, 16], [4, 16]]);
    writeFileSync(join(folder, 'a.color.png'), draw(false, 254)); assert.match(run('--check').stderr, /a\.color/); assert.match(run().stdout, /1 of 2/);
    assert.equal(packedOf(new ArrayBuffer(200)), null);
  } finally { rmSync(folder, {recursive: true}); }
});

test('both pictures of every surface are of one size, with four channels', {skip}, () => {
  const tex = new URL('tex/', dir), names = readdirSync(tex).filter(n => n.endsWith('.normal.png'));
  for (const n of names) { const b = readFileSync(new URL(n, tex)), s = sheetOf(b), c = sheetOf(readFileSync(new URL(n.replace('.normal', '.color'), tex))); assert.equal(s.width, c.width, n); assert.ok([1024, 2048].includes(s.width), n); assert.equal(b[25], 6, n + ' has four channels'); }
});
