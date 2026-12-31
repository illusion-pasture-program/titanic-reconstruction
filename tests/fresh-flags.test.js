// How her flags fly: fresh/app/cloth-form.ts and the table of fresh/bake-cloth.py.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FLAGS, Rounds, fields, pattern} from '../fresh/app/cloth-form.ts';
import {ENSIGN, PENNANT} from '../fresh/ship/flags.mjs';
import {STAFF, TRUCK, radius} from '../fresh/ship/masts.mjs';
import {plan, deckZ} from '../fresh/ship/plan.mjs';
import {way} from '../fresh/app/way.ts';

const file = readFileSync(new URL('../fresh/app/cloth.bin', import.meta.url)), R = new Rounds(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)), {nu, nv} = R, FULL = way(0, null, 22.25).speed;
const at = (P, i, j) => [0, 1, 2].map(c => P[(i * nv + j) * 5 + c]), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), size = f => f.form ? [2.5 * f.scale, 1.3 * f.scale] : [3.6, 1.8];
const WINDS = [0, .5, 1.6, 2.7, 4.2, 6, 8.1, 10, FULL], TIMES = [0, .3, 7.77, 101.13, 5000.4];
// How far below the level the middle of the free end lies, seen from the middle of the hoist.
const fall = (f, t, U) => { const P = R.pose(f, t, U), a = at(P, 0, nv >> 1), b = at(P, nu - 1, nv >> 1); return Math.atan2(a[2] - b[2], a[0] - b[0]) * 180 / Math.PI; };
const mean = (f, U) => { let s = 0; for (let k = 0; k < 40; k++) s += fall(f, k * .41, U); return s / 40; };

test('each is held where the ship has it, at both corners of its hoist', () => {
  const zB = deckZ('B', -8.4), staff = t => [STAFF.foot[0] + (STAFF.head[0] - STAFF.foot[0]) * t, 0, zB + STAFF.head[1] * t], mast = (m, z) => [m.base - (z - m.z0) * m.rake, 0, z], M = plan.poles.main, F = plan.poles.fore;
  const h = staff(ENSIGN.from), a = mast(M, TRUCK.main - .12), b = mast(F, TRUCK.fore - .12), want = [[h[0] - .05, 0, h[2]], [a[0] - .1, 0, a[2]], [b[0] - .1, 0, b[2]]];
  FLAGS.forEach((f, k) => {
    assert.ok(far(f.head, want[k]) < .01, `${f.id}: ${f.head} against ${want[k]}`); assert.ok(f.hoist === [ENSIGN.hoist, PENNANT.hoist, 1.3][k] && f.fly === [ENSIGN.fly, PENNANT.fly, 2.5][k]);
    const down = k ? [M.rake, 0, -1] : [3, 0, -6.9], l = Math.hypot(...down), H = size(f)[1];
    for (const U of WINDS) for (const t of TIMES) { const P = R.pose(f, t, U); for (let j = 0; j < nv; j++) assert.ok(far(at(P, 0, j), down.map(v => v / l * H * j / (nv - 1))) < .004, `${f.id} at ${U} m/s leaves its hoist`); }
  });
});

test('the wool does not stretch', () => {
  for (const f of FLAGS) for (const U of WINDS) for (const t of TIMES) {
    const P = R.pose(f, t, U), [L, H] = size(f); let worst = 0; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { if (i) worst = Math.max(worst, far(at(P, i, j), at(P, i - 1, j)) / (L / (nu - 1)) - 1); if (j) worst = Math.max(worst, far(at(P, i, j), at(P, i, j - 1)) / (H / (nv - 1)) - 1); }
    assert.ok(worst < .02, `${f.id} at ${U} m/s, second ${t}: ${(worst * 100).toFixed(1)} % too long`);
    for (const j of [0, nv >> 1, nv - 1]) { let l = 0; for (let i = 1; i < nu; i++) l += far(at(P, i, j), at(P, i - 1, j)); assert.ok(Math.abs(l / L - 1) < .02, `${f.id} at ${U} m/s: a thread ${(l / L * 100).toFixed(1)} % long`); }
  }
});

test('at 22 knots they stream, in a calm they hang, and between they rise with the wind', () => {
  for (const f of FLAGS) {
    const rise = [0, 1, 2, 3.5, 5, 7, FULL].map(U => mean(f, U)); assert.ok(rise[0] > 80, `${f.id} hangs at ${rise[0].toFixed(0)} degrees`); assert.ok(rise.at(-1) < 20, `${f.id} streams at ${rise.at(-1).toFixed(0)} degrees`);
    rise.forEach((v, i) => assert.ok(!i || v < rise[i - 1] + 3, `${f.id}: ${rise.map(v => v.toFixed(0))}`));
  }
});

test('waves run from hoist to fly and grow on the way', () => {
  for (const f of FLAGS) {
    const N = 300, dt = 1 / 60, y = [6, 12, 18, 24, 31].map(i => Array.from({length: N}, (_, k) => R.pose(f, 50 + k * dt, FULL)[(i * nv + (nv >> 1)) * 5 + 1])), wide = y.map(l => { const m = l.reduce((a, b) => a + b) / N; return Math.sqrt(l.reduce((s, v) => s + (v - m) ** 2, 0) / N); });
    assert.ok(wide[4] > 1.5 * wide[1] && wide[2] > wide[0], `${f.id}: ${wide.map(v => v.toFixed(3))}`);
    // What a point nearer the hoist does, one farther out does later.
    const like = lag => { let s = 0; for (let k = 40; k < N - 40; k++) s += (y[3][k + lag] - y[3][k + lag - 1]) * (y[2][k] - y[2][k - 1]); return s; }; let best = 0; for (let lag = -12; lag <= 12; lag++) if (like(lag) > like(best)) best = lag; assert.ok(best > 0, `${f.id}: ${best}`);
  }
});

test('the same second gives the same form, whatever was asked before', () => {
  for (const f of FLAGS) for (const U of [0, 4.2, FULL]) { const once = R.pose(f, 1234.5, U).slice(); for (const t of [9000, 1234.4, 0]) R.pose(f, t, 7.7); assert.deepEqual(R.pose(f, 1234.5, U), once); }
});

test('nothing jumps: not in a picture\'s time, not where a round closes, not as she loses way', () => {
  for (const f of FLAGS) for (const U of [0, 1.5, 3, FULL]) for (const t of [3, 12.79, 15.99, 6.39 - f.lag * 0, 63.99]) { const a = R.pose(f, t, U).slice(), b = R.pose(f, t + 1 / 60, U); let most = 0; for (let i = 0; i < nu * nv; i++) most = Math.max(most, far(at(a, 0, i), at(b, 0, i))); assert.ok(most < .02 + .035 * Math.max(U, 1.5) , `${f.id} at ${U} m/s, second ${t}: ${most.toFixed(2)} m in a sixtieth`); }
  for (const f of FLAGS) for (let U = 0; U < FULL; U += .05) { const a = R.pose(f, 77, U).slice(), b = R.pose(f, 77, U + .02); let most = 0; for (let i = 0; i < nu * nv; i++) most = Math.max(most, far(at(a, 0, i), at(b, 0, i))); assert.ok(most < .16, `${f.id}: ${most.toFixed(2)} m from ${U.toFixed(2)} m/s on`); }
});

test('they do not keep step', () => {
  const tip = (f, t) => R.pose(f, t, FULL)[((nu - 1) * nv + (nv >> 1)) * 5 + 1] / f.scale, [, b, c] = FLAGS; let same = 0; for (let k = 0; k < 60; k++) if (Math.abs(tip(b, k * .11) - tip(c, k * .11)) < .02) same++; assert.ok(same < 25, `${same} of 60 moments alike`);
});

test('no cloth goes through staff or mast', () => {
  for (const f of FLAGS) {
    const m = f.form ? {d: [-.167, 0, 1], off: .1, r: z => radius(f.id === 'flags/fore-flag' ? plan.poles.fore : plan.poles.main, f.head[2] + z)} : {d: [-3, 0, 6.9], off: .05, r: () => .036}, l = Math.hypot(...m.d), d = m.d.map(v => v / l);
    for (const U of WINDS) for (const t of TIMES) { const P = R.pose(f, t, U); for (let i = 1; i < nu; i++) for (let j = 0; j < nv; j++) { const p = at(P, i, j), q = [p[0] - m.off, p[1], p[2]], s = q[0] * d[0] + q[1] * d[1] + q[2] * d[2]; if (s > .1) continue; const away = Math.hypot(...q.map((v, c) => v - d[c] * s)); assert.ok(away > m.r(p[2]) - .012, `${f.id} at ${U} m/s: ${away.toFixed(3)} m from the middle of its pole`); } }
  }
});

test('the still forms are those read from the photographs', () => {
  const E = R.pose(FLAGS[0], 0, 0, true), a = at(E, 0, nv >> 1), b = at(E, nu - 1, nv >> 1), down = Math.atan2(a[2] - b[2], a[0] - b[0]); assert.ok(down > .5 && down < .9, `${down}`); assert.deepEqual(R.pose(FLAGS[0], 999, 11, true), E);
});

test('the graphics card is told the same as the reference', () => {
  const code = readFileSync(new URL('../fresh/app/cloth.wgsl', import.meta.url), 'utf8'); assert.ok(code.includes(`const MOST = ${nu * nv}u`)); assert.ok(R.at.every(v => v % 2 === 0)); assert.ok(R.table.byteLength % 4 === 0);
  for (const f of FLAGS) for (const U of WINDS) for (const t of TIMES) { const m = R.moments(f, t, U), sum = k => m.reduce((s, q) => s + q[k], 0); assert.ok(m.length <= 8 && Math.abs(sum(1) - 1) < 1e-9 && Math.abs(sum(2) - 1) < 1e-9); }
});

test('by night there are none, and a photographer\'s camera sees them still', () => {
  const code = readFileSync(new URL('../fresh/app/renderer.ts', import.meta.url), 'utf8'); assert.match(code, /flying = !!this\.flags && this\.look\.day >= \.1/); assert.match(code, /near, still: true\}/); assert.match(code, /still: !!cam\.still/); assert.match(code, /wind: way\(this\.time/);
});

test('the fields of a flag cover it once, and the Union has its colours', () => {
  const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  for (const f of FLAGS) { const F = fields(f, 48, 24), all = F.reduce((s, q) => s + area(q.ring), 0), want = pattern(f).outline.reduce((s, q) => s + Math.abs(area(q.ring)), 0); assert.ok(Math.abs(all / want - 1) < 1e-4, `${f.id}: ${all} of ${want}`); assert.ok(F.every(q => area(q.ring) > 0)); }
  const what = (u, v) => fields(FLAGS[0], 48, 24).find(({ring}) => ring.every((p, i) => { const q = ring[(i + 1) % ring.length]; return (q[0] - p[0]) * (v - p[1]) - (q[1] - p[1]) * (u - p[0]) >= -1e-9; })).mat;
  assert.equal(what(.9, .45), 'buntingRed'); assert.equal(what(.3, .45), 'buntingRed'); assert.equal(what(.3, .32), 'buntingWhite'); assert.equal(what(3, 1), 'buntingBlue'); assert.equal(what(.5, .1), 'buntingBlue');
  // By the hoist the broad white lies above the red of St Patrick, by the fly below it.
  assert.equal(what(.3, .15 - .05), 'buntingWhite'); assert.equal(what(.3, .15 + .03), 'buntingRed'); assert.equal(what(1.5, .15 - .03), 'buntingRed'); assert.equal(what(1.5, .15 + .05), 'buntingWhite');
});
