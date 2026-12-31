// The openings of the ship's side on A and B, measured on Titanic.
//
// Read in Stuart (leaving Southampton, 10 April 1912) at full size with the camera
// funnels fitted to side lights, masts, funnels and counter, laid on the side at half
// breadth 14.326 (A) and 13.87 (B), and once more in st0386, taken broadside a
// day later. Every window is in both: 42 on A, 74 on B. Between the two the places
// scatter by .08 to .12 m and are taken from st0386, whose rows are even, set on
// Stuart by a straight line; sizes are the mean of the two. Edges at half way
// between dark and plate. The two were taken from different sides in different
// light and agree in size, so shadow and reveal are not what makes them small.
// What proves the camera: both expansion joints show in the plating of A and fall
// within .05 of frames 28A and 49F (board #1770, #1818).
//
// The first camera (#1751) hung on lights that had themselves been read in Stuart, and lay
// .1 to .3 too low and, along the ship, up to .9 out at the ends. The one now in
// crew/look/side.mjs is held by outside marks only: stem at her length, lights of D, E
// and F from the plans, masts, funnels, and the water at her draught on leaving
// Southampton (33 ft 8 forward, 34 ft 4 aft, British inquiry), the ship taken as upright.
// Left out of it, the knuckle of the counter falls within a pixel, and the edges under A
// and the boat deck .15 below their decks, as the Shipbuilder's midship section draws
// them. So the decks stand. Without the water line or the masts the heights would slide
// by .5: they are good to about .1 only while both hold.
//
// From x as first read to x with the last camera, at the ends only. Amidships it would
// have them up to .35 further forward, but there both joints stand on their frames and
// the windows between the partitions of the plan as first read (6 out by over .15; 14 if moved):
// that bow is the photograph's, not the ship's. The rows below are given as first read.
const SHIFT = [[41, -.93], [50, -.69], [60, -.46], [66, -.37], [80, -.19], [90, -.08], [104.24, 0], [193, 0], [203, -.20]];
const placed = x => {
  let i = 1; while (i < SHIFT.length - 1 && x > SHIFT[i][0]) i++;
  const [a, b] = [SHIFT[i - 1], SHIFT[i]], t = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))); return Math.round((x + a[1] + (b[1] - a[1]) * t) * 100) / 100;
};
// THE HEIGHTS were read anew (#2758) against the edges of A and of the boat deck in the same
// picture, near each window: Stuart, st0249 and st0406 (starboard), solved without st0386 and
// st0333, which were then foretold: windows of st0386 to .04, of st0333, the only one of the
// port side, to .07 (cafe) and .03 to .06 elsewhere. All five:
//   B foot 1.30 to 1.34, head 2.27 (cafe and wide) and 2.18 to 2.19 (narrow), +-.03, in every
//   stretch from x 62 to 181; A foot 1.16 to 1.18, head 2.07 to 2.08, +-.03. So the rows below
//   stand. Without any one picture, or with the plating of B held at B_HALF, no height goes
//   more than .04 from these. Forward of 181 the windows were not read.
// The solution takes the edge of A to hang .165 +-.02 under its deck, as Fig. 14 and ours do; if it
// hung lower, all of B would go down with it. Found, not given: the rail of A 1.08 to 1.10.
// NOT EXPLAINED: from inside, the lights of B stand lower over the floor. H1733 (cafe) from 1.0
// to 1.9, or to 2.07 to 2.12 as cafe-b reads its head (#2768); H1731 1.02 to 1.92 (1.25 to 2.15 if
// its floor is raised .229). H1580 (Olympic) does not decide: its scale is loose. In H1733
// her beams are where ours are, so a raised floor does not mend the cafe.
// The hole follows the outside; a sill inside that follows the hole is `inferred`. Numbers:
// crew/runs/photo-side-heights.json.
// x middle of the window. Heights stand over the deck.
export const A_WINDOWS = {
  // Dark of the glass. The hole in the plate is FRAME wider all round.
  w: .76, h: .93, sill: 1.16,
  // Two windows to every three frames, .75 and 2.25 from the first, and one frame more after
  // the 29th: all 42 in st0386, from abeam, lie .045 forward of this rule with .015 rms. Read
  // in Stuart they had drifted from .32 too far aft at one end to .51 too far forward at the
  // other. The station is that of frame 1A.
  x: Array.from({length: 42}, (_, i) => Math.round((128.931 + .9144 * (5.75 + 1.5 * i + (i > 28 ? 1 : 0))) * 1e3) / 1e3),
};
export const FRAME = .035;
// Which of them stand wound down. In Stuart, starboard, 10 April 1912, all of the row print 7 to 20 of 255, as
// black as the open doorway beside them, and the glazed windows of B under them 56 to 79 in the same light: no
// pane mirrors the sky in A's. The hull, black paint in the sun, is no darker. So they are down, all 42. Of the
// port side bow-port (11 April) has A and B alike, 84 to 107 and 87 to 135: shut, or not to be told. In st0386
// everything dark prints under 25, and it does not decide. Owner's note 4 and stuart#21.
export const WOUND_DOWN = {starboard: true, port: false}; // drawn by promenadeWindow() of fittings.mjs
// B, from outside to outside of the brown frame. Three sizes only.
const wide = {w: .78, h: .93, sill: 1.34}, narrow = {w: .52, h: .89, sill: 1.32}, cafe = {w: .73, h: .93, sill: 1.34};
export const B_WINDOWS = [
  ...[63.90, 65.26, 66.62, 67.93, 69.30, 70.66, 72.00, 73.33, 74.70, 76.05, 77.41, 78.77, 80.13, 81.46, 82.83, 84.19, 85.53].map(x => ({x, ...cafe})),
  ...[89.37, 92.09, 94.81, 97.53, 99.32, 101.14, 102.92, 105.69, 107.50, 109.31, 111.13, 112.95, 114.77, 116.61, 118.42, 120.24, 122.04, 123.88, 125.71, 127.53, 129.37, 131.18, 132.99, 134.83, 136.59, 138.51, 140.32].map(x => ({x, ...narrow})),
  ...[142.39, 145.11, 146.50, 147.87, 149.25, 150.62, 151.98, 153.38, 154.74, 156.13, 157.50, 158.95, 161.74, 164.51].map(x => ({x, ...wide})),
  // Forward of x 181 the shell draws in and the plating with it, so these were laid
  // on the narrower side, and the even row of st0386 set on them again. The windows
  // then stand 1.852 apart.
  ...[167.14, 168.99, 170.86, 172.70, 174.52, 176.38, 178.24, 180.07, 181.92, 182.84, 184.69, 186.54, 188.37, 190.23, 191.15, 193.00].map(x => ({x, ...narrow})),
].map(w => ({...w, x: placed(w.x)}));
// The side of B forward of the private promenades. The joint's line runs down the
// plating of A and of B in one photograph; both fall on one station with A at 14.326
// and B at 13.87, a hand inside the shell (14.02). The plan's 13.564 is the breadth
// at the forward end only, where the shell has drawn in to it.
export const B_HALF = 13.84;
// Plate edges that hang under the boat deck and under A, and the large openings
// with one swept corner: from where the plating is whole to where the rail begins.
// Read at six stations in Stuart; .15 and .13 in the Shipbuilder's midship section.
export const HANG = {boat: .15, A: .15};
// The rail of A, aft and round the front: top of the wood over the deck, depth of the wood
// and its breadth. The plating ends under it. st0399 by the camera st0399e (deck-a): top
// 1.116 +-.010, lower edge 1.04, rivets of its edge bar 1.015. Until then `top` was taken
// for the plating and the wood stood on it, .04 too high. Breadth by proportion.
// The height stays: Stuart 1.116, st0339 1.11 to 1.14, Fig. 14 1.10; st0399 (1.05) and st0312
// (1.085) stand alone below it. Its wood is as pale on top as the paint beside it in st0339,
// st0399 and st0312: scrubbed teak, not varnished.
export const RAIL = {top: 1.11, cap: .07, wide: .19, wood: 'store/teak-scrubbed'};
// Officers' house: how far the roof goes out beyond the wall, and the flat pale band along
// its edge, heights over the ceiling of the house (2.476 over the deck). st0403 by its new
// camera: band .17 to .19 high, its upper edge 2.49 to 2.52 over the deck, the whole .12 to
// .14 out; so was the roof in NARA's profile, 2.50 to 2.53. The .25 before was from Stuart,
// far away. The roof of the bridge and wheelhouse runs on from it and takes the same edge.
// Lamps before the front wall of A, st0339: one at y -5.06 and one amidships; to port
// mirrored. Both sight lines agree only with the deckhead .26 over ours (board 2402): then the
// second lies on the middle line. It hangs beside the carling that runs there.
export const FRONT_LAMPS = {x: 199.80, y: [['p', 5.06], ['s', -5.06], ['m', -.20]]};
export const EAVE ={out: .10, lip: .036, lo: -.150, hi: .030};
// Top of the canvas over the officers' house and, before `split`, over wheelhouse and bridge,
// as metres over the boat deck at that x. What stands on these roofs asks here for its foot.
export const ROOFS = {split: 194.931 + EAVE.out, quarters: 2.476, sheet: .06};
export const roofOver = x => (x > ROOFS.split ? FRONT.bridge.rise : ROOFS.quarters) + ROOFS.sheet;
export const SWEEPS = {
  aAft: {deck: 'A', whole: 133.42, open: 130.95},
  // Read against ours on four levels in st0386: A 1.07 further aft than Stuart had given it, B
  // .37 low down to .62 high up. Stuart by its new camera (.35) and st0391 (.65) say the same way.
  aFore: {deck: 'A', whole: 191.96, open: 194.62},
  bFore: {deck: 'B', whole: 194.93, open: 197.50},
  // Stuart has it from 62.1 to 59.8. The house of the plan ends at 61.878.
  // The curve is starboard's alone: st0386 and Stuart show it. To port the opening ends in an upright
  // edge with a square foot, in st0395 (px 642, 1340 to 1385) and st0333 (px 3438, 1480 to 1497), both
  // of April 1912; against the last window of B beside it the edge stands at 59.5, against st0333 at
  // 60.5. It was mirrored. `square`: the side that has it so, 1 port.
  bAft: {deck: 'B', whole: 61.9, open: 59.7, square: 1},
};
// The fore end of A (boards #2583, #2586): st0386, Stuart, bow-port and st0391 together put its
// front at x 202.27 (it was 202.52, the plan's) and the meeting of the lines of side and
// front at half breadth 13.90 (it was 14.326), each within .12. The side draws in over
// the open part, forward of the last full plate. The boat deck over it keeps its breadth.
// The corner is sharp. A round of 1 to 2 m was read by eye (#2583) and drawn for some hours at
// 1.5; then st0391, the nearest picture, stood against it with a straight cap up to a square
// corner, and measured, head and foot of the plate meet in a point in Stuart (head) and bow-port
// (both) to half a dot, where such a round would take off 1.5 to 2 (fresh/out/topside-2/corner*.py).
export const A_FORE = (() => {
  const from = SWEEPS.aFore.whole, wide = 14.326, front = 202.27, corner = 13.90, r = 0, m = (wide - corner) / (front - from), l = Math.hypot(1, m);
  const line = x => corner + m * (front - x), cx = front - r, cy = line(cx) - r * l, turn = cx + r * m / l;
  const half = x => x <= from ? wide : x <= turn ? line(x) : cy + Math.sqrt(Math.max(0, r * r - (Math.min(x, front) - cx) ** 2));
  // The edge from the after end `a` to where the straight front begins, starboard as [x, half breadth].
  const round = (n = 8) => !r ? [[front, corner]] : Array.from({length: n + 1}, (_, i) => { const t0 = Math.asin(m / l), t = t0 + (Math.PI / 2 - t0) * i / n; return [cx + r * Math.sin(t), cy + r * Math.cos(t)]; });
  const face = y => { const v = Math.abs(y) - cy; return v <= 0 ? front : cx + Math.sqrt(Math.max(0, r * r - v * v)); };
  return {from, front, corner, r, turn, flat: cy, half, round, face};
})();
// The plate about a swept corner, on the side at half breadth Y(x): foot, rail and
// head are heights over the keel at a station. A quarter of an ellipse, upright at
// the head and level at the rail, as both photographs have it.
// `square`: no curve, the plate goes on whole to where the rail begins and ends there upright.
export function swept(h, {whole, open, square = false}, Y, foot, rail, head, thick = .03) {
  const n = 18, arc = square ? [[open, rail(open)], [open, head(open)], [whole, head(whole)]] : Array.from({length: n + 1}, (_, i) => { const t = i / n * Math.PI / 2, x = open + (whole - open) * Math.sin(t); return [x, rail(x) + (head(x) - rail(x)) * (1 - Math.cos(t))]; });
  const ring = [[whole, foot(whole)], [open, foot(open)], ...arc]; if (whole > open) ring.reverse();
  const at = k => ([x, v]) => [x, -Y(x) + k, v];
  h.mat('whitePlates'); h.fill(ring, at(0), {step: .3}); h.mat('white'); h.fill(ring, at(thick), {step: .3, flip: true});
  h.loft([arc.map(at(0)), arc.map(at(thick))], {both: true, ...(square && {creaseCol: [1]})});
}
// The lap close under the windows of A, from the after sweep to the forward one. st0386 has it as one thin
// dark line the whole way (px 1530 to 1900, v 953), Stuart the same just under the feet of the panes: soot and
// shade in the corner under the upper plate, as at the lap of B (structure/white-side.mjs). The painted
// pattern of the plates gave it a pale edge there, as if the upper plate lay behind the lower.
export const LAP_A = {over: .985, wide: .035, off: .003, x: [SWEEPS.aAft.whole, SWEEPS.aFore.whole]};
export function lapA(h, a, b, Y, deck) {
  const n = Math.max(1, Math.ceil((b - a) / 1.2)), xs = Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n), row = d => xs.map(x => [x, -Y(x) - LAP_A.off, deck(x) + LAP_A.over + d]);
  h.mat('hullGap'); h.loft([row(-LAP_A.wide / 2), row(LAP_A.wide / 2)], {});
}
// The same plate along any line of [x, y], outside on the right of travel.
export function hangOn(g, path, top, deep, thick = .02) {
  const side = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / d, -(b[0] - a[0]) / d]; });
  const row = (k, d) => path.map(([x, y], i) => [x + side[i][0] * k, y + side[i][1] * k, top(x) - d]);
  g.mat('whitePlates'); g.loft([row(.004, deep), row(.004, 0)], {}); g.mat('white'); g.loft([row(.004 - thick, deep), row(.004 - thick, 0)], {flip: true}); g.loft([row(.004, deep), row(.004 - thick, deep)], {both: true});
}
// The plate that hangs under the edge of a deck, from a to b.
export function hang(h, a, b, Y, top, deep, thick = .02) {
  const n = Math.max(1, Math.ceil((b - a) / 1.2)), xs = Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n), row = (k, d) => xs.map(x => [x, -Y(x) + k, top(x) - d]);
  h.mat('whitePlates'); h.loft([row(0, deep), row(0, 0)], {}); h.mat('white'); h.loft([row(thick, deep), row(thick, 0)], {flip: true}); h.loft([row(0, deep), row(thick, deep)], {both: true});
}
// Posts of the open promenade on A, inboard of the rail: 2.74 apart, with two close
// together where the after joint runs up, and begun afresh aft of it (Stuart).
export const A_POSTS = [...Array.from({length: 10}, (_, i) => 130.45 - 2.74 * i), 103.85, 103.35, ...Array.from({length: 17}, (_, i) => 101.8 - 2.74 * i)].map(placed);
export const A_ENDS =[SWEEPS.aAft.whole, SWEEPS.aFore.whole];
export const aWindows = () => A_WINDOWS.x.map(x => ({x, w: A_WINDOWS.w + 2 * FRAME, h: A_WINDOWS.h + 2 * FRAME, sill: A_WINDOWS.sill - FRAME}));

// Side lights of C between the second-class promenade and the forward well, and the
// tall lights of that promenade, from the same two photographs: 79 of 84 round ones
// in both, .10 m rms apart. They stand two frames apart, 1.83 m, in pairs with a
// small one between where there was a bath. Starboard; to port mirrored, inferred.
export const C_LIGHTS = {
  large: [67.44, 69.24, 70.25, 72.01, 73.83, 75.61, 79.28, 81.11, 82.93, 84.75, 86.58, 88.38, 92.04, 93.87, 95.71, 97.53, 101.17, 102.98, 104.83, 106.64, 108.48, 110.30, 113.97, 115.79, 117.62, 119.45, 121.28, 123.10, 126.78, 128.63, 130.33, 132.16, 133.99, 135.82, 139.50, 141.33, 143.16, 144.98, 149.55, 151.37, 152.30, 155.06, 157.82, 159.67, 161.49, 163.33, 164.28, 166.08, 167.90, 169.76, 171.58, 173.42, 175.27, 177.09, 178.93, 180.78, 182.62, 184.45, 186.31, 188.13, 189.98, 191.83, 193.69, 195.52, 197.36],
  // Two more, at 85.76 and 115.03, were false: Stuart has clean plating there and shows all others.
  small: [62.60, 64.40, 76.73, 78.36, 89.30, 91.12, 98.38, 100.26, 112.15, 113.04, 123.99, 124.94, 137.68, 138.61, 146.83, 147.81, 199.22, 201.08, 202.93],
  // Middle of the lights over the deck: 82 large ones in Stuart, each dark spot by itself.
  // 1.91 aft of x 130 and 1.79 at 190, everywhere .50 over the paint. The plan has 1.78,
  // the Shipbuilder's section 1.81. (2.03, given here for a while, was misread.)
  mid: x => 1.91 - .12 * Math.min(1, Math.max(0, (x - 130) / 60)),
  // Tall lights: middle 2.13 over the deck, .76 high. They were drawn 1.20 high.
  tall: [41.39, 42.72, 44.06, 45.39, 46.73, 48.06, 49.40, 50.73, 56.24, 57.57, 58.89, 60.22], tallH: .76, tallMid: 2.13,
};
for (const k of ['large', 'small', 'tall']) C_LIGHTS[k] = C_LIGHTS[k].map(placed);
// The front of the house. y from the middle line, both sides alike; widths outside the
// frame, heights over the deck. Read in Stuart on the planes of the plan's walls; st0261,
// nearly from ahead, has the same proportions: posts 3.34 windows of the bridge apart
// (Stuart 3.31), windows of B at 1.9, 5.0 and 7.9. The feet of the windows on A and B are
// hidden by the bulwarks, so those sills stay as they were.
// The wall of the bridge stands at 202.0, not at NARA's 202.54: there windows, roof edge
// and posts all fall on Stuart, while A and B behind and below are right already; and in
// st0386, from the side, a bridge at 202.54 would show before the wing cab, and nothing
// does. The nine windows reach 7.9 m from side to side, so it is wider than was read.
// The wing cab stands along the ship where NARA has it (197.60 to 199.61). It stood .8
// further forward to serve one line of sight in Stuart, which cannot tell .8 m forward from
// .45 inboard. Six cameras together (Stuart both sides, st0386, st0333, st0249, st0391) ask
// for -.89 +- .09 along and .36 +- .10 (starboard) to .5 inboard of NARA's 14.796: hence
// `out`. One is left over: Stuart's port cab still reads some .7 m further to starboard.
// Side window and lamp box from the after end: Stuart, st0386 and st0391.
export const FRONT = {
  bridge: {x: 202.0, plan: 202.542, half: 4.08, y: [0, .90, 1.80, 2.70, 3.60], w: .74, sill: 1.06, head: 2.00, rise: 2.46},
  cab: {a: 197.60, b: 199.611, out: 14.44, rise: 2.16, sill: 1.08, head: 1.91, side: [198.34, 199.06], lamp: {a: -.15, b: 1.05, lo: .05, hi: .70, deep: .80}},
  // Edge of the plate that hangs under the bridge, its wings and the cabs.
  foot: .28,
  // A again, dark edge to dark edge: .60 to .66 in Stuart, .65 in st0261. It was .68, and
  // a border .05 wide was drawn round that which neither photograph shows (note 4).
  // What is dark from edge to edge is the cast flange on the face of the plate, `frame`;
  // w, sill and head are the hole behind it, .02 smaller all round but .03 at the foot
  // (inferred: it must hide the edge). Heights of the frame from st0339, taken 5 m from the
  // first window, where feet and heads both show: foot 1.255 to 1.28, head 2.40 to 2.41 on
  // six windows, by the camera solved for front-of-a (38 readings, 1.7 dots). The 1.18 and
  // 2.315 before came from the same print with a camera whose middle lay 220 dots too high.
  // Stuart gave 2.20: there the bulwark hides the feet, .1 is four dots, and the heads fall
  // from 2.21 at starboard to 1.94 at port. In st0261 the heads of A stand .36 higher over
  // their deck than those of B over theirs (2.36 with B at 2.00).
  A: {x: 199.313, y: [1.04, 2.54, 3.65, 5.83, 7.50], w: .60, sill: 1.30, head: 2.385, frame: {w: .64, foot: 1.27, head: 2.405}},
  B: {x: 202.165, y: [1.96, 5.19, 7.92], w: .54, head: 2.00},
  posts: 2.93,
};
// Bridge, wings and cabs of the plan put where the photographs have them.
function bridgeFront({rooms, walls, roofs = []}, wing, strips = []) {
  const {bridge: n, cab: c} = FRONT, was = rooms.find(r => r.id === 'navigation-bridge'), half = was.hi; if (was.b === n.x) return;
  const back = n.plan - n.x, X = x => x > 201 ? x - back : x, Y = y => Math.abs(Math.abs(y) - half) < .02 ? Math.sign(y) * n.half : y;
  for (const w of walls.filter(w => w.room === 'navigation-bridge')) {
    if (w.opening && w.p[1] === w.q[1]) for (const k of ['start', 'end']) w.opening[k] = X(w.opening[k]);
    for (const v of [w.p, w.q]) { v[0] = X(v[0]); v[1] = Y(v[1]); }
    if (w.rise) w.rise = n.rise;
  }
  const ringed = (id, at) => { for (const r of [...rooms, ...roofs].filter(r => r.id === id)) { if (r.ring) r.ring = r.ring.map(at); for (const k of ['a', 'b']) if (typeof r[k] === 'number') r[k] = at([r[k], 0])[0]; } };
  ringed('navigation-bridge', ([x, y]) => [X(x), Y(y)]);
  // Wheelhouse and bridge have one roof at one height: NARA's profile draws one line over
  // both, and in Stuart one line runs from the front corner of the bridge aft to the edge of the
  // officers' house (note 10). The plan data had the wheelhouse .23 higher, by itself.
  for (const r of [...rooms, ...roofs]) if (r.id === 'boat-wheelhouse') r.rise = n.rise;
  for (const w of walls) if (w.room === 'boat-wheelhouse' && w.rise) w.rise = n.rise;
  // The deck under it ends with it.
  for (const t of strips) if (t.name === 'Bridge wings') { t.b = n.x; t.at = t.at.filter(p => p[0] < n.x); t.at.push([n.x, n.half, ...t.at.at(-1).slice(2)]); }
  Object.assign(was, {b: n.x, lo: -n.half, hi: n.half, rise: n.rise});
  // The roofs of the plan carry the height too, for whatever stands on them.
  for (const r of roofs) if (r.id === 'navigation-bridge') Object.assign(r, {lo: -n.half, hi: n.half, rise: n.rise}); else if (/-cab$/.test(r.id)) r.rise = c.rise;
  for (const id of ['starboard-cab', 'port-cab']) {
    const r = rooms.find(r => r.id === id), {a, b} = r, at = x => Math.abs(x - a) < .02 ? c.a : Math.abs(x - b) < .02 ? c.b : x;
    // The outer side moves in and takes the windows of front and after wall with it.
    const far = Math.max(-r.lo, r.hi), near = Math.min(Math.abs(r.lo), Math.abs(r.hi)), out = y => Math.abs(y) > near + .02 ? Math.round((y - Math.sign(y) * (far - c.out)) * 1e3) / 1e3 : y;
    for (const w of walls.filter(w => w.room === id)) {
      const along = w.p[1] === w.q[1], o = w.opening, inner = x => Math.min(Math.abs(x - a), Math.abs(x - b)) < .02 ? at(x) : x < (a + b) / 2 ? c.side[0] : c.side[1];
      for (const v of [w.p, w.q]) { v[0] = along ? inner(v[0]) : at(v[0]); v[1] = out(v[1]); }
      if (o) { Object.assign(o, along ? {start: c.side[0], end: c.side[1]} : {start: out(o.start), end: out(o.end)}); Object.assign(o, {sill: c.sill, height: Math.round((c.head - c.sill) * 1e3) / 1e3}); }
      if (w.rise) w.rise = c.rise;
    }
    ringed(id, ([x, y]) => [at(x), out(y)]); Object.assign(r, {a: c.a, b: c.b, lo: out(r.lo), hi: out(r.hi), rise: c.rise});
    for (const f of roofs) if (f.id === id) Object.assign(f, {lo: out(f.lo), hi: out(f.hi)});
  }
  // The sweep of the wings keeps its form between its two new ends.
  if (wing) { const [x0] = wing.curve[0], x1 = wing.curve.at(-1)[0]; for (const p of wing.curve) { const t = (p[0] - x0) / (x1 - x0); p[0] = c.b + (n.x - c.b) * t; p[1] += (n.half - half) * t; } }
}
// Windows in the sides of the A and B houses at their forward corner. On A a casing round
// the stairs stands before this wall (STAIR_CASE below), so none can be seen in Stuart.
// What was read there as a window of A-7, at 194.0, is the doorway of that casing: on
// its side the same dark oblong lies at 195.95 to 196.85, 2.07 high, right at the
// landing. So the wall has no window; NARA draws none. On B two dark openings: one for
// B-5, where the plan data had two, and that of the passage. To port inferred.
const BARE = {A: [194.0, 195.6, 197.2, 198.6], B: [201.3]}, B5 = [199.56, 200.15, 200.69];
// Round of the forward corners of the houses on the boat deck, A and B (NARA, all three
// decks: 12 to 15 dots of 39.5 to the metre; Stuart and st0261: soft edges).
export const CORNER = .3;
// The casing of the stairs from B to the boat deck, on A. NARA draws the two flights and
// no walls. Two photographs from different sides show a plate that closes them off
// from ahead: its outer edge is on one ray in Stuart (px 2583.6, 1920) and on another in
// st0261 (px 312, 480; camera from 22 windows, 2.4 px rms, and .3 inboard by the door
// of `A_SCREEN`), and they meet at x 198.2 to 199.0, y 10.4 to 10.8. That is the forward end and
// the outer side of the stair well of the plan (198.70, 10.73), so it goes round that.
// `door` is where the outer side is open, moved .17 aft onto the landing.
export const STAIR_CASE = {x: 198.80, y: 10.80, door: [195.78, 196.66], head: 2.07};
// The screen that closes the glazed promenade of A at its forward end: straight out from
// the house, then slanting aft to the side. NARA has it, both sides, with its door;
// Stuart shows it lit behind the swept corner, which made that look square, with a dark
// window in the slant; st0261 shows the same two dark openings. The door as in Stuart.
// Its outer end closes on the plate just abaft the sweep: that it does is inferred. The plan
// has 192.45, which since the sweep was read anew would stand free in the opening, with a gap.
export const A_SCREEN = {x: 193.33, knee: 12.60, side: SWEEPS.aFore.whole - .06, door: [11.15, 11.83], head: 2.02, window: {from: .42, w: .67, head: 2.0, sill: 1.05}};
function corner(of) {
  for (const d of ['A', 'B']) for (const w of of(d).walls) {
    const o = w.opening; if (!(o?.sill > 0) || w.p[1] !== w.q[1] || Math.abs(Math.abs(w.p[1]) - 9.5) > .3) continue;
    const m = (o.start + o.end) / 2; if (BARE[d].some(x => Math.abs(x - m) < .15)) { delete w.opening; continue; }
    if (d === 'B' && Math.abs(m - B5[0]) < .1) {
      const {start, end} = o; for (const q of of('B').walls) if (q.p[1] === w.p[1] && q.q[1] === w.p[1]) for (const v of [q.p, q.q]) v[0] = Math.abs(v[0] - start) < .002 ? B5[1] : Math.abs(v[0] - end) < .002 ? B5[2] : v[0];
      Object.assign(o, {start: B5[1], end: B5[2], status: 'photograph'});
    }
  }
}
// Moves the windows of one cross wall, and the ends of the blank pieces beside them.
function cross(walls, {x, y, w, sill, head}) {
  const on = walls.filter(q => Math.abs(q.p[0] - x) < .02 && Math.abs(q.q[0] - x) < .02), ends = new Map(), key = v => Math.round(v * 1e3);
  for (const q of on.filter(q => q.opening?.sill > 0)) {
    const o = q.opening, c = (o.start + o.end) / 2, to = Math.sign(c) * y.reduce((a, b) => Math.abs(b - Math.abs(c)) < Math.abs(a - Math.abs(c)) ? b : a), s = Math.round((to - w / 2) * 1e3) / 1e3, e = Math.round((to + w / 2) * 1e3) / 1e3;
    ends.set(key(o.start), s); ends.set(key(o.end), e); const foot = sill ?? o.sill; Object.assign(o, {start: s, end: e, sill: foot, height: Math.round((head - foot) * 1e3) / 1e3, status: 'photograph'});
  }
  for (const q of on) for (const v of [q.p, q.q]) v[1] = ends.get(key(v[1])) ?? v[1];
}
// A light whose glass would lie across a partition of the plan moves clear of it, to the
// side it is on, .25 m at most: LIGHTS_LEFT says which.
export const LIGHTS_LEFT = [];
export function lights(ports, walls) {
  const cuts = walls.filter(w => Math.abs(w.p[0] - w.q[0]) < .05 && Math.max(Math.abs(w.p[1]), Math.abs(w.q[1])) > 12.6);
  const clear = (x, side, half) => { const near = cuts.filter(w => Math.sign(w.p[1] + w.q[1]) === side).reduce((a, w) => Math.abs(w.p[0] - x) < Math.abs(a - x) ? w.p[0] : a, Infinity), d = x - near; return Math.abs(d) < half ? Math.round((near + (d < 0 ? -half : half)) * 1e3) / 1e3 : x; };
  const row = p => p.d === 'C' && (p.row === 'Upper deck' || p.row === 'second-class promenade');
  for (const side of [-1, 1]) {
    const old = ports.filter(p => row(p) && p.side === side), size = {tall: p => p.kind === 'box', large: p => p.kind === 'oval', small: p => p.kind === 'round'};
    for (const p of old) ports.splice(ports.indexOf(p), 1);
    for (const k of ['tall', 'large', 'small']) for (const x of C_LIGHTS[k]) {
      const like = old.filter(size[k]).reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a), p = {...like, x, id: `C-${k}-${x.toFixed(2)}`, status: side < 0 ? 'photograph' : 'inferred', comparison: null};
      p.x = clear(x, side, p.w / 2 + .05); if (p.x !== x) LIGHTS_LEFT.push({x: p.x, want: x, side, why: 'partition of the plan'});
      const mid = k === 'tall' ? C_LIGHTS.tallMid : C_LIGHTS.mid(x); Object.assign(p, {h: mid, z: like.z + mid - like.h});
      if (k === 'tall') Object.assign(p, {b: C_LIGHTS.tallH, rz: C_LIGHTS.tallH / 2});
      ports.push(p);
    }
  }
}

// The lights of the forecastle to port, read in st0333 (Titanic from her port bow):
// sixteen, where starboard has fifteen, and not opposite them. The middle of each dark
// spot, its ray cut with the flaring shell. Twelve do stand opposite one, all of them
// read .08 to .25 further aft than it, so the places are good to about .2. They were the starboard row mirrored (owner's note 12). Heights are those of the row
// to starboard: the two photographs differ by .17 at the well and by .03 at the stem.
export const FORE_PORT = [222.20, 224.70, 225.48, 227.07, 228.59, 229.34, 231.58, 233.86, 236.73, 238.81, 240.91, 242.93, 245.61, 247.99, 249.82, 252.27];
function portForecastle(ports) {
  const row = side => ports.filter(p => p.d === 'C' && p.x > 221 && p.side === side).sort((a, b) => a.x - b.x), star = ports ? row(-1) : [], old = ports ? row(1) : [];
  if (!star.length || !old.length || old[0].own) return;
  const at = (k, x) => { let i = 1; while (i < star.length - 1 && x > star[i].x) i++; const [a, b] = [star[i - 1], star[i]]; return a[k] + (b[k] - a[k]) * (x - a.x) / (b.x - a.x); };
  for (const p of old) ports.splice(ports.indexOf(p), 1);
  for (const x of FORE_PORT) ports.push({...old[0], id: `C-fore-port-${x.toFixed(2)}`, path: `C/forecastle/C-fore-port-${x.toFixed(2)}`, x, z: at('z', x), h: at('h', x), y: -at('y', x), source: 'st0333', status: 'photograph', mirrored: false, comparison: null, own: true});
}

// Puts all of it into one set of readings: the plan and the readings of the front
// each hold a copy of the windows and of the walls of B.
export function fit(data, walls) {
  Object.assign(data.weather, {windows: aWindows(), a: A_ENDS[0], b: A_ENDS[1]});
  // Only the plan names the rows; front.mjs shows its own copy when it is drawn alone.
  if (data.ports?.some(p => p.row === 'Upper deck')) lights(data.ports, data.houses.C.walls);
  // The lights of the forecastle were read in Stuart with an older camera. All fifteen
  // again with the last one, each ray cut with the flaring shell itself: .75 further aft
  // at the well, .2 towards the stem, and .15 to .5 higher.
  const aft = [[223, -.75], [231.8, -.77], [234, -.60], [237.5, -.55], [239.5, -.40], [241.3, -.20], [253, -.20]];
  for (const p of data.ports ?? []) if (p.d === 'C' && p.x > 221 && !p.moved) { // both copies: only the plan's names its rows (#1897)
    let i = 1; while (i < aft.length - 1 && p.x > aft[i][0]) i++; const [a, b] = [aft[i - 1], aft[i]], t = Math.min(1, Math.max(0, (p.x - a[0]) / (b[0] - a[0]))), up = .14 + (p.x - 223) * .0135;
    Object.assign(p, {x: p.x + a[1] + (b[1] - a[1]) * t, z: p.z + up, h: p.h + up, moved: true});
  }
  portForecastle(data.ports);
  const of = d => data.houses?.[d] ?? data[d];
  bridgeFront(of('boat'), data.wing, data.strips?.boat); corner(of);
  // The strip of A ends at its front and draws in with its edge.
  for (const t of data.strips?.A ?? []) if (t.b > A_FORE.front + .01) {
    const j = t.at.findIndex(p => p[0] >= A_FORE.front), [p, q] = [t.at[j - 1], t.at[j]], on = x => p.map((v, i) => i ? v + (q[i] - v) * (x - p[0]) / (q[0] - p[0]) : x);
    t.at = [...t.at.filter(v => v[0] < A_FORE.front - .01), ...[A_FORE.front - .75, A_FORE.front - .3, A_FORE.front].filter(x => x > p[0] + .01).map(on)];
    for (const v of t.at) if (v[0] > A_FORE.from) v[1] = Math.min(v[1], A_FORE.half(v[0]) - .1);
    t.b = A_FORE.front;
  }
  cross(of('A').walls, FRONT.A); cross(of('B').walls, FRONT.B); cross(of('boat').walls, FRONT.bridge);
  return seat(walls, data.houses?.B?.rooms);
}

// Sets the windows of the side of B into walls of the plan, in place. Each window
// of the plan takes the size and place of the nearest one measured, but stays in its
// own room: the partitions were read from the plan and the beds stand by them.
// To port only st0395 looks along the side, too slant to measure windows of B; it does
// show the tall lights of C as eight and four, like starboard. So port has the sizes of
// starboard, inferred, and its places where the plan has a window across from one. Where
// the plan's port row is its own (17 windows from x 63 to 87) it keeps the plan's
// spacing, moved as far as the windows across from it. Says what could not be met.
// A partition that would stand in a window gives way to it: its last half metre slants to
// the pier beside the window (owner's answer on board 2223, note 2198). The plan is read to
// about .2, the windows of the photographs to .05, so it is the partition that yields. Its
// foot, the corner of both rooms and the walls of the side beside it move as one.
export const CRANKED = []; const KNEE = .5, MOST = .3;
function crank(walls, rooms, onSide, star, mid) {
  const R = v => Math.round(v * 1e3) / 1e3, is = (p, x, y) => Math.abs(p[0] - x) < .011 && Math.abs(p[1] - y) < .011;
  for (const w of walls.filter(w => onSide(w) && w.opening && (!w.opening.type || w.opening.type === 'window'))) {
    const c = mid(w), y = w.p[1], near = star.reduce((a, b) => Math.abs(b.c - c) < Math.abs(a.c - c) ? b : a), pair = Math.abs(near.c - c) < .12, want = pair ? near.m.x : c + near.m.x - near.c, half = near.m.w / 2 + .06;
    for (const t of walls.filter(t => Math.abs(t.p[0] - t.q[0]) < .01 && !t.opening && Math.abs(t.p[1] - t.q[1]) > KNEE + .1 && (is(t.p, t.p[0], y) || is(t.q, t.q[0], y)))) {
      const x = t.p[0], ahead = x > c, to = R(want + (ahead ? half : -half)), by = to - x; if (Math.abs(x - c) > 1 || (ahead ? by < .005 : by > -.005) || Math.abs(by) > MOST) continue;
      const knee = R(y - Math.sign(y) * KNEE);
      for (const v of walls.filter(v => v !== t && Math.abs(v.p[0] - v.q[0]) < .01 && !v.opening && (is(v.p, x, y) || is(v.q, x, y))).concat(t)) {
        const foot = is(v.p, x, y) ? 'p' : 'q', far = foot === 'p' ? 'q' : 'p'; if (Math.abs(v[far][1] - y) < KNEE) continue;
        walls.push({...v, [far]: [v[far][0], knee], [foot]: [to, y], cranked: true}); v[foot] = [v[foot][0], knee];
      }
      for (const v of walls) if (onSide(v) && v.p[1] === y) for (const e of ['p', 'q']) if (is(v[e], x, y)) v[e] = [to, y];
      for (const r of rooms) { const i = r.ring.findIndex(p => is(p, x, y)); if (i < 0) continue; const n = r.ring.length, before = Math.abs(r.ring[(i + n - 1) % n][0] - x) < .011; r.ring.splice(i, 1, ...(before ? [[r.ring[i][0], knee], [to, y]] : [[to, y], [r.ring[i][0], knee]])); }
      CRANKED.push({x, to, y, knee, window: want});
    }
  }
}
export function seat(walls, rooms = [], Y = [13.564, 13.78]) {
  const onSide = w => w.p[1] === w.q[1] && Y.some(y => Math.abs(Math.abs(w.p[1]) - y) < .02), told = [];
  const mid = w => (w.opening.start + w.opening.end) / 2;
  const star = walls.filter(w => onSide(w) && w.p[1] < 0 && w.opening && w.opening.type !== 'door').map(w => { const c = mid(w); return {c, m: B_WINDOWS.reduce((a, b) => Math.abs(b.x - c) < Math.abs(a.x - c) ? b : a)}; });
  crank(walls, rooms, onSide, star, mid);
  const runs = new Map();
  for (const w of walls) if (onSide(w)) { const k = w.room + '/' + w.p[1]; (runs.get(k) ?? runs.set(k, []).get(k)).push(w); }
  for (const run of runs.values()) {
    const at = w => [Math.min(w.p[0], w.q[0]), Math.max(w.p[0], w.q[0])], back = run[0].p[0] > run[0].q[0], y = run[0].p[1];
    run.sort((a, b) => at(a)[0] - at(b)[0]);
    // Walls of one room that follow on each other, from corner to corner.
    for (let i = 0; i < run.length;) {
      let j = i + 1; while (j < run.length && Math.abs(at(run[j])[0] - at(run[j - 1])[1]) < .011) j++;
      const row = run.slice(i, j), [lo, hi] = [at(row[0])[0], at(row.at(-1))[1]], old = row.filter(w => w.opening?.type === 'window' || w.opening && !w.opening.type); i = j;
      if (!old.length || row.some(w => w.opening && !old.includes(w))) continue;
      const wins = old.map(w => {
        const c = mid(w), pair = star.find(o => Math.abs(o.c - c) < .12);
        if (pair) return {w, was: c, m: pair.m, want: pair.m.x, seen: y < 0};
        // To port without a fellow: moved as the windows across from it moved.
        const near = star.reduce((a, b) => Math.abs(b.c - c) < Math.abs(a.c - c) ? b : a); return {w, was: c, m: near.m, want: c + near.m.x - near.c, seen: false};
      });
      wins.forEach(v => { v.half = v.m.w / 2; v.x = Math.min(hi - v.half - .06, Math.max(lo + v.half + .06, v.want)); });
      if (wins.some((v, k) => v.half * 2 + .12 > hi - lo || k && v.x - v.half < wins[k - 1].x + wins[k - 1].half + .05)) { told.push({x: wins[0].was, y, why: 'no room'}); continue; }
      for (const v of wins) if (Math.abs(v.x - v.want) > .005) told.push({x: v.x, want: v.want, y, why: 'partition of the plan'});
      const blank = row.find(w => !w.opening) ?? {...row[0], opening: undefined}, piece = (a, b, opening) => { const o = {...(opening ? opening.w : blank), p: [back ? b : a, y], q: [back ? a : b, y]}; if (opening) o.opening = {...opening.w.opening, start: a, end: b, sill: opening.m.sill, height: opening.m.h, status: opening.seen ? 'photograph' : 'inferred'}; else delete o.opening; return o; };
      const R = v => Math.round(v * 1e3) / 1e3, fresh = []; let from = lo;
      for (const v of wins) { const a = R(v.x - v.half), b = R(v.x + v.half); fresh.push(piece(from, a), piece(a, b, v)); from = b; }
      fresh.push(piece(from, hi)); const first = Math.min(...row.map(w => walls.indexOf(w)));
      for (const w of row) walls.splice(walls.indexOf(w), 1);
      walls.splice(Math.min(first, walls.length), 0, ...(back ? fresh.reverse() : fresh));
    }
  }
  return told;
}
