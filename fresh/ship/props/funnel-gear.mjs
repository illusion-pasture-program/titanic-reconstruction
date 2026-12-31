// What a funnel carries: exhaust pipes, the whistle's steam pipe, ladder,
// grating, struts, return bends, small pipes, hand rails, eyes and shackles of
// the guys, painters' lugs, and the stays inside. No two funnels are alike:
// `n` says which. Readings and sources: crew/briefs/funnels.md, 3 to 5.
//
// Drawn in the frame of _funnel.mjs and leaned with the funnel. Origin: the
// middle of the rim. Set down there without a turn.
import {place, add, sub, mul, unit, cross, dot, mix} from '../core.mjs';
import {sheet} from '../sheets.mjs';
import {A, B, BUFF, BLACK, TAU, LAPS, STRAKES, GIRTH, funnelOf, skin, out, round, faceAt} from './_funnel.mjs';

const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => mix(a, b, i / n));
const mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const IRON = 'store/iron-japanned~2', SOOT = 'store/iron-sooted';
// The pipe's bore and head and the width between funnel 1's legs were set
// against Stuart, side by side, after the drawings had proved too stout.
export const PIPE = {r: .18, off: .43, head: 2.7, flange: 11.0, straps: [3.6, 6.7]};
// The two pairs of struts, below the rim. Stuart, each funnel by itself: those
// of 3 and 4 stand half a metre and more lower than those of 1 and 2.
// On the after pipe: its pair of flanges and its straps. 3 and 4 from st0395 and
// st0393; 1 and 2 taken after them.
// On funnel 4 two double flanges, and an elbow close over the roof: st0393, 11 April
// 1912, and Rau's Olympic give the same heights; it had one, and the elbow 3.6 higher.
// On funnel 3 the joint is .8 higher than it was: st0393.
export const AFTER = {flange: {1: [11.7], 2: [11.7], 3: [11.65], 4: [11.5, 11.72, 15.2, 15.45]}, straps: {1: [3.6, 7.45, 15.6], 2: [3.6, 7.45, 15.6], 3: [3.6, 7.45, 15.6], 4: [3.6, 7.45, 13.4]}, elbow: 16.0};
// The double bends of funnel 3: a stout pipe with a thinner one pressed into it, crown
// to foot. Half the distance of the outer legs and the bores of the two. The tall ones
// measured along the shell, its slant and that of the camera taken out: Titanic, st0394,
// 1.05 and 1.07 from leg to leg; Olympic, Rau's plate (14052 px wide), .99 and .90, bores
// .16 and .09 there. The short one is .62 in st0394; its bores are taken as somewhat less.
// All were .62 and .10 thick before, the width of the short one: owner's notes 21 and 30.
// The two do not touch: a gap of .07 between the legs and .10 under the crown, black in the shade. Fitted to twelve
// edges of Rau's plate by its camera, rms 1.2 dots at 220 to the metre: legs of the thin one .289 from the middle
// (starboard) and .295 (port), its crown .23 and .19 under the other, both .11 to .12 off the shell. In st0394 and
// st0395 (Titanic) the same gap is the black arc over the pale crown of the thin pipe, and its own mouth is black
// below it (owner's note 30). They were pressed together. The gap of the short one is taken a little less.
export const TALL = {half: .49, r: [.080, .045], inner: .29, under: .22}, SHORT = {half: .31, r: [.065, .040], inner: .145, under: .19};
const legsOf = b => { const {half, r: [ro, ri], inner, under} = b.double; return [[half, ro, b.crown], [inner, ri, b.crown + under]]; };
export const STRUTS = {1: [10.65, 14.7], 2: [10.85, 15.1], 3: [11.6, 15.8], 4: [11.4, 15.6]};
export const LADDER = {off: 1.27, half: .24, arch: 4.3, kink: 16.4, foot: .88, pitch: .34};
export const WHISTLE = {off: .95, base: 5.70};
// Return bends: where the middle of each stands (to port, on which face), the
// legs' distance, the crown below the rim, the clamps. `double`: one in another.
export const BENDS = {
  // The fore one between the two pairs of struts: Stuart and st0261 (st0262 the
  // same) set its crown .3 higher than the drawing, its marks at 11.9 and 14.0.
  1: [{y: -1.66, side: 1, legs: .59, crown: 11.2, clamps: [11.9, 14.0, 16.7]}, {y: -1.63, side: -1, legs: .59, crown: 11.6, clamps: [12.4, 14.2, 16.7]}],
  2: [],
  // Titanic: widths from st0394, places and crowns from st0393 and st0394, which look at
  // them from both sides. The crowns were .6 lower and the outer two at 2.15, from st0395.
  // The height over the roof was read; under the rim they lie .55 more since that went up.
  3: [{y: 2.10, side: -1, double: TALL, crown: 10.80, clamps: [12.75, 16.15]}, {y: -1.85, side: -1, double: TALL, crown: 10.80, clamps: [12.75, 16.15]}, {y: 1.0, side: -1, double: SHORT, crown: 12.25, clamps: [13.35, 16.55]}],
  4: [],
};
// Thin pipes: to port, face, head below the rim, bore, and a neck turned over.
export const THIN = {
  1: [{y: .48, side: 1, head: 11.15, neck: 1}, {y: .52, side: -1, head: 9.5}],
  2: [{y: -.42, side: 1, head: 11.25, neck: -1}],
  3: [{y: -.42, side: -1, head: 10.60}], // begins with the loops in st0393
  // A pair hardly a hand's breadth apart, .08 along the shell (.15 before), in flat
  // collars without ears; above the roof both turn outward: st0393 and Rau.
  4: [{y: -1.33, side: -1, head: 9.5, neck: -1, pair: 1}, {y: -1.396, side: -1, head: 9.75, pair: 2}],
};

export default {
  name: 'funnel-gear', label: 'Pipes, ladder and gear of a funnel',
  evidence: 'Stuart, st0386, st0393, st0394 and st0395 for what each funnel carries; Olympic at New York 1911 for the joints; drawings of a modern book for sizes',
  status: 'inferred',
  note: 'crew/briefs/funnels.md gives the source of each piece.',
  mount: 'floor', budget: 16500, wear: 1, material: BUFF,
  options: {n: 1, form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 15, budget: 22000}, far: {with: {form: 'far'}, at: 70, budget: 900}},

  draw(g, p) {
    const F = funnelOf(p.with.n), lod = p.with.form, far = lod === 'far';
    g.step = 9; // straight pieces; the light on them changes slowly
    g.at(place(0, 0, 0, 0, {tilt: F.tilt}), () => {
      for (const side of [1, -1]) exhaust(g, F, side, far);
      ladder(g, F, far);
      for (const b of BENDS[F.n]) bend(g, F, b, far);
      for (const t of THIN[F.n]) thin(g, F, t, far);
      if (far) { mouth(g, F, true); return; }
      foot(g, F); grating(g); struts(g, F); lugs(g); eyes(g, F); ends(g, F, lod === 'near'); rails(g, F); mouth(g, F, false);
      if (lod === 'near') rivets(g, F);
    });
  },
};

// A round thing along the axis at (x, y): [[radius, height], ...], bottom first.
const upright = (g, x, y, list, seg, crease = 35) => g.at(place(x, y, 0), () => g.turn(list, seg, {crease}));
// The skin at a distance y to port on the fore (1) or after (-1) face.
const at = (y, side, k) => skin(faceAt(y, side), k);
// A flat bar between two points, `w` wide along `wide`, `t` thick.
function bar(g, a, b, w, t, wide = [0, 0, 1]) {
  const d = unit(sub(b, a)), v = unit(sub(wide, mul(d, dot(wide, d)))), u = cross(d, v);
  const ring = o => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => add(o, add(mul(v, i * w / 2), mul(u, j * t / 2))));
  g.loft([ring(a), ring(b)], {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
  for (const [o, q] of [[a, false], [b, true]]) { const r = ring(o); g.quad(r[0], sub(r[1], r[0]), sub(r[3], r[0]), {back: !q}); }
}
// A strap round an upright pipe, with its two ears bolted together.
function clamp(g, x, y, z, r, h, ear = [0, 1], seg = 12) {
  upright(g, x, y, [[r, z - h / 2], [r + .010, z - h / 2], [r + .010, z + h / 2], [r, z + h / 2]], seg);
  for (const k of [-1, 1]) { const o = [x + ear[0] * k * (r + .028), y + ear[1] * k * (r + .028), z]; bar(g, sub(o, mul([ear[0], ear[1], 0], .026)), add(o, mul([ear[0], ear[1], 0], .026)), h, .020); }
}

// --- the big exhaust pipes --------------------------------------------------
function exhaust(g, F, side, far) {
  const {r, off, head} = PIPE, flanges = side > 0 ? [PIPE.flange] : AFTER.flange[F.n], straps = side > 0 ? [...PIPE.straps, ...STRUTS[F.n]] : AFTER.straps[F.n], x = side * (A + off), low = F.foot(x, 0), seg = far ? 5 : 14;
  g.mat(BUFF);
  if (far) { upright(g, x, 0, [[r, low], [r, F.line]], seg); g.mat(BLACK); upright(g, x, 0, [[r, F.line], [r, -head - .05], [r + .035, -head], [0, -head - .02]], seg); return; }
  upright(g, x, 0, range(low, F.line, 5).map(z => [r, z]), seg);
  // The after pipe of funnel 4 sends a short elbow to starboard and into the
  // shell, under its lower flanges: st0393. What it was for is not known.
  if (F.n === 4 && side < 0) { const z = -AFTER.elbow, q = .17; g.tube([[x, 0, z], [x, -.06, z], ...range(0, Math.PI / 2, 5).slice(1).map(a => [x + .2 * (1 - Math.cos(a)), -.06 - .2 * Math.sin(a), z]), [x + .5, -.26, z]], q, 12); } // it stands .3 out of the pipe (st0393)
  // Where it meets the roof: a plate with bolts.
  upright(g, x, 0, [[r + .09, low - .03], [r + .09, low + .055], [r + .012, low + .06], [r + .006, low + .11]], seg);
  for (const flange of flanges) for (const z of [-flange - .034, -flange + .002]) upright(g, x, 0, [[r, z], [r + .058, z], [r + .058, z + .030], [r, z + .030]], seg);
  for (const flange of flanges) for (let i = 0; i < 12; i++) { const t = (i + .5) / 12 * TAU; upright(g, x + (r + .034) * Math.cos(t), (r + .034) * Math.sin(t), [[0, -flange - .052], [.014, -flange - .050], [.014, -flange + .046], [0, -flange + .048]], flanges.length > 1 ? 3 : 5); }
  g.mat(BLACK);
  upright(g, x, 0, [[r, F.line], [r, -4.3], [r, -head - .10], [r + .012, -head - .045], [r + .040, -head - .012], [r + .042, -head], [r + .030, -head + .002], [r - .008, -head - .04]], seg, 60);
  // The bore, dark a little way down.
  g.mat(SOOT); const inside = [-head - .04, -head - .9].map(z => Array.from({length: seg}, (_, j) => [x + (r - .008) * Math.cos(j / seg * TAU), (r - .008) * Math.sin(j / seg * TAU), z])); g.loft(inside, {closeU: true});
  g.mat('store/void'); { const c = g.vertex([x, 0, -head - .9], [0, 0, 1], [0, 0]), q = inside[1].map(v => g.vertex(v, [0, 0, 1], [0, 0])); q.forEach((a, j) => g.tri(c, a, q[(j + 1) % seg])); }
  // Each strap has two flat feet riveted to the shell.
  for (const d of straps) {
    g.mat(d > -F.line ? BUFF : BLACK); clamp(g, x, 0, -d, r, .075, [0, 1], seg);
    for (const k of [-1, 1]) { const y = k * (r + .035), s = at(y, side, 0); bar(g, [x, y, -d], [s[0] + side * .006, y, -d], .075, .012); bar(g, [s[0] + side * .007, y - k * .005, -d], [at(y + k * .1, side, 0)[0] + side * .007, y + k * .1, -d], .075, .012); }
  }
}

// --- whistle pipe, ladder ---------------------------------------------------
function ladder(g, F, far) {
  const {off, half, arch, kink, foot, pitch} = LADDER, x = A + off, xl = A + foot, low = F.foot(xl, 0), xw = A + WHISTLE.off, r = .055;
  // Steam pipe: up behind the ladder to the flange of the whistle.
  const top = -WHISTLE.base, side = .38, xs = A + .64, end = F.foot(xs, side), wave = range(0, 1, far ? 1 : 6).map(t => { const q = t * t * (3 - 2 * t); return [mix(xw, xs, q), side * q, -15.9 - .75 * t]; });
  g.mat(BUFF); g.tube([[xw, 0, top - .02], [xw, 0, -11], ...wave, [xs, side, end]], r, far ? 3 : 10);
  if (!far) {
    upright(g, xw, 0, [[r, top - .055], [.135, top - .053], [.135, top - .029], [.131, top - .001]], 18);
    for (const z of [-8.85, -13.1]) { for (const e of [0, .024]) upright(g, xw, 0, [[r, z + e], [.105, z + e], [.105, z + e + .021], [r, z + e + .021]], 14); }
    // Slip joint, as on Olympic.
    upright(g, xw, 0, [[r, -7.62], [.080, -7.60], [.080, -7.32], [.092, -7.30], [.092, -7.25], [r, -7.23]], 14);
    upright(g, xs, side, [[.12, end - .02], [.12, end + .035], [r, end + .04]], 12);
  }
  // Stiles: flat bars. They pass outside the whistles, curve over and end on the pipe.
  const R = .42, over = A + PIPE.off, line = [[xl, low], [x, -kink], [x, -arch - R]];
  const curve = range(0, 1, far ? 2 : 7).map(t => [x - R * (1 - Math.cos(t * Math.PI / 2)), -arch - R + R * Math.sin(t * Math.PI / 2)]), stile = [...line, ...curve.slice(1), [over, -arch]];
  const w = .065, t = .013, cut = stile.findIndex(q => q[1] > F.line);
  for (const k of [-1, 1]) {
    const lay = pts => { const rows = pts.map((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = unit([b[0] - a[0], 0, b[1] - a[1]]), v = [d[2], 0, -d[0]]; return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [q[0] + v[0] * i * w / 2, k * half + j * t / 2, q[1] + v[2] * i * w / 2]); }); g.loft(rows, {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: true}); };
    g.mat(BUFF); lay([...stile.slice(0, cut), [x, F.line]]); g.mat(BLACK); lay([[x, F.line], ...stile.slice(cut)]);
  }
  if (far) return;
  const n = Math.floor((-arch - R - low) / pitch), xOf = z => z < -kink ? mix(xl, x, (z - low) / (-kink - low)) : x;
  for (let i = 1; i <= n; i++) { const z = low + i * pitch; g.mat(z < F.line ? BUFF : BLACK); g.tube([[xOf(z), -half, z], [xOf(z), half, z]], .011, 5); }
  // A bar ties the arch across the pipe.
  g.mat(BLACK); clamp(g, over, 0, -arch, PIPE.r, .065, [0, 1], 16); for (const k of [-1, 1]) bar(g, [over, k * (PIPE.r + .02), -arch], [over, k * (half + .012), -arch], .065, .014);
  // Rod from the valve, down beside the ladder.
  g.mat(IRON); g.tube([[xw + .225, 0, top - .1], [xw + .2, .16, top - .9], [xw + .2, .16, -kink], [xl - .06, .16, low]], .005, 4);
}

// --- grating, bracket plates, struts ------------------------------------------
function grating(g) {
  const z = -6.7, xo = A + 1.20, w = .70, e = .27; g.mat(BUFF);
  for (const k of [-1, 1]) {
    const near = y => at(k * y, 1, .02)[0];
    // Frame and slats of one wing; the pipes and the climber pass between them.
    for (const y of [e, w]) bar(g, [near(y), k * y, z], [xo, k * y, z], .055, .012);
    bar(g, [xo, k * e, z], [xo, k * w, z], .055, .012); bar(g, [near(e) + .02, k * e, z], [near(w) + .02, k * w, z], .055, .012);
    for (let i = 1; i < 9; i++) { const y = mix(e, w, i / 9); bar(g, [near(y), k * y, z + .012], [xo, k * y, z + .012], .028, .008); }
    for (let i = 1; i < 4; i++) { const x = mix(A + .1, xo, i / 4); bar(g, [x, k * e, z - .012], [x, k * w, z - .012], .025, .008); }
    // Raking struts from the outer edge down to the shell.
    for (const y of [e, w]) { const f = at(k * y, 1, .012); bar(g, [xo - .03, k * y, z - .03], [f[0], k * y, -7.80], .06, .013, [1, 0, 1]); bar(g, [f[0], k * y, -7.71], [f[0], k * y, -7.93], .09, .014, [0, 1, 0]); }
    // Bracket plate with its two holes, from the hoop out to the whistle.
    const y0 = k * .25, s = at(y0, 1, 0)[0], ring = [[s, -5.60], [A + 1.05, -5.60], [A + 1.05, -5.90], [s, -6.38]], hole = (x, h, r) => Array.from({length: 14}, (_, i) => [x + r * Math.cos(i / 14 * TAU), h + r * Math.sin(i / 14 * TAU)]), holes = [hole(A + .33, -5.90, .155), hole(A + .74, -5.80, .095)];
    for (const [q, n] of [[.006, 1], [-.006, -1]]) sheet(g, ring, {holes, step: 3, stepY: 3, lift: ([x, h]) => [x, y0 + q, h], normal: () => [0, n, 0], uv: v => v, flip: n > 0});
    for (const [q, f] of [[ring, true], [holes[0], false], [holes[1], false]]) g.loft([-.006, .006].map(d => q.map(([x, h]) => [x, y0 + d, h])), {closeU: true, both: true, creaseCol: q === ring ? [0, 1, 2, 3, 4] : []}), void f;
    bar(g, [s, y0, -5.60], [A + 1.05, y0, -5.60], .06, .010, [0, 1, 0]);
    // Curved hand rail from the hoop out and down to the grating.
    const a = at(k * .86, 1, .05), pts = range(0, 1, 9).map(t => [mix(a[0], xo, Math.sin(t * Math.PI / 2)), k * mix(.86, w, t), mix(-5.62, z + .02, 1 - Math.cos(t * Math.PI / 2))]);
    g.tube(pts, .016, 6); g.tube([[xo - .02, k * w, z], [xo - .02, k * w, z + .02]], .02, 6);
    bar(g, [mix(a[0], xo, .62), k * w, z], [mix(a[0], xo, .62), k * (w + .025), -5.83], .035, .010, [1, 0, 0]);
  }
  // Two bars carry the flange of the whistle.
  for (const x of [WHISTLE.off - .115, WHISTLE.off + .115]) bar(g, [A + x, -.262, -5.725 - .03], [A + x, .262, -5.725 - .03], .05, .05);
}
function struts(g, F) {
  g.mat(BUFF);
  for (const d of STRUTS[F.n]) for (const k of [-1, 1]) {
    const f = at(k * .70, 1, .012), h = [A + LADDER.off - .02, k * (LADDER.half + .014), -d];
    bar(g, [f[0], f[1], -d], h, .07, .014);
    bar(g, [at(k * .60, 1, .008)[0], k * .60, -d], [at(k * .84, 1, .008)[0], k * .84, -d], .10, .014);
    if (k > 0) for (const x of [LADDER.off - .05, .84]) bar(g, [A + x, -(x > 1 ? .24 : .43), -d], [A + x, x > 1 ? .24 : .43, -d], .07, .014);
  }
  for (const d of [6.72, ...STRUTS[F.n]]) clamp(g, A + WHISTLE.off, 0, -d, .055, .06);
}

// --- return bends and thin pipes ----------------------------------------------
function bend(g, F, b, far) {
  const t0 = faceAt(b.y, b.side), n = out(t0), along = [-n[1], n[0]], pipes = b.double ? legsOf(b) : [[b.legs / 2, .078, b.crown]], off = pipes[0][1] + (b.double ? .038 : .055);
  g.mat(BUFF);
  for (const [i, [half, r, crown]] of pipes.entries()) {
    const [p, q] = [-1, 1].map(k => skin(round(t0, k * half), off)), m = skin(t0, off), R = half, z = -crown - R;
    // The bend follows the shell: it lies on the curve between its two legs.
    const arc = range(0, Math.PI, far ? 3 : 8).map(a => [...skin(round(t0, -Math.cos(a) * half), off), z + R * Math.sin(a)]);
    g.tube([[p[0], p[1], F.foot(p[0], p[1])], ...arc, [q[0], q[1], F.foot(q[0], q[1])]], r, far ? 3 : 7);
    if (far) continue;
    if (b.double) { for (const e of [p, q]) { const f = F.foot(e[0], e[1]); upright(g, e[0], e[1], [[r + .02, f - .02], [r + .02, f + .03], [r, f + .034]], 8); } }
    else for (const e of [p, q]) { const f = F.foot(e[0], e[1]); upright(g, e[0], e[1], [[r + .055, f - .02], [r + .055, f + .03], [r, f + .034]], 10); upright(g, e[0], e[1], [[r, -crown - 3.0], [r + .04, -crown - 3.0], [r + .04, -crown - 2.962], [r, -crown - 2.962]], 8); }
    // The crown lets its air out through a short stub; a pair has one, on the stout pipe (Rau).
    if (!i) upright(g, m[0], m[1], [[.022, -crown + r - .02], [.022, -crown + r + .13], [.030, -crown + r + .13], [.030, -crown + r + .17], [0, -crown + r + .175]], 8);
  }
  if (far) return;
  const w = pipes[0][0];
  for (const d of b.clamps) {
    // One flat bar behind the legs, a half strap over each.
    const ends = [-1, 1].map(k => skin(round(t0, k * (w + .13)), .035)); for (const [i, k] of [[0, -1], [1, 1]]) { const m = skin(t0, .035); bar(g, [ends[i][0], ends[i][1], -d], [m[0], m[1], -d], .06, .012); bar(g, [ends[i][0], ends[i][1], -d], [...skin(round(t0, k * (w + .13)), 0), -d], .06, .014); }
    for (const [h, r] of pipes.flatMap(([half, r]) => [[-half, r], [half, r]])) { const p = skin(round(t0, h), off); if (b.double) upright(g, p[0], p[1], [[r, -d - .025], [r + .008, -d - .025], [r + .008, -d + .025], [r, -d + .025]], 7); else clamp(g, p[0], p[1], -d, r, .05, along, 7); }
  }
}
function thin(g, F, t, far) {
  const r = .038, p = at(t.y, t.side, .10), low = F.foot(p[0], p[1]); g.mat(BUFF);
  if (far) { g.tube([[...p, low], [...p, -t.head]], r, 3); return; }
  const neck = t.neck ? range(0, Math.PI, 7).map(a => [at(t.y + t.neck * .085 * (1 - Math.cos(a)), t.side, .10), a]).map(([q, a]) => [q[0], q[1], -t.head - .09 + .085 * Math.sin(a)]) : [[...p, -t.head]];
  if (t.neck) { const e = neck.at(-1); neck.push([e[0], e[1], e[2] - .16]); }
  // Those of a pair turn outward together over the last metre.
  const e = t.pair ? at(t.y - .30, t.side, .10) : p, floor = F.foot(e[0], e[1]), foot = t.pair ? range(0, 1, 5).map(k => { const m = k * k * (3 - 2 * k), y = mix(t.y - .30, t.y, m); return [...at(y, t.side, .10), mix(floor + .25, floor + 1.05, k)]; }) : [];
  g.tube([[...e, floor], ...foot, ...range((t.pair ? floor + 1.3 : low + .3), -t.head - .4, 2).map(z => [...p, z]), ...neck], r, 8, {caps: true});
  upright(g, e[0], e[1], [[t.pair ? .055 : .075, floor - .02], [t.pair ? .055 : .075, floor + .025], [r, floor + .028]], 10);
  if (t.pair) { // one collar round both, drawn with the first
    if (t.pair === 1) for (let d = t.head + .9; d < -low - 1.6; d += 2.1) { const q = at(t.y - .066, t.side, .10), w = unit(sub([...q, 0], [...p, 0])), o = [-w[1], w[0]], hull = [...range(-Math.PI / 2, Math.PI / 2, 5).map(a => [q, a]), ...range(Math.PI / 2, 3 * Math.PI / 2, 5).map(a => [p, a])]; g.loft([[-.02, 0], [-.02, .007], [.02, .007], [.02, 0]].map(([z, k]) => hull.map(([c, a]) => [c[0] + (r + k) * (w[0] * Math.cos(a) + o[0] * Math.sin(a)), c[1] + (r + k) * (w[1] * Math.cos(a) + o[1] * Math.sin(a)), z - d])), {closeU: true}); const m = at(t.y - .033, t.side, 0); bar(g, [...m, -d], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -d], .035, .010); }
    return;
  }
  for (let d = t.head + .7; d < -low - .3; d += 2.1) { const s = at(t.y, t.side, 0); clamp(g, p[0], p[1], -d, r, .045, [0, 1], 8); bar(g, [p[0], p[1] + .066, -d], [at(t.y + .066, t.side, 0)[0], p[1] + .066, -d], .045, .010); void s; }
}

// --- rim, hoop, rails -----------------------------------------------------------
function lugs(g) {
  // Eyes under the rim for the painters' blocks, black like the rest.
  g.mat(BLACK);
  for (let i = 0; i < 12; i++) {
    const t = round(0, (i + .5) / 12 * GIRTH), n = out(t), p = skin(t, .052), z = -.15;
    g.at(place(p[0], p[1], z, Math.atan2(n[1], n[0])), () => { g.box([-.05, -.03, .02], [.012, .03, .06]); g.tube(range(0, TAU, 7).map(a => [.004, .030 * Math.sin(a), -.012 + .034 * Math.cos(a)]), .008, 4); g.box([-.016, -.028, -.155], [.024, .028, -.048]); g.tube([[-.02, 0, -.10], [.028, 0, -.10]], .013, 5, {caps: true}); });
  }
}
// The place on the hoop where a guy takes hold: one eye for each.
export function eyeOf(F, guy) {
  const p = F.local(guy.head), t = Math.atan2(p[1] / B, p[0] / A), q = skin(t, .085);
  return {t, p: [q[0], q[1], F.line]};
}
// Angle on the oval of the eye for the signal stay, funnel 1 only: just to
// starboard of the grating. The stay runs to the foremast, z 57.
export const SIGNAL = faceAt(-1.0, 1);
function eyes(g, F) {
  const list = F.guys.map(y => ({...eyeOf(F, y), foot: F.local(y.foot)}));
  if (F.n === 1) { const q = skin(SIGNAL, .085); list.push({t: SIGNAL, p: [q[0], q[1], F.line], foot: F.local([218.866, 0, 57])}); }
  for (const {t, p, foot} of list) {
    const n = out(t), d = unit(sub(foot, p));
    g.mat(BLACK);
    // Eyeplate riveted over the hoop, with its lug.
    g.at(place(...skin(t, 0), F.line, Math.atan2(n[1], n[0])), () => {
      g.box([.004, -.085, -.125], [.016, .085, -.045]); g.box([.004, -.085, .045], [.016, .085, .125]);
      g.box([.030, -.013, -.055], [.118, .013, .055]);
    });
    g.mat(IRON);
    // Shackle: a bow through the eye and its pin; then a long link.
    const s = unit(cross(d, n[2] === undefined ? [n[0], n[1], 0] : n)), o = add(p, mul([n[0], n[1], 0], .0)), bow = range(0, Math.PI, 5).map(a => add(o, add(mul(s, .038 * Math.cos(a)), mul(d, .055 + .085 * Math.sin(a)))));
    g.tube([add(o, mul(s, .038)), ...bow, add(o, mul(s, -.038))], .011, 4); g.tube([add(o, mul(s, .058)), add(o, mul(s, -.058))], .013, 5, {caps: true});
    const u = unit(cross(d, s)), a = add(o, mul(d, .125)), L = .27, w = .030, link = [];
    for (let i = 0; i <= 8; i++) { const q = i / 8 * TAU; link.push(add(a, add(mul(u, w * Math.cos(q)), mul(d, L / 2 + (L / 2 - w) * Math.sign(Math.sin(q) || 0) + w * Math.sin(q))))); }
    g.tube(link, .010, 4);
  }
}
// The ends of the guys. In Stuart the upper ones are far stouter than the wire
// for some .8 m and taper into it: served eye splices. At the deck, from Rau's plate
// of Olympic, sharp to the single turns of rope: an eye, 1.05 m of tackle served
// round and dark, .10 thick, with the bights of its lashing standing off it, then
// the wire turned back on itself, served .064 thick to 2.05 m and lashed again. The
// guys of Titanic end behind the feet of the davits in st0394, too small to read.
export const TACKLE = {thick: [.12, 1.05, .050], served: [1.05, 2.05, .032], bights: [1.12, 1.98], wire: .021};
// The guy that ends on the officers' roof has other gear in st0403 (157 dots to the metre there): the wire, served
// and stouter for its last .4 m, opens round an eye .16 over all with a hole of .10; below it a dark strap,
// .13 broad and .09 at its foot. Its lowest .34 is hidden by the edge of the roof and is inferred.
export const STRAP = {eye: .66, hole: .050, ring: .030, top: [.57, .065], low: [.06, .045], thick: .018, served: .4};
function ends(g, F, near) {
  const {thick, served, bights} = TACKLE;
  for (const y of F.guys) {
    const {p} = eyeOf(F, y), foot = F.local(y.foot), v = sub(foot, p), l = Math.hypot(...v), d = unit(v), at = k => add(p, mul(d, k)), taper = list => { const m = list.at(-1)[0] - list[0][0]; return [list.map(q => at(q[0])), t => list.reduce((b, q) => Math.abs((q[0] - list[0][0]) / m - t) < Math.abs((b[0] - list[0][0]) / m - t) ? q : b)[1]]; };
    g.mat('store/wire-rope'); { const [line, r] = taper([[.33, .030], [.39, .040], [.75, .034], [1.2, .028], [1.5, TACKLE.wire]]); g.tube(line, r, 4); }
    const Z = unit(sub(F.local(add(y.foot, [0, 0, 1])), foot)), side = unit(cross(d, Z)), up = mul(d, -1), off = unit(cross(side, up));
    if (y.roof) {
      const {eye, hole, ring, top, low, thick, served} = STRAP, c = at(l - eye), R = hole + ring / 2, on = t => add(c, add(mul(side, R * Math.sin(t)), mul(up, R * Math.cos(t))));
      g.mat('store/rope-tarred'); g.tube([at(l - eye - R - served), at(l - eye - R - .08), at(l - eye - R)], t => t < .1 ? TACKLE.wire : .026, 5); g.tube(range(0, TAU, near ? 14 : 8).map(on), ring / 2, near ? 5 : 3);
      const M = {X: side, Y: mul(off, -1), Z: up, o: foot, flip: false};
      g.mat(IRON); g.at(M, () => { const loop = ([h, w]) => [[-w, -thick, h], [w, -thick, h], [w, thick, h], [-w, thick, h]]; g.loft([loop(low), loop(top)], {closeU: true, creaseCol: [0, 1, 2, 3]}); g.fill(loop(top), ([a, b]) => [a, b, top[0]], {}); g.fill(loop(low), ([a, b]) => [a, b, low[0]], {flip: true}); });
      const X = unit(sub(side, mul(Z, dot(side, Z)))), Y = cross(Z, X); g.at({X, Y, Z, o: foot, flip: false}, () => { g.box([-.13, -.11, -.004], [.13, .11, .016], {skip: '-z'}); g.box([-.05, -.012, .016], [.05, .012, .10], {skip: '-z'}); });
      continue;
    }
    g.mat('store/rope-tarred');
    { const [a, b, r] = served; g.tube([at(l - b - .06), at(l - b), at(l - a)], t => t < .05 ? TACKLE.wire : r, 4); }
    { const [a, b, r] = thick; g.tube([at(l - b - .10), at(l - b), at(l - a - .06), at(l - a)], t => t < .05 ? served[2] : t > .97 ? r * .6 : r, 5); }
    // Bights of the lashings: loops that stand off to both sides, no two alike.
    for (const [i, h] of bights.entries()) for (const [k, w, q, out] of [[1, .085, .13, .3], [-1, .070, .16, -.2], [1, .055, .09, -.7]].slice(0, near ? 2 - i : 0)) {
      const o = at(l - h), r = i ? served[2] : thick[2], way = unit(add(mul(side, k), mul(off, out)));
      g.tube(range(0, TAU, 5).map(t => add(o, add(mul(way, r * .8 + w * (1 - Math.cos(t))), mul(up, q * Math.sin(t) * (1 - .25 * k))))), .008, 3);
    }
    // The eye in the deck: a plate, its lug, and a shackle up to the tackle.
    g.mat(IRON);
    const X = unit(sub(side, mul(Z, dot(side, Z)))), Y = cross(Z, X);
    g.at({X, Y, Z, o: foot, flip: false}, () => { g.box([-.09, -.13, -.004], [.09, .13, .016], {skip: '-z'}); g.box([-.014, -.045, .016], [.014, .045, .085], {skip: '-z'}); });
    { const e = add(foot, mul(Z, .058)), top = at(l - thick[0]); g.tube([add(e, mul(X, .034)), top, add(e, mul(X, -.034))], .011, 3); g.tube([add(e, mul(X, .05)), add(e, mul(X, -.05))], .012, 3); }
  }
}
// An angle bar round the opening in the roof. On funnel 4 the roofs under it
// lie at two heights, and the bar goes up and down with them.
function foot(g, F) {
  g.mat(BUFF); const N = 45;
  const ring = (k, up) => range(0, 1, N).slice(0, N).map(t => { const p = skin(t * TAU, k), w = F.world([...p, F.foot(p[0], p[1])]); return F.local([w[0], w[1], w[2] + up]); });
  g.loft([ring(.095, -.02), ring(.095, .011), ring(.012, .014), ring(.012, .092), ring(.002, .093)], {closeU: true, creaseRow: [1, 2, 3], uv: (i, j) => [j * .35, i * .05]});
}
function rails(g, F) {
  // Low hand rails along the side, parallel to the roof: F2 to port, F4 both.
  g.mat(BUFF);
  for (const k of F.n === 2 ? [1] : F.n === 4 ? [1, -1] : []) {
    const pts = range(-2.05, 1.3, 8).map(x => { const y = k * B * Math.sqrt(1 - (x / A) ** 2), t = Math.atan2(y / B, x / A), p = skin(t, .075); return [p[0], p[1], F.foot(p[0], p[1]) + 1.05]; });
    g.tube(pts, .016, 6, {caps: true});
    for (const i of [0, 3, 5, 8]) { const p = pts[i], t = Math.atan2(p[1] / B, p[0] / A); g.tube([p, [...skin(t, 0), p[2]]], .012, 5); upright(g, ...skin(t, .008), [[0, p[2] - .03], [.03, p[2] - .03], [.03, p[2] + .03], [0, p[2] + .03]], 6); }
  }
}

// --- inside the mouth -------------------------------------------------------------
export const INNER = {smoke: [A - .67, B - .68], air: .42};
function mouth(g, F, far) {
  const four = F.n === 4, z = -.24;
  if (!four) {
    const [a, b] = INNER.smoke; if (far) return;
    g.mat(SOOT);
    for (let i = 0; i < 22; i++) { const t = (i + .5) / 22 * TAU, p = skin(t, -.008), q = [a * Math.cos(t), b * Math.sin(t)]; bar(g, [p[0], p[1], z], [q[0], q[1], z], .09, .013); }
    for (const x of [-1.55, 0, 1.55]) { const y = b * Math.sqrt(1 - (x / a) ** 2); bar(g, [x, -y, -.32], [x, y, -.32], .20, .016); bar(g, [x, -y, -.22], [x, y, -.22], .09, .014, [1, 0, 0]); }
    return;
  }
  // The galley chimney, held by a ring in a bar across the fore half.
  if (far) return; // the chimney itself is drawn by ship/funnels.mjs: here a second one stood in the very same place
  const x = 1.2, r = .525; g.mat(BLACK);
  const y = B * Math.sqrt(1 - (x / A) ** 2) - .01;
  for (const k of [-1, 1]) { bar(g, [x, k * (r + .07), -.45], [x, k * y, -.45], .14, .016); bar(g, [x, k * (r + .07), -.38], [x, k * y, -.38], .09, .012, [1, 0, 0]); }
  upright(g, x, 0, [[r, -.53], [r + .075, -.53], [r + .075, -.37], [r, -.37]], 24);
  for (let i = 0; i < 13; i++) { const t = -Math.PI / 2 + (i + .5) / 13 * Math.PI, p = skin(t, -.008), q = skin(t, -INNER.air); bar(g, [p[0], p[1], z], [q[0], q[1], z], .09, .013); if (i < 12 && i !== 5 && i !== 6) { const u = skin(t + Math.PI / 13, -INNER.air); bar(g, [q[0], q[1], z], [u[0], u[1], z], .06, .012); } }
  for (let i = 0; i < 12; i++) { const t = Math.PI / 2 + (i + .5) / 12 * Math.PI, p = skin(t, -.008), q = skin(t, -INNER.air); bar(g, [p[0], p[1], z], [q[0], q[1], z], .09, .013); }
  // Ladder on the fore wall, going down into the dark.
  g.mat(IRON); for (const k of [-.2, .2]) bar(g, [at(k, 1, -.16)[0], k, -.5], [at(k, 1, -.16)[0], k, -5], .05, .012, [1, 0, 0]);
  for (let h = -.7; h > -5; h -= .33) g.tube([[A - .165, -.2, h], [A - .165, .2, h]], .010, 4);
}

// Rivet heads near the foot, where a visitor stands: the lowest lap, the
// upright seams under it, and the bolts of the angle bar.
function rivets(g, F) {
  g.mat(BUFF); const R = .0125, up = [0, 0, 1];
  const head = (t, z, k) => { const n = out(t), p = [...skin(t, k), z], s = [-n[1], n[0], 0], c = g.vertex([p[0] + n[0] * .008, p[1] + n[1] * .008, z], [n[0], n[1], 0], [0, 0]), q = [0, .25, .5, .75].map(u => { const a = u * TAU, d = add(mul(s, Math.cos(a)), mul(up, Math.sin(a))); return g.vertex(add(p, mul(d, R)), unit(add(mul(d, .8), [n[0] * .6, n[1] * .6, 0])), [0, 0]); }); q.forEach((a, i) => g.tri(c, a, q[(i + 1) % 4])); };
  const N = Math.round(GIRTH / .10), lap = -LAPS.at(-1);
  for (let i = 0; i < N; i++) head(round(0, (i + .5) / N * GIRTH), lap + .035, .0055);
  for (let i = 0; i < STRAKES; i++) { const t = round(0, ((i + .5) / STRAKES) * GIRTH + .030), p = skin(t), low = F.foot(...p) + .16; for (let z = lap - .10; z > low; z -= .13) head(t, z, .004); }
}
