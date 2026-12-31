// The wicker tub chair of a first-class cabin: close weave over upright ribs, a broad flat roll that runs round
// the back, falls to the arms, turns the corner and goes down the front; a dark loose cushion.
// Titanic, A-37, st0375: the picture shows its INSIDE, front to the camera. Plan, heights and ribs are solved from it.
// crew/props/chair-wicker-tub.md has the working. Axes: x out of the front, y to the right of whoever faces it.
import {add, mul, sub, cross, unit} from '../core.mjs';
import {both, range} from '../trades/lower-kit.mjs';

// --- the plan, metres: s runs along the wall from the middle of the back, minus to the left ---
const R = .256, BEND = 1.45, LEAN = .046, RIB = .023, LAST = 27, END = .631;  // 27 ribs a side, one in the middle
const Z0 = .13, SEAT = .435, LOW = .515, HIGH = .58, COURSE = .676;            // hem, seat, open slots, level course
const TH = .0052, THIN = .0024, GAP = .0072;                                   // half thickness of the wall, and beside a slot; half breadth of a slot
// The middle of the roll: [s, z]. The wall ends inside it.
const ROLL = [[0, .830], [.07, .830], [.13, .829], [.20, .825], [.27, .813], [.35, .797], [.45, .770], [.54, .742], [.592, .719], [.615, .697], [.629, .670], [.638, .635], [.642, .59], [.642, .50], [.642, .38], [.642, .25], [.642, .13], [.643, .06], [.645, 0]];
const read = (T, s) => { s = Math.abs(s); const i = Math.max(1, T.findIndex(p => p[0] >= s)), [a, b] = [T[i - 1], T[i]]; return a[1] + (b[1] - a[1]) * Math.min(1, (s - a[0]) / (b[0] - a[0])); };
// A point of the wall at s and z, `out` metres outside its middle; and the way out.
const way = s => { const a = Math.min(Math.abs(s) / R, BEND); return [-Math.cos(a), Math.sin(a) * (s < 0 ? -1 : 1), 0]; };
const at = (s, z, out = 0) => {
  // Below the arm the front edge comes forward again: read down to z .45, carried on to the hem.
  const b = Math.abs(s) + Math.max(0, Math.abs(s) - .45) / .19 * .024 * Math.min(1, Math.max(0, .62 - z) / .24), a = Math.min(b / R, BEND), r = Math.max(0, b - R * BEND), k = (1 + LEAN * (z - .6) / R), n = way(s);
  return [(-R * Math.cos(a) + r * Math.sin(a)) * k + n[0] * out, (R * Math.sin(a) + r * Math.cos(a)) * k * (s < 0 ? -1 : 1) + n[1] * out, z];
};
const top = s => read(ROLL, s) - .007;        // where the wall ends, within the roll
const uv = (s, z) => [s * .897, z * 1.4];      // the weave of the store: its columns on the ribs, its strands 5 mm
// Smooth line through [s, z], n steps from one point to the next.
const smooth = (T, n) => T.flatMap((p, i) => i === T.length - 1 ? [p] : range(0, 1, n).slice(0, -1).map(t => { const q = k => T[Math.max(0, Math.min(T.length - 1, i + k))]; return [0, 1].map(c => .5 * (2 * q(0)[c] + (q(1)[c] - q(-1)[c]) * t + (2 * q(-1)[c] - 5 * q(0)[c] + 4 * q(1)[c] - q(2)[c]) * t * t + (3 * q(0)[c] - q(-1)[c] - 3 * q(1)[c] + q(2)[c]) * t ** 3)); }));

export default {
  name: 'chair-wicker-tub', label: 'Wicker tub chair',
  evidence: 'Titanic, cabin A-37: st0375, lower left; the same kind in Olympic: Harland & Wolff H1485, lower left', status: 'photograph', ship: 'Titanic',
  note: 'Measured in the photograph: plan, height, ribs, roll, open slots, cushion. Inferred: all below the seat (hem, front, four feet, after The Shipbuilder 1911, Fig. 85), colour of cane and cushion.',
  mount: 'floor', solid: true, budget: 3400, wear: 1, material: 'store/cane-woven',
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.8, budget: 9600}, far: {with: {form: 'far'}, at: 8, budget: 280}},
  look: [0, 0, .55],
  // The points are corners about the chair seen through the solved camera of A-37 (crew/photos/a37.json): they only carry it here.
  photos: [
    {file: '../cleanTitanic2/evidence/video-every-picture/stills/st0375.png', crop: [0, 630, 330, 980], note: 'Titanic, A-37', light: 'day', points: [[-.3, -.3, 0, -332.8, 1307.5], [.3, -.3, 0, -219.1, 1488.2], [.3, .3, 0, 303.2, 1344.7], [-.3, .3, 0, 110.2, 1214.7], [-.3, -.3, .84, -317, 656.6], [.3, -.3, .84, -201.8, 663.9], [.3, .3, .84, 307.8, 657.7], [-.3, .3, .84, 117, 652.5], [.3, 0, .42, 70.8, 1031.3], [0, .3, .6, 201.3, 829.4]]},
    {file: 'harland-wolff/H1485.jpg', crop: [0, 700, 170, 873], note: 'Olympic, H1485: an arm from outside', light: 'day'},
    {file: '../cleanTitanic2/evidence/magazine/figures/p0274_fig_85.jpg', crop: [600, 980, 1600, 1560], note: 'Olympic, Fig. 85: feet of a sister kind', light: 'day'},
  ],
  draw(g, p) {
    const {form} = p.with, near = form === 'near', far = form === 'far'; g.step = 9;
    // The roll: a flat oval, broad across the wall, from one front foot round the back to the other.
    const half = smooth(ROLL, near ? 3 : 1).filter((q, i) => !far || [0, 2, 4, 6, 8, 10, 12, 15, 18].includes(i)), path = [...half.slice(1).map(([s, z]) => [-s, z]).reverse(), ...half], sides = near ? 12 : far ? 4 : 7;
    const mid = path.map(([s, z]) => at(s, z, z < .13 ? .012 + (.13 - z) * .10 : .012)), run = [0]; for (let i = 1; i < mid.length; i++) run.push(run[i - 1] + Math.hypot(...sub(mid[i], mid[i - 1])));
    // Wound with fine cane, a little askew: the strands of the weave go round it.
    g.mat('store/cane-woven');
    g.loft(mid.map((c, i) => {
      const T = unit(sub(mid[Math.min(mid.length - 1, i + 1)], mid[Math.max(0, i - 1)])), [s, z] = path[i], N0 = way(s), N = unit(sub(N0, mul(T, N0[0] * T[0] + N0[1] * T[1]))), B = cross(T, N), k = Math.min(1, .62 + z * 1.6) * (far ? 1.2 : 1);
      return range(0, 2 * Math.PI, sides).slice(0, -1).map(v => v + (far ? Math.PI / 4 : 0)).map(a => add(c, add(mul(N, .022 * k * Math.cos(a)), mul(B, .0145 * k * Math.sin(a)))));
    }), {closeU: true, uv: (i, j) => [j / sides * .12375, run[i] * 1.4 + j / sides * .033]});   // round once: six columns; askew by four strands
    const cushion = n => { // outline of the cushion, just inside the wall, and its bowed front
      const L = range(-END, END, n).map(s => at(s, .48, -.003)), a = L.at(-1), f = Math.max(3, Math.round(n / 3)), O = [...L, ...range(0, 1, f).slice(1, -1).map(t => [a[0] + .014 + .016 * Math.sin(Math.PI * t), a[1] * (1 - 2 * t) * 1.06, .48])], q = i => O[(i + O.length) % O.length];
      return O.map((p, i) => p.map((v, c) => v * .76 + (q(i - 1)[c] + q(i + 1)[c]) * .12));      // stuffed, so its corners are round
    };
    // One line round it at height z: drawn in by so many metres, or, below 0, to that part of its size.
    const ring = (O, z, inset) => { const c = [-.01, 0]; return O.map(q => { const v = [q[0] - c[0], q[1]], l = Math.hypot(...v), k = inset === null ? 0 : inset < -.01 ? -inset : 1 - inset / l; return [c[0] + v[0] * k, v[1] * k, z]; }); };
    // The cushion from its lines, bottom to top. One cloth over top and sides: laid flat from the middle, the sides folded out.
    const stuff = (O, lines) => {
      const Q = lines.map(q => ring(O, ...q)), n = O.length;
      const flat = Q.map((r, i) => r.map((q, j) => { let d = 0; for (let k = i; k < Q.length - 1; k++) d += Math.hypot(...sub(Q[k][j], Q[k + 1][j])); const v = [O[j][0] + .01, O[j][1]], l = Math.hypot(...v); return [v[0] / l * d, v[1] / l * d]; }));
      // Very dark in the picture; its hue is not known.
      g.mat('store/velvet-brown'); g.loft(Q, {closeU: true, flip: true, uv: (i, j) => flat[i][j % n]});
    };
    if (far) {
      const S = [-END, -.59, -.45, -.30, -.15, 0, .15, .30, .45, .59, END];
      for (const [o, flip] of [[-TH, false], [TH, true]]) g.loft([S.map(s => at(s, Z0, o)), S.map(s => at(s, top(s), o))], {flip, uv: (i, j) => uv(S[j], i ? top(S[j]) : Z0)});
      const a = at(END, Z0), b = at(END, SEAT); g.loft([[[a[0], -a[1], Z0], [a[0], a[1], Z0]], [[b[0], -b[1], SEAT], [b[0], b[1], SEAT]]], {uv: (i, j) => uv((j - .5) * .56, i ? SEAT : Z0)});
      g.mat('store/cane'); both(s => g.tube([at(s * .23, .15), at(s * .23, 0, .018)], .014, 3));
      stuff(cushion(9), [[.44, 0], [.519, .006], [.540, null]]); return;
    }
    // The wall. Between two ribs the weave bellies out on both faces; on the rib it is drawn in.
    const deep = near ? .0047 : .0038, sharp = near ? .0032 : .0045;
    const columns = (a, b) => { const L = []; for (let k = a; k <= b; k++) { const s = k * RIB; if (near) L.push([s - sharp, 0]); L.push([s, deep]); if (near) L.push([s + sharp, 0]); if (k < b) L.push([s + RIB / 2, -.0008]); } return L; };
    const sheet = (C, Z) => { for (const [k, flip] of [[-1, false], [1, true]]) g.loft(Z.map(z => C.map(([s, d]) => at(s, z(s), k * (TH - d)))), {flip, uv: (i, j) => uv(C[j][0], Z[i](C[j][0]))}); };
    g.mat('store/cane-woven');
    const all = [[-END, 0], ...columns(-LAST, LAST).filter(([s]) => Math.abs(s) < END - .001), [END, 0]];
    sheet(all, [() => Z0, () => LOW]);
    sheet(all, [() => HIGH, ...near ? [s => Math.min(COURSE, top(s) - .004)] : [], top]);
    // The band above the cushion, open beside every second rib, with the bare stake standing in the gap.
    const cut = LAST - 1;
    for (let k = -cut; k < cut; k += 2) sheet([[k * RIB + GAP, TH - THIN], [k * RIB + RIB, deep], [(k + 2) * RIB - GAP, TH - THIN]], [() => LOW, () => HIGH]);
    both(s => sheet((s > 0 ? [[cut * RIB + GAP, TH - THIN], [END, 0]] : [[-END, 0], [-cut * RIB - GAP, TH - THIN]]), [() => LOW, () => HIGH]));
    for (let k = -cut; k <= cut; k += 2) for (const e of [-1, 1]) { const s = k * RIB + e * GAP; g.loft([LOW, HIGH].map(z => [at(s, z, -THIN), at(s, z, THIN)]), {flip: e > 0}); }
    g.mat('store/cane');
    for (let k = -cut; k <= cut; k += 2) g.tube([at(k * RIB - .003, LOW - .002), at(k * RIB + .002, HIGH + .002)], .0019, near ? 4 : 3);
    // Level courses on both faces, and the twist under the roll outside.
    for (const z of near ? [LOW, HIGH, COURSE] : [LOW, HIGH]) for (const f of [-1, 1]) { const r = z === COURSE ? .0017 : .0024, e = z === COURSE ? .619 : END; g.tube(range(-e, e, near ? 30 : 16).map(s => at(s, z, f * (TH + r * .1))), r, 3); }
    const under = near ? 80 : 20; g.tube(range(-END, END, under).map((s, i) => { const w = near ? (i % 2 ? .0022 : -.0022) : 0; return at(s * .985, top(s * .985) - .013 + w, TH + .004 - w); }), .0055, near ? 5 : 4);
    // Below the seat: front, hem, seat and hind feet. No picture shows them.
    const y1 = z => at(END, z)[1] + .008, x1 = z => at(END, z)[0], n = near ? 24 : 12, F = (t, z, o) => { const b = near ? (Math.round((t + 1) * n) % 2 ? 0 : .003) : 0; return [x1(z) + .022 * (1 - t * t) + o - Math.sign(o) * b, t * y1(z), z]; };
    g.mat('store/cane-woven'); const T = range(-1, 1, near ? 2 * n : n);
    for (const [o, flip] of [[TH, false], [-TH, true]]) if (near || !flip) g.loft([Z0, SEAT].map(z => T.map(t => F(t, z, o))), {flip, uv: (i, j) => uv(T[j] * .276, i ? SEAT : Z0)});
    const S = range(0, END, near ? 12 : 7); g.loft([S.map(s => at(s, SEAT, -TH)), S.map(s => at(-s, SEAT, -TH))], {uv: (i, j) => uv(at(S[j], SEAT)[1] * (i ? -1 : 1), at(S[j], SEAT)[0])});
    g.mat('store/cane');
    g.tube(range(-1, 1, near ? 14 : 6).map(t => [x1(SEAT) + .022 * (1 - t * t), t * y1(SEAT), SEAT - .002]), .009, near ? 7 : 5);
    g.tube([...range(-END, END, near ? 30 : 16).map(s => at(s, Z0)), ...range(1, -1, near ? 10 : 5).slice(1).map(t => F(t, Z0, 0))], .0085, near ? 6 : 4);
    both(s => g.tube([at(s * .23, .20, .010), at(s * .23, .12, .012), at(s * .23, .05, .018), at(s * .23, 0, .026)], t => .0155 - .003 * t, near ? 10 : 6));
    // The cushion, loose, stuffed, with a corded edge.
    const O = cushion(near ? 26 : 15); stuff(O, [[.438, .03], [.442, .006], [.458, 0], ...near ? [[.485, -.003]] : [], [.508, .001], [.520, .011], [.531, -.78], [.538, -.45], [.540, null]]);
    if (near) { const e = ring(O, .515, .003); g.tube([...e, e[0]], .0032, 4); }
  },
};
