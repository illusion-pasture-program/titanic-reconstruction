// Bare plate work: how a bulkhead, a tunnel or a trunk of the ship is put together.
//
// Owner's notes 130, 131, 137, 138, 143, 146: such walls were one smooth sheet with a
// picture of rivets on it, and their stiffeners had no thickness. A bulkhead of 1911 was
// plates of 11/20 to 8/20 in, laid in level strakes that lap over one another, one row
// of rivets to a landing, a strap over each butt; an angle bar all round, riveted to deck,
// tank top and shell; and stiffeners, bars of angle or bulb angle with a bracket at the foot.
//
// Sources: British inquiry, Wilding q20636 to 20642 (.56 in at the tank top, .30 at F,
// stiffeners 29 7/8 in apart); Holms, Practical Shipbuilding, art. 280, 321, 333 (tunnels
// and stokers' passages plated as bulkheads, the stiffeners arches within); runs/scantlings.json;
// H1471, H1487 (Olympic, plating at a watertight door) and H1610 (Olympic, shaft tunnel,
// October 1911: light paint, heads standing proud in rows, bracket feet).
// Where strakes and butts lie is one rule for the whole ship, and the list of her steel
// (structure/flats.mjs) takes it from here.
import {add, cross, dot, mix, mul} from './core.mjs';
import {sheet} from './sheets.mjs';

const IN = .0254;
export const STRAKE = {high: 1.45, from: 1.6}, BUTT = {long: 6.1, shift: 3.05};
// One row to a landing: Fig. 21 of The Shipbuilder 1911; Holms, art. 275 to 280, single riveting for bulkheads, and tunnels plated
// like them. There were two, after the shell of the ship. Pitch 4 1/2 and 7 diameters, along a landing 3 in as in Fig. 21.
export const LANDING = .07, STRAP = .24, PITCH = .1, PITCH_UP = .155, CLOSE = .076;
export const STIFF = 29.875 * IN;                                       // Wilding q20640
export const PLATE = .0112;                                             // 8/20 to 9/20 in, as at mid height
// The lines from a to q, `size` apart counted from `from`, none closer than .35 to an end.
export const marks = (a, q, size, from = 0) => { const L = [a]; for (let v = (Math.floor((a - from) / size) + 1) * size + from; v < q - .35; v += size) if (v > a + .35) L.push(v); L.push(q); return L; };
export const strakes = (lo, hi) => marks(lo, hi, STRAKE.high, STRAKE.from);
export const butts = (a, b, i) => marks(a, b, BUTT.long, i % 2 ? 0 : BUTT.shift); // of strake i, counted from 1

// A wall in space: o where u and v are 0, u along e, v along up, w out along n to the eye.
export function wallAt(o, n, up = [0, 0, 1]) { const e = cross(up, n); return {o, e, up, n, at: (u, v, w = 0) => add(add(o, mul(e, u)), add(mul(up, v), mul(n, w)))}; }

// A bar with six flat faces, from o along L, A and B.
export function slab(g, o, L, A, B, {step = 1.1, ends = true} = {}) {
  const right = dot(cross(L, A), B) > 0, F = (p, u, v) => g.quad(p, right ? u : v, right ? v : u, {step});
  F(add(o, B), L, A); F(o, A, L); F(add(o, A), B, L); F(o, L, B); if (ends) { F(add(o, L), A, B); F(o, B, A); }
}
// Angle bar in the corner that runs from p to q: one flange out along a, one along b.
export function angle(g, p, q, a, b, {wide = 3.5 * IN, t = .4 * IN} = {}) {
  // In lengths of a third at most: the ends stand in other bars, in the dark, and a short one was black from end to end.
  const L = q.map((v, k) => v - p[k]), o = {step: Math.min(1.1, Math.hypot(...L) / 3)}; slab(g, p, L, mul(a, wide), mul(b, t), o); slab(g, add(p, mul(b, t)), L, mul(a, t), mul(b, wide - t), o);
}
// Bracket plate in a corner: p the corner, U and N its two sides, t its thickness.
export function gusset(g, p, U, N, t) {
  // Three points on its free edge: the corners all lie against bars and get no light of their own, and the plate was black.
  const cut = .22, ring = [p, add(p, N), add(p, add(N, mul(U, cut * .5))), ...[.25, .5, .75].map(s => add(p, add(mul(N, mix(1, cut * .5, s)), mul(U, mix(cut * .5, 1, s))))), add(p, add(U, mul(N, cut * .5))), add(p, U)], side = cross(N, U), k = Math.sign(dot(side, t)) || 1, n = mul(t, 1 / Math.hypot(...t));
  for (const [o, s] of [[[0, 0, 0], -1], [t, 1]]) { const v = ring.map(q => g.vertex(add(q, o), mul(n, s), [dot(q, N) / Math.hypot(...N), dot(q, U) / Math.hypot(...U)])); for (let i = 1; i + 1 < v.length; i++) if (k * s > 0) g.tri(v[0], v[i], v[i + 1]); else g.tri(v[0], v[i + 1], v[i]); }
  for (let i = 1; i + 1 < ring.length; i++) { const L = ring[i + 1].map((v, j) => v - ring[i][j]); g.quad(ring[i], k > 0 ? L : t, k > 0 ? t : L, {step: 1}); }
}

// --- rivets ------------------------------------------------------------------------
// Heads of 7/8 in rivets in rows of ten, five, two and one: things of the ship, drawn once.
const ROWS = [10, 5, 2, 1];
const DIRS = {along: [1, 0, 0], up: [1, 0, 0], under: [0, 0, -1], top: [0, 0, 1]};
const nameOf = (way, n, pitch, mat) => `plate/heads-${way}-${n}-${Math.round(pitch * 1000)}-${mat}`;
export function headKinds(s, mat) {
  for (const way of Object.keys(DIRS)) for (const n of ROWS) for (const pitch of [PITCH, PITCH_UP, CLOSE]) {
    const name = nameOf(way, n, pitch, mat), about = {material: mat, evidence: 'The Shipbuilder 1911, Fig. 21; H1610 and H1471, Olympic: snap heads standing proud in rows; size after 7/8 in rivets, runs/scantlings.json', status: 'inferred', label: 'Rivet heads'};
    // From 4 m on a head is a few points of the picture: five sides do. Close by it is round: with eight it showed its corners.
    const draw = far => g => { for (let i = 0; i < n; i++) {
      const s = (i - (n - 1) / 2) * pitch, m = way === 'along' ? {o: [0, s, 0]} : way === 'up' ? {o: [0, 0, s]} : {o: [s, 0, 0]}, f = DIRS[way], x = Math.abs(f[2]) ? [1, 0, 0] : [0, 1, 0];
      g.at({X: x, Y: cross(f, x), Z: f, o: m.o, flip: false}, () => far ? g.turn([[.0172, -.001], [.0125, .0095], [0, .0135]], 5) : g.turn([[.0172, -.001], [.0168, .0035], [.0140, .0085], [.0085, .0122], [0, .0136]], 12, {crease: 170}));
    } };
    s.kind(name, about, draw(false)); s.kind(name + '.far', {...about, label: 'Rivet heads, from afar'}, draw(true));
    const near = s.kinds?.byId.get('kind/' + name), far = s.kinds?.byId.get(`kind/${name}.far`);
    if (near && far) near.forms ??= {far: {kind: name + '.far', px: +(Math.hypot(...near.hi.map((v, i) => v - near.lo[i])) * 935.3 / 4).toFixed(1)}};
  }
}
// A row from p to q on a face that looks along n. The heads keep off both ends.
export function row(g, p, q, n, {pitch = PITCH, mat = 'store/gloss-white~4', off = .05} = {}) {
  const d = q.map((v, k) => v - p[k]), l = Math.hypot(...d), N = Math.floor((l - 2 * off) / pitch) + 1; if (l < 2 * off || N < 1) return 0;
  const e = mul(d, 1 / l), way = Math.abs(n[2]) > .9 ? n[2] < 0 ? 'under' : 'top' : Math.abs(e[2]) > .9 ? 'up' : 'along', turn = way === 'under' || way === 'top' ? Math.atan2(e[1], e[0]) : Math.atan2(n[1], n[0]);
  const from = (l - (N - 1) * pitch) / 2, put = (i, k) => g.put(nameOf(way, k, pitch, mat), ...add(p, mul(e, from + (i + (k - 1) / 2) * pitch)), turn);
  let i = 0; for (const k of ROWS) for (; i + k <= N; i += k) put(i, k); return N;
}

// --- stiffeners ----------------------------------------------------------------------
// Bulb angle or angle bar on a wall W at u, from v0 to v1: web `deep` out of the plate, the
// other flange riveted to it. `foot`, `head`: brackets there, [up, out]. It stands on the
// raised strakes, packed out over the others. `cope`: how far the flange is held back at each end,
// where that of another bar lies.
export function stiffener(g, W, u, v0, v1, {deep = 4 * IN, leg = 3 * IN, t = .35 * IN, bulb = false, face = PLATE / 2, raised = PLATE, way = 1, foot = null, head = null, heads = true, pitch = PITCH_UP, cope = [0, 0], mat} = {}) {
  const L = mul(W.up, v1 - v0), s = mul(W.e, way), P = (a, v, w) => add(W.at(u, v, w), mul(s, a)), [c0, c1] = cope;
  // The web in lengths, with points just over the bar of a knee: its end stands in the dark between bar and floor, and that
  // ran up the free edge as a black line, a metre and more (note 129).
  { const V = [v0, ...foot ? [v0 + .085, v0 + foot[0] + .02] : [], ...head ? [v1 - head[0] - .02, v1 - .085] : [], v1], C = V.every((v, i) => !i || v > V[i - 1] + .01) ? V : [v0, v1];
    for (let i = 1; i < C.length; i++) slab(g, P(0, C[i - 1], face), mul(W.up, C[i] - C[i - 1]), mul(s, t), mul(W.n, deep), {ends: C.length === 2}); if (C.length > 2) for (const [v, k] of [[v0, -1], [v1, 1]]) g.quad(P(0, v, face), mul(s, t), mul(W.n, deep), {step: 1.1, back: dot(cross(s, W.n), W.up) * k < 0}); }
  slab(g, P(t, v0 + c0, face), mul(W.up, v1 - v0 - c0 - c1), mul(s, leg - t), mul(W.n, raised + t));
  // The bulb along the free edge, rounded as it was rolled: a small square bar made the web look like a board.
  if (bulb) { const Q = [[0, deep - .040], [-.012, deep - .028], [-.017, deep - .014], [-.012, deep - .003], [0, deep + .001], [t, deep + .001]], c = [t / 2, deep - .014], dir = ([a, w]) => add(mul(s, a), mul(W.n, w));
    for (let i = 1; i < Q.length; i++) { const p = Q[i - 1], q = Q[i], d = dir([q[0] - p[0], q[1] - p[1]]), o = P(p[0], v0, face + p[1]), out = dir([(p[0] + q[0]) / 2 - c[0], (p[1] + q[1]) / 2 - c[1]]); if (dot(cross(L, d), out) > 0) g.quad(o, L, d, {step: 1.1}); else g.quad(o, d, L, {step: 1.1}); }
    for (const [v, k] of [[v0, -1], [v1, 1]]) { const n = mul(W.up, k), R = Q.slice(0, 5).map(([a, w]) => g.vertex(P(a, v, face + w), n, [a, w])), turn = dot(cross(dir([Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]]), dir([Q[2][0] - Q[0][0], Q[2][1] - Q[0][1]])), n) > 0; for (let i = 1; i + 1 < R.length; i++) if (turn) g.tri(R[0], R[i], R[i + 1]); else g.tri(R[0], R[i + 1], R[i]); } }
  // A knee: the bracket is riveted to the web, and by an angle bar on either side to the deck or floor it stands
  // against. Before, it was a bare plate that touched both and was held by neither (notes 129, 130, 131). Bracket feet:
  // H1610, Olympic. Their angle bars and rivets are inferred, after the usual way of tying a plate to a deck.
  const knee = {t: .011, wide: 2.5 * IN, thick: .0095, from: face + raised + 3.5 * IN + .012 /* clear of the angle bar along the edge of the wall */};
  for (const [b, v, k] of [[foot, v0, 1], [head, v1, -1]]) if (b) {
    const up = mul(W.up, k), end = face + b[1] - .012, o = {mat, pitch: CLOSE}; gusset(g, P(-knee.t, v, face), mul(up, b[0]), mul(W.n, b[1]), mul(s, knee.t));
    for (const [a, q, from] of [[-knee.t, -1, knee.from], [0, 1, Math.max(knee.from, face + deep + .004)]]) if (end - from > .035) {
      const p = P(a, v, from), e = P(a, v, end), out = mul(s, q), mid = d => add(mul(up, knee.wide * .6), mul(out, d)), flat = add(mul(out, knee.wide * .6), mul(up, knee.thick));
      angle(g, p, e, out, up, {wide: knee.wide, t: knee.thick});
      if (heads) { row(g, add(p, mid(knee.thick)), add(e, mid(knee.thick)), out, {...o, off: .017}); row(g, add(p, flat), add(e, flat), up, {...o, off: .017}); }
    }
    // Through bracket and web: two rows would not find room in a bar of 6 in.
    if (heads) for (const [a, q] of [[-knee.t, -1], [t, 1]]) { const w = face + raised + t + (deep - raised - t) * .5; row(g, P(a, v + k * .055, w), P(a, v + k * b[0] * .74, w), mul(s, q), {...o, off: .02}); }
  }
  if (heads) row(g, P(leg * .58, v0 + c0 + .03, face + raised + t), P(leg * .58, v1 - c1 - .03, face + raised + t), W.n, {pitch, mat});
}
// The stiffeners of one bulkhead at x and the headers round what goes through it (bulkhead-bars.mjs).
// All are one section. Where two meet, the flange of the one that ends is held back, its web goes on to the
// other web, and a short angle, a cleat, is riveted to both.
const BAR = {deep: 6 * IN, leg: 3.5 * IN, t: .45 * IN};
export function framing(g, {x, bars, headers, mat = 'store/gloss-white~4'}) {
  const D = FACE.out - FACE.in, {leg, t} = BAR, o = {deep: BAR.deep + D, leg, t, bulb: true, face: FACE.in, raised: D, pitch: WIDE_APART, mat}, held = leg + .003, w0 = FACE.in + D + t + .004, long = BAR.deep - t - .035, wide = 2.5 * IN, thick = .0095;
  // p: the corner of the two webs at the plate; a, b: along either of them.
  const cleat = (p, k, a, b) => { const n = [k, 0, 0], at = (s, v) => add(p, add(mul(n, w0 + s), v)); g.mat(mat); angle(g, at(0, [0, 0, 0]), at(long, [0, 0, 0]), a, b, {wide, t: thick}); for (const [u, v] of [[a, b], [b, a]]) row(g, at(.002, add(mul(u, wide * .62), mul(v, thick))), at(long - .002, add(mul(u, wide * .62), mul(v, thick))), v, {pitch: CLOSE, mat, off: .018}); };
  for (const {y, k, from, to, on} of bars) {
    const end = to, low = on[0] === 'header', high = on[1] === 'header', a = from + (low ? .004 : 0), b = end - (high ? .004 : 0);
    stiffener(g, wallAt([x, 0, 0], [k, 0, 0]), k * y, a, b, {...o, cope: [low ? held : 0, high ? held : 0], foot: low ? null : on[0] === 'floor' ? [.42, .30] : [.22, .20], head: high ? null : [.30, .24]});
    // On the plain side of its web. The web of the header lies between the opening and the bar.
    if (low) cleat([x, y, from + t], k, [0, 0, 1], [0, -k, 0]); if (high) cleat([x, y, end - t], k, [0, 0, -1], [0, -k, 0]);
  }
  for (const {z, up, k, y0, y1, on} of headers) {
    const bar = on.map(q => q === 'bar'), a = y0 + (bar[0] ? k * .004 : 0), b = y1 + (bar[1] ? k * .004 : 0);
    stiffener(g, wallAt([x, 0, z], [k, 0, 0], [0, 1, 0]), 0, a, b, {...o, way: -k * up, cope: [bar[0] && k > 0 ? held : 0, bar[1] && k < 0 ? held : 0]});
    cleat([x, y0 + (bar[0] && k > 0 ? t : 0), z + up * t], k, [0, 1, 0], [0, 0, up]); cleat([x, y1 - (bar[1] && k < 0 ? t : 0), z + up * t], k, [0, -1, 0], [0, 0, up]);
  }
}

// --- plating ---------------------------------------------------------------------------
const box = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const band = (ring, lo, hi) => { // what of a ring lies between two levels
  for (const [k, c] of [[1, lo], [-1, hi]]) ring = ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], a = k * (p[1] - c), b = k * (q[1] - c), out = a >= 0 ? [p] : []; if (a * b < 0) out.push([mix(p[0], q[0], a / (a - b)), c]); return out; });
  return ring;
};
// Stretches of u at level v that lie in the ring and in none of the holes.
export function runsAt(ring, holes, v) {
  const at = r => { const x = []; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; if ((p[1] > v) !== (q[1] > v)) x.push(mix(p[0], q[0], (v - p[1]) / (q[1] - p[1]))); }); return x.sort((a, b) => a - b); }, pairs = x => { const o = []; for (let i = 0; i + 1 < x.length; i += 2) o.push([x[i], x[i + 1]]); return o; };
  let list = pairs(at(ring)); for (const h of holes) for (const [a, b] of pairs(at(h))) list = list.flatMap(([p, q]) => b <= p || a >= q ? [[p, q]] : [...a > p ? [[p, a]] : [], ...b < q ? [[b, q]] : []]); return list.filter(([a, b]) => b - a > .02);
}
// Plating of a wall W within `ring` [u, v]. Every second strake lies over the edges of its
// neighbours, so that a landing is a true step on either side. `front`, `back`: which faces show their heads.
export function plating(g, W, ring, {holes = [], seams, t = PLATE, step = .7, mat = 'store/gloss-white~4', front = true, back = false, straps = true, odd = 1, floor = null, beside = []} = {}) {
  // `beside`: the two sides of each stiffener, in pairs. Light is kept there, .10 beyond it (a web shades what is
  // close behind it) and just inside the angle bars of both ends, or
  // a narrow bay had its points only behind the bars and was dark from edge to edge (note 137).
  // `floor`: plates of a floor meet the wall at this height. Light is kept at the points, and those under a
  // floor get none: they drew black wedges up the wall. A row of points just over it keeps the dark below.
  const us = ring.map(p => p[0]), vs = ring.map(p => p[1]), lo = Math.min(...vs), hi = Math.max(...vs), S = seams ?? strakes(lo, hi), half = LANDING / 2, neg = mul(W.n, -1);
  g.mat(mat);
  for (let i = 1; i < S.length; i++) {
    const over = (i + odd) % 2 === 1, f = over ? t : 0, a = i === 1 ? S[0] : S[i - 1] - half, b = i === S.length - 1 ? S[i] : S[i] + half, part = band(ring, a, b); if (part.length < 3) continue;
    const cut = floor === null ? 0 : floor + .02, pieces = cut > a + .01 && cut < b - .05 ? [band(ring, a, cut), band(ring, cut, b)].filter(p => p.length > 2) : [part];
    // A row of points a hand's breadth inside both edges of every strake: the narrow one under a roof had them only
    // in the landing and in the corner, and was black from end to end (note 137).
    const inner = [a + .11, b - .11].filter(v => v > a + .05 && v < b - .05);
    const draw = (w, k) => { for (const piece of pieces) sheet(g, piece, {holes, step, breaksY: inner, ...beside.length ? {breaks: [...new Set([...beside.flatMap((u, i) => i % 2 ? [u, u + Math.sign(u - beside[i - 1]) * .10] : [u, u - Math.sign(beside[i + 1] - u) * .10]), Math.min(...us) + .17, Math.max(...us) - .17])].filter(u => u > Math.min(...us) + .05 && u < Math.max(...us) - .05)} : {}, lift: ([u, v]) => W.at(u, v, w), normal: () => k > 0 ? W.n : neg, uv: p => p, flip: k < 0}); };
    draw(f + t / 2, 1); draw(f - t / 2, -1);
    // Its edges: seen from before on the strakes that lie over, from behind on the others.
    for (const [v, k] of [...i > 1 ? [[a, -1]] : [], ...i < S.length - 1 ? [[b, 1]] : []]) for (const [p, q] of runsAt(ring, holes, v - k * .001)) g.quad(W.at(p, v, f - t / 2), mul(W.e, q - p), mul(W.n, t), {step: 1.2, back: k > 0});
    // Butts, with a strap on the side that is looked at.
    if (straps) for (const u of butts(Math.min(...us), Math.max(...us), i).slice(1, -1)) {
      const [p, q] = [S[i - 1] + (i > 1 ? half : .1), S[i] - (i < S.length - 1 ? half : .1)]; if (holes.some(h => Math.min(...h.map(c => c[0])) < u + STRAP && Math.max(...h.map(c => c[0])) > u - STRAP && Math.min(...h.map(c => c[1])) < q && Math.max(...h.map(c => c[1])) > p) || !runsAt(ring, holes, (p + q) / 2).some(r => r[0] < u - STRAP && r[1] > u + STRAP)) continue;
      for (const [on, k] of [[front, 1], [back, -1]]) if (on) { const w = f + k * t / 2, n = mul(W.n, k); slab(g, W.at(u - STRAP / 2, p + .004, w), mul(W.up, q - p - .008), mul(W.e, STRAP), mul(n, .009)); for (const d of [-.085, -.035, .035, .085]) row(g, W.at(u + d, p, w + k * .009), W.at(u + d, q, w + k * .009), n, {mat}); }
    }
  }
  for (let i = 1; i < S.length - 1; i++) for (const [on, k] of [[front, 1], [back, -1]]) if (on) {
    const w = k > 0 ? t * 1.5 : -t / 2, n = mul(W.n, k); for (const [p, q] of runsAt(ring, holes, S[i])) row(g, W.at(p, S[i], w), W.at(q, S[i], w), n, {mat, pitch: CLOSE});
  }
  return S;
}
// The angle bar along a level or upright edge of a wall, from [u, v] to [u, v] : `into` [du, dv]
// points from the edge into the wall. One row of heads through each flange.
export function edge(g, W, a, b, into, {face = PLATE / 2, raised = PLATE, heads = true, mat = 'store/gloss-white~4'} = {}) {
  const d = add(mul(W.e, into[0]), mul(W.up, into[1])), p = W.at(...a, face + raised), q = W.at(...b, face + raised), w = 3.5 * IN, t = .4 * IN;
  g.mat(mat); angle(g, p, q, d, W.n); if (!heads) return;
  row(g, add(add(p, mul(d, w * .58)), mul(W.n, t)), add(add(q, mul(d, w * .58)), mul(W.n, t)), W.n, {mat}); row(g, add(add(p, mul(W.n, w * .58)), mul(d, t)), add(add(q, mul(W.n, w * .58)), mul(d, t)), d, {mat});
}
export const rect = box;

// --- the great bulkheads -----------------------------------------------------------------
// The pattern is The Shipbuilder 1911, Fig. 21, a bulkhead of Harland and Wolff's seen square on:
// level strakes, each second one lying over its neighbours; ONE row of small heads along a landing,
// about 3 in apart, over the plain line of the edge; upright butts as a fine line with rivets on both
// sides, the strap behind; the rivets of the stiffeners behind as upright rows, 4 in apart; an angle
// bar to the tank top with a row through each flange.
// Doors, bunker plates and glands stand off the middle by .0335, .037 and .031, so the outer strakes
// keep the old face, .030, and the inner ones lie a plate deeper, .019. A strake that is out on one
// side of the bulkhead is in on the other, as with real plates.
export const FACE = {out: .030, in: .019}, WIDE_APART = PITCH;
const LAP = .035; // half a landing with one row of rivets, 3 1/2 diameters broad
// One bulkhead at x from z0 to top. `side(z)`: how far it reaches on either hand; lo, hi: its ends
// if they lie nearer. `walls`: y of other walls that meet it; no butt lies behind one, and the light is kept on both sides of
// it. `on`: [below, above], whether its plates go on there in another piece, so that no edge shows. `lap`: faces on which no
// deck covers the joint with the length over it: a row of rivets there. `holes`: [y, z, r] or a ring, kept free of rivets and butts; `cut`: rings [y, z] cut out of the plate.
// `foot`: it stands on a floor. `stiff`: [y, from, to, face], its stiffeners, `level`: [z, up, y0, y1, face], its headers; framing()
// draws them, here are the rivets and the light behind them. `beside`: upright lines on which the light is kept, the two sides of each stiffener. `floors`: heights of the floors that meet it. `gates`: openings {a, b, z0, z1, k} whose frame, on the side k, is packed out to the outer face.
export function bare(g, {x, z0, top, lo, hi, side, holes = [], cut = [], foot = false, clear = [], stiff = [], level = [], beside = [], floors = [], walls = [], on = [false, false], lap = [], gates = [], faces = [-1, 1], mat = 'store/gloss-white~4'}) {
  const S = strakes(z0, top), last = S.length - 1, ends = v => [Math.max(lo, -side(v)), Math.min(hi, side(v))], D = FACE.out - FACE.in, w = 3.5 * IN, t = .0102;
  const round = holes.map(q => q.length === 4 ? q : (([y, z, r]) => rect(y - r, z - r, y + r, z + r))(q)), ring =(a, b) => { const L = Array.from({length: 5}, (_, i) => mix(a, b, i / 4)); return [...L.map(v => [ends(v)[1], v]), ...[...L].reverse().map(v => [ends(v)[0], v])]; };
  // Out or in goes by the height alone, so that pieces of one bulkhead side by side agree.
  const outer = (i, k) => Math.floor(((S[i - 1] + S[i]) / 2 - STRAKE.from) / STRAKE.high) % 2 === 0 === k > 0, all = ring(z0, top), o = {mat};
  for (const k of faces) {
    const n = [k, 0, 0], at = (y, z, f) => [x + k * f, y, z], block = (p, q) => g.box(p.map((v, i) => Math.min(v, q[i])), p.map((v, i) => Math.max(v, q[i])), {step: 1.2}), ledge = (v, up, holes) => { for (const [p, q] of runsAt(all, holes, v - up * .001)) g.quad(at(p, v, FACE.in), [0, q - p, 0], [k * D, 0, 0], {step: 1.2, back: -k !== up}); };
    for (let i = 1; i <= last; i++) {
      const out = outer(i, k), f = out ? FACE.out : FACE.in, a = i === 1 ? z0 : S[i - 1] - LAP, b = i === last ? top : S[i] + LAP; g.mat(mat);
      // Light is kept at the points. A plate that lies deeper is dark right under the edge over it, and all of it under a
      // floor: rows of points close by keep that dark where it belongs, a hand's breadth and no more.
      // Along a floor that lies lower than the angle bar at the foot the row stands over that bar: behind it the points
      // were dark, and what they gave came up over the bar as smudges (note 128).
      const bar = foot && i === 1 ? z0 + w + .012 : 0, near = [bar || a + (out || i === 1 ? .05 : 2 * LAP + .04), b - (out || i === last ? .05 : 2 * LAP + .04), ...floors.map(z => z + .04).filter(z => z > bar), ...floors.map(z => z + .25), ...level.filter(q => q[4] === k).flatMap(([z, up]) => [z - up * .02, z - up * .12, z + up * .10])].filter(v => v > a + .03 && v < b - .03), [l0, h0] = ends((a + b) / 2);
      // Butts: on the fore side a fine caulked line, on the after side the strap.
      // They stand midway between two stiffeners, or the rivets of both would run into one another.
      const v0 = S[i - 1] + (i > 1 ? LAP : w), v1 = S[i] - (i < last ? LAP : .02), bars = [...new Set(stiff.map(q => q[0] + q[3] * .03))].sort((p, q) => p - q), mid = u => { const j = bars.findIndex(y => y > u); return j > 0 && bars[j] - bars[j - 1] < 1.7 ? (bars[j] + bars[j - 1]) / 2 : u; }, free = u => { const y = walls.find(y => Math.abs(y - u) < .32); return y === undefined ? u : y + (Math.sign(u - y) || 1) * .34; };
      const joints = v1 - v0 > .3 ? butts(lo, hi, i).slice(1, -1).map(mid).map(free).filter(u => runsAt(all, round, (v0 + v1) / 2).some(([p, q]) => u > p + STRAP && u < q - STRAP) && !gates.some(q => u > q.a - .5 && u < q.b + .5) && !beside.some(y => Math.abs(y - u) < .16)) : [];
      // Points under a strap are dark, and between them and a wall close by all the plate was black: a row on either side of it (136, 138).
      const strapped = k > 0 ? [] : joints.flatMap(u => [-1, 1].map(s => u + s * (STRAP / 2 + .03)));
      sheet(g, ring(a, b), {holes: cut, step: .5, stepY: .5, breaks: [...beside, ...strapped, l0 + .11, h0 - .11, ...walls.flatMap(y => [y - .10, y + .10]).filter(y => y > l0 + .02 && y < h0 - .02 && beside.every(b => Math.abs(b - y) > .02)), ...round.flatMap(r => [r[0][0] - .03, r[1][0] + .03])], breaksY: near, lift: ([y, z]) => at(y, z, f), normal: () => n, uv: p => p, flip: k < 0});
      if (out) { if (i > 1) ledge(a, -1, cut); if (i < last) ledge(b, 1, cut); } else { if (i === 1 && !on[0]) ledge(z0 + .001, 1, cut); if (i === last && !on[1]) ledge(top - .002, -1, cut); }
      if (i === last && lap.includes(k)) for (const [p, q] of runsAt(all, round, top - .03)) row(g, at(p, top - .03, f), at(q, top - .03, f), n, {...o, pitch: CLOSE});
      for (const u of joints) {
        const h = k > 0 ? .0015 : .006, l = k > 0 ? .006 : STRAP; g.mat(mat); block(at(u - l / 2, v0 + .002, f - .001), at(u + l / 2, v1 - .002, f + h));
        for (const d of [-.082, -.032, .032, .082]) { const e = k > 0 ? f : f + h; row(g, at(u + d, v0, e), at(u + d, v1, e), n, {...o, pitch: CLOSE}); }
      }
      // The rivets of stiffeners that stand on the other side.
      for (const [y, p, q, s] of stiff) if (s !== k) { const c = Math.max(p, i > 1 ? S[i - 1] + LAP : z0 + w), d = Math.min(q, i < last ? S[i] - LAP : top); if (d - c > .2) row(g, at(y + s * .052, c, f), at(y + s * .052, d, f), n, {...o, pitch: WIDE_APART}); }
      for (const [z, up, p, q, s] of level) { const v = z + up * .052; if (s !== k && v > S[i - 1] + LAP && v < S[i] - LAP) for (const [c, d] of runsAt(all, round, v)) if (Math.min(d, q) - Math.max(c, p) > .2) row(g, at(Math.max(c, p), v, f), at(Math.min(d, q), v, f), n, {...o, pitch: WIDE_APART}); }
      // Packing under the frame of a door, where the plate lies deeper than the frame. No broader than the flange over it
      // (OUT, .12, in props/_watertight-door.mjs): it was .22 and its edge drew a line down the wall beside the door (138, 139).
      if (!out) { g.mat(mat); for (const q of gates.filter(q => (q.k ?? k) === k)) for (const [p0, p1, s, under] of [[q.a, 1], [q.b, -1]].map(([j, s]) => { const under = walls.some(y => (j - y) * s > .118 && (j - y) * s < .22), w = under ? .22 : .118 /* a wall stands close by (O): on under it, where no edge is seen, and the light of its other side is had */; return s > 0 ? [j - w, j, s, under] : [j, j + w, s, under]; })) { const [l, h] = ends((a + b) / 2), y0 = Math.max(p0, l), y1 = Math.min(p1, h), c = Math.max(a + (i > 1 ? LAP : 0), q.z0 - .2), d = Math.min(b - (i < last ? LAP : 0), q.z1 + .2); if (y1 - y0 > .05 && d - c > .05) { const p = at(y0, c, FACE.in - .001), q = at(y1, d, FACE.out - .0004); if (under) { block(p, q); continue; } g.box(p.map((v, i) => Math.min(v, q[i])), p.map((v, i) => Math.max(v, q[i])), {step: .04, skip: (s > 0 ? '+y' : '-y') + (k > 0 ? '+x' : '-x')});
        // The flange covers all of it but 1 1/2 cm beside the opening. With points at its corners only that strip was black (129): two columns lie in it.
        const e = s > 0 ? y1 : y0, Y = [0, .005, .011, .04, y1 - y0]; for (let j = 1; j < Y.length; j++) g.quad([q[0], e - s * Y[j - 1], c], [0, -s * (Y[j] - Y[j - 1]), 0], [0, 0, d - c], {step: .04, back: k * s > 0});
        // The narrow end in the doorway, with a row of points down its middle, for the same reason.
        const y = s > 0 ? y1 : y0, X = [p[0], (p[0] + q[0]) / 2, q[0]]; for (const j of [0, 1]) g.quad([X[j], y, c], [X[j + 1] - X[j], 0, 0], [0, 0, d - c], {step: .04, back: k * s > 0}); } } }
    }
    for (const v of S.slice(1, -1)) for (const [p, q] of runsAt(all, round, v)) row(g, at(p, v, FACE.out), at(q, v, FACE.out), n, {...o, pitch: CLOSE});
    // Angle bars to the floor and to the ship's side, a row of rivets through each flange.
    const f = outer(1, k) ? FACE.out : FACE.in, bar = (p, q, a) => { g.mat(mat); angle(g, p, q, a, n, {wide: w, t}); const m = (s, u) => add(add(s, mul(a, u ? w * .58 : t)), mul(n, u ? t : w * .58)); row(g, m(p, 1), m(q, 1), n, {...o, pitch: CLOSE, off: .03}); };
    if (foot) for (const [p, q] of runsAt(all, round, z0 + .03).flatMap(r => clear.reduce((L, [c, d]) => L.flatMap(([p, q]) => [[p, Math.min(q, c)], [Math.max(p, d), q]].filter(([p, q]) => q - p > .1)), [r]))) { bar(at(p, z0, f), at(q, z0, f), [0, 0, 1]); row(g, at(p, z0 + t, f + w * .58), at(q, z0 + t, f + w * .58), [0, 0, 1], {...o, pitch: CLOSE}); }
    for (const s of [-1, 1]) for (let i = 0, m = Math.ceil((top - z0) / .8); i < m; i++) { const v0 = mix(z0, top, i / m), v1 = mix(z0, top, (i + 1) / m), y = v => s * side(v); if (s > 0 ? Math.max(y(v0), y(v1)) > hi + .02 : Math.min(y(v0), y(v1)) < lo - .02) continue; bar(at(y(v0), v0, FACE.out), at(y(v1), v1, FACE.out), [0, -s, 0]); }
  }
}
// The plate that closes the opening round a shaft: a ring as thick as the space between the bulkhead and the
// flange of the stuffing box, its nuts all round. Pattern: the bolted flange low down in Fig. 21; here inferred.
export function collar(g, {x, y, z, k, r, R, from = .029, to = .0605, straight = -Infinity, mat = 'store/gloss-white~4'}) {
  // `straight`: at this y the ring is cut off straight, for the guides of a door stand close by (N, and O alike).
  const first = g.pos.length, f = [k, 0, 0], X = [0, 1, 0], n = Math.max(10, Math.round(2 * Math.PI * (R - .035) / .15));
  g.mat(mat); g.at({X, Y: cross(f, X), Z: f, o: [x, y, z], flip: false}, () => { g.turn([[R, from], [R, to - .003], [R - .003, to], [r, to]], 36); for (let i = 0; i < n; i++) { const a = 2 * Math.PI * (i + .5) / n, c = R - .035; if (y + c * Math.cos(a) - .024 < straight) continue; g.at({X: [Math.cos(a), Math.sin(a), 0], Y: [-Math.sin(a), Math.cos(a), 0], Z: [0, 0, 1], o: [c * Math.cos(a), c * Math.sin(a), to], flip: false}, () => { g.turn([[.021, 0], [.021, .017], [.018, .019], [.012, .019], [.012, .028], [0, .029]], 6); }); } });
  for (let i = first + 1; i < g.pos.length; i += 3) g.pos[i] = Math.max(straight, g.pos[i]);
}
