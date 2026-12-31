// The water gauge of a main boiler: a hollow brass column in front of the uptake,
// joined by copper pipes to the steam space at the crown of the shell and to the
// water low on the end plate; on it the glass with its steam, water and drain
// cocks, three try cocks, and the rods by which the cocks are worked from the
// plates. crew/props/water-gauge.md says how each size is known.
//
// Metres. The origin lies on the face of the boiler's end plate, x out of the
// boiler, y to the right of whoever faces it, z up from half way between the
// steam cock and the water cock: 1.152 above the axis of the boiler. There the
// water stands when it is at its working level.
//
// The Shipbuilder's Fig. 44 gives the heights and the breadths (10.79 mm to a
// pixel of the scan). The cocks are those of the Stokers' Manual of April 1912,
// drawn to `K` metres a pixel of its plate, at which its cocks stand as far apart
// as Fig. 44 has them, and its glass comes out 11/16 in, a maker's size.
import {mix} from '../core.mjs';
import {works} from '../works.mjs';

const PI = Math.PI, TAU = 2 * PI, K = .00056;
export const HALF = .231;               // cocks above and below the middle: Fig. 44, .462 apart
const XC = .92, RC = .042;              // the column stands clear of the uptake (.77) and its hoops (.82)
const TOP = .343, FOOT = -.311;         // its flanges: Fig. 44
const XP = XC + .129, XG = XP + 81 * K; // plugs of the steam and water cocks; the glass
const ARM = 143.5 * K;                  // the arm of a cock points 45 degrees down at rest and 45 up when turned
const DRAIN = -HALF - 147 * K;          // plug of the drain cock, under the glass
const EYE = -1.02, GUIDE = -1.28, UP = 2 * ARM; // where rod and pull meet; the guide; how far a pull goes
const SEEN = .1324, FULL = .14;         // half the glass that is seen; to where it stands in its nuts
const GLASS = .0088, BORE = .0063;      // 11/16 in outside, 3/32 thick
// Over how much the ship's leaning works. The gauge stands .595 from the middle
// of its boiler, and the glass 3.048 + XG from half its length.
export const REACH = {list: .595, trim: 3.048 + XG};
const COCK = {
  steam: {at: [XP, 0, HALF], y: -.077, grip: -.101, say: 'STEAM'},
  water: {at: [XP, 0, -HALF], y: .068, grip: .090, say: 'WATER'},
  drain: {at: [XG, 0, DRAIN], y: -.053, grip: -.031, say: 'DRAIN'},
};
const pinOf = c => [c.at[0] + ARM, c.y, c.at[2] - ARM], eyeOf = c => [c.at[0] + ARM, c.y, EYE];
const TRY = [.12, 0, -.12], TY = .080;  // heights of the try cocks; their plugs beside the column

const quarter = (part, by, more) => ({part, unit: 'degrees', from: 0, to: 90, rest: 0, secs: 1.2, by, ...more});
const linked = Object.keys(COCK);
const W = works({
  parts: {
    ...Object.fromEntries(linked.flatMap(k => [
      [k, {turn: [0, -1, 0], at: COCK[k].at}],
      [k + 'Rod', {rod: [[k, pinOf(COCK[k])], [k + 'Pull', eyeOf(COCK[k])]]}],
      [k + 'Pull', {slide: [0, 0, 1]}],
    ])),
    ...Object.fromEntries(TRY.map((z, i) => [`try${i + 1}`, {turn: [1, 0, 0], at: [XC, TY, z]}])),
    // How the boiler lies, and the water in it as this glass would show it if
    // it had no ends. Not to be seen; they drive what is.
    heel: {turn: [1, 0, 0], at: [0, 0, 0], hidden: true},
    pitch: {turn: [0, 1, 0], at: [0, 0, 0], hidden: true},
    level: {slide: [0, 0, 1], hidden: true, zero: FULL},
    shown: {stretch: [0, 0, 1], at: [XG, 0, -FULL], length: FULL, zero: FULL},
    froth: {stretch: [0, 0, -1], at: [XG, 0, FULL], length: .002, zero: .002},
  },
  driver: quarter('drain', 'the fireman of the watch, from the plates: the glass is blown through'),
  drives: {
    steam: quarter('steam', 'the same: shuts the steam, to prove the water way'),
    water: quarter('water', 'the same: shuts the water, to prove the steam way'),
    try1: quarter('try1', 'a man at the column'), try2: quarter('try2', 'a man at the column'), try3: quarter('try3', 'a man at the column'),
    level: {part: 'level', unit: 'metres', from: -.18, to: .18, rest: 0, secs: 60, by: 'the water in the boiler, over and under its working level', without: ['list', 'trim']},
    list: {part: 'heel', unit: 'degrees', from: -12, to: 12, rest: 0, secs: 60, by: 'the sea. Forward: this side of the boiler goes down', without: ['trim']},
    trim: {part: 'pitch', unit: 'degrees', from: -12, to: 12, rest: 0, secs: 60, by: 'the sea. Forward: this end of the boiler goes down', without: ['list']},
  },
  links: [
    ...linked.map(k => ({name: k + ' rod', rod: [k, k + 'Pull'], pins: [pinOf(COCK[k]), eyeOf(COCK[k])]})),
    // The level lies flat however the boiler leans: at so many metres from its
    // middle it stands higher by that times the angle.
    {name: 'list', rope: ['heel', 'level'], radius: REACH.list, winds: 1},
    {name: 'trim', rope: ['pitch', 'level'], radius: REACH.trim, winds: 1},
    // Above the upper nut and under the lower one it is out of sight.
    {name: 'glass', cam: ['level', 'shown'], law: [[.002, .002], [2 * FULL - .002, 2 * FULL - .002]]},
    // The plug of the drain uncovers its way between 25 and 65 degrees. Then
    // steam and water rush through together, white from top to bottom.
    {name: 'blow', cam: ['drain', 'froth'], law: [[0, .002], [25, .002], [65, 2 * FULL - .002], [90, 2 * FULL - .002]]},
  ],
  ends: {steam: [0, 90], water: [0, 90], drain: [0, 90], steamPull: [0, UP, .001], waterPull: [0, UP, .001], drainPull: [0, UP, .001]},
  touch: linked.flatMap(k => [
    [k, 'frame', 'its plug turns in the body', {at: [COCK[k].at[0], Math.sign(COCK[k].y) * .034, COCK[k].at[2]], r: .022}],
    [k, k + 'Rod', 'the pin in its fork', {at: pinOf(COCK[k]), r: .022, on: k}],
    [k + 'Rod', k + 'Pull', 'the pin in its eye', {at: eyeOf(COCK[k]), r: .022, on: k + 'Pull'}],
    [k + 'Pull', 'frame', 'it slides in the guide', {at: [eyeOf(COCK[k])[0], COCK[k].y, GUIDE], r: .018}],
  ]).concat(TRY.map((z, i) => [`try${i + 1}`, 'frame', 'its plug turns in the body', {at: [XC + .016, TY, z], r: .016}])),
});

// Frames: z along the named way.
const alongX = (x, y = 0, z = 0) => ({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [x, y, z], flip: false});
const alongY = (x, y, z, s = 1) => s > 0 ? {X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [x, y, z], flip: false} : {X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [x, y, z], flip: false};
const upright = (x, y = 0, z = 0) => ({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [x, y, z], flip: false});
const Q = Math.SQRT1_2;
const BRASS = 'store/gunmetal', CAST = 'store/brass-cast', COPPER = 'store/copper-dull', WORN = 'store/steel-worn', IRON = 'store/iron-sooted', ROD = IRON, GRIP = 'store/gunmetal~3';

export default {
  name: 'water-gauge', label: 'Water gauge of a boiler',
  evidence: 'The Shipbuilder 1911, Fig. 44: column, pipes and cocks of every gauge; Stokers’ Manual, Admiralty, April 1912: the cocks in section; J. W. Sothern, Verbal Notes and Sketches, 1916, No. 88: the same column named part by part; Galloways, Manchester, catalogue of 1921: guard, 11/16 in glass; C. Hendrickson and F. Barrett, British inquiry, 4905 and 2009',
  status: 'sister', ship: 'Olympic',
  note: 'Number, places, heights, column and pipes measured in Fig. 44, within about 1 cm. Cocks and handles after the Admiralty’s of April 1912. Inferred: how far the column stands off the uptake, the rods down to the plates, the try cocks, the guard, the run of the drain.',
  mount: 'wall', up: 3.588, budget: 4000, wear: 5, material: BRASS,
  // side: which of the two on a front, as one faces it. pipes: false leaves out
  // all three pipes. guard, trycocks: false leaves them off.
  options: {side: 'left', pipes: true, guard: true, trycocks: true, fine: false, far: false},
  forms: {near: {at: 2.6, with: {fine: true}}, far: {at: 9, with: {far: true}}},
  joints: {steam: [.77, 0, TOP + .42], boiler: [0, 0, -2.058], drain: [.33, 0, -3.62], casing: [.512, 0, GUIDE]},
  look: [XG, 0, -.03],
  works: W,
  photos: [
    {file: 'evidence/magazine/figures/p0236_fig_44.jpg', crop: [250, 2280, 460, 2620], note: 'Fig. 44, Olympic: both gauges of a boiler'},
    {file: 'found/water-gauge/stokers-manual-1912-water-gauge.jpg', note: 'Stokers’ Manual, Admiralty, April 1912'},
    {file: 'found/water-gauge/sothern-verbal-notes-1916-p146.jpg', crop: [380, 180, 1700, 1500], note: 'Sothern 1916, No. 88'},
    {file: 'found/water-gauge/galloways-1921-p24-25.png', note: 'Galloways, Manchester, 1921'},
  ],

  draw(g, p) {
    const w = p.with, n = w.far ? 5 : w.fine ? 15 : 7, s = {right: 1, left: -1}[w.side]; if (!s) throw Error(`side is right or left, not ${w.side}`);
    g.step = 4; fineness = w.fine ? .00075 : .0026;
    column(g, w, n); fitting(g, w, n); glass(g, p, w); if (w.guard) guard(g, w, s);
    if (w.pipes) pipes(g, w, n, s);
    bracket(g, w);
    for (const k of linked) worked(g, p, k, w);
    TRY.forEach((z, i) => tryCock(g, p, i, z, w));
  },
};

// --- small shapes ----------------------------------------------------------------
// Each form has its fineness: what departs less than this from the straight is
// left out of a turned profile, chamfers smaller than twice that off a box. So
// one drawing serves the man at the glass and the row of them from the plates.
let fineness = .0005;
function thin(p, e) { // keeps the ends and whatever stands further than e from the line between them
  if (p.length < 3) return p;
  const [a, b] = [p[0], p.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; let k = 0, most = e;
  p.forEach((q, i) => { const t = Math.min(1, Math.max(0, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / l / l)), d = Math.hypot(q[0] - a[0] - t * (b[0] - a[0]), q[1] - a[1] - t * (b[1] - a[1])); if (i && i < p.length - 1 && d > most) { most = d; k = i; } });
  return k ? [...thin(p.slice(0, k + 1), e).slice(0, -1), ...thin(p.slice(k), e)] : [a, b];
}
function turn(g, profile, n = 16, o) {
  const wide = Math.max(...profile.map(q => q[0])); if (n > 6 && !o?.square) n = Math.max(fineness < .001 ? 8 : 5, Math.round(n * Math.min(1, Math.sqrt(wide / .04))));
  // A flat or slightly domed end is closed with a fan about its middle.
  const p = thin(profile, fineness), ends = []; if (p.length > 2 && !p.at(-1)[0]) { p.pop(); ends.push([p.at(-1), 1]); } if (p.length > 2 && !p[0][0]) { p.shift(); ends.push([p[0], -1]); }
  g.turn(p, n, o); const at = (r, i) => [r * Math.cos(i / n * TAU), r * Math.sin(i / n * TAU)];
  for (const [[r, z], s] of ends) { const v = (x, y) => g.vertex([x, y, z], [0, 0, s], [x, y]), c = v(0, 0), ring = Array.from({length: n}, (_, i) => v(...at(r, i))); ring.forEach((a, i) => { const b = ring[(i + 1) % n]; g.tri(c, ...(s > 0 ? [a, b] : [b, a])); }); }
}
const box = (g, a, b, {bevel = 0, ...o} = {}) => g.box(a, b, {bevel: bevel > fineness * 1.9 ? bevel : 0, ...o});
const hex = (g, r, a, b, c = .0015) => turn(g,r < .012 ? [[r, a], [r, b], [0, b]] : [[r, a], [r, b - c], [r - c * 1.5, b], [0, b]], 6, {crease: 20});
const drum = (g, r, a, b, n, c = .0012) => turn(g,[[r, a], [r, b - c], [r - c, b], [0, b]], n);
const pinned = (g, x, y, z, fine) => fine && g.at(alongY(x, y - .0145, z), () => turn(g,[[0, 0], [.0058, 0], [.0058, .0290], [0, .0290]], 10));
// Two flanges face to face with their bolts, z up from their joint.
function flanges(g, r, t, n, bolts, {far, fine}) {
  if (far) return turn(g,[[.03, -t], [r, -t], [r, t], [.03, t]], n);
  turn(g,[[.03, -t], [r - .002, -t], [r, -t + .002], [r, -.0008], [r - .002, 0], [r, .0008], [r, t - .002], [r - .002, t], [.03, t]], n);
  for (let i = 0; i < bolts; i++) { const a = (i + .5) / bolts * TAU, m = upright(r * .74 * Math.cos(a), r * .74 * Math.sin(a), 0); g.at(m, () => { g.at({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [0, 0, 0], flip: false}, () => hex(g, .0105, t, t + .009)); if (!fine) return; /* seen from below */ hex(g, .0105, t, t + .010); turn(g,[[.0058, t + .010], [.0058, t + .0155], [0, t + .0155]], 6); }); }
}
// A bend through given points, rounded with radius r.
function run(points, r = .08, k = 4) {
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]], l = (p, q) => Math.hypot(...p.map((v, j) => v - q[j])), u = Math.min(r, l(a, b) * .48), v = Math.min(r, l(b, c) * .48), A = a.map((q, j) => mix(b[j], q, u / l(a, b))), C = c.map((q, j) => mix(b[j], q, v / l(b, c)));
    for (let j = 0; j <= k; j++) { const t = k ? j / k : .5; out.push(b.map((q, m) => (1 - t) ** 2 * A[m] + 2 * t * (1 - t) * q + t * t * C[m])); }
  }
  return [...out, points.at(-1)];
}

// --- what stands still --------------------------------------------------------------
function column(g, w, n) {
  g.mat(CAST);
  g.at(upright(XC), () => turn(g,w.far ? [[RC, FOOT], [RC, TOP]] : [[.060, FOOT + .018], [RC + .006, FOOT + .024], [RC, FOOT + .036], [RC, -HALF - .040], [RC + .004, -HALF - .034], [RC + .004, -HALF + .034], [RC, -HALF + .040], [RC, HALF - .040], [RC + .004, HALF - .034], [RC + .004, HALF + .034], [RC, HALF + .040], [RC, TOP - .036], [RC + .006, TOP - .024], [.060, TOP - .018]], n));
  g.mat(BRASS);
  for (const z of [TOP, FOOT]) g.at(upright(XC, 0, z), () => flanges(g, .080, .018, n, 6, w));
  // A boss for each cock, with the flange of the cock against its own.
  for (const z of [HALF, -HALF]) g.at(alongX(XC, 0, z), () => { if (!w.far) turn(g,[[.032, .030], [.030, .036], [.030, .042], [.040, .046]], n); g.at(upright(0, 0, .060), () => w.far ? turn(g,[[0, -.014], [.060, -.014], [.060, .022], [0, .022]], 5) : flangesOf(g, n, w)); });
}
function flangesOf(g, n, {fine}) {
  turn(g,[[.032, -.016], [.058, -.016], [.060, -.014], [.060, -.0008], [.058, 0], [.060, .0008], [.060, .020], [.058, .022], [.026, .022]], fine ? 18 : n);
  for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU, c = .0428 * Math.cos(a), s = .0428 * Math.sin(a); g.at(upright(c, s, .022), () => { hex(g, .0115, 0, .011); if (fine) turn(g,[[.0062, .011], [.0062, .016], [0, .0175]], 6); }); if (fine) g.at({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [c, s, -.016], flip: false}, () => hex(g, .0115, 0, .010)); }
}

// The bodies of the three cocks, as the Admiralty's plate has them.
function fitting(g, w, n) {
  const {far, fine} = w; g.mat(BRASS);
  for (const s of [1, -1]) {
    const z = s * HALF, b = .0252;
    if (far) { box(g,[1.0, -b, z - b], [XG + .045, b, z + b], {skip: '-x'}); g.at(upright(XG), () => turn(g,[[.024, z - s * b], [.024, z - s * .095]].sort((p, q) => p[1] - q[1]), 5)); continue; }
    // Shank from the flange through the plug to the block over the glass.
    g.at(alongX(1.0, 0, z), () => turn(g,[[.030, .001], [.0265, .006], [.0255, .014], [.0255, XG - 1.0 - .020]], n));
    box(g,[XG - .024, -b, z - b], [XG + .024, b, z + b], {bevel: .003});
    // Plugs with square or six-sided heads for the wire that clears the way.
    g.at(alongX(XG + .0235, 0, z), () => { drum(g, .0185, 0, .005, n); hex(g, .0165, .005, .023); });
    if (s > 0) g.at(upright(XG, 0, z), () => { drum(g, .0215, b - .001, b + .006, n); hex(g, .0190, b + .006, b + .0225); });
    // Glands of the plug: a hexagon to either side.
    for (const q of [1, -1]) g.at(alongY(XP, q * .022, z, q), () => hex(g, .0260, 0, .0125, .002));
    g.at(alongY(XP, s * .033, z, s), () => { drum(g, .0145, 0, .006, n); if (fine) drum(g, .006, .006, .011, 8); });
    // Threaded neck, packing nut and gland round the glass.
    const F = s > 0 ? {X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [XG, 0, z], flip: false} : upright(XG, 0, z);
    g.at(F, () => {
      turn(g,fine ? [[.0190, b - .002], [.0190, b + .001], ...[0, 1, 2].flatMap(i => [[.0174, b + .0025 + i * .0036], [.0194, b + .0043 + i * .0036]]), [.0174, b + .0135]] : [[.0188, b - .002], [.0188, b + .012]], n);
      turn(g,[[.0200, .0360], [.0262, .0360], [.0262, .0650], [.0250, .0665]], n); turn(g,[[.0250, .0665], [.0283, .0680], [.0283, .0820], [.0262, .0850], [.0150, .0850]], 6, {crease: 20});
      turn(g,[[.0145, .085], [.0145, .0905], [.0190, .0915], [.0190, .0970], [.0176, .0986], [GLASS + .0004, .0986]], n);
    });
  }
  // The drain cock hangs under the water cock.
  g.at(upright(XG, 0, DRAIN), () => {
    const u = -HALF - .0252 - DRAIN;
    if (far) return turn(g,[[.013, -.090], [.026, -.05], [.026, u]], 5);
    turn(g,[[.0095, -.0875], [.0110, -.0865], [.0110, -.0690]], n); g.at(upright(0, 0, -.0700), () => hex(g, .0205, 0, .0245, .002));
    turn(g,[[.0185, -.0460], [.0200, -.0420], [.0250, -.0230], [.0262, -.008], [.0262, .012], [.0225, .026], [.0185, .034], [.0185, u - .010], [.0225, u - .008], [.0225, u + .001]], n);
    for (const q of [1, -1]) g.at(alongY(0, q * .020, 0, q), () => hex(g, .0240, 0, .0125, .002));
    g.at(alongY(0, .0315, 0), () => drum(g, .0145, 0, .006, n));
  });
}

function glass(g, p, {far, fine}) {
  const n = far ? 4 : fine ? 32 : 12, L = far ? SEEN : FULL + .008;
  // The water stands inside; with its flat top it is a closed body.
  p.move('shown', () => { g.mat('store/glass-smooth'); g.at(upright(XG, 0, -FULL), () => turn(g,far ? [[BORE, 0], [BORE, FULL], [0, FULL]] : [[0, 0], [BORE - .0002, 0], [BORE - .0002, FULL], [0, FULL]], n, {crease: 30})); });
  p.move('froth', () => { g.mat('store/glass-obscured'); g.at(upright(XG, 0, FULL - .002), () => turn(g,[[0, 0], [BORE, 0], [BORE, .002], [0, .002]], far ? 4 : fine ? 16 : 8, {crease: 30})); });
  g.mat('store/glass-blown'); g.at(upright(XG), () => { turn(g,[[GLASS, -L], [GLASS, L]], n); if (!far) turn(g,[[BORE, L], [BORE, -L]], n); });
}

// The guard of Galloways' Fig. 25: a half round of cast metal with a pane of
// thick glass to each side of a bar, hung on two clips round the necks. The
// clips let it be set at any angle: it is turned so that the man who stands
// before the middle of the front looks through a pane, not at the bar.
function guard(g, {far, fine}, s) {
  const set = s * .62, R = .048, r = .0445, H = .128, c = Math.cos(set), q = Math.sin(set), F = {X: [c, q, 0], Y: [-q, c, 0], Z: [0, 0, 1], o: [XG, 0, 0], flip: false};
  g.mat(GRIP);
  g.at(F, () => {
    const at = (R, a, z) => [R * Math.cos(a), R * Math.sin(a), z], band = (a0, a1, z0, z1, k) => {
      const t = i => mix(a0, a1, i / k), row = (R, z) => Array.from({length: k + 1}, (_, i) => at(R, t(i), z));
      g.loft([row(R, z0), row(R, z1)], {}); if (!far) { g.loft([row(r, z0), row(r, z1)], {flip: true}); g.loft([row(R, z1), row(r, z1)]); g.loft([row(r, z0), row(R, z0)]); }
      if (!far) for (const [i, f] of [[0, false], [k, true]]) g.loft([[at(R, t(i), z0), at(r, t(i), z0)], [at(R, t(i), z1), at(r, t(i), z1)]], {flip: f});
    };
    const A = 1.72, B = .27, C = 1.42, k = fine ? 18 : far ? 4 : 9;
    for (const e of [1, -1]) band(-A, A, e > 0 ? H - .017 : -H, e > 0 ? H : -H + .017, k);
    band(-B, B, -H + .017, H - .017, fine ? 6 : 2); for (const e of [1, -1]) band(e > 0 ? C : -A, e > 0 ? A : -C, -H + .017, H - .017, fine ? 4 : 1);
    if (far) return;
    // The ends of the openings are round.
    if (fine) for (const e of [1, -1]) for (const m of [1, -1]) for (const [a, d] of [[B, 1], [C, -1]]) {
      const w = (C - B) / 2, corner = i => { const t = i / 6 * PI / 2; return at(R - .0002, e * (a + d * w * (1 - Math.sin(t))), m * (H - .017)); };
      g.loft([Array.from({length: 7}, (_, i) => corner(i)), Array.from({length: 7}, (_, i) => { const t = i / 6 * PI / 2; return at(R - .0002, e * (a + d * w * (1 - Math.sin(t))), m * (H - .017 - .022 * Math.sin(t) ** 3)); })], {both: true});
    }
    // Panes of toughened glass: they meet behind the bar.
    g.mat('store/glass-clear'); const front = [.040, 0], side = e => [.004, e * .0435];
    for (const e of [1, -1]) { const a = side(e), d = [front[0] - a[0], front[1] - a[1]]; g.quad([a[0], a[1], -H + .010], [d[0], d[1], 0], [0, 0, 2 * H - .020], {back: e > 0, step: .5}); }
    // Its two clips and the pins it hangs on.
    g.mat(BRASS); for (const e of [1, -1]) { const z = e * (HALF - .0312); g.at(upright(0, 0, z), () => turn(g,[[.0195, -.0045], [.0250, -.0045], [.0250, .0045], [.0195, .0045]], fine ? 16 : 7)); box(g,[-.014, .022, z - .0045], [.002, .046, z + .0045], {bevel: .001}); g.tube([[-.006, .040, e * (H - .004)], [-.006, .040, e * (HALF - .018)]], .0055, fine ? 7 : 4); if (fine) { box(g,[-.012, -.034, z - .0045], [-.004, -.023, z + .0045], {bevel: .001}); g.tube([[-.018, -.029, z], [.002, -.029, z]], .0025, 6, {caps: true}); } }
  });
}

function pipes(g, w, n, s) {
  const {far, fine} = w, k = far ? 1 : fine ? 3 : 2, m = far ? 5 : fine ? 12 : 7, in_ = -s;
  g.mat(COPPER);
  // Steam, from the crown of the shell: it goes in through the uptake casing.
  g.tube(run([[XC, 0, TOP + .017], [XC, 0, TOP + .42], [.765, 0, TOP + .42]], .10, k), .0275, m);
  // Water, down before the smokebox and in under it to the cock on the end plate.
  g.tube(run([[XC, 0, FOOT - .017], [XC, 0, -.47], [.60, 0, -1.36], [.585, 0, -1.77], [.42, in_ * .060, -1.925], [.165, in_ * .135, -1.962]], .11, k), .0290, m);
  // The drain ends under the plates.
  g.tube(run([[XG, 0, DRAIN - .086], [XG, 0, -.47], [.995, .045, -.56], [.665, .058, -1.36], [.655, .058, -1.86], [.33, .020, -2.08], [.33, 0, -3.62]], .07, fine ? 2 : 1), .0075, far ? 3 : fine ? 7 : 3);
  if (!far) {
    g.at(alongX(.770, 0, TOP + .42), () => { g.mat(IRON); drum(g, .062, 0, .012, n); g.mat(BRASS); turn(g,[[.036, .012], [.036, .030], [.029, .032]], 6, {crease: 20}); });
    // Necks brazed to the flanges.
    g.mat(BRASS); g.at(upright(XC, 0, TOP + .018), () => turn(g,[[.040, 0], [.033, .006], [.032, .022], [.0277, .024]], n)); g.at(upright(XC, 0, FOOT - .018), () => turn(g,[[.0292, -.024], [.033, -.022], [.034, -.006], [.040, 0]], n));
  }
  // The cock on the end plate: Fig. 44 for its place and the flange on the slant.
  const y = in_ * .185, z = -2.058; g.mat(BRASS);
  g.at(alongX(0, y, z), () => {
    if (far) return turn(g,[[.085, .001], [.085, .02], [.045, .02], [.045, .15], [0, .15]], 5);
    turn(g,[[.085, .0005], [.085, .018], [.083, .020], [.052, .020], [.046, .028], [.046, .104], [.044, .108]], n); if (fine) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.at(upright(.067 * Math.cos(a), .067 * Math.sin(a), .020), () => hex(g, .0125, 0, .013)); }
    hex(g, .050, .108, .140, .003); turn(g,[[.024, .140], [.022, .152], [.013, .153]], n); g.at(upright(0, 0, .150), () => turn(g,[[.011, 0], [.011, .030], [.009, .032], [0, .032]], 4, {square: true, crease: 20}));
  });
  // Its branch turns outward to meet the pipe: x, then y and z on the slant.
  const a = [.066, y, z], b = [.110, in_ * .150, -1.993], c = [.165, in_ * .135, -1.962]; g.tube([a, b, c], .034, far ? 5 : n);
  if (!far) { const d = c.map((v, i) => [.42, in_ * .060, -1.925][i] - v), l = Math.hypot(...d), Z = d.map(v => v / l), X = [Z[2] / Math.hypot(Z[0], Z[2]), 0, -Z[0] / Math.hypot(Z[0], Z[2])], Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]]; g.at({X, Y, Z, o: c, flip: false}, () => flanges(g, .062, .013, n, fine ? 6 : 4, w)); }
  // A strap holds the pipe to the smokebox.
  if (!far) { g.mat(IRON); box(g,[.505, -.050, -1.480], [.512, .050, -1.440], {bevel: .001}); box(g,[.560, -.034, -1.480], [.632, -.0292, -1.440], {bevel: .001}); box(g,[.560, .0292, -1.480], [.632, .034, -1.440], {bevel: .001}); box(g,[.627, -.034, -1.480], [.632, .034, -1.440], {bevel: .001}); box(g,[.508, -.034, -1.480], [.562, -.0292, -1.440], {}); box(g,[.508, .0292, -1.480], [.562, .034, -1.440], {}); }
}

// What guides the pulls: a flat bar out from the smokebox, a plate across.
function bracket(g, {far, fine}) {
  const x0 = .505, x1 = 1.200, t = .005; g.mat(IRON);
  if (far) return box(g,[x0, -.100, GUIDE - t], [x1, -.088, GUIDE + .03], {});
  for (const y of [-.103, .094]) { box(g,[x0, y, GUIDE - .030], [x1, y + .009, GUIDE], {bevel: .0015}); box(g,[x0 - .003, y - .022, GUIDE - .055], [x0 + .007, y + .031, GUIDE + .025], {bevel: .0015}); for (const z of [-.040, .012]) g.at(alongX(x0 + .007, y + .0045 + (z > 0 ? .012 : 0), GUIDE + z), () => turn(g,[[.011, 0], [.009, .005], [0, .0075]], fine ? 12 : 6, {crease: 90})); }
  box(g,[1.092, -.103, GUIDE], [x1, .103, GUIDE + .008], {bevel: .001});
  for (const k of linked) { const e = eyeOf(COCK[k]); g.at(upright(e[0], e[1], GUIDE + .008), () => turn(g,[[.0135, 0], [.0125, .010], [.0085, .011]], fine ? 16 : 7)); g.at({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [e[0], e[1], GUIDE], flip: false}, () => turn(g,[[.0125, 0], [.0115, .006], [.0085, .007]], fine ? 16 : 7)); }
}

// --- what is worked --------------------------------------------------------------------
// One cock with its handle, its rod and the pull: the handle hangs down, as all do
// in work, and beside it an arm stands out at 45 degrees with a fork for the rod.
// So a quarter turn carries the pin straight up, as far under the plug as over it.
function worked(g, p, k, {far, fine}) {
  const c = COCK[k], s = Math.sign(c.y), [x, , z] = c.at, n = fine ? 12 : 6, pin = pinOf(c), eye = eyeOf(c);
  p.move(k, () => {
    if (far) { g.mat(GRIP); g.tube([[x, c.grip, z], [x, c.grip, z - .175]], .009, 3); g.tube([[x, c.y, z], pin], .009, 3); return; }
    const base = k === 'drain' ? .0325 : .0345; g.mat(BRASS);
    // Boss on the square of the plug, washer, nut and the end of the plug.
    const y0 = base + .001, y1 = Math.abs(c.y) + .010; g.at(alongY(x, 0, z, s), () => { turn(g,[[.0125, y0], [.0125, y0 + .008], [.0170, y0 + .012], [.0170, y1], [.0155, y1 + .0015], [0, y1 + .0015]], n); hex(g, .0105, y1, y1 + .0125); if (fine) turn(g,[[.0052, y1 + .0125], [.0052, y1 + .0195], [0, y1 + .0195]], 6); });
    // The arm and its fork, in its own frame: X along it.
    g.at({X: [Q, 0, -Q], Y: [0, 1, 0], Z: [Q, 0, Q], o: [x, c.y, z], flip: false}, () => {
      const L = ARM / Q, e = L - .032; g.loft([[.012, .0075, .0095], [e, .0070, .0080]].map(([u, a, b]) => [[u, -a, -b], [u, a, -b], [u, a, b], [u, -a, b], [u, -a, -b]]), {creaseCol: [1, 2, 3]}); box(g,[e - .004, -.0120, -.0095], [e + .006, .0120, .0095], {bevel: .001});
      for (const q of [1, -1]) { const a = q > 0 ? .0072 : -.0120, b = a + .0048; box(g,[e, a, -.0095], [L, b, .0095], {}); if (fine) g.at(alongY(L, a, 0), () => turn(g,[[0, 0], [.0095, 0], [.0095, .0048], [0, .0048]], n)); }
      g.mat(WORN); pinned(g, L, 0, 0, fine);
    });
    // The handle, cranked to its own plane; worn smooth by gloves.
    g.mat(BRASS); g.tube(run([[x, c.y, z - .008], [x, c.y, z - .045], [x, c.grip, z - .068], [x, c.grip, z - .086]], .02, fine ? 2 : 1), .0072, fine ? 10 : 5);
    g.at({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [x, c.grip, z], flip: false}, () => { if (fine) turn(g,[[.007, .080], [.0150, .0815], [.0150, .0875], [.0095, .0885]], n); g.mat(GRIP); turn(g,[[.0090, .088], [.0098, .110], [.0114, .160], [.0108, .170], [.0070, .1745], [0, .1755]], n); });
  });
  p.move(k + 'Rod', () => {
    g.mat(ROD); if (far) return g.tube([pin, eye], .006, 3);
    g.tube([[pin[0], pin[1], pin[2] - .008], [eye[0], eye[1], eye[2] + .008]], .0058, n); if (fine) for (const e of [pin, eye]) g.at(alongY(e[0], e[1] - .0055, e[2]), () => turn(g,[[.0044, 0], [.0098, 0], [.0098, .011], [.0044, .011]], n));
    // A turnbuckle, so that the handle can be set: right and left thread.
    g.mat(WORN); g.at(upright(pin[0], pin[1], mix(pin[2], eye[2], .42)), () => { turn(g,fine ? [[.0058, -.053], [.0088, -.053], [.0088, -.046], [.0098, -.045], [.0098, .045], [.0088, .046], [.0088, .053], [.0058, .053]] : [[.0058, -.053], [.0098, -.053], [.0098, .053], [.0058, .053]], 6, {crease: 20}); });
  });
  p.move(k + 'Pull', () => {
    const low = k === 'drain' ? -1.70 : -1.56, r = .034; g.mat(ROD);
    if (far) return g.tube([eye, [eye[0], eye[1], low - .07]], .007, 3);
    box(g,[eye[0] - .0085, eye[1] - .0120, eye[2] - .032], [eye[0] + .0085, eye[1] + .0120, eye[2] - .020], {}); for (const q of fine ? [1, -1] : [c.y]) box(g,[eye[0] - .0085, eye[1] + (q > 0 ? .0072 : -.0120), eye[2] - .024], [eye[0] + .0085, eye[1] + (q > 0 ? .0120 : -.0072), eye[2] + .009], {bevel: .001});
    g.tube([[eye[0], eye[1], eye[2] - .030], [eye[0], eye[1], low + .004]], .0070, n);
    g.mat(WORN); pinned(g, ...eye, fine);
    // The ring for the hand, bright where it is held.
    const N = fine ? 16 : 8; g.tube(Array.from({length: N + 1}, (_, i) => { const t = i / N * TAU; return [eye[0] + r * Math.sin(t), eye[1], low - r + r * Math.cos(t)]; }), .0065, fine ? 6 : 3);
  });
}

function tryCock(g, p, i, z, {far, fine, trycocks}) {
  const n = fine ? 11 : 5;
  if (!trycocks) return p.move(`try${i + 1}`, () => { g.mat(CAST); g.quad([XC, -.002, z], [0, .004, 0], [0, 0, .004]); });
  if (!far) {
    g.mat(BRASS); g.at(alongY(XC, 0, z), () => { turn(g,[[.022, RC - .006], [.018, RC + .003]], n); hex(g, .0175, RC + .003, RC + .013); turn(g,[[.0105, RC + .013], [.0105, TY - .012], [.0140, TY - .008], [.0140, TY + .008], [.0095, TY + .012], [.0095, TY + .026], [.0120, TY + .027], [.0120, TY + .033], [0, TY + .034]], n); });
    g.tube([[XC, TY + .021, z], [XC, TY + .021, z - .036]], .0062, fine ? 9 : 4, {caps: true});
    if (fine) g.at(alongX(XC - .018, TY, z), () => turn(g,[[0, 0], [.009, 0], [.0125, .004], [.0125, .032], [.011, .034], [.006, .034]], n));
  }
  p.move(`try${i + 1}`, () => {
    g.mat(GRIP); if (far) return g.tube([[XC, .03, z], [XC, .105, z]], .012, 3);
    g.at(alongX(XC + .0165, TY, z), () => { drum(g, .0085, 0, .010, n); if (fine) hex(g, .0068, .010, .015); });
    g.tube(run([[XC + .0215, TY, z - .005], [XC + .0215, TY, z - .022], [XC + .032, TY, z - .036], [XC + .032, TY, z - .072]], .012, fine ? 2 : 0), t => .0045 + .0022 * t, fine ? 7 : 4, {caps: true});
  });
}
