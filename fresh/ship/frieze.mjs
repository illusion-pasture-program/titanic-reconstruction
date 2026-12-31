// The coved frieze along both walls of a first-class passage, close under the beams, and what it hides.
//
// Known: a coved, moulded frieze of a corridor of Olympic, painted white, parts of it made to be taken off to
// reach wires and pipes behind (The Purser's Locker, on the Haltwhistle salvage, and its photograph:
// titanic-references/found/survivors/hw_56_corridor_frieze_panel.jpg; a plainer cove with brass straps over the
// joints in hw_49). Inferred: that Titanic had the same, its size here, and that it ran in every such passage.
//
// So a cable of the cabins lies there in one of three places and nowhere else: in the hollow of a partition,
// behind this frieze, or above the panel of the ceiling between two beams.
//
//   FRIEZE              {deep, high}: from the face of the wall, and under the feet of the beams
//   panelAt(d, x, y)    height over the floor above which the ceiling hides things, or null
//   hidden(d, p, off)   is a point out of sight there, `off` from the face of the nearest wall?
import {LIFT_LOBBY, above, deckZ} from './plan.mjs';
import * as OFFICES from './purser-plan.mjs';
import {GROUND, footOver} from './overhead.mjs';
import {placeOver, showsAt} from './bare-steel.mjs';
import {linedAt} from './passage-lining.mjs';

export const EVIDENCE = 'The Purser’s Locker, Haltwhistle: coved frieze of a corridor of Olympic, removable to reach wires and pipes behind (found/survivors/hw_56_corridor_frieze_panel.jpg)';
export const FRIEZE = {deep: .215, high: .20}, PANEL_DOWN = .17;
// How far under the feet of the beams the back of the frieze reaches, `u` from the face of the wall: it leans from the wall out to the ceiling.
export const under = u => .055 + .135 * Math.max(0, Math.min(1, (.205 - u) / .175)), CLEAR = .022;
// Its face [out from the wall, down from the feet of the beams], from below: the round moulding, the cove, the
// bead at its head. All of it lies lower than `under`, so that what is behind stays behind.
const FULL = Array.from({length: 6}, (_, i) => { const t = i / 5, sag = .010 * 4 * t * (1 - t); return [.032 + .173 * t - sag * .62, .204 - .136 * t - sag * .78]; });
export const FACE = [[.012, .236], [.034, .236], [.044, .229], [.046, .218], [.041, .208], [.032, .204], ...FULL.slice(1), [.206, .060], [.217, .056], [.220, .047], [.220, 0]];
// Whether one was laid at the wall point (x, y) of deck d. Its place comes from the walls that cabins.mjs draws, and not
// every wall of a passage is his: on A the panels stopped .22 before 12 m of wall on each side that had none, and one
// looked up at the deck. `laid`: the covings of the ship; without them, as when the ceilings are drawn alone, all are believed.
export function lays(laid) {
  if (!laid?.length) return () => true; const at = new Map(); for (const w of laid) for (let i = Math.floor(Math.min(w[0][0], w[1][0]) - .2); i <= Math.floor(Math.max(w[0][0], w[1][0]) + .2); i++) (at.get(i) ?? at.set(i, []).get(i)).push(w);
  // `foot`: the point of the wall it was laid on, for who ends before it but does not begin at that wall.
  const foot = (d, x, y) => { const z = deckZ(d, x); let best = null, far = .16; for (const [p, q] of at.get(Math.floor(x)) ?? []) { if (p[2] < z + 1.5 || p[2] > z + 4) continue; const e = [q[0] - p[0], q[1] - p[1]], t = Math.max(0, Math.min(1, ((x - p[0]) * e[0] + (y - p[1]) * e[1]) / (e[0] ** 2 + e[1] ** 2 || 1))), f = [p[0] + e[0] * t, p[1] + e[1] * t], l = Math.hypot(f[0] - x, f[1] - y); if (l < far) { far = l; best = f; } } return best; };
  return Object.assign((d, x, y) => foot(d, x, y) !== null, {foot});
}
export const LOW = .236, SEAM = 2.4; // between two bands about: inferred, a length of timber that one man takes down
// One length along a wall: P(u, out, up) and `l` as in trim() of cabins.mjs, h the height of the feet of the beams, `rise`
// from there to the panel between them: the board over the bead goes up to it, in the bays only to be seen. `turn` [a, b]: true
// at an end that goes round an outer corner, where it is mitred. `holes`: openings that reach up into it.
// `k`: smaller by so much, under the lining of a passage, where it has to clear the heads of the doors.
export const UNDER_LINING = .60;
// The strap over a joint, as those left in hw_49 and hw_53: bare metal, one narrow leaf of even breadth that lies on the
// profile all the way: from close under the bead at the head down the cove, through the hollow and round the moulding to its under
// edge. The ragged, bent ends in hw_49 are of the taking down: here both are cut straight and lie on the wood. Some there are
// bright and some nearly black with age: new, they were bright, and drawn dark they were taken for gaps.
// Breadth .024 and thickness .003 INFERRED from that photograph. The ornament at the hollow in hw_53 is left out.
const LEAF = {half: .012, thick: .003, path: [...FACE.slice(0, 5), [.0375, .2045], [.038, .1965], ...FULL.slice(1), [.2058, .0605]]};
export function strap(g, P, u, h, k = 1) {
  const L = LEAF.path.map(p => p.map(v => v * k)), O = P(0, 0, 0), X = (o, w) => P(0, o, w).map((c, i) => c - O[i]), side = P(1, 0, 0).map((c, i) => c - O[i]), was = g.material;
  // Square to the leaf at each point, [out, down], and how far it has come.
  const S = L.slice(1).map((q, i) => { const d = [q[0] - L[i][0], q[1] - L[i][1]], s = Math.hypot(...d); return [-d[1] / s, d[0] / s, s]; }), N = L.map((_, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i)], v = [a[0] + b[0], a[1] + b[1]], w = Math.hypot(...v); return [v[0] / w, v[1] / w]; });
  const at = (i, s, lift) => P(u + s * LEAF.half, L[i][0] + N[i][0] * lift, h - L[i][1] - N[i][1] * lift), quad = (C, M) => { const v = C.map(([p, t], i) => g.vertex(p, M[i], t)); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); };
  g.mat('store/brass-satin'); let run = 0;
  for (let i = 1; i < L.length; i++) { const t = LEAF.thick, a = i - 1, n = [a, i].map(j => X(N[j][0], -N[j][1])), to = run + S[a][2], w = 2 * LEAF.half;
    quad([[at(a, -1, t), [0, run]], [at(a, 1, t), [w, run]], [at(i, 1, t), [w, to]], [at(i, -1, t), [0, to]]], [n[0], n[0], n[1], n[1]]);
    quad([[at(a, 1, -.002), [0, run]], [at(i, 1, -.002), [0, to]], [at(i, 1, t), [t, to]], [at(a, 1, t), [t, run]]], Array(4).fill(side));
    quad([[at(i, -1, -.002), [0, to]], [at(a, -1, -.002), [0, run]], [at(a, -1, t), [t, run]], [at(i, -1, t), [t, to]]], Array(4).fill(side.map(c => -c))); run = to; }
  g.material = was;
}
export function drawFrieze(g, P, l, h, rise, turn, holes = [], k = 1) {
  const prof = [...FACE.map(([o, w]) => [o * k, h - w * k]), [.220 * k, h + rise]], cut = holes.filter(o => o.hi > h - LOW * k - .01).map(o => [o.a - .07, o.b + .07]).sort((p, q) => p[0] - q[0]);
  let at = 0; for (const [u, v] of [...cut, [l, l]]) { if (u - at > .04) { piece(at, u, at === 0 && turn[0], u === l && turn[1]); const n = Math.floor((u - at) / SEAM); for (let i = 0; i < n; i++) band(at + (u - at) * (i + .5) / n); } at = Math.max(at, v); }
  function band(u) { strap(g, P, u, h, k); }
  function piece(a, b, ma, mb) {
    (g.covings ??= []).push([P(a, 0, h), P(b, 0, h)]); // for trades/ceilings.mjs, whose panels end before it
    const n = Math.max(1, Math.ceil((b - a) / .85)), us = [0, ...(b - a > .4 ? [.06] : []), ...Array.from({length: n - 1}, (_, i) => (b - a) * (i + 1) / n), ...(b - a > .4 ? [b - a - .06] : []), b - a];
    const point = (i, [o, w]) => P(a + us[i] + (i === 0 && ma ? -o : 0) + (i === us.length - 1 && mb ? o : 0), o, w);
    const across = P(0, 1, 0).map((v, k) => v - P(0, 0, 0)[k]); let run = 0;
    for (let j = 1; j < prof.length; j++) {
      const p = prof[j - 1], q = prof[j], d = [q[0] - p[0], q[1] - p[1]], s = Math.hypot(...d), soft = j > 1 && j < prof.length - 1;
      // Smooth from strip to strip along the round and the cove; the board above stands by itself.
      const nrm = k => { const L = [k - 1, k].filter(i => i >= 1 && i < prof.length - 1 && soft); const v = (L.length ? L : [j]).reduce((m, i) => { const e = [prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]], w = Math.hypot(...e); return [m[0] + e[1] / w, m[1] - e[0] / w]; }, [0, 0]), w = Math.hypot(...v) || 1; return [across[0] * v[0] / w, across[1] * v[0] / w, v[1] / w]; };
      const row = (pt, m, t) => us.map((u, i) => g.vertex(point(i, pt), m, [a + u, t])), A = row(p, nrm(j), run), B = row(q, nrm(j + 1), run += s);
      for (let i = 1; i < us.length; i++) { g.tri(A[i - 1], A[i], B[i]); g.tri(A[i - 1], B[i], B[i - 1]); }
    }
    // Both ends are closed from the face back to the wall: beside a door, or where no neighbour goes on, one looked into the hollow.
    // Going up, no point of the outline lies lower than the one before, so level strips fill it.
    const on = P(1, 0, 0).map((v, k) => v - P(0, 0, 0)[k]);
    for (const [i, s] of [[0, -1], [us.length - 1, 1]]) for (let j = 1; j < prof.length; j++) {
      const [p, q] = [prof[j - 1], prof[j]], v = [p, q, [0, q[1]], [0, p[1]]].map(r => g.vertex(point(i, r), on.map(c => c * s), [r[0], r[1]]));
      if (q[1] - p[1] < 1e-6) continue; if (s < 0) { g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); } else { g.tri(v[0], v[2], v[1]); g.tri(v[0], v[3], v[2]); }
    }
  }
}
// Where a finished passage has no coving, for another maker lines the wall there up to the ceiling: the lobbies before
// the lifts on A and B (oak, rooms/stairs-lifts.mjs), and the front of the enquiry and purser's offices on C
// (trades/purser.mjs), whose own cove is .10 deep. cabins.mjs draws none in the lobbies, and the panels of the ceiling
// go on to that wall as to a plain cornice: ending .22 before it for a coving that is not there, they left a
// slit along the hall of C, through which one saw the deck of B (#3895).
export const oakLobby = (d, x, y) => { const h = LIFT_LOBBY[d]; return Boolean(h?.lined) && x > h.from - .01 && x < h.to + .01 && Math.abs(y) < h.half + .01; };
export const otherHead = (d, x, y) => oakLobby(d, x, y) || d === 'C' && Math.abs(y - OFFICES.Y) < .06 && x > OFFICES.X0 - .01 && x < OFFICES.X1 + .01;
export function panelAt(d, x, y) {
  if (d === 'boat') return null; const R = placeOver(d, x, y), shows = showsAt(d, R, x, y); if (!R && shows === 'flat' && linedAt(d, x, y) !== null) return linedAt(d, x, y);
  return shows === 'cased' ? deckZ(above(d), x) - PANEL_DOWN - deckZ(d, x) : shows === 'flat' ? footOver(d, x) - GROUND : null;
}
export function hidden(d, p, off) {
  const h = p[2] - deckZ(d, p[0]), top = panelAt(d, p[0], p[1]); if (top !== null && h > top) return true;
  const foot = footOver(d, p[0]); return off < FRIEZE.deep - .012 && h > foot - under(off) + CLEAR / 2;
}
