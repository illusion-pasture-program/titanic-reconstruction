// The barrow in which trimmers wheeled coal from the bunker doors to the
// furnaces: a tapered tray of plate on a frame bent from one length of steel
// tube. The tube makes a loop round the front of the wheel, carries the bearings, dips
// to the floor as the two legs and ends in the handles.
//
// No picture of one on Titanic or Olympic is known. Two of one pattern stand in
// the stokehold of Aquitania (Diggle 1930, plate 58), one of them being tipped.
// Camera and sizes were solved from both together; crew/props/coal-barrow.md
// says how well, and what is inferred.
//
// Below, x is measured from the AXLE, forward positive, as it was solved; the
// drawing is then moved by AX, so that the origin is the floor under the middle
// of the whole. x out of the front (the wheel), y to the right of whoever faces
// it, z up. A man pushes it from -x.
import {place, add, sub, mul, dot, cross, unit, len} from '../core.mjs';
import {works} from '../works.mjs';

const PI = Math.PI, TAU = 2 * PI, AX = .44;
const PLATE = 'store/iron-scale', RUBBED = 'store/steel-worn', OILY = 'store/iron-oily', DUST = 'store/coal-dust', SMALL = 'store/coal';

// --- sizes, metres ---------------------------------------------------------------
const D = .42, R = D / 2;                                   // wheel, over the rim
const TUBE = .021, HIGH = .271;                             // 1 1/4 in gas tube; its axis at the wheel
const NOSE = .260, HALF = .090;                             // loop before the wheel; half the breadth at the bearings
// Floor and rim of the tray: front, back, half breadth in front and behind.
const FLOOR = {f: -.213, b: -.675, wf: .165, wb: .190, z: x => .294, rf: .014, rb: .030};
const RIM = {f: .084, b: -.800, wf: .260, wb: .300, z: x => .651 + (x - .084) * .0916, rf: .026, rb: .070};
const SHEET = .0032, BAND = [.030, .006];                   // plate 1/8 in; flat bar round the rim
// The tube from the nose to the end of the handle, one side: point and radius of the bend.
const PATH = [[[NOSE, 0, HIGH], 0], [[NOSE, HALF, HIGH], .075], [[-.02, HALF, HIGH], .3], [[-.318, .155, HIGH], .062], [[-.463, .235, -.0300], .036] /* the bend itself ends on the plates */, [[-.570, .235, .264], .062], [[-.735, .240, .268], .110], [[-.985, .252, .628], .130], [[-1.160, .258, .655], 0]];

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t, mixed = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

const FORM = {
  near: {tube: 14, bend: 7, rim: 48, corner: 6, levels: 5, bar: 10, hub: 20, rivets: true, small: true, bed: [28, 7], pieces: 170, cuts: 9},
  plain: {tube: 8, bend: 4, rim: 26, corner: 3, levels: 3, bar: 6, hub: 10, rivets: false, small: true, bed: [18, 4], pieces: 56, cuts: 6},
  far: {tube: 3, bend: 2, rim: 12, corner: 1, levels: 1, bar: 3, hub: 0, rivets: false, small: false, bed: [12, 2], pieces: 11, cuts: 2},
};

// --- how it goes -------------------------------------------------------------------
// The wheel rolls on the plates without slipping. Tipped, the barrow turns on its
// axle until the loop of the tube before the wheel meets the plates; from there
// it turns on that loop, and the wheel comes off the floor.
const n0 = Math.hypot(NOSE, HIGH - R), a0 = Math.atan2(HIGH - R, NOSE), MEETS = (a0 + Math.asin((R - TUBE) / n0)) * 180 / PI;
const nose = deg => { const t = deg * PI / 180; return [n0 * Math.cos(a0 - t), n0 * Math.sin(a0 - t)]; };
const law = k => { const at = nose(MEETS), L = [[-20, 0], [MEETS, 0]]; for (let i = 1; i <= 12; i++) { const d = mix(MEETS, 110, i / 12), p = nose(d); L.push([d, k ? at[1] - p[1] : at[0] - p[0]]); } return L; };
const TAKEN = 7, OVER = 98, PUSHED = PI * D / 2;
export const W = works({
  driver: {part: 'hands', unit: 'degrees', from: 0, to: TAKEN, rest: 0, secs: .7, by: 'one man takes up the handles'},
  drives: {
    push: {part: 'run', unit: 'metres', from: 0, to: PUSHED, rest: 0, secs: 1.1, after: 'main', by: 'one man walks behind it, half a turn of the wheel'},
    tip: {part: 'hands', unit: 'degrees', from: TAKEN, to: OVER, rest: 0, secs: 2.6, after: 'push', by: 'one man lifts the handles over'},
  },
  parts: {
    hands: {turn: [0, 1, 0], at: [AX, 0, R], hidden: true}, // how far the man has turned it; the barrow goes with that
    run: {slide: [1, 0, 0], hidden: true}, over: {slide: [1, 0, 0], on: 'run', hidden: true}, lift: {slide: [0, 0, 1], on: 'over', hidden: true},
    wheel: {turn: [0, 1, 0], at: [AX, 0, R], on: 'lift'},
    body: {turn: [0, 1, 0], at: [AX, 0, R], on: 'lift'},
    out: {slide: unit([.12, 0, 1]), on: 'body', hidden: true},
    load: {stretch: [1, 0, 0], at: [AX + RIM.f, 0, .5], length: .88, on: 'out'},
  },
  links: [
    {name: 'the wheel rolls on the plates', rope: ['wheel', 'run'], radius: R, winds: 1},
    {name: 'the man turns the barrow', clutch: ['hands', 'body']},
    {name: 'the loop bears on the plates', cam: ['hands', 'lift'], law: law(1)},
    {name: 'it does not slip there', cam: ['hands', 'over'], law: law(0)},
    // Coal slides on plate at some 30 degrees: the front, 49 degrees at rest, lies so at 79.
    {name: 'coal slides over the lip', cam: ['hands', 'out'], law: [[-20, 0], [74, 0], [84, .20], [OVER, .47]]},
    {name: 'coal falls together', cam: ['hands', 'load'], law: [[-20, 0], [74, 0], [84, -.22], [OVER, -.52]]},
  ],
  ends: {run: [0, .66]},
  turns: {},
  touch: [-1, 1].map(s => ['wheel', 'body', 'the axle in its bearing', {at: [AX, s * HALF, R], r: .036, on: 'body'}]),
});

// --- lines and bars -----------------------------------------------------------------
// A line with its corners bent to a radius; each point keeps which corner it is of.
function bent(path, n) {
  const out = [];
  path.forEach(([p, r], i) => {
    if (!r || !i || i === path.length - 1) { out.push(p); return; }
    const a = unit(sub(path[i - 1][0], p)), b = unit(sub(path[i + 1][0], p)), half = Math.acos(Math.min(1, Math.max(-1, dot(a, b)))) / 2;
    const cut = Math.min(r / Math.tan(half), .48 * len(sub(path[i - 1][0], p)), .48 * len(sub(path[i + 1][0], p))), rad = cut * Math.tan(half), c = add(p, mul(unit(add(a, b)), rad / Math.sin(half)));
    const u = sub(add(p, mul(a, cut)), c), v = sub(add(p, mul(b, cut)), c), w = Math.acos(Math.min(1, Math.max(-1, dot(unit(u), unit(v)))));
    for (let k = 0; k <= n; k++) { const t = k / n; out.push(add(c, add(mul(u, Math.sin((1 - t) * w) / Math.sin(w)), mul(v, Math.sin(t * w) / Math.sin(w))))); }
  });
  return out;
}
// Flat bar along a line: `wide` a direction with its half breadth, `thick` half.
function strap(g, pts, wide, thick) {
  const rows = pts.map((p, i) => { const t = unit(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(0, i - 1)])), n = mul(unit(cross(t, wide)), thick); return [add(add(p, wide), n), add(sub(p, wide), n), sub(sub(p, wide), n), sub(add(p, wide), n)]; });
  g.loft(rows, {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: true});
}
const nut = (g, p, up, r, h, sides = 6) => { const z = unit(up), x = unit(cross(Math.abs(z[1]) > .9 ? [1, 0, 0] : [0, 1, 0], z)); g.at({X: x, Y: cross(z, x), Z: z, o: p, flip: false}, () => g.turn([[r, 0], [r, h], [r * .3, h * 1.15], [.0002, h * 1.15]], sides)); };

// --- the tray ------------------------------------------------------------------------
// One level of it, a rounded four-sided line from the middle of the lip round by
// +y and the back. `s` 0 at the floor, 1 at the rim; `off` outward. Each point
// comes with how far round it lies, 0 to 1 at the middle of the back and back.
function level(s, off, k) {
  const m = q => mix(FLOOR[q], RIM[q], s), f = m('f') + off, b = m('b') - off, wf = m('wf') + off, wb = m('wb') + off, z = x => mix(FLOOR.z(x), RIM.z(x), s), out = [];
  const corner = (p, a, c, r) => bent([[a, 0], [p, Math.max(.004, r + off)], [c, 0]], k).slice(1, -1);
  const A = [f, wf, 0], B = [b, wb, 0], half = [[f, 0, 0], ...corner(A, [f, 0, 0], B, m('rf')), ...(k > 1 ? [mixed(A, B, .33), mixed(A, B, .67)] : []), ...corner(B, A, [b, 0, 0], m('rb')), [b, 0, 0]];
  const all = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [x, -y, 0])];
  all.forEach(p => { p[2] = z(p[0]); out.push(p); }); return {ring: out, half: half.length};
}
// How far round each column lies, measured once at the rim, in mm of the piece.
function round_(k) { const {ring, half} = level(1, 0, k), run = [0]; for (let i = 1; i < half; i++) run.push(run[i - 1] + len(sub(ring[i], ring[i - 1]))); const u = run.map(v => 2 + 1440 * v / run.at(-1)); return [...u, ...u.slice(1, -1).reverse()]; }

function tray(g, p, F) {
  const k = F.corner, U = round_(k), levels = Array.from({length: F.levels + 1}, (_, i) => i / F.levels), N = U.length;
  const skin = (piece, off, flip) => { const s = p.sheet(piece); g.mat(s.mat); g.loft(levels.map(l => level(l, off, k).ring), {closeU: true, flip, uv: (i, j) => s.uv(U[j % N], 2 + 396 * levels[i])}); };
  const floor = (piece, off, up) => { const s = p.sheet(piece), {ring} = level(0, off, k), z = FLOOR.z(0) + (up ? SHEET : 0), q = ring.map(([x, y]) => g.vertex([x, y, z], [0, 0, up ? 1 : -1], s.uv(700 + (x + .44) * 1000, up ? 190 + y * 700 : 60 + Math.abs(y) * 300))), c = g.vertex([-.44, 0, z], [0, 0, up ? 1 : -1], s.uv(700, up ? 190 : 60)); q.forEach((a, i) => { const b = q[(i + 1) % q.length]; up ? g.tri(c, b, a) : g.tri(c, a, b); }); };
  // Seen from above the ring runs from +x by +y to -x: counterclockwise.
  skin('out', 0, false); skin('in', -SHEET, true);
  floorBoth(floor);
  // The bar round the rim: outside, upper edge, and its lower edge.
  const s = p.sheet('out'), top = level(1, 0, k).ring, wide = level(1, BAND[1], k).ring, low = level(1 - .085, BAND[1], k).ring, lowIn = level(1 - .085, 0, k).ring, inn = level(1, -SHEET, k).ring;
  g.mat(s.mat); void top;
  g.loft([lowIn, low, wide, inn], {closeU: true, creaseRow: [1, 2], uv: (i, j, side) => s.uv(U[j % N], i === 0 ? 369 : i === 1 ? 371 : i === 2 ? (side < 0 ? 398 : 390) : 397)});
  if (F.rivets) {
    // Heads of the rivets that hold side to front and back, and the bar to the rim.
    g.mat(PLATE); const at = (a, n) => { const z = unit(n), x = unit(cross([0, 0, 1], z)); g.at({X: x, Y: cross(z, x), Z: z, o: a, flip: false}, () => g.turn([[.0062, -.0005], [.0052, .0026], [.0024, .0042], [.0001, .0046]], 7)); };
    for (const y of [-1, 1]) {
      const n = [0, y, -.33];
      for (const t of [.05, .95]) for (let i = 0; i < 7; i++) { const s = .07 + .123 * i, x = mix(mix(FLOOR.f, RIM.f, s), mix(FLOOR.b, RIM.b, s), t === .05 ? .028 + .03 * s : .972 - .055 * s), w = mix(mix(FLOOR.wf, RIM.wf, s), mix(FLOOR.wb, RIM.wb, s), t); at([x, y * w, mix(FLOOR.z(x), RIM.z(x), s)], n); }
      for (let i = 0; i < 7; i++) { const t = .06 + .147 * i, x = mix(RIM.f, RIM.b, t), w = mix(RIM.wf, RIM.wb, t) + BAND[1]; at([x, y * (w - .004), RIM.z(x) - .015], n); }
    }
  }
}
const floorBoth = floor => { floor('out', 0, false); floor('in', -SHEET, true); };

// --- frame, bearings, stays --------------------------------------------------------------
function frame(g, F) {
  for (const y of [-1, 1]) {
    const pts = bent(PATH.map(([[a, b, c], r]) => [[a, y * b, c], r]), F.bend), end = pts.at(-1), back = unit(sub(pts.at(-2), end));
    // Bright where hands hold it and where it stands on the plates.
    const grip = add(end, mul(back, .125)), foot = i => pts[i] && pts[i][2] < TUBE + .030 && pts[i][0] < -.3;
    const main = [...pts.slice(0, -1), grip]; let i0 = main.findIndex((_, i) => foot(i)), i1 = main.findLastIndex((_, i) => foot(i));
    g.mat(PLATE); if (F.small && i0 > 0) { g.tube(main.slice(0, i0 + 1), TUBE, F.tube); g.tube(main.slice(i1), TUBE, F.tube); g.mat(RUBBED); g.tube(main.slice(i0, i1 + 1), TUBE, F.tube); } else g.tube(main, TUBE, F.tube);
    g.mat(RUBBED);
    if (F.small) { const e = k => add(end, mul(back, k)); g.tube([grip, e(.012), e(.004), e(0)], t => TUBE * (t < .5 ? 1.01 : t < .9 ? .93 : .72), F.tube, {caps: true}); } else g.tube([grip, end], TUBE, F.tube, {caps: true});
    // Bearing: a cast block under the tube, bolted up through it.
    const ya = HALF - .020, yb = HALF + .020, k = F.small ? F.cuts + 1 : 2, ring = [[.066, HIGH - TUBE + .003], [-.066, HIGH - TUBE + .003], [-.066, HIGH - TUBE - .009], ...Array.from({length: k + 1}, (_, i) => { const t = PI + .35 + (PI - .7) * i / k; return [.031 * Math.cos(t), R + .031 * Math.sin(t)]; }), [.066, HIGH - TUBE - .009]];
    g.mat(PLATE); const at = v => ring.map(([a, c]) => [a, y * v, c]), [p, q] = [at(ya), at(yb)], all = Array.from({length: ring.length}, (_, i) => i);
    g.loft([p, q], {closeU: true, creaseCol: [...all, ring.length], flip: y < 0});
    for (const [row, s] of [[p, -y], [q, y]]) { const v = row.map(o => g.vertex(o, [0, s, 0], [o[0], o[2]])), c = g.vertex([0, row[0][1], R + .012], [0, s, 0], [0, R]); v.forEach((a, i) => { const b = v[(i + 1) % v.length]; s > 0 ? g.tri(c, b, a) : g.tri(c, a, b); }); }
    if (F.small) for (const a of [-.048, .048]) { nut(g, [a, y * HALF, HIGH + TUBE - .002], [0, 0, 1], .011, .009); if (F.rivets) nut(g, [a, y * HALF, HIGH - TUBE - .009], [0, 0, -1], .012, .011); }
    // The stay from the tube to the lip, bolted through the front plate under the rim.
    g.mat(PLATE); g.tube(bent([[[.022, y * .092, HIGH + .012], 0], [[.022, y * .108, .535], .05], [[.0745, y * .120, .6255], 0]], Math.max(1, F.bend >> 1)), .0092, F.bar);
    if (F.small) nut(g, [.0745, y * .120, .6205], [.757, 0, -.653], .013, .010);
    // Flat bar from the tray to the foot, inside the bend of the leg.
    strap(g, [[-.400, y * .120, .2895], [-.401, y * .168, .286], [-.462, y * .222, .036]].slice(F.small ? 0 : 1), [.019, 0, 0], .0038);
    if (F.small) nut(g, [-.459, y * .2215, .062], [0, -y, .2], .010, .008);
  }
  // Two bars across, on which the tray lies.
  g.mat(PLATE); if (F.small) { strap(g, [[-.400, -.121, .2895], [-.400, .121, .2895]], [.019, 0, 0], .0038); strap(g, [[-.600, -.252, .2885], [-.600, .252, .2885]], [.019, 0, 0], .0038); for (const y of [-1, 1]) nut(g, [-.600, y * .2355, .292], [0, 0, 1], .011, .009); }
}

// --- the wheel ---------------------------------------------------------------------------
function wheel(g, F) {
  g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [0, 0, R], flip: false}, () => {
    const w = .0225, t = .010;
    g.mat(PLATE); g.turn([[R - .002, -w], [R - t, -w], [R - t, w], [R - .002, w]].reverse().map(([r, z]) => [r, -z]).reverse().map(([r, z]) => [r, z]).reverse(), F.rim);
    g.mat(RUBBED); g.turn(F.small ? [[R - .002, -w], [R, -w + .003], [R, w - .003], [R - .002, w]] : [[R - .002, -w], [R - .002, w]], F.rim);
    g.mat(PLATE);
    for (let i = 0; i < 6; i++) { // flat spokes, spread where they meet the rim
      const a = i / 6 * TAU + .26, u = [Math.cos(a), Math.sin(a), 0], v = [-u[1], u[0], 0], rows = [[.026, .011, .0065], [.09, .0085, .005], [.165, .0095, .005], [R - t + .001, .0165, .0055]].filter((_, j) => F.small || j % 3 === 0).map(([r, b, h]) => [[b, h], [-b, h], [-b, -h], [b, -h]].map(([p, q]) => add(mul(u, r), add(mul(v, p), [0, 0, q]))));
      g.loft(rows, {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
    }
    if (F.hub) g.turn([[.0115, -.056], [.026, -.056], [.031, -.050], [.031, -.018], [.036, -.012], [.036, .012], [.031, .018], [.031, .050], [.026, .056], [.0115, .056]], F.hub); else g.turn([[.012, -.055], [.032, -.05], [.032, .05], [.012, .055]], 5);
    g.mat(OILY); const e = HALF + .031; g.turn([[.0002, -e], [.009, -e], [.0115, -e + .003], [.0115, e - .003], [.009, e], [.0002, e]].filter((_, j) => F.small || j % 3 !== 1), F.hub || 4);
    if (F.small) for (const s of [-1, 1]) g.turn([[.0116, s * (HALF + .025) - .002], [.019, s * (HALF + .025) - .002], [.019, s * (HALF + .025) + .002], [.0116, s * (HALF + .025) + .002]], F.hub); // washers
    if (F.rivets) for (const s of [-1, 1]) g.tube([[-.019, 0, s * (e - .0035)], [.019, 0, s * (e - .0035)]], .0016, 5, {caps: true}); // split pins
  });
}

// --- coal ----------------------------------------------------------------------------------
// A lump: a block cut by the bed and by two cleats nearly square to it, then
// broken at the corners. All flat faces, as coal breaks. Returns its faces.
function lump(size, seed, cuts) {
  const h = [.5 * size, (.32 + .16 * rnd(seed + 1)) * size, (.24 + .16 * rnd(seed + 2)) * size], lean = k => (rnd(seed * 3 + k) - .5) * .62;
  let faces = [[[-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1]], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], [[1, 1, -1], [-1, 1, -1], [-1, 1, 1], [1, 1, 1]], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [[-1, 1, -1], [-1, -1, -1], [-1, -1, 1], [-1, 1, 1]]].map(f => f.map(([a, b, c]) => [a * h[0] * (1 + lean(1) * c + lean(4) * b), b * h[1] * (1 + lean(2) * a), c * h[2] * (1 + lean(3) * a)]));
  for (let i = 0; i < cuts; i++) {
    const n = unit([0, 1, 2].map(k => rnd(seed * 7 + i * 5 + k) - .5)), d = Math.abs(n[0]) * h[0] + Math.abs(n[1]) * h[1] + Math.abs(n[2]) * h[2], at = d * ((i < 3 ? .42 : .58) + .26 * rnd(seed + i * 11)), edge = []; // three large breaks, then corners knocked off
    faces = faces.map(f => { const out = []; f.forEach((p, j) => { const q = f[(j + 1) % f.length], a = dot(p, n) - at, b = dot(q, n) - at; if (a <= 0) out.push(p); if (a * b < 0) { const c = mixed(p, q, a / (a - b)); out.push(c); edge.push(c); } }); return out; }).filter(f => f.length > 2);
    if (edge.length > 2) { const c = mul(edge.reduce(add), 1 / edge.length), x = unit(sub(edge[0], c)), y = cross(n, x), a = p => Math.atan2(dot(sub(p, c), y), dot(sub(p, c), x)); const s = edge.sort((p, q) => a(p) - a(q)).filter((p, j, l) => len(sub(p, l[(j + 1) % l.length])) > size * .02); if (s.length > 2) faces.push(s); }
  }
  return faces;
}
// How high the coal lies, and how it rises from the plates at 36 degrees.
const LOADS = {full: {s: .90, high: .150, big: 5}, half: {s: .46, high: .055, big: 2}};
function coal(g, p, F, load) {
  const L = LOADS[load], inset = -SHEET - .003, edge = level(L.s, inset, 3).ring, [n, m] = F.bed, zAt = x => mix(FLOOR.z(x), RIM.z(x), L.s);
  // Distance from the plates, in plan.
  const near = (x, y) => { let d = 1e9, inside = true; edge.forEach((a, i) => { const b = edge[(i + 1) % edge.length], e = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...e); if (l < 1e-6) return; const q = ((x - a[0]) * -e[1] + (y - a[1]) * e[0]) / l; if (q < 0) inside = false; d = Math.min(d, Math.abs(q)); }); return inside ? d : -d; };
  const top = (x, y) => { const d = Math.max(0, near(x, y)) * Math.tan(36 * PI / 180); return zAt(x) + L.high * (1 - Math.exp(-d / L.high * 1.25)); };
  const c = [-.36, 0], pick = Array.from({length: n}, (_, j) => { const t = j / n * TAU; let a = 0, b = 1.2; for (let i = 0; i < 22; i++) { const r = (a + b) / 2; near(c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)) > 0 ? a = r : b = r; } return [Math.cos(t), Math.sin(t), a]; });
  const rows = Array.from({length: m + 1}, (_, i) => pick.map(([u, v, r], j) => { const q = i === m ? .001 : 1 - i / m, x = c[0] + u * r * q, y = c[1] + v * r * q; return [x, y, top(x, y) + (i && i < m ? (rnd(i * 31 + j) - .5) * .030 : -.004)]; }));
  // The small coal: its surface, and below it the shape of the tray.
  const deep = pick.map(([u, v]) => { const at = q => { let a = 0, b = 1.2; const ring = level(.02, inset, 3).ring, ok = (x, y) => ring.every((s, i) => { const e = ring[(i + 1) % ring.length]; return (x - s[0]) * -(e[1] - s[1]) + (y - s[1]) * (e[0] - s[0]) >= -1e-9; }); for (let i = 0; i < 20; i++) { const r = (a + b) / 2; ok(c[0] + q[0] * r, c[1] + q[1] * r) ? a = r : b = r; } return a; }; const r = at([u, v]); return [c[0] + u * r, c[1] + v * r, FLOOR.z(0) + SHEET + .003]; });
  g.mat(SMALL); g.loft([deep.map(([, , z]) => [c[0], c[1], z]), deep, ...rows], {closeU: true, creaseRow: [1, 2], uv: (i, j) => { const q = i ? i === 1 ? deep[j % n] : rows[i - 2][j % n] : [...c, 0]; return i < 2 ? [q[0], q[1] - .5] : [q[0], q[1]]; }});
  // The lumps, the largest first; each lies on the coal and on those before it.
  const face = p.sheet('coal'), down = []; g.mat(face.mat);
  for (let i = 0; i < F.pieces; i++) {
    const size = i < L.big ? .18 + .08 * rnd(i * 3 + 2) : i < 22 ? .085 + .06 * rnd(i * 3 + 2) : i < 62 ? .045 + .035 * rnd(i * 3) : .022 + .022 * rnd(i * 3); let best = null;
    for (let k = 0; k < 24; k++) {
      const x = mix(RIM.b, RIM.f, rnd(i * 17 + k * 3 + 5)), y = (rnd(i * 23 + k * 7 + 1) - .5) * .62, d = near(x, y), room = d - size * (L.s > .8 ? .24 : .46); if (room < 0) continue;
      const crowd = Math.max(0, ...down.map(o => (o.r + size / 2) * .92 - Math.hypot(x - o.x, y - o.y))); if (!best || crowd < best.crowd) best = {x, y, crowd};
    }
    if (!best) continue; const {x, y, crowd} = best; if (crowd > size * .75 && i > 5) continue;
    down.push({x, y, r: size / 2});
    const z = top(x, y) + size * (.06 + .10 * rnd(i + 3)) + Math.min(.05, crowd * .5), turn = rnd(i * 5) * TAU, tilt = (rnd(i * 9 + 4) - .5) * (i < L.big ? .5 : 1.1), M = place(x, y, z, turn, {tilt}), put = q => add(M.o, add(mul(M.X, q[0]), add(mul(M.Y, q[1]), mul(M.Z, q[2]))));
    const faces = lump(size, i * 13 + 7, i < L.big && F.cuts > 4 ? F.cuts + 5 : i < 22 ? F.cuts : Math.max(1, F.cuts - 4)), scale = Math.min(1000, 225 / size), s0 = [rnd(i) * (236 - size * scale), rnd(i + 50) * (236 - size * scale)];
    for (const f of faces) {
      const P = f.map(put); if (P.every(q => q[2] < top(q[0], q[1]) - .012)) continue; // buried
      const across = L => unit(L.reduce((s, q, j) => add(s, cross(sub(q, L[0]), sub(L[(j + 1) % L.length], L[0]))), [0, 0, 0])), nn = across(P), ln = across(f), k = ln.map(Math.abs).indexOf(Math.max(...ln.map(Math.abs))), [a, b] = [[1, 2], [0, 2], [0, 1]][k]; // the bed runs level in the lump
      const v = f.map((q, j) => g.vertex(P[j], nn, face.uv(2 + s0[0] + (q[a] + size / 2) * scale, 2 + s0[1] + (q[b] + size / 2) * scale)));
      for (let j = 1; j < v.length - 1; j++) g.tri(v[0], v[j], v[j + 1]);
    }
  }
}

const PLATE58 = 'found/stokehold-lamps/58-AquitaniaStokeholdUnderCoalBurningConditions.jpg', px = ([a, b]) => [770 + a / 6, 510 + b / 6];
export default {
  name: 'coal-barrow', label: 'Coal barrow',
  evidence: 'Aquitania, John Brown, 1914: two barrows in her stokehold, E. G. Diggle, The Romance of a Modern Liner, 1930, plate 58. Barrett, British inquiry, question 1851: four trimmers in No. 6, "the men who wheel the coal"', status: 'similar', ship: 'Aquitania',
  note: 'No picture of a barrow of Titanic or Olympic is known. Form and sizes solved from the plate; plate thickness, rivets and load inferred',
  mount: 'floor', budget: 5000, wear: 5, material: PLATE,
  options: {form: 'plain', load: 'full'},                          // load: empty, half, full
  forms: {near: {with: {form: 'near'}, at: 2.2}, far: {with: {form: 'far'}, at: 10}},
  look: [AX + RIM.f, .10, .64],
  as: {'machinery/barrow': {at: [-.2, 0, 0]}},
  works: W,
  photos: [
    {file: PLATE58, crop: [770, 500, 1000, 703], note: 'Aquitania, 1914: standing, loaded', light: 'lamp',
      points: [[AX, .115, R, ...px([485, 855])], [AX, HALF, HIGH, ...px([462, 745])], [AX, -HALF, HIGH, ...px([375, 600])], [AX + RIM.f, RIM.wf, RIM.z(RIM.f), ...px([436, 240])], [AX + RIM.f, -RIM.wf, RIM.z(RIM.f), ...px([145, 170])], [AX + FLOOR.f, FLOOR.wf, .294, ...px([810, 703])], [AX - .463, .235, 0, ...px([1215, 1170])], [AX + NOSE + TUBE, 0, HIGH, ...px([62, 665])], [AX, .0225, 0, ...px([425, 1015])]]},
    {file: PLATE58, crop: [390, 330, 590, 620], note: 'Aquitania, 1914: the second, tipped', light: 'lamp'}],
  draw(g, p) {
    const F = FORM[p.with.form]; if (!F) throw Error(`form ${p.with.form}: near, plain, far`); if (!['empty', 'half', 'full'].includes(p.with.load)) throw Error('load: empty, half or full');
    g.step = .5; const there = draw => g.at(place(AX, 0, 0), draw);
    p.move('wheel', () => there(() => wheel(g, F)));
    p.move('body', () => there(() => { tray(g, p, F); frame(g, F); if (F.small && p.with.load !== 'full') { g.mat(DUST); dust(g); } }));
    p.move('load', () => { if (p.with.load !== 'empty') there(() => coal(g, p, F, p.with.load)); });
  },
};
// Small coal left along the foot of the back plate, which never slides out.
function dust(g) {
  const x = FLOOR.b + SHEET, z = FLOOR.z(0) + SHEET, n = 7, y = j => mix(-.170, .170, j / n);
  g.loft([Array.from({length: n + 1}, (_, j) => [x + .030 + .035 * rnd(j + 3), y(j), z + .0008]), Array.from({length: n + 1}, (_, j) => [x + .018, y(j), z + .010 + .006 * rnd(j)]), Array.from({length: n + 1}, (_, j) => [x - .006, y(j), z + .024 + .012 * rnd(j + 9)])], {flip: false});
}
