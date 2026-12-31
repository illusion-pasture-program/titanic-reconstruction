// The armchair of B-58: mahogany with pale lines on its edges, a bent back with
// a splat of five ribs through an eight-sided boss, open arms, a stuffed seat in
// the trellis silk of the sofa. See crew/props/chair-arm-b58.md.
//
// Sizes in metres, read from H1728 with the room's own camera; both halves of
// the chair, taken as mirror images, gave the depth. Its foot, front rail and
// edges lie within about 1 pixel (3 mm). "Inferred" where it says so.
//
// The side chair (chair-side-b58, another maker) has the same back, front legs,
// cloth and gimp. It differs so: no arms, posts or low side rails; its stiles go
// straight up; its seat has straighter sides. Everything both need is in
// _chair-b58.mjs and _cloth_b58.py.
// TRIAL of `speed` for #1313, woven silk: a copy of chair-arm-b58, whose maker owns the form.
//   node fresh/bench.mjs silk-chair --dir fresh/crew/speed/silk
import {place, unit, sub, add, mul, dot, cross} from '../../../ship/core.mjs';
import {WOOD, LINE, Z, stick, splat, seat, frame, gimp, under, roller, smooth, through, along, outward} from './_chair-b58.mjs';

// --- the back: a stile on each side, turned to the middle of the chair --------------
const TOP = .903, CREST = .862, RAIL = [.505, .534], PHI = .52, SAG = .070;
const ACROSS = [Math.sin(PHI), Math.cos(PHI), 0], FRONT = [Math.cos(PHI), -Math.sin(PHI), 0];
// Middle of a stile's front face by height: [x, y]. Below the seat the leg sweeps back and out.
const STILE = [[0, [-.2443, .1871]], [.10, [-.2275, .1780]], [.22, [-.2095, .1688]], [.34, [-.1975, .1622]], [.44, [-.1925, .1595]], [.534, [-.1925, .1600]], [.68, [-.2075, .1690]], [.903, [-.2333, .1848]]];
const stileAt = (() => { const C = through(STILE.map(([z, [x, y]]) => [x, y, z]), 6).map(([x, y, z]) => [z, [x, y]]); return z => along(C, z); })();
// The front of the back at a height, t from -1 (its right) to 1: an arc in plan, `out` before it.
const arc = (t, z, out = 0) => { const [x, y] = stileAt(z), w = .0125, xe = x + w * ACROSS[0], ye = y + w * ACROSS[1], n = arcOut(t, z); return [xe - SAG * (ye / .1957) * (1 - t * t) + n[0] * out, ye * t + n[1] * out, z]; };
const arcOut = (t, z) => { const s = 2 * SAG / .1957 * t; return unit([1, -s, 0]); };
const half = z => stileAt(z)[1] + .0125 * ACROSS[1];

// --- the seat, seen from above: from the middle of the front round to the middle of the back
const HALF = through([[.2545, 0], [.2527, .06], [.2475, .12], [.2415, .17], [.2350, .2130], [.2290, .2340], [.2170, .2450], [.1980, .2510], [.1400, .2600], [.0700, .2640], [.0000, .2600], [-.0600, .2510], [-.1100, .2350], [-.1600, .2135], [-.1900, .1965], [-.2100, .1800], [-.2230, .1580], [-.2370, .1080], [-.2470, .0520], [-.2500, 0]], [2, 2, 2, 2, 1, 1, 1, 2, 2, 2, 2, 2, 2, 1, 1, 1, 2, 2, 2]);
const RING = [...HALF, ...HALF.slice(1, -1).reverse().map(([x, y]) => [x, -y])];
const WOODEN = [.400, .429];                       // the show wood; the rail goes on under the cloth to .46, inferred
// The side of the stuffing: over the gimp, out a little, in again over the stitched roll.
// The brow is sharp: the upright border and the flat top take the light quite differently in H1728.
const SIDE = [[-.0030, .4285], [.0002, .440], [.0018, .454], [.0016, .4665], [-.0012, .4740], [-.0062, .4785], [-.0150, .4802]];
// How the top lies: read from the sprigs of the cover, equally spaced in truth, with the brow and the back edge seen in H1728. It falls 40 mm to the back.
const rise = (x, y) => .5072 + .0826 * x - .2985 * (x * x + y * y) - SIDE.at(-1)[1];

// --- the arms -------------------------------------------------------------------------
const ARM = through([[-.2345, .1890, .8720], [-.2345, .1908, .8450], [-.2340, .1940, .8113], [-.2140, .2053, .7440], [-.1700, .2300, .7160], [-.0900, .2430, .7125], [.0300, .2445, .7210], [.1000, .2432, .7265], [.1830, .2400, .7284]], [3, 2, 5, 5, 3, 3, 2, 3]);
// Width and thickness by share of its stations. At the head it dies away on the side of the stile.
const ARMW = [[0, .006], [.12, .017], [.2, .026], [.27, .025], [.42, .0195], [.65, .0185], [.87, .0225], [1, .0280]], ARMH = [[0, .004], [.12, .014], [.2, .025], [.3, .0300], [1, .0306]];
const POST = through([[.2350, .2352, .4300], [.2350, .2352, .5040], [.2265, .2352, .5320], [.1975, .2352, .5630], [.1830, .2352, .5970], [.1800, .2352, .6400], [.1800, .2352, .7080]], [2, 4, 5, 5, 2, 2]);
const POSTBACK = through([[.1910, .4000], [.1910, .4800], [.1840, .5120], [.1640, .5430], [.1535, .5800], [.1510, .6300], [.1510, .7100]], 6).map(([x, z]) => [z, x]);
const STAY = through([[.1950, .2430, .5595], [.1650, .2525, .5568], [.1150, .2560, .5540], [.0500, .2560, .5512], [-.0800, .2441, .5432], [-.1500, .2180, .5392], [-.2060, .1860, .5355]], [2, 2, 2, 4, 3, 3]);

export default {
  name: 'silk-chair', label: 'Armchair in the French style of Louis XVI',
  evidence: 'Harland & Wolff H1728 (Titanic, B-58, 1912); the same chair on Olympic from behind: H1604', status: 'photograph',
  note: 'Shape and pattern measured from the photograph. Inferred: mahogany and pale inlaid lines (only their tones are seen), the old gold of the silk, depth of the rails, everything underneath. Maker not proved; H. P. Mutters & Zoon of The Hague furnished rooms of this group.',
  mount: 'floor', budget: 11000, wear: 1,
  material: WOOD,
  look: [0, 0, .55],
  photos: [
    {file: 'harland-wolff/H1728.jpg', crop: [650, 555, 900, 908], note: 'B-58, 1912', light: 'day', shift: true, points: [
      [-.226, -.198, TOP, 683.5, 583.5], [-.226, .198, TOP, 793.8, 577], [-.1997, -.1464, .534, 702, 699.5], [-.1997, .1464, .534, 783.8, 692], [-.1997, .1464, .505, 783.8, 699.6],
      [-.2385, -.198, 0, 682, 863], [-.2385, .198, 0, 792, 843.6], [.235, -.2526, .391, 725.5, 818], [.235, -.2187, .391, 737.6, 816.3], [.235, -.2526, .434, 726, 801.8],
      [.235, -.2447, .509, 728, 775], [.18, -.2445, .6835, 720, 702], [.18, -.2266, .6835, 726, 702]]},
    {file: 'harland-wolff/H1604.jpg', crop: [150, 540, 340, 898], note: 'The same chair, Olympic', light: 'day'},
    {file: 'harland-wolff/H1603.jpg', crop: [590, 500, 770, 730], note: 'Its side chair, Olympic', light: 'day'},
    {file: 'harland-wolff/H1728.jpg', crop: [180, 560, 660, 908], note: 'Sofa and side chairs, B-58', light: 'day'}],
  // Its place read from H1728: 138.147, 11.259, turned 1.278. The older kind stands at 138.15, 11.20, turned 1.255.
  as: {'first/armchair': {at: [.055, .021, 0], turn: .023}},

  draw(g, p) {
    const cloth = p.sheet('cloth'), braid = p.sheet('gimp');
    cloth.material.silk = true; // what p.sheet('cloth', {silk: true}) will do
    back(g); stuffing(g, cloth, braid);
    for (const mirror of [false, true]) g.at(place(0, 0, 0, 0, {mirror}), () => { stile(g); frontLeg(g); arm(g); });
    const inner = outward(RING).map((o, i) => [RING[i][0] - o[0] * .024, RING[i][1] - o[1] * .024]);
    under(g, {ring: inner, z: .438, x: [-.226, .231], y: [-.205, .205], blocks: [1, -1].flatMap(s => [{p: [.212, s * .222], sx: -1, sy: -s, lo: .407, hi: .436}, {p: [-.196, s * .165], sx: 1, sy: -s, lo: .407, hi: .436}])});
  },
};

function stile(g) {
  const at = z => { const [x, y] = stileAt(z), k = z < .44 ? 1 - z / .44 : 0; return {p: [x, y, z], a: ACROSS, b: FRONT, w: z < .44 ? .0290 - .0040 * k : .0285, d: z < .44 ? .030 - .0055 * k : .030 - .009 * Math.min(1, (z - .44) / .10)}; };
  stick(g, [0, .05, .11, .18, .26, .34, .40].map(at), {ends: 's'});
  stick(g, [.40, .47, .534, .62, .70, .78, .832].map(at), {line: 'fr fl'});
  // The block at the head, a little wider, a pale line round its foot.
  const wide = (z, w, d, f = 0) => { const s = at(z); return {...s, p: add(s.p, mul(FRONT, f)), w, d}; };
  stick(g, [wide(.832, .0318, .0250, .0014), wide(.8345, .0318, .0250, .0014)], {wood: LINE, ends: 'se'});
  stick(g, [wide(.8345, .0312, .0240, .0010), wide(.87, .0312, .0240, .0010), wide(TOP + .0005, .0312, .0240, .0010)], {line: 'fr fl', ends: 'e'});
}

function back(g) {
  const run = (z0, z1, out, d, n, t0 = -1, t1 = 1, o = {}, bow = [0, 0]) => stick(g, Array.from({length: n + 1}, (_, i) => { const t = t0 + (t1 - t0) * i / n, b = arcOut(t, z0), lo = z0 + bow[0] * (1 - t * t), hi = z1 + bow[1] * (1 - t * t), z = (lo + hi) / 2, q = arc(t, z, out); return {p: q, a: Z, b, w: hi - lo, d}; }), o);
  const inn = z => 1 - .0165 / half(z);           // into the stiles, which stand slantwise
  // Crest: deeper in the middle, and there a raised tablet.
  run(CREST, TOP - .0006, -.0024, .0190, 14, -inn(.88), inn(.88), {c: .002}, [-.0095, .0022]);
  run(.8515, TOP + .0034, .0020, .0240, 8, -.088 / half(.88), .088 / half(.88), {ends: 'se', c: .0022});
  // Lower rail with its tablet.
  run(...RAIL, -.0026, .0175, 12, -inn(.52), inn(.52), {line: 'fr fl', c: .002});
  run(RAIL[0] - .0015, RAIL[1] + .0015, .0018, .0235, 4, -.056 / half(.52), .056 / half(.52), {ends: 'se', c: .002});
  // Plinths and the splat between them.
  for (const [a, b] of [[.532, .5475], [.8365, .8560]]) run(a, b, .0008, .0205, 4, -.0545 / half(a), .0545 / half(a), {ends: 'se', c: .0018});
  const on = (u, z) => arc(u / half(z), z, -.0015);
  splat(g, {foot: u => on(u, .546), head: u => on(u, .838), out: u => arcOut(u / half(.69), .69), pitch: .0235, rib: .0112, deep: .0145, at: .493, boss: .0850, thick: .0205, proud: .0022});
}

function frontLeg(g) {
  const s = (z, x, y, w) => ({p: [x, y, z], a: [0, 1, 0], b: [1, 0, 0], w, d: w});
  stick(g, [s(0, .2300, .2358, .0232), s(.02, .2302, .2358, .0236), s(.20, .2322, .2356, .0278), s(.389, .2343, .2356, .0322)], {ends: 's', c: .0016});
  const band = (z, h) => stick(g, [s(z, .2356, .2356, .0349), s(z + h, .2356, .2356, .0349)], {wood: LINE, ends: 'se', c: .0008});
  band(.3885, .0026); stick(g, [s(.391, .2350, .2356, .0340), s(.4315, .2350, .2356, .0340)], {c: .0012}); band(.4312, .0026);
}

function arm(g) {
  // The front leg goes on above the seat, sweeps back and carries the arm.
  const F = POST.map((q, i) => { const t = unit(sub(POST[Math.min(POST.length - 1, i + 1)], POST[Math.max(0, i - 1)])); const b0 = cross([0, 1, 0], t), b = unit(b0[0] < 0 ? mul(b0, -1) : b0); let d = .02; while (d < .05 && q[0] - b[0] * d > along(POSTBACK, q[2] - b[2] * d)) d += .0003; return {p: q, a: [0, 1, 0], b, w: .0212 - .0024 * Math.min(1, Math.max(0, (q[2] - .50) / .09)), d}; });
  stick(g, F, {line: 'fr fl', c: .0014});
  // The arm: b, its top, is what is square to its run and to the level across.
  const N = ARM.length, A = ARM.map((q, i) => {
    const t = unit(sub(ARM[Math.min(N - 1, i + 1)], ARM[Math.max(0, i - 1)])), k = i / (N - 1), f = smooth(Math.min(1, Math.max(0, (k - .18) / .32))), flat = unit([-t[1], Math.max(.05, t[0]), 0]), a = unit(add([-.12 * (1 - f), 1 - f, 0], mul(flat, f)));
    return {p: q, a, b: unit(cross(t, a)), w: along(ARMW, k), d: along(ARMH, k)};
  });
  stick(g, A, {c: .0022, ends: 's'});
  roller(g, [.1835, .2400, .7114], unit([.0375, .999, 0]), .0170, .0284);
  // The low rail above the edge of the seat; its front is the outer side.
  const M = STAY.length, S = STAY.map((q, i) => { const t = unit(sub(STAY[Math.min(M - 1, i + 1)], STAY[Math.max(0, i - 1)])), b = unit([t[1], -t[0], 0]); return {p: [q[0], q[1], q[2] - .01365], a: Z, b, w: .0273, d: .0150}; });
  stick(g, S, {c: .0018});
}

function stuffing(g, cloth, braid) {
  const [lo, hi] = WOODEN;
  frame(g, {ring: RING, sec: [[-.0012, lo], [0, lo + .0014], [0, hi - .0012], [-.0012, hi], [-.0060, hi], [-.0240, .436], [-.0240, lo]]});
  const made = seat(g, cloth, {ring: RING, side: SIDE, crown: 0, phase: [.0487, -.0442], mid: [.02, 0], rise});
  const line = [...RING, RING[0]].map(([x, y], i) => { const o = made.out[i % RING.length]; return {p: [x - o[0] * .0005, y + 0 - o[1] * .0005, .4345], n: [o[0], o[1], .1], up: [-o[0] * .2, -o[1] * .2, 1]}; });
  gimp(g, braid, line, {high: .0105, rise: .0016});
}
