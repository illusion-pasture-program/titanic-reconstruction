// The deck chair: fresh/ship/props/deck-chair.mjs. It folds by its own pivots.
import test from 'node:test';
import assert from 'node:assert/strict';
import {through} from '../fresh/ship/works.mjs';
import {crossings} from '../fresh/ship/works-check.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps} from '../fresh/ship/props.mjs';
import {stowed, LEAN} from '../fresh/ship/props/deck-chair.mjs';
import {NEST, PACK} from '../fresh/ship/topside.mjs';

SETTINGS.sheets = 'own'; SETTINGS.mesh = true;
const props = await loadProps({only: ['deck-chair']}), made = o => { const m = props.make(new Ship(), 'deck-chair', {with: o}); assert.ifError(m.error); return m; };
const plain = made({}), W = props.found.get('deck-chair').def.works, ORDER = ['main', 'chair', 'stand', 'rest'];
// 33 states of each movement, one after another as the steward does them.
const ways = () => { let v = W.rest; const out = []; for (const drive of ORDER) { const D = W.drives[drive], start = v; for (let i = 0; i < 33; i++) out.push({drive, d: drive, x: D.from + (D.to - D.from) * i / 32, v: v = W.at(D.from + (D.to - D.from) * i / 32, {drive, start})}); } return out; };
const len = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test('arm, back, seat and front leg stay pinned together all the way', () => {
  const l = W.links.find(l => l.kind === 'rod');
  for (const {v} of ways()) assert.ok(Math.abs(len(through(W.place(v, 'lift'), l.pins[0]), through(W.place(v, 'prop'), l.pins[1])) - l.long) < 1e-6);
});

test('it stands on the deck, never in it, and ends over its origin', () => {
  const {pos, leaf} = plain.mesh;
  const low = v => { const P = W.pose(v); let z = 9; for (let i = 0; i < leaf.length; i++) z = Math.min(z, through(leaf[i] ? P[W.names[leaf[i] - 1]] : P.lift, pos.slice(i * 3, i * 3 + 3))[2]); return z; };
  for (const {v, drive, x} of ways()) { const z = low(v); assert.ok(z > -.012, `${drive} at ${x.toFixed(0)}: ${(z * 1000).toFixed(0)} mm`); }
  assert.ok(Math.abs(low(stowed())) < .012); const f = made({folded: true}); assert.ok(Math.abs(f.lo[0] + f.hi[0]) < .15, `from ${f.lo[0]} to ${f.hi[0]}`);
  // st0394: the stack stands about breast high.
  assert.ok(f.size[2] > 1.05 && f.size[2] < 1.3, `${f.size[2]} high`);
  const back = made({folded: true, lean: LEAN}); assert.ok(Math.abs(back.lo[2]) < .02, `${back.lo[2]}`); assert.ok(back.size[2] > 1 && back.size[2] < f.size[2]);
});

test('folded, the leg rest lies in the chair and not out in front of it', () => {
  // The seat stands upright as Olympic's do; the foot board hugs it. Before, it hung .1 out,
  // and a stack had wall and light between its chairs.
  const v = stowed(), at = (n, x, z) => through(W.place(v, n), [x + .03, 0, z]), K = at('seat', .921, .364), SB = at('seat', .388, .27), foot = at('rest', 1.382, .279);
  const lean = Math.atan2(K[2] - SB[2], K[0] - SB[0]) * 180 / Math.PI; assert.ok(Math.abs(lean - 89) < 2, `the seat leans ${lean}`);
  assert.ok(foot[0] - K[0] < .14, `the foot board stands ${foot[0] - K[0]} out`); assert.ok(foot[2] < K[2] - .4);
});

test('let down, the leg rest leans out and stands on the deck (st0312, st0399)', () => {
  const m = made({rest: 'down'}), {pos} = m.mesh; assert.ok(m.lo[2] > -.003, `${m.lo[2]} in the deck`);
  // .32 out over .37 down, read by topside-2 (#2636), not used in the fit of the chair.
  let x = 0; for (let i = 0; i < pos.length; i += 3) if (pos[i + 2] < .03) x = Math.max(x, pos[i]); assert.ok(Math.abs(x - .951 - .32) < .05, `${x - .951} out`);
});

test('in a stack one chair has room behind the next, and none too much', () => {
  // Pushed straight up to the next: in every column of 6 mm along x the back of the one
  // must stay before the front of the other. The deepest column is the least pitch.
  const least = lean => {
    const {pos, idx} = made({folded: true, lean}).mesh, C = .006, F = new Map(), B = new Map(), p = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    for (let t = 0; t < idx.length; t += 3) { const T = [p(idx[t]), p(idx[t + 1]), p(idx[t + 2])], n = Math.ceil(Math.max(len(T[0], T[1]), len(T[1], T[2]), len(T[2], T[0])) / C * 1.5);
      for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { const q = [0, 1, 2].map(a => (T[0][a] * (n - i - j) + T[1][a] * i + T[2][a] * j) / n), k = Math.floor(q[1] / C) + ',' + Math.floor(q[2] / C); if (!(q[0] <= F.get(k))) F.set(k, q[0]); if (!(q[0] >= B.get(k))) B.set(k, q[0]); } }
    let d = 0; for (const [k, f] of F) d = Math.max(d, f - B.get(k)); return d;
  };
  for (const [pitch, need] of [[NEST, least(LEAN)], [PACK, least(0)]]) assert.ok(pitch >= need && pitch < need + .02, `${pitch} given, ${need.toFixed(3)} needed`);
});

test('far off no light comes through between the slats', () => {
  // White wall behind the gaps broke the rows into dashes. A dark ground closes them: a line
  // square through the middle of every gap of the back must meet a face turned to the eye,
  // from before and from behind. (The page does not draw a face from its back: where the ground
  // bends, a slit once stood open though the sheet behind it was there.)
  const {pos, idx} = made({form: 'far'}).mesh, P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const hit = (y, z, side) => { for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [P(idx[t]), P(idx[t + 1]), P(idx[t + 2])], d = (b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2]); if (d * side < 1e-12) continue; const u = ((y - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (z - a[2])) / d, v = ((b[1] - a[1]) * (z - a[2]) - (y - a[1]) * (b[2] - a[2])) / d; if (u >= 0 && v >= 0 && u + v <= 1) return true; } return false; };
  for (const y of [-.098, -.0328, .0328, .098]) for (let z = .5; z < .86; z += .0013) for (const side of [-1, 1]) assert.ok(hit(y, z, side), `light at ${y}, ${z.toFixed(4)} from ${side > 0 ? 'before' : 'behind'}`);
});

test('nothing passes through anything while it folds', () => {
  assert.deepEqual(crossings(W, plain.mesh, ways()).filter(c => !c.ok), []);
});

// Breadth as published for the survivor. Her length was 1.372; the leg rest of the ships is
// longer, .488 from hinge to foot board against .422. Her height was given as .959, but the
// photograph has the head higher than that: see the page of the chair.
test('size of the chair, and the budgets', () => {
  assert.ok(Math.abs(plain.size[0] - 1.435) < .01 && Math.abs(plain.size[1] - .5715) < .004 && plain.size[2] > .955 && plain.size[2] < 1, plain.size.join(' '));
  assert.ok(plain.tris <= 5000, `${plain.tris}`); assert.ok(made({form: 'near'}).tris <= 15000); assert.ok(made({form: 'far'}).tris <= 1000, `${made({form: 'far'}).tris}`);
  for (const o of [{maker: 'holman', card: true}, {folded: true, form: 'far'}, {folded: true, form: 'near'}]) made(o);
  assert.ok(made({rug: true}).tris <= 5000, `${made({rug: true}).tris}`); assert.ok(made({rug: true, form: 'near'}).tris <= 15000, `${made({rug: true, form: 'near'}).tris}`); assert.ok(made({rug: true, form: 'far'}).tris <= 1000);
  const far = made({form: 'far'}); for (const k of [0, 1, 2]) { assert.ok(Math.abs(far.lo[k] - plain.lo[k]) < .008); assert.ok(Math.abs(far.hi[k] - plain.hi[k]) < .008); }
});
