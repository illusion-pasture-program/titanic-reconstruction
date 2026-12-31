// The four cylinders of a main engine: body with its valve chests in one casting, bright
// sheet over the lagging, covers, feet, flanges of the ports, valves and stuffing boxes.
// Page: crew/props/engine-cylinders.md. Set down by rooms/machinery-engines.mjs.
//
// Measured on the Shipbuilder's drawings of 1911 (Plates VII and VIII and Fig. 53, in the
// large scans): elevation 89.2 px/m along the ship and 88.9 up, by the four cylinders and
// by decks E, F and G; section 116.2 across, 117.6 up; the plan is stretched, 82.2 along and
// 69.3 across, for only so are its covers round. Forms from Figs. 52, 54 and 55, Olympic.
//
// Axes while drawing: `a` along the engine from the middle of the cylinder TOWARD ITS OWN
// CHEST, `w` outboard, z the ship's own height. So both low-pressure cylinders are one drawing
// in a mirror, as they were, and the starboard engine is the port one in a mirror.
import {place, mix, add, sub, mul, clamp} from '../core.mjs';
import {CYL, CHEST, frame, hand} from '../main-engines.mjs';
import {PI, TAU, aim} from '../rooms/machinery-kit.mjs';
import {entryOf, lineOf} from '../networks.mjs';

// --- measured --------------------------------------------------------------------------
export const Z = {gland: 9.50, joint: 9.74, foot: 9.83, chest: 9.93, belt: 11.45, top: 12.88};
// Which way the chest lies, and how far.
export const WAY = CYL.map((c, i) => Math.sign(CHEST[i].u - c.u)), REACH = CYL.map((c, i) => Math.abs(CHEST[i].u - c.u));
// Spindles of the valves: how far from the middle line. Plan: balance cylinders of the LP
// chests at .71 to .74, covers of the IP piston valves at .678 and .683.
export const VALVE_W = {LP: [-.73, .73], IP: [-.68, .68], HP: [0]};
// The outline of each body, seen from above: a round of radius R, and from `from` degrees to
// `to` degrees (0 toward the chest, 90 outboard) these points of the plan instead.
const lpSide = [[.55, 1.475], [1.05, 1.55], [1.55, 1.585], [2.05, 1.565], [2.45, 1.38], [2.73, 1.05], [2.885, .56]];
const BODY = {
  LP: {R: 1.42, bottom: 10.08, from: -84, to: 84, points: [...lpSide.map(([a, w]) => [a, -w]), [2.94, 0], ...lpSide.toReversed()]},
  IP: {R: 1.28, bottom: Z.chest, from: -80, to: 80, points: [[.72, -1.17], [1.20, -1.32], [1.62, -1.43], [2.02, -1.485], [2.45, -1.41], [2.73, -1.17], [2.86, -.80], [2.81, -.42], [2.67, .01], [2.80, .36], [2.86, .74], [2.73, 1.00], [2.46, 1.265], [2.15, 1.385], [1.6, 1.385], [1.12, 1.33], [.70, 1.19]]},
  HP: {R: .945, bottom: Z.chest, from: -88, to: 62, points: [[.5, -.93], [1.1, -.925], [1.7, -.92], [2.22, -.90], [2.60, -.70], [2.82, -.36], [2.885, .02], [2.74, .50], [2.42, .85], [2.10, 1.16], [1.83, 1.35], [1.55, 1.385], [1.28, 1.23], [1.05, 1.05], [.78, .94]]},
};
// Covers: [radius, height] from the edge to the crown, by the elevation. `post` is the relief valve on it.
const COVER = {
  LP: {rim: 1.40, step: 1.31, crown: .336, at: 13.155, bell: .19, bellAt: 13.33, post: .115, up: 13.69, nuts: 44, nut: .034},
  IP: {rim: 1.265, step: 1.15, crown: .41, at: 13.24, bell: .15, bellAt: 13.44, post: .10, up: 13.90, nuts: 38, nut: .034},
  HP: {rim: .925, step: .83, crown: .39, at: 13.27, bell: .15, bellAt: 13.45, post: .08, up: 13.90, nuts: 28, nut: .036},
};
// Meeting face with the heads of the columns: agreed with engine-columns (#2898, #2916).
export const FOOT = {a0: -.80, a1: 1.23, w0: .65, w1: 1.74, under: Z.joint, top: Z.foot, 
  // The bolts stand where engine/columns.mjs has their heads, under the flange: a row along each
  // edge of the head, which is longer where a girder joins it on both sides.
  row: type => { const from = type === 'LP' ? -.80 : -1.23, n = Math.round((1.23 - from) / .27); return Array.from({length: n}, (_, i) => mix(from + .10, 1.13, i / (n - 1))).filter(a => a > -.76); }, edge: [.705, 1.693], end: [1.02, 1.225, 1.43]};
// Ports. u along the engine, w and z of the middle of the flange's face, n the way it looks.
// `run` is the pipe that belongs there and which end of it; '*' stands for port or stbd.
export const PORTS = [
  {id: 'steam', cyl: 2, what: 'main steam, from the throttle valve', u: 1.13, w: -1.00, z: 11.54, n: [0, -1], bore: .33, rim: .475, run: ['steam/throttle-*', 'out', .36]}, // a valve, not a pipe: the name of its joint, and its neck (engine/steam.mjs)
  {id: 'hp-out', cyl: 2, what: 'HP exhaust to the intermediate receiver', u: .92, w: 1.26, z: 11.31, n: [-.707, .707], bore: .385, rim: .5275, run: ['steam/receiver-*-ip', 0]},
  {id: 'ip-in', cyl: 1, what: 'intermediate receiver to the IP chest: the flange of Fig. 55 with the boy in it', u: -.51, w: 1.27, z: 11.31, n: [.707, .707], bore: .385, rim: .5275, run: ['steam/receiver-*-ip', 1]},
  {id: 'ip-out-upper', cyl: 1, what: 'IP exhaust, upper: rectangle of Fig. 55', u: -1.055, w: 1.48, z: 12.505, n: [0, 1], half: [.83, .355], open: [.70, .265], run: ['steam/receiver-*-take', 0]},
  {id: 'ip-out-lower', cyl: 1, what: 'IP exhaust, lower: rectangle of Fig. 55', u: -1.055, w: 1.48, z: 10.21, n: [0, 1], half: [.83, .40], open: [.70, .29], run: ['steam/receiver-*-take-lower', 0]},
  ...[0, 3].flatMap(cyl => [
    {id: `lp${cyl ? 1 : 2}-in-upper`, cyl, what: 'low-pressure receiver, upper', u: cyl ? 5.35 : -5.27, w: 1.65, z: 12.29, n: [0, 1], bore: .30, rim: .45, run: ['steam/receiver-*-lp', cyl ? 1 : 0]},
    {id: `lp${cyl ? 1 : 2}-in-lower`, cyl, what: 'low-pressure receiver, lower', u: cyl ? 5.35 : -5.27, w: 1.65, z: 10.63, n: [0, 1], bore: .30, rim: .45, run: ['steam/receiver-*-lp-lower', cyl ? 1 : 0]},
    {id: `lp${cyl ? 1 : 2}-out`, cyl, what: 'exhaust to the turbine or the condenser', u: cyl ? 6.70 : -6.69, w: -1.64, z: 11.47, n: [0, -1], bore: .56, rim: .69, run: [cyl ? 'steam/exhaust-*-fwd' : 'steam/exhaust-*-lp2', 0]},
  ]),
];
const DRAIN = ['lp2', 'ip', 'hp', 'lp1'];
// Hole of the gland: the piston rod is .267 across (#2921), 2 mm of air round it.
const ROD = .1355;
// The bore, for whoever proves that piston and rod are clear: crew/props/engine-cylinders.md.
export const INSIDE = CYL.map(c => ({r: c.bore / 2, floor: c.type === 'LP' ? 10.13 : 10.02, floorAtHub: 10.28, head: 12.80, rod: ROD}));

// --- places in the frame of the engine ----------------------------------------------------------
// From the ship's metres to (u, w, z) of the engine on that side.
const own = (side, p) => { const F = frame(hand(side)), d = sub(p, F.o), dot = (m, v) => m[0] * v[0] + m[1] * v[1] + m[2] * v[2]; return [dot(F.X, d), dot(F.Y, d), dot(F.Z, d)]; };
const endOf = (side, [name, end, r]) => { try { const id = name.replace('*', side === 'port' ? 'port' : 'stbd'); if (typeof end === 'string') return {p: own(side, entryOf(id).joints[end]), r}; const {line, sec} = lineOf(id); return {p: own(side, end ? line.at(-1) : line[0]), r: sec.d / 2}; } catch { return null; } };
// The flanges of one engine in the ship's own metres, for the maker of the pipes.
export const portsOf = side => PORTS.map(q => { const F = frame(hand(side)), at = (v, o) => add(o, add(mul(F.X, v[0]), add(mul(F.Y, v[1]), mul(F.Z, v[2])))); return {id: q.id, what: q.what, at: at([q.u, q.w, q.z], F.o), dir: at([q.n[0], q.n[1], 0], [0, 0, 0]), ...(q.half ? {half: q.half, open: q.open} : {bore: q.bore, rim: q.rim})}; });
// What is drawn on a cylinder: the measured flange where its pipe has come to it. While a run
// still ends elsewhere, a flange sits round that pipe, and a measured one it would cut waits.
function flangesOf(side, cyl) {
  const c = CYL[cyl], A = u => WAY[cyl] * (u - c.u), out = [], late = [];
  for (const q of PORTS.filter(q => q.cyl === cyl)) {
    const e = endOf(side, q.run), u = e?.p[0], z = e?.p[2];
    const there = e && Math.abs(u - q.u) < .15 && Math.abs(z - q.z) < .15;
    if (there) out.push({...q, a: A(u), z, w: q.w, n: [WAY[cyl] * q.n[0], q.n[1]], pipe: e.r});
    else { late.push({...q, a: A(q.u), n: [WAY[cyl] * q.n[0], q.n[1]]}); if (e && !out.some(o => o.from === q.run[0])) out.push({id: 'today', from: q.run[0], a: A(u), z, n: [0, Math.sign(q.n[1])], bore: e.r, rim: e.r * 1.24 + .05, seat: true}); }
  }
  const big = q => q.half ? Math.hypot(...q.half) * .8 : q.rim;
  for (const q of late) if (!out.some(o => Math.hypot(o.a - q.a, o.z - q.z) < big(o) + big(q) - .06)) out.push(q);
  return out;
}

// --- means -------------------------------------------------------------------------------------
// Rounds the corners of a profile. A corner turns in steps of under 35 degrees, so that the
// metal is smooth there; [r, z, 0] keeps a corner sharp. `fine` 1: one flat; 0: as it is.
function soft(P, e, fine) {
  if (!fine) return P.map(p => [p[0], p[1]]);
  const out = [];
  P.forEach((p, i) => {
    const k = p[2] ?? e, a = P[i - 1], b = P[i + 1]; if (!a || !b || !k) { out.push([p[0], p[1]]); return; }
    const da = [a[0] - p[0], a[1] - p[1]], db = [b[0] - p[0], b[1] - p[1]], la = Math.hypot(...da), lb = Math.hypot(...db), turn = PI - Math.acos(clamp((da[0] * db[0] + da[1] * db[1]) / (la * lb), -1, 1));
    if (turn < .3) { out.push([p[0], p[1]]); return; }
    const d = Math.min(k * Math.tan(turn / 2), la * .45, lb * .45), n = fine > 1 ? Math.ceil(turn / (k > .012 ? .56 : .84)) : 1, s = [p[0] + da[0] / la * d, p[1] + da[1] / la * d], t = [p[0] + db[0] / lb * d, p[1] + db[1] / lb * d];
    for (let j = 0; j <= n; j++) { const v = j / n; out.push([(1 - v) ** 2 * s[0] + 2 * v * (1 - v) * p[0] + v * v * t[0], (1 - v) ** 2 * s[1] + 2 * v * (1 - v) * p[1] + v * v * t[1]]); }
  });
  return out;
}
const creases = (P, by = 38) => P.flatMap((p, i) => { if (!i || i === P.length - 1) return []; const a = Math.atan2(p[1] - P[i - 1][1], p[0] - P[i - 1][0]), b = Math.atan2(P[i + 1][1] - p[1], P[i + 1][0] - p[0]); return Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) > by * PI / 180 ? [i] : []; });
// A closed outline of n points by even lengths, with its outward normals.
// With `bend` they crowd where it turns, by so many metres for each radian.
const spread = (P, n, bend = 0) => { const L = [0], way = i => { const a = P.at(i % P.length - 1), b = P[i % P.length]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }; for (let i = 1; i <= P.length; i++) { const d = bend ? way(i + 1) - way(i) : 0; L.push(L[i - 1] + Math.hypot(P[i % P.length][0] - P[i - 1][0], P[i % P.length][1] - P[i - 1][1]) + bend * Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))); } let k = 1; return Array.from({length: n}, (_, i) => { const s = i / n * L.at(-1); while (L[k] < s) k++; const t = (s - L[k - 1]) / (L[k] - L[k - 1]); return [0, 1].map(q => mix(P[k - 1][q], P[k % P.length][q], t)); }); };
const withNormals = P => P.map((p, i) => { const a = P.at(i - 1), b = P[(i + 1) % P.length], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); return {p, n: [d[1] / l, -d[0] / l]}; });
const smoothed = P => P.flatMap((b, i) => { const a = P.at(i - 1), c = P[(i + 1) % P.length], d = P[(i + 2) % P.length]; return Array.from({length: 8}, (_, j) => { const t = j / 8; return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); }); });
const had = new Map();
export function outline(type, n = 96, bend = 0) {
  const key = `${type}/${n}/${bend}`; if (had.has(key)) return had.get(key);
  const {R, from, to, points} = BODY[type], arc = []; for (let d = to; d <= 360 + from + .1; d += (360 + from - to) / 16) arc.push([R * Math.cos(d * PI / 180), R * Math.sin(d * PI / 180)]);
  const v = withNormals(spread(smoothed([...points, ...arc]), n, bend)); had.set(key, v); return v;
}
const around = (O, off, z) => O.map(({p, n}) => [p[0] + n[0] * off, p[1] + n[1] * off, z]);
// A profile [[out from the outline, z], ...] carried round it, as `turn` does round a circle.
// Its map runs along the outline and along the profile, so a grain follows the edge.
const sweep = (g, O, P) => {
  const along = [0], up = [0]; for (let i = 0; i < O.length; i++) { const a = O[i].p, b = O[(i + 1) % O.length].p; along.push(along[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } for (let i = 1; i < P.length; i++) up.push(up[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  g.loft(P.map(([o, z]) => around(O, o, z)), {closeU: true, creaseRow: creases(P), uv: (i, j) => [along[j], up[i]]});
};
// A slim turned piece with one girth for its map from end to end.
const slim = (g, P, n, r) => g.loft(P.map(([k, z]) => Array.from({length: n}, (_, j) => [k * Math.cos(j / n * TAU), k * Math.sin(j / n * TAU), z])), {closeU: true, creaseRow: creases(P), uv: (i, j) => [j / n * TAU * r, P.slice(1, i + 1).reduce((s, p, q) => s + Math.hypot(p[0] - P[q][0], p[1] - P[q][1]), 0)]});
// Half breadth of the body at `a`, on the side of `s`.
export function breadth(type, a, s) { const O = outline(type, 192); let best = 0; for (let i = 0; i < O.length; i++) { const p = O[i].p, q = O[(i + 1) % O.length].p; if ((p[0] - a) * (q[0] - a) <= 0 && p[0] !== q[0]) best = Math.max(best, s * mix(p[1], q[1], (a - p[0]) / (q[0] - p[0]))); } return best; }
// Hexagon with true flats, and the end of its bolt. 16 triangles, or 32 where one stands near.
const C6 = Array.from({length: 7}, (_, i) => [Math.cos(i * PI / 3), Math.sin(i * PI / 3)]);
function prism(g, r, z0, z1, top = r) {
  const at = (i, k, z) => [k * C6[i][0], k * C6[i][1], z], tilt = Math.hypot(z1 - z0, r - top), up = (r - top) / tilt, side = (z1 - z0) / tilt;
  for (let i = 0; i < 6; i++) { const t = (i + .5) * PI / 3, n = [Math.cos(t) * side, Math.sin(t) * side, up], v = [[i, r, z0], [i + 1, r, z0], [i + 1, top, z1], [i, top, z1]].map(([j, k, z]) => g.vertex(at(j, k, z), n, [j * r, z])); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); }
  const c = C6.slice(0, 6).map((_, i) => g.vertex(at(i, top, z1), [0, 0, 1], [top * C6[i][0], top * C6[i][1]])); for (let i = 1; i < 5; i++) g.tri(c[0], c[i], c[i + 1]);
}
function nut(g, r, fine, {h = r * 1.15, bolt = r * .55, out = r * .45} = {}) {
  if (fine < 2 && r < .029) return; // under two pixels where the middle form stands
  prism(g, r, 0, h, fine > 1 ? r * .93 : r); if (fine > 1) prism(g, bolt, h, h + out, bolt * .8);
}
const ringOf = (n, R, f, from = .5) => { for (let i = 0; i < n; i++) { const t = (i + from) / n * TAU; f(R * Math.cos(t), R * Math.sin(t), t); } };
const nuts = (g, n, R, z, r, fine, o) => { if (fine) ringOf(n, R, (x, y, t) => g.at(place(x, y, z, t), () => nut(g, r, fine, o))); };
// Upside down, at x, y, z: what is drawn upward hangs downward.
const down = (x, y, z) => ({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [x, y, z], flip: false});
const rod = (g, a, b, r, n = 8) => g.tube([a, b], r, n, {caps: true});
// Eye for the lifting gear, standing on z = 0.
function eyebolt(g, r, fine) { if (fine < 2) return; g.turn([[r * 1.0, 0], [r * 1.0, r * .35], [r * .45, r * .5], [r * .4, r * .9]], 10); const t = r * .28, R = r * .78; g.loft(Array.from({length: 15}, (_, i) => { const u = i / 14 * TAU; return Array.from({length: 7}, (_, j) => { const v = j / 7 * TAU, k = R + t * Math.cos(v); return [k * Math.cos(u), t * Math.sin(v), r * 1.5 + k * Math.sin(u)]; }); }), {closeU: true}); }
// Round-headed screw.
const screw = (g, r = .009) => g.turn([[r, 0], [r * .8, r * .5], [0, r * .75]], 5, {crease: 90});
// Fills a face with four edges, as rows from one outline to another of the same count.
const between = (g, A, B, rows, flip) => { const at = (i, j) => A[j % A.length].map((v, k) => mix(v, B[j % A.length][k], i / rows)); g.loft(Array.from({length: rows + 1}, (_, i) => A.map((p, j) => at(i, j))), {closeU: true, flip, uv: (i, j) => at(i, j).slice(0, 2)}); };
// Plate of a gusset: an outline in the plane that `lift` gives, with thickness across it. Which
// way round the outline goes does not matter.
function web(g, ring, lift, half) {
  const o = lift([0, 0], 0), e = [[1, 0], [0, 1]].map(p => sub(lift(p, 0), o)), k = sub(lift([0, 0], 1), o), face = [e[0][1] * e[1][2] - e[0][2] * e[1][1], e[0][2] * e[1][0] - e[0][0] * e[1][2], e[0][0] * e[1][1] - e[0][1] * e[1][0]].reduce((s, v, i) => s + v * k[i], 0) > 0;
  const area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - p[1] * q[0]; }, 0) > 0;
  g.loft([-half, half].map(t => ring.map(p => lift(p, t))), {closeU: true, creaseCol: ring.map((_, i) => i).concat(ring.length), flip: area !== face}); for (const s of [-1, 1]) g.fill(ring, p => lift(p, s * half), {step: .6, flip: (s > 0) !== face});
}

// --- the drawing ----------------------------------------------------------------------------------
export function drawCylinder(g, p) {
  const {side, cyl, form} = p.with, fine = form === 'near' ? 2 : form === 'far' ? 0 : 1, c = CYL[cyl], h = hand(side), way = WAY[cyl], type = c.type;
  // The object stands on the lowest nut of its stuffing box, so its own zero is there.
  g.at({X: [way, 0, 0], Y: [0, h, 0], Z: [0, 0, 1], o: [0, 0, -ORIGIN], flip: way * h < 0}, () => { body(g, type, fine, flangesOf(side, cyl)); covers(g, type, fine, REACH[cyl]); under(g, type, fine, REACH[cyl]); for (const s of [-1, 1]) foot(g, type, s, fine); for (const f of flangesOf(side, cyl)) port(g, type, f, fine); if (fine) indicator(g, type, fine); drain(g, type, side, cyl, fine); });
}
export const ORIGIN = 9.44;
const N = fine => [16, 32, 62][fine], ROUND = (r, fine) => fine === 2 ? r > .9 ? 56 : r > .45 ? 34 : r > .2 ? 24 : r > .1 ? 16 : 10 : fine ? r > .9 ? 28 : r > .45 ? 18 : r > .2 ? 12 : 7 : r > .9 ? 14 : r > .4 ? 9 : 6;
// PAINT is on what was cast and never turned: feet, necks, bottom. Like the columns under it.
// The sheet takes no wear: the shared mask of wear lies in spots, and Fig. 54 shows it even.
const SHEET = 'store/planished-sheet~0', IRON = 'store/iron-cast~2', PAINT = 'store/engine-enamel', BRIGHT = 'store/steel-turned~3', BELT = 'store/black-paint~4', BRASS = 'store/gunmetal~4', COPPER = 'store/copper-dull~4';

function body(g, type, fine, flanges) {
  const O = outline(type, N(fine), 2), {R, bottom} = BODY[type]; g.step = .4;
  // Two courses of sheet over the lagging, between the flanges of the casting.
  const lo = bottom + .045, courses = [[lo, Z.belt - .035], [Z.belt + .035, Z.top - .05]];
  g.mat(SHEET); for (const [a, b] of courses) { const n = [1, 2, 4][fine]; sweep(g, O, Array.from({length: n + 1}, (_, i) => [0, mix(a, b, i / n)])); }
  // Flange at the foot, belt and flange at the head: the casting itself, black.
  const rib = (z0, z1, d, e) => sweep(g, O, soft([[-.03, z0, 0], [d, z0], [d, z1], [-.03, z1, 0]], e, fine));
  g.mat(IRON); rib(bottom, bottom + .045, .048, .012); g.mat(BELT); if (fine > 1) { rib(Z.belt - .036, Z.belt - .003, .042, .008); rib(Z.belt + .003, Z.belt + .036, .042, .008); } else rib(Z.belt - .035, Z.belt + .035, .042, 0);
  g.mat(IRON); rib(Z.top - .05, Z.top, .052, .012);
  // Its head and its underside, from the round of the cylinder out to the edge.
  const angle = O.map(({p}) => Math.atan2(p[1], p[0])), circle = (r, z) => angle.map(t => [r * Math.cos(t), r * Math.sin(t), z]);
  between(g, circle(R * .8, Z.top), around(O, -.028, Z.top), fine ? 4 : 1, true); g.mat(PAINT); between(g, circle(R * .86, bottom), around(O, -.028, bottom), fine ? 4 : 1, false);
  if (!fine) return;
  // Bolts of the belt, and the screws that hold the sheet under the head flange.
  if (fine > 1) {
    const S = outline(type, type === 'HP' ? 30 : 38); g.mat(BRIGHT);
    for (const {p, n} of S) for (const s of [-1, 1]) g.at(s > 0 ? place(p[0] + n[0] * .024, p[1] + n[1] * .024, Z.belt + .036) : down(p[0] + n[0] * .024, p[1] + n[1] * .024, Z.belt - .036), () => nut(g, .013, 1, {h: .012}));
  }
  // Where two sheets meet: a strap with a row of screws. Fig. 54 shows none on the plain end,
  // so they are kept to the sides, and off every flange.
  const near = (a, w, z0, z1) => flanges.some(f => Math.abs(f.a - a) < (f.half?.[0] ?? f.rim) + .07 && Math.sign(f.n[1]) === Math.sign(w) && z0 < f.z + (f.half?.[1] ?? f.rim) + .05 && z1 > f.z - (f.half?.[1] ?? f.rim) - .05);
  courses.forEach(([z0, z1], k) => {
    for (const [a, s] of k ? [[-.35, 1], [-.35, -1], [REACH_OF[type] - .72, 1], [REACH_OF[type] + .62, -1]] : [[-.86 * R, 1], [-.86 * R, -1], [REACH_OF[type] + .45, 1], [REACH_OF[type] + .45, -1]]) {
      const i = O.reduce((b, {p}, j) => s * p[1] > 0 && Math.abs(p[0] - a) < Math.abs(O[b].p[0] - a) || !(s * O[b].p[1] > 0) ? j : b, 0), {p: q, n} = O[i], t = [-n[1], n[0]]; if (near(q[0], q[1], z0, z1)) continue;
      const at = (x, o, z) => [q[0] + t[0] * x + n[0] * o, q[1] + t[1] * x + n[1] * o, z], P = [[-.034, -.004], [-.031, .0035], [.031, .0035], [.034, -.004]], m = 5;
      g.mat(SHEET); g.loft(Array.from({length: m + 1}, (_, j) => P.map(([x, o]) => at(x, o, mix(z0, z1, j / m)))), {creaseCol: [1, 2], uv: (j, l) => [l * .02 + .4, mix(z0, z1, j / m)]});
      if (fine > 1) { g.mat(BRIGHT); const v = Math.round((z1 - z0) / .15); for (let j = 0; j < v; j++) g.at(aim(at(0, .003, mix(z0, z1, (j + .5) / v)), [n[0], n[1], 0]), () => screw(g)); }
    }
  });
}
const REACH_OF = {LP: 2.1, IP: 2.18, HP: 2.23};

function covers(g, type, fine, reach) {
  const v = COVER[type], T = Z.top, seg = r => ROUND(r, fine), turn = (P, r, e = .008) => g.turn(soft(P, e, fine), seg(r));
  // A lid is mapped from its middle outward, as a sheet laid over it: no smear, no seam.
  const lid = (P, r, e = .008) => { const Q = soft(P, e, fine), far = [0]; for (let i = Q.length - 1; i > 0; i--) far.unshift(far[0] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const n = seg(r), a = j => j / n * TAU, m = Q.at(-1)[0]; g.loft(Q.map(([k, z]) => Array.from({length: n}, (_, j) => [k * Math.cos(a(j)), k * Math.sin(a(j)), z])), {closeU: true, creaseRow: creases(Q), uv: (i, j) => [(far[i] + m) * Math.cos(a(j)), (far[i] + m) * Math.sin(a(j))]}); };
  // Cylinder cover: a turned rim with its nuts, then the crown under sheet.
  g.mat(BRIGHT); turn([[v.rim - .03, T - .01, 0], [v.rim, T, 0], [v.rim, T + .058], [v.step - .02, T + .058, 0]], v.rim, .008);
  g.mat(SHEET); { const n = fine ? 7 : 2, cone = Array.from({length: n + 1}, (_, i) => { const t = i / n; return [mix(v.step - .035, v.crown + .02, t), mix(T + .098, v.at - .02, t ** 1.06), 0]; }); lid([[v.step, T + .055, 0], [v.step, T + .092], ...cone], v.rim, .012); }
  g.mat(IRON); lid([[v.crown + .035, v.at - .035, 0], [v.crown + .03, v.at - .008], [v.crown - .03, v.at, .02], [mix(v.crown, v.bell, .45), mix(v.at, v.bellAt, .35), .10], [v.bell + .02, v.bellAt - .035, .03], [v.bell + .02, v.bellAt], [v.post, v.bellAt, 0]], v.crown, .01);
  g.mat(BRIGHT); nuts(g, v.nuts, (v.rim + v.step) / 2, T + .058, v.nut, fine);
  if (fine > 1) { nuts(g, 8, v.crown - .02, v.at - .004, .02, fine); ringOf(4, v.step * .62, (x, y, t) => g.at(place(x, y, mix(T + .098, v.at - .02, ((v.step - .035 - v.step * .62) / (v.step - .055 - v.crown)) ** 1.06) - .012, t), () => eyebolt(g, .052, fine))); }
  relief(g, 0, 0, v.bellAt, v.post, v.up, fine);
  const box = (x, y, r, tier, n) => { // cover of a piston valve
    g.mat(BRIGHT); g.at(place(x, y, 0), () => { turn([[r - .02, T - .01, 0], [r, T, 0], [r, T + .055], [tier - .02, T + .055, 0]], r); g.mat(IRON); lid([[tier, T + .05, 0], [tier, T + .125], [tier - .03, T + .165, .03], [.16, T + .165, 0], [.14, T + .20], [0, T + .20]], tier, .012); g.mat(BRIGHT); nuts(g, n, (r + tier) / 2, T + .055, .030, fine);
      // The middle one is the cap over the tail of the spindle, the taller one the relief valve.
      g.mat(BRASS); turn([[.125, T + .19, 0], [.125, T + .222], [.068, T + .235, .02], [.066, 13.36], [.05, 13.405, .03], [0, 13.41]], .1, .006); if (fine) nuts(g, 6, .10, T + .222, .013, 1); });
    relief(g, x + (type === 'HP' ? -.36 : .33), y, T + .165, .10, 13.48, fine);
  };
  if (type === 'IP') for (const y of VALVE_W.IP) box(reach, y, .59, .507, 22); if (type === 'HP') box(reach, 0, .65, .52, 24);
  if (type !== 'LP') return;
  // Cover of the slide valves, .80 by 3.06, its side to the cylinder straight, its ends round;
  // on it the two cylinders that bear the weight of the valves.
  const side = [[.40, .25], [.375, .75], [.32, 1.12], [.21, 1.38], [.04, 1.51], [-.15, 1.52], [-.30, 1.41], [-.36, 1.21], [-.36, .75], [-.36, .25]], half = smoothed([...side, ...side.toReversed().map(([a, w]) => [a, -w])]), E = withNormals(spread(half, [20, 40, 72][fine])).map(({p, n}) => ({p: [p[0] + reach, p[1]], n}));
  g.mat(BRIGHT); sweep(g, E, soft([[0, T, 0], [0, T + .055], [-.085, T + .055, 0]], .008, fine)); g.mat(IRON); sweep(g, E, soft([[-.085, T + .05, 0], [-.085, T + .085], [-.13, T + .085, 0]], .01, fine)); g.fill(E.map(({p, n}) => [p[0] - n[0] * .13, p[1] - n[1] * .13]), ([x, y]) => [x, y, T + .085], {step: .4});
  if (fine) { g.mat(BRIGHT); const B = withNormals(spread(half, 30)); for (const {p, n} of B) g.at(place(p[0] + reach - n[0] * .042, p[1] - n[1] * .042, T + .055), () => nut(g, .028, fine)); }
  for (const y of VALVE_W.LP) g.at(place(reach, y, 0), () => {
    g.mat(IRON); turn([[.365, T + .08, 0], [.365, T + .115], [.275, T + .125, .03], [.27, 13.045, .02], [.365, 13.05], [.365, 13.105], [.285, 13.11, 0]], .36, .01);
    g.mat(SHEET); g.turn([.0, .33, .66, 1].map(t => [.285, mix(13.105, 13.71, t)]), seg(.285));
    g.mat(IRON); lid([[.285, 13.70, 0], [.365, 13.705], [.365, 13.755], [.33, 13.757, 0], [.33, 13.77], [.20, 13.805, .06], [0, 13.82]], .36, .008);
    if (fine) { ringOf(8, .328, (x, w, t) => { g.mat(BRIGHT); g.at(place(x, w, 0, t), () => { g.tube([[0, 0, 13.10], [0, 0, 13.71]], .0135, fine > 1 ? 8 : 5); g.at(place(0, 0, 13.755), () => nut(g, .027, fine)); g.at(place(0, 0, 13.105), () => nut(g, .024, 1, {h: .024})); }); }); nuts(g, 10, .325, T + .115, .024, fine); g.mat(BRASS); g.at(place(0, 0, 13.815), () => { g.turn([[.045, 0], [.045, .025], [.02, .035], [.02, .07], [0, .072]], 12); }); }
  });
}
// Relief valve: seat with its nuts, spring case, cap with the set screw.
function relief(g, x, y, z, r, top, fine) {
  g.mat(BRASS); g.at(place(x, y, 0), () => {
    const n = ROUND(r, fine), l = top - z;
    slim(g, soft([[r * 1.55, z - .005, 0], [r * 1.55, z + .035], [r * 1.02, z + .045, .015], [r, z + l * .34, 0], [r * 1.10, z + l * .36], [r * 1.10, z + l * .42], [r, z + l * .44, 0], [r * .97, z + l * .86, 0], [r * .74, z + l * .955, r * .4], [r * .40, z + l * .97, 0], [r * .40, z + l], [0, z + l]], .006, fine), n, r);
    if (fine) nuts(g, 6, r * 1.3, z + .035, Math.max(.013, r * .16), 1); if (fine < 2) return;
    // Slots through which it blows, dark, and the nut of the set screw.
    g.mat('store/void'); ringOf(12, r + .0008, (a, b, t) => g.at({X: [0, 0, 1], Y: [Math.sin(t), -Math.cos(t), 0], Z: [Math.cos(t), Math.sin(t), 0], o: [a, b, z + l * .20], flip: false}, () => g.box([-l * .075, -r * .07, -.004], [l * .075, r * .07, .0003], {})));
    g.mat(BRIGHT); g.at(place(0, 0, z + l), () => nut(g, r * .30, 2));
  });
}

function under(g, type, fine, reach) {
  const {R, bottom} = BODY[type], hub = bottom + (type === 'LP' ? .15 : .08), Rb = R * .87, rg = ROD;
  const seg = ROUND(1, fine), turn = (P, e = .012, n = seg) => g.turn(soft(P, e, fine), n);
  // The bottom rises to the middle, as the cover does, with webs from the box to the rim.
  g.mat(PAINT); const rows = fine ? fine + 2 : 1; turn([[.265, 9.72, 0], ...(fine ? [[.262, bottom - .02, 0], [.30, hub - .02, 0]] : []), ...Array.from({length: rows + 1}, (_, i) => [mix(.36, Rb, i / rows), mix(hub, bottom, (i / rows) ** 1.4), 0])]);
  const n = type === 'HP' ? 6 : 8;
  if (fine) for (let i = 0; i < n; i++) { const t = (i + .5) / n * TAU, C = Math.cos(t), S = Math.sin(t), lift = ([r, z], k) => [r * C - k * S, r * S + k * C, z]; web(g, [[.25, bottom - .16], [.45, bottom - .10], [Rb * .96, bottom - .006], [Rb * .96, bottom + .02], [.30, hub + .03], [.25, hub]], lift, .019, fine); }
  // Stuffing box of the piston rod: box, gland with its studs, and the lip that catches the drip.
  turn([[.19, 9.625, 0], [.272, 9.625], [.272, 9.68], [.282, 9.69, 0], [.282, 9.74], [.262, 9.75, 0]], .008, ROUND(.3, fine)); if (!fine) { g.turn([[rg, 9.505], [.245, 9.515], [.245, 9.63]], 8); return; }
  const m = ROUND(.24, fine); g.mat(BRASS); turn([[rg, 9.66, 0], [rg, 9.505], [.166, 9.497, .006], [.174, 9.515, 0], [.248, 9.517], [.248, 9.557], [.176, 9.563, 0], [.173, 9.63, 0]], .006, m);
  g.mat(BRIGHT); ringOf(8, .213, (x, y, t) => { g.tube([[x, y, 9.515], [x, y, 9.64]], .013, fine > 1 ? 8 : 5); g.at({...down(x, y, 9.517), X: [Math.cos(t), Math.sin(t), 0], Y: [Math.sin(t), -Math.cos(t), 0]}, () => nut(g, .026, fine)); });   // Oil cup of the gland, on a pipe from the side of the box.
  if (fine > 1) { g.mat(BRASS); rod(g, [.24, .10, 9.60], [.33, .14, 9.60], .009); g.at(place(.33, .14, 0), () => g.turn([[0, 9.585], [.014, 9.586], [.014, 9.615], [.034, 9.63], [.036, 9.675], [.031, 9.676], [.028, 9.64], [0, 9.636]], 14)); }
  // Bottom of the chests with the glands of their spindles.
  if (type === 'LP') {
    const E = withNormals(spread([[1.26, -1.42], [1.6, -1.49], [2.05, -1.47], [2.36, -1.30], [2.62, -1.0], [2.78, -.53], [2.83, 0], [2.78, .53], [2.62, 1.0], [2.36, 1.30], [2.05, 1.47], [1.6, 1.49], [1.26, 1.42]], fine > 1 ? 72 : 36));
    g.mat(PAINT); sweep(g, E, soft([[-.05, Z.chest, 0], [.045, Z.chest], [.045, Z.chest + .042], [0, Z.chest + .05, .02], [0, bottom + .01, 0]], .01, fine)); g.fill(E.map(({p, n}) => [p[0] - n[0] * .045, p[1] - n[1] * .045]), ([x, y]) => [x, y, Z.chest], {step: .4, flip: true});
    if (fine > 1) { g.mat(BRIGHT); const S = withNormals(spread(E.map(e => e.p), 34)); for (const {p, n} of S) g.at(down(p[0] + n[0] * .016, p[1] + n[1] * .016, Z.chest), () => nut(g, .018, 1)); }
  }
  // The flat floor of a chest is stayed: ribs from each gland, and on the outboard side, clear of
  // the guides and the weigh shaft, a door over the hole of its core. No picture shows this side.
  if (fine) {
    const q = Z.chest; g.mat(PAINT);
    for (const y of VALVE_W[type]) for (let i = 0; i < 4; i++) { const t = (i + .5) * PI / 2, C = Math.cos(t), S = Math.sin(t); web(g, [[.115, q - .10], [.17, q - .085], [.42, q - .014], [.43, q + .012], [.115, q + .012]], ([r, z], k) => [reach + r * C - k * S, y + r * S + k * C, z], .015); }
    if (type !== 'HP') for (const y of [-.30, .30]) web(g, [[1.38, q + .012], [1.38, q - .02], [1.48, q - .055], [2.52, q - .055], [2.62, q - .02], [2.62, q + .012]], ([a, z], k) => [a, y + k, z], .015);
    const [a, w] = {LP: [1.62, 1.14], IP: [1.58, 1.06], HP: [1.50, .56]}[type]; g.at(down(a, w, q), () => { g.turn(soft([[.150, -.004, 0], [.146, .022, .01], [.146, .040], [.10, .044, 0], [.085, .056, .02], [0, .056]], .006, fine), ROUND(.15, fine)); g.mat(BRIGHT); nuts(g, 8, .122, .042, .017, fine); });
  }
  for (const y of VALVE_W[type]) g.at(place(reach, y, 0), () => {
    const b = .20, q = Z.chest, r = .054; // the feet of the valve guides begin .225 from here: engine/valves.mjs
    g.mat(PAINT); turn([[.125, q - .115, 0], [.13, q - .055, .02], [b, q - .040], [b, q, 0]], .012, ROUND(b, fine)); turn([[.10, 9.745, 0], [.128, 9.745], [.128, q - .1, 0]], .008, ROUND(.12, fine)); nutsDown(g, 8, b - .038, q - .038, .022);
    g.mat(BRASS); turn([[r, 9.78, 0], [r, 9.665], [.080, 9.658, .005], [.084, 9.672, 0], [.135, 9.674], [.135, 9.702], [.086, 9.706, 0], [.084, 9.76, 0]], .005, ROUND(.15, fine));
    g.mat(BRIGHT); ringOf(4, .112, (x, w, t) => { g.tube([[x, w, 9.672], [x, w, 9.755]], .010, 6); g.at({...down(x, w, 9.674), X: [Math.cos(t), Math.sin(t), 0], Y: [Math.sin(t), -Math.cos(t), 0]}, () => nut(g, .019, fine)); });
  });
}
const nutsDown = (g, n, R, z, r) => { g.mat(BRIGHT); ringOf(n, R, (x, y) => g.at(down(x, y, z), () => nut(g, r, 1))); };

// The foot: a hollow leg of the casting from its flange up the side of the cylinder, where it
// ends. On the intermediate it leans in all the way to the belt (Fig. 55, dashed in the elevation
// up to z 11.30), and the high pressure is taken after it; on the low pressure it stands upright
// and closes in a round shoulder some .65 over the bottom (Fig. 54).
function foot(g, type, s, fine) {
  const low = type === 'LP', a0 = -.62, a1 = 1.06, w0 = .90, w1 = 1.575, head = low ? 10.74 : 11.30, k = fine > 1 ? 3 : fine, e = .085;
  // The high-pressure cylinder ends before its foot does: the leg grows narrower as it rises.
  const far = Math.min(a1, .80 * BODY[type].R), sideAt = (() => { const m = new Map(); return v => { const a = Math.min(v, far), q = a.toFixed(3); if (!m.has(q)) m.set(q, breadth(type, a, s) + .055); return m.get(q); }; })(); // it stands that far off the sheet, and turns in to the casting under it
  const skinAt = (a, z) => low ? mix(sideAt(a) - .08, w1, Math.sqrt(1 - clamp((z - 10.12) / (head - 10.12)) ** 2)) : mix(w1, sideAt(a), clamp((z - Z.foot) / (head - Z.foot)) ** .92);
  g.at({X: [1, 0, 0], Y: [0, s, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: s < 0}, () => {
    g.step = .4; g.mat(PAINT);
    const ring = (z, out = 0) => {
      const t = clamp((z - Z.foot) / (head - Z.foot)), up = clamp((z - (head - .24)) / .24), pull = .24 * (1 - Math.sqrt(1 - up * up)) - out, A = a0 + pull, B = mix(a1, far, t) - pull, turnIn = clamp((z - (head - .10)) / .10), inset = low ? 0 : .10 * (1 - Math.sqrt(1 - turnIn * turnIn)), face = a => skinAt(a, z) + out - inset, I = Math.min(w0, face(A) - .24, face(B) - .24) - out, P = []; // the high-pressure cylinder is narrower than its feet stand apart
      const c = (ca, cw, from) => { for (let j = 0; j <= k; j++) { const q = (from + j / Math.max(1, k)) * PI / 2; P.push([ca + e * Math.cos(q), cw + e * Math.sin(q), z]); } }, m = [1, 3, 5][fine];
      c(B - e, I + e, -1); for (const v of fine > 1 ? [.35, .7] : []) P.push([B, mix(I + e, face(B) - e, v), z]);
      c(B - e, face(B) - e, 0); for (let j = 1; j < m; j++) { const a = mix(B - e, A + e, j / m); P.push([a, face(a), z]); }
      c(A + e, face(A) - e, 1); for (const v of fine > 1 ? [.3, .65] : []) P.push([A, mix(face(A) - e, I + e, v), z]);
      c(A + e, I + e, 2); for (let j = 1; j < m; j++) P.push([mix(A + e, B - e, j / m), I, z]); return P;
    };
    const fillet = fine > 1 ? [[0, .045], [.010, .020], [.028, .006]] : [];
    g.loft([...fillet.map(([d, o]) => ring(Z.foot + d, o)), ...[[0, .7, 1.25, 1.47], [0, .4, .8, 1.23, 1.37, 1.44, 1.47], [.05, .14, .30, .52, .76, 1.0, 1.23, 1.31, 1.37, 1.41, 1.44, 1.46, 1.47]][fine].map(d => ring(Z.foot + d / 1.47 * (head - Z.foot)))], {closeU: true});
    // Its flange, on the flange of the column, edge to edge.
    const {w0: p, w1: q} = FOOT, r = .06, C = [[FOOT.a1 - r, p + r, -1], [FOOT.a1 - r, q - r, 0], [FOOT.a0 + r, q - r, 1], [FOOT.a0 + r, p + r, 2]].flatMap(([x, y, f]) => fine ? Array.from({length: k + 1}, (_, j) => { const v = (f + j / k) * PI / 2; return [x + r * Math.cos(v), y + r * Math.sin(v)]; }) : [[x + (f < 1 ? r : -r), y + (f === 0 || f === 1 ? r : -r)]]);
    const F = withNormals(C); sweep(g, F, soft([[-.05, FOOT.under, 0], [0, FOOT.under], [0, FOOT.top], [-.05, FOOT.top, 0]], .009, fine)); for (const [z, flip] of [[FOOT.top, false], [FOOT.under, true]]) g.fill(F.map(({p, n}) => [p[0] - n[0] * .012, p[1] - n[1] * .012]), ([x, y]) => [x, y, z], {step: .5, flip});
    if (!fine) return;
    // Webs that carry the load out to the edge: the flutes at the foot of Fig. 55.
    const face = skinAt, row = FOOT.row(type);
    for (const i of type === 'LP' ? [1, 3, 5] : [0, 2, 4]) { const a = (row[i] + row[i + 1]) / 2; web(g, [[q - .035, FOOT.top - .003], [q - .035, FOOT.top + .035], [face(a, 10.05) + .045, 10.05], [face(a, 10.50) - .01, 10.50], [face(a, 10.05) - .02, 10.05], [w1 - .02, FOOT.top - .003]], ([w, z], t) => [a - t, w, z], .021); }
    for (const [a, to] of [[a0, FOOT.a0 + .03], [a1, FOOT.a1 - .03]]) for (const w of [1.122, 1.328]) web(g, [[to, FOOT.top - .003], [to, FOOT.top + .035], [mix(a, to, .25), 10.02], [a + (a - to) * .05, 10.36], [a + (a - to) * .1, FOOT.top - .003]], ([x, z], t) => [x, w + t, z], .018);
    const bolts = [...row.flatMap(a => FOOT.edge.map(w => [a, w])), ...FOOT.end.flatMap(w => type === 'LP' ? [[-.745, w]] : [[-.745, w], [1.175, w]])];
    g.mat(BRIGHT); for (const [a, w] of bolts) g.at(place(a, w, FOOT.top, a * 3), () => nut(g, .040, fine));
  });
}

// A flange of a port, on a neck out of the body.
function port(g, type, f, fine) {
  const s = Math.sign(f.n[1]) || 1, wall = s * breadth(type, f.a, s), w = f.seat ? wall + s * .085 : f.w, dir = [f.n[0], f.n[1], 0], o = [f.a, w, f.z], t = .055; g.mat(PAINT);
  if (f.half) return rectangle(g, f, w, wall, fine);
  const r = f.bore, R = f.rim, n = ROUND(Math.max(r, .46), fine), neck = r + .045, back = f.seat ? .20 : .75, k = Math.max(8, Math.round(R * 30 / 2) * 2);
  g.at(aim(o, dir), () => {
    g.turn(soft([[neck + .05, -back, 0], [neck + .02, -.16, 0], [neck, -t - .03, .02], [R, -t], [R, 0], [r, 0], [r, -.12, 0]], .009, fine), n);
    // The flange on the pipe belongs to the joint and is drawn here too, so a run needs only to
    // end at the face. Without a pipe a cover closes the hole.
    if (f.pipe) { const q = Math.min(f.pipe, R - .09); g.turn(soft([[R, .006, 0], [R, t + .006], [q + .035, t + .012, .012], [q + .004, t + .075, 0]], .009, fine), n); }
    else if (!f.seat) { g.mat(BRIGHT); g.turn(soft([[R, .004, 0], [R, .045], [R * .72, .047, 0], [R * .66, .075, .03], [0, .075]], .008, fine), n); }
    g.mat(BRIGHT); const m = R - Math.min(.05, (R - neck) * .5), b = clamp(R * .055, .02, .030); nuts(g, k, m, f.pipe ? t + .006 : f.seat ? 0 : .045, b, fine); if (fine > 1) ringOf(k, m, (x, y) => g.at(down(x, y, -t), () => nut(g, b, 1)));
  });
}
function rectangle(g, f, w, wall, fine) {
  const s = Math.sign(f.n[1]), k = fine > 1 ? 3 : 1, box = (h, v, e, y) => [[1, -1, -1], [1, 1, 0], [-1, 1, 1], [-1, -1, 2]].flatMap(([a, b, q]) => Array.from({length: k + 1}, (_, j) => { const t = (q + j / k) * PI / 2; return [a * (h - e) + e * Math.cos(t), y, b * (v - e) + e * Math.sin(t)]; }));
  // x along, z up; the face looks to +y of a frame of its own.
  g.at({X: [1, 0, 0], Y: [0, s, 0], Z: [0, 0, 1], o: [f.a, 0, f.z], flip: s < 0}, () => {
    const [H, V] = f.half, [h, v] = f.open, W = Math.abs(w), t = .065, in0 = Math.abs(wall) - .06, L = rows => g.loft(rows, {closeU: true, flip: true, creaseRow: rows.length > 4 ? [2, 3, 5, 6] : []});
    L([box(h + .06, v + .05, .13, in0), box(h + .045, v + .035, .12, W - t - .02), box(h + .055, v + .045, .12, W - t), box(H - .008, V - .008, .11, W - t), box(H, V, .11, W - t + .008), box(H, V, .11, W - .008), box(H - .008, V - .008, .11, W), box(h, v, .09, W), box(h, v, .09, W - .2)]);
    // The flange of the ribbed casting that joins it to the pipe: engine/steam.mjs.
    const lid = (a, b, y) => box(a, b, .11, y); g.loft([lid(H, V, W + .004), lid(H, V, W + .038), lid(H - .008, V - .008, W + .046)], {closeU: true, flip: true, creaseRow: [1]}); g.fill(lid(H - .008, V - .008, 0).map(p => [p[0], p[2]]), ([x, z]) => [x, W + .046, z], {step: .4, flip: true});
    if (!fine) return; g.mat(BRIGHT); const m = .048, ring = box(H - m, V - m, .07, 0).map(p => [p[0], p[2]]), at = spread(ring, 26); for (const [x, z] of at) { g.at(aim([x, W + .046, z], [0, 1, 0]), () => nut(g, .024, fine)); g.at(aim([x, W - t, z], [0, -1, 0]), () => nut(g, .022, 1)); }
  });
}

// The indicator gear: a pipe up the plain end from the bottom of the cylinder to its head,
// a cock at each, and between them the cock for the instrument (Fig. 54, left).
const INDICATOR = {LP: 233, IP: 230, HP: 222};
function indicator(g, type, fine) {
  const {R} = BODY[type], t = INDICATOR[type] * PI / 180, C = Math.cos(t), S = Math.sin(t), at = (o, z, x = 0) => [(R + o) * C - x * S, (R + o) * S + x * C, z], lo = type === 'LP' ? 10.42 : 10.30, hi = 12.55, mid = 11.02, r = .021, n = fine > 1 ? 10 : 6, out = [C, S, 0];
  for (const z of [lo, hi]) {
    g.mat(BRASS); g.at(aim(at(0, z), out), () => { g.turn(soft([[.062, -.01, 0], [.062, .018], [.034, .022, .008], [.032, .07, 0], [.045, .074], [.045, .108], [.032, .112, 0], [.030, .175, 0], [0, .178]], .004, fine), fine > 1 ? 16 : 8); if (fine > 1) nuts(g, 4, .048, .018, .009, 1); });
    // Plug and handle of the cock.
    g.at(aim(at(.09, z), [-S, C, 0]), () => { g.turn([[.022, -.06], [.026, .045], [.015, .05], [.015, .07], [0, .071]], 8); g.mat('store/steel-worn~4'); g.box([-.010, -.012, .056], [.010, .155, .068], {bevel: .004}); });
  }
  g.mat(COPPER); const x = .145;
  g.tube(Array.from({length: 9}, (_, i) => at(x, mix(lo, hi, i / 8))), r, n); for (const z of [lo + .055, hi - .055, mid - .075, mid + .075]) { g.mat(BRASS); g.at(place(...at(x, z - .018)), () => nut(g, .036, 1, {h: .036})); }
  g.mat(BRASS); g.at(place(...at(x, 0)), () => g.turn(soft([[r, mid - .06, 0], [.034, mid - .05], [.040, mid], [.034, mid + .05], [r, mid + .06, 0]], .01, fine), 12)); g.at(aim(at(x, mid), out), () => { g.turn([[.024, 0], [.024, .06], [.033, .062], [.033, .085], [.020, .09], [.020, .115], [0, .116]], 10); }); g.at(aim(at(x, mid), [-S, C, 0]), () => { g.turn([[.018, 0], [.018, .055], [0, .056]], 8); g.mat('store/steel-worn~4'); g.box([-.009, -.010, .045], [.009, .125, .056], {bevel: .004}); });
  // Clips that hold it off the sheet.
  if (fine > 1) for (const z of [11.75, 10.72]) { g.mat(BRIGHT); g.at(aim(at(0, z), out), () => { g.turn([[.026, 0], [.026, .008], [.009, .010], [.009, .12]], 10); }); g.at(place(...at(x, z - .012)), () => g.turn([[.022, 0], [.031, 0], [.031, .024], [.022, .024]], 12)); }
}
// The cock at the bottom of the cylinder where today's drain begins.
function drain(g, type, side, cyl, fine) {
  const e = endOf(side, [`steam/drain-*-${DRAIN[cyl]}`, 0]); if (!e || BODY[type].bottom < e.p[2] + .05) return;
  const a = WAY[cyl] * (e.p[0] - CYL[cyl].u), w = e.p[1], z = e.p[2], b = BODY[type].bottom;
  g.mat(BRASS); g.at(place(a, w, 0), () => g.turn(soft([[0, z - .045], [.028, z - .043], [.036, z - .02], [.036, z + .03], [.028, z + .04, 0], [.028, b - .02], [.060, b - .018], [.060, b + .002, 0]], .006, fine), fine ? 12 : 5));
}

// Everything that `part('cylinders')` of one engine sets down, in the frame of that engine;
// sg is 1 for port, -1 for starboard.
export function cylinders(g, sg) { const side = sg > 0 ? 'port' : 'starboard'; CYL.forEach((c, cyl) => g.put('prop/engine-cylinder', c.u, 0, ORIGIN, 0, {with: {side, cyl}})); }
