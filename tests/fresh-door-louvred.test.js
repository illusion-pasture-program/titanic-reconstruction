// The two louvred doors: fresh/ship/props/passage-door-louvred.mjs and
// door-corridor-louvred.mjs, with _door-louvred.mjs between them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {through} from '../fresh/ship/works.mjs';
import {crossings} from '../fresh/ship/works-check.mjs';
import {Works as Page} from '../fresh/app/works.ts';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps} from '../fresh/ship/props.mjs';
import {D as P} from '../fresh/ship/props/passage-door-louvred.mjs';
import {D as C} from '../fresh/ship/props/door-corridor-louvred.mjs';
import {nameOf, GAP} from '../fresh/ship/props/_door-louvred.mjs';

SETTINGS.sheets = 'own'; SETTINGS.mesh = true;
const DOORS = {'passage-door-louvred': P, 'door-corridor-louvred': C}, props = await loadProps({only: Object.keys(DOORS)});
const made = (name, o = {}, pose) => { const m = props.make(new Ship(), name, {with: o, pose}); assert.ifError(m.error); return m; };
const each = f => { for (const [name, D] of Object.entries(DOORS)) for (const breadth of D.breadths) for (const hand of [1, -1]) f(name, D, breadth, hand, props.found.get(name).def.works); };
const states = (W, n = 25) => Object.values(W.drives).flatMap(D => Array.from({length: n}, (_, i) => { const x = D.from + (D.to - D.from) * i / (n - 1); return {d: D.name, x, v: W.at(x, {drive: D.name})}; }));

test('nothing passes through anything, for every breadth and both hands', () => {
  each((name, D, breadth, hand, W) => assert.deepEqual(crossings(W, made(name, {breadth, hand}).mesh, states(W)).filter(c => !c.ok).map(c => c.what + ' ' + c.says), [], `${name} ${breadth} ${hand}`));
});

test('the knob draws the latch before the leaf stirs, and lets it out again', () => {
  each((name, D, w, hand, W) => {
    const k = nameOf(w, hand), at = x => { const v = W.at(x); return n => W.reading(v, n + k); };
    assert.ok(at(0)('latch') === 0 && at(0)('leaf') === 0); assert.ok(at(12)('latch') > .0105 && Math.abs(at(12)('leaf')) < 1e-9);
    assert.ok(at(100)('leaf') > 85 && Math.abs(at(100)('latch')) < 1e-9 && Math.abs(at(100)('knob')) < 1e-9);
    // While any of the edge is still within the jamb the latch is clear of its keep.
    for (let x = 12; x < 18; x += .5) assert.ok(at(x)('latch') > .0105);
  });
});

test('the bolts go into the jamb, and whoever opens turns them back', () => {
  each((name, D, w, hand, W) => {
    const k = nameOf(w, hand), key = W.at(360, {drive: 'key'}), bolt = W.at(90, {drive: 'bolt'});
    assert.ok(W.reading(key, 'dead' + k) > GAP + .005); assert.ok(W.reading(bolt, 'snib' + k) > GAP + .005);
    assert.ok(Math.abs(W.reading(W.at(50, {start: key}), 'dead' + k)) < 1e-9); assert.ok(Math.abs(W.reading(W.at(50, {start: bolt}), 'snib' + k)) < 1e-9);
  });
});

test('the leaf goes to the side it should', () => {
  each((name, D, w, hand, W) => { const v = W.at(100), far = [D.F, hand * w * .45, 0], x = through(W.place(v, 'leaf' + nameOf(w, hand)), far)[0] - D.F; assert.ok(D.into === 'back' ? x < -.5 : x > .5, `${name} ${w} ${hand}: ${x}`); });
});

// A ray through the triangles: is there a way from the one side to the other?
function open({pos, idx}, o, d) {
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => pos.slice(idx[i + k] * 3, idx[i + k] * 3 + 3)), s = (p, q) => p.map((v, k) => v - q[k]), x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], t = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const u = s(b, a), v = s(c, a), h = x(d, v), e = t(u, h); if (Math.abs(e) < 1e-14) continue; const q = s(o, a), m = t(q, h) / e; if (m < 0 || m > 1) continue; const r = x(q, u), n = t(d, r) / e; if (n < 0 || m + n > 1) continue; if (t(v, r) / e > 0) return false;
  }
  return true;
}
test('air and light pass between the louvres, but nobody sees straight through', () => {
  // Where to look, and which way: across the slats, over the lip of one and under the next.
  const slats = [['passage-door-louvred', .3, 1, 0], ['passage-door-louvred', -.80, 0, 1], ['door-corridor-louvred', -.55, -1, 0]];
  for (const [name, z, y, up] of slats) {
    const {mesh} = made(name, {form: 'near'}), F = DOORS[name].F; let ways = 0, straight = 0;
    for (let i = 0; i < 40; i++) {
      const s = i / 40 * .047; if (open(mesh, up ? [.5, 0, z + s] : [.5, s, z], [-1, 0, 0])) straight++;
      for (const deg of [60, 68, 74, 78]) { const a = deg * Math.PI / 180, d = [-Math.cos(a), Math.sin(a) * y, Math.sin(a) * up], r = .02 / Math.cos(a), at = up ? [F, 0, z + s] : [F, s, z]; if (open(mesh, at.map((v, k) => v - d[k] * r), d)) ways++; }
    }
    assert.equal(straight, 0, `${name}: seen through`); assert.ok(ways > 0, `${name} at ${z}: no way for the air`);
  }
});

test('budgets, and one outline for all three forms', () => {
  each((name, D, breadth, hand) => {
    const b = props.found.get(name).def.budget, [plain, near, far] = ['plain', 'near', 'far'].map(form => made(name, {form, breadth, hand}));
    assert.ok(plain.tris <= b && near.tris <= 3 * b && far.tris <= b / 5, `${name}: ${plain.tris} ${near.tris} ${far.tris}`);
    for (const k of [1, 2]) assert.ok(Math.abs(far.lo[k] - plain.lo[k]) < .008 && Math.abs(far.hi[k] - plain.hi[k]) < .008);
    assert.ok(Math.abs(plain.size[1] - breadth - .007) < .001 /* the latch, 7 mm in its keep */ && Math.abs(plain.size[2] - D.height(breadth)) < .001, plain.size.join(' '));
  });
});

test('left to the walker the page turns the knob and opens the leaf; locked or posed shut it stays', () => {
  for (const [name, D] of Object.entries(DOORS)) for (const hand of [1, -1]) {
    const s = new Ship(), w = D.breadths[0], k = nameOf(w, hand), m = props.make(s, name, {with: {walk: true, breadth: w, hand}}); assert.ifError(m.error); assert.equal(s.kinds.leaves?.length ?? 0, 0); assert.ok(m.rec.opens);
    // It stands at 10, 5, a quarter turn round, so its front looks along Y; feet at 0.
    const spots = new Float32Array(20), h = D.height(w); spots.set([10, 5, h / 2, Math.PI / 2, 1, 1, 1]);
    const pack = {stands: [{kind: m.rec.kind, first: 0, count: 1}], kinds: {list: {[m.rec.kind]: {part: 0}}, parts: [JSON.parse(JSON.stringify(m.rec))]}}, page = new Page(pack, spots.buffer, {table: new Float32Array([1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), changed: new Set()});
    const it = page.list[0], at = n => it.W.reading(it.v, n + k), go = (y, v, secs) => { for (let i = 0; i < secs * 60; i++) page.pass(1 / 60, [10, y, 0], [0, v]); };
    let knobFirst = false; go(6.6, 0, 1); assert.ok(!it.away, 'one who stands by'); go(6.6, 1, 1); assert.ok(!it.away, 'one who goes away from it');
    for (let i = 0; i < 90; i++) { page.pass(1 / 60, [10, 6.5, 0], [0, -1]); if (Math.abs(at('knob')) > 20 && Math.abs(at('leaf')) < 1e-6) knobFirst = true; }
    assert.ok(knobFirst, 'the knob turns before the leaf stirs'); assert.ok(at('leaf') > 85); assert.equal(page.rows(0).gives, true);
    go(2.9, -1, 4); assert.ok(!it.away, 'shut behind whoever went through'); assert.equal(page.rows(0), null);
    // From the other side as well, but not when the key was turned.
    go(3.6, 1, 2); assert.ok(at('leaf') > 85); go(-20, 1, 4); assert.ok(!it.away);
    page.put(it, it.W.at(it.W.drives.key.to, {drive: 'key'})); go(6.5, -1, 2); assert.ok(Math.abs(at('leaf')) < 1e-6 && at('dead') > .005, 'locked');
  }
  for (const name of Object.keys(DOORS)) {
    const t = new Ship(), shut = props.make(t, name, {pose: {main: 0}}); assert.ifError(shut.error); assert.equal(t.kinds.leaves.length, 0); assert.ok(!shut.rec.works);
  }
});
