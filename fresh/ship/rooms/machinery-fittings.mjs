// What stands in a stokehold: furnace fronts, smokebox doors, gauges, the
// telegraph and the stoking indicators, tools, barrows, coal and ash.
//
// Every kind here has its origin on the line or wall it is fixed to, with +x
// out into the room. The Shipbuilder 1911, Figs. 44, 45, 48, 69 and 70. How a
// stokehold looks in use: plate 58 of E. G. Diggle, The Romance of a Modern
// Liner, 1930, the coal-fired stokehold of Aquitania.
import {place, mix} from '../core.mjs';
import {duplex} from './machinery-stoking.mjs';
import {PI, TAU, FIG, PLATE, aim, alongX, drum, bar, studs, rivet, pipe, wheel, valve, heap} from './machinery-kit.mjs';

const OLY = {status: 'sister', ship: 'Olympic'};
const AQ = 'E. G. Diggle, The Romance of a Modern Liner, 1930, plate 58: stokehold of Aquitania';
export const rnd = k => { const v = Math.sin(k * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };

// --- letters of single strokes: cast plates, white paint and chalk -----------------
const arc = (x, y, a, b, r0, r1, n = 8) => Array.from({length: n + 1}, (_, i) => { const t = mix(r0, r1, i / n) * PI; return [x + a * Math.cos(t), y + b * Math.sin(t)]; });
export const FONT = {
  D: [[[0, 0], [0, 1], [.28, 1], ...arc(.28, .5, .36, .5, .5, -.5, 9), [0, 0]]], K: [[[0, 0], [0, 1]], [[.60, 1], [0, .40]], [[.20, .60], [.64, 0]]], X: [[[0, 0], [.62, 1]], [[0, 1], [.62, 0]]], '’': [[[.08, 1.02], [.03, .78]]], '&': [[[.68, 0], [.14, .70], ...arc(.32, .80, .19, .20, .9, -.4, 8), [.06, .36], ...arc(.28, .24, .27, .24, .8, 1.75, 8), [.66, .42]]],
  A: [[[0, 0], [.35, 1], [.7, 0]], [[.13, .36], [.57, .36]]], B: [[[0, 0], [0, 1], [.4, 1], ...arc(.4, .76, .22, .24, .5, -.5, 5), [0, .52]], [[.4, .52], ...arc(.4, .26, .26, .26, .5, -.5, 5), [0, 0]]], C: [arc(.38, .5, .36, .5, .28, 1.72, 10)],
  E: [[[.58, 0], [0, 0], [0, 1], [.58, 1]], [[0, .52], [.46, .52]]], F: [[[0, 0], [0, 1], [.58, 1]], [[0, .52], [.46, .52]]], G: [[...arc(.38, .5, .36, .5, .28, 1.75, 10), [.72, .42], [.44, .42]]], H: [[[0, 0], [0, 1]], [[.62, 0], [.62, 1]], [[0, .52], [.62, .52]]], I: [[[.05, 0], [.05, 1]]],
  L: [[[0, 1], [0, 0], [.52, 0]]], M: [[[0, 0], [0, 1], [.4, .25], [.8, 1], [.8, 0]]], N: [[[0, 0], [0, 1], [.62, 0], [.62, 1]]], O: [arc(.38, .5, .38, .5, 0, 2, 14)], P: [[[0, 0], [0, 1], [.36, 1], ...arc(.36, .74, .24, .26, .5, -.5, 5), [0, .48]]], R: [[[0, 0], [0, 1], [.36, 1], ...arc(.36, .74, .24, .26, .5, -.5, 5), [0, .48]], [[.34, .48], [.64, 0]]],
  S: [[...arc(.3, .74, .28, .26, .2, 1.5, 7), ...arc(.3, .25, .3, .25, .5, -.8, 7)]], T: [[[0, 1], [.64, 1]], [[.32, 1], [.32, 0]]], U: [[[0, 1], [0, .3], ...arc(.31, .3, .31, .3, 1, 2, 7), [.62, 1]]], V: [[[0, 1], [.32, 0], [.64, 1]]], W: [[[0, 1], [.2, 0], [.44, .8], [.68, 0], [.88, 1]]], Y: [[[0, 1], [.32, .5], [.64, 1]], [[.32, .5], [.32, 0]]],
  0: [arc(.3, .5, .3, .5, 0, 2, 14)], 1: [[[.05, .8], [.25, 1], [.25, 0]]], 2: [[...arc(.3, .7, .28, .3, .9, -.2, 7), [0, 0], [.6, 0]]], 3: [[...arc(.28, .75, .26, .25, .8, -.5, 7), ...arc(.28, .26, .3, .26, .5, -.8, 7)]], 4: [[[.44, 0], [.44, 1], [0, .32], [.62, .32]]], 5: [[[.54, 1], [.08, 1], [.04, .56], ...arc(.28, .32, .3, .32, .6, -.8, 8)]],
  6: [[[.5, 1], [.1, .5], ...arc(.3, .3, .28, .3, .9, -1.1, 12)]], 7: [[[0, 1], [.6, 1], [.2, 0]]], 8: [arc(.3, .75, .24, .25, -.5, 1.5, 10), arc(.3, .26, .3, .26, .5, 2.5, 10)], 9: [[[.1, 0], [.5, .5], ...arc(.3, .7, .28, .3, -.1, 1.9, 12)]], '/': [[[0, 0], [.4, 1]]], '|': [[[.05, 0], [.05, 1]]], o: [arc(.2, .75, .2, .2, 0, 2, 10), [[0, .42], [.4, .42]]],
};
const wideOf = c => { const l = FONT[c]; return l ? Math.max(...l.flat().map(p => p[0])) : .4; };
export const measure = (t, gap = .28) => [...t].reduce((s, c) => s + wideOf(c) + gap, -gap);
// Writes on the plane local y (to the reader's right when he looks along -x),
// z up, standing `x` off the face. `at` bends the line of writing if given.
// Every stroke is one band: its joints are whole.
export function write(g, text, y, z, h, x = .001, {weight = .16, gap = .28, middle = true, shake = 0, at = null} = {}) {
  let u = middle ? -measure(text, gap) / 2 : 0; const n = [1, 0, 0]; let k = 0;
  for (const c of text) {
    for (const line of FONT[c] ?? []) for (const band of bands(shake ? line.map(v => v.map(q => q + (rnd(k++ * 3 + y * 7) - .5) * shake)) : line, h > .07 ? 3 : 1, weight, 0, .45)) {
      const v = band.map(side => side.map(([s, t]) => { const [Y, Z] = at ? at((u + s) * h, t * h) : [y + (u + s) * h, z + t * h]; return g.vertex([x, Y, Z], n, [Y, Z]); }));
      for (let i = 1; i < v.length; i++) { g.tri(v[i - 1][0], v[i][0], v[i][1]); g.tri(v[i - 1][0], v[i][1], v[i - 1][1]); }
    }
    u += wideOf(c) + gap;
  }
}
// The numbers of the boilers, 1 high, as a sign painter lays them with a flat
// brush: upright strokes .20 broad, level ones .12, heads and feet cut level.
const RING = (x, y, a, b) => arc(x, y, a, b, 0, 2, 28), SIX = [RING(.31, .30, .22, .24), [[.52, .86], [.42, .935], [.31, .915], [.20, .80], [.12, .60], [.09, .32]]];
export const PAINTED = {
  0: [RING(.32, .5, .22, .44)], 1: [[[.27, -.1], [.27, 1.1]], [[.05, .76], [.25, .93]]],
  2: [[...arc(.31, .71, .21, .23, .93, -.22, 14), [.30, .30], [-.02, -.05]], [[.03, .06], [.62, .06]]],
  3: [arc(.29, .745, .19, .195, .86, -.5, 14), arc(.29, .295, .22, .235, .5, -.86, 14), [[.19, .54], [.31, .54]]],
  4: [[[.45, -.1], [.45, 1.1]], [[.45, 1.05], [.10, .30]], [[.01, .27], [.64, .27]]],
  5: [[[.09, .94], [.55, .94]], [[.17, 1.05], [.15, .50]], arc(.29, .31, .23, .25, .80, -.86, 14)],
  6: SIX, 7: [[[.03, .94], [.60, .94]], [[.56, 1.05], [.20, -.1]]], 8: [RING(.31, .755, .185, .185), RING(.31, .29, .225, .23)], 9: SIX.map(l => l.map(([x, y]) => [.62 - x, 1 - y])),
};
export function paint(g, text, y, z, h, x) {
  const wide = c => c === '1' ? .37 : .63; let u = -([...text].reduce((s, c) => s + wide(c) + .14, -.14)) / 2;
  for (const c of text) {
    for (const line of PAINTED[c]) for (const band of bands(line, line.length > 9 ? 1 : 4, .20, .12, 0)) for (let i = 1; i < band.length; i++) {
      let p = [band[i - 1][0], band[i][0], band[i][1], band[i - 1][1]];
      for (const [lim, s] of [[0, 1], [1, -1]]) p = p.flatMap((a, j) => { const b = p[(j + 1) % p.length], da = (a[1] - lim) * s, db = (b[1] - lim) * s, cut = da * db < 0 ? [a.map((v, k) => v + (b[k] - v) * da / (da - db))] : []; return da >= 0 ? [a, ...cut] : cut; });
      const v = p.map(([s, t]) => g.vertex([x, y + (u + s) * h, z + t * h], [1, 0, 0], [y + (u + s) * h, z + t * h])); for (let j = 2; j < v.length; j++) g.tri(v[0], v[j - 1], v[j]);
    }
    u += wide(c) + .14;
  }
}
// One stroke as bands of [right, left] points: rounded where the line bends
// gently, mitred at corners, and begun anew where it doubles back.
export function bands(line, cuts, weight, brush = 0, past = .7) {
  const P = line.filter((p, i) => !i || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > .025), m = P.length - 1; if (m < 1) return [];
  const way = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, bend = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1])));
  const D = Array.from({length: m}, (_, i) => way(P[i], P[i + 1])), ring = m > 2 && Math.hypot(P[0][0] - P[m][0], P[0][1] - P[m][1]) < .02 && bend(D[m - 1], D[0]) < 1;
  // The way of the pen at each point, or none at a corner.
  const T = P.map((_, i) => { const a = i ? D[i - 1] : ring ? D[m - 1] : null, b = i < m ? D[i] : ring ? D[0] : null; return !a || !b ? null : bend(a, b) < 1 ? way([0, 0], [a[0] + b[0], a[1] + b[1]]) : null; });
  const list = []; // [point, way in, way out]
  for (let i = 0; i < m; i++) {
    const p = P[i], q = P[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), a = T[i] ?? D[i], b = T[i + 1] ?? D[i], N = T[i] || T[i + 1] ? cuts : 1;
    for (let j = i ? 1 : 0; j <= N; j++) {
      const t = j / N, c = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, 3 * t * t - 2 * t ** 3, t ** 3 - t * t], e = [6 * t * t - 6 * t, 3 * t * t - 4 * t + 1, 6 * t - 6 * t * t, 3 * t * t - 2 * t];
      const at = [0, 1].map(d => c[0] * p[d] + c[1] * a[d] * l + c[2] * q[d] + c[3] * b[d] * l), dir = way([0, 0], [0, 1].map(d => e[0] * p[d] + e[1] * a[d] * l + e[2] * q[d] + e[3] * b[d] * l));
      list.push([at, dir, j === N && i < m - 1 && !T[i + 1] ? D[i + 1] : dir]);
    }
  }
  const half = d => (brush ? brush + (weight - brush) * Math.abs(d[1]) : weight) / 2, out = [[]], cap = (p, d, s) => ring ? p : [p[0] + s * d[0] * half(d) * past, p[1] + s * d[1] * half(d) * past];
  const across = (p, d) => { const w = half(d); return [[p[0] + d[1] * w, p[1] - d[0] * w], [p[0] - d[1] * w, p[1] + d[0] * w]]; };
  // No point so near a corner that the mitre would reach past it.
  const corner = list.filter(([, a, b]) => bend(a, b) > .3).map(([p]) => p), keep = list.filter(([p, a, b], i) => !i || i === list.length - 1 || bend(a, b) > .3 || !corner.some(c => Math.hypot(c[0] - p[0], c[1] - p[1]) < weight * .75));
  keep.forEach(([p, a, b], i) => {
    const turn = bend(a, b); if (!i) return out.at(-1).push(across(cap(p, a, -1), a)); if (i === keep.length - 1) return out.at(-1).push(across(cap(p, a, 1), a));
    if (turn < .02) return out.at(-1).push(across(p, a));
    if (turn > 1.7) { out.at(-1).push(across(cap(p, a, 1), a)); out.push([across(cap(p, b, -1), b)]); return; }
    // Where the edges of the two strokes meet.
    const wa = half(a), wb = half(b), sin = a[0] * b[1] - a[1] * b[0];
    out.at(-1).push([1, -1].map(s => { const o = [a[1] * wa * s, -a[0] * wa * s], q = [b[1] * wb * s, -b[0] * wb * s], g = [q[0] - o[0], q[1] - o[1]], t = (g[0] * b[1] - g[1] * b[0]) / sin; return [p[0] + o[0] + a[0] * t, p[1] + o[1] + a[1] * t]; }));
  });
  return out.filter(b => b.length > 1);
}

// --- one furnace front ----------------------------------------------------------------
const half = (r, n, x, z = 0) => Array.from({length: n + 1}, (_, i) => { const a = i / n * PI; return [x, r * Math.cos(a), z + r * Math.sin(a)]; });
function front(g, open) {
  g.step = .2; const X = .20, W = .595;
  // Flange of the furnace on the end plate, riveted all round.
  g.mat('machFront'); g.at(alongX(0, 0, 0), () => g.turn([[.675, .0], [.675, .016], [.62, .02], [.60, .03], [.588, .055], [.588, .10], [.555, .10], [.555, -.02]], 30));
  for (let i = 0; i < 28; i++) { const a = (i + .5) / 28 * TAU; rivet(g, aim([.017, .645 * Math.cos(a), .645 * Math.sin(a)], [1, 0, 0]), .019); }
  // The corrugated tube, its bars and the fire.
  const tube = (from, to) => Array.from({length: 18}, (_, i) => Array.from({length: 11}, (_, j) => { const a = mix(from, to, j / 10), r = .55 + .022 * Math.cos(i * PI); return [.09 - i * .11, r * Math.cos(a), r * Math.sin(a)]; }));
  g.mat(open ? 'machEmber' : 'soot'); g.loft(tube(-.05, PI + .05), {}); g.mat('soot'); g.loft(tube(PI - .05, TAU + .05), {});
  g.mat(open ? 'machFire' : 'machEmber'); g.loft(Array.from({length: 10}, (_, i) => Array.from({length: 9}, (_, j) => [.10 - i * .2, mix(-.54, .54, j / 8), .0 - .05 * Math.abs(j / 4 - 1) + (i && open ? .12 * rnd(i * 9 + j) + .04 : -.03)])), {both: true});
  g.quad([-1.78, -.55, -.5], [0, 1.1, 0], [0, 0, 1.05], {step: 2});
  g.mat('soot'); for (let y = -.5; y < .52; y += .085) g.box([-1.6, y, -.13], [.09, y + .04, -.085], {step: 2});
  g.mat('machAsh'); heap(g, -.42, 0, -.53, .55, .36, .17, open ? 5 : 9, {n: 11, m: 4});
  g.mat('machEmber'); for (let i = 0; i < 8; i++) g.at(place(-.05 - .6 * rnd(i), mix(-.3, .3, rnd(i + 20)), -.42 + .05 * rnd(i + 3)), () => g.turn([[.035, 0], [.02, .03], [0, .035]], 5));
  // Upper half: an arched casting that stands out from the flange.
  g.mat('machFurnace'); const N = 16, hole = [-.27, .045, .27, .40], rim = half(W, N, 0);
  const row = (r, x) => [[x, r, -.02], ...half(r, N, x), [x, -r, -.02]];
  g.loft([row(W + .005, .06), row(W + .005, .095), row(W + .025, .10), row(W + .025, .135), row(W, .14), row(W, X - .02), row(W - .02, X)], {creaseRow: [1, 2, 3, 4], creaseCol: [1, N + 1]});
  g.fill([[W - .02, -.02], ...rim.map(p => [p[1] * (W - .02) / W, p[2] * (W - .02) / W]), [-W + .02, -.02]], ([y, z]) => [X, y, z], {holes: [hole], step: .17});
  { const [a, b, c, d] = hole; for (const [p, du] of [[[a, b], [c - a, 0]], [[c, b], [0, d - b]], [[c, d], [a - c, 0]], [[a, d], [0, b - d]]]) g.quad([.02, p[0], p[1]], [0, du[0], du[1]], [X - .02, 0, 0], {step: .3, back: true}); }
  // Raised rib that follows the arch, and the studs of the lining.
  g.tube(half(W - .075, N, X + .002), .010, 5); for (let i = 1; i < 10; i++) { const a = i / 10 * PI; rivet(g, aim([X, (W - .125) * Math.cos(a), (W - .125) * Math.sin(a)], [1, 0, 0]), .013); }
  // Cross bar at the level of the dead plate, with lugs bolted to the flange.
  g.box([.02, -.70, -.115], [X - .04, .70, -.03], {bevel: .012}); g.box([X - .05, -.60, -.10], [X + .025, .60, -.018], {bevel: .01}); for (const y of [-.665, .665]) g.at(aim([X - .04, y, -.072], [1, 0, 0]), () => { drum(g, .026, 0, .022, 6); drum(g, .014, .022, .045, 7); });
  g.box([X - .02, -.31, -.018], [X + .085, .31, .012], {bevel: .006});
  // Bow handle over the crown.
  g.mat('machSteel'); g.tube([[.02, -.17, W + .09], [.15, -.17, W + .11], [.20, -.15, W + .10], [.215, -.09, W + .06], [.22, 0, W + .035], [.215, .09, W + .06], [.20, .15, W + .10], [.15, .17, W + .11], [.02, .17, W + .09]], .012, 6);
  // Fire door on two strap hinges, its liner behind and a latch bar in front.
  g.mat('machFurnace'); const hinge = -.355;
  for (const z of [.11, .335]) g.box([X, hinge - .05, z - .03], [X + .035, hinge + .03, z + .03], {bevel: .006});
  g.at(place(X + .028, hinge, .222, open ? -1.95 : 0), () => {
    g.box([-.010, .02, -.215], [.022, .665, .215], {bevel: .01}); g.box([.022, .10, -.15], [.034, .59, .15], {bevel: .006});
    g.at(aim([.034, .35, .0], [1, 0, 0]), () => { drum(g, .10, 0, .012, 16); g.mat('soot'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.at(place(.063 * Math.cos(a), .063 * Math.sin(a), .0125), () => g.turn([[.017, 0], [0, .0008]], 7)); } });
    g.mat('machPlate'); for (const z of [-.112, .113]) { g.box([.034, -.035, z - .022], [.046, .50, z + .022], {bevel: .004}); bar(g, [.018, -.012, z - .045], [.018, -.012, z + .045], .016, 7); for (const y of [.10, .42]) rivet(g, aim([.046, y, z], [1, 0, 0]), .010); }
    g.mat('machSteel'); g.box([.034, .52, -.018], [.062, .76, .018], {bevel: .006}); bar(g, [.062, .60, -.02], [.115, .60, -.06], .011, 6); bar(g, [.115, .60, -.06], [.115, .60, .10], .012, 6);
    if (open) { g.mat('machHot'); g.box([-.045, .07, -.17], [-.011, .60, .17], {}); }
  });
  g.mat('machPlate'); g.box([X, .335, .17], [X + .05, .40, .26], {bevel: .006});
  // Half-round damper of the ash pit, hung from the cross bar.
  g.mat('machFurnace'); g.at(place(.115, 0, -.125, 0, {tilt: open ? -1.15 : -.52}), () => {
    const r = Array.from({length: 13}, (_, i) => { const a = PI + i / 12 * PI; return [.525 * Math.cos(a), .43 * Math.sin(a)]; });
    for (const x of [-.005, .005]) g.fill(r, ([y, z]) => [x, y, z], {flip: x < 0, step: .3}); g.tube(r.map(([y, z]) => [.004, y * .97, z * .97]), .009, 5);
    g.mat('machSteel'); g.tube([[.006, -.07, -.27], [.05, -.06, -.28], [.05, .06, -.28], [.006, .07, -.27]], .009, 5); bar(g, [0, -.54, .012], [0, .54, .012], .012, 6);
  });
}

// --- instruments --------------------------------------------------------------------
// Four windows one over another in a frame, faces local +x.
function windows(g, w, lit) {
  const words = ['STOP', 'SLOW', 'HALF', 'FULL'];
  words.forEach((t, i) => {
    const z = .235 - i * .155; g.mat('machGloss'); g.box([0, -w - .025, z - .066], [.022, w + .025, z + .066], {bevel: .007}); for (const y of [-1, 1]) for (const k of [-1, 1]) g.at(aim([.022, y * (w + .005), z + k * .05], [1, 0, 0]), () => drum(g, .006, 0, .006, 6));
    g.mat(i === lit ? 'machLit' : 'machDead'); g.quad([.0225, -w + .012, z - .042], [0, 2 * w - .024, 0], [0, 0, .084], {step: .2}); g.mat(i === lit ? 'soot' : 'machPlate'); write(g, t, 0, z - .024, .048, .0232, {weight: .2, gap: .26});
  });
}
export function instruments(s) {
  s.kind('machinery/telegraph-box', {evidence: `${FIG(69)}: boiler-room telegraph receiver with two faces, windows STOP, SLOW, HALF and FULL from the top`, status: 'maker', material: 'machGloss', note: 'Form and lettering from the picture; size estimated; FULL is lit', label: 'Boiler-room telegraph'}, g => {
    // Two faces at right angles, so that it is read from either end of the stokehold.
    const S = .23, body = [[0, -.20], [.05, -.215], [S + .03, -.03], [S + .03, .03], [.05, .215], [0, .20]]; g.step = .4;
    g.loft([-.34, .32].map(z => body.map(([x, y]) => [x, y, z])), {creaseCol: [0, 1, 2, 3, 4, 5]}); for (const [z, f] of [[-.34, true], [.32, false]]) g.fill(body, ([x, y]) => [x, y, z], {flip: f});
    for (const q of [-1, 1]) g.at(place(.158, q * .125, 0, q * .82), () => windows(g, .088, 3));
    g.mat('machGloss'); g.box([0, -.19, -.52], [.20, .19, -.34], {bevel: .012}); g.mat('brass'); g.box([.20, -.155, -.42], [.204, .155, -.375], {}); g.mat('soot'); write(g, 'BOILER ROOM TELEGRAPHS', 0, -.406, .017, .2046, {weight: .18, gap: .24}); g.mat('brass'); g.box([.20, -.09, -.485], [.204, .09, -.45], {});
    g.mat('machGloss'); for (const y of [-.24, .24]) for (const z of [-.30, .22]) g.box([0, y - .035, z - .035], [.02, y + .035, z + .035], {bevel: .006}); g.mat('brass'); for (const y of [-.07, .07]) g.at(place(.10, y, -.59), () => g.turn([[.012, 0], [.026, .005], [.026, .035], [.018, .04], [.018, .07]], 8));
    g.mat('machPlate'); pipe(g, [[.10, .07, -.56], [.10, .07, -.66], [.02, .07, -.72], [.02, .29, -.72], [.02, .29, 1.5]], .010, {seg: 6}); g.mat('brass'); g.at(place(.09, 0, .32), () => g.turn([[.03, 0], [.03, .02], [.055, .03], [.05, .065], [0, .085]], 12));
  });
  duplex(s); // Kilroy's stoking indicators: machinery-stoking.mjs
  frontKinds(s);
}
// Asked for by the engine room, where the two of them hang.
export function regulatorKind(s) {
  s.kind('machinery/regulator', {evidence: `${FIG(70)}: regulator for Kilroy’s stoking indicators, FIRE EACH FURNACE EVERY 8 to 30 MINUTES`, status: 'maker', material: 'machCast', note: 'Outside dimensions: Evershed and Vignoles’ own sheet, Fig. 11, single type (IET Archives, in L. O. Fredriksen, Kilroy’s Stoking Indicator, p. 25). Wording and times: the regulator No 45430 recovered from the wreck. Bright letters, the shade of green-grey and the interval it is set to are inferred. Two, in the reciprocating engine room: Andrews’ notebook (the same work, p. 33). Their place there is inferred', label: 'Stoking regulator'}, g => {
    // The case, .255 by .38 and .19 deep, hung by three lugs; the cover with its screws;
    // the terminal box under it with two glands.
    const W = .1275, B = -.16, T = .22, X = .190, f = X + .0035; g.box([.012, -W + .006, B + .004], [X - .014, W - .006, T - .004], {bevel: .008}); g.box([X - .014, -W, B], [X, W, T], {bevel: .004});
    const lug = (y, z, up) => { g.at(aim([0, y, z], [1, 0, 0]), () => { g.turn([[.024, 0], [.024, .016], [.016, .018], [.012, .018]], 14); g.turn([[.012, .012], [0, .016]], 6); }); g.box([0, y - .018, Math.min(z, z + up)], [.014, y + .018, Math.max(z, z + up)], {}); };
    lug(0, T + .034, -.05); lug(-.108, B - .026, .04); lug(.108, B - .026, .04);
    for (const [y, z] of [...[-1, -.33, .33, 1].flatMap(k => [[k * .115, T - .012], [k * .115, B + .012]]), ...[-1, 1].flatMap(k => [[k * .115, .125], [k * .115, .03], [k * .115, -.065]])]) g.at(aim([X, y, z], [1, 0, 0]), () => g.turn([[.0065, 0], [.0065, .004], [.003, .006], [0, .006]], 7));
    g.box([.02, -.080, B - .125], [.095, .080, B - .002], {bevel: .008}); g.box([.095, -.074, B - .118], [.108, .074, B - .010], {bevel: .006}); for (const y of [-.066, .066]) for (const z of [B - .110, B - .018]) g.at(aim([.108, y, z], [1, 0, 0]), () => drum(g, .005, 0, .004, 6));
    // Raised panels: the sector with the times, two notices, the maker's plate.
    const O = -.005, polar = (r, a) => [r * Math.sin(a), O + r * Math.cos(a)], sector = [...Array.from({length: 13}, (_, i) => polar(.212, mix(-.52, .52, i / 12))), ...Array.from({length: 13}, (_, i) => polar(.124, mix(.62, -.62, i / 12)))].reverse(); g.fill(sector, ([y, z]) => [X + .0025, y, z], {step: .1}); g.loft([sector.map(([y, z]) => [X, y, z]), sector.map(([y, z]) => [X + .0025, y, z])], {closeU: true});
    for (const [a, b, lo, hi] of [[-.112, -.003, -.043, -.017], [.003, .112, -.043, -.017], [-.100, .100, -.138, -.048]]) g.box([X, a, lo], [X + .0025, b, hi], {bevel: .0008});
    // The letters are cast on, and rubbed bright: inferred.
    g.mat('brass'); const on = (r, squeeze = 1) => (u, v) => { const a = u * squeeze / r; return [(r + v) * Math.sin(a), O + (r + v) * Math.cos(a)]; };
    write(g, 'FIRE EACH FURNACE', 0, 0, .0150, f, {weight: .17, gap: .30, at: on(.188)}); write(g, 'EVERY', 0, 0, .0095, f, {weight: .17, at: on(.174)});
    ['8', '9', '10', '12', '15', '20', '25', '30'].forEach((t, i) => { const a = (i - 3.5) * .135, [y, z] = polar(.150, a); write(g, t, 0, 0, .0105, f, {weight: .17, gap: .22, at: (u, v) => [y + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)]}); const [p, q] = [polar(.141, a), polar(.147, a)]; g.tube([[f, ...p], [f, ...q]], .0008, 4); });
    g.tube(Array.from({length: 11}, (_, i) => [f, ...polar(.141, mix(-.48, .48, i / 10))]), .0008, 4); write(g, 'MINUTES', 0, 0, .0085, f, {weight: .17, at: on(.128)});
    [['WHEN NOT IN USE SWITCH', -.0575, -.0275, .0058], ['OFF AT MAIN SWITCH', -.0575, -.0385, .0058], ['DO NOT REMOVE', .0575, -.0275, .0062], ['THIS COVER', .0575, -.0385, .0062], ['REGULATOR', 0, -.069, .0165], ['FOR KILROY’S PATENT', 0, -.083, .0080], ['STOKING INDICATORS', 0, -.103, .0140], ['EVERSHED & VIGNOLES LD', 0, -.117, .0076], ['LONDON', 0, -.130, .0076]].forEach(([t, y, z, h]) => write(g, t, y, z, h, f, {weight: .16, gap: .26}));
    ['TERMINAL BOX', 'REMOVING THIS', 'COVER ENABLES', 'ALL CONNECTIONS', 'TO BE MADE'].forEach((t, i) => write(g, t, 0, B - .034 - i * .0165, i ? .0072 : .0095, .1085, {weight: .16}));
    // The hand, on its pin low in the middle, set to one of the times.
    g.mat('machSteel'); { const a = -.5 * .135, [y, z] = polar(.128, a), n = [Math.cos(a), -Math.sin(a)]; g.fill([[-.0075 * n[0], O - .0075 * n[1]], [.0075 * n[0], O + .0075 * n[1]], [y + .003 * n[0], z + .003 * n[1]], [y - .003 * n[0], z - .003 * n[1]]], ([p, q]) => [X + .011, p, q], {step: .05}); g.at(aim([X + .002, 0, O], [1, 0, 0]), () => drum(g, .010, 0, .012, 12)); }
    g.mat('brass'); for (const y of [-.03, .03]) g.at(place(.058, y, B - .155), () => g.turn([[.006, 0], [.012, .003], [.012, .014], [.009, .016], [.009, .032]], 8));
    g.mat('machPlate'); for (const [y, k] of [[.03, .165], [-.03, .195]]) pipe(g, [[.058, y, B - .15], [.058, y, B - .19 - k * .2], [.01, k, B - .19 - k * .2], [.01, k, .42]], .009, {seg: 6, bend: 2.5});
  });
}
// What is fixed to the front of a boiler.
function frontKinds(s) {
  s.kind('machinery/dial', {material: 'brass', evidence: 'No picture known. One pressure gauge to each front, as boilers of the date have', status: 'inferred', note: 'Foot and pipe; the gauge itself is prop/engine-gauge', label: 'Pressure gauge'}, g => { g.mat('machPlate'); g.box([-.05, -.03, -.03], [.03, .03, .03], {}); g.mat('machCopper'); pipe(g, [[.02, 0, -.12], [.02, 0, -.2], [.02, .06, -.26], [.02, 0, -.32], [.02, 0, -.6]], .008, {seg: 6}); });
  // A lamp on a short arm between the glasses.
  s.kind('machinery/gauge-lamp', {material: 'machPlate', evidence: `${AQ}: a clear well glass in a cage at the gauges`, status: 'similar', ship: 'Aquitania', note: 'Aquitania was built by John Brown in 1914, two years after Titanic', label: 'Lamp at the gauges'}, g => {
    g.at(alongX(0, 0, 0), () => drum(g, .05, 0, .025, 10)); g.tube([[0, 0, 0], [.2, 0, .03], [.30, 0, .03], [.32, 0, -.02]], .010, 6); g.at(place(.32, 0, -.10), () => g.turn([[.028, 0], [.040, .005], [.040, .05], [.018, .07], [.018, .09]], 10));
    g.mat('machBulb'); g.at(place(.32, 0, -.23), () => g.turn([[0, 0], [.022, .008], [.032, .035], [.028, .07], [.016, .11], [.016, .135]], 9)); g.mat('machPlate'); for (let i = 0; i < 4; i++) { const t = i * PI / 4; g.tube([[-.05, -.10], [-.052, -.21], [-.03, -.255], [.03, -.255], [.052, -.21], [.05, -.10]].map(([r, z]) => [.32 + r * Math.cos(t), r * Math.sin(t), z]), .003, 4); }
  });
  s.kind('machinery/furnace', {material: 'machFurnace', evidence: `${FIG(45)}: arched fronts standing out from a riveted flange, cross bar, bow handle, half-round ash pit; text: corrugated Morison furnaces 3 ft 9 in inside`, ...OLY, note: 'The picture shows them in the shop without fire doors. Doors, dampers and bars inferred', label: 'Furnace front'}, g => front(g, false));
  s.kind('machinery/furnace-open', {material: 'machFurnace', evidence: `${FIG(45)}, as the shut one`, ...OLY, note: 'As the shut front; the fire within inferred', label: 'Furnace front, door open'}, g => front(g, true));
  // Smokebox door, 1.2 wide: riveted plate, hung at the top edge.
  s.kind('machinery/smokedoor', {material: 'machUptake', evidence: `${FIG(44)}: smokeboxes leaning out; ${AQ}: large riveted doors with bow handles at the dogs`, status: 'similar', ship: 'Aquitania', note: 'Number and division of the doors inferred', label: 'Smokebox door'}, g => g.at(place(0, 0, 0, 0, {tilt: .23}), () => {
    g.step = .4; g.box([0, -.585, -.42], [.03, .585, .40], {bevel: .01}); g.box([.03, -.50, -.34], [.038, .50, .32], {bevel: .005});
    for (let i = 0; i < 13; i++) for (const z of [-.385, .365]) rivet(g, aim([.03, -.54 + i * .09, z], [1, 0, 0]), .012); for (let i = 1; i < 8; i++) for (const y of [-.55, .55]) rivet(g, aim([.03, y, -.385 + i * .094], [1, 0, 0]), .012);
    for (const y of [-.36, .36]) { g.box([.03, y - .03, -.20], [.052, y + .03, .45], {bevel: .006}); bar(g, [.026, y - .06, .44], [.026, y + .06, .44], .018, 7); }
    for (const y of [-.44, 0, .44]) { g.at(aim([.03, y, -.36], [1, 0, 0]), () => { drum(g, .028, 0, .03, 8); drum(g, .012, .03, .07, 6); }); g.box([.045, y - .02, -.45], [.062, y + .02, -.33], {bevel: .004}); }
    g.mat('machSteel'); for (const y of [-.22, .22]) g.tube([[.036, y - .125, -.22], [.09, y - .12, -.235], [.105, y - .06, -.24], [.105, y + .06, -.24], [.09, y + .12, -.235], [.036, y + .125, -.22]], .011, 6);
  }));
}

// --- tools, coal and ash -------------------------------------------------------------
// The ash ejector and the ash hoist have makers of their own: ship/props/ash-ejector.mjs and ash-hoist.mjs.
export function tools(s) {
  const tool = {evidence: `${AQ}: broad shovels, slices and rakes on a rack, and barrows`, status: 'similar', ship: 'Aquitania', note: 'Aquitania, John Brown, 1914. Sizes estimated', material: 'machSteel'};
  s.kind('machinery/shovel', {...tool, label: 'Stoker’s shovel'}, g => { // lies along x, blade forward
    // Black with soot; the coal has worn it to the metal where it slides in and off, most at
    // the lip, which is worn hollow. Owner's note 108.
    const S = [[.0, .09, .035], [.03, .15, .016], [.14, .165, .006], [.36, .165, .006], [.43, .145, .012]], on = (x, w, up) => { let i = 1; while (i < 4 && S[i][0] < x) i++; const [a, b] = [S[i - 1], S[i]], t = (x - a[0]) / (b[0] - a[0]); return [x, w * mix(a[1], b[1], t), mix(a[2], b[2], t) + up]; };
    g.mat('store/iron-sooted'); g.loft(S.map(([x, w, z]) => [-1, -.92, -.5, 0, .5, .92, 1].map(k => [x - (x > .42 ? .018 * (1 - k * k) * .8 : 0), k * w, z + (Math.abs(k) > .95 ? .045 * (1 - x) : 0)])), {both: true});
    g.mat('store/steel-rough'); g.loft([[.15, .10], [.19, .34], [.27, .52], [.35, .66], [.398, .80]].map(([x, k], i) => [-1, -.6, -.2, .2, .6, 1].map((q, j) => on(x + .022 * Math.sin(j * 2.3 + i * 1.7) * (i < 4 ? 1 : .15), q * k * (1 + .10 * Math.sin(i * 2.9 + j)), .0012))), {});
    g.mat('store/steel-worn'); g.loft([[.398, .84], [.411, .90]].map(([x, k], i) => [-1, -.5, 0, .5, 1].map(q => on(x + (i ? .014 * q * q : 0), q * k, .0018))), {});
    g.mat('store/iron-sooted'); bar(g, [.10, 0, .012], [-.06, 0, .05], .017, 6); g.mat('store/teak-worn~5' /* ash wood, black from years of hands: no stuff of its own in the store */); bar(g, [-.04, 0, .045], [-.62, 0, .11], .017, 7); for (const y of [-.05, .05]) bar(g, [-.62, 0, .11], [-.70, y, .115], .010, 5); bar(g, [-.70, -.065, .115], [-.70, .065, .115], .014, 7);
  });
  // Rack on a wall behind -x: the irons lean in it, 2.5 to 3 long.
  s.kind('machinery/irons', {...tool, material: 'machPlate', label: 'Rack of slices and rakes'}, g => {
    const n = 7; for (let i = 0; i < n; i++) {
      const y = (i - (n - 1) / 2) * .15, h = 2.45 + .5 * rnd(i + 4), x0 = .40 - .04 * rnd(i), lean = .05 * (rnd(i + 11) - .5);
      // Burnt and scaled from the head up, sooty above, rubbed to the metal where the hands go (note 108).
      const p = t => [mix(x0, .06, t), y + lean * t, mix(.02, h, t)], burnt = .24 + .10 * rnd(i + 21), grip = .60 + .06 * rnd(i + 31); g.mat('store/iron-sooted'); bar(g, p(burnt), p(1), .012, 6, {step: .8}); g.mat('store/steel-rough'); bar(g, p(grip), p(grip + .17), .0124, 6, {step: .5, caps: false}); g.mat('store/iron-scorched'); bar(g, p(0), p(burnt), .0122, 6, {step: .4});
      if (i % 3 === 0) { g.box([x0 - .015, y - .16, 0], [x0 + .015, y + .16, .08], {bevel: .005}); } else if (i % 3 === 1) { g.loft([[[x0 - .004, y - .05, 0], [x0 - .004, y + .05, 0]], [[x0 - .03, y - .05, .24], [x0 - .03, y + .05, .24]], [[x0 - .04, y - .012, .32], [x0 - .04, y + .012, .32]]], {both: true}); } else g.tube([[x0, y, .02], [x0 + .06, y + .02, .0], [x0 + .09, y + .08, .02]], .012, 5);
      // Ring at the head of each iron.
      g.mat('store/iron-scale'); const c = p(1), T = Array.from({length: 11}, (_, k) => { const a = k / 10 * TAU; return [c[0], c[1] + .055 * Math.sin(a), c[2] + .055 - .055 * Math.cos(a)]; }); g.tube(T, .009, 5);
    }
    g.mat('machPlate'); g.box([0, -.62, 1.86], [.03, .62, 1.93], {bevel: .004}); g.box([.13, -.62, 1.87], [.145, .62, 1.92], {bevel: .003}); for (const y of [-.60, -.3, 0, .3, .60]) g.box([.03, y - .008, 1.88], [.14, y + .008, 1.91], {}); g.box([.0, -.62, .02], [.50, -.605, .10], {}); g.box([0, .605, .02], [.50, .62, .10], {});
  });
  // Tapered steel tray on one spoked wheel.
  s.kind('machinery/barrow', {...tool, material: 'machPlate', label: 'Coal barrow', note: 'Aquitania, John Brown, 1914. Wheel .45 across and tray estimated from the picture'}, g => {
    const L = [[-.36, .19, .34], [.26, .19, .30]], U = [[-.58, .33, .70], [.60, .37, .66]], q = (...p) => g.loft([[p[0], p[1]], [p[3], p[2]]], {both: true}), at = ([x, w, z]) => [[x, -w, z], [x, w, z]];
    const [a, b] = at(L[0]), [d, c] = at(L[1]), [e, f] = at(U[0]), [h, k] = at(U[1]); g.step = .3; q(a, b, c, d); q(a, d, h, e); q(b, c, k, f); q(a, b, f, e); q(d, c, k, h); g.tube([e, f, k, h, e], .013, 6);
    g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [.60, 0, .225], flip: false}, () => { g.mat('machSteel'); g.turn([[.205, -.028], [.225, -.024], [.225, .024], [.205, .028], [.205, -.028]], 22); g.mat('machPlate'); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; bar(g, [0, 0, 0], [.21 * Math.cos(t), .21 * Math.sin(t), 0], .009, 5); } drum(g, .035, -.07, .07, 10); });
    for (const y of [-1, 1]) { bar(g, [.62, y * .075, .225], [.20, y * .19, .29], .016, 6); bar(g, [.20, y * .19, .29], [-.40, y * .24, .33], .016, 6); bar(g, [-.40, y * .24, .33], [-1.12, y * .28, .60], .017, 6); g.mat('machSteel'); bar(g, [-1.10, y * .28, .592], [-1.24, y * .285, .62], .021, 7); g.mat('machPlate'); bar(g, [-.34, y * .235, .32], [-.44, y * .28, .01], .014, 6); } bar(g, [-.44, -.28, .02], [-.44, .28, .02], .012, 5);
    g.mat('machCoal'); heap(g, .02, 0, .60, .54, .32, .20, 3, {n: 14, m: 5});
  });
  // Clinker: ash run together in the fire, flat dark cakes with ragged edges.
  for (let v = 0; v < 2; v++) s.kind(`machinery/clinker-${v}`, {evidence: 'No picture of it on board known. Ash of a coal fire fuses into cakes that the slice breaks off', status: 'inferred', material: 'machDust', label: 'Clinker'}, g => {
    // Four lumps run into one another, each broken where it was levered off.
    for (let c = 0; c < 4; c++) {
      const u = c * 1.9 + v * 1.1, r = [.062, .048, .040, .030][c], o = c ? .050 : 0, n = 7, ring = (k, z, s) => Array.from({length: n}, (_, j) => { const t = (j + .7 * rnd(s * 13 + v * 31 + j + c * 5)) / n * TAU, w = r * k * (.7 + .5 * rnd(s * 7 + v * 17 + j * 3 + c)); return [o * Math.cos(u) + w * Math.cos(t), o * Math.sin(u) + w * .85 * Math.sin(t), r * z + r * .45 * (rnd(s + j * 5 + v + c * 3) - .5)]; });
      g.loft([ring(.7, -.5, 1), ring(1, .05, 2), ring(.8, .55, 3), ring(.35, .8, 4), ring(.02, .78, 5)], {closeU: true, creaseRow: [1, 2, 3], creaseCol: [0, 1, 2, 3, 4, 5, 6, 7]});
    }
  });
  // Lumps of broken coal, no two alike, faces flat as coal breaks.
  for (let v = 0; v < 3; v++) s.kind(`machinery/lump-${v}`, {evidence: 'Coal as it lies in the stokehold of Aquitania, plate 58', status: 'inferred', material: 'machCoal', label: 'Coal'}, g => {
    const m = v === 2 ? 1 : 6; for (let i = 0; i < m; i++) { const r = v === 2 ? .17 : .035 + .075 * rnd(i + v * 40), o = v === 2 ? [0, 0] : [(rnd(i + v * 9) - .5) * .8, (rnd(i + 9 + v * 7) - .5) * .8];
      g.at(place(o[0], o[1], r * .25, rnd(i + v) * 6, {tilt: (rnd(i + 5 + v) - .5) * .8}), () => { const n = 6, ring = (k, z, seed) => Array.from({length: n}, (_, j) => { const t = (j + .5 * rnd(seed + j)) / n * TAU, w = r * k * (.75 + .5 * rnd(seed * 3 + j)); return [w * Math.cos(t), w * Math.sin(t) * .8, z * r + (rnd(seed + j * 5) - .5) * r * .3]; }); g.loft([ring(.5, -.55, i + v), ring(1, -.1, i + 7 + v), ring(.8, .45, i + 13 + v), ring(.25, .72, i + 19 + v)], {closeU: true, creaseRow: [1, 2, 3], creaseCol: [0, 1, 2, 3, 4, 5]}); g.fill(ring(.25, .72, i + 19 + v).map(p => [p[0], p[1]]), ([x, y]) => [x, y, .72 * r]); }); }
  });
  // Oil can, water bucket and cap: what the men set down.
  s.kind('machinery/bucket', {evidence: 'No picture known. Water stood by to quench ashes', status: 'inferred', material: 'store/iron-sooted', label: 'Bucket of water'}, g => { /* its rim and bail are rubbed, the rest is sooty: note 108 */ g.turn([[0, .012], [.11, .012], [.115, 0], [.125, .004], [.155, .29], [.162, .295], [.155, .30], [.147, .29], [.142, .20]], 18); g.mat('machGloss'); g.turn([[.143, .20], [0, .201]], 18); g.mat('store/steel-rough'); g.turn([[.1585, .2935], [.1626, .2955], [.1556, .3008]], 18); g.tube(Array.from({length: 9}, (_, i) => { const t = i / 8 * PI; return [.10 * Math.sin(t) * .4 + .03, .155 * Math.cos(t), .28 + .06 * Math.sin(t)]; }), .005, 5); });
  s.kind('machinery/oil-can', {evidence: 'No picture known. Usual tool of the date', status: 'inferred', material: 'machCopper', label: 'Oil can'}, g => { g.mat('store/iron-oily'); g.turn([[.0755, .0085], [.0745, .016], [.0665, .056], [.0655, .056]], 14); g.mat('machCopper'); g.turn([[0, 0], [.07, 0], [.075, .008], [.06, .09], [.02, .13], [.014, .15]], 14); bar(g, [0, 0, .14], [.12, 0, .30], .006, 5); g.tube([[-.05, 0, .10], [-.11, 0, .10], [-.10, 0, .02], [-.07, 0, .02]], .005, 5); });
  // A lamp on a loose lead that a man can carry to the work.
  s.kind('machinery/hand-lamp', {evidence: `${AQ}: a bulb in a cage on a hanging lead`, status: 'similar', ship: 'Aquitania', note: 'Aquitania, John Brown, 1914', material: 'store/teak-worn~5', label: 'Hand lamp'}, g => { // hangs from z = 0
    g.turn([[.014, 0], [.017, -.02], [.015, -.11], [.022, -.13], [.022, -.15]].reverse(), 9); g.mat('machBulb'); g.turn([[0, -.27], [.022, -.262], [.032, -.235], [.026, -.19], [.014, -.15]], 9); g.mat('machPlate'); for (let i = 0; i < 4; i++) { const t = i * PI / 4; g.tube([[-.03, -.14], [-.052, -.19], [-.05, -.27], [-.02, -.31], [.02, -.31], [.05, -.27], [.052, -.19], [.03, -.14]].map(([r, z]) => [r * Math.cos(t), r * Math.sin(t), z]), .003, 4); }
  });
  void wheel;
}
