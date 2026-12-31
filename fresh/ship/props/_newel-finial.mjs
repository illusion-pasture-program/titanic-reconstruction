// The carving of the newel finial, piece by piece, in millimetres above the
// foot of the carved block (the moulded plinth under it is drawn in
// newel-finial.mjs). Whole height of the block: 341. How each size was found:
// crew/props/newel-finial.md. After a change:
//   node fresh/ship/props/_carve.mjs make newel-finial
//
// Mind the plates. On Rau's plate of the forward stair (Library of Congress
// master 13235) the finial stands far from the middle of a turned wide-angle
// camera and is drawn some 9 % too wide: what is read off it across is taken
// times .92. On his boat-deck plate (8468) it stands in the middle and is true.
// The layout of the foot's leaves: both, and the cast from an original on
// titanicclock.com (tc_full6.jpg), seen square on.
import {Relief, curve, steps, line, leaf, nicked, grid, even, clamp, mix, smooth, gouged, ribbed} from './_carve.mjs';

export const forms = ['full', 'near', 'far'];
const D = Math.PI / 180, TAU = Math.PI * 2, FOUR = [0, 90, 180, 270], CORNERS = [45, 135, 225, 315], PX = .44;
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k / 4; };

// === foot: four scrolls on the corners of a square block, leaves between them =====
const STRIP = 9.3, HALF = 78.5;          // the plain square at the bottom
// How far out the outer edge of a scroll band stands at each height: the outline
// over the corner on 8468 and both outlines on 13235, those narrowed by .92.
const slope = curve([[77, STRIP], [83, 12], [88.5, 20], [90.5, 29], [88.5, 39], [84, 46.5], [76, 53.5], [67, 59], [57, 64], [49, 69], [43, 74.5], [38.6, 80.5], [36.4, 86]]);
const ROLL = {o: 40, z: 99, r: 12.4};    // the upper scroll
const outOf = (() => { const t = []; for (let i = 0; i <= 400; i++) { const [o, z] = slope.at(slope.long * i / 400); t.push([z, o]); } return line(t); })();
const outer = z => z < 86.4 ? outOf(z) : ROLL.o + Math.sqrt(Math.max(0, ROLL.r ** 2 - (z - ROLL.z) ** 2));
// The other edge of the band, towards the face: the band is some 16 mm wide.
const inner = z => outer(z) - mix(11.2, 11.8, smooth(z, 40, 95));
const TOP = ROLL.z + ROLL.r - .2;
// The flank of a scroll falls back from the band's edge towards the middle, ever
// more steeply: the side of the big scroll lies 84 from the middle, that of the
// small one 45.
const flank = (y, z) => { const d = inner(z) - Math.abs(y); return outer(z) - mix(.28, .62, smooth(z, 45, 95)) * d - .0065 * d * Math.max(0, d); };
// The plain ground behind the leaves, hollow in plan below, round at the neck.
const deep = line([[STRIP, 60], [20, 58], [35, 52], [50, 45], [65, 39.5], [80, 35.5], [95, 33.5], [112, 33.5]]);
// The swag with the flower stands far in front of it, flush with the ledge.
const swag = y => 70 + 7 * smooth(Math.abs(y), 14, 44);
const ground = (y, z) => deep(z) + y * y * mix(.004, -.014, smooth(z, 55, 100));
const face = (() => {
  // Heights here are millimetres out from the middle of the block.
  const bed = (y, z) => smax(ground(y, z), flank(y, z) - 5.5 * smooth(inner(z) - Math.abs(y), 1, 6), 5), leafy = (y, z) => smax(ground(y, z) + 2.2, flank(y, z) - .6, 6);
  const R = new Relief([-86, STRIP - 1, 86, TOP + 1], .25, bed);
  // Points are written in millimetres of the left half: across from the middle, up.
  const L = l => l.map(([a, b]) => [-a, b]), taper = (a, b, c = b) => t => t < .6 ? mix(a, b, smooth(t, 0, .6)) : mix(b, c, smooth(t, .6, 1));
  const both = (pts, wide, o = {}) => R.pair(L(pts), wide, {level: leafy, crown: 1.8, cut: 3.4, reach: 2, part: .66, sharp: .72, ...o});
  // A vein: a cut that is wide and deep where it starts and runs out. The
  // hollows between the veins are left unequal, as the carver left them.
  const vein = (pts, wide, deep) => { for (const s of [-1, 1]) R.groove(pts.map(([a, b]) => [s * a, b]), t => mix(wide, .55, smooth(t, .1, 1)), t => deep * (1 - .75 * smooth(t, .3, 1)) * smooth(t, 0, .06)); };
  const rise = (a, b) => t => mix(a, b, smooth(t, .45, 1));    // the ends of the lobes stand up
  // Behind the swag the wood is left standing as a bank.
  R.each((y, z, h) => Math.max(h, mix(h, 65 - .004 * y * y, (1 - smooth(z, 25 + 7 * smooth(-Math.abs(y), -16, -9), 31 + 7 * smooth(-Math.abs(y), -16, -9))) * (1 - smooth(Math.abs(y), 24, 40)))));
  // Low leaf: one broad lobe that hangs over the swag, a shorter one on its back.
  both([[79, 27], [72, 41], [56, 49.5], [40, 48.6], [26, 43], [12, 37]], taper(2.4, 7.4, 5.8), {high: rise(2.6, 5.4), crown: 2.4});
  vein([[13, 39.6], [25, 46], [40, 51.6], [56, 52.4], [71, 44]], 1.7, 2); vein([[15, 34.6], [27, 39.6], [40, 45], [55, 47]], 1.2, 1.5);
  both([[56, 53], [42, 56.4], [28, 55], [15.4, 48.6]], taper(1.8, 5.0, 4.2), {high: rise(3.4, 5), crown: 2.0}); vein([[17, 49.4], [28, 54.6], [40, 56.8], [56, 54]], 1.5, 1.7);
  // Middle leaf: the longest; its tip touches that of its twin. Two lobes hang
  // under it, and one is rolled up over its root, with a drilled eye.
  both([[54, 58], [38, 61.6], [24, 60.4], [12.8, 54.8]], taper(1.8, 4.6, 3.6), {high: rise(3.4, 5), crown: 1.8}); vein([[14.6, 55.6], [25, 60], [38, 61.6], [52, 59]], 1.3, 1.5);
  both([[81, 31], [77, 45], [65, 57], [48, 64.6], [30, 67.6], [14, 67.4], [3.4, 63.4]], taper(2, 6.8, 5.0), {high: rise(3.4, 5.6), crown: 2.4});
  vein([[5.6, 65.8], [18, 70], [32, 70.6], [48, 67.4], [66, 58], [77, 46]], 1.7, 2.1); vein([[7, 61.6], [20, 64.6], [34, 64.4], [50, 61.4], [64, 55]], 1.3, 1.6); vein([[24, 67.4], [38, 67.4], [54, 63]], .9, .9);
  both([[57, 59.6], [48, 62], [39, 61], [32.4, 57]], taper(1.8, 4.2, 3.8), {high: rise(4.6, 6), crown: 2.0}); vein([[35, 58.6], [44, 62], [55, 60.6]], 1.1, 1.3);
  // Upper leaf: it climbs beside the band; three lobes, the highest bent over.
  both([[58, 62], [44, 70], [32, 73.4], [23, 73], [16.4, 69.2]], taper(1.8, 4.8, 3.8), {high: rise(3.4, 5), crown: 1.8}); vein([[18.4, 70.6], [27, 74.2], [38, 73.2], [52, 66]], 1.4, 1.6);
  both([[54, 65], [38, 74], [25, 78], [16, 77.6], [9.2, 73.4]], taper(1.8, 4.8, 3.8), {high: rise(3.6, 5.2), crown: 2.0}); vein([[11, 75.4], [20, 79.2], [31, 77.6], [46, 69.6]], 1.4, 1.7);
  // This one stays below 86.4, where the small scroll begins.
  both([[50, 67], [38, 75], [27, 80], [17, 82], [10, 79.8]], taper(1.8, 4.4, 3.2), {high: rise(3.8, 5.6), crown: 2.0}); vein([[11.6, 80.6], [20, 81.6], [31, 78.6], [44, 71]], 1.5, 1.8);
  // Small round holes left by the drill where two lobes part.
  for (const [x, y, r] of [[25, 75.4, 1.1], [21.6, 69, 1.1],[23, 57, 1.1], [26, 50.4, 1.2], [38.6, 58, 1.5]]) for (const s of [-1, 1]) R.boss(s * x, y, r, -1.2, {level: leafy, cut: 0});
  // The stalk they all spring from, beside the band: three fine reeds.
  both([[78.6, 22], [81.4, 33], [78.4, 45], [68, 54.6], [54, 64], [42, 73], [33.6, 82.5]], taper(1.5, 2.0, 1.1), {high: 1.5, crown: 1.1, level: flank, cut: 1, part: 0});
  // Sprigs under the swag, down to the ledge.
  both([[22, 23], [18, 16], [11, 12.4]], taper(1.4, 2.6, 1.8), {level: swag, high: -2.5, crown: 1.6}); both([[13, 20], [10, 14.6], [5, 12]], taper(1.2, 2.0, 1.4), {level: swag, high: -3, crown: 1.4});
  both([[36, 29], [30, 20.6], [22, 14]], taper(1.6, 3.2, 2.2), {level: swag, high: -.5, crown: 1.8}); vein([[23.4, 15.4], [30, 21.6], [35, 28]], .9, 1.1);
  // The swag: an upper strand that turns up beside the flower and a leaf under it.
  both([[33, 31], [24, 27.4], [15, 27.6], [9.6, 31.6]], taper(1.8, 2.8, 1.9), {level: swag, high: rise(3, 5), crown: 1.8}); vein([[11.4, 30], [16, 28], [24, 28], [32, 31.4]], .9, 1.1);
  both([[37, 31], [28, 24], [19, 20.6], [10.6, 20.4]], taper(1.8, 3.4, 2.4), {level: swag, high: rise(4, 6), crown: 2.0}); vein([[12.4, 21], [20, 21.8], [28, 25], [35, 30.4]], 1.0, 1.3);
  // A short fat lobe over the scroll, that ends on the swag.
  both([[77, 25], [74.6, 37], [64, 45.4], [50, 44.8], [38.6, 38], [31.6, 29.4]], taper(1.8, 4.0, 4.4), {high: rise(2.2, 4.6), level: (y, z) => mix(flank(y, z), Math.max(flank(y, z), swag(y)), smooth(-Math.abs(y), -52, -38)), crown: 2.8, part: 0, sharp: .8});
  vein([[36, 33], [43, 40], [53, 45.6], [65, 45.2], [74, 37]], 1.3, 1.5);
  // The scrolls, left and right each other's mirror (the cast): the band comes
  // down outside, turns under and up and over into the eye; above, it goes over
  // the top first.
  for (const s of [-1, 1]) {
    R.volute(s * 58, 27, 15.6, {eye: 5.8, start: .78, from: s < 0 ? -2.4 : Math.PI + 2.4, turn: -s, rounds: 1.12, groove: 2.3, deep: 4.2, level: flank, lift: .8, cut: 4, reach: 2.6});
    R.volute(s * 30, 99, 12.2, {eye: 4.2, start: .76, from: s < 0 ? -.8 : Math.PI + .8, turn: -s, rounds: 1.1, groove: 1.9, deep: 4, level: flank, lift: .4, cut: 4.5, reach: 3.2});
  }
  // The flower: a button in a ring.
  const front = () => 69; R.boss(0, 24, 9, 5, {level: front, cut: 2.4, flat: true}); R.boss(0, 24, 6.0, 1.8, {level: front, cut: 0, flat: true}); R.boss(0, 24, 4.2, 7.4, {level: front, cut: .6});
  R.polish(.28);
  // The ledge at the bottom, and the edge of the band where both pieces meet.
  // Beyond it the side goes on under the band, or thinned edges leave slits.
  R.each((y, z, h) => { const d = Math.abs(y) - inner(z); if (d > 0) return outer(z) - d - 1.3 * smooth(d, 0, 1.6); return mix(flank(y, z), h, smooth(-d, .3, 4)); });
  const SKIRT = 3;
  return {
    name: 'face', size: [174, TOP - STRIP], px: PX, turns: FOUR, faces: {full: 450, near: 1850, far: 84}, step: .8,
    base: (u, v) => { const z = mix(STRIP, TOP, v); return [0, (u * 2 - 1) * (inner(z) + SKIRT), z]; }, relief: (u, v) => { const z = mix(STRIP, TOP, v); return R.at((u * 2 - 1) * (inner(z) + SKIRT), z); },
    far: null,
  };
})();
// A strip lies square on the plinth; its upper side is the ledge.
const strip = {
  name: 'strip', size: [160, STRIP + 26], px: .6, turns: FOUR,
  base: (u, v) => { const s = v * (STRIP + 26), y = (u * 2 - 1); return s < STRIP ? [HALF, y * HALF, s] : [HALF - (s - STRIP), y * (HALF - (s - STRIP)), STRIP]; },
  low: () => grid([0, 1], [0, STRIP / (STRIP + 26) - 1e-4, STRIP / (STRIP + 26) + 1e-4, 1]),
};
// The band over the corner. s runs from under the big scroll up to the small one.
const cornerOf = (o, i, q, bulge) => { const e = (o - i) / 2, m = (o + i) / 2, a = m + e * q, b = m - e * q, k = bulge * (1 - q * q) / Math.SQRT2; return [b + k, a + k]; };
const band = (() => {
  const L = slope.long, W = 11, R = new Relief([-W, 0, W, L], .25);
  // Reeds along the lower part, that open into a leaf of three lobes above.
  for (const k of [-1, 1]) { R.finger([[k * 8.7, 0], [k * 8.7, L * .55], [k * 9.2, L * .8], [k * 9.6, L]], 2.0, {high: .9, crown: 1.1, cut: 0}); }
  for (const k of [-1, 1]) R.finger([[k * 2.6, 0], [k * 2.6, L * .4], [k * 4.4, L * .66], [k * 7.6, L * .86]], t => mix(2.3, 3.4, smooth(t, .45, .85)), {high: 1.3, crown: 1.3, n: 2, deep: .5, cut: .9});
  R.finger([[0, L * .1], [0, L * .5], [0, L * .93]], t => mix(1.3, 4.6, smooth(t, .4, .8)), {high: 2.0, crown: 1.4, n: 3, deep: .7, cut: 1.1});
  R.polish(.28); R.each((x, y, h) => h * smooth(W - Math.abs(x), 0, 1.6));
  return {
    name: 'band', size: [2 * W, L], px: PX, turns: FOUR, faces: {full: 104, near: 330, far: 20}, step: .7,
    base: (u, v) => { const [o, z] = slope.at(v * L), w = (o - inner(z)) / Math.SQRT2, q = u * 2 - 1, [x, y] = cornerOf(o, inner(z), q, 1.6); return [x, y, z]; },
    relief: (u, v) => R.at((u * 2 - 1) * W, v * L),
  };
})();
// The small scroll over it: a barrel of four reeds.
const roll = (() => {
  const a0 = -150 * D, a1 = 150 * D, L = ROLL.r * (a1 - a0), R = new Relief([-9, 0, 9, L], .25);
  R.each(x => Math.abs(x) > 8 ? .2 : .7 + 1.1 * ribbed(x / 8, 3)); R.polish(.3); R.each((x, y, h) => h * smooth(9 - Math.abs(x), 0, 1.4));
  return {
    name: 'roll', size: [18, L], px: PX, turns: FOUR, faces: {full: 70, near: 210, far: 14}, step: .7,
    base: (u, v) => { const a = mix(a0, a1, v), z = ROLL.z + ROLL.r * Math.sin(a), c = ROLL.r * Math.cos(a), o = ROLL.o + c, [x, y] = cornerOf(o, o - 12.4, u * 2 - 1, .8); return [x, y, z]; },
    relief: (u, v) => R.at((u * 2 - 1) * 9, v * L),
  };
})();
// Neck, ledge, the bed of the beads and the underside of the urn.
const neck = (() => {
  const P = [[33.4, 92], [33.4, 107], [35, 109.6], [40.6, 110.6], [43, 111], [43.6, 112.4], [42.4, 113.4], [38.6, 113.8], [38, 118], [38.4, 123], [43, 123.6], [51, 127.2]], s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = s.at(-1), r = line(P.map((p, i) => [s[i], p[0]])), z = line(P.map((p, i) => [s[i], p[1]]));
  return {name: 'neck', size: [60, L], px: .6, turns: FOUR, base: (u, v) => { const a = (u - .5) * 90 * D; return [r(v * L) * Math.cos(a), r(v * L) * Math.sin(a), z(v * L)]; }, low: f => f === 'far' ? grid(even(2), [0, s[4] / L, s[6] / L, 1]) : grid(even(f === 'near' ? 10 : 5), [0, s[1], s[2], s[3], s[5], s[7], s[9], L].map(x => x / L))};
})();
// Beads: twenty, five to a side. Angles between them on m84: 18 to 18.4 degrees.
const bead = {
  name: 'bead', size: [12, 14], px: .5, turns: Array.from({length: 20}, (_, i) => i * 18 + 9),
  base: (u, v) => { const a = (u - .5) * 170 * D, b = mix(-80, 82, v) * D, r = 6.35; return [40.6 + r * Math.cos(b) * Math.cos(a), r * Math.cos(b) * Math.sin(a), 118.7 + r * .88 * Math.sin(b)]; },
  low: f => f === 'far' ? grid([.12, .5, .88], [.2, .8]) : f === 'near' ? grid(even(7), even(6)) : grid(even(3), even(3)),
};

// === urn ==========================================================================
const veins = (list, f) => list.forEach(f);
// Half widths along the section, of the lower and of the upper leaf.
const WL = steps([[0, 31], [18, 42], [36, 49.5], [76, 50], [100, 44], [140, 41], [190, 39], [240, 35]]), WH = steps([[0, 10], [40, 11.5], [60, 22], [80, 37], [100, 42], [122, 41.5], [140, 38], [165, 37], [215, 33.5]]);
const leafOf = (k, o) => leaf({...o, outer: narrow(k, o.outer), back: narrow(k, o.back), heart: narrow(k, [o.heart])[0]});
// The thin raised rim along the edge of a leaf, up to where the head begins.
const rim = (a, s, tip) => .9 * smooth(a, .925, .955) * (1 - smooth(a, .985, 1)) * (1 - smooth(s, tip - 20, tip - 8));
// Four leaves on the faces. Section from 13235, outline of the left one, across
// times .92: so they reach as far as on 8468.
const narrow = (k, l) => l.map(([r, z]) => [r * (typeof k === 'function' ? k(z) : k), z]);
const low = (() => {
  const S = leafOf(.92, {
    outer: [[42, 121.6], [50, 123.4], [60, 129.5], [68.5, 141], [73, 156], [75, 170], [77.5, 184], [82, 197], [89, 208], [97.5, 213.2], [105.5, 211], [110, 204], [112.4, 197.6]],
    back: [[117, 196], [122.5, 200.5], [127, 209.5], [128.3, 219.5], [124.5, 228], [116, 233.4], [105, 235.2], [93, 232], [81, 224], [70, 213], [62, 203]],
    heart: [105, 216], from: 72,
    wide: WL,
    round: steps([[0, 43], [22, 55], [40, 66], [80, 77], [110, 138], [165, 152], [215, 83]]),
    // Two lobes with a valley between them, drawn in at the ends of the head.
    curl: q => { const a = Math.abs(q); return .66 + .34 * smooth(a, .0, .40) - .44 * smooth(a, .58, 1.04) ** 1.2; },
    hang: q => .84 + .16 * smooth(.16 - Math.abs(q), 0, .16) - .38 * smooth(Math.abs(q), .55, 1),
  });
  const {tip, long} = S, R = new Relief([-56, 0, 56, long], .25), o = {crown: 1.5, cut: 2.2, reach: 1.7};
  // Lobes along the edges, the lowest in front: on 8468 they rise steeply from
  // the middle, bend over and end in a round tip at the edge, one every 13 mm or
  // so, each with three long cuts of unequal width.
  const ends = [[103, 46.5], [89.5, 48], [76, 49], [63, 48.6], [50.5, 47.4], [38.5, 45.6], [27.5, 43]];
  veins(ends, ([e, x], i) => {
    const at = (up, k = 1) => [[-12, e - 54 + up * .4], [-20, e - 35 + up * .7], [-30, e - 17 + up], [-39, e - 5.6 + up], [-x * k, e + .8 + up * .5]];
    R.pair(at(0), t => mix(2, 6 - i * .2, smooth(t, 0, .66)) * (1 - .3 * smooth(t, .8, 1)), {...o, high: t => 1.4 + i * .22 + 1.5 * smooth(t, .5, 1), crown: 2.4, cut: 2.8, part: .5, sharp: .75});
    for (const s of [-1, 1]) for (const [up, wide, deep] of [[2.6, 1.25, 1.1], [.2, 1.6, 1.5], [-2.3, 1.0, .9]]) R.groove(at(up, .94).slice(1).map(([a, b]) => [s * a, b]), t => mix(.5, wide, smooth(t, 0, .6)) * (1 - .5 * smooth(t, .8, 1)), t => deep * smooth(t, 0, .3) * (1 - smooth(t, .86, 1)));
  });
  // Little drilled eyes where two lobes part, near the edge.
  for (const [x, y] of [[43.4, 95.4], [44.6, 82], [45, 68.8], [44.6, 56]]) for (const s of [-1, 1]) R.boss(s * x, y, 1.2, -2.2, {level: () => 0, cut: 0});
  // Three pairs of tall leaflets that spring from the foot, each pointed.
  const lens = (a, b) => t => mix(a, b, smooth(t, 0, .52)) * (1 - .5 * smooth(t, .55, 1));
  // Their tips come down to the leaf, or they end like posts.
  const down = (a, b) => t => mix(a, b, smooth(t, .62, 1));
  R.pair([[-10, 0], [-21, 13], [-31, 35]], lens(2.6, 6.4), {...o, high: down(3.2, 2.2), crown: 1.6, n: 3, deep: .75, sharp: .6});
  R.pair([[-7, 0], [-17, 22], [-26, 60]], lens(3, 8), {...o, high: down(4.0, 2.3), crown: 1.7, n: 4, deep: .8, sharp: .6});
  R.pair([[-3.4, 0], [-8.6, 28], [-12.5, 80]], lens(2.8, 7.8), {...o, high: down(4.6, 2.2), crown: 1.8, n: 4, deep: .85, sharp: .6});
  // The rib in the middle, spreading at its foot and under the head.
  R.finger([[0, -2], [0, 30], [0, 76]], t => 1.7 + 2.0 * smooth(t, .3, 0) + 2.6 * smooth(t, .55, .95), {...o, high: 4.6, crown: 1.6, n: 2, deep: .7, foot: false});
  // Veins that go on under the head.
  R.each((x, y, h) => { const k = smooth(y, 80, 98); if (!k) return; return mix(h, .9 * gouged(x / 46, 9) + 1.2 * Math.exp(-((x / 3) ** 2)), k * .8); }, [-50, 78, 50, tip]);
  // The head: four rolls to a lobe, wide in the middle, cut deepest at the tip.
  R.head({half: 41, rolls: [0, .10, .34, .56, .78, 1.03], tip, end: long, deep: 5.6, fade: 46});
  R.boss(0, tip - 1, 4.2, 5, {level: () => 0, cut: 1.5});            // the drop at the end of the rib
  R.polish(.38);
  // The edge: lobes stand out, and between them it is cut back. A thin rim.
  // Up to the head it is ragged, as the cast and 13235 show.
  const a0 = nicked([96, 82.6, 69.4, 56.6, 44.4, 33], .055, 4), b0 = nicked([107, 122], .06, 4.5), nick = (q, s) => s > 99 ? b0(q, s) : a0(q, s);
  return {
    name: 'low', size: [102, long], px: PX, turns: FOUR, faces: {full: 390, near: 2300, far: 72}, step: .8,
    base: (u, v) => S.at(nick(u * 2 - 1, v * long), v * long),
    relief: (u, v) => { const q = nick(u * 2 - 1, v * long), a = Math.abs(u * 2 - 1); return R.at(q * WL(v * long), v * long) * smooth(1 - a, 0, .05) * smooth(v * long, -4, 26) + rim(a, v * long, tip) * smooth(v * long, 102, 112); },
  };
})();
// Four on the corners, taller and narrower, their stems between the lower ones.
const high = (() => {
  const S = leafOf(z => mix(mix(.92, 1, smooth(z, 180, 228)), .97, smooth(z, 240, 262)), {
    outer: [[40, 122.8], [50, 124.6], [61.5, 130.6], [70, 142], [74, 160], [73, 185], [69, 210], [67, 235], [68.5, 251], [73, 262], [79, 266.5], [84, 264], [86.5, 257.4]],
    back: [[89, 255.4], [92.5, 260], [94, 268.5], [92.2, 278], [86, 285.6], [77, 288.8], [67, 287.8], [58, 284], [50, 279]],
    heart: [79, 272], from: 128,
    wide: WH,
    round: steps([[0, 45], [30, 62], [120, 68], [150, 110], [190, 120], [230, 80]]),
    // Straight along the top; the tip hangs lowest in the middle, on m84.
    curl: q => { const a = Math.abs(q); return .90 + .10 * smooth(a, 0, .3) - .26 * smooth(a, .74, 1.04) ** 1.2; },
    hang: q => .74 - .40 * smooth(Math.abs(q), .15, 1),
  });
  // The stem opens like a fan: twelve flutes with sharp ridges, that run on up
  // under the head. `fan` is half the width they fill at each height. Beside it
  // the wood goes down behind the lower leaves, as far up as those reach.
  // Its width on 8468: 4 mm half way up, 21 at z 193, 44 at z 221, all at z 250.
  const fan = line([[0, 3.4], [56, 4.2], [75, 6.4], [89, 10.5], [103, 15.6], [117, 22], [131, 30.5], [146, 41], [175, 58]]), beside = (x, y) => -5.5 * smooth(Math.abs(x) - fan(y), 0, 4) * (1 - smooth(y, 88, 108));
  const {tip, long} = S, R = new Relief([-44, 0, 44, long], .25, beside);
  R.each((x, y) => { const w = fan(y), q = x / w, f = w / 6, a = Math.abs(q); if (a > 1.02) return beside(x, y) - .6; const d = Math.min(1.9, .34 * f + .15), t = Math.sin(x * .9 + y * .05) * .06;
    return (1 - a ** 3) * mix(3.4, 1.4, smooth(y, 60, 120)) + d * gouged(q + t * Math.min(1, f / 5) * .3, 12) + 1.6 * Math.exp(-((x / (.32 * f + .8)) ** 2)) - .5 * smooth(f, 3, 6) * Math.exp(-(((Math.abs((q * 6) % 1) - .5) / .12) ** 2)); });
  // At the edge the flutes end in lobes that lap over each other.
  veins([[[-9.5, 88], [-19, 116], [-31, 137], [-45, 146]], [[-7, 76], [-15, 99], [-28, 119], [-45, 127]], [[-5, 63], [-12, 83], [-25, 101], [-44, 107]]], (w, i) => R.pair(w, t => mix(1.4, 6.4, smooth(t, .1, .8)), {high: 1.6 + i * .35, crown: 1.9, cut: 2, reach: 1.6, n: 2, deep: .85, sharp: .8}));
  for (const [x, y] of [[38, 125], [38, 105], [37, 86]]) for (const s of [-1, 1]) R.boss(s * x, y, 1.5, -2.4, {level: () => 0, cut: 0});
  R.head({half: 36.6, rolls: [0, .14, .38, .60, .81, 1.03], tip, end: long, deep: 5, fade: 40, valley: -.1});
  R.boss(0, tip - 1, 4.2, 5.4, {level: () => 0, cut: 1.5}); R.boss(0, tip - 2, 1.3, .6, {level: () => 0, cut: 0}); // the drop, drilled
  R.polish(.38);
  const nick = nicked([153, 140, 127, 107, 88, 70]);
  return {
    name: 'high', size: [80, long], px: PX, turns: CORNERS, faces: {full: 330, near: 1850, far: 64}, step: .8,
    base: (u, v) => S.at(nick(u * 2 - 1, v * long), v * long),
    relief: (u, v) => { const q = nick(u * 2 - 1, v * long), a = Math.abs(u * 2 - 1); return R.at(q * WH(v * long), v * long) * smooth(1 - a, 0, .05) * smooth(v * long, -3, 13) + rim(a, v * long, tip) * smooth(v * long, 66, 74); },
  };
})();
// Behind each lower leaf, between two upper ones: a reeded stem of three points,
// on the plain wall of the urn.
const stem = (() => {
  const c = curve([[61, 196], [62.5, 215], [62, 240], [59, 262], [55.6, 276], [53.6, 286]]), L = c.long, R = new Relief([-17, 0, 17, L], .25);
  // The wall between the points is cut away towards the pineapple.
  R.each((x, y) => -7 * smooth(y, 52, 80) * smooth(Math.abs(x), 2, 9));
  R.pair([[-5, 0], [-6, 50], [-8.6, 76]], t => mix(2.4, 3.0, t), {high: 2.6, crown: 1, n: 1, deep: 1, cut: 1.4});
  R.finger([[0, 0], [0, 50], [0, 86.5]], t => mix(4.6, 4.2, t), {high: 4.4, crown: .8, n: 4, deep: .8, cut: 1.6}); R.polish(.3);
  return {name: 'stem', size: [34, L], px: PX, turns: FOUR, faces: {full: 48, near: 140, far: 8}, step: .7,
    base: (u, v) => { const [r, z] = c.at(v * L), a = (u * 2 - 1) * 17 / r; return [r * Math.cos(a), r * Math.sin(a), z]; }, relief: (u, v) => R.at((u * 2 - 1) * 17, v * L)};
})();

// === pineapple ======================================================================
// Eight scales round, each row half a scale on from the last, the lines alike to
// both hands: no spiral of one direction. A scale is a pyramid of four faces.
const N = 8, dome = curve([[50.6, 262], [52.4, 276], [52.2, 288], [49.6, 300.5], [44.8, 312], [37.6, 322], [28.4, 330.6], [17.8, 336.4], [8, 339.4], [0, 340.2]]);
const rows = (() => { // where the lines cross, as lengths along the dome; crossings stand at z 292.6, 308.5 and 321 on m13
  const down = [], find = z => { let a = 0, b = dome.long; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (dome.at(m)[1] < z) a = m; else b = m; } return a; };
  let s = find(292.6), out = [s]; while (out.length < 40) { const r = dome.at(s)[0], d = .335 * r / 2; s += d; if (s > dome.long - 3.4) break; out.push(s); }
  let t = out[0]; while (t > 4) { t -= .335 * dome.at(t)[0] / 2; down.unshift(Math.max(0, t)); } return [...down, ...out];
})();
export const ROWS = rows.length;
const mid = rows.length - 1, even0 = rows.findIndex(s => Math.abs(dome.at(s)[1] - 292.6) < .1) % 2;
const pine = (() => {
  const L = dome.long, step = 360 / N, rise = s => 4.6 * Math.min(1, dome.at(s)[0] / 46) + .5;
  // Corner number i of the net: rows with the parity of `even0` cross on the faces.
  const shift = i => i % 2 === even0 ? 0 : .5;
  // Height over the net at an angle (degrees) and a length: the pyramid one is in.
  const relief = (a, s) => {
    if (s >= rows[mid]) return .8 + .6 * Math.cos(a * D * 6) * smooth(L - s, 0, 3);
    let i = 1; while (i < mid && rows[i] < s) i++;                    // between rows i-1 and i
    const f = (s - rows[i - 1]) / (rows[i] - rows[i - 1]), x = a / step - shift(i), m = Math.round(x), g = Math.abs(x - m) * 2; // 0 below a crossing of row i, 1 half way
    // Inside the scale whose middle is on row i (g > 1 - f ... ) or on row i-1.
    const up = 1 - g < f ? 1 : 0, c = up ? i : i - 1, across = up ? 1 - g : g, tall = c === i ? 1 - f : f, high = rise(rows[c]);
    return high * (1 - across - tall);
  };
  const at = (u, v) => { const a = (u - .5) * 90, s = v * L; return relief(a, s); };
  const R = new Relief([-45, 0, 45, L], .25, (a, s) => relief(a, s));  // softened by the polish
  R.polish(.3);
  const net = f => {
    // Two scales to a quarter: every scale gets its point and four corners.
    const uv = [], tri = [], id = new Map(), last = f === 'far' ? Math.min(mid, 9) : mid, V = (a, s) => { const k = a.toFixed(2) + '/' + s.toFixed(3); if (!id.has(k)) { id.set(k, uv.length); uv.push([a / 90 + .5, s / L]); } return id.get(k); };
    const T = (...q) => { const p = q.map(([a, s]) => [clamp(a, -45, 45), s]), [x, y, z] = p, k = (y[0] - x[0]) * (z[1] - x[1]) - (z[0] - x[0]) * (y[1] - x[1]); if (Math.abs(k) < 1e-6) return; const v = p.map(([a, s]) => V(a, s)); k > 0 ? tri.push(...v) : tri.push(v[0], v[2], v[1]); };
    for (let c = f === 'far' ? 2 : 0; c <= last; c++) for (let m = -2; m <= 2; m++) {
      const a = (m + shift(c) + .5) * step, l = Math.max(a - step / 2, -45), r = Math.min(a + step / 2, 45); if (l >= r - 1e-6) continue; const out = a < -45 - 1e-6 || a > 45 + 1e-6; if (out) continue;
      const s = rows[c], below = rows[c - 1] ?? s, over = rows[c + 1] ?? s, L0 = [a - step / 2, s], R0 = [a + step / 2, s], B = [a, below], O = [a, over], M = [a, s];
      if (a > -45 + 1e-6) { T(M, O, L0); T(M, L0, B); } if (a < 45 - 1e-6) { T(M, R0, O); T(M, B, R0); }
    }
    // The bud at the top, over the last row.
    for (let m = -2; m < 2; m++) { const a = (m + shift(last)) * step, b = a + step; T([clamp(a, -45, 45), rows[last]], [clamp(b, -45, 45), rows[last]], [clamp((a + b) / 2, -45, 45), L]); }
    return {uv, tri};
  };
  return {name: 'pine', size: [84, L], px: PX, turns: FOUR, pole: [0, 0, 1], base: (u, v) => { const [r, z] = dome.at(v * L), a = (u - .5) * 90 * D; return [r * Math.cos(a), r * Math.sin(a), z]; }, relief: (u, v) => R.at((u - .5) * 90, v * L), low: net};
})();

export const patches = [face, strip, band, roll, neck, bead, low, high, stem, pine];
