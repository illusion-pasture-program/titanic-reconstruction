// The great pipes of a main engine: main steam from bulkhead K to the high-pressure cylinder,
// the receivers between the cylinders, and the exhaust as far as bulkhead L.
// Page: crew/props/engine-steam.md. Their courses are runs of crew/runs/machinery.json and are
// read from there: no course is typed here.
//
// MEASURED on Olympic, on the large drawings of The Shipbuilder 1911 (elevation 89.2 px/m along,
// 88.9 up; plan 82.2 along, 69.3 across):
//   main steam      .574 across bare, axis z 10.50, level; joint with a gland at the stop valve,
//                   x 100.27 to 100.97; flange before the throttle x 93.55; cast elbow up into it
//   stop valve      cover z 10.89, .95 across, on a separator down to z 7.56
//   throttle        flanges z 10.91 and 12.2, body .75, square neck to the cylinder at z 11.54
//   HP to IP        two half elbows and a joint with a gland between, .94 across, z 11.30
//   LP receivers    .65 across, 2.15 outboard, z 12.3 and 10.65; joints with glands at u -4.80 to
//                   -4.23 and 4.27 to 4.84; flanges at u -1.85 and -.33 of the casting on the IP
//                   cylinder, whose two ribs meet in an arch round the pipe
//   exhaust         1.24 across, z 11.46; flanges 1.34 across at x 97.55, 93.96 and 90.23; joints
//                   with discs at x 86.28 and 82.03; slanting flange, 1.74 across, at x 84.35
// TEXT (p. 242): steel pipes, "concertina" joints of two thin conical discs riveted to a steel
//   ring, about 2 ft 6 in larger than the pipe, the discs flanged for the bolts.
// FIG. 54: fat cast elbows on the after LP cylinder; between them a flanged mouth that looks aft,
//   and an upright pot with a bolted cover.
// INFERRED: relief valve on that mouth and on the HP receiver, what the pot is for, lagging and
//   its bands, brackets, bolts, the hand gear of the stop valve, the Brown engine of the throttle.
//
// Axes while drawing: (u, w, z) of the engine, u forward, w outboard, z the ship's own height.
import {add, len, mix, mul, place, sub, unit, cross, clamp} from '../core.mjs';
import {frame, hand} from '../main-engines.mjs';
import {entryOf, lineOf} from '../networks.mjs';
import {PI, TAU, aim} from '../rooms/machinery-kit.mjs';
import {gland, joint, note, sides} from '../rooms/machinery-joints.mjs';

const LAG = 'store/canvas-painted~4', IRON = 'store/iron-cast~2', PAINT = 'store/engine-enamel', BRIGHT = 'store/steel-turned~3', WORN = 'store/steel-worn~4', BRASS = 'store/gunmetal~4', RED = 'machRed';
const SHORT = side => side === 'port' ? 'port' : 'stbd';
// From the ship's metres to (u, w, z) of the engine on that side.
export const own = (side, p) => { const F = frame(hand(side)), d = sub(p, F.o), dot = m => m[0] * d[0] + m[1] * d[1] + m[2] * d[2]; return [dot(F.X), dot(F.Y), dot(F.Z)]; };
const jointOf = (side, id, name) => own(side, entryOf(`steam/${id}`.replace('*', SHORT(side))).joints[name]);
const lineIn = (side, id) => lineOf(`steam/${id}`.replace('*', SHORT(side))).line.map(p => own(side, p));
// The place on a line where u is so much, and the way it runs there.
const atU = (L, u) => { for (let i = 1; i < L.length; i++) if ((L[i - 1][0] - u) * (L[i][0] - u) <= 0 && L[i][0] !== L[i - 1][0]) return {p: L[i - 1].map((v, k) => mix(v, L[i][k], (u - L[i - 1][0]) / (L[i][0] - L[i - 1][0]))), d: unit(sub(L[i], L[i - 1]))}; throw Error(`no place at u ${u}`); };
// The part of a line between two places of u, with those places as its ends.
const between = (L, a, b) => { const lo = Math.min(a, b), hi = Math.max(a, b), P = [atU(L, a).p, ...L.filter(p => p[0] > lo + .01 && p[0] < hi - .01), atU(L, b).p]; return a < b === L[0][0] < L.at(-1)[0] ? P : [P[0], ...P.slice(1, -1).reverse(), P.at(-1)]; };

// Where joints stand, in metres of the ship along x; the others are places of u.
export const AT = {exhaust: [97.55, 93.96, 90.23], disc: 86.28, slant: 84.35, disc2: 82.03, er: [97.0], gland: [-4.60, 4.63], take: [-1.86, -.33]};
export const R = {er: .287, erLag: .31, ip: .39, lp: .33, lpLag: .345, ex: .575, exLag: .61, wide: .795, wideLag: .825, disc: .88, disc2: 1.16};

// --- means -----------------------------------------------------------------------------
const ROUND = (r, f) => f > 1 ? r > .5 ? 34 : r > .25 ? 24 : r > .12 ? 16 : r > .05 ? 10 : 7 : f ? r > .5 ? 22 : r > .25 ? 16 : r > .12 ? 10 : 6 : r > .5 ? 14 : r > .25 ? 10 : 6;
const nut = (g, r, f, h = r * 1.1) => g.turn(f > 1 ? [[r, 0], [r, h], [0, h * 1.3]] : [[r, 0], [r * .5, h]], f > 1 ? 6 : 4, {crease: 30});
const ring = (n, r, f, from = .5) => { for (let i = 0; i < n; i++) { const t = (i + from) / n * TAU; f(r * Math.cos(t), r * Math.sin(t), t); } };
// Nuts on a face at height z of the local frame, looking up (s 1) or down (s -1).
const nuts = (g, n, r, z, size, f, s = 1) => ring(n, r, (x, y, t) => g.at(s > 0 ? place(x, y, z, t) : {X: [Math.cos(t), Math.sin(t), 0], Y: [Math.sin(t), -Math.cos(t), 0], Z: [0, 0, -1], o: [x, y, z], flip: false}, () => nut(g, size, f)));
// Two flanges face to face about o, on a pipe of radius r: a chamfer, the seam between them, a
// fillet to the pipe, bolts with a nut on either side.
function pair(g, o, d, r, rim, f, {t = .045, n = Math.max(8, Math.round(rim * 15) * 2), size = clamp(rim * .045, .014, .027), mat = IRON} = {}) {
  g.at(aim(o, d), () => {
    g.mat(mat); const N = ROUND(rim, f), c = .006, e = .0035;
    g.turn(f > 1 ? [[r, -t - .06], [r + .028, -t - .006], [rim - c, -t], [rim, -t + c], [rim, -e], [rim - .012, 0], [rim, e], [rim, t - c], [rim - c, t], [r + .028, t + .006], [r, t + .06]] : [[r, -t - .05], [r + .03, -t], [rim, -t], [rim, t], [r + .03, t], [r, t + .05]], N);
    if (!f) return; g.mat(BRIGHT); const m = Math.max(rim - size * 1.75, (rim + r + .03) / 2); nuts(g, n, m, t, size, f); nuts(g, n, m, -t, size, f, -1);
  });
}
// Lagging that ends: canvas drawn in to the bare pipe, over so many metres.
const cuff = (g, o, d, r, lag, f) => { if (f) g.at(aim(o, d), () => { g.mat(LAG); g.turn([[lag + .001, -.03], [lag + .004, -.012], [mix(lag, r, .5), .016], [r - .002, .022]], ROUND(lag, f)); }); };
// Bands of sheet that hold the canvas, `every` so far along a straight or bent piece of line.
function bands(g, L, r, f, every = .62) {
  if (f < 2) return; g.mat(WORN); const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + len(sub(L[i], L[i - 1]))); const n = Math.floor(S.at(-1) / every);
  for (let k = 0; k <= n; k++) { const s = (S.at(-1) - n * every) / 2 + k * every, i = Math.max(1, S.findIndex(v => v >= s - 1e-9)), t = (s - S[i - 1]) / (S[i] - S[i - 1]), p = L[i - 1].map((v, j) => mix(v, L[i][j], t)), d = unit(sub(L[i], L[i - 1])); g.at(aim(p, d), () => { g.turn([[r + .004, -.021], [r + .004, .021]], ROUND(r, f)); g.box([r + .001, -.012, -.022], [r + .016, .012, .022]); }); }
}
// A smooth curve through points, n steps a stretch.
const curve = (P, n) => P.slice(1).flatMap((b, i) => { const a = P[i], p = P[i - 1] ?? sub(mul(a, 2), b), q = P[i + 2] ?? sub(mul(b, 2), a); return Array.from({length: n}, (_, j) => { const t = (j + 1) / n; return a.map((v, k) => .5 * (2 * v + (b[k] - p[k]) * t + (2 * p[k] - 5 * v + 4 * b[k] - q[k]) * t * t + (3 * v - p[k] - 3 * b[k] + q[k]) * t ** 3)); }); }).toSpliced(0, 0, P[0]);
// From a point with a way to another with its own: the turn of a casting.
const elbow = (a, da, b, db, n) => { const l = len(sub(b, a)) * .55, c = add(a, mul(da, l)), e = sub(b, mul(db, l)); return Array.from({length: n + 1}, (_, i) => { const t = i / n, s = 1 - t; return a.map((v, k) => s ** 3 * v + 3 * s * s * t * c[k] + 3 * s * t * t * e[k] + t ** 3 * b[k]); }); };
const bar = (g, a, b, r, n = 8) => g.tube([a, b], r, n, {caps: true});
// Flat plate: an outline in a plane through o with the ways e1 and e2, so thick.
function plate(g, o, e1, e2, pts, thick) {
  const n = unit(cross(e1, e2)), at = (p, k) => add(o, add(mul(e1, p[0]), add(mul(e2, p[1]), mul(n, k * thick / 2)))), ccw = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - p[1] * q[0]; }, 0) > 0, P = ccw ? pts : pts.toReversed();
  g.loft([-1, 1].map(k => P.map(p => at(p, k))), {closeU: true, creaseCol: P.map((_, i) => i).concat(P.length)}); for (const k of [-1, 1]) g.fill(P, p => at(p, k), {step: .8, flip: k < 0});
}
// Joint with a gland, measured on the plan: a flange, the wide sleeve, the gland on long studs,
// and the collar that keeps the pipe from leaving it. `d` looks from the sleeve to the gland.
function slide(g, o, d, r, f, {L = .285, sleeve = r + .055, rim = r + .11, cast = IRON, sides = 0} = {}) {
  g.at(aim(o, d), () => {
    const N = Math.max(sides, ROUND(rim, f)), k = f > 1; g.mat(cast);
    g.turn(k ? [[r, -L - .03], [sleeve - .02, -L], [sleeve, -L + .03], [sleeve, .02], [rim - .005, .04], [rim, .045], [rim, .08], [rim - .005, .085], [r + .01, .086]] : [[r, -L - .03], [sleeve, -L + .02], [sleeve, .04], [rim, .04], [rim, .085], [r, .086]], N);
    g.mat(BRASS); g.turn(k ? [[r + .022, .08], [r + .022, .125], [rim - .004, .127], [rim, .131], [rim, .160], [rim - .004, .164], [r + .020, .166], [r + .001, .185]] : [[r + .022, .08], [r + .022, .127], [rim, .127], [rim, .164], [r, .175]], N);
    g.mat(IRON); g.turn(k ? [[r, .24], [rim - .012, .247], [rim - .006, .252], [rim - .006, .276], [rim - .012, .281], [r, .29]] : [[r, .245], [rim - .008, .247], [rim - .008, .281], [r, .283]], N);
    if (!f) return; const n = Math.round(rim * 16) * 2, m = (sleeve + rim) / 2 + .012; g.mat(BRIGHT);
    ring(n, m, (x, y, t) => { if (k) g.tube([[x, y, .085], [x, y, .292]], .0105, 6, {caps: true}); g.at(place(x, y, .164, t), () => nut(g, .020, f)); }); nuts(g, n, m, .04, .019, f, -1); // the nuts under the flange
  });
}
// Joint of the exhaust: two thin conical discs in a riveted ring, a flange on each neck.
function concertina(g, o, d, r, rim, disc, half, f) {
  g.at(aim(o, d), () => {
    const N = ROUND(disc, f), b = half - .03; g.mat(PAINT);
    g.turn([[r + .012, -b], [r + .02, -b + .045], [r + .06, -b + .07], [disc - .13, -.045], [disc - .085, -.034]], N); g.turn([[disc - .085, .034], [disc - .13, .045], [r + .06, b - .07], [r + .02, b - .045], [r + .012, b]], N);
    g.mat(IRON); g.turn(f > 1 ? [[disc - .11, -.036], [disc - .108, -.046], [disc - .004, -.046], [disc, -.042], [disc, .042], [disc - .004, .046], [disc - .108, .046], [disc - .11, .036]] : [[disc - .11, -.036], [disc, -.046], [disc, .046], [disc - .11, .036]], N);
    if (f > 1) ring(Math.round(disc * TAU / .11), disc - .055, (x, y) => { for (const s of [-1, 1]) g.at(s > 0 ? place(x, y, .046) : {X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [x, y, -.046], flip: false}, () => g.turn([[.018, 0], [0, .013]], 5, {crease: 90})); });
  });
  for (const s of [-1, 1]) pair(g, add(o, mul(d, s * half)), d, r + .012, rim, f, {t: .032});
}
// Relief valve with a loaded spring, standing on z 0 of a frame. Its flange is .30 across.
function relief(g, f, k = 1) {
  const n = ROUND(.13 * k, f), s = v => v.map(([r, z]) => [r * k, z * k]); g.mat(IRON);
  g.turn(s([[.15, 0], [.15, .028], [.085, .034], [.08, .07], [.12, .12], [.135, .18], [.12, .24], [.085, .27], [.14, .275], [.14, .30], [.09, .305], [.085, .36], [.075, .38]]), n); if (!f) { g.turn(s([[.075, .38], [.05, .62], [0, .66]]), 6); return; }
  g.mat(IRON); g.tube([[.06 * k, 0, .19 * k], [.21 * k, 0, .19 * k]], .062 * k, f > 1 ? 14 : 8, {caps: true}); g.at(aim([.205 * k, 0, .19 * k], [1, 0, 0]), () => g.turn(s([[.062, -.02], [.105, -.018], [.105, .004], [.055, .006], [.05, -.03]]), f > 1 ? 16 : 8));
  g.mat(BRIGHT); nuts(g, 8, .125 * k, .028 * k, .011 * k, f); nuts(g, 6, .118 * k, .30 * k, .010 * k, f); for (const a of [-1, 1]) bar(g, [0, a * .088 * k, .36 * k], [0, a * .088 * k, .60 * k], .010 * k, 7);
  if (f > 1) g.tube(Array.from({length: 73}, (_, i) => { const a = i / 72 * 6 * TAU; return [.044 * k * Math.cos(a), .044 * k * Math.sin(a), (.385 + .185 * i / 72) * k]; }), .0085 * k, 6); else g.turn(s([[.05, .38], [.05, .57]]), 8);
  g.mat(IRON); g.box([-.03 * k, -.115 * k, .575 * k], [.03 * k, .115 * k, .605 * k], {bevel: .004}); g.mat(BRIGHT); bar(g, [0, 0, .37 * k], [0, 0, .70 * k], .012 * k, 7); g.at(place(0, 0, .605 * k), () => nut(g, .024 * k, f)); for (const a of [-1, 1]) g.at(place(0, a * .088 * k, .605 * k), () => nut(g, .017 * k, f));
}
// Hand wheel about local z, five spokes.
function wheel(g, r, f) {
  const n = f > 1 ? 48 : f ? 28 : 14, t = r * .062; g.loft(Array.from({length: n + 1}, (_, i) => { const a = i / n * TAU; return Array.from({length: f > 1 ? 8 : 5}, (_, j, m = f > 1 ? 8 : 5) => { const b = j / m * TAU, k = r + t * Math.cos(b); return [k * Math.cos(a), k * Math.sin(a), t * Math.sin(b)]; }); }), {closeU: true, flip: true});
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.tube([[.03 * Math.cos(a), .03 * Math.sin(a), 0], [r * .5 * Math.cos(a), r * .5 * Math.sin(a), 0], [r * Math.cos(a), r * Math.sin(a), 0]], t * .62, 6); } g.turn([[0, -.03], [.042, -.03], [.042, .03], [0, .03]], 12);
}
// A pair of bevel wheels in a box: a lump of casting with a boss on each shaft.
const bevel = (g, o, ways, f, r = .085) => { g.mat(IRON); g.at(place(...o), () => g.turn([[0, -r], [r * .6, -r * .9], [r, -r * .5], [r, r * .5], [r * .6, r * .9], [0, r]], f > 1 ? 16 : 9)); for (const d of ways) g.at(aim(o, d), () => g.turn([[r * .55, r * .5], [r * .55, r * 1.35], [r * .3, r * 1.4], [0, r * 1.4]], f > 1 ? 12 : 7)); };

// Sets the drawing in the frame of its prop, which stands on `o` of the engine.
const inside = (g, side, o, draw) => { const h = hand(side); g.at({X: [1, 0, 0], Y: [0, h, 0], Z: [0, 0, 1], o: [-o[0], -h * o[1], -o[2]], flip: h < 0}, draw); };
const FINE = p => p.with.form === 'near' ? 2 : p.with.form === 'far' ? 0 : 1;
// Where each prop stands.
export const PLACES = {
  'engine-stop-valve': side => jointOf(side, 'stop-separator-*', 'drain'),
  'engine-throttle': side => { const [u, w] = jointOf(side, 'throttle-*', 'out'); return [u, w - .67, 10.48]; },
  'engine-receiver-ip': side => { const L = lineIn(side, 'receiver-*-ip'); return [(L[0][0] + L.at(-1)[0]) / 2, 1.5, L[0][2]]; },
  'engine-receiver-lp': (side, low) => { const L = lineIn(side, `receiver-*-lp${low ? '-lower' : ''}`); return [.04, 2.15, L[0][2]]; },
  'engine-exhaust': side => atU(lineIn(side, 'exhaust-*-fwd'), .5).p,
};

// --- 1. stop valve and separator ----------------------------------------------------------
export function drawStopValve(g, p) {
  const f = FINE(p), {side} = p.with, O = PLACES['engine-stop-valve'](side), [u, w, z0] = O, J = k => jointOf(side, 'stop-separator-*', k), a = J('out'), c = J('cross'), i = J('in'), N = ROUND(.45, f);
  inside(g, side, O, () => {
    // Separator: a riveted shell with a dished bottom on a flange, lagged between its flanges.
    g.at(place(u, w, 0), () => {
      g.mat(PAINT); g.turn([[0, z0], [.05, z0 + .003], [.20, z0 + .025], [.34, z0 + .085], [.43, z0 + .18], [.44, z0 + .22]], N); g.turn([[.44, 9.93], [.455, 9.97], [.455, 10.02]], N);
      g.mat(LAG); g.turn([[.44, z0 + .30], [.462, z0 + .33], [.467, z0 + .36], [.467, 9.86], [.462, 9.90], [.44, 9.93]], N); if (f > 1) for (const z of [8.05, 8.55, 9.05, 9.93 - .12]) { g.mat(WORN); g.turn([[.466, z - .022], [.471, z - .02], [.471, z + .02], [.466, z + .022]], N, {crease: 60}); }
      // Valve chest above it, its cover and the yoke of the spindle.
      g.mat(PAINT); g.turn([[.455, 10.10], [.41, 10.13], [.395, 10.18], [.395, 10.78], [.41, 10.81], [.47, 10.822], [.47, 10.86]], N); g.turn([[.47, 10.866], [.47, 10.90], [.40, 10.905], [.33, 10.95], [.18, 11.0], [.13, 11.02], [.12, 11.10], [.17, 11.105], [.17, 11.13], [0, 11.132]], N);
      g.mat(BRASS); g.turn([[.13, 11.13], [.13, 11.155], [.07, 11.16], [.06, 11.19], [0, 11.192]], ROUND(.13, f));
      if (f) { g.mat(BRIGHT); nuts(g, 20, .437, 10.90, .024, f); nuts(g, 20, .437, 10.822, .022, f, -1); nuts(g, 6, .145, 11.13, .013, f); }
      g.mat(IRON); for (const s of [-1, 1]) { g.turn; g.tube([[s * .25, 0, 10.93], [s * .25, 0, 11.45], [s * .19, 0, 11.56], [0, 0, 11.58]], .032, f > 1 ? 10 : 6); } g.turn([[0, 11.52], [.075, 11.52], [.075, 11.64], [0, 11.64]], ROUND(.08, f));
      g.mat(BRIGHT); g.turn([[.034, 11.18], [.034, 11.54], [0, 11.54]], f > 1 ? 12 : 6); g.turn([[0, 11.64], [.03, 11.64], [.03, 11.74], [0, 11.745]], f > 1 ? 10 : 6);
    });
    pair(g, [u, w, z0 + .26], [0, 0, 1], .44, .505, f, {t: .034}); pair(g, [u, w, 10.06], [0, 0, 1], .455, .505, f, {t: .036});
    // Its mouths: from bulkhead K low on the side, to the engine and to the other range above.
    const way = q => unit([q[0] - u, q[1] - w, 0]), neck = (q, d, r, rim, z, from, to) => { const e = add([u, w, z], mul(d, to)); g.mat(PAINT); g.tube([add([u, w, z], mul(d, from)), add([u, w, z], mul(d, to - .06)), e], t => r + (t === 0 ? .05 : 0), ROUND(r, f)); pair(g, e, d, r, rim, f); };
    const K = lineIn(side, 'main-*-K'), dk = unit(sub(K[0], K.at(-1))); neck(i, dk, .30, .40, i[2], .36, .60); const da = way(a), dc = way(c); neck(a, da, R.er + .012, .395, a[2], .30, len(sub(a, [u, w, a[2]]))); neck(c, dc, .20, .30, c[2], .30, len(sub(c, [u, w, c[2]])));
    // Joint with a gland close abaft it, and the pipe's first bands.
    const E = lineIn(side, 'er-*'), d = unit(sub(E.at(-1), E[0])); slide(g, add(E[0], mul(d, .27)), d, R.er, f, {L: .17}); cuff(g, add(E[0], mul(d, .64)), mul(d, -1), R.er, R.erLag, f);
    for (const x of AT.er) { const o = add(E[0], mul(d, (E[0][0] - (x - 91.834 + .021)) / -d[0])); pair(g, o, d, R.er, .395, f); for (const s of [-1, 1]) cuff(g, add(o, mul(d, s * .15)), mul(d, -s), R.er, R.erLag, f); bands(g, [add(E[0], mul(d, .82)), add(o, mul(d, -.2))], R.erLag, f); bands(g, [add(o, mul(d, .2)), add(E.at(-1), mul(d, -.2))], R.erLag, f); }
    drainEnd(g, [u, w, z0], f, .05);
    handGear(g, side, [u, w], f);
  });
}
// A socket with a nut under a vessel, for the pipe of its drain.
const drainEnd = (g, [u, w, z], f, r = .05) => { if (!f) return; g.mat(BRASS); g.at(place(u, w, 0), () => g.turn([[0, z - .05], [r * .8, z - .05], [r * .8, z - .012], [r * 1.3, z - .01], [r * 1.3, z + .012], [0, z + .013]], 10)); };
// From the spindle by bevel wheels down to a wheel at the fore edge of the starting platform.
export const GEAR = {top: 11.79, down: [101.0, 1.80], low: 4.45, wheel: [99.70, 2.30], stand: 3.365};
function handGear(g, side, [u, w], f) {
  const s = hand(side), to = ([x, y]) => own(side, [x, s * y, 0]), [a, b] = to(GEAR.down), [c, e] = to(GEAR.wheel), T = [u, w, GEAR.top], A = [a, b, GEAR.top], B = [a, b, GEAR.low], C = [c, e, GEAR.low], r = .019, n = f > 1 ? 10 : 6, d1 = unit(sub(A, T)), d2 = unit(sub(C, B));
  g.mat(BRIGHT); bar(g, T, A, r, n); bar(g, A, B, r, n); bar(g, B, add(C, mul(d2, .10)), r, n);
  bevel(g, T, [d1, [0, 0, -1]], f); bevel(g, A, [mul(d1, -1), [0, 0, -1]], f); bevel(g, B, [d2, [0, 0, 1]], f);
  // Arms from the separator hold the upright shaft; its foot stands on the plates.
  g.mat(IRON); const v = unit([a - u, b - w, 0]), l = len([a - u, b - w, 0]); for (const z of [9.45, 8.15]) { plate(g, [u, w, z], v, [0, 0, 1], [[.46, -.10], [l - .02, -.03], [l - .02, .03], [.46, .10]], .016); g.at(place(a, b, z - .045), () => g.turn([[r, 0], [.042, 0], [.042, .09], [r, .09]], n)); }
  g.at(place(a, b, 0), () => g.turn([[.13, 1.905], [.13, 1.93], [.055, 1.95], [.045, 2.1], [.045, GEAR.low - .16], [.06, GEAR.low - .07], [0, GEAR.low - .06]], f > 1 ? 16 : 8));
  // Stand with the wheel.
  g.at(place(c, e, 0), () => g.turn([[.12, GEAR.stand], [.12, GEAR.stand + .025], [.05, GEAR.stand + .05], [.038, GEAR.stand + .15], [.038, GEAR.low - .10], [.052, GEAR.low - .05], [0, GEAR.low - .045]], f > 1 ? 16 : 8)); g.at(aim(add(C, mul(d2, -.06)), d2), () => g.turn([[r, 0], [.055, 0], [.055, .12], [r, .12]], n)); g.mat(WORN); g.at(aim(add(C, mul(d2, .11)), d2), () => wheel(g, .24, f));
}

// --- 2. throttle -----------------------------------------------------------------------
export function drawThrottle(g, p) {
  const f = FINE(p), {side} = p.with, O = PLACES['engine-throttle'](side), [u, w] = O, i = jointOf(side, 'throttle-*', 'in'), o = jointOf(side, 'throttle-*', 'out'), E = lineIn(side, 'er-*'), d = unit(sub(E.at(-1), E[0])), N = ROUND(.4, f);
  inside(g, side, O, () => {
    pair(g, i, d, R.er, .395, f); cuff(g, add(i, mul(d, -.15)), d, R.er, R.erLag, f);
    g.mat(PAINT); g.tube(elbow(add(i, mul(d, .04)), d, [u, w, 10.92], [0, 0, 1], f > 1 ? 14 : f ? 8 : 4), t => mix(R.er, .305, t) + .006, ROUND(.3, f)); // even: no swelling at the turn
    pair(g, [u, w, 10.93], [0, 0, 1], .30, .40, f, {t: .034});
    g.at(place(u, w, 0), () => {
      g.mat(PAINT); g.turn([[.30, 10.97], [.35, 11.02], [.375, 11.10], [.375, 11.98], [.385, 12.05], [.42, 12.065], [.42, 12.10]], N); g.turn([[.42, 12.106], [.42, 12.145], [.36, 12.15], [.29, 12.19], [.14, 12.23], [.10, 12.25], [.095, 12.33], [.14, 12.335], [.14, 12.36], [0, 12.362]], N);
      g.mat(BRASS); g.turn([[.11, 12.36], [.11, 12.38], [.055, 12.385], [.05, 12.415], [0, 12.417]], ROUND(.11, f)); if (f) { g.mat(BRIGHT); nuts(g, 18, .388, 12.145, .022, f); nuts(g, 18, .388, 12.065, .020, f, -1); nuts(g, 6, .122, 12.36, .011, f); }
      g.mat(BRIGHT); g.turn([[.024, 12.40], [.024, 12.80], [0, 12.80]], f > 1 ? 10 : 6);
    });
    // Neck to the cylinder: square at the valve, round at the flange (plan: .90 broad). The two flanges are drawn with the cylinder.
    { const K = 32, square = (k, y) => Array.from({length: K}, (_, j) => { const a = (j + .5) / K * TAU, c = Math.cos(a), s = Math.sin(a), q = .36 / Math.max(Math.abs(c), Math.abs(s)) * .99, r = mix(Math.min(q, .43), .36, k); return [u + r * c, y, o[2] + r * s]; }), W = o[1]; g.mat(PAINT); g.loft([square(0, w + .14), square(0, w + .34), square(.35, w + .42), square(1, W - .07), square(1, W - .055)], {closeU: true, flip: true}); }
    // Brown engine: a steam cylinder and an oil cylinder on one rod, that work the spindle by a lever.
    const b = [u - .70, w + .02]; g.mat(IRON); plate(g, [u, w, 11.30], [-1, 0, 0], [0, 0, 1], [[.36, -.12], [.60, -.05], [.60, .05], [.36, .12]], .05); g.at(place(...b, 0), () => { const n = ROUND(.13, f); g.mat(PAINT); g.turn([[0, 10.98], [.15, 10.985], [.15, 11.01], [.12, 11.015], [.12, 11.42], [.15, 11.425], [.15, 11.455], [.10, 11.46]], n); g.turn([[.045, 11.56], [.10, 11.57], [.10, 11.59], [.075, 11.60], [.075, 11.95], [.10, 11.955], [.10, 11.98], [.03, 12.0], [0, 12.0]], n); g.mat(IRON); for (const t of [.6, 2.7, 4.8]) bar(g, [.085 * Math.cos(t), .085 * Math.sin(t), 11.45], [.085 * Math.cos(t), .085 * Math.sin(t), 11.58], .012, 6); g.mat(BRIGHT); g.turn([[.022, 11.45], [.022, 12.72], [0, 12.72]], f > 1 ? 10 : 6); if (f > 1) { nuts(g, 6, .133, 11.455, .009, 1); nuts(g, 6, .088, 11.98, .008, 1); } });
    if (f) { g.mat(WORN); g.box([b[0] - .06, w - .045, 12.70], [u + .32, w - .015, 12.77], {bevel: .006}); g.box([b[0] - .06, w + .015, 12.70], [u + .32, w + .045, 12.77], {bevel: .006}); g.mat(IRON); g.tube([[u + .30, w, 12.14], [u + .30, w, 12.62]], .028, f > 1 ? 10 : 6); g.mat(BRIGHT); for (const x of [b[0], u, u + .30]) bar(g, [x, w - .06, 12.735], [x, w + .06, 12.735], .016, 8); g.mat(WORN); for (const [x, z] of [[b[0], 12.735], [u, 12.735], [u + .30, 12.70]]) g.at(place(x, w, z - .04), () => g.turn([[0, 0], [.013, 0], [.013, .08], [0, .08]], 6)); }
  });
}

// --- 3. HP to IP -----------------------------------------------------------------------------
export function drawReceiverIp(g, p) {
  const f = FINE(p), {side} = p.with, O = PLACES['engine-receiver-ip'](side), L = lineIn(side, 'receiver-*-ip'), r = R.ip, a = L[0], b = L.at(-1), [u, , z] = O, w = Math.max(...L.map(p => p[1])), S = .5;
  inside(g, side, O, () => {
    const way = (p, q) => unit(sub(q, p)), n = f > 1 ? 9 : f ? 5 : 3, x0 = u + .21, x1 = u - .30; g.mat(PAINT); g.tube([a, ...elbow(add(a, mul(way(a, L[1]), .05)), way(a, L[1]), [x0, w, z], [-1, 0, 0], n)], r + .006, ROUND(r, f)); g.tube([b, ...elbow(add(b, mul(way(b, L.at(-2)), .05)), way(b, L.at(-2)), [x1, w, z], [1, 0, 0], n)], r + .006, ROUND(r, f));
    slide(g, [x0 - .22, w, z], [-1, 0, 0], r, f, {L: .16, sleeve: r + .05, rim: r + .095});
    // Relief valve on top of the sleeve.
    const v = [x0 - .10, w, z]; g.mat(PAINT); g.at(place(...v), () => g.turn([[.13, r - .02], [.10, r + .06], [.095, r + .11], [.15, r + .115], [.15, r + .143]], ROUND(.13, f))); g.at(place(v[0], v[1], z + r + .146, PI / 2), () => relief(g, f));
    void S;
  });
}

// --- 4. IP to both LP: one of the two pipes of a side -------------------------------------------
// The turn on a low-pressure cylinder: one casting of even bore, from the flange on the cylinder's
// side outboard and at once along the ship, `s` 1 forward. The plan draws it as a true quarter: outer
// arc .80, axis .47, pipe .66 across; the sleeve of the joint is of one piece with it, and the
// flange of that sleeve stands close behind, hardly larger than the casting. Beside the first flange
// its upper side is flat and ends in a sharp line, that runs out in the bend (Fig. 54).
const TURN = {axis: .47, wall: .008, root: .045, flat: .35, from: .26, to: 1.54};
function turn(g, q, end, s, r, f) {
  const R = TURN.axis, w = end[1], rise = w - R, n = f > 1 ? 16 : f ? 9 : 4, m = f > 1 ? 44 : f ? 28 : 12, z = q[2], E = [], rows = [];
  const add1 = (u, y, a, k, more) => { const o = [-s * Math.cos(a), Math.sin(a)]; E.push([u, y, z]); rows.push(Array.from({length: m}, (_, j) => {
    const p = TURN.from + j / m * TAU, h = (TURN.to - TURN.from) / 2, mid = TURN.from + h, chord = p < TURN.to ? Math.cos(h) / Math.cos(p - mid) : 1, c = (r + TURN.wall + k * TURN.root + more) * mix(1, chord, k * TURN.flat);
    return [u + o[0] * c * Math.cos(p), y + o[1] * c * Math.cos(p), z + c * Math.sin(p)]; })); };
  const ease = t => { const v = clamp(t, 0, 1); return 1 - v * v * (3 - 2 * v); };
  add1(q[0], q[1] - .002, 0, 1, .022); if (f) add1(q[0], q[1] + .018, 0, 1, .006); // the fillet to the flange
  for (let i = 0; i <= n; i++) { const a = i / n * PI / 2; add1(q[0] + s * R * (1 - Math.cos(a)), Math.max(q[1] + .03, rise + R * Math.sin(a)), a, ease(i / n / .6), 0); }
  add1(end[0], w, PI / 2, 0, 0);
  g.mat(PAINT); g.loft(rows, {closeU: true, creaseCol: [0, m], flip: s < 0}); return E;
}
export function drawReceiverLp(g, p) {
  const f = FINE(p), {side, low} = p.with, O = PLACES['engine-receiver-lp'](side, low), name = `receiver-*-lp${low ? '-lower' : ''}`, L = lineIn(side, name), r = R.lp, lag = R.lpLag, z = O[2], w = O[1], N = ROUND(r, f), T = lineIn(side, `receiver-*-take${low ? '-lower' : ''}`)[0];
  inside(g, side, O, () => {
    const X = [1, 0, 0], ends = [[L[0], 1, AT.gland[0]], [L.at(-1), -1, AT.gland[1]]];
    for (const [q, s, G] of ends) {
      const E = turn(g, q, [G - s * .15, w, z], s, r, f);
      slide(g, [G - s * .02, w, z], [s, 0, 0], r, f, {L: .16, sleeve: r + .04, rim: .43, cast: PAINT, sides: f > 1 ? 44 : f ? 24 : 0});
      if (low) under(g, side, q, s, E, f);
    }
    // The casting of the intermediate cylinder: a flange each side, and between them the neck and its ribs.
    const [c0, c1] = AT.take, m = T[0]; for (const u of [c0, c1]) pair(g, [u, w, z], X, r, .44, f); g.mat(PAINT); g.tube([[c0 + .04, w, z], [m - .42, w, z], [m, w, z], [m + .42, w, z], [c1 - .04, w, z]], t => t > .1 && t < .9 ? r + .035 : r + .005, N);
    // Neck, .74 broad, that goes out past the pipe and ends round (plan): a chest into which both pipes open.
    { const K = f > 1 ? 32 : f ? 20 : 12, y0 = T[1] + .044, h0 = low ? .335 : .30, c0 = y => mix(T[2], z, clamp((y - y0 - .06) / (w - .40 - y0), 0, 1)), row = (y, b, h) => Array.from({length: K}, (_, j) => { const a = (j + .5) / K * TAU, c = Math.cos(a), s = Math.sin(a), e = Math.min(1 / Math.max(Math.abs(c), Math.abs(s)), 1.20); return [m + b * c * e, y, c0(y) + h * s * e]; }), n = f > 1 ? 7 : f ? 4 : 2;
      g.loft([row(y0, .42, h0), row(y0 + .05, .375, h0), row(y0 + .20, .37, h0 + .02), row(w - .34, .37, .39), row(w + .04, .37, .39), ...Array.from({length: n}, (_, i) => { const t = (i + 1) / n * PI / 2; return row(w + .04 + .37 * Math.sin(t), Math.max(.02, .37 * Math.cos(t)), .39 - .06 * (1 - Math.cos(t))); })], {closeU: true, flip: true}); g.fill(row(w + .41, .02, .33).map(p => [p[0], p[2]]), p => [p[0], w + .41, p[1]], {step: .5, flip: true}); }
    // A rib from either end of the flange to the round of the neck.
    if (f) for (const s of [-1, 1]) { const y0 = T[1] + .044, A = [[m + s * .79, y0, T[2], low ? .30 : .26], [m + s * .375, w + .16, z, .385]], th = .026, d = unit([A[1][0] - A[0][0], A[1][1] - A[0][1], 0]), n = [-d[1], d[0]];
      g.loft([0, .5, 1].map(t => { const [x, y, c, v] = A[0].map((q, k) => mix(q, A[1][k], t)); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + n[0] * a * th, y + n[1] * a * th, c + b * v]); }), {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: false}); }
    // Lagging of the two long pipes between: its ends, and bands.
    for (const [a, b] of [[AT.gland[0] + .36, c0 - .16], [c1 + .16, AT.gland[1] - .36]]) { cuff(g, [a, w, z], [-1, 0, 0], r, lag, f); cuff(g, [b, w, z], [1, 0, 0], r, lag, f); bands(g, [[a + .06, w, z], [b - .06, w, z]], lag, f); }
  });
}
// On the lower elbow of an LP cylinder: the mouth that looks away from the engine, with its relief
// valve, and the pot that gathers water (Fig. 54).
function under(g, side, q, s, E, f) {
  const w = E.at(-1)[1], z = q[2], e = [q[0] + s * .10, w - .10, z]; g.mat(PAINT); const m = [e[0] - s * .16, e[1], z + .70]; g.tube(elbow([e[0], e[1], z + .30], [0, 0, 1], m, [-s, 0, 0], f > 1 ? 10 : 5), .21, ROUND(.3, f)); pair(g, m, [-s, 0, 0], .20, .305, f, {t: .026, n: 14, size: .016, mat: PAINT});
  // The valve on the cover of the mouth.
  g.at(aim(add(m, [-s * .024, 0, 0]), [-s, 0, 0]), () => { g.mat(IRON); g.turn([[.305, 0], [.20, .004], [.18, .012], [.12, .02], [0, .02]], ROUND(.3, f)); g.at(place(0, 0, .02, PI), () => relief(g, f, 1.12)); });
  const [u, y] = own(side, entryOf(`steam/receiver-pot-${SHORT(side)}-${s > 0 ? 'aft' : 'fwd'}`).at), n = ROUND(.26, f), b = 9.34, T = elbow([u, y, b + .74], [0, 0, 1], [e[0], e[1] + .10, z - .38], [0, -.45, .89], f > 1 ? 8 : 4);
  g.mat(PAINT); g.at(place(u, y, 0), () => { g.turn([[0, b], [.06, b + .004], [.16, b + .05], [.215, b + .13], [.22, b + .18], [.22, b + .60], [.265, b + .61], [.265, b + .64]], n); g.turn([[.265, b + .645], [.265, b + .675], [.17, b + .68], [.11, b + .71], [.09, b + .72], [.09, b + .76]], n); });
  g.tube(T, .09, ROUND(.1, f)); if (f) { g.mat(BRIGHT); g.at(place(u, y, 0), () => { nuts(g, 12, .243, b + .675, .014, f); nuts(g, 12, .243, b + .61, .013, f, -1); }); }
  // On its pipe a small mouth that looks aft, closed (Fig. 54).
  if (f) { const o = T[Math.round(T.length * .6)], k = add(o, [-s * .20, 0, 0]); g.mat(PAINT); g.tube([o, k], .055, 12); pair(g, k, [-s, 0, 0], .055, .125, f, {t: .018, n: 6, size: .012, mat: PAINT}); g.at(aim(add(k, [-s * .017, 0, 0]), [-s, 0, 0]), () => g.turn([[.12, 0], [.05, .012], [0, .012]], 12)); }
  drainEnd(g, [u, y, b], f, .05);
}

// --- 5. exhaust ----------------------------------------------------------------------------------
export function drawExhaust(g, p) {
  const f = FINE(p), {side} = p.with, O = PLACES['engine-exhaust'](side), A = lineIn(side, 'exhaust-*-fwd'), B = lineIn(side, 'exhaust-*-aft'), C = lineIn(side, 'exhaust-*-lp2'), U = x => x - 91.834 + .031, r = R.ex, rim = .67;
  inside(g, side, O, () => {
    // Elbow of the forward cylinder, cast.
    const x0 = AT.exhaust[0], K = A.filter(q => q[0] > U(x0)); g.mat(PAINT); g.tube([...K, atU(A, U(x0)).p], t => r + .018 * Math.min(1, t * 6, (1 - t) * 8), ROUND(r, f));
    const J = AT.exhaust.map(x => atU(A, U(x))); for (const {p: o, d} of J) pair(g, o, d, r, rim, f, {t: .034, n: 26});
    // The pipe, lagged between its joints.
    const X = [...AT.exhaust, AT.disc + .20]; for (let i = 0; i < 3; i++) { const a = U(X[i]) - .13, b = U(X[i + 1]) + .13, P = [atU(A, a), atU(A, b)]; cuff(g, P[0].p, mul(P[0].d, -1), r, R.exLag, f); cuff(g, P[1].p, P[1].d, r, R.exLag, f); bands(g, between(A, a - .08, b + .08), R.exLag, f, .74); }
    // First joint with discs, before the casting that takes the after cylinder.
    { const o = atU(B, U(AT.disc)); concertina(g, [U(AT.disc), o.p[1], o.p[2]], o.d, r, rim, R.disc, .20, f); }
    const a = U(AT.disc) - .20, s = atU(B, U(AT.slant)), P = [atU(B, a).p, ...between(B, a, U(AT.slant)).slice(1, -1), s.p], S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + len(sub(P[i], P[i - 1])));
    g.mat(PAINT); { const Q = f ? curve(P, f > 1 ? 3 : 2) : P, l = Q.map((q, i) => i ? len(sub(q, Q[i - 1])) : 0).map((v => x => v += x)(0)), wide = i => { const t = clamp((l[i] - .15) / (l.at(-1) - .45), 0, 1); return mix(r + .012, R.wide, t * t * (3 - 2 * t)); }; g.tube(Q, t => wide(Math.round(t * (Q.length - 1))), ROUND(R.wide, f)); }
    { const q = C[0], e = [q[0], C.at(-1)[1], q[2]], d = unit(sub(e, q)), l = len(sub(e, q)); g.tube([q, add(q, mul(d, .06)), add(q, mul(d, .20)), add(q, mul(d, l * .75))], t => t < .2 ? r : r + .035, ROUND(r, f)); }
    pair(g, s.p, s.d, R.wide, .87, f, {t: .036, n: 34});
    const t = atU(B, U(AT.disc2)); concertina(g, t.p, t.d, R.wide, .885, R.disc2, .235, f);
    { const a1 = U(AT.slant) - .16, b1 = U(AT.disc2) + .40, q = [atU(B, a1), atU(B, b1)]; cuff(g, q[0].p, mul(q[0].d, -1), R.wide, R.wideLag, f); cuff(g, q[1].p, q[1].d, R.wide, R.wideLag, f); bands(g, between(B, a1 - .08, b1 + .08), R.wideLag, f, .74); }
    for (const b of BRACKETS) bracket(g, side, b, A, f);
  });
}
// Brackets on the heads of the inboard columns: an arm over the foot of the cylinder, between two
// of its bolts, a cradle under the main steam pipe and, farther in, one under the exhaust.
export const BRACKETS = [{u: 2.64, steam: true, exhaust: true}, {u: -2.40, exhaust: true}];
function bracket(g, side, {u, steam, exhaust}, A, f) {
  const e = atU(A, u).p, m = steam ? atU(lineIn(side, 'er-*'), u).p : null, top = 9.93, w0 = 1.58, W = -e[1], n = f > 1 ? 14 : 7, cradle = (c, r, wide) => { const a = i => PI * (1.18 + .64 * i / n), row = (x, k) => Array.from({length: n + 1}, (_, i) => [c[0] + x, c[1] + k * Math.cos(a(i)), c[2] + k * Math.sin(a(i))]); for (const [p, q] of [[row(-wide, r + .002), row(wide, r + .002)], [row(wide, r + .03), row(-wide, r + .03)], [row(-wide, r + .03), row(-wide, r + .002)], [row(wide, r + .002), row(wide, r + .03)]]) g.loft([q, p]); };
  g.mat(PAINT); const V = [0, -1, 0], Z = [0, 0, 1]; plate(g, [u, 0, 0], V, Z, [[w0, 9.832], [1.76, 9.832], [1.80, 9.66], [2.05, 9.70], [W + .30, 9.86], [W + .30, top], [w0, top]], .026); g.box([u - .075, -(W + .32), top], [u + .075, -w0, top + .022], {bevel: .004}); g.box([u - .075, -1.74, 9.831], [u + .075, -w0, 9.853], {bevel: .004});
  if (m) { const b = m[2] - R.erLag; plate(g, [u, 0, 0], V, Z, [[-m[1] - .20, top + .02], [-m[1] + .20, top + .02], [-m[1] + .17, b + .015], [-m[1], b - .028], [-m[1] - .17, b + .015]], .022); cradle(m, R.erLag, .06); }
  if (exhaust) { const b = e[2] - R.exLag; plate(g, [u, 0, 0], V, Z, [[W - .30, top + .02], [W + .30, top + .02], [W + .20, 10.3], [W + .24, b + .02], [W, b - .028], [W - .24, b + .02], [W - .12, 10.3]], .024); cradle(e, R.exLag, .07); }
  if (f) { g.mat(BRIGHT); for (const [x, y] of [[-.05, W - .24], [.05, W - .24], [-.05, W + .24], [.05, W + .24]]) g.at(place(u + x, -y, top + .022), () => nut(g, .014, f)); }
}

// --- the pipes themselves, on their runs, and what is set down with them --------------------------------
// One run between its ends: lagged, and bare for so many metres at each place of `bare` (metres
// along it, from and to). The pipe is one, so it is noted once.
function piped(g, id, r, lag, bare = [], {step = 1.8, a = 0, b} = {}) {
  const w = lineOf(id), S = w.along, end = b ?? w.length, cuts = [a, end, ...bare.flat()].map(v => clamp(v, a, end)).sort((m, n) => m - n).filter((v, i, l) => !i || v - l[i - 1] > .002), at = s => { let i = 1; while (i < S.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1]); return w.line[i - 1].map((v, k) => mix(v, w.line[i][k], t)); }, from = g.idx.length, all = [], thick = [];
  for (let i = 1; i < cuts.length; i++) { const [m, n] = [cuts[i - 1], cuts[i]], open = bare.some(([x, y]) => (m + n) / 2 > x && (m + n) / 2 < y), P = [m, ...S.filter(s => s > m + .02 && s < n - .02), n].flatMap((s, k, l) => { if (!k) return [s]; const c = Math.max(1, Math.ceil((s - l[k - 1]) / step)); return Array.from({length: c}, (_, j) => mix(l[k - 1], s, (j + 1) / c)); }).map(at); g.mat(open ? IRON : LAG); g.tube(P, open ? r : lag, sides(lag)); thick.push(open ? r : lag); all.push(...(all.length ? P.slice(1) : P)); }
  // Where the lagging stops on the bare pipe it is worked off to it.
  g.mat(LAG); for (let i = 1; i < thick.length; i++) if (lag - r > .004 && thick[i] !== thick[i - 1]) { const s = cuts[i], k = thick[i] > thick[i - 1] ? -.03 : .03; g.tube([at(s), at(s + k)], u => mix(lag, r + .001, u), sides(lag)); }
  note(g, 'pipe', all, {r: lag, ends: [thick[0], thick.at(-1)], from, run: id, cut: [a > .7, end < w.length - .7]});
}
const along = (id, p) => { const w = lineOf(id); let best = [9, 0]; for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], d = sub(w.line[i], a), l = d.reduce((s, v) => s + v * v, 0), t = clamp(d.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / l, 0, 1), o = len(sub(add(a, mul(d, t)), p)); if (o < best[0]) best = [o, mix(w.along[i - 1], w.along[i], t)]; } return best[1]; };
const alongX = (id, x) => { const L = lineOf(id).line; for (let i = 1; i < L.length; i++) if ((L[i - 1][0] - x) * (L[i][0] - x) <= 0 && L[i][0] !== L[i - 1][0]) return along(id, L[i - 1].map((v, k) => mix(v, L[i][k], (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0])))); throw Error(`${id} does not pass x ${x}`); };
const SIDES = ['port', 'starboard'], set = (g, name, side, more = {}) => { const o = PLACES[name](side, more.low); return g.at(frame(hand(side)), () => g.put(`prop/${name}`, ...o, 0, {with: {side, ...more}})); };
// What a fitting closes, told to crew/tools/joined.mjs, which does not look into props.
const told = (g, id, what, s, r, more = {}) => { const w = lineOf(id), i = Math.max(1, w.along.findIndex(v => v >= s - 1e-6)), t = (s - w.along[i - 1]) / (w.along[i] - w.along[i - 1]), p = w.line[i - 1].map((v, k) => mix(v, w.line[i][k], t)); note(g, what, [p], {r, from: g.idx.length, ...more}); };

export const STEAM_NET = ['steam/cross', ...['port', 'stbd'].flatMap(n => [`steam/main-${n}-K`, `steam/er-${n}`, `steam/drain-${n}-separator`])];
// Main steam of both engines, from bulkhead K at x `K`.
export function mainSteam(g, K) {
  for (const side of SIDES) {
    const n = SHORT(side), k = `steam/main-${n}-K`, e = `steam/er-${n}`, w = lineOf(e), from = alongX(k, K - .036), W = lineOf(k).length, stop = W - .60, J = AT.er.map(x => alongX(e, x));
    piped(g, k, .30, .33, [[stop - .10, stop + .3]], {a: from, b: stop + .2}); g.mat(IRON); gland(g, stretchAt(k, from), [-1, 0, 0], .33); told(g, k, 'joint', stop, .3); told(g, k, 'valve', W, .3, {L: .4}); // the last of it lies in the separator
    piped(g, e, R.er, R.erLag, [[0, .66], ...J.map(s => [s - .15, s + .15]), [w.length - .15, w.length]]); for (const s of [0, ...J, w.length]) told(g, e, 'joint', s, R.er);
    set(g, 'engine-stop-valve', side); set(g, 'engine-throttle', side);
    thin(g, `steam/drain-${n}-separator`, side);
  }
  // Between the two ranges, with its valve to port of the middle, as the plan has it.
  const c = 'steam/cross', l = lineOf(c).length, v = lineOf(c).line[0], q = [v[0], 1.25, v[2]], s = along(c, q); piped(g, c, .20, .22, [[0, .13], [s - .52, s + .52], [l - .13, l]]); told(g, c, 'joint', 0, .2); told(g, c, 'joint', l, .2); crossValve(g, q);
}
const stretchAt = (id, s) => { const w = lineOf(id), i = Math.max(1, w.along.findIndex(v => v >= s - 1e-6)), t = (s - w.along[i - 1]) / (w.along[i] - w.along[i - 1]); return w.line[i - 1].map((v, k) => mix(v, w.line[i][k], t)); };
function crossValve(g, o) {
  g.at(aim(o, [0, 1, 0]), () => { g.mat(IRON); g.turn([[.20, -.36], [.21, -.30], [.28, -.16], [.30, 0], [.28, .16], [.21, .30], [.20, .36]], 32); }); for (const s of [-1, 1]) joint(g, add(o, [0, s * .38, 0]), [0, 1, 0], .20);
  g.at(place(...o), () => { g.mat(IRON); g.turn([[.19, .20], [.19, .33], [.25, .335], [.25, .365], [.15, .38], [.07, .44], [.07, .50], [0, .502]], 24); g.mat(BRIGHT); nuts(g, 12, .225, .365, .014, 1); g.turn([[.02, .50], [.02, .72], [0, .72]], 9); g.mat(IRON); for (const s of [-1, 1]) g.tube([[s * .12, 0, .39], [s * .12, 0, .62], [0, 0, .66]], .016, 7); g.mat(RED); g.at(place(0, 0, .71), () => wheel(g, .21, 2)); }); note(g, 'valve', [o], {r: .2, L: .4});
}
// A small pipe of copper for a drain, with a steam trap or a cock in it.
function thin(g, id, side) {
  const w = lineOf(id), r = w.sec.d / 2, P = w.line, had = g.idx.length; g.mat('machCopper'); g.tube(P, r, 10); note(g, 'pipe', P, {r, from: had, run: id}); joint(g, P.at(-1), sub(P.at(-1), P.at(-2)), r); joint(g, P[0], sub(P[1], P[0]), r); void side;
  const s = w.length * .5, o = stretchAt(id, s), d = unit(sub(stretchAt(id, s + .05), o)); g.mat(BRASS); g.at(aim(o, d), () => g.turn([[r, -.092], [r * 1.9, -.086], [r * 1.9, -.066], [r * 1.5, -.06], [r * 2.4, -.034], [r * 2.4, .034], [r * 1.5, .06], [r * 1.9, .066], [r * 1.9, .086], [r, .092]], 14)); note(g, 'valve', [o], {r, L: .15});
}

export const receiverNet = n => [...['ip', 'take', 'lp', 'take-lower', 'lp-lower'].map(k => `steam/receiver-${n}-${k}`), ...['aft', 'fwd'].map(k => `steam/drain-${n}-receiver-${k}`)];
export function receivers(g, n) {
  const side = n === 'port' ? 'port' : 'starboard', x = u => own(side, [91.834, 0, 0]) && u + 91.834;
  // Their castings are props. The run is drawn whole as the pipe inside them, so nothing is broken off.
  const bareLp = L => { const id = `steam/receiver-${n}-lp${L}`, l = lineOf(id).length, G = AT.gland.map(u => alongX(id, x(u) + .024)), T = AT.take.map(u => alongX(id, x(u) + .024)); return [[0, G[0] + .36], [T[0] - .16, T[1] + .16], [G[1] - .36, l]]; };
  { const id = `steam/receiver-${n}-ip`; piped(g, id, R.ip - .004, R.ip - .004, [[0, 9]]); told(g, id, 'joint', 0, R.ip); told(g, id, 'joint', lineOf(id).length, R.ip); set(g, 'engine-receiver-ip', side); }
  for (const L of ['', '-lower']) { const id = `steam/receiver-${n}-lp${L}`, t = `steam/receiver-${n}-take${L}`; piped(g, id, R.lp - .003, R.lpLag, bareLp(L)); piped(g, t, .30, .30, [[0, 9]]); for (const s of [0, lineOf(id).length]) told(g, id, 'joint', s, R.lp); told(g, t, 'joint', 0, .33); told(g, id, 'tee', along(id, lineOf(t).line.at(-1)), R.lp, {L: .76}); set(g, 'engine-receiver-lp', side, {low: L ? 1 : 0}); }
  for (const k of ['aft', 'fwd']) { const id = `steam/drain-${n}-receiver-${k}`; thin(g, id, side); told(g, id, 'valve', 0, .025, {L: .1}); } // out of the pot, which is in the prop
}

export const EXHAUST_NET = ['port', 'stbd'].flatMap(n => ['fwd', 'aft', 'lp2'].map(k => `steam/exhaust-${n}-${k}`));
// Exhaust of both engines as far as the hole in bulkhead L at x `L`, where the turbine room goes on.
export function exhausts(g, L) {
  for (const side of SIDES) {
    const [A, B, C] = ['fwd', 'aft', 'lp2'].map(k => `steam/exhaust-${SHORT(side)}-${k}`), a = lineOf(A), c = lineOf(C), J = AT.exhaust.map(x => alongX(A, x)), s = alongX(B, AT.slant), t = alongX(B, AT.disc2), hole = alongX(B, L), disc = alongX(A, AT.disc + .2);
    piped(g, A, R.ex - .004, R.exLag, [[0, J[0] + .13], ...J.slice(1).map(v => [v - .13, v + .13]), [disc - .13, a.length]]); for (const v of [0, ...J, a.length]) told(g, A, 'joint', v, R.ex); { const e = a.line.at(-1), d = unit(sub(e, a.line.at(-2))); note(g, 'bellows', [-.05, .05].map(k => e.map((v, i) => v + d[i] * k)), {r: R.ex}); /* both ends of the joint: crew/tools/joined.mjs */ }
    piped(g, B, R.wide - .01, R.wideLag, [[s - .1, s + .16], [t - .40, t + .40]], {a: s, b: hole}); told(g, B, 'joint', s, R.wide); told(g, B, 'joint', t, R.wide);
    { const w = lineOf(B), P = [w.line[0], ...w.line.filter((_, i) => w.along[i] > .02 && w.along[i] < s - .02), stretchAt(B, s)], had = g.idx.length; g.mat(IRON); g.tube(P, u => mix(R.ex - .02, R.wide - .03, Math.max(0, u - .25) / .75), sides(R.ex)); note(g, 'pipe', P, {r: R.wide, ends: [R.ex, R.wide], from: had, run: B, cut: [false, true]}); }
    piped(g, C, R.ex - .01, R.ex - .01, [[0, 9]], {b: c.length}); told(g, C, 'joint', 0, R.ex); note(g, 'tee', [c.line.at(-1)], {r: R.wide, L: 1.2, from: g.idx.length}); note(g, 'branch', [c.line.at(-1), c.line[0]], {r: R.ex, main: R.wide});
    set(g, 'engine-exhaust', side);
  }
}
