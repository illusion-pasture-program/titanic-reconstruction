// Lord Kelvin's compass, as Kelvin & James White of Glasgow made it: card, bowl and gimbals, the hood
// with its oval window, the globes, the clinometer, the azimuth mirror. Used by props/bridge-binnacle.mjs.
// Metres, ship's axes: x forward, y to port. `O` is where the axes of the two rings cross.
//
// Form: Royal Museums Greenwich ACO1459, standard compass of 10 in, about 1905, by this maker (front and
// open bowl); Science Museum 1879-33 (azimuth mirror); Encyclopaedia Britannica, 9th edition, figure of
// Thomson's card, and 1911, Compass: 32 silk threads, ring of aluminium, eight needles.
// Copies in titanic-references/found/compasses.
import {BRASS, DIAL, GUN, INK, PI, SATIN, STEEL, TAU, add, bush, lathe, nut, place, ringOf, rod, sub} from './shapes.mjs';
import {facing, line, round, tick} from '../props/_engine-letters.mjs';

const UP = [0, 0, 1], X = [1, 0, 0], RAD = PI / 180, PAPER = 'store/paper-white', WHITE = 'store/enamel-white', DARK = 'store/bronze-dark';
export const CARD = .127, BOWL = .150, SINK = .014; // radius of a card of 10 in; of the bowl over all; the card lies so far under the axes
// A face on something round about the upright: out of it, to the right of who looks at it, up.
export const on = (az, r, z) => { const a = az * RAD, X = [Math.cos(a), Math.sin(a), 0]; return {X, Y: [-X[1], X[0], 0], Z: UP, o: [r * X[0], r * X[1], z], flip: false}; };
export const polar = (az, r, z) => [r * Math.cos(az * RAD), r * Math.sin(az * RAD), z];
// A strip of a cylinder, az in degrees from a0 to a1.
export const strip = (g, r, a0, a1, z0, z1, n = 6) => g.loft([z0, z1].map(z => Array.from({length: n + 1}, (_, i) => polar(a0 + (a1 - a0) * i / n, r, z))));
// Flat pieces on a card: [[degrees clockwise from north, radius], ...] in the order of the clock seen from above.
const flat = (g, q, pts) => { const v = pts.map(([a, r]) => g.vertex([q, r * Math.sin(a * RAD), r * Math.cos(a * RAD)], X, [r, a * .001])); for (let i = 2; i < v.length; i++) g.tri(v[0], v[i], v[i - 1]); };
const bar = (g, q, at, pts) => { const v = pts.map(([u, w]) => { const [y, z] = at(u, w); return g.vertex([q, y, z], X, [u, w]); }); for (let i = 2; i < v.length; i++) g.tri(v[0], v[i - 1], v[i]); };

// The large letters of the points: thick and thin with feet, pale on black. Heights 0 to 1.
const N = [[[.04, 0], [.14, 0], [.14, 1], [.04, 1]], [[.62, 0], [.74, 0], [.74, 1], [.62, 1]], [[0, 1], [.24, 1], [.74, 0], [.52, 0]], [[-.06, 0], [.26, 0], [.26, .07], [-.06, .07]], [[.52, .93], [.84, .93], [.84, 1], [.52, 1]]];
const E = [[[.08, 0], [.30, 0], [.30, 1], [.08, 1]], [[0, 0], [.72, 0], [.72, .09], [0, .09]], [[0, .91], [.68, .91], [.68, 1], [0, 1]], [[.30, .46], [.52, .46], [.52, .55], [.30, .55]], [[.62, .09], [.72, .09], [.72, .30], [.67, .30]], [[.58, .91], [.63, .72], [.68, .72], [.68, .91]], [[.47, .36], [.52, .36], [.52, .65], [.47, .65]]];
const W = [[[.05, 1], [.36, 0], [.44, 0], [.25, 1]], [[.36, 0], [.44, 0], [.64, 1], [.56, 1]], [[.50, 1], [.80, 0], [.88, 0], [.70, 1]], [[.80, 0], [.88, 0], [1.10, 1], [1.02, 1]], [[-.04, .93], [.34, .93], [.34, 1], [-.04, 1]], [[.42, .93], [.76, .93], [.76, 1], [.42, 1]], [[.94, .93], [1.20, .93], [1.20, 1], [.94, 1]]];
const S = (() => { // one stroke, thick in the middle, a foot at each end
  const p = [[.60, .72], [.57, .86], [.45, .96], [.30, .965], [.15, .90], [.09, .76], [.14, .62], [.34, .52], [.54, .42], [.63, .28], [.58, .11], [.42, .035], [.26, .04], [.12, .13], [.07, .28]], w = [.05, .06, .07, .08, .13, .18, .21, .23, .21, .18, .13, .08, .07, .06, .05], out = [];
  const side = i => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); return [1, -1].map(s => [p[i][0] - s * d[1] / l * w[i] / 2, p[i][1] + s * d[0] / l * w[i] / 2]); };
  for (let i = 1; i < p.length; i++) { const [a, b] = side(i - 1), [c, d] = side(i); out.push([b, d, c, a]); } out.push([[.55, .70], [.66, .70], [.66, .98], [.61, .98]], [[.03, .02], [.08, .02], [.13, .30], [.03, .30]]); return out;
})();
const GLYPH = {N: [N, .78], E: [E, .72], S: [S, .68], W: [W, 1.16]};
function points(g, text, a, r, h, q) { // foot of the letters towards the middle, as on the card at Greenwich
  let u = -([...text].reduce((s, c) => s + GLYPH[c][1] + .12, -.12)) / 2; const c = Math.cos(a * RAD), s = Math.sin(a * RAD), at = (v, w) => [(r + w) * s + v * c, (r + w) * c - v * s];
  for (const ch of text) { for (const poly of GLYPH[ch][0]) bar(g, q, at, poly.map(([x, y]) => [(u + x) * h, y * h])); u += GLYPH[ch][1] + .12; }
}

// The card, north to local x, seen from above. Drawn about its own middle.
// Radii read off the photograph of ACO1459 (RMG), of a card of radius 1: paper from .63; scale .965 to 1; figures
// at .92; ring line .905; points out to .90, their broad ends at .63 or .79.
export function card(g, {far = false} = {}) {
  const R = CARD, n = far ? 20 : 96, FLAT = {X: UP, Y: [0, -1, 0], Z: X, o: [0, 0, 0], flip: false}, circle = r => [...ringOf(n, r), ringOf(n, r)[0]];
  const disc = (r0, r1, z, up) => g.loft((up ? [r1, r0] : [r0, r1]).map(r => circle(r).map(([x, y]) => [x, y, z])));
  g.mat(PAPER); disc(far ? .001 : .63 * R, R, 0, false);
  if (far) { g.at(FLAT, () => { g.mat(INK); for (let i = 0; i < 16; i++) flat(g, .0008, i % 2 ? [[i * 22.5 - 3, .78 * R], [i * 22.5, .9 * R], [i * 22.5 + 3, .78 * R], [i * 22.5, .63 * R]] : [[i * 22.5 - 11, .63 * R], [i * 22.5, .9 * R], [i * 22.5 + 11, .63 * R]]); }); return; }
  disc(.63 * R, R, -.0004, true);
  // The tissue under the threads that hides the needles and bears the maker's name.
  disc(.0125, .632 * R, -.0045, false); disc(.0125, .632 * R, -.0049, true);
  g.mat(STEEL); g.tube(circle(R - .0009).map(([x, y]) => [x, y, -.0022]), .0011, 5);
  g.at(FLAT, () => {
    const q = .0005, ring = (r, w) => g.loft([r - w / 2, r + w / 2].map(v => Array.from({length: 97}, (_, i) => [q, v * Math.sin(i / 96 * TAU), v * Math.cos(i / 96 * TAU)])));
    g.mat(INK); ring(.965 * R, .00022); ring(.905 * R, .00022); ring(.996 * R, .0003);
    for (let a = 0; a < 360; a++) tick(g, a, (a % 10 ? a % 5 ? .972 : .966 : .955) * R, .996 * R, a % 10 ? .00026 : .00045, q);
    for (const base of [0, 180]) for (let d = 10; d <= 90; d += 10) for (const s of d === 90 ? [1] : [1, -1]) { const a = base + s * d; round(g, String(d), a, .915 * R, .0042, q, {weight: .13, gap: .25, low: false}); }
    for (let i = 0; i < 32; i++) {
      const a = i * 11.25;
      if (i % 4 === 0) { flat(g, q, [[a - 11, .632 * R], [a, .902 * R], [a + 11, .632 * R], [a + 5.5, .632 * R], [a, .632 * R], [a - 5.5, .632 * R]]); }
      else if (i % 2 === 0) flat(g, q, [[a, .632 * R], [a - 4.4, .785 * R], [a, .902 * R], [a + 4.4, .785 * R]]);
      else { flat(g, q, [[a - 4.1, .795 * R], [a, .902 * R], [a + 4.1, .795 * R]]); tick(g, a, .632 * R, .795 * R, .0002, q); }
      const arc = Array.from({length: 7}, (_, k) => (a + (k - 3) / 3 * (i % 4 ? 6 : 6)) * RAD); if (i % 4) g.loft([.7935, .7955].map(r => arc.map(t => [q, r * R * Math.sin(t), r * R * Math.cos(t)])));
      for (let k = 1; k < 4; k++) { const b = a + k * 2.8125, w = k === 2 ? .85 : .62, l = k === 2 ? .062 : .048; flat(g, q, [[b, (.898 - l) * R], [b - w, (.898 - l * .72) * R], [b, .898 * R], [b + w, (.898 - l * .72) * R]]); flat(g, q, [[b - w * .45, (.895 - l * 1.18) * R], [b, (.898 - l * .85) * R], [b + w * .45, (.895 - l * 1.18) * R]]); }
    }
    g.mat(PAPER); for (const [t, a] of [['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SW', 225], ['W', 270], ['NW', 315]]) points(g, t, a, .665 * R, t.length > 1 ? .0118 : .0168, q + .0004);
    // North: the mark of the makers, a round of two halves in the point, a shield over it, their name below.
    const at = (y, z) => [y, z]; const c = .705 * R, r = .0066, poly = (mat, h, pts) => { g.mat(mat); bar(g, h, at, pts); }, arcs = (cy, cz, r, a, b, n = 12) => Array.from({length: n + 1}, (_, i) => { const t = (a + (b - a) * i / n) * PI; return [cy + r * Math.cos(t), cz + r * Math.sin(t)]; });
    poly(PAPER, q + .0003, arcs(0, c, r, 0, 2, 24)); poly(INK, q + .0005, arcs(0, c, r * .86, .5, 1.5, 14)); poly(INK, q + .0006, arcs(0, c - r * .43, r * .43, 0, 2, 14)); poly(PAPER, q + .0006, arcs(0, c + r * .43, r * .43, 0, 2, 14));
    poly(PAPER, q + .0003, [[-.0052, .765 * R], [.0052, .765 * R], [.0062, .82 * R], [.0040, .872 * R], [0, .902 * R], [-.0040, .872 * R], [-.0062, .82 * R]]);
    g.mat(INK); const edge = [[-.0052, .765 * R], [.0052, .765 * R], [.0062, .82 * R], [.0040, .872 * R], [0, .902 * R], [-.0040, .872 * R], [-.0062, .82 * R], [-.0052, .765 * R]]; g.tube(edge.map(([y, z]) => [q + .0004, y, z]), .00016, 3);
    for (const s of [-1, 1]) for (const k of [0, 1, 2]) g.tube(arcs(s * (.0078 + k * .0013), .775 * R + k * .0012, .0024 - k * .0005, s > 0 ? -.4 : 1.4, s > 0 ? 1.1 : -.1, 8).map(([y, z]) => [q + .0003, y, z]), .00017, 3);
    line(g, 'SIR', 0, .845 * R, .0014, q + .0006, {weight: .14}); line(g, 'WM THOMSON’S', 0, .82 * R, .0011, q + .0006, {weight: .14}); line(g, 'PATENT', 0, .797 * R, .0014, q + .0006, {weight: .14});
    round(g, 'KELVIN & JAMES WHITE LTD GLASGOW', 0, .637 * R, .0020, q + .0006, {weight: .14, low: false});
    // On the tissue. Upper half round the middle, lower half the other way, all to be read from the south.
    const t = -.0042, W = {weight: .10, gap: .55}; round(g, 'KELVIN & JAMES WHITE LTD', 0, .50 * R, .0060, t, {...W, low: false}); round(g, 'PATENTS', 0, .405 * R, .0056, t, {...W, low: false}); round(g, 'SIR WM THOMSON', 0, .325 * R, .0046, t, {...W, low: false});
    round(g, 'REGISTERED', 0, .235 * R, .0022, t, {weight: .12, low: false}); g.tube(arcs(0, .185 * R, .0055, 0, 2, 20).map(([y, z]) => [t, y, z]), .00014, 3); bar(g, t, at, arcs(0, .185 * R, .0048, .5, 1.5, 12));
    line(g, 'SOLE MAKERS', 0, -.262 * R, .0036, t, W); line(g, 'KELVIN & JAMES WHITE LTD', 0, -.325 * R, .0042, t, {...W, gap: .4}); round(g, '18 CAMBRIDGE ST', 180, .385 * R, .0038, t, {...W, low: true}); round(g, 'GLASGOW', 180, .465 * R, .0052, t, {...W, weight: .15, low: true});
  });
  // 32 silk threads from the ring to the boss, eight needles on threads of their own.
  g.mat('store/silk-dark'); for (let i = 0; i < 32; i++) { const a = (i + .5) / 32 * TAU, x = Math.cos(a), y = Math.sin(a); g.tube([[x * .012, y * .012, .0008], [x * .640 * R, y * .640 * R, .0004]], .00016, 3); }
  g.mat(STEEL); lathe(g, [0, 0, 0], UP, [[.0065, -.0045], [.013, -.0030], [.0135, .0002], [.0125, .0012], [.0065, .0016], [.0055, .0040], [0, .0044]], 24); // the boss with its sapphire cap
  for (let i = -4; i < 4; i++) { const y = (i + .5) * .0125, l = .0415 - Math.abs(i + .5) * .0045; rod(g, [0, y, -.020], X, .0007, -l, l, 5); }
  g.mat('store/silk-dark'); for (const e of [-1, 1]) { for (const f of [-1, 1]) g.tube([[e * .024, f * .0437, -.020], [e * .062, f * .108, -.003]], .00016, 3); g.tube([[e * .024, -.0437, -.0192], [e * .024, .0437, -.0192]], .00016, 3); }
}

// The gimbal ring: knife edges fore and aft in their sockets, those of the bowl athwart.
export function ring(g, O, r = .1605, reach = .024, far = false) {
  g.mat(BRASS); bush(g, O, UP, r - .003, r + .003, -.0065, .0065, far ? 16 : 64, .0008); if (far) return;
  for (const e of [1, -1]) { rod(g, add(O, [e * r, 0, 0]), [e, 0, 0], .0035, .001, reach, 6); g.box([Math.min(e * (r + .002), e * (r + .008)) , -.007, O[2] - .006], [Math.max(e * (r + .002), e * (r + .008)), .007, O[2] + .006], {bevel: .001}); g.box([-.007, Math.min(e * (r - .008), e * (r - .002)), O[2] - .006], [.007, Math.max(e * (r - .008), e * (r - .002)), O[2] + .0045], {bevel: .001}); }
}
// The bowl: white inside with four lubber's lines, a scale of degrees on its rim, glass, the brass boss in its
// middle that keeps the cap on the point, and under it the glass chamber of oil that takes the swing out of it.
export function bowl(g, O, far = false) {
  const n = far ? 20 : 64, B = BOWL;
  g.at(place(...O), () => {
    if (far) { g.mat(GUN); g.turn([[0, -.1235], [.062, -.107], [.098, -.064], [.1405, -.050]], n); g.mat(BRASS); g.turn([[B - .004, -.050], [B, -.008], [B, .0095], [.1425, .0105]], n); g.mat(INK); g.turn([[.1425, .0105], [.1362, .003]], n); g.mat(WHITE); g.turn([[.1362, .003], [.1405, 0], [.1405, -.050], [.0001, -.0501]], n); g.mat('store/glass-clear'); g.turn([[.1362, .0035], [.0001, .0036]], n); g.mat(BRASS); g.turn([[.0118, .0040], [.0118, .0165], [0, .0172]], 7); return; }
    g.mat(BRASS); g.turn([[.1405, -.050], [B - .004, -.050], [B - .004, -.010], [B, -.008], [B, .0085], [B - .002, .0105], [.1425, .0105]], n); for (const a of [40, 130, 220, 310]) lathe(g, polar(a, .1463, .0105), UP, [[.0030, 0], [.0026, .0012], [0, .0015]], 10);
    g.mat(INK); g.turn([[.1425, .0105], [.1362, .0088], [.1362, .003]], n); // the scale: black, sloping in
    g.mat(DIAL); for (let a = 0; a < 360; a += 2) { const l = a % 10 ? .0022 : .0042, d = .16 * RAD * (a % 10 ? 1 : 1.5) * .7, z = r => .0088 + (r - .1362) / .0063 * .0017 + .00025, v = [[.1420 - l, -d], [.1420, -d], [.1420, d], [.1420 - l, d]].map(([r, e]) => g.vertex([r * Math.cos(a * RAD + e), r * Math.sin(a * RAD + e), z(r)], UP, [r, e])); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); }
    g.mat(WHITE); g.turn([[.1362, .003], [.1405, .001], [.1405, -.050]], n); g.turn([[.1405, -.050], [.0001, -.0501]], n);
    g.mat(INK); for (const a of [0, 90, 180, 270]) g.at(on(a + 180, 0, 0), () => g.box([-.1404, -.0006, -.036], [-.1398, .0006, .001], {step: 1}));
    g.mat(GUN); g.turn([[.098, -.064], [.118, -.062], [.126, -.056], [.1405, -.050]], n); g.mat('store/glass-smooth'); g.turn([[0, -.1235], [.030, -.120], [.062, -.107], [.086, -.085], [.098, -.064]], 40);
    g.mat(BRASS); lathe(g, [0, 0, -.050], UP, [[.014, 0], [.014, .003], [.005, .006], [.0035, .020], [.0016, .030], [0, .0345]], 16); // the point the card turns on
    g.mat('store/glass-clear'); g.turn([[.1362, .0035], [.07, .0036], [.010, .0036]], 48);
    g.mat(BRASS); lathe(g, [0, 0, 0], UP, [[0, -.0065], [.0052, -.0065], [.0052, .0030], [.0085, .0032], [.0085, .0060], [.0060, .0066], [.0060, .0120], [.0118, .0126], [.0118, .0165], [.0108, .0172], [.0040, .0172], [.0036, .0150], [0, .0150]], 26);
  });
  for (const e of [1, -1]) { g.mat(BRASS); rod(g, add(O, [0, e * (BOWL - .003), 0]), [0, e, 0], .0030, 0, .0065, 6); }
}
// What the ring hangs in, of ACO1459: a loop of twisted wire on two balls to port and starboard, two sockets on short chains.
export function grommet(g, O, r = .1865) {
  const n = 72, z = a => O[2] + .041 - .010 * Math.cos(a) ** 2, axis = Array.from({length: n + 1}, (_, i) => { const a = i / n * TAU; return [r * Math.cos(a), r * Math.sin(a), z(a)]; });
  g.mat('store/black-paint'); for (let k = 0; k < 6; k++) g.tube(axis.map((p, i) => { const a = i / n * TAU, t = a * 11 + k / 6 * TAU, d = .0032 * Math.cos(t); return [p[0] + d * Math.cos(a), p[1] + d * Math.sin(a), p[2] + .0032 * Math.sin(t)]; }), .0021, 5);
  for (const e of [1, -1]) {
    g.mat(BRASS); g.box([-.012, Math.min(e * .184, e * .2035), O[2] + .010], [.012, Math.max(e * .184, e * .2035), O[2] + .017], {bevel: .001}); lathe(g, [0, e * .191, O[2] + .0235], UP, Array.from({length: 9}, (_, i) => { const t = -PI / 2 + i / 8 * PI; return [Math.max(0, .0068 * Math.cos(t)), .0068 * Math.sin(t)]; }), 14);
    g.box([-.010, e * .1885 - .0085, O[2] + .0290], [.010, e * .1885 + .0085, O[2] + .0475], {bevel: .002}); // cup and clamp
    const x = e * r; g.box([x - .0085, -.0085, O[2] + .0235], [x + .0085, .0085, O[2] + .0385], {bevel: .002});
    g.mat('store/steel-nut'); for (let k = 0; k < 2; k++) g.tube(Array.from({length: 11}, (_, i) => { const t = i / 10 * TAU, a = .0026 * Math.cos(t), b = .0045 * Math.sin(t); return [x + (k ? a : 0), k ? 0 : a, O[2] + .0205 - k * .0062 + b]; }), .0010, 5);
    g.mat(BRASS); g.box([x - .005, -.0065, O[2] - .0065], [x + .005, .0065, O[2] - .0036], {bevel: .0008}); for (const y of [-.0052, .0052]) g.box([x - .005, y - .0014, O[2] - .0065], [x + .005, y + .0014, O[2] + .0118], {bevel: .0006}); g.box([x - .005, -.0065, O[2] + .0095], [x + .005, .0065, O[2] + .0122], {bevel: .0008});
  }
}

// The hood: a flattened ball of brass cut by a sloping plane, in which the oval window sits.
// a, c: its half breadth and half height; lean and open: axis and half angle of the cut, on the ball before it is flattened.
export function hood({a, c, z}, {lean = 32, open = 54.5, foot = .54} = {}) { // solved from the same photograph, fresh/out/compasses/hood-fit.py: the window slopes 45 degrees
  const m = [-Math.cos(lean * RAD), 0, Math.sin(lean * RAD)], u = [Math.sin(lean * RAD), 0, Math.cos(lean * RAD)], T = open * RAD, rc = Math.sqrt(1 - foot * foot), big = p => [p[0] * a, p[1] * a, z + p[2] * c];
  const rim = t => [0, 1, 2].map(i => Math.cos(T) * m[i] + Math.sin(T) * (Math.cos(t) * u[i] + (i === 1 ? Math.sin(t) : 0))), low = t => [rc * Math.cos(t), rc * Math.sin(t), -foot], C = big(m.map(v => v * Math.cos(T)));
  const ball = (t, k) => between(rim(t), low(t), k), at = (t, k) => big(ball(t, k)), normal = p => { const v = [p[0] / a, p[1] / a, p[2] / c], l = Math.hypot(...v); return v.map(q => q / l); }; // `ball`: before it is flattened
  const A = sub(big(rim(0)), C), l = Math.hypot(...A), up = A.map(v => v / l), out = [-up[2], 0, up[0]]; // in the plane of the window, and out of it
  const plane = (t, k, h = 0) => { const p = sub(big(rim(t)), C); return [0, 1, 2].map(i => C[i] + p[i] * k + out[i] * h); };
  return {at, ball, big, normal, a, plane, C, up, out, hinge: plane(0, 1.02, .006), foot: [rc * a, z - foot * c]};
}
const between = (p, q, k) => { const w = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))), s = Math.sin(w) || 1; return p.map((v, i) => (Math.sin((1 - k) * w) * v + Math.sin(k * w) * q[i]) / s); };
// The round light in the crown, which lets the day fall on the card: seen from within in the photograph of ACO1459, solved with its
// camera (fresh/out/compasses/crown-fit.py). Degrees on the ball: how far forward of the top, half its breadth, and that of its ring.
const LIGHT = {lean: 20, open: 15, ring: 18.4};
const about = (a, h) => { const l = LIGHT.lean * RAD, c = Math.cos(h * RAD), s = Math.sin(h * RAD), u = Math.cos(a) * s, v = Math.sin(a) * s; return [c * Math.sin(l) + u * Math.cos(l), v, c * Math.cos(l) - u * Math.sin(l)]; };
// A piece of the ball with the normals of the ball itself, so that near and far form mirror the same things.
function shell(g, H, rows, inside = false) {
  const V = rows.map((r, j) => r.map((u, i) => { const n = H.normal(u), p = H.big(u), h = inside ? .0016 : 0; return {p: p.map((v, k) => v - n[k] * h), n: inside ? n.map(v => -v) : n, uv: [i / (r.length - 1) * TAU * H.a, j / (rows.length - 1) * .3]}; })), I = V.map(r => r.map(v => g.vertex(v.p, v.n, v.uv)));
  const tri = (...q) => { const [a, b, c] = q.map(([j, i]) => V[j][i]), d = sub(b.p, a.p), e = sub(c.p, a.p), m = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], s = m[0] * a.n[0] + m[1] * a.n[1] + m[2] * a.n[2]; if (Math.hypot(...m) < 1e-12) return; const [x, y, z] = q.map(([j, i]) => I[j][i]); if (s > 0) g.tri(x, y, z); else g.tri(x, z, y); };
  for (let j = 1; j < rows.length; j++) for (let i = 1; i < rows[j].length; i++) { tri([j - 1, i - 1], [j - 1, i], [j, i]); tri([j - 1, i - 1], [j, i], [j, i - 1]); }
}
export function drawHood(g, H, {far = false, inner = .81, metal = BRASS} = {}) {
  const n = far ? 24 : 72, k = far ? 6 : 14, t = i => i / n * TAU, grid = (i0, i1, j0, j1) => Array.from({length: j1 - j0 + 1}, (_, j) => Array.from({length: i1 - i0 + 1}, (_, i) => H.ball(t(i0 + i), (j0 + j) / k)));
  // Round the light the net runs from a square of the common one to its edge.
  const w = n / 12, d = far ? 3 : 6, square = [...Array.from({length: 2 * w}, (_, i) => [i - w, 0]), ...Array.from({length: d}, (_, j) => [w, j]), ...Array.from({length: 2 * w}, (_, i) => [w - i, d]), ...Array.from({length: d}, (_, j) => [-w, d - j]), [-w, 0]].map(([i, j]) => H.ball(t(i), j / k));
  const [cs, sn] = [Math.cos(LIGHT.lean * RAD), Math.sin(LIGHT.lean * RAD)], edge = square.map(p => about(Math.atan2(p[1], p[0] * cs - p[2] * sn), LIGHT.open)), patch = Array.from({length: far ? 2 : 5}, (_, i, l = far ? 1 : 4) => square.map((p, j) => between(p, edge[j], i / l)));
  for (const inside of [false, true]) { g.mat(inside ? WHITE : metal); for (const r of [grid(w, n - w, 0, k), grid(-w, w, d, k), patch]) shell(g, H, r, inside); } // white within, as at Greenwich
  const m = far ? 16 : 48, turn = rows => rows.map(([h, o]) => Array.from({length: m + 1}, (_, i) => { const u = about(i / m * TAU, h), q = H.normal(u); return H.big(u).map((v, c) => v + q[c] * o); }));
  g.mat(metal); g.loft(turn([[LIGHT.ring, -.001], [LIGHT.ring - .2, .0030], [LIGHT.open + .4, .0040], [LIGHT.open, .0032], [LIGHT.open, -.003]]), {creaseRow: [1, 2]}); if (!far) { g.mat(WHITE); g.loft(turn([[LIGHT.open, -.003], [LIGHT.ring, -.0044], [LIGHT.ring + .3, -.0010]]), {creaseRow: [1]}); }
  g.mat('store/glass-clear'); shell(g, H, (far ? [.01, LIGHT.open] : [.01, 5, 10, LIGHT.open]).map(h => Array.from({length: m + 1}, (_, i) => about(i / m * TAU, h)))); g.mat(metal);
  // Frame of the window: a flat ring with a lip, screwed on; its glass behind it.
  const L = [[1.012, -.003], [1.018, .001], [1.012, .005], [.99, .006], [.85, .006], [inner + .012, .0045], [inner, .002], [inner, -.004]]; g.loft(L.map(([q, h]) => Array.from({length: n + 1}, (_, i) => H.plane(t(i), q, h))), {creaseRow: [3, 6]});
  g.mat('store/glass-clear'); g.loft([.002, .45, inner + .01].map(q => Array.from({length: n + 1}, (_, i) => H.plane(t(i), q, -.002))), {flip: true});
}
// The oval lid that shuts the window: hinged at its top. Drawn shut; `g.at` turns it up.
export function lid(g, H, metal = BRASS, n = 48) {
  const row = (q, h) => Array.from({length: n + 1}, (_, i) => H.plane(i / n * TAU, q, h)), over = L => (i, j) => [.2 * L[i][0] * Math.sin(j / n * TAU), .2 * L[i][0] * Math.cos(j / n * TAU)]; g.mat(metal); // the sheet lies flat over it
  const out = [[.955, .0070], [.965, .009], [.955, .011], [.80, .012], [.70, .017], [.35, .021], [.002, .022]], inside = [[.955, .0070], [.80, .010], [.70, .015], [.35, .019], [.002, .020]];
  g.loft(out.map(v => row(...v)), {creaseRow: [2], uv: over(out)}); g.loft(inside.map(v => row(...v)), {flip: true, uv: over(inside)});
}

// A lamp in its round case at the side of the hood: open above, the oil lamp's cap in it.
// Its brass is wiped, not mirror bright (ACO1459): polished, so narrow a tube shows every corner of the room as
// a hard stripe and looks as if it had flats, though its normals are true to the radius.
export function lamp(g, y, z0, h, r, far, metal = SATIN) {
  g.at(place(0, y, z0), () => { g.mat(metal); g.turn([[0, 0], [r - .003, 0], [r, .003], [r, h - .012], [r + .003, h - .010], [r + .003, h - .002], [r, h], [r - .002, h], [r - .002, h - .030], [0, h - .030]], far ? 16 : 30); if (far) { g.turn([[r * .65, h - .030], [r * .65, h - .017], [r * .3, h - .004], [0, h - .002]], 9); return; }
    g.turn([[r * .62, h - .030], [r * .62, h - .018], [r * .70, h - .016], [r * .45, h - .006], [r * .2, h - .003], [0, h - .002]], 20); g.mat('store/iron-japanned'); for (let i = 0; i < 8; i++) { const a = i / 8 * 360; g.at(on(a, r * .622, h - .024), () => g.at(facing([0, 0, 0]), () => g.turn([[.0024, 0], [0, .0002]], 6))); } });
}
// A globe of cast iron on its neck, set on a slotted shelf by a screw from below.
export function globe(g, y, z, r, shelf, far) {
  const L = far ? 9 : 18, neck = z - r * .93; g.mat('store/black-paint');
  lathe(g, [0, y, 0], UP, [[r * .46, shelf], [r * .46, shelf + .004], [r * .42, shelf + .008], [r * .36, shelf + (neck - shelf) * .45], [r * .345, shelf + (neck - shelf) * .75], ...Array.from({length: L + 1}, (_, i) => { const t = -1.21 + i / L * (PI / 2 + 1.21); return [Math.max(0, r * Math.cos(t)), z + r * Math.sin(t)]; })], far ? 20 : 40);
  if (far) { g.mat(BRASS); lathe(g, [0, y, z + r - .0015], UP, [[.009, 0], [.008, .0035], [0, .004]], 7); } else { g.mat(BRASS); lathe(g, [0, y, z + r - .0015], UP, [[.009, 0], [.009, .003], [.007, .004], [0, .004]], 14); rod(g, [0, y, 0], UP, .006, shelf - .022, shelf, 10); nut(g, [0, y, shelf - .005], [0, 0, -1], .011, .009, BRASS); }
}

// The name plate of ACO1459, cast in one: a sunk field with its corners cut, letters standing in it, "Standard" in heavy
// capitals with a large S, "Compass" in script under it. Read at 1392 pixels to the metre. Bright only on the rim.
export function namePlate(g, m, far = false) {
  if (far) { g.at(m, () => { g.mat('store/bronze-bearing'); g.box([-.003, -.0725, -.040], [.005, .0725, .040], {step: 1}); g.mat('store/brass-dull'); g.box([.004, -.061, -.0288], [.0053, .061, .0288], {step: 1}); g.mat(DARK); for (const [y0, y1, a, b] of [[-.057, .056, .0045, .0125], [-.046, .044, -.0170, -.0135]]) g.box([.005, y0, a], [.0056, y1, b], {step: 1}); }); return; } // of the letters only so much dark as they have
  const F = .0030, H = .0050, area = p => p.reduce((s, [a, b], i) => { const [c, d] = p[(i + 1) % p.length]; return s + a * d - c * b; }, 0);
  const raised = (poly, x0, x1) => { const p = area(poly) < 0 ? poly.toReversed() : poly, v = p.map(([y, z]) => g.vertex([x1, y, z], X, [y, z])); for (let i = 2; i < v.length; i++) g.tri(v[0], v[i - 1], v[i]);
    p.forEach(([a, b], i) => { const [c, d] = p[(i + 1) % p.length], l = Math.hypot(c - a, d - b) || 1, n = [0, (d - b) / l, (a - c) / l], q = [[x0, a, b], [x0, c, d], [x1, c, d], [x1, a, b]].map(w => g.vertex(w, n, [w[1] + w[2], w[0]])); g.tri(q[0], q[1], q[2]); g.tri(q[0], q[2], q[3]); }); };
  const eight = (w, h, k) => [[w, -h + k], [w, h - k], [w - k, h], [-w + k, h], [-w, h - k], [-w, -h + k], [-w + k, -h], [w - k, -h]], bow = (cx, cy, a, b, t0, t1, n = 9) => Array.from({length: n}, (_, i) => { const t = (t0 + (t1 - t0) * i / (n - 1)) * RAD; return [cx + a * Math.cos(t), cy + b * Math.sin(t)]; });
  const band = (o, i) => o.slice(1).map((p, k) => [o[k], p, i[k + 1], i[k]]); // between an outer and an inner line
  g.at(m, () => {
    g.mat('store/bronze-bearing'); const out = eight(.0725, .0400, .0004), field = eight(.0610, .0288, .0072), C = r => [...r, r[0]]; g.loft([[out, -.003], [out, H], [field, H], [field, F]].map(([r, x]) => C(r).map(([y, z]) => [x, y, z])), {creaseRow: [1, 2], creaseCol: [0, 1, 2, 3, 4, 5, 6, 7, 8]});
    for (const y of [-.0655, .0655]) for (const z of [-.0330, .0330]) lathe(g, [H, y, z], X, [[.0036, 0], [.0030, .0010], [0, .0013]], 12);
    g.mat(DARK); for (const [y, z, a] of [[-.0655, -.0330, .1], [.0655, -.0330, 1.2], [-.0655, .0330, -.6], [.0655, .0330, 1.5]]) g.at(facing([H + .0009, y, z]), () => { const c = Math.cos(a), s = Math.sin(a); g.fill([[-.0026, -.0004], [.0026, -.0004], [.0026, .0004], [-.0026, .0004]].map(([p, q]) => [p * c - q * s, p * s + q * c]), ([p, q]) => [p, q, .0006], {step: 1}); });
    g.mat('store/brass-dull'); g.fill(field, ([y, z]) => [F, y, z], {step: 1});
    g.mat(DARK); const foot = (a, b) => [[a, 0], [b, 0], [b, .08], [a, .08]], head = (a, b) => [[a, .92], [b, .92], [b, 1], [a, 1]];
    const L = {S: [S, .68], N: [N, .86], T: [[[[.27, 0], [.51, 0], [.51, 1], [.27, 1]], [[0, .88], [.27, .88], [.27, 1], [0, 1]], [[.51, .88], [.78, .88], [.78, 1], [.51, 1]], [[0, .70], [.07, .70], [.10, .88], [0, .88]], [[.71, .70], [.78, .70], [.78, .88], [.68, .88]], foot(.17, .61)], .78],
      A: [[[[.10, 0], [.19, 0], [.45, 1], [.36, 1]], [[.56, 0], [.82, 0], [.53, 1], [.34, 1]], [[.22, .27], [.62, .27], [.60, .36], [.25, .36]], foot(0, .29), foot(.48, .90)], .90],
      D: [[[[.10, 0], [.34, 0], [.34, 1], [.10, 1]], foot(0, .12), head(0, .12), ...band([[.32, 1], ...bow(.36, .5, .46, .5, 90, -90), [.32, 0]], [[.32, .91], ...bow(.36, .5, .22, .41, 90, -90), [.32, .09]])], .84],
      R: [[[[.10, 0], [.34, 0], [.34, 1], [.10, 1]], foot(0, .44), head(0, .12), ...band([[.32, 1], ...bow(.38, .74, .36, .26, 90, -90, 7), [.32, .48]], [[.32, .91], ...bow(.38, .74, .13, .17, 90, -90, 7), [.32, .57]]), [[.40, .50], [.60, .50], [.90, 0], [.64, 0]]], .92]};
    let u = -.0575; for (const [i, c] of [...'STANDARD'].entries()) { const h = i ? .0156 : .0205, k = i ? .96 : 1, b = i ? .0010 : -.0012; for (const p of L[c][0]) raised(p.map(([a, z]) => [u + a * h * k, b + z * h]), F, H - .0002); u += (L[c][1] * k + .08) * h; }
    // The script: one round stroke, half sunk in the ground, leaning a third.
    const o = [[...bow(.42, .5, .38, .5, 60, 420, 13)]], leg = x => [[x, 1], [x, .18], [x + .10, 0], [x + .30, .22]], W = {C: [[bow(.80, .78, .78, .86, 35, 325, 15)], 1.42], o: [o, .86], m: [[[[0, .75], [.12, 1], [.12, 0]], [[.12, .6], [.34, .98], [.48, .88], [.48, 0]], [[.48, .6], [.70, .98], [.84, .88], [.84, .15], [.94, 0], [1.10, .22]]], 1.12], p: [[[[0, .75], [.12, 1], [.12, -.72]], bow(.50, .5, .38, .5, 160, -170, 12)], .96], a: [[bow(.42, .5, .38, .5, 40, 400, 13), leg(.78)], 1.06], s: [[[[-.05, .15], [.36, 1.02], [.44, .62], [.58, .28], [.40, .01], [.12, .06]]], .72]};
    const soft = s => s.length > 8 ? s : s.slice(1).flatMap((b, i) => { const a = s[i], o = s[i - 1] ?? a, e = s[i + 2] ?? b; return [0, 1, 2, 3].map(j => { const t = j / 4; return [0, 1].map(q => .5 * (2 * a[q] + (b[q] - o[q]) * t + (2 * o[q] - 5 * a[q] + 4 * b[q] - e[q]) * t * t + (3 * a[q] - o[q] - 3 * b[q] + e[q]) * t ** 3)); }); }).concat([s.at(-1)]);
    let v = -.0505; const h = .0108, wide = 1.40; for (const c of 'Compass') { const k = c === 'C' ? .98 : 1; for (const s of W[c][0]) g.tube(soft(s).map(([a, z]) => [F + .0004, v + (a * wide + z * .40) * h * k, -.0200 + z * h * k]), .00110, 6, {caps: true}); v += W[c][1] * wide * h; }
  });
}
// Clinometer: white dial in a brass case with an ear, degrees to 50 each way (Molly Brown House: one said to be of Olympic
// reads to 50; ACO1459: figures below, the maker's name across). At the middle of `m`, which looks out along X.
export function clinometer(g, m, r = .058, far = false) {
  g.at(m, () => { const d = r - .007; g.mat(BRASS); if (far) { lathe(g, [0, 0, 0], X, [[r, 0], [r, .013], [r - .003, .016], [d, .016], [d, .006]], 18); lathe(g, [0, 0, r + .003], X, [[.007, 0], [.006, .010], [0, .010]], 7); g.mat(DIAL); g.at(facing([.006, 0, 0]), () => g.turn([[d, 0], [0, 1e-6]], 18)); return; } lathe(g, [0, 0, 0], X, [[r - .002, 0], [r, .002], [r, .012], [r - .003, .016], [d + .001, .016], [d, .013], [d, .006]], 44); lathe(g, [0, 0, r + .003], X, [[.007, 0], [.007, .008], [.005, .010], [0, .010]], 16);
    g.mat(DIAL); g.at(facing([.006, 0, 0]), () => g.turn([[d, 0], [0, 1e-6]], 44)); g.mat(INK); for (let a = -50; a <= 50; a += 2) tick(g, 180 - a, d * (a % 10 ? .86 : .82), d * .93, a % 10 ? .0004 : .0008, .0065);
    for (let a = -50; a <= 50; a += 10) round(g, String(Math.abs(a)), 180 - a, d * .72, .0031, .0065, {weight: .15, low: true}); line(g, 'KELVIN & JAMES WHITE LTD', 0, .0165, .0026, .0065, {weight: .13}); line(g, 'GLASGOW', 0, .0110, .0026, .0065, {weight: .13});
    g.mat('store/glass-clear'); g.at(facing([.0135, 0, 0]), () => g.turn([[d, 0], [0, 1e-6]], 30)); });
}
export function plumb(g, m, r = .058, far = false) { // its pendulum: a weight on a pin, a pointer below
  g.at(m, () => { const d = r - .007; g.mat(BRASS); if (far) { lathe(g, [.0068, 0, 0], X, [[.0104, 0], [.0098, .0026], [0, .0040]], 8); g.mat(INK); bar(g, .0085, (a, b) => [a, b], [[0, -d * .84], [.0028, -d * .30], [.0028, 0], [-.0028, 0], [-.0028, -d * .30]]); return; } lathe(g, [.0068, 0, 0], X, [[.0100, 0], [.0104, .0010], [.0098, .0026], [.003, .0030], [.003, .0044], [0, .0046]], 26); for (const [z0, z1, w] of [[.004, .0145, .0034]]) g.box([.0072, -w, z0], [.0088, w, z1], {bevel: .0004}); g.mat(INK); bar(g, .0085, (a, b) => [a, b], [[0, -d * .84], [.0028, -d * .30], [.0028, 0], [-.0028, 0], [-.0028, -d * .30]]); });
}

// Kelvin's azimuth mirror on the glass of the standard compass (Science Museum 1879-33/2; ACO1459, patent 9514 of 1905): a frame across the rim,
// a sloping tube with a lens at its foot, a prism in its box over it with shades, a level and a sight thread. Drawn about the axis of the bowl, looking towards +x.
export function mirror(g, O, far = false) {
  g.at(place(...O), () => {
    const z = .0115, t = .0045; g.mat(DARK); if (far) { for (const s of [-1, 1]) g.box([-.139, s * .0245 - .0045, z], [.134, s * .0245 + .0045, z + t], {step: 1}); for (const [a, b] of [[-.139, -.098], [.126, .139]]) g.box([a, -.029, z], [b, .029, z + t], {step: 1}); const p = [.105, 0, z + t], q = [.066, 0, z + .108], d = sub(q, p); lathe(g, p, d, [[.0190, 0], [.0175, Math.hypot(...d)]], 9); g.box([.038, -.025, z + .100], [.095, .025, z + .135], {step: 1}); return; }
    for (const s of [-1, 1]) g.box([-.139, s * .0245 - .0045, z], [.134, s * .0245 + .0045, z + t], {bevel: .0008}); for (const [a, b] of [[-.139, -.098], [-.052, -.046], [.030, .037], [.126, .139]]) g.box([a, -.029, z], [b, .029, z + t], {bevel: .0008});
    g.box([.126, -.044, z], [.139, .044, z + t], {bevel: .001}); for (const [x, y] of [[-.136, 0], [.133, -.038], [.133, .038]]) rod(g, [x, y, 0], UP, .004, z - .003, z + .001, 10);
    g.box([-.020, -.0265, z], [.020, -.012, z + t], {bevel: .0006}); g.box([-.020, .012, z], [.020, .0265, z + t], {bevel: .0006}); lathe(g, [0, 0, 0], UP, [[.0122, z], [.0165, z], [.0165, z + t + .001], [.0122, z + t + .001], [.0122, z]], 26); // it turns on the boss of the glass
    g.mat(BRASS); g.box([-.130, -.013, z + t], [-.104, .013, z + t + .006], {bevel: .0008}); lathe(g, [-.117, 0, z + t + .006], UP, [[.0125, 0], [.0125, .0045], [.0110, .0050], [.0105, .0030]], 24); g.mat('store/glass-smooth'); lathe(g, [-.117, 0, z + t + .006], UP, [[.0105, .0032], [0, .0036]], 20); g.mat(BRASS); for (const x of [-.127, -.107]) for (const y of [-.0105, .0105]) lathe(g, [x, y, z + t + .006], UP, [[.0022, 0], [.0022, .0018], [0, .002]], 8);
    // Tube, from over the card near the rim up and back towards the eye.
    const p = [.105, 0, z + t], q = [.066, 0, z + .108], d = sub(q, p), l = Math.hypot(...d), D = d.map(v => v / l); g.mat(DARK); lathe(g, p, D, [[.0170, -.004], [.0195, -.004], [.0195, .010], [.0175, .012], [.0175, l], [.0160, l], [.0160, .004], [.0170, -.004]], 30); g.mat('store/glass-smooth'); lathe(g, p, D, [[0, .002], [.009, .003], [.016, .006], [.009, .009], [0, .010]], 24);
    // The box of the prism turns on two screws; two shades behind it, a peep and a thread before.
    g.at({X: [Math.cos(.45), 0, Math.sin(.45)], Y: [0, 1, 0], Z: [-Math.sin(.45), 0, Math.cos(.45)], o: [q[0], 0, q[2] + .010], flip: false}, () => {
      g.mat(DARK); for (const s of [-1, 1]) g.box([-.024, s * .0235 - .0015, -.016], [.026, s * .0235 + .0015, .014], {bevel: .0006}); for (const x of [-.0235, .0245]) g.box([x - .001, -.0235, .002], [x + .001, .0235, .014], {}); g.box([.026, -.024, -.010], [.028, .024, .012], {bevel: .0004}); g.mat(BRASS); for (const s of [-1, 1]) lathe(g, [0, s * .025, -.002], [0, s, 0], [[.0048, 0], [.0048, .002], [.0036, .003], [0, .0032]], 12);
      g.mat('store/glass-smooth'); const pr = [[-.012, -.012], [.012, -.012], [.012, .012]]; g.loft([-.0205, .0205].map(y => [...pr, pr[0]].map(([a, b]) => [a, y, b])), {creaseCol: [0, 1, 2, 3]}); for (const [y, f] of [[-.0205, false], [.0205, true]]) g.fill(pr, ([a, b]) => [a, y, b], {step: 1, flip: f});
      g.mat(DARK); g.box([-.0255, -.002, .002], [-.0235, .002, .040], {bevel: .0004}); for (const [s, a] of [[1, .5], [1, .8]]) g.at({X: [Math.cos(a), 0, Math.sin(a)], Y: [0, 1, 0], Z: [-Math.sin(a), 0, Math.cos(a)], o: [.028, 0, -.006], flip: false}, () => { g.box([0, -.014, 0], [.0016, .014, .024], {bevel: .0004}); void s; });
    });
    g.mat('store/silk-dark'); g.tube([[.139, 0, z + t], [q[0] - .028, 0, q[2] + .048]], .00018, 3);
  });
}
