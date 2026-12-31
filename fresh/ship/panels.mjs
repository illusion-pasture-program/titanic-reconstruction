// Panelled walls with real relief: a flat field let in behind a frame, a small slope round it,
// corners rounded off. One drawing for every class; the sizes are the caller's.
//
//   panelled(g, p, q, z0, tall, spec, {openings, ground, top})
//     as g.panel(): the room is on the right of p to q. `top`: where the panelling ends (foot of the
//     beams), measured from z0; above it the wall goes on plain.
//
// All panels of a wall are whole: they are set between corners and openings, and their width
// gives way, never the frame between them. Light from one side then shows one edge of a
// panel bright and the other dark, as in Byron's picture.

// Third class. BL24990/053, Olympic: camera refitted to the picture, 4 dots of 1,200 in the mean;
// widths .28, .28 and .27, frames .09, .09 and .10, heads .107 under a cornice .106 high; corners rounded.
// Foot of the panels: H1359, Laurentic. How deep they are let in is inferred from the width of the dark edges.
export const THIRD_PANELS = {wide: .28, frame: .092, foot: .21, head: .107, deep: .009, slope: .011, round: .034, cornice: {high: .106, out: .014}, jamb: .075, least: .15};

// Ordinary first-class cabins: the field lies flush, inside a thin raised moulding with rounded
// corners. One tall panel from skirting to cornice, no dado and no frieze. The Shipbuilder 1911,
// Olympic: Fig. 107 for A, 108 for B, 109 (C-9) and 111 (C-15) for C; H1485. Scale from the height
// of the wall in Figs 107 and 108, from the door in 111, so within some .03. The decks are kept
// apart, as measured. D and E have no picture: as C, inferred. A panelled wall of the ship as
// salvaged (found/survivors/hw_60) has the same panels and a short one over the door.
// The corners are rounder on A and B (Figs 107, 108) than on C (111). On C the posts of the door go
// on up to the cornice, with the short panel between them (Fig. 111; elsewhere inferred from it).
const first = (wide, frame, head, round) => ({wide, frame, foot: .17, head, round, bead: {wide: .016, out: .006}, crown: .11, skirt: .09, over: {side: .04, foot: .11, head: .035, least: .10, post: .012}, jamb: .075, least: .19});
//
// In force for the whole ship since 2026-12-25 13:40. FRESH_CABIN_WALLS=plain in the environment gives the
// walls, the cornice and the doors from before that day, to compare. Whoever places things between
// the panels asks firstPanels() either way.
export const PHOTO_WALLS = process.env.FRESH_CABIN_WALLS !== 'plain';
// On C (Fig. 111, the forward wall of C-15) the scale is loose by 5 % but the ratios hold within 2 %
// whatever the scale: field .54 to .56 and pitch .69 to .73 of the door's breadth, the post beside it
// .21, foot of the cornice 1.155 of its height. With the door .62: field .34, pitch .44, post .13,
// from the floor to the cornice (out/cabin-walls/ratios.py).
//
// The fields run on at one pitch, as drawn here. Those that look narrow beside a cover board or the
// post of a door are not cut: the board lies over them, and their head goes under it without a corner
// (Figs 107, 108, 111; out/cabin-walls/board-joint.png). Such boards are not drawn yet.
export const FIRST_PANELS = {A: first(.32, .088, .135, .055), B: first(.312, .092, .135, .055), C: PHOTO_WALLS ? {...first(.34, .1, .09, .035), jamb: .13, whole: true} : first(.355, .105, .09, .035)};
export const firstPanels = d => FIRST_PANELS[d === 'boat' ? 'A' : d] ?? FIRST_PANELS.C;

// The head piece over a door, flush between its posts: .078 of the door's breadth in Fig. 111 (out/cabin-walls/door-zoom.png).
export const HEAD = PHOTO_WALLS ? .048 : .073;

// Panels between corners and openings along a wall of length l: [[a, b], …].
export function fit(l, openings, spec) {
  const free = []; let at = 0; const clear = o => spec.whole && o.lo < .1 && o.b - o.a > .4 ? 0 : spec.jamb; // whole posts lie over the fields, and those go on to the opening
  for (const o of [...openings].sort((a, b) => a.a - b.a)) { free.push([at, o.a - clear(o)]); at = Math.max(at, o.b + clear(o)); }
  free.push([at, l]);
  return free.flatMap(([a, b]) => {
    const w = b - a - spec.frame, n = Math.round(w / (spec.wide + spec.frame)) || (w - spec.frame > spec.least ? 1 : 0); if (n < 1) return [];
    const each = (w - n * spec.frame) / n; if (each < spec.least) return [];
    return Array.from({length: n}, (_, i) => { const s = a + spec.frame + i * (each + spec.frame); return [s, s + each]; });
  });
}

// The panels of one wall of a room as it is drawn, [[a, b], …] along the edge `b` of shape(id) (lower-kit.mjs).
// The lining runs over the wall of the plan, corner to corner, and `s` counts from the corner of the
// room, .05 within: whoever asked fit() with the wall of the room got other panels than were drawn, and
// hooks were screwed across the mouldings (the owner's note 79).
export function fieldsOf(b, spec) {
  const l = b.w.length, lead = (b.p[0] - b.w.p[0]) * b.e[0] + (b.p[1] - b.w.p[1]) * b.e[1], from = l - lead - b.l;
  return fit(l, b.holes.map(h => ({...h, a: h.a + from, b: h.b + from})), spec).map(q => q.map(v => v - from));
}
// Where that wall is not flat: the mouldings or slopes at the sides of each panel, and the edges of the door posts.
export function uprights(b, spec) {
  const w = spec.bead?.wide ?? spec.slope;
  return [...fieldsOf(b, spec).flatMap(([a, e]) => [[a, a + w], [e - w, e]]), ...spec.bead ? b.holes.filter(h => h.lo < .1).flatMap(h => [[h.a - spec.jamb, h.a], [h.b, h.b + spec.jamb]]) : []];
}

// Outline of a panel, r off its corners, two short lines round each.
const outline = (a, b, lo, hi, r) => [[a, lo, 1, 1], [b, lo, -1, 1], [b, hi, -1, -1], [a, hi, 1, -1]].flatMap(([s, t, u, v], i) => {
  const k = r * .293, P = [[s, t + v * r], [s + u * k, t + v * k], [s + u * r, t]]; return i % 2 ? P.reverse() : P;
});

// Which way each point of an outline looks towards the middle of the panel: the straight sides stay
// even, the light turns only in the corners, and a point there is one point and not two.
const LOOKS = [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([u, v], i) => { const P = [[u, 0], [u * Math.SQRT1_2, v * Math.SQRT1_2], [0, v]]; return i % 2 ? P.reverse() : P; });
// A slope from outline A, lifted a, to outline B, lifted b.
function slope(g, L, e, n, A, B, a, b, INWARD = LOOKS) {
  const run = Math.abs(B[0][0] - A[0][0]), len = Math.hypot(run, b - a), f = (a - b) / len, c = run / len;
  const row = (R, o) => R.map((P, i) => g.vertex(L(o)(P), [e[0] * INWARD[i][0] * f + n[0] * c, e[1] * INWARD[i][0] * f + n[1] * c, INWARD[i][1] * f], P)), p = row(A, a), q = row(B, b), N = A.length;
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; turned(g, [p[i], p[j], q[j]], A[i], A[j], B[j]); turned(g, [p[i], q[j], q[i]], A[i], B[j], B[i]); }
}
// The field, with points of its own clear of the groove. Light is worked out at the points: with none
// but those of the outline, all deep in the corner of the slope, the shade of the groove
// lay over the whole panel and it looked painted in another tone.
const CLEAR = .03;
function field(g, at, n, R, a, b, lo, hi) {
  const m = lo < 1.2 && hi > 1.3 ? 1.25 : (lo + hi) / 2, P = [...R, [a, lo], [b, lo], [b, m], [b, hi], [a, hi], [a, m]], v = P.map(p => g.vertex(at(p), [...n, 0], p)), o = R.length, T = (i, j, k) => turned(g, [v[i], v[j], v[k]], P[i], P[j], P[k]);
  for (const [i, c] of [[0, 0], [3, 1], [6, 3], [9, 4]]) for (const j of [0, 1]) T(i + j, i + j + 1, o + c);
  T(2, 3, o + 1); T(2, o + 1, o); T(8, 9, o + 4); T(8, o + 4, o + 3);
  T(5, 6, o + 2); T(5, o + 2, o + 1); T(6, o + 3, o + 2); T(11, 0, o + 5); T(11, o + 5, o + 4); T(0, o, o + 5);
  T(o, o + 1, o + 2); T(o, o + 2, o + 5); T(o + 5, o + 2, o + 3); T(o + 5, o + 3, o + 4);
}

export function panelled(g, p, q, z0, tall, spec, {openings = [], ground = () => 0, top = tall, step = .85, crossed = []} = {}) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1e-3) return 0;
  const e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [e[1], -e[0]], L = off => ([s, t]) => [p[0] + e[0] * s + n[0] * off, p[1] + e[1] * s + n[1] * off, z0 + t + ground(s)];
  const lo = spec.foot, hi = top - (spec.crown ?? spec.cornice?.high ?? 0) - spec.head, all = hi - lo > .5 ? spec.list ?? fit(l, openings, spec) : [];
  if (spec.bead) {
    // Light is worked out at the points of the wall. Those at a door, in a corner, behind the skirting
    // and the cornice lie covered, and with no others near them their dark ran a step into the wall:
    // the panels were greyer than the posts, though of one paint. So there are points clear of each.
    const high = [top - spec.crown - .03, ...openings.filter(h => h.lo < .1).map(h => h.hi + HEAD + .03)], clear = PHOTO_WALLS ? {rows: [.12, .5, 1.25, ...high, ...high.some(v => Math.abs(v - tall + .4) < .25) ? [] : [tall - .4]],
      cols: [.09, l - .09, ...crossed, ...openings.flatMap(h => [h.a - spec.jamb - .03, h.a + .03, h.b - .03, h.b + spec.jamb + .03])]} : {rows: [.5, 1.25, tall - .4]};
    g.panel(p, q, z0, z0 + tall, {step, map: v => v, ...clear, ground, openings});
    const set = all.map(([a, b]) => [a, b, lo, hi]), o = spec.over;
    if (o) for (const h of openings) { const u = h.hi + o.foot, v = top - spec.crown - o.head; if (h.lo < .1 && h.b - h.a > .4 && v - u > o.least) set.push([h.a + o.side, h.b - o.side, u, v]); }
    // The posts of a door from the head of its frame to the cornice, as thick as that frame.
    if (o?.post) for (const h of openings) if (h.lo < .1 && h.b - h.a > .4) for (const [a, b] of [[h.a - spec.jamb, h.a], [h.b, h.b + spec.jamb]]) {
      const u = spec.whole ? .005 : h.hi + HEAD - .003, v = top - spec.crown; if (a < .01 || b > l - .01 || v - u < .03) continue;
      const Q = (s, w, k) => L(k)([s, w]), side = (s, k) => g.quad(Q(s, u, k < 0 ? 0 : o.post), k < 0 ? n.map(c => c * o.post).concat(0) : n.map(c => -c * o.post).concat(0), [0, 0, v - u]);
      g.quad(Q(a, u, o.post), [e[0] * (b - a), e[1] * (b - a), ground(b) - ground(a)], [0, 0, v - u]); side(a, -1); side(b, 1);
    }
    // Drawn in the wall and not set down as things of their own: those have one light for a whole
    // side, and beside the wall, lit at every point, one shone white and the next was olive.
    for (const [a, b, u, v] of set) moulding(g, L, e, n, a, b, u, v, Math.min(spec.round, (v - u) / 3), spec.bead);
    return set.length;
  }
  g.panel(p, q, z0, z0 + tall, {step, map: v => v, rows: all.length ? [1.25] : [.5, 1.25, tall - .4], ground, openings: [...openings, ...all.map(([a, b]) => ({a, b, lo, hi}))]});
  for (const [a, b] of all) {
    const out = outline(a, b, lo, hi, spec.round), k = spec.slope, inn = outline(a + k, b - k, lo + k, hi - k, Math.max(.004, spec.round - k * .6));
    // What the square opening leaves open in the corners.
    for (const [i, c] of [[0, [a, lo]], [3, [b, lo]], [6, [b, hi]], [9, [a, hi]]]) { const P = [c, out[i], out[i + 1], out[i + 2]], v = P.map(P => g.vertex(L(0)(P), [...n, 0], P)); for (const j of [1, 2]) turned(g, [v[0], v[j], v[j + 1]], c, P[j], P[j + 1]); }
    field(g, L(-spec.deep), n, inn, a + k + CLEAR, b - k - CLEAR, lo + k + CLEAR, hi - k - CLEAR);
    slope(g, L, e, n, out, inn, 0, -spec.deep);
  }
  // A small cornice at the foot of the beams, in three steps; it stops at what is higher than it.
  if (spec.cornice && all.length) {
    let at = 0; for (const o of [...openings.filter(o => o.hi > top - spec.cornice.high).sort((a, b) => a.a - b.a), {a: l, b: l}]) { if (o.a - at > .03) cornice(g, L, n, spec.cornice, top, at, o.a); at = Math.max(at, o.b); }
  }
  return all.length;
}
// The cornice from s = a to b along a wall. `L`: a point of the wall lifted off it. `b` may lean: a
// function of the height under `top`, where the wall ends at the slope of the ship's side.
export function cornice(g, L, n, {high, out}, top, a, b) {
  const line = [[.003, 0], [out * .5, .010], [out * .5, .040], [out * .8, .048], [out * .8, .078], [out, .086], [out, high], [0, high]], B = typeof b === 'function' ? b : () => b;
  for (let i = 1; i < line.length; i++) { const [u, v] = [line[i - 1], line[i]], P = (s, [d, t]) => L(d)([s, top - high + t]), t = [v[0] - u[0], v[1] - u[1]], h = Math.hypot(...t), nor = [n[0] * t[1] / h, n[1] * t[1] / h, -t[0] / h], [p, q] = [u, v].map(w => stations(a, B(high - w[1])).map(s => g.vertex(P(s, w), nor, [s, w[1]]))), fore = B(high) > a;
    for (let j = 1; j < p.length; j++) if (fore) { g.tri(p[j - 1], p[j], q[j]); g.tri(p[j - 1], q[j], q[j - 1]); } else { g.tri(p[j - 1], q[j], p[j]); g.tri(p[j - 1], q[j - 1], q[j]); } }
}
// The two ends lie in the walls that meet there, where no light comes: with none but those the whole
// cornice was black. So it has points clear of them, and one about every metre. Clear is .09: a wall
// begins at the line of the plan, .05 behind the face of the next one, and that has a cornice too.
const stations = (a, b) => { const k = Math.sign(b - a), l = Math.abs(b - a), e = Math.min(.09, l / 4), n = Math.max(1, Math.round((l - 2 * e) / 1.1)); return [a, ...Array.from({length: n + 1}, (_, i) => a + k * (e + (l - 2 * e) * i / n)), b]; };
// A raised moulding round a flush field, of two slopes. `L`: a point of the wall lifted off it.
// A tall one has points between: light is worked out at the points, and with the foot of a
// panel behind a bed the whole upright was black up to the cornice.
const BETWEEN = [.55, .95, 1.5];
export function moulding(g, L, e, n, a, b, lo, hi, round, {wide, out}) {
  const k = wide / 2, more = hi - lo > 1.2 ? BETWEEN.filter(t => t > lo + round + .05 && t < hi - round - .05) : [];
  // The uprights of an outline go from its sixth point to the seventh, and from the last to the first.
  const with_ = (P, up, down) => [...P.slice(0, 6), ...more.map(up), ...P.slice(6), ...[...more].reverse().map(down)];
  const rings = [0, 1, 2].map(i => with_(outline(a + i * k, b - i * k, lo + i * k, hi - i * k, Math.max(.004, round - i * k * .6)), t => [b - i * k, t], t => [a + i * k, t])), looks = with_(LOOKS, () => [-1, 0], () => [1, 0]);
  for (const s of [0, 1]) slope(g, L, e, n, rings[s], rings[s + 1], s * out, (1 - s) * out, looks);
}
// A triangle that faces the room, whichever way round its corners come on the wall.
function turned(g, [a, b, c], A, B, C) { if ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0) g.tri(a, b, c); else g.tri(a, c, b); }
