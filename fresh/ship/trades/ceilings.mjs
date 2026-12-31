// What hangs over the plain rooms and passages, those that no maker draws himself: the beams,
// girders and pillars of the ship in white paint, or, in first-class cabins and passages, the
// same beams in white cases with panels between.
//
// Where each piece lies is bare-steel.mjs, from the one list. This file knows only the forms:
//   bare    channel, web and lower flange, the upper flange and the angle at its back riveted to
//           the plate; laps of the plating with two rows of heads; the girder a tee under the
//           beams with plates standing on it: RMG G10780 and G10779, Olympic, E 90 and E 89
//   cased   a board case with a small mould at its head and a bead at its foot, and a frame of
//           moulding on the panel: The Shipbuilder 1911, Figs 107, 110 and 111, Olympic
// Rivets are in the texture (`rivetsSteel`, one row of heads to .117). What nobody can see from
// below, the upper side of a flange or a table, is not drawn.
import {above, deckHalf, plan, roomOf, headAt, deckZ, inside, half, DECKS} from '../plan.mjs';
import {netHalf} from '../hull.mjs';
import {topAt} from '../sheets.mjs';
import {skin} from '../lights-inside.mjs';
import {CASE, over} from '../overhead.mjs';
import {facing, pillarsOn} from '../steel.mjs';
import {items} from '../structure/list.mjs';
import {proudStrakes} from '../structure/under.mjs';
import {beamsOver, girdersOver, panels, placeOver, passable, showsAt, said, ours} from '../bare-steel.mjs';
import {corniced} from '../cabins.mjs';
import {eyeFor} from '../../eyes.mjs';
import {EVIDENCE as LIKENESS, everyWay, linedAt} from '../passage-lining.mjs';
import {isLined, laneAt, trunksOver} from '../passage-trunks.mjs';
import {FACE, lays, otherHead} from '../frieze.mjs';
import {finishedAt} from '../finished.mjs';
import openingFrames from '../opening-frames.mjs';

const LONG = 24, PITCH = .117, STEP = 2.1, ROOMS = ['lowerOrlop', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A'];

const RMG = 'RMG G10780 and G10779, Olympic, second-class cabins E 90 and E 89', FIGS = 'The Shipbuilder 1911, Figs 107, 110 and 111, Olympic';
const ABOUT = {
  second: {name: 'Bare steel over the second class', material: 'deckhead', evidence: `${RMG}; lines from crew/runs/hull.json`, status: 'sister', ship: 'Olympic', note: 'E is photographed; F, D and the passages follow it.'},
  third: {name: 'Bare steel over the third class', material: 'deckhead', evidence: `RMG G10782, Olympic, third-class saloon on F; ${RMG}; Titanic (1997), 0:28:04`, status: 'inferred', note: 'No photograph of a third-class cabin shows its ceiling. The saloon of the class and the better cabins of the second have bare steel.'},
  work: {name: 'Bare steel over crew, stores and working passages', material: 'deckhead', evidence: `${RMG}; Titanic (1997), 0:27:44, 1:31:52, 2:02:46`, status: 'inferred', note: 'What the second-class cabins did without, a store was not given.'},
  cased: {name: 'Cased beams and panels', material: 'firstCeiling', evidence: `${FIGS}; lines from crew/runs/hull.json`, status: 'sister', ship: 'Olympic', note: 'Breadth of the case, .13, and the sizes of the mouldings are read against the beams and the doors of the plates. In the passages after the film, 1:31:07 and 1:44:04.'},
  flat: {name: 'Flat ceiling under the beams', material: 'firstCeiling', evidence: 'As the suites B-58 to B-64, photographs st0221 to st0229', status: 'inferred', note: 'Fixed to grounds along the feet of the beams: overhead.mjs.'},
  lining: {name: 'Flat lining of the first-class passages', material: 'firstCeiling', evidence: `${LIKENESS}: a flat closed ceiling, no beam, pipe or cable seen`, status: 'inferred', note: 'No photograph of a first-class passage of Olympic or Titanic is known. The likeness is a similar ship\'s. Its height, and that cables, ducts and pipes run above it, are inferred: passage-lining.mjs.'},
};
const classOf = (R, d, x) => { const k = R && said(R.id)?.kind || ''; return /third/.test(k) ? 'third' : /second|convertible/.test(k) ? 'second' : /crew|casing|Turkish/.test(k) ? 'work' : R ? /third/i.test(R.name + R.purpose) ? 'third' : /second/i.test(R.name + R.purpose) ? 'second' : 'work' : d === 'E' && x < 80 && x > 34 || d === 'D' && x > 22 && x < 80 || d === 'F' && x > 24 && x < 48 ? 'second' : d === 'F' || d === 'G' || x < 34 ? 'third' : 'work'; };

// A flat strip from p to q, `across` its breadth, seen from the side n looks to. `row`: how much
// finer than on the shell the heads are, and `rows` of them run along its middle. On the hull
// they are .052 across; in RMG G10780, against the flange of .089, .035 to .042.
const HEADS = 1.3;
function strip(g, p, q, across, n, {row = 0, rows = 1, step = STEP, fit = p => p} = {}) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), w = Math.hypot(...across); if (l < .01 || w < .002) return;
  // Its two ends lie in or behind the walls and get no light, so each has a point .25 m from it.
  const n0 = Math.max(1, Math.round(l / step)), T = l < .7 ? [0, 1] : [0, .25 / l, ...Array.from({length: n0 - 1}, (_, i) => (i + 1) / n0).filter(t => t * l > .5 && (1 - t) * l > .5), 1 - .25 / l, 1], N = T.length - 1, c = row ? row : 1, v0 = row ? PITCH / 2 * rows - w * c / 2 : 0, out = [];
  for (const t of T) for (const s of [0, 1]) out.push(g.vertex(fit([0, 1, 2].map(k => p[k] + (q[k] - p[k]) * t + across[k] * s)), n,[l * c * t, v0 + w * c * s]));
  const e = [0, 1, 2].map(k => (q[k] - p[k]) / l), z = [e[1] * across[2] - e[2] * across[1], e[2] * across[0] - e[0] * across[2], e[0] * across[1] - e[1] * across[0]], turn = z[0] * n[0] + z[1] * n[1] + z[2] * n[2] > 0;
  for (let i = 0; i < N; i++) { const [a, b, u, v] = [out[2 * i], out[2 * i + 1], out[2 * i + 2], out[2 * i + 3]]; if (turn) { g.tri(a, u, v); g.tri(a, v, b); } else { g.tri(a, v, u); g.tri(a, b, v); } }
}
const DOWN = [0, 0, -1];

// One stretch of a bare beam. Its breadth ends at a wall that stands in it.
// The steel runs on to the shell, but the white inside of the plating stands .035 before it. The last points
// lay between the two, in the sun of the open side, and it shone .25 m in along the flange (walk-2, 160).
// Over the rail there is no inside of the plating: A deck reaches out past the lines there, and so do its beams.
export const aboard = ([x, y, z]) => { if (z > topAt(x)) return [x, y, z]; const net = netHalf(x, z), side = Math.min(half(x, z), Number.isFinite(net) ? net : Infinity) - skin(x, z) - .004; return [x, side > 0 ? Math.min(side, Math.max(-side, y)) : y, z]; };
export function bareBeam(g, b) {
  const {x, k, y0, y1, top, foot} = b, t = .011, at = v => Math.min(b.hi, Math.max(b.lo, x + k * v)), line = (u, z) => [[at(u), y0, z], [at(u), y1, z]];
  const face = (u, v, z, o) => { const a = at(u), c = at(v); strip(g, [a, y0, z], [a, y1, z], [c - a, 0, 0], DOWN, {...o, fit: aboard}); }, up = (u, z0, z1, s) => { if (Math.abs(at(u) - x - k * u) < .002) strip(g, ...line(u, z0), [0, 0, z1 - z0], [s, 0, 0], {fit: aboard}); };
  g.mat('deckhead'); up(t, foot + t, top - t, k); up(0, foot, top - .010, -k); face(0, .089, foot); // the lip of the flange, 11 mm, shows no outline from below and is left out
  g.mat('rivetsSteel'); face(t, .089, top - t, {row: HEADS}); face(0, -.075, top - .010, {row: HEADS});
}
// The girder: table under the beams, web down, and between the beams the plates that stand on it.
function bareGirder(g, s, B, d) {
  const w = .0065, deep = .114, t = .0127, y = s.y, cl = v => Math.min(s.hi, Math.max(s.lo, v)), z = (x, u) => s.foot(x) + u, on = (a, b, Y, u) => [[a, cl(Y), z(a, u)], [b, cl(Y), z(b, u)]];
  g.mat('rivetsSteel'); for (const e of [-1, 1]) strip(g, ...on(s.x0, s.x1, y + e * w, deep - t), [0, cl(y + e * s.half) - cl(y + e * w), 0], DOWN, {row: HEADS});
  g.mat('deckhead'); for (const e of [-1, 1]) { strip(g, ...on(s.x0, s.x1, y + e * w, 0), [0, 0, deep - t], [0, e, 0]); }
  strip(g, ...on(s.x0, s.x1, y - w, 0), [0, 2 * w, 0], DOWN);
  const X = [s.x0, ...B.filter(b => b.x > s.x0 && b.x < s.x1 && b.y0 < y && b.y1 > y).map(b => b.x), s.x1];
  for (let i = 1; i < X.length; i++) if (X[i] - X[i - 1] > .1) for (const e of [-1, 1]) { const [a, b] = [X[i - 1], X[i]], p = [a, y + e * .005, z(a, deep)], q = [b, y + e * .005, z(b, deep)], h = Math.min(headAt(d, a + .01) - p[2], headAt(d, b - .01) - q[2]); if (h > .05) strip(g, p, q, [0, 0, h], [0, e, 0]); }
}
// The outline of a case, [out, down] from the middle of the steel under the panel. It ends 2 mm
// under the panel, whose edge lies 2 mm behind it: a corner in the very plane gets no light, and
// a wider joint let the light of the deck above shine through.
const outline = (half, D) => [[half + .030, .002], [half, .034], [half, D - .020], [half + .007, D - .014], [half + .007, D], [-half - .007, D], [-half - .007, D - .014], [-half, D - .020], [-half, .034], [-half - .030, .002]];
function cased(g, O, P, across, [lo, hi], ends, from) {
  const base = across[0] ? 0 : 1, rows = P.map(p => O.map(([o, d]) => { const v = p.slice(); v[base] = Math.min(hi, Math.max(lo, p[base] + o)); v[2] -= d; return v; }));
  // The upper side of the bead along the foot, 7 mm broad, looks up: nobody sees it. Left out, with the side going on
  // down behind the bead; cut fine round the lamps, the two of them were a quarter of the triangles of every case.
  const down = (p, q) => [p[0], p[1], q[2]]; for (const [from, pick] of [[0, r => [r[1], down(r[2], r[3])]], [2, r => r.slice(3, 7)], [6, r => [down(r[7], r[6]), r[8]]]]) g.loft(rows.map(pick), {creaseCol: from === 2 ? [1, 2] : [], uv: (i, j) => [i * STEP, (from + j) * .05], flip: !across[0]});
  for (const [i, end] of ends.entries()) if (end) { const r = rows[i ? rows.length - 1 : 0].slice(1, 9), n = [0, 0, 0]; n[1 - base] = i ? 1 : -1; const v = r.map(p => g.vertex(p, n, [p[base], p[2]])), turn = (base === 0) !== (i === 1); for (const [a, b, c] of [[0, 1, 6], [0, 6, 7], [1, 2, 5], [1, 5, 6], [2, 3, 4], [2, 4, 5]]) if (turn) g.tri(v[a], v[c], v[b]); else g.tri(v[a], v[b], v[c]); }
  // The mould at the head begins `from` the ends, where it comes out of the cornice: corners behind
  // that have no light, and with no others between two walls the whole of it was black.
  const run = 1 - base, l = P.at(-1)[run] - P[0][run], on = (j, v) => rows[0][j].map((c, k) => c + (rows.at(-1)[j][k] - c) * v / l); if (l - from[0] - from[1] < .05) return;
  for (const [t, u] of [[0, 1], [9, 8]]) { const a = on(t, from[0]), e = on(u, from[0]), n = [0, 0, -.73]; n[base] = t ? -.68 : .68; strip(g, a, on(t, l - from[1]), e.map((c, k) => c - a[k]), n); }
}
// How far the cornice of a wall stands out over the end of a case, which begins at the wall's face.
// In a finished passage that is the coving (frieze.mjs), .22 broad: with corners only behind it the cases of D were black.
const COVE = Math.max(...FACE.map(([o]) => o)) + .002 /* a wider joint shows the light above */, coved = (R, d, x, y) => !R && corniced(R, d, x) && finishedAt(d, x, y); // the boarded walls of E have none
// `at`, `to`: the wall at that end, and the middle of the place it looks into.
let laid = () => true; // where cabins.mjs has laid a coving: known once the ceilings are drawn after it
const out = (R, d, [x, y], [u, v]) => coved(R, d, u, v) && !otherHead(d, x, y) && laid(d, x, y) ? COVE : corniced(R, d, u) ? .034 : .003;
// The same for a beam that ends free, at a shaft, .03 behind the face of the boards before it: its mould began .05 beyond the coving,
// and a black hole stood beside every such beam of B. null: no coving there.
const toCove = (R, d, x, y, s) => { const f = coved(R, d, x, y + s * .3) && !otherHead(d, x, y) && laid.foot?.(d, x, y); return f ? Math.max(.02, (f[1] - y) * s + COVE) : null; };
// How far before each of its four walls [end a, end b, side 0, side 1] a panel ends: behind the coving where that wall has one.
// Where a part of the wall has none the panel goes on to it all along: over the coving it is out of sight.
export const reachOf = (d, f) => { const m = (f.a + f.b) / 2, y = (f.at[0][0] + f.at[0][1]) / 2, cove = f.shows === 'cased' && coved(f.R, d, m, y), plain = f.shows === 'bare' ? .012 : corniced(f.R, d, m) ? .083 : .051, mid = i => (f.at[i][0] + f.at[i][1]) / 2, side = s => (f.at[0][s] + f.at[1][s]) / 2; 
  const along = l => { const n = Math.max(3, Math.ceil(l / .4)); return Array.from({length: n}, (_, i) => (i + .5) / n); }, points = [0, 1].map(i => along(f.at[i][1] - f.at[i][0]).map(t => [i ? f.b : f.a, f.at[i][0] + (f.at[i][1] - f.at[i][0]) * t])).concat([0, 1].map(s => along(f.b - f.a).map(t => [f.a + (f.b - f.a) * t, f.at[0][s] + (f.at[1][s] - f.at[0][s]) * t])));
  return [[f.a, mid(0)], [f.b, mid(1)], [m, side(0)], [m, side(1)]].map(([u, v], i) => cove && !otherHead(d, u, v) && points[i].every(p => laid(d, ...p)) ? COVE : plain); };
// `clear`: how far in from each end a case comes out into the light, and has a corner there.
const cut = (a, b, clear = [0, 0]) => { const n = Math.max(1, Math.round((b - a) / STEP)), all = Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n); if (b - a > clear[0] + clear[1] + .05) for (const v of [clear[0] > .1 && a + clear[0], clear[1] > .1 && b - clear[1]]) if (v !== false && !all.some(u => Math.abs(u - v) < .01)) all.push(v); return all.sort((p, q) => p - q); };

// A wall that stands a few centimetres beside a bare beam: the slot between them was a black line along the whole wall, as if a board were
// missing (note 156). A joiner closes it with a fillet at the foot of the beam. Inferred.
// Precomputed athwartship walls per deck (replaces O(Beams * Walls^2) scan inside besideWall).
const athwartCache = new Map();
function athwartWalls(d) {
  let list = athwartCache.get(d);
  if (list) return list;
  const all = plan.houses[d].walls;
  // Spatial bucket of all wall endpoints for O(1) free-end check
  const ep = new Map(), key = (x, y) => `${Math.floor(x * 10)},${Math.floor(y * 10)}`;
  for (const o of all) for (const e of [o.p, o.q]) {
    const k = key(e[0], e[1]); if (!ep.has(k)) ep.set(k, []); ep.get(k).push([o, e]);
  }
  const hasOther = (w, far) => {
    const cx = Math.floor(far[0] * 10), cy = Math.floor(far[1] * 10);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const L = ep.get(`${cx + dx},${cy + dy}`); if (!L) continue;
      for (const [o, e] of L) if (o !== w && Math.hypot(e[0] - far[0], e[1] - far[1]) < .05) return true;
    }
    return false;
  };
  list = [];
  for (const w of all) {
    if (Math.abs(w.p[0] - w.q[0]) > .01 || w.opening) continue;
    const [near, far] = Math.abs(w.p[1]) < Math.abs(w.q[1]) ? [w.p, w.q] : [w.q, w.p];
    const out1 = Math.abs(far[1]) > 5 && near[1] * far[1] >= 0 && Math.abs(far[1]) > deckHalf(d, far[0]) - 3 && !hasOther(w, far);
    list.push({x: w.p[0], nearY: near[1], farY: far[1], out1});
  }
  list.sort((a, b) => a.x - b.x);
  athwartCache.set(d, list);
  return list;
}
export function besideWall(d, b) {
  const tips = [b.x + b.k * .089, b.x], out = []; if (Math.abs(b.hi - b.lo) < .05) return out;
  const walls = athwartWalls(d), xMin = Math.min(tips[0], tips[1]) - .14, xMax = Math.max(tips[0], tips[1]) + .14;
  // Binary search start index
  let loIdx = 0, hiIdx = walls.length;
  while (loIdx < hiIdx) { const mid = (loIdx + hiIdx) >> 1; if (walls[mid].x < xMin) loIdx = mid + 1; else hiIdx = mid; }
  for (let wi = loIdx; wi < walls.length && walls[wi].x <= xMax; wi++) {
    const w = walls[wi], end = w.out1 ? (w.farY < 0 ? b.y0 : b.y1) : w.farY;
    const lo = Math.max(b.y0, Math.min(w.nearY, end)), hi = Math.min(b.y1, Math.max(w.nearY, end)); if (hi - lo < .3) continue;
    for (let i = 0; i < 2; i++) { const x = tips[i], s = i ? -b.k : b.k, face = w.x - s * .049, gap = (face - x) * s; if (gap < .008 || gap > .085 || placeOver(d, x + s * gap / 2, (lo + hi) / 2) !== b.R) continue; out.push({x0: Math.min(x, face), x1: Math.max(x, face), y0: lo, y1: hi}); }
  }
  return out;
}
// Spatial X-bucket index of all walls per deck (2 m buckets) for fast unwalled() queries.
const wallGridCache = new Map();
function wallsNearX(d, x, r) {
  let grid = wallGridCache.get(d);
  if (!grid) {
    grid = new Map();
    const list = plan.houses[d]?.walls ?? [];
    for (let i = 0; i < list.length; i++) {
      const w = list[i], x0 = Math.min(w.p[0], w.q[0]), x1 = Math.max(w.p[0], w.q[0]);
      const y0 = Math.min(w.p[1], w.q[1]), y1 = Math.max(w.p[1], w.q[1]);
      const ex = w.q[0] - w.p[0], ey = w.q[1] - w.p[1], l2 = ex * ex + ey * ey;
      const rec = {px: w.p[0], py: w.p[1], ex, ey, l2, x0, x1, y0, y1};
      const b0 = Math.floor(x0 / 2), b1 = Math.floor(x1 / 2);
      for (let b = b0; b <= b1; b++) { let arr = grid.get(b); if (!arr) grid.set(b, arr = []); arr.push(rec); }
    }
    wallGridCache.set(d, grid);
  }
  const b0 = Math.floor((x - r) / 2), b1 = Math.floor((x + r) / 2);
  if (b0 === b1) return grid.get(b0) ?? [];
  const seen = new Set(), out = [];
  for (let b = b0; b <= b1; b++) {
    const arr = grid.get(b);
    if (arr) for (let i = 0; i < arr.length; i++) { const w = arr[i]; if (!seen.has(w)) { seen.add(w); out.push(w); } }
  }
  return out;
}
// Where along the end `i` of a bay the same place goes on beyond it with no wall across: [[y0, y1]], clear of the walls beside. `both`: at either end.
function unwalled(d, f, i, both) {
  const r = .062, r2 = r * r;
  const nearA = both || !i ? wallsNearX(d, f.a, r).filter(w => f.a >= w.x0 - r && f.a <= w.x1 + r) : null;
  const nearB = both || i ? wallsNearX(d, f.b, r).filter(w => f.b >= w.x0 - r && f.b <= w.x1 + r) : null;
  const wallIn = (list, x, y) => {
    for (let k = 0; k < list.length; k++) {
      const w = list[k];
      if (y < w.y0 - r || y > w.y1 + r) continue;
      const t = w.l2 ? Math.max(0, Math.min(1, ((x - w.px) * w.ex + (y - w.py) * w.ey) / w.l2)) : 0;
      const dx = x - w.px - w.ex * t, dy = y - w.py - w.ey * t;
      if (dx * dx + dy * dy < r2) return true;
    }
    return false;
  };
  // With no wall between, the outline of a room is a line on the plan only, and its plating goes on over the strip beside it.
  const on = (list, x, s, y) => { const R = placeOver(d, x + s * .07, y); return (R === f.R || showsAt(d, R, x + s * .07, y) === 'bare') && !wallIn(list, x, y); };
  const good = y => both ? on(nearA, f.a, -1, y) && on(nearB, f.b, 1, y) : on(i ? nearB : nearA, i ? f.b : f.a, i ? 1 : -1, y);
  const [lo, hi] = f.at[i], n = Math.ceil((hi - lo) / .02), out = []; let from = null;
  for (let k = 0; k <= n; k++) { const y = lo + .012 + (hi - lo - .024) * k / n, g = good(y); if (g && from === null) from = y; if (from !== null && (!g || k === n)) { const to = g ? y : y - .02; if (to - from > .06) out.push([from, to]); from = null; } }
  return out;
}
// A field of ceiling, and round it, inside the cases and the cornice, one frame of moulding.
function field(g, d, f) {
  // The slab of the deck is cut in squares that run on over the walls, so that the light of the
  // next room shone in along every wall. Under it each bay has plating of its own, 3 mm lower.
  const bare = f.shows === 'bare', z = x => headAt(d, x) - (bare ? .003 : f.drop), Y = (x, s) => f.at[0][s] + (f.at[1][s] - f.at[0][s]) * (x - f.a) / (f.b - f.a), e = 1e-3, nx = Math.max(1, Math.round((f.b - f.a) / 1.4)), wide = Math.max(f.at[0][1] - f.at[0][0], f.at[1][1] - f.at[1][0]), at = (x, y, u = 0, n = DOWN) => g.vertex([x, y, z(Math.min(f.b - e, Math.max(f.a + e, x))) - u], n, [y, x]);
  let ny = Math.max(1, Math.round(wide / 1.2)); g.mat(bare ? 'deckhead' : 'firstCeiling');
  // It begins where it comes out from behind case and cornice. A corner behind them gets no light,
  // and the panels of a passage, .9 m broad, had no other: they were black. Bare plating comes out
  // from behind the upper flange, .089 broad, or the back angle, .075; the cornice hangs lower.
  const by = reachOf(d, f), flange = i => (facing(i ? f.b : f.a, above(d)) > 0) === !i ? .042 : .118, side = i => f.free && (f.free[i] || f.open[i]) ? 0 : f.beams[i] ? bare ? flange(i) : .0445 + CASE + .028 : f.open?.[i] ? 0 : by[i], A = f.a + side(0), E = f.b - side(1);
  // Bare plating stops short of a wall at the end of its bay. Where the wall covers only a part of that end, for it bends aside there,
  // the rest was a slot .06 broad with the slab of the deck in it, lit by the next room: a pale strip across the ceiling (note 156).
  if (bare) { const slim = E - A < .03; for (const i of slim ? [0] : [0, 1]) if (slim ? f.b - f.a < .3 : !f.beams[i] && !f.open?.[i]) for (const [p, q] of unwalled(d, f, i, slim)) {
    const x0 = slim ? f.a : i ? E : f.a, x1 = slim ? f.b : i ? f.b : A; if (x1 - x0 < .003) continue; const n = Math.max(1, Math.round((q - p) / .3)); /* close points, and in the field beside it too: with a point every 1.2 m the day from the side light stood on the two in different wedges */ ny = Math.max(ny, Math.round(wide / .3)); const row = Array.from({length: n + 1}, (_, k) => [x0, x1].map(x => at(x, p + (q - p) * k / n)));
    for (let k = 0; k < n; k++) { const [[a0, b0], [a1, b1]] = [row[k], row[k + 1]]; g.tri(a0, b1, b0); g.tri(a0, a1, b1); } } }
  if (E - A < .03 || wide < by[2] + by[3] + .03) return;
  const v = Array.from({length: nx + 1}, (_, i) => { const x = A + (E - A) * i / nx; const u = Y(x, 0) + (f.free?.[2] ? 0 : by[2]), w = Y(x, 1) - (f.free?.[3] ? 0 : by[3]); return Array.from({length: ny + 1}, (_, j) => at(x, u + (w - u) * j / ny)); });
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = [v[i][j], v[i + 1][j], v[i + 1][j + 1], v[i][j + 1]]; g.tri(q[0], q[2], q[1]); g.tri(q[0], q[3], q[2]); }
  // Beside a case the panel goes on .020 behind the mould at its head, for the two lie 2 mm apart: seen along the ship one looked between
  // them to the deck above, a dark line with a white point at its end (note 180). Its lit points stay where they are, clear of the mould.
  if (f.shows === 'cased') for (const [i, x] of [[0, A], [1, E]]) if (f.beams[i]) { const o = i ? x + .020 : x - .020, [p, q] = [v[i ? nx : 0][0], v[i ? nx : 0][ny]], u = Y(x, 0) + Math.max(0, by[2] - .02), w = Y(x, 1) - Math.max(0, by[3] - .02), a = at(o, u), b = at(o, w); if (i) { g.tri(p, b, a); g.tri(p, q, b); } else { g.tri(a, q, p); g.tri(a, b, q); } }
  // A free edge of a lining is closed by an upright board, up to the deck.
  if (f.free) { const up = [0, 0, f.drop - .003]; for (const i of [0, 1]) if (f.free[i]) { const x = i ? E : A, p = [x, Y(x, 0), z(i ? x - e : x + e)]; strip(g, p, [x, Y(x, 1), p[2]], up, [i ? 1 : -1, 0, 0]); }
    for (const s of [0, 1]) if (f.free[2 + s]) strip(g, [A, Y(A, s), z(A + e)], [E, Y(E, s), z(E - e)], up, [0, s ? 1 : -1, 0]); }
  if (f.shows !== 'cased' || [0, 1].some(s => Math.abs(f.at[1][s] - f.at[0][s]) > .4 * (f.b - f.a))) return; // no frame in a corner cut off aslant
  // Clear of the case by .05, of the wall and its cornice by .13.
  const a = f.a + (f.beams[0] ? .155 : .18), b = f.b - (f.beams[1] ? .155 : .18), off = [2, 3].map(i => by[i] === COVE ? COVE + .05 : .18), y = (x, s) => Y(x, s) + (s ? -off[1] : off[0]), w = .028, h = .008; if (b - a < .25 || Math.min(y(a, 1) - y(a, 0), y(b, 1) - y(b, 0)) < .25) return;
  const ring = o => [[a + o, y(a, 0) + o], [b - o, y(b, 0) + o], [b - o, y(b, 1) - o], [a + o, y(a, 1) - o]], R = [ring(0), ring(w * .35), ring(w)], up = [0, h, 0];
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { const j = (i + 1) % 4, m = i % 2 ? [i === 1 ? 1 : -1, 0] : [0, i ? 1 : -1], s = k ? -1 : 1, n = [m[0] * .7 * s, m[1] * .7 * s, -.7], p = [R[k][i], R[k][j], R[k + 1][j], R[k + 1][i]];
    // A point of light every 1.2 m: with corners only, a field 18 m long carried the light of one end to the other.
    const N = Math.max(1, Math.round(Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) / 1.2)), row = Array.from({length: N + 1}, (_, q) => [[p[0], p[1], k], [p[3], p[2], k + 1]].map(([c, d, u]) => at(c[0] + (d[0] - c[0]) * q / N, c[1] + (d[1] - c[1]) * q / N, up[u], n)));
    for (let q = 0; q < N; q++) { const [[a0, b0], [a1, b1]] = [row[q], row[q + 1]]; g.tri(a0, b1, a1); g.tri(a0, b0, b1); } }
}

// A trunk as the walls of its own passage leave it room. The list gives its place in steps of .30 along the way, and one breadth to
// passages of nearly the same breadth on both sides of the ship: over the purser's office it stood .24 m through the wall and out
// into the hall (notes 177, 180). An end that looks into a hall without a lining is closed; none is where a wall stands.
export function fitted(d, t) {
  const on = (v, u) => t.along === 'x' ? [v, u] : [u, v], is = (v, u) => isLined(d, ...on(v, u)), any = v => [.5, .25, .75].some(k => is(v, t.u0 + (t.u1 - t.u0) * k)); let {a, b} = t;
  while (a < t.b - .1 && !any(a + .01)) a += .02; while (b > a + .1 && !any(b - .01)) b -= .02;
  const lanes = []; for (let v = a + .05; v < b; v += .15) for (const k of [.5, .25, .75]) { const l = laneAt(d, ...on(v, t.u0 + (t.u1 - t.u0) * k)); if (l && l.along === t.along) { lanes.push(l); break; } }
  const u0 = lanes.length ? Math.max(t.u0, Math.min(...lanes.map(l => l.u0))) : t.u0, u1 = lanes.length ? Math.min(t.u1, Math.max(...lanes.map(l => l.u1))) : t.u1, m = (u0 + u1) / 2;
  const hall = v => { const p = on(v, m); return placeOver(d, ...p) === null && passable(d, ...p) && !isLined(d, ...p); };
  // Its front to a hall goes up to the panels there, .4 higher than the lining: with only its own height it was a ledge before a dark hollow (note 180).
  // And it stands .06 out before the edge of the lining: in one plane with the board that closes that edge it got no light, a black hollow over the mouth.
  const front = [hall(a - .12), hall(b + .12)];
  return {...t, a: front[0] ? a - .06 : a, b: front[1] ? b + .06 : b, u0, u1, shut: [t.shut[0] && !front[0], t.shut[1] && !front[1]], front};
}
// A boxed trunk under the lining of a passage: its underside, the sides that stand free of a wall, and its ends.
function trunk(g, d, t) {
  g.mat('firstCeiling'); const n = Math.max(1, Math.round((t.b - t.a) / 1.2)), V = Array.from({length: n + 1}, (_, i) => t.a + (t.b - t.a) * i / n), on = (v, u, h) => { const [x, y] = t.along === 'x' ? [v, u] : [u, v]; return [x, y, deckZ(d, x) + h]; };
  const top = v => { const [x, y] = t.along === 'x' ? [v, (t.u0 + t.u1) / 2] : [(t.u0 + t.u1) / 2, v]; return linedAt(d, x, y) + .002; }, flat = t.along === 'x' ? [0, t.u1 - t.u0, 0] : [t.u1 - t.u0, 0, deckZ(d, t.u1) - deckZ(d, t.u0)] /* level across the ship's sheer, it left a slit of 10 mm along the foot of its front (note 180) */, way = t.along === 'x' ? 1 : 0;
  for (let i = 1; i < V.length; i++) { const [a, b] = [V[i - 1], V[i]], up = [0, 0, top(a) - t.low];
    strip(g, on(a, t.u0, t.low), on(b, t.u0, t.low), flat, DOWN);
    for (const [k, u] of [[0, t.u0], [1, t.u1]]) if (!t.wall[k]) { const m = [0, 0, 0]; m[way] = k ? 1 : -1; strip(g, on(a, u, t.low), on(b, u, t.low), up, m); }
    // The thin moulding along each wall, as Aquitania has it: .035 out, .012 deep, clear of the casings of the doors.
    for (const [k, u] of [[0, t.u0], [1, t.u1]]) if (t.wall[k]) { const s = k ? -.035 : .035, out = [0, 0, 0], m = [0, 0, 0]; out[way] = s; m[way] = Math.sign(s); strip(g, on(a, u, t.low - .012), on(b, u, t.low - .012), out, DOWN); strip(g, on(a, u + s, t.low - .012), on(b, u + s, t.low - .012), [0, 0, .012], m); } }
  for (const [k, v] of [[0, t.a], [1, t.b]]) if (!t.shut[k]) { const m = [0, 0, 0]; m[1 - way] = k ? 1 : -1; const x = t.along === 'x' ? v : (t.u0 + t.u1) / 2; strip(g, on(v, t.u0, t.low), on(v, t.u1, t.low), [0, 0, (t.front?.[k] ? headAt(d, x) - deckZ(d, x) - .06 : top(v)) - t.low], m);
    // Over the mouth, along the foot of that front, a bead as broad as the round at the foot of the hall's coving, which dies against the
    // front above it: without one the coving seemed to end in the air there (note 180). Inferred.
    if (t.front?.[k]) { const s = k ? 1 : -1, w = .048, lo = t.low - .012, hi = t.low + .036, out = [0, 0, 0], side = u => { const n = [0, 0, 0]; n[way] = u; return n; }; out[1 - way] = s * w;
      strip(g, on(v, t.u0, lo), on(v, t.u1, lo), out, DOWN); strip(g, on(v + s * w, t.u0, lo), on(v + s * w, t.u1, lo), [0, 0, hi - lo], m); strip(g, on(v, t.u0, hi), on(v, t.u1, hi), out, [0, 0, 1]);
      for (const [u, n] of [[t.u0, -1], [t.u1, 1]]) strip(g, on(v, u, lo), on(v + s * w, u, lo), [0, 0, hi - lo], side(n)); } }
}

// --- pillars -------------------------------------------------------------------
// One stands wherever the list has it and the plan leaves it room. Where a berth, a door or a
// way through stands in it, plan and list are at odds: that is written down and not drawn.
export const AT_ODDS = [];
const BIG = /berth|bunk|bed|cot|sofa|bath|wash|^wc|basin|wardrobe|desk|range|ventilator|cabinet|steerage|pantry|shelves|table|worktop|block/i;
export function pillarsIn(d) {
  AT_ODDS.splice(0, AT_ODDS.length, ...AT_ODDS.filter(o => o.d !== d)); const out = [];
  for (const p of pillarsOn(d)) {
    const R = placeOver(d, p.x, p.y); if (!ours(d, R, p.x, p.y) || !DECKS.includes(d) || showsAt(d, R, p.x, p.y) !== 'bare' || !R && !passable(d, p.x, p.y)) continue;
    const near = [0, 1, 2, 3, 4, 5, 6, 7].map(i => placeOver(d, p.x + .13 * Math.cos(i * Math.PI / 4), p.y + .13 * Math.sin(i * Math.PI / 4))); if (near.some(n => n !== R)) continue; // in a wall: nobody sees it
    const why = [], thing = plan.houses[d].items.find(i => BIG.test(i.kind) && Math.hypot(i.x - p.x, i.y - p.y) < .55); if (thing) why.push('a ' + thing.kind);
    for (const w of plan.houses[d].walls) { if (w.opening?.type !== 'door') continue; const l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]), e = [(w.q[0] - w.p[0]) / l, (w.q[1] - w.p[1]) / l], u = (p.x - w.p[0]) * e[0] + (p.y - w.p[1]) * e[1], off = Math.abs((p.x - w.p[0]) * e[1] - (p.y - w.p[1]) * e[0]); if (off < .75 && u > -.1 && u < l + .1) { why.push('a door'); break; } }
    if (!R) { const go = s => { let t = .1; while (t < 1.6 && placeOver(d, p.x, p.y + s * t) === null) t += .05; return t - .12; }, fore = s => { let t = .1; while (t < 1.6 && placeOver(d, p.x + s * t, p.y) === null) t += .05; return t - .12; }; if (Math.max(go(1), go(-1)) < .6 && Math.max(fore(1), fore(-1)) < 1.4) why.push('a passage'); }
    if (why.length) { AT_ODDS.push({d, id: p.id, x: p.x, y: p.y, room: R?.id ?? 'passage', why: why.join(' and ')}); continue; }
    out.push({...p, R});
  }
  return out;
}
function pillar(g, d, p) {
  const z0 = deckZ(d, p.x) + .004, G = over(d, p.x - .05, p.x + .05).girders.find(g => Math.abs(g.y - p.y) < .2), z1 = G ? G.foot(p.x) : headAt(d, p.x), r = (p.size?.d ?? .145) / 2;
  g.mat('deckhead'); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [p.x, p.y, 0], flip: false}, () => g.turn([[.13, z0], [.13, z0 + .014], [r, z0 + .03], [r, (z0 + z1) / 2], [r, z1 - .03], [.13, z1 - .014], [.13, z1]], 10));
}

export default function ceilings(s) {
  laid = lays(s.covings);
  const piles = new Map(), to = (d, kind, x, draw) => { const k = `${d}/${kind}-${Math.max(0, Math.floor(x / LONG))}`; if (!piles.has(k)) piles.set(k, []); piles.get(k).push(draw); };
  for (const d of ROOMS) {
    const deck = above(d), all = beamsOver(d), B = all.filter(b => ours(d, b.R, b.x + b.k * .045, (b.y0 + b.y1) / 2));
    for (const b of B) {
      if (b.shows === 'bare') { to(d, classOf(b.R, d, b.x), b.x, g => bareBeam(g, b)); for (const w of besideWall(d, b)) to(d, classOf(b.R, d, b.x), b.x, g => { g.mat('deckhead'); strip(g, [w.x0, w.y0, b.foot + .006], [w.x0, w.y1, b.foot + .006], [w.x1 - w.x0, 0, 0], DOWN); }); }
      else if (b.shows === 'cased') to(d, 'cased', b.x, g => { g.mat('firstCeiling'); const c = b.x + b.k * .0445, half = .0445 + CASE; const from = b.ends.map((end, i) => end ? toCove(b.R, d, b.x, i ? b.y1 : b.y0, i ? -1 : 1) ?? .15 + .086 : out(b.R, d, [b.x, i ? b.y1 : b.y0], [b.x, (b.y0 + b.y1) / 2])); cased(g, outline(half, b.top - .07 - b.foot + CASE), cut(b.y0, b.y1, from).map(y => [c, y, b.top - .07]), [1, 0], [b.lo, b.hi], b.ends, from); });
    }
    for (const q of girdersOver(d)) { const m = (q.x0 + q.x1) / 2; if (!ours(d, q.R, m, q.y)) continue;
      if (q.shows === 'bare') to(d, classOf(q.R, d, m), m, g => bareGirder(g, q, all, d));
      else if (q.shows === 'cased') to(d, 'cased', m, g => { g.mat('firstCeiling'); const X = cut(q.x0, q.x1), T = X.map(x => headAt(d, x) - .07), D = Math.max(...X.map((x, i) => T[i] - q.foot(x))) + CASE; cased(g, outline(q.half + CASE, D), X.map((x, i) => [x, q.y, T[i]]), [0, 1], [q.lo, q.hi], [false, false], [q.x0, q.x1].map(x => out(q.R, d, [x, q.y], [m, q.y]))); }); }
    // Laps of the plating, in the bays between the beams of a bare place.
    const by = new Map(); for (const b of B) if (b.shows === 'bare') { if (!by.has(b.x)) by.set(b.x, []); by.get(b.x).push(b); }
    const X = over(d, -20, 290).beams.map(b => b.x).sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > .05);
    const allItems = items(), deckCuts = plan.cuts.filter(c => c.deck === deck);
    for (let i = 1; i < X.length; i++) { const [p, q] = [X[i - 1], X[i]]; if (q - p > 1.6) continue; const a = p + (facing(p, deck) > 0 ? .089 : .075), b = q - (facing(q, deck) < 0 ? .089 : .075), m = (a + b) / 2;
      for (const y of new Set(proudStrakes(allItems, deck, m).flatMap(t => t.edges).map(v => Math.round(v * 1000) / 1000))) { const R = placeOver(d, m, y); if (!ours(d, R, m, y) || showsAt(d, R, m, y) !== 'bare' || [[a, 0], [b, 0], [m, .1], [m, -.1]].some(([u, v]) => placeOver(d, u, y + v) !== R) || deckCuts.some(c => m > c.a && m < c.b && y > c.lo && y < c.hi && inside(c.outline, m, y))) continue;
        // A lap that comes to an opening ends there: only the middle of the bay was asked, and .3 of it hung in the air over a stair (notes 168, 169).
        let [u, v] = [a, b]; for (const c of deckCuts) if (c.lo < y + .06 && c.hi > y - .06 && c.a < v && c.b > u) { if (m >= c.b) u = Math.max(u, c.b + .01); else if (m <= c.a) v = Math.min(v, c.a - .01); else v = u; } if (v - u < .1) continue;
        to(d, classOf(R, d, m), m, g => { g.mat('rivetsSteel'); strip(g, [u, y - .06, headAt(d, u) - .009], [v, y - .06, headAt(d, v) - .009], [0, .12, 0], DOWN, {row: 1.9, rows: 2}); }); } }
    for (const f of panels(d)) { const m = (f.a + f.b) / 2, y = (f.at[0][0] + f.at[0][1]) / 2; if (ours(d, f.R, m, y)) to(d, f.shows === 'bare' ? classOf(f.R, d, m) : f.shows === 'flat' && !f.R ? 'lining' : f.shows, m, g => field(g, d, f)); }
    if (everyWay(d)) for (const t of trunksOver(d).map(t => fitted(d, t)).filter(t => t.u1 - t.u0 > .05) /* one of no breadth hides nothing; its two mouldings alone hung before the oak of the purser's office (note 180) */) { const m = (t.a + t.b) / 2; to(d, 'lining', t.along === 'x' ? m : (t.u0 + t.u1) / 2, g => trunk(g, d, t)); }
    for (const p of pillarsIn(d)) to(d, classOf(p.R, d, p.x), p.x, g => pillar(g, d, p));
  }
  s.part({id: 'ceilings', name: 'Steel and ceilings over plain rooms', parent: 'hull', material: 'deckhead', evidence: `${RMG}; ${FIGS}`, status: 'sister', ship: 'Olympic'});
  for (const [key, list] of piles) { const [d, rest] = key.split('/'), [kind, n] = rest.split('-'), A = ABOUT[kind]; s.part({...A, id: 'ceilings/' + key, name: `${A.name}, ${d.length === 1 ? 'deck ' + d : d}, ${n * LONG} to ${(+n + 1) * LONG} m`, parent: 'ceilings', region: 'cabins-' + d}, g => { for (const f of list) f(g); }); }
  openingFrames(s);
}

const SHOWN = {'e-forward-staff-unnumbered-six-berth-room': 'Crew berths, E deck', 'f-third-no3-room-04': 'Third-class cabin, F deck', 'g-vegetables': 'Vegetable store, G deck', 'cabin-c-86': 'First-class stateroom C-86'};
export const views = Object.fromEntries(Object.entries(SHOWN).filter(([id]) => { try { return roomOf(id); } catch { return false; } }).map(([id, name]) => { const v = eyeFor(id); return ['steel-' + id, {...v, target: [v.target[0], v.target[1], v.eye[2] + .35], name: 'Overhead: ' + name, group: 'Ceilings'}]; }));
