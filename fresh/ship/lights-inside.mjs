// How a side light shows in a room. One way for every wall at the ship's side.
//
// The light is screwed to the plate, between two frames (the Big Piece of Titanic). What
// the room makes of that depends on who lived there:
//
//   lined   first and second class, and public rooms: the lining stands clear of the
//           plate, so it has an opening, a box back to the plate and a frame round it.
//           hole(p, W, limits)       the opening, to cut in the lining
//           boxed(g, p, W, hole)     box, frame and light
//   bare    third class, crew, stores: painted plate and frames in view, the light flat
//           on the plate. RMG 20506 (Olympic, third-class saloon), H1528 (Olympic, E),
//           Byron's third-class cabin of Olympic, H1402 (Themistocles, Harland & Wolff).
//           bare(g, {...})           plate, frames, brackets and the lights in it
//
// W is the lining: {o: [x, y] a point of it, e: along it, n: into the room}, both of
// length one. All here is in the ship's own metres, whatever frame the caller draws in.
//
// The hull draws what the sea sees of each light (hull/ports, props/_side-light-sea.mjs).
// The objects in the rooms leave that out (option `room`), so nothing is drawn twice.
// hull/inside, the bare skin behind all rooms, has a hole at every light: skin(), plates().
//
// Status: that lined rooms had boxes follows from the depth of a frame; their form, a
// plain splay with a flat frame, is inferred. No photograph found shows one from close by.
import {plan, deckZ, headAt, stripsAt, itemsIn, above, SHOOTS} from './plan.mjs';
import {half, outward} from './sheets.mjs';
import {SIDE} from './section.mjs';
import {CHANNEL, between, facing, frameFacing, isWeb, sectionUnder} from './steel.mjs';
import {KNEE, LAPS, kneeRing, proud, roomFor, seams, thickAt} from './structure/side.mjs';
import {PLATE, lightOf} from './structure/lights.mjs';
import {faceAt} from './structure/plates.mjs';
import {room, seatRing, sizes} from './props/_side-light.mjs';
import {LID, WINDOW, pane} from './props/side-window.mjs';
import {cornice} from './panels.mjs';

// Where bare plating is drawn, in from the hull's form: clear of the inner strakes and of
// the bare skin (skin(), below), whose larger facets come up to .02 further in.
export const BARE = .065;
// The object of each pattern, and the hole it is drawn for.
const OF = {two: ['side-light', .318], three: ['side-light-three', .444], fixed: ['side-light-fixed', .483], iron: ['side-light-iron', .343], vent: ['side-light-vent', .381], pivot: ['side-light-pivot', .711], window: ['side-window'], flush: ['side-window']};
const EDGE = .015;           // by which the plate of the object laps over the hole left for it
const key = p => p.id + (p.y > 0 ? '+' : '-');
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Lights that somebody has shown. The trade port-linings sees to the rest.
export const shown = g => g.lightsShown ??= new Map();

// All about one light: `at` the middle of the hole on the inner face of the plate, `out`
// away from the ship, `turn` and `lean` of the object, and what it needs.
const seats = new Map();
export function seat(p, bare = false) {
  const k = key(p) + bare; if (seats.has(k)) return seats.get(k);
  const {x, z} = p, L = lightOf(p), side = p.y < 0 ? -1 : 1, n = outward(x, z), out = [n[0], -side * n[1], n[2]], o = bare ? -BARE - proud(x, z) + .002 : faceAt(x, z, side) - PLATE;
  const step = bare ? 2 : 4, lean = Math.round(Math.asin(n[2]) * 180 / Math.PI / step) * step || 0, k1 = OF[L.pattern][1] ? L.d / OF[L.pattern][1] : 1, base = room(L.pattern, OF[L.pattern][1]), grow = v => v.map(q => q * k1);
  const s = {p, L, side, out, lean, scale: k1, at: [x + out[0] * o, side * half(x, z) + out[1] * o, z + out[2] * o], turn: Math.atan2(-out[1], -out[0]), plate: grow(base.plate), clear: grow(base.clear)};
  seats.set(k, s); return s;
}
// The frame of the object in the ship: inboard, along, up.
function axes(s) { const c = Math.cos(s.turn), q = Math.sin(s.turn), a = s.lean * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); return {X: [c * ca, q * ca, -sa], Y: [-q, c, 0], Z: [c * sa, q * sa, ca]}; }
const world = (s, A, x, y, z) => s.at.map((v, i) => v + A.X[i] * x + A.Y[i] * y + A.Z[i] * z);
// In the ship's own metres, inside whatever at() the caller has open.
const plain = (g, draw) => { const was = g.stack; g.stack = []; try { return draw(); } finally { g.stack = was; } };

// Daylight comes in as a disc before the glass (core.mjs, port): only by day, and nothing
// shines there at night. It lies clear of the gear. A plate door has no glass.
function daylight(g, s) {
  const {pattern, d} = s.L, A = axes(s), k = s.scale; if (pattern === 'flush') return;
  if (pattern === 'vent') return void g.port(world(s, A, .31, 0, 0), ['X', 'Z'].map(q => A[q]).reduce((a, b) => a.map((v, i) => .9 * v - .436 * b[i])), .15);
  const [x, r] = pattern === 'pivot' ? [.185, .27] : pattern === 'window' ? [.06, .38] : (c => [(c.x1 + .055) * k, c.glass * k])(sizes(pattern, OF[pattern][1])); void d;
  g.port(world(s, A, x, 0, 0), A.X, r);
}
// The object, in its three forms. `bare`: on plating drawn at BARE.
// `seated`: the plating goes up to its ring already (seatPlate), so it brings no plate of its own.
export function light(g, p, bareToo = false, {dark = false, seated = false} = {}) {
  const s = seat(p, bareToo), more = {room: seated ? 'bare' : true, ...(s.lean ? {lean: s.lean} : {}), ...(s.L.pattern === 'flush' ? {kind: 'flush'} : {})};
  // One that leans stands still: the works of the object turn about upright axes.
  const still = s.lean && !['fixed', 'window', 'flush'].includes(s.L.pattern) ? {pose: {main: 0}} : {};
  plain(g, () => { g.put('prop/' + OF[s.L.pattern][0], ...s.at, s.turn, {scale: s.scale, with: more, ...still}); if (!dark) daylight(g, s); });
  shown(g).set(key(p), {by: g.current?.id, bare: bareToo, at: s.at});
}

// --- lined walls -----------------------------------------------------------
export const wallFrame = (p, q, n) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return {o: p, e: [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n, L: l}; };
// The opening in lining W for light p: {a, b, lo, hi} along W and in height over the keel,
// `s` and `z` the middle of the light on it, `deep` from the lining to the plate. `within`
// may hold it back: {from, to, lo, hi}, the faces of partitions, a dado, a cornice.
export function hole(p, W, within = {}) {
  const s = seat(p), d = [s.at[0] - W.o[0], s.at[1] - W.o[1]], along = d[0] * W.e[0] + d[1] * W.e[1], deep = -(d[0] * W.n[0] + d[1] * W.n[1]), [w, lo, hi] = s.clear, z = p.z;
  const h = {a: Math.max(along - w, within.from ?? -1e9), b: Math.min(along + w, within.to ?? 1e9), lo: Math.max(z + lo, within.lo ?? -1e9), hi: Math.min(z + hi, within.hi ?? 1e9), s: along, z, deep, light: p};
  h.hard = [within.hardFrom ? within.from : -1e9, within.hardTo ? within.to : 1e9];   // the box may not go on behind these
  h.cut = [h.a > along - w + 1e-6, h.b < along + w - 1e-6, h.lo > z + lo + 1e-6, h.hi < z + hi - 1e-6]; return h;
}
// Box from the opening to the plate, a frame round the opening, and the light. `mat` of
// the box, `trim` of the frame, or null where the room draws a frame of its own; `band`
// its width. `face`: how far the lining's face stands before W.
// `recess`: a whole bay left open over the panelling, straight back to the white plate, as in
// the third-class smoking room (RMG 20507, Olympic); the room draws its sill and brackets.
export function boxed(g, p, W, h, {mat = 'steelWhite', trim = mat, band = .048, thick = .016, face = 0, recess = false} = {}) {
  const s = seat(p), A = axes(s), [w, lo, hi] = s.plate, was = g.material, k = W.e[1] * W.n[0] - W.e[0] * W.n[1] > 0; // whether along, up and into the room are right-handed
  const on = (u, z, o) => { const q = o + face - (W.back?.(u, z) ?? 0); return [W.o[0] + W.e[0] * u + W.n[0] * q, W.o[1] + W.e[1] * u + W.n[1] * q, z]; }, turned = A.Y[0] * W.e[0] + A.Y[1] * W.e[1] > 0 ? 1 : -1;
  // The far end is the edge of the plate the light is screwed to (boxPlate). Beside a partition
  // the box widens behind it: the partition ends at the lining.
  const back = [[-w, lo], [w, lo], [w, hi], [-w, hi]].map(([y, z]) => world(s, A, .004, clamp(turned * y, ...[h.hard[0] - h.s, h.hard[1] - h.s].map(v => turned * v).sort((a, b) => a - b)), z)).map(([x, y, z]) => [x, s.side * Math.min(Math.abs(y), half(x, z) - .004), z]) /* where her side is hollow or curved the flat plate's corners lie outside it */, front = (e, o) => [on(h.a - e, h.lo - e, o), on(h.b + e, h.lo - e, o), on(h.b + e, h.hi + e, o), on(h.a - e, h.hi + e, o)], out = A.X[0] * W.n[0] + A.X[1] * W.n[1];
  // Half way back; of a recess, where its sides meet the plate, a little before the plane of
  // the light, since the hull curves away from that.
  const mid = front(0, 0).map((v, i) => { if (!recess) return v.map((c, j) => (c + back[i][j]) / 2); const t = (.045 - v.reduce((q, c, j) => q + (c - s.at[j]) * A.X[j], 0)) / out; return [v[0] + W.n[0] * t, v[1] + W.n[1] * t, v[2]]; });
  const paint = m => { if (typeof m === 'number') g.material = m; else g.mat(m); };   // `mat` may be g.material, the one at hand
  plain(g, () => {
    // In a narrow bay (W runs .12 on into each partition) box and frame go from wall to wall and
    // their corners get no light: then they have a point halfway along each side (fresh-lit-strips).
    const half_ = W.L < 1.3 || h.cut[0] && h.cut[1], creaseCol = half_ ? [0, 2, 4, 6] : [0, 1, 2, 3], more = F => half_ ? F.flatMap((p, i) => [p, p.map((v, c) => (v + F[(i + 1) % 4][c]) / 2)]) : F, ring = (e, o) => more(front(e, o));
    paint(mat); g.loft([front(0, 0), mid, back].map(more), {closeU: true, creaseCol, flip: !k});
    if (trim) { paint(trim); g.loft([ring(0, 0), ring(0, thick), ring(band - .010, thick), ring(band, thick - .008), ring(band, 0)], {closeU: true, creaseCol, creaseRow: [1, 2, 3], flip: k}); }
  });
  plain(g, () => { g.mat('steelWhite'); boxPlate(g, s, A, back, turned, h); });
  g.material = was; light(g, p, false, {seated: true}); Object.assign(shown(g).get(key(p)), {box: {front: front(0, 0), mid, back}, hole: h, W});
}

const ownRing = pattern => pattern === 'window' ? pane(WINDOW.w + .06, WINDOW.h + .06, WINDOW.r + .03, 4) : pattern === 'flush' ? pane(LID.w + .1, LID.h + .1, LID.r + .05, 4) : seatRing(pattern, OF[pattern][1], 24);
// The plate at the back of the box, from .02 under the flange out to the four corners `back`. The object brought it
// until walk-2, 157: an object takes one light for the whole of itself, asked before the glass, and its plate shone like
// the pane. Here each point has its own. As in seatPlate() a row of points stands just beyond the flange.
function boxPlate(g, s, A, back, turned, h) {
  const [w, lo, hi] = s.plate, k = s.scale, Y = [-w, w].map(y => { const [a, b] = [h.hard[0] - h.s, h.hard[1] - h.s].map(v => turned * v).sort((a, b) => a - b); return clamp(turned * y, a, b); }) /* in the order of `back` */, box = [Math.min(...Y), Math.max(...Y), lo, hi];
  const at = (y, z) => { const u = (y - Y[0]) / (Y[1] - Y[0]), v = (z - lo) / (hi - lo); return [0, 1, 2].map(i => (back[0][i] * (1 - u) + back[1][i] * u) * (1 - v) + (back[3][i] * (1 - u) + back[2][i] * u) * v); };
  const V = q => g.vertex(at(...q), A.X, q), ring = ownRing(s.L.pattern).map(([y, z]) => [clamp(y * k, box[0], box[1]), clamp(z * k, lo, hi)]), n = ring.length;
  const outer = ring.map(([y, z]) => { const t = Math.min(y > 1e-6 ? box[1] / y : y < -1e-6 ? box[0] / y : 1e9, z > 1e-6 ? hi / z : z < -1e-6 ? lo / z : 1e9); return [y * Math.max(1, t), z * Math.max(1, t)]; });
  const mid = ring.map((q, i) => { const l = Math.hypot(outer[i][0] - q[0], outer[i][1] - q[1]), t = Math.min(.6, .032 / Math.max(.001, l)); return q.map((c, j) => c + (outer[i][j] - c) * t); });
  const P = [ring, mid, outer], R = P.map(r => r.map(V)), T = (a, b, c) => { const [p, q, r] = [a, b, c].map(v => v[0]); if ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0) g.tri(a[1], b[1], c[1]); else g.tri(a[1], c[1], b[1]); };
  const flat = (q, r, s) => Math.abs((r[0] - q[0]) * (s[1] - q[1]) - (r[1] - q[1]) * (s[0] - q[0])) < 1e-9, tri = (a, b, c) => { if (!flat(a[0], b[0], c[0])) T(a, b, c); };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n;
    for (let r = 0; r < 2; r++) { const c = [[r, i], [r, j], [r + 1, j], [r + 1, i]].map(([a, b]) => [P[a][b], R[a][b]]); tri(c[0], c[1], c[2]); tri(c[0], c[2], c[3]); }
    // Where two neighbours end on different sides, the corner between them.
    const [p, q] = [outer[i], outer[j]], side = v => Math.abs(v[0] - box[0]) < 1e-6 ? 0 : Math.abs(v[0] - box[1]) < 1e-6 ? 1 : Math.abs(v[1] - lo) < 1e-6 ? 2 : 3, [a, b] = [side(p), side(q)];
    if ((a < 2) !== (b < 2)) { const c = [box[a < 2 ? a : b], box[a < 2 ? b : a]]; tri([p, R[2][i]], [q, R[2][j]], [c, V(c)]); } }
}

// The same for rooms that count height from their floor: the openings in lining p-q (n into
// the room) for the lights of deck d, heights over `floor(x)`, to cut and then to fill().
// `bay`: light => [a, b] along p-q, from `lo` to `hi`, for an opening as wide as its bay.
// `back`: (along, height over the keel) => how far a wall that leans out stands behind p-q there.
export function openings(d, p, q, n, floor, {ends = .06, bay, back, ...within} = {}) {
  const W = {...wallFrame(p, q, n), ...back && {back}}, out = [];
  for (const o of plan.ports) { if (o.d !== d || Math.sign(o.y) !== Math.sign(p[1] + q[1])) continue;
    const s = (o.x - p[0]) * W.e[0] + (o.y - p[1]) * W.e[1], deep = -((o.x - p[0]) * n[0] + (o.y - p[1]) * n[1]); if (s < ends || s > W.L - ends || deep < -.3 || deep > 1.2) continue;
    const f = floor(o.x), up = v => v === undefined ? v : v + f, h = hole(o, W, {from: ends, to: W.L - ends, lo: up(within.lo), hi: up(within.hi), hardFrom: true, hardTo: true});
    if (bay) { const [a, b] = bay(o); Object.assign(h, {a, b, lo: f + within.lo, hi: f + within.hi, hard: [a, b], cut: [true, true, true, true]}); }
    out.push({a: h.a, b: h.b, lo: h.lo - f, hi: h.hi - f, s: h.s, z: h.z - f, type: 'port', light: o, W, hole: h}); }
  return out.sort((a, b) => a.s - b.s);
}
export const fill = (g, o, how) => boxed(g, o.light, o.W, o.hole, how);

// --- bare plate ------------------------------------------------------------
// What is left out of bare plating for a light: {a, b, lo, hi}, a square of the ship's own
// axes that the plate of the object covers. Where the bow flares and draws in, that plate
// stands askew, so the square is smaller; never so small as to show in the light itself.
export function gapOf(p) {
  const s = seat(p, true), {Y, Z} = axes(s), [w, lo, hi] = s.plate, [x, , z] = s.at, r = s.L.d ? s.L.d / 2 : 0, skew = Math.abs(Z[0]) * hi, u = Math.max(w * Math.abs(Y[0]) - skew - EDGE, r ? r * Math.hypot(Y[0], Z[0]) + .004 : 0);
  return {a: x - u, b: x + u, lo: z + lo * Z[2] + EDGE, hi: z + hi * Z[2] - EDGE, p};
}
// The plating from the edge of that square in to the ring of the light, .02 under its flange. It belongs to the wall,
// so each of its points takes its own light, as the wall round it does. `y`, `nor`: the plating as bare() draws it;
// from `a` to `b`, no farther than the partitions at either end.
export function seatPlate(g, p, side, y, nor, a = -1e9, b = 1e9) {
  const s = seat(p, true), A = axes(s), {pattern} = s.L, h = gapOf(p), o = BARE + proud(p.x, p.z) - .001, E = .004, box = [Math.max(a, h.a - E), Math.min(b, h.b + E), h.lo - E, h.hi + E], cx = s.at[0], cz = s.at[2];
  const own = ownRing(pattern);
  const v = (x, z) => { x = clamp(x, box[0], box[1]); return g.vertex([x, y(x, z, o), z], nor(x, z), [x, z]); }, ring = own.map(([u, w]) => { const q = world(s, A, 0, u * s.scale, w * s.scale); return [clamp(q[0], box[0], box[1]), clamp(q[2], box[2], box[3])]; });
  // Each point of the ring goes straight out to the edge of the square, by way of one beyond the flange: under
  // the flange it is dark, and that shade may not run on across the whole plate.
  const outer = ring.map(([x, z]) => { const dx = x - cx, dz = z - cz, t = Math.min(dx > 1e-6 ? (box[1] - cx) / dx : dx < -1e-6 ? (box[0] - cx) / dx : 1e9, dz > 1e-6 ? (box[3] - cz) / dz : dz < -1e-6 ? (box[2] - cz) / dz : 1e9); return [cx + dx * Math.max(1, t), cz + dz * Math.max(1, t)]; });
  const mid = ring.map((q, i) => { const l = Math.hypot(q[0] - cx, q[1] - cz), L = Math.hypot(outer[i][0] - cx, outer[i][1] - cz), t = Math.min(.6, .032 / Math.max(.001, L - l)); return q.map((c, k) => c + (outer[i][k] - c) * t); });
  const R = [ring, mid, outer].map(r => r.map(q => v(...q))), P = [ring, mid, outer], n = ring.length, turn = side * (ring[0][0] - cx) * (ring[1][1] - cz) - side * (ring[0][1] - cz) * (ring[1][0] - cx) > 0, T = (i, j, k) => turn ? g.tri(i, k, j) : g.tri(i, j, k);
  for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; T(R[r][i], R[r][j], R[r + 1][j]); T(R[r][i], R[r + 1][j], R[r + 1][i]); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, [p0, p1] = [P[2][i], P[2][j]], on = q => [0, 1].flatMap(k => [Math.abs(q[k] - box[k * 2]) < 1e-5 ? k * 2 : -1, Math.abs(q[k] - box[k * 2 + 1]) < 1e-5 ? k * 2 + 1 : -1]).filter(k => k >= 0), s0 = on(p0), s1 = on(p1); if (!s0.length || !s1.length || s0.some(k => s1.includes(k))) continue;
    const both = [...s0, ...s1], X = box[both.find(k => k < 2)], Z = box[both.find(k => k > 1)]; if (X !== undefined && Z !== undefined) T(R[2][i], R[2][j], v(X, Z)); }
}
// The lights of deck d along one side between two stations.
export const lightsOf = (d, side, a, b) => plan.ports.filter(p => p.d === d && Math.sign(p.y) === side && p.x > Math.min(a, b) && p.x < Math.max(a, b));
// The plan and the photographs put some lights nearer to a frame than their flange allows.
// No frame was ever cut for one, so there the frame gives way, as far as it must and in
// the bay it stands at: a fault of the survey, .05 to .28, and not a feature of the ship.
export function clearOfLights(x, side, d) {
  const need = p => seat(p, true).plate[0] - .010; let at = x;
  for (const p of plan.ports) if (p.d === d && Math.sign(p.y) === side && Math.abs(p.x - x) < need(p) + (frameFacing(x) * (p.x - x) > 0 ? CHANNEL.flange : 0)) {
    const toward = Math.sign(p.x - x) || 1; at = p.x - toward * (need(p) + (toward === frameFacing(x) ? CHANNEL.flange : 0)); break;
  }
  return at;
}
// Things that stand at the ship's side before a frame hide its foot.
const screens = id => itemsIn(id).map(i => { const c = Math.abs(Math.cos(i.angle)), s = Math.abs(Math.sin(i.angle)), u = (c * i.length + s * i.breadth) / 2, v = (s * i.length + c * i.breadth) / 2; return {a: i.x - u, b: i.x + u, out: Math.abs(i.y) + v, top: i.z + (i.height ?? 1)}; });

// Paints that have rivet heads of their own colour (palette/hull.mjs).
const RIVETED = {steelWhite: 'rivetsSteel', secondWhite: 'rivetsSecond', 'store/matt-white': 'rivetsMatt'}, PITCH = .173 /* of a frame on the plating: runs/scantlings.json */;
// The heads in a knee: those on the beam and those down the frame, each facing +x with the
// frame's edge and the foot of the beam at the origin, inboard to +y. `-m`: inboard to -y.
export function kneeHeads(g) {
  const say = {material: 'steelWhite', evidence: 'H1550, Olympic, frames 52F and 53F', status: 'sister', ship: 'Olympic'}, head = (g, u, v) => { const r = .016, n = 5, ring = (q, o) => Array.from({length: n}, (_, i) => { const a = i / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return g.vertex([o, u + c * q, v + s * q], q > r * .7 ? [.45, .89 * c, .89 * s] : [.9, .43 * c, .43 * s], [u + c * q, v + s * q]); }), A = ring(r, 0), B = ring(r * .55, r * .7); for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.tri(A[i], A[j], B[j]); g.tri(A[i], B[j], B[i]); if (i > 1) g.tri(B[0], B[i - 1], B[i]); } };
  for (const m of [1, -1]) g.kind(`steel/knee-beam${m > 0 ? '' : '-m'}`, {...say, label: 'Rivets of a knee, on the beam'}, g => { g.mat('steelWhite'); for (const [u, v] of KNEE.beam) head(g, m * u, v); });
  // One at a time: as one row they hung straight down while the frame leans, by .22 at x 229 on C. The lowest two were
  // out in the plating, and the light of all five was read there: white heads in a dim room (walk-2, 158 and 160).
  g.kind('steel/knee-head', {...say, label: 'Rivet of a knee, on the frame'}, g => { g.mat('steelWhite'); head(g, 0, 0); });
}
// One knee: both faces, its bare edge, and the heads on each. `top`: the plating over the beam.
export function drawKnee(g, {x, side, d, top, edge, out}) {
  const S = sectionUnder(above(d), x), k = S.look ?? facing(x), foot = top - S.deep; if (!roomFor(edge(foot))) return; const {ring, hollow} = kneeRing({edge, out, foot, head: top}, 6), back = x - k * KNEE.thick, E = edge(foot);
  for (const [X, n] of [[back, -k], [x + k * .0005, k]]) g.fill(ring, ([v, z]) => [X, side * v, z], {step: 1, flip: side * n < 0});
  const rim = [[E - KNEE.lap, foot + KNEE.end], [E - KNEE.lap, foot], ...hollow]; g.loft([rim.map(([v, z]) => [back, side * v, z]), rim.map(([v, z]) => [x, side * v, z])], {flip: side * k < 0, creaseCol: [1, 2]}); // its edge looks away from the plate: turned over, one saw through it (walk-2, 160)
  g.put(`steel/knee-beam${k * side > 0 ? '' : '-m'}`, back, side * E, foot, k > 0 ? Math.PI : 0);
  const down = (X, n) => { for (const v of KNEE.frame) g.put('steel/knee-head', X, side * (edge(foot + v) - KNEE.gauge), foot + v, n > 0 ? 0 : Math.PI); };
  down(x + k * .001, k); if (frameFacing(x) === -k) down(back - k * .002, -k);
}

// What else goes through the plate: the mouth of the hawse pipe, by the ring the shell is cut to. The lining ran on
// across it, and its lamps were what one saw in the mouth from outside (#2996). The other openings, gangway doors,
// mooring pipes and the stem pipe, are closed in the plate itself. `lo` and `hi` are functions of the station here.
const through = [plan.bow.hawse].map(ring => {
  const X = ring.map(p => p[0]), a = Math.min(...X), b = Math.max(...X), cut = pick => at => { const x = clamp(at, a + 1e-6, b - 1e-6), Z = []; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; if ((p[0] - x) * (q[0] - x) < 0) Z.push(p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])); } return pick(...Z); };
  return {a, b, lo: cut(Math.min), hi: cut(Math.max), round: true};
});
const level = v => typeof v === 'function' ? v : () => v;

// The joiner's stop where a partition meets the plate: a batten .046 broad with a bead on it,
// scribed to the slope of the side from deck to deck. BL24990/053, Olympic, third class: .045
// broad by the camera, thickness inferred. `into`: the way the partition's face looks along x.
const STOP_WIDE = .046, STOP = [[0, .016], [.012, .016], [.015, .022], [.031, .022], [.034, .016], [STOP_WIDE, .016], [STOP_WIDE, 0]];
function stopAt(g, x, into, side, zs, out) { if (zs.length > 1) g.loft(STOP.map(([v, o]) => zs.map(z => [x + into * o, side * (out(z) - v), z])), {flip: into * side < 0, creaseRow: [1, 2, 3, 4, 5]}); }

// A side light on hull/inside, where no room draws its own plating: the same seat, from the ring under the flange out to
// the edge of the hole in that skin, which stands less far in. The object brought a square plate of its own, and since an
// object takes one light for all of it, that square shone in the dark passage (walk-2, 156).
export function lightOnSkin(g, p, how) {
  const side = Math.sign(p.y), h = plates(side).find(h => h.p === p), cx = (h.a + h.b) / 2, cz = (h.lo + h.hi) / 2, was = g.material;
  const y = (x, z) => { const t = clamp((Math.max(Math.abs(x - cx) / (h.b - h.a), Math.abs(z - cz) / (h.hi - h.lo)) * 2 - .75) / .25, 0, 1); return side * Math.max(.02, half(x, z) - BARE + (BARE - skin(x, z)) * t); };
  plain(g, () => { g.mat('steelWhite'); seatPlate(g, p, side, y, (x, z) => { const n = outward(x, z); return [-n[0], side * n[1], -n[2]]; }, h.a - .004, h.b + .004); });
  g.material = was; light(g, p, true, {...how, seated: true});
}

// Painted plate from station a to b on one side of deck d, `foot` and `head` as functions
// of x, with its lights. `ends`: at which of the two ends a partition stands, whose edge
// is then carried out to the plate. `ring`: how far out that edge reaches now. `own`:
// false where the frames are drawn already (G and below, hull/inside).
// `knees`: whether the knees under the beams are drawn, also where the frames are not.
// The inner strakes stand their own thickness farther in than the outer ones, with the rivets
// of the lap along both edges: structure/side.mjs.
// `shell`: half breadth of the shell as drawn, where that is not the fitted lines (the counter).
export function bare(g, {d, side, a, b, foot, head, lights = [], ends = [false, false], ring, mat = 'steelWhite', endMat = mat, frames = true, knees = frames, id, shell = half, crown}) {
  if (a > b) { [a, b] = [b, a]; ends = [ends[1], ends[0]]; } if (b - a < .02) return;
  const heads = RIVETED[mat];
  const was = g.material, y = (x, z, o = BARE) => side * Math.max(.02, shell(x, z) - o), nor = (x, z) => { const n = outward(x, z); return [-n[0], side * n[1], -n[2]]; };
  // Where the shell is not the fitted lines her side is hollow, and a square .7 high lay across
  // that and came out through it by .18.
  const hollow = x => shell !== half && [.3, .8, 1.3].some(h => Math.abs(shell(x, foot(x) + h) - half(x, foot(x) + h)) > .001);
  plain(g, () => {
    // Columns at the edges of the holes, rows level with them: whole squares between.
    const H = [...lights.map(gapOf), ...through.filter(h => h.b > a && h.a < b && h.hi((h.a + h.b) / 2) > foot((h.a + h.b) / 2) && h.lo((h.a + h.b) / 2) < head((h.a + h.b) / 2))], rounds = H.filter(h => h.round), roundAt = x => rounds.some(h => x > h.a && x < h.b);
    const xs = [...new Set([a, ...H.flatMap(h => [h.a, h.b]).filter(x => x > a + .01 && x < b - .01), b])].sort((p, q) => p - q), cols = [xs[0]]; for (let i = 1; i < xs.length; i++) { const n = Math.ceil((xs[i] - xs[i - 1]) / (roundAt((xs[i] + xs[i - 1]) / 2) ? .06 : [xs[i - 1], xs[i]].some(hollow) ? .25 : .95)); cols.push(...range(xs[i - 1], xs[i], n).slice(1)); }
    // A stretch in one square has its points in the corners of the room only: no light (fresh-lit-strips).
    if (cols.length === 2) cols.splice(1, 0, (a + b) / 2);
    g.mat(mat);
    for (let i = 1; i < cols.length; i++) {
      const p = cols[i - 1], q = cols[i], m = (p + q) / 2, mine = H.filter(h => h.a < m && h.b > m || h.round && (Math.abs(q - h.a) < 1e-6 || Math.abs(p - h.b) < 1e-6) /* beside it too, or the corner of the opening lies on a long edge and leaves a slit */).sort((u, v) => level(u.lo)(m) - level(v.lo)(m)), f = foot(m), t = head(m);
      // Each corner by the deck over its own station: with the sheer the one of the middle is too high at one end.
      const top = x => Math.min(headAt(d, x) - .004, head(x)), under = top(m), over = t > under + .003;
      const face = (A, B, C, D) => { if (side < 0) { g.tri(A, C, B); g.tri(A, D, C); } else { g.tri(A, B, C); g.tri(A, C, D); } };
      const run = (z0, z1, open0, open1) => {
        if (level(z1)(m) - level(z0)(m) < .005) return; const lo = open0 ? foot : level(z0), hi = open1 ? top : level(z1), cut = seams(m, level(z0)(m), level(z1)(m)).filter(s => [p, q].every(x => s.z(x) > lo(x) + .02 && s.z(x) < hi(x) - .02)), L = [lo, ...cut.map(s => s.z), hi];
        for (let j = 1; j < L.length; j++) {
          const [u, v] = [L[j - 1], L[j]], o = BARE + proud(m, (u(m) + v(m)) / 2), n = Math.max(1, Math.ceil((v(m) - u(m)) / (hollow(m) || rounds.length ? .15 : .7))), at = (x, k) => { const z = u(x) + (v(x) - u(x)) * k / n; return g.vertex([x, y(x, z, o), z], nor(x, z), [x, z]); };
          for (let k = 0; k < n; k++) face(at(p, k), at(q, k), at(q, k + 1), at(p, k + 1));
        }
        // The bare edge of the inner strake, and the rivets of its lap over the outer one.
        for (const [j, s] of cut.entries()) {
          const t = thickAt(m), e = s.up ? -1 : 1, E = (x, o) => g.vertex([x, y(x, s.z(x), o), s.z(x)], [0, 0, e], [x, o]), Q = [E(p, BARE), E(q, BARE), E(q, BARE + t), E(p, BARE + t)]; if (side * e < 0) { g.tri(Q[0], Q[1], Q[2]); g.tri(Q[0], Q[2], Q[3]); } else { g.tri(Q[0], Q[2], Q[1]); g.tri(Q[0], Q[3], Q[2]); }
          const far = s.up ? L[j + 2] : L[j]; if (!heads || Math.min(...[p, q].map(x => Math.abs(far(x) - s.z(x)))) < LAPS.deep + .01) continue;
          const k = LAPS.sheet / LAPS.pitch, R = (x, v) => { const z = s.z(x) + (s.up ? v : v - LAPS.deep); return g.vertex([x, y(x, z, BARE + t + .004), z], nor(x, z), [x * k, v * k]); };
          g.mat(heads); face(R(p, 0), R(q, 0), R(q, LAPS.deep), R(p, LAPS.deep)); g.mat(mat);
        }
      };
      let z = f, open = true; for (const h of mine) { run(z, h.lo, open, false); if (level(h.hi)(m) > level(z)(m)) z = h.hi; open = false; }
      // What goes on up behind the edge of the deck is a strip by itself: its upper corners
      // lie in the light of the sky, which else runs down over the whole last row.
      run(z, under, open, true);
      if (over) { const at = (x, z) => g.vertex([x, y(x, z), z], nor(x, z), [x, z]), A = at(p, top(p)), B = at(q, top(q)), C = at(q, head(q)), D = at(p, head(p)); if (side < 0) { g.tri(A, C, B); g.tri(A, D, C); } else { g.tri(A, B, C); g.tri(A, C, D); } }
    }
    for (const p of lights) { g.mat(mat); seatPlate(g, p, side, y, nor, a, b); }
    // The edge of a partition out to the plate where the side falls out over it.
    if (ring) for (const [i, x] of [[0, a + .05], [1, b - .05]]) if (ends[i]) {
      // cabins.mjs, walls(), ends the partition .07 short of the plate at its narrowest; begun at
      // the line of the plan, this left a black slit from .05 to .15 wide between the two.
      const stops = Math.min(half(x, foot(x) + .02), half(x, foot(x) + 1.2), half(x, headAt(d, x))) - .09, zs = range(foot(x), head(x), hollow(x) ? 18 : 4), inner = zs.map(z => [x, side * Math.max(.02, Math.min(ring(x) - .02, stops, Math.abs(y(x, z)))), z]), outer = zs.map(z => [x, y(x, z), z]); if (Math.max(...zs.map((_, k) => Math.abs(outer[k][1] - inner[k][1]))) < .025) continue;
      g.mat(endMat); g.loft([inner, outer], {both: true, uv: (r, k) => [Math.abs((r ? outer : inner)[k][1]), zs[k]]});
      stopAt(g, x, i ? -1 : 1, side, zs.filter(z => z < headAt(d, x) - .01), z => Math.abs(y(x, z)));
      // The cornice of the partition runs on to that batten.
      if (crown) { const into = i ? -1 : 1, k = into * side, Z = crown.top(x + into * .15), from = Math.abs(inner.at(-1)[1]) + .02, to = h => Math.abs(y(x, Z - h)) - STOP_WIDE; if (to(crown.high) - from > .03) cornice(g, o => ([s, t]) => [x + into * o, into * s, t], [into, 0], crown, Z, k * from, h => k * to(h)); }
    }
    if (!frames && !knees) return;
    kneeHeads(g); g.mat(mat); const deep = SIDE.plate + SIDE.frame, blocks = id ? screens(id) : [];
    for (const f of between(a + .12, b - .12)) {
      const x = clearOfLights(f.x, side, d), dir = frameFacing(f.x), to = x + dir * CHANNEL.flange; if (Math.min(x, to) < a + .07 || Math.max(x, to) > b - .07) continue;
      // Under the deck, not in it: a corner up there takes the light of the sky.
      // A hawse pipe in its way stops it: below the pipe on D, above it on C.
      const way = plan.bow.pipe.find(p => Math.abs(p[0] - f.x) < .02 && p[1] < head(x) && p[2] > foot(x)), over = way && way[1] <= foot(x) + .5;
      const top = way && !over ? way[1] : Math.min(head(x), headAt(d, x) - .004), low = Math.max(foot(x), over ? way[2] : 0, ...blocks.filter(q => q.a < Math.max(x, to) && q.b > Math.min(x, to) && q.out > half(x, foot(x) + .5) - deep).map(q => q.top)); if (top - low < .25) continue;
      // The web stands off its beam by the knee between them, as in the list.
      // A row of points close under the foot of the knee: the next one up lies behind its plate and has no light of its own, so
      // a frame beside a side light stood white to the very edge of a grey knee (walk-2, 160).
      const under = Math.min(head(x), headAt(d, x) - .004) - sectionUnder(above(d), x).deep - KNEE.down - .012, rows = range(low, top, Math.max(2, Math.ceil((top - low) / .6)));
      const zs = knees && under > low + .08 && under < top - .08 ? [...rows.filter((z, i) => !i || i === rows.length - 1 || Math.abs(z - under) > .08), under].sort((p, q) => p - q) : rows, X =x + dir * (KNEE.thick + .001), web = o => zs.map(z => [X, y(x, z, o), z]);
      if (frames) {
        g.loft([web(BARE), web(deep)], {both: true, uv: (r, k) => [r * deep, zs[k]]});
        g.loft([web(deep), zs.map(z => [to, y(to, z, deep), z])], {flip: side * dir > 0, uv: (r, k) => [r * CHANNEL.flange, zs[k]]});
        // The flange on the plating, over the liners that make outer and inner strakes level.
        const on = BARE + thickAt(x) + CHANNEL.thick, heel = zs.map(z => [to, y(to, z, on), z]); g.loft([web(on), heel, zs.map(z => [to, y(to, z), z])], {flip: side * dir > 0, creaseRow: [1], uv: (r, k) => [r * CHANNEL.flange, zs[k]]});
        if (heads) { g.mat(heads); const c = x + dir * .052, h = .034, M = LAPS.sheet / 2; /* The flange is drawn flat between its rows; the heads lie on it as drawn, or the hollow of the side buried half of each (walk-2, 158). */ const lay = (x, z) => { const k = Math.max(1, Math.min(zs.length - 1, zs.findIndex(q => q >= z) < 0 ? zs.length - 1 : zs.findIndex(q => q >= z))), t = (z - zs[k - 1]) / (zs[k] - zs[k - 1]), s = (x - X) / (to - X), at = q => y(X, q, on) * (1 - s) + y(to, q, on) * s; return at(zs[k - 1]) * (1 - t) + at(zs[k]) * t - side * .003; };
          // Where the ring of a side light laps over the flange no head can stand: such a bolt of the frame was left out.
          const ringed = z => lights.some(p => { const q = seat(p, true); return Math.hypot(c - q.at[0], z - q.at[2]) < q.plate[0] - .045 + .030; });
          // One band from head to head, with the empty edge of the sheet between them: as squares each took a light of its
          // own, and a pale or a dark square stood round every head (walk-2, 158).
          const pair = (z, t) => [-1, 1].map(i => g.vertex([c + i * h, lay(c + i * h, z), z], nor(c, z), [M + i * h, t])), join = ([a, b], [e, f]) => { if (side < 0) { g.tri(a, f, b); g.tri(a, e, f); } else { g.tri(a, b, f); g.tri(a, f, e); } };
          let last = null, n = 0; for (let z = low + .09; z < top - .05; z += PITCH, n++) { if (ringed(z)) { last = null; continue; } const m = M + n * LAPS.sheet, P = pair(z - h, m - h), Q = pair(z + h, m + h); if (last) join(last, P); join(P, Q); last = Q; } g.mat(mat); }
      }
      if (knees && !(way && !over) && !(isWeb(f.x) && !['C', 'D', 'E', 'F'].includes(d)) && !SHOOTS.some(q => q.side === side && q.down.includes(d) && (Math.abs(q.a - f.x) < .02 || Math.abs(q.b - f.x) < .02))) drawKnee(g, {x, side, d, top, edge: z => Math.abs(y(x, z, deep)), out: z => Math.abs(y(x, z))});
    }
  });
  g.material = was; for (const p of lights) light(g, p, true, {seated: true});
}

// --- hull/inside -----------------------------------------------------------
// How far in the bare skin behind the rooms stands. Above the lowest deck with lights it
// lies close on the plates; below, engines and boilers are set to the older .12.
export function skin(x, z) { const d = stripsAt('G', x).length ? 'G' : 'F', at = deckZ(d, x); return z > at ? .035 : z < at - .3 ? .12 : .12 - .085 * (z - at + .3) / .3; }
// What is left out of it at one side: the plate of the object closes it again.
// A partition that stands within the flange ends the hole too, or the rest of the flange
// would show beyond it where that is a passage with nothing before the skin.
const across = new Map();
function crossing(d, side) {
  const k = d + side; if (!across.has(k)) across.set(k, []); else return across.get(k);
  // The foot of each partition; where the last of it slants, that of the slant and not its knee.
  const list = (plan.houses[d]?.walls ?? []).filter(w => Math.abs(w.p[1] - w.q[1]) > Math.abs(w.p[0] - w.q[0])).map(w => ({w, foot: w.p[1] * side > w.q[1] * side ? w.p : w.q})), bent = list.filter(o => o.w.cranked);
  const knee = v => bent.some(({w, foot}) => { const k = foot === w.p ? w.q : w.p; return Math.hypot(k[0] - v[0], k[1] - v[1]) < .02; });
  across.set(k, list.filter(({w, foot: v}) => v[1] * side > half(v[0], deckZ(d, v[0]) + 1.5) - .6 && (w.cranked || !knee(v))).map(o => o.foot[0]));
  return across.get(k);
}
export const plates = side => plan.ports.filter(p => Math.sign(p.y) === side && p.x > 5.5).map(p => {
  const h = gapOf(p); for (const x of crossing(p.d, side)) { if (x < p.x - .1) h.a = Math.max(h.a, x); else if (x > p.x + .1) h.b = Math.min(h.b, x); } return h;
});
export const headOf = d => x => headAt(d, x);
