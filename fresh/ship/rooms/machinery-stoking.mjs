// Kilroy's stoking gear: two regulators in the engine room, and one duplex
// indicator in each of the eleven stokeholds.
//
// How many, and where. The sources do not agree:
// - The Shipbuilder 1911, p. 64: "Five indicators are provided in each stokehold,
//   one for each boiler".
// - Thomas Andrews' notebook: "2 regulators in Engine Room, and 11 Duplex
//   Indicators 1 in each stokehold".
// - The sale of Olympic, 1935, lot 4413: "Eleven stoking indicators, eleven ditto
//   for stokehole telegraphs".
// - The one raised from the wreck is a duplex; a photograph of a stokehold of
//   Olympic shows one duplex in the middle.
// All in L. O. Fredriksen, Kilroy's Stoking Indicator, p. 33 (titanic-references,
// found/boiler-room-telegraph). The builder's own list, what was sold off the sister
// and what lay at the wreck agree with one another and with the makers' rule for the
// duplex, one to a stokehold; the magazine stands alone. Decided by the lead.
//
// Where it hangs, the makers' instructions (the same work, p. 21): "as near the
// centre as possible of each stokehold", on the bulkhead or a bunker casing, its
// centre 7 to 9 feet over the plates, on a bracket of mild steel plate where there
// is no room; well lighted by a stokehold lamp near it.
// The numbers 1 to 3 in turn: suggested by the exhibitors of the raised one. Inferred.
import {place} from '../core.mjs';
import {PI, TAU, FIG, aim, bracket, drum, pipe} from './machinery-kit.mjs';
import {lineOf} from '../networks.mjs';
import {write} from './machinery-fittings.mjs';

export const FOOT = .3048, LOW = 7 * FOOT, HIGH = 9 * FOOT, UP = 2.35; // the height chosen for all: under the lamp over it, over a man's head
// Outline of the makers' Fig. 10: 18 1/2 in high, 15 5/8 out from the wall, 7 thick.
// Origin: on the wall, behind the middle of the drum. x out of the wall, z up.
export const DUPLEX = {out: .397, high: .470, thick: .178, R: .188, at: .209, window: -.094, foot: -.282};

export function duplex(s) {
  const {R, at, thick, window: W, foot} = DUPLEX, H = thick / 2, face = H - .006;
  for (let n = 1; n <= 3; n++) s.kind(`machinery/kilroy-duplex-${n}`, {
    evidence: `${FIG(70)}: the indicator as the makers photographed it, a drum with two faces, slots round it and a foot to the wall; its outline with dimensions: Evershed and Vignoles, Fig. 10 (IET Archives, in L. O. Fredriksen, Kilroy’s Stoking Indicator, p. 24)`,
    status: 'maker', material: 'machCast', label: 'Stoking indicator, duplex',
    note: 'One to a stokehold, eleven in all: Andrews’ notebook, the sale of Olympic in 1935, and the duplex raised from the wreck, against The Shipbuilder, which says five. The earlier pattern with one gong within (Fredriksen, pp. 5 and 32). The numbers 1 to 3, the shade of grey, the slots out of sight and the size of the foot are inferred',
  }, g => {
    // The drum lies across: its two covers look to port and to starboard.
    g.at(aim([at, 0, 0], [0, 1, 0]), () => {
      g.turn([[0, -face], [.150, -face], [.153, -H], [R - .002, -H], [R, -H + .003], [R, -.067], [.177, -.064], [.177, .064], [R, .067], [R, H - .003], [R - .002, H], [.153, H], [.150, face], [0, face]], 40);
    });
    // Slots that let the gong out, in pairs beside the two rims, on the side away from
    // the wall and under it. The angle is from the wall's normal, up.
    g.mat('soot'); for (const a of [8, -40, -75]) for (const q of [-1, 1]) { const t = a / 180 * PI, c = Math.cos(t), d = Math.sin(t), r = .1776, half = .021; g.quad([at + r * c + half * d, q * .040 - .009, r * d - half * c], [0, .018, 0], [-2 * half * d, 0, 2 * half * c], {step: 1}); }
    // The foot: a rib down the wall, a lug at its head and two below, and the casting
    // under the drum into which the cable comes.
    g.mat('machCast'); g.box([0, -.020, foot], [.030, .020, .186], {bevel: .004}); g.box([0, -.058, -.190], [.070, .058, .105], {bevel: .010}); g.box([.004, -.046, foot], [.112, .046, -.150], {bevel: .012});
    for (const [y, z] of [[0, .171], [-.088, -.210], [.088, -.210]]) { g.mat('machCast'); g.at(aim([0, y, z], [1, 0, 0]), () => g.turn([[.024, 0], [.024, y ? .024 : .034], [.021, y ? .027 : .037], [0, y ? .027 : .037]], 14)); if (y) g.box([0, Math.min(y, 0), z - .014], [.020, Math.max(y, 0), z + .014], {}); g.mat('machSteel'); g.at(aim([y ? .027 : .037, y, z], [1, 0, 0]), () => drum(g, .012, 0, .009, 6)); }
    for (const q of [-1, 1]) g.at(place(at, q * face, 0, q * PI / 2), () => {
      // From here local x looks out of the cover, y to the right of a man who reads it.
      g.mat('brass'); for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; g.at(aim([.006, .170 * Math.sin(t), .170 * Math.cos(t)], [1, 0, 0]), () => drum(g, .006, 0, .002, 8)); }
      // Letters cast on, dark on the pale cover.
      g.mat('soot'); const on = (base, r) => (u, v) => { const a = u / r; return [(r + v) * Math.sin(a), base - r + (r + v) * Math.cos(a)]; };
      write(g, 'FIRE', 0, 0, .038, .0015, {weight: .17, gap: .34, at: on(.092, .24)}); write(g, 'FURNACE', 0, 0, .036, .0015, {weight: .17, gap: .30, at: on(.036, .193)});
      write(g, 'No', 0, -.018, .034, .0015, {weight: .17});
      // The window: a black ring, the disc behind its glass, one figure.
      g.at(aim([0, 0, W], [1, 0, 0]), () => { g.mat('machGloss'); g.turn([[.061, 0], [.061, .009], [.056, .013], [.047, .013], [.043, .002]], 28); }); g.mat('store/gloss-white'); g.at(aim([.002, 0, W], [1, 0, 0]), () => g.turn([[.0435, 0], [0, .0002]], 24)); g.mat('soot'); write(g, String(n), 0, W - .027, .054, .0028, {weight: .17});
    });
    // Gland under the casting, and the cable in its tube up the wall.
    g.mat('brass'); g.at(place(.060, 0, foot - .034), () => g.turn([[.009, 0], [.017, .003], [.017, .016], [.012, .018], [.012, .036]], 8));
    g.mat('machPlate'); pipe(g, [[.060, 0, foot - .02], [.060, 0, foot - .075], [.014, 0, foot - .095], [.014, .125, foot - .095], [.014, .125, .40]], .010, {seg: 6});
  });
}
// The two regulators, on the engine-room side of bulkhead K, whose face is at x, over the
// plates at `floor`. Place inferred from the makers' rule: "in the engine rooms", covers
// and glands within reach, "not subjected either to excessive heat or vibration". K is
// before the men at the starting platform; to port, two metres from the feed heater,
// and off the engines' seats. The makers want the main switch and its fuses near them:
// one watertight box for both, its form inferred. Its cable goes through K to the stokeholds.
export const REGULATORS = [2.25, 2.80];
export function regulators(g, x, floor) {
  const z = floor + 1.52, [near, far] = REGULATORS, Y = 2.525, Z = z + 1.32, W = .13, X = x - .055;
  for (const y of REGULATORS) g.put('machinery/regulator', x, y, z, PI);
  // Two tubes from each: those of the far one straight up into the box, the others round to its side.
  g.mat('machPlate'); for (const k of [.165, .195]) { const p = far - k, q = near - k; g.tube([[x - .012, p, z + .41], [x - .012, p, Z - .32], [X, p, Z - .25], [X, p, Z - .15]], .009, 6); const h = Z + (k - .18) * 3; pipe(g, [[x - .012, q, z + .41], [x - .012, q, Z - .32], [X, q, Z - .25], [X, q, h], [X, Y - W + .01, h]], .009, {seg: 6}); }
  g.mat('machCast'); g.box([x - .110, Y - W, Z - .16], [x - .010, Y + W, Z + .16], {bevel: .008}); g.box([x - .124, Y - W + .008, Z - .152], [x - .110, Y + W - .008, Z + .152], {bevel: .004}); g.box([x - .012, Y - W - .02, Z - .10], [x, Y + W + .02, Z - .05], {}); g.box([x - .012, Y - W - .02, Z + .05], [x, Y + W + .02, Z + .10], {});
  g.mat('brass'); for (const u of [-1, 1]) for (const v of [-1, 1]) g.at(aim([x - .124, Y + u * .108, Z + v * .138], [-1, 0, 0]), () => drum(g, .007, 0, .004, 8)); g.at(aim([x - .124, Y, Z - .02], [-1, 0, 0]), () => g.turn([[.022, 0], [.022, .012], [.012, .016], [.012, .034], [0, .036]], 14)); g.box([x - .166, Y - .006, Z - .045], [x - .150, Y + .006, Z + .025], {bevel: .002});
  // From the box to the line of the stokehold telegraphs. It once went through bulkhead K to nothing.
  g.mat('machPlate'); const lead = lineOf('signal/stokehold/regulators').line, main = lineOf('signal/stokehold/main'); g.tube(lead, .012, 7, {caps: true});
  // Its clips: a saddle round the tube and a foot to what bears it, the plates of the upper
  // gallery (z 10.07), the plate of the casing (x - .12) and below it K.
  const clip = ([a, b, c], up) => { const s = .019, f = .034; if (up) { g.box([a - .014, b - s, c - s], [a + .014, b + s, 10.066], {}); g.box([a - .014, b - f, 10.060], [a + .014, b + f, 10.068], {}); } else { const wall = c > 8.33 ? x - .12 : x; g.box([a - s, b - (c === 8.7 ? .014 : s), c - (c === 8.7 ? s : .014)], [wall, b + (c === 8.7 ? .014 : s), c + (c === 8.7 ? s : .014)], {}); g.box([wall - .008, b - f, c - f], [wall, b + f, c + f], {}); } };
  for (const a of [99.62, 100.22, 100.82, 101.09]) clip([a, .8, 10.0], true);
  for (const c of [9.72, 9.28, 8.95]) clip([102.195, .8, c]); for (const b of [1.05, 1.55, 2.05, 2.36]) clip([102.195, b, 8.7]); for (const c of [7.85, 7.35, 6.85]) clip([102.328, Y, c]);
  // That line itself, from where the lead leaves it up to E and to its gland in K. Its board below is not drawn.
  const up = main.line.findIndex(p => p[2] > lead[0][2]), k = main.line.findIndex((p, i) => i > up && p[0] > x); g.tube([lead[0], ...main.line.slice(up, k), [102.41, main.line[k][1], main.line[k][2]]], main.sec.d / 2, 8, {caps: true});
  bracket(g, x, Y - .19, z + .92, PI, 3);
}
// Hangs the indicator of a stokehold on the plate at x, whose face looks to f (1 forward,
// -1 aft), `up` over the floor. `off`: held that far from the plate by the makers' bracket,
// where the gear of a watertight door leaves no room at the middle. `to`: where its tube ends.
export function hang(g, [x, y, z], f, no, {off = 0, to = z + .4} = {}) {
  const t = f > 0 ? 0 : PI, X = x + f * off;
  g.put(`machinery/kilroy-duplex-${no}`, X, y, z, t);
  if (off) g.at(place(x, y, z, t), () => {
    // Two cheeks of plate from the bunker, flanged at the foot, with a face plate
    // parallel to it: "still keeping the bolting-down surface parallel".
    g.mat('machPlate'); g.box([off - .012, -.125, -.30], [off, .145, .215], {bevel: .002});
    for (const q of [-1, 1]) { const y0 = q > 0 ? .133 : -.125; g.box([0, y0, -.30], [off - .012, y0 + .012, .215], {step: .3}); g.box([0, q > 0 ? .145 : -.165, -.30], [.016, q > 0 ? .185 : -.125, .215], {}); for (const v of [-.22, .13]) g.at(aim([.016, q > 0 ? .165 : -.145, v], [1, 0, 0]), () => drum(g, .012, 0, .010, 6)); }
  });
  g.mat('machPlate'); if (to > z + .4) g.tube([[X + f * .014, y + f * .125, z + .39], [X + f * .014, y + f * .125, to]], .010, 6);
}
