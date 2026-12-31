// Lays the flex of the reading lamp once, and writes its middle line to ../_lamp-reading-flex.json.
//
//   node fresh/ship/props/lamp-reading-flex/flex.mjs
//
// A cord of equal links is laid by hand along what st0375 shows (the run to the plug, the
// loop over the pillow, the loose turns at the left), with ten turns between, two over the hook.
// Then it is let go: links keep their length, bends open, and nothing comes nearer to the
// cord, the lamp, the hook, the headboard, the wall or the pillows than it could.
// Millimetres. x out of the wall, y to the right, z up, from the lamp's own origin
// (A-37: 89.733, -6.635 of the plan, 1.060 over the floor).
import {writeFileSync} from 'node:fs';
import {Ship} from '../../core.mjs';
import {SETTINGS, loadProps} from '../../props.mjs';
import {HOOK, LAMP, SOLIDS, seg} from './shape.mjs';

const LINK = 17, GAP = 7.6, sub = (a, b) => a.map((v, i) => v - b[i]), len = a => Math.hypot(...a);
const at = (x, y, z) => [x * 1000, (y + 6.635) * 1000, (z - 1.06) * 1000];          // x, y of the plan, z over the floor
let seed = 37; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 * 2 - 1; };

// --- the pile of pillows: how high at x, y, and where its near end is at x, z ----------------
SETTINGS.mesh = true; SETTINGS.sheets = 'own';
const props = await loadProps(), pile = props.make(new Ship(), 'bedding-cabin', {with: {hand: -1, wide: .762, slope: -.0026, bed: 'pile'}}); if (pile.error) throw pile.error;
const TOP = new Map(), END = new Map(), cell = 6, key = (a, b) => Math.round(a / cell) + ',' + Math.round(b / cell);
{ const {pos, idx} = pile.mesh, P = i => at(pos[i * 3] + 1.057, pos[i * 3 + 1] - 6.63, pos[i * 3 + 2] - .0015);
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map(k => P(idx[t + k])); if (Math.min(a[0], b[0], c[0]) > 720 || Math.max(a[2], b[2], c[2]) < -260) continue;
    const n = Math.max(1, Math.ceil(Math.max(len(sub(a, b)), len(sub(b, c)), len(sub(c, a))) / 4));
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { const q = a.map((v, k) => (v * i + b[k] * j + c[k] * (n - i - j)) / n), k1 = key(q[0], q[1]), k2 = key(q[0], q[2]); TOP.set(k1, Math.max(TOP.get(k1) ?? -1e9, q[2])); END.set(k2, Math.min(END.get(k2) ?? 1e9, q[1])); }
  } }

// --- the way it is laid -------------------------------------------------------------------------
const way = [], pin = [], go = (p, hold = 0) => { way.push(p); pin.push(hold); };
for (const p of LAMP.lead) go(p, 1);
go([66, -10, 98]); go([74, -40, 104]);
const turns = 10;
for (let i = 0; i < turns; i++) {
  // The second and the fifth hang out to the left. The others are crumpled: small and wide, high and low.
  // The third and the sixth go over the hook; the rest of the heap lies on the head of the bed.
  const wide = i === 1 || i === 4, hung = i === 2 || i === 5, c = [16 + 10 * i + 4 * rnd(), wide ? -172 + 12 * rnd() : hung ? -108 : -102 + 30 * rnd(), wide ? 112 + 8 * rnd() : hung ? 150 : 134 + 18 * rnd()], a = wide ? 82 : hung ? 56 : 60 + 26 * rnd(), b = wide ? 62 : hung ? 76 : 38 + 14 * rnd(), lean = hung ? 0 : .9 * rnd(), out = 22 * rnd(), off = rnd() * 3;
  c[1] = Math.min(c[1], -28 - a);        // clear of the lamp
  for (let k = 0; k < 12; k++) { const t = -.6 - (k / 12) * 2 * Math.PI, u = a * Math.cos(t), v = b * Math.sin(t); go([Math.max(8, c[0] + 14 * k / 12 + out * Math.sin(t + off)), c[1] + u * Math.cos(lean) - v * Math.sin(lean), c[2] + u * Math.sin(lean) + v * Math.cos(lean)]); }
}
// Over the pillow and down its end, under, and up again: points of the picture on the pillow's own surface.
for (const p of [[.22, -6.78, 1.10], [.40, -6.82, 1.122]]) go(at(...p));
for (const p of [[.569, -6.904, 1.087], [.534, -6.915, 1.069], [.487, -6.923, 1.047], [.415, -6.930, 1.022], [.376, -6.933, .996], [.334, -6.936, .975], [.251, -6.946, .962]]) go(at(...p), .5);
for (const p of [[.205, -6.965, .935], [.235, -6.985, .905], [.30, -6.98, .925]]) go(at(...p));
for (const p of [[.334, -6.945, .974], [.351, -6.948, 1.012], [.372, -6.940, 1.044], [.398, -6.924, 1.068]]) go(at(...p), .5);
for (const p of [[.34, -6.89, 1.115], [.24, -6.875, 1.13], [.13, -6.87, 1.135], [.062, -6.86, 1.09], [.055, -6.85, 1.0]]) go(at(...p));
for (const p of [[.052, -6.866, .921], [.050, -6.967, .930], [.050, -7.047, .966]]) go(at(...p), .5);
for (const p of LAMP.plug) go(p, 1);

// Even links along it.
const walk = [0]; for (let i = 1; i < way.length; i++) walk.push(walk[i - 1] + len(sub(way[i], way[i - 1])));
const n = Math.round(walk.at(-1) / LINK), X = [], W = [], T = [];
for (let k = 0, i = 0; k <= n; k++) { const s = walk.at(-1) * k / n; while (i < way.length - 2 && walk[i + 1] < s) i++; const t = (s - walk[i]) / (walk[i + 1] - walk[i]); X.push(way[i].map((v, q) => v + (way[i + 1][q] - v) * t)); W.push(1); }
way.forEach((p, i) => { if (!pin[i]) return; const k = Math.round(walk[i] / walk.at(-1) * n); T.push([k, p, pin[i]]); if (pin[i] === 1) { X[k] = [...p]; } });
W[0] = W[n] = 0;
const L0 = walk.at(-1) / n;

// --- let go -----------------------------------------------------------------------------------------
let near = [];
const list = () => { near = []; for (let i = 0; i < n; i++) for (let j = i + 3; j < n; j++) { const m = [0, 1, 2].map(q => (X[i][q] + X[i + 1][q] - X[j][q] - X[j + 1][q]) / 2); if (len(m) < L0 + GAP + 8) near.push([i, j]); } };
const push = (i, d) => { if (W[i]) for (let q = 0; q < 3; q++) X[i][q] += d[q]; };
const rounds = 9000;
for (let r = 0; r < rounds; r++) {
  if (r % 15 === 0) list();
  const late = r / rounds, soft = late < .6 ? .12 : .02;
  if (late < .1) for (let i = 1; i < n; i++) push(i, [0, 0, -.02]);
  for (const [k, p, h] of T) if (W[k]) push(k, sub(p, X[k]).map(v => v * (h === 1 ? .6 : .25)));
  for (let i = 1; i < n; i++) { const m = X[i].map((v, q) => (X[i - 1][q] + X[i + 1][q]) / 2 - v), bend = len(m); const k = bend > 6 ? .3 : /* the runs lie in easy curves, the coil keeps its crumples */ i > n * .56 ? .12 : soft * (late < .08 ? 1 : .05); push(i, m.map(v => v * k)); push(i - 1, m.map(v => -v * k / 2)); push(i + 1, m.map(v => -v * k / 2)); }
  for (let i = 0; i < n; i++) { const d = sub(X[i + 1], X[i]), l = len(d), e = (l - L0) / l / 2 * .9; push(i, d.map(v => v * e)); push(i + 1, d.map(v => -v * e)); }
  for (const [i, j] of near) {
    const [d, s, t, v] = seg(X[i], X[i + 1], X[j], X[j + 1]); if (d >= GAP) continue;
    const u = d > 1e-6 ? v.map(q => q / d) : [1, 0, 0], f = (GAP - d) * .5;
    push(i, u.map(q => q * f * (1 - s))); push(i + 1, u.map(q => q * f * s)); push(j, u.map(q => -q * f * (1 - t))); push(j + 1, u.map(q => -q * f * t));
  }
  for (let i = 1; i < n; i++) {
    const p = X[i]; if (p[0] < 4.5) p[0] = 4.5;
    for (const S of SOLIDS) { if (S.free && S.free(i, n)) continue; const d = S.out(p, 3.4); if (d) push(i, d); }
    const top = TOP.get(key(p[0], p[1])), end = END.get(key(p[0], p[2])); if (top !== undefined && end !== undefined) { const up = top + 3 - p[2], away = p[1] - (end - 3); if (up > 0 && away > 0) push(i, up < away ? [0, 0, up * .5] : [0, -away * .5, 0]); }
  }
}

// --- check and write ----------------------------------------------------------------------------------
const [hx] = HOOK.line[3]; console.log('strands over the hook:', X.slice(1).filter((p, i) => (p[1] - HOOK.y) * (X[i][1] - HOOK.y) <= 0 && p[2] > HOOK.z - 2 && p[2] < HOOK.z + 60 && p[0] < hx).map(p => p.map(Math.round).join()).join('  '));
list(); let least = 1e9, where; for (let i = 0; i < n; i++) for (let j = i + 3; j < n; j++) { const [d] = seg(X[i], X[i + 1], X[j], X[j + 1]); if (d < least) { least = d; where = [i, j]; } }
const stretch = X.slice(1).map((p, i) => len(sub(p, X[i]))), bends = X.slice(1, -1).map((p, i) => len(p.map((v, q) => (X[i][q] + X[i + 2][q]) / 2 - v)));
console.log(`${n} links of ${Math.min(...stretch).toFixed(1)} to ${Math.max(...stretch).toFixed(1)} mm, ${(stretch.reduce((a, b) => a + b) / 1000).toFixed(2)} m; nearest pass ${least.toFixed(2)} at ${where}; sharpest radius ${(L0 * L0 / 2 / Math.max(...bends)).toFixed(0)} mm`);
for (const S of SOLIDS) { const d = X.map((p, i) => i && i < n && !(S.free && S.free(i, n)) ? len(S.out(p, 2.6) ?? [0, 0, 0]) : 0), m = Math.max(...d); if (m > .3) console.log(`  ${S.name}: in by ${m.toFixed(1)} at link ${d.indexOf(m)}`); }
writeFileSync(new URL('../_lamp-reading-flex.json', import.meta.url), JSON.stringify({by: 'lamp-reading-flex/flex.mjs', unit: 'mm', line: X.map(p => p.map(v => +v.toFixed(1)))}));
