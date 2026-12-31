// Ways for thin cables in the hollows of the partitions. Used by cabin-wires-runs.mjs.
//
// A partition is .10 thick and hollow by .062 (ship/section.mjs), so a cable up to .06 lies in
// it. Every partition of a deck is a line on the plan with a net of cells on it: COL along, ROW
// up. In each cell stands how far it is to the nearest thing in the way: a door, a beam or
// pillar, or a run of any service that goes through or up in the wall (ship/networks.mjs).
//
// Not used: the ship's side, bulkheads and casings, which are steel. A fitting on such a wall
// has a line on the face of the lining instead, as the narrow casings of Figs 109 and 111
// (Olympic). Over passages lie short lines between two beams, from one wall to the other.
//
// A way turns with a bend; `lead` is the straight length a bend takes from either side.
import {plan, deckZ, deckHalf, headAt, roomAt, half, stripsAt} from '../../ship/plan.mjs';
import {FRAMES} from '../../ship/steel.mjs';
import {gap} from './steel-cross.mjs';
import {bitsOf} from './runs-clash.mjs';
import {footOver} from '../../ship/overhead.mjs';
import {finishedAt} from '../../ship/finished.mjs';
import {CLEAR, FRIEZE, panelAt, under as leans} from '../../ship/frieze.mjs';
import {CLOSED, closedAt} from './casings-closed.mjs';

export const COL = .06, ROW = .03, AIR = .002;
const WAY = /passage|corridor|companion|lobby|landing|entrance|hall\b/i; // rooms of the plan that are ways
const NEAR = .012, ALONG = .001, hyp = Math.hypot;
export const ORDER = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'];

export function lanes(decks, trays = []) {
  const lines = [], grid = new Map(), footAt = (d, x) => d === 'boat' ? headAt(d, x) - deckZ(d, x) : footOver(d, x); let cells = 0; // over the boat deck lies no other
  const G = v => Math.floor(v / 2), put = i => { const l = lines[i], n = Math.ceil(l.L / 1) + 1; for (let k = 0; k <= n; k++) { const x = l.a[0] + l.e[0] * l.L * k / n, y = l.a[1] + l.e[1] * l.L * k / n, q = l.d + G(x) + '/' + G(y), s = grid.get(q) ?? grid.set(q, new Set()).get(q); s.add(i); } };
  const add = (d, a, b, more = {}) => {
    const L = hyp(b[0] - a[0], b[1] - a[1]); if (L < .05) return null; const e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = Math.max(1, Math.round(L / COL)), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const H = headAt(d, m[0]) - deckZ(d, m[0]), rows = Math.floor(H / ROW), l = {i: lines.length, d, a, b, e, L, n, rows, H, at: cells, arms: [], ...more}; cells += n * rows; lines.push(l); put(l.i); return l;
  };
  // --- the partitions -----------------------------------------------------------------
  const steelWalls = [...plan.bulkheads.filter(b => /^(Bulkhead|Sill)/.test(b.id)).map(b => ({...b, d: null}))], casings = plan.cuts.filter(c => c.outline).map(c => ({deck: c.deck, ring: c.outline}));
  const onLine = (p, a, b, tol) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy); if (l < 1e-6) return false; const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l; return t > -.05 && t < l + .05 && Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / l < tol; };
  const steel = (d, p, q) => {
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], z = deckZ(d, m[0]) + 1;
    if (Math.abs(q[0] - p[0]) > .5 * hyp(q[0] - p[0], q[1] - p[1]) && Math.abs(m[1]) > Math.min(half(m[0], z), deckHalf(d, m[0])) - .7) return true;
    if (steelWalls.some(w => z > Math.min(w.z0, w.z1) && z < Math.max(w.h0, w.h1) && onLine(p, w.a, w.b, .12) && onLine(q, w.a, w.b, .12))) return true;
    return casings.some(c => c.deck === d && c.ring.some((u, i) => { const v = c.ring[(i + 1) % c.ring.length]; return onLine(p, u, v, .06) && onLine(q, u, v, .06); }));
  };
  for (const d of decks) {
    const h = plan.houses[d]; if (!h) continue; const by = new Map(), holes = [], glazed = [];
    for (const w of h.walls) {
      const {p, q} = w, l = hyp(q[0] - p[0], q[1] - p[1]); if (l < 1e-4) continue;
      if (w.opening) { if (w.opening.type === 'window') glazed.push([p, q]); else holes.push({p, q, lo: w.opening.sill ?? 0, hi: (w.opening.sill ?? 0) + (w.opening.height ?? 2.02)}); }
      if (steel(d, p, q)) continue;
      let e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; if (e[0] < -1e-6 || Math.abs(e[0]) < 1e-6 && e[1] < 0) e = [-e[0], -e[1]];
      const off = p[0] * e[1] - p[1] * e[0], key = [Math.round(Math.atan2(e[1], e[0]) / .004), Math.round(off / .02)], s = v => v[0] * e[0] + v[1] * e[1];
      let g = null; for (const da of [0, 1, -1]) for (const o of [0, 1, -1]) g ??= by.get(`${key[0] + da}/${key[1] + o}`); g ??= by.set(key.join('/'), {e, off, parts: []}).get(key.join('/'));
      g.parts.push([Math.min(s(p), s(q)), Math.max(s(p), s(q))]);
    }
    for (const {e, off, parts} of by.values()) {
      parts.sort((a, b) => a[0] - b[0]); const P = s => [e[0] * s + e[1] * off, e[1] * s - e[0] * off]; let [a, b] = parts[0]; const end = () => add(d, P(a), P(b), {kind: 'wall'});
      for (const [u, v] of parts.slice(1)) { if (u > b + NEAR) { end(); [a, b] = [u, v]; } else b = Math.max(b, v); } end();
    }
    for (const l of lines) if (l.d === d) { l.holes = holes.filter(o => onLine(o.p, l.a, l.b, .03) && onLine(o.q, l.a, l.b, .03)); if (glazed.some(o => onLine(o[0], l.a, l.b, .03) && onLine(o[1], l.a, l.b, .03))) l.kind = 'outside'; }
    // From wall to wall over a passage, in the spaces between beams; or close under them, where a
    // girder lies over the wall.
    const long = lines.filter(l => l.d === d && l.kind === 'wall' && Math.abs(l.e[0]) > .999 && l.L > .7), ways = new Map(); let n = 0;
    for (let i = 1; i < FRAMES.length; i++) { const x =(FRAMES[i - 1].x + FRAMES[i].x) / 2, here = long.filter(l => x > Math.min(l.a[0], l.b[0]) + .13 && x < Math.max(l.a[0], l.b[0]) - .13).map(l => ({l, y: l.a[1] + l.e[1] / l.e[0] * (x - l.a[0])})).sort((p, q) => p.y - q.y);
      for (let k = 1; k < here.length; k++) { const p = here[k - 1], q = here[k], w = q.y - p.y; if (w < .5 || w > 4) continue; const r = [.3, .5, .7].map(t => roomAt(d, x, p.y + w * t)); if (r.some(v => v && !WAY.test(v.purpose + v.name))) continue; const foot = footAt(d, x), o = add(d, [x, p.y], [x, q.y], {kind: 'over', foot, holes: []}), key = p.l.i + '/' + q.l.i, list = ways.get(key) ?? ways.set(key, [[]]).get(key), last = list.at(-1).at(-1); if (last && (x - last.x > 1.3 || Math.abs(foot - last.foot) > .02)) list.push([]); list.at(-1).push({x, y0: p.y, y1: q.y, foot, o}); n++; } }
    // Along the passage close under the beams, beside the trays of the other cables: two lanes by each wall.
    for (const list of ways.values()) for (const c of list) { const a = c[0], b = c.at(-1); if (b.x - a.x < 1.5) continue; const lined = c.some(q => finishedAt(d, q.x, (q.y0 + q.y1) / 2)); for (const [side, off] of [[0, .15], [0, .22], [1, .15], [1, .22], ...lined ? [[0, .09], [1, .09]] : []]) { if (Math.min(...c.map(q => q.y1 - q.y0)) < .6) continue; const y = q => side ? q.y1 - off : q.y0 + off, t = add(d, [a.x - .1, y(a)], [b.x + .1, y(b)], {kind: 'tray', foot: a.foot, off: off - .05, holes: []}); t.cross = c.map(q => q.o); } }
    // And fore and aft over a passage that goes across, close under the beams.
    const cross = lines.filter(l => l.d === d && l.kind === 'wall' && Math.abs(l.e[1]) > .999 && l.L > .5);
    for (const p of cross) for (let s = .25; s < p.L - .2; s += Math.max(.5, (p.L - .5) / Math.ceil(p.L / 1.5))) { const x = p.a[0], y = p.a[1] + p.e[1] * s, q = cross.filter(l => l.a[0] > x + .4 && l.a[0] < x + 4 && y > Math.min(l.a[1], l.b[1]) + .15 && y < Math.max(l.a[1], l.b[1]) - .15).sort((u, v) => u.a[0] - v.a[0])[0]; if (!q) continue; const w = q.a[0] - x, r = [.2, .5, .8].map(t => roomAt(d, x + w * t, y)); if (r.some(v => v && !WAY.test(v.purpose + v.name))) continue; add(d, [x, y], [q.a[0], y], {kind: 'under', foot: footAt(d, x + w / 2), holes: []}); }
  }
  // Beside the trays that carry the feeders of the lights through the ship, two lanes on each hand, as
  // high as the tray: they go on where no partition does, over halls and public rooms.
  const under = p => ORDER.filter(d => stripsAt(d, p[0]).length && deckZ(d, p[0]) < p[2] - .5).at(-1);
  for (const t of trays) {
    const legs = []; let last = null; const w2 = t.size[0] / 2;
    for (let i = 1; i < t.path.length; i++) { const a = t.path[i - 1], b = t.path[i], L = hyp(b[0] - a[0], b[1] - a[1]), d = under(a), h = [a, b].map(p => d ? p[2] - deckZ(d, p[0]) : 0); if (L < .02 || !d || !decks.includes(d) || h[0] < 1.6 || h[1] < 1.6) { last = null; continue; }
      const e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; if (last && last.d === d && last.e[0] * e[0] + last.e[1] * e[1] > .99999) { last.b = b; last.h.push(...h); continue; } legs.push(last = {d, a, b, e, h}); }
    for (const g of legs) for (const side of [1, -1]) for (const off of [w2 + .028, w2 + .062]) { const n = [-g.e[1] * side * off, g.e[0] * side * off], more = off + .3; add(g.d, [g.a[0] + n[0] - g.e[0] * more, g.a[1] + n[1] - g.e[1] * more], [g.b[0] + n[0] + g.e[0] * more, g.b[1] + n[1] + g.e[1] * more], {kind: 'beside', holes: [], low: Math.min(...g.h) - .06, high: Math.max(...g.h) + .06, tray: [Math.min(...g.h) - .06, Math.max(...g.h) + .06]}); }
  }
  // A strip on the face of a lining: b is an edge of `shape`, .010 the middle of the wire from it.
  const strip = (R, b) => { const P = b.at(0, 0, .010), Q = b.at(b.l, 0, .010), e = [(Q[0] - P[0]) / b.l, (Q[1] - P[1]) / b.l]; return add(R.r.d, [P[0] - e[0] * .06, P[1] - e[1] * .06], [Q[0] + e[0] * .06, Q[1] + e[1] * .06], {kind: 'face', room: R.id, holes: b.holes.map(h => { const p = b.at(h.a, 0, .01), q = b.at(h.b, 0, .01); return {p, q, lo: h.lo - .03, hi: h.hi + .03}; })}); };
  const near = (d, x0, y0, x1, y1) => { const s = new Set(); for (let i = G(x0 - .1); i <= G(x1 + .1); i++) for (let j = G(y0 - .1); j <= G(y1 + .1); j++) for (const k of grid.get(d + i + '/' + j) ?? []) s.add(k); return [...s].map(i => lines[i]); };
  const sOf = (l, p) => (p[0] - l.a[0]) * l.e[0] + (p[1] - l.a[1]) * l.e[1], offOf = (l, p) => Math.abs((p[0] - l.a[0]) * l.e[1] - (p[1] - l.a[1]) * l.e[0]);
  // `edge`: the same halfway to the next cell along, for the web of a beam is thin enough to stand between two.
  let clear = null, edge = null, dear = null, deep = null; const LAST = 8;
  const S = (l, j) => (j + .5) * l.L / l.n, Z = k => (k + .5) * ROW;
  const point = c => { const l = lineOf(c), j = Math.floor((c - l.at) / l.rows), k = (c - l.at) % l.rows, s = S(l, j), x = l.a[0] + l.e[0] * s, y = l.a[1] + l.e[1] * s; return [x, y, deckZ(l.d, x) + Z(k)]; };
  const lineOf = c => { let a = 0, b = lines.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (lines[m].at <= c) a = m; else b = m - 1; } return lines[a]; };
  const cellAt = (l, s, h) => l.at + Math.max(0, Math.min(l.n - 1, Math.floor(s / l.L * l.n))) * l.rows + Math.max(0, Math.min(l.rows - 1, Math.floor(h / ROW)));

  // --- what is in the way ------------------------------------------------------------------
  // A piece {a, b, r}, a box or a triangle, as in steel-cross.mjs.
  const from = (p, S) => { if (S.X) { let s = 0; for (let i = 0; i < 3; i++) { const v = Math.abs((p[0] - S.o[0]) * S.X[i][0] + (p[1] - S.o[1]) * S.X[i][1] + (p[2] - S.o[2]) * S.X[i][2]) - S.half[i]; if (v > 0) s += v * v; } return Math.sqrt(s); } if (S.tri) return gap(p, p, S).off; const d = [S.b[0] - S.a[0], S.b[1] - S.a[1], S.b[2] - S.a[2]], t = Math.max(0, Math.min(1, ((p[0] - S.a[0]) * d[0] + (p[1] - S.a[1]) * d[1] + (p[2] - S.a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1))); return hyp(p[0] - S.a[0] - d[0] * t, p[1] - S.a[1] - d[1] * t, p[2] - S.a[2] - d[2] * t) - S.r; };
  const REACH = .05;
  function stamp(B) {
    for (const d of decks) { const x = Math.max(0, Math.min(265, (B.lo[0] + B.hi[0]) / 2)); if (!stripsAt(d, x).length) continue; const z0 = deckZ(d, x); if (B.hi[2] < z0 - .3 || B.lo[2] > headAt(d, x) + .3) continue;
      for (const l of near(d, B.lo[0], B.lo[1], B.hi[0], B.hi[1])) {
        // The stretch of the line within reach of the box round the piece.
        let s0 = 0, s1 = l.L; for (const k of [0, 1]) { const lo = B.lo[k] - REACH - l.a[k], hi = B.hi[k] + REACH - l.a[k]; if (Math.abs(l.e[k]) < 1e-6) { if (lo > 0 || hi < 0) s1 = -1; } else { const u = lo / l.e[k], v = hi / l.e[k]; s0 = Math.max(s0, Math.min(u, v)); s1 = Math.min(s1, Math.max(u, v)); } } if (s1 <= s0) continue;
        for (let j = Math.max(0, Math.floor(s0 / l.L * l.n)); j <= Math.min(l.n - 1, Math.floor(s1 / l.L * l.n)); j++) { const s = S(l, j), X = l.a[0] + l.e[0] * s, Y = l.a[1] + l.e[1] * s, f = deckZ(l.d, X); for (let k = Math.max(0, Math.floor((B.lo[2] - REACH - f) / ROW)); k <= Math.min(l.rows - 1, Math.floor((B.hi[2] + REACH - f) / ROW)); k++) { const c = l.at + j * l.rows + k, v = from([X, Y, f + Z(k)], B); if (v < clear[c]) clear[c] = v; const u = l.L / l.n / 2, e = from([X + l.e[0] * u, Y + l.e[1] * u, f + Z(k)], B); if (e < edge[c]) edge[c] = e; } }
      } }
  }
  const stampRun = w => { for (const B of bitsOf(w)) stamp(B); };
  function ready() {
    clear = new Float32Array(cells).fill(REACH); edge = new Float32Array(cells).fill(REACH); columns = 0; for (const l of lines) { l.col = columns; columns += l.n; } dear = new Float32Array(columns).fill(1); deep = new Float32Array(columns);
    for (const l of lines) {
      for (const o of l.holes ?? []) { const s = [sOf(l, o.p), sOf(l, o.q)], s0 = Math.min(...s) - .06, s1 = Math.max(...s) + .06; for (let j = 0; j < l.n; j++) { const v = S(l, j); if (v < s0 || v > s1) continue; for (let k = 0; k < l.rows; k++) if (Z(k) > o.lo - .06 && Z(k) < o.hi + .07) clear[l.at + j * l.rows + k] = -1; } }
      // In sight in a finished place a lane costs more, and one beside a tray goes up close under the beams, where a
      // casing takes it (trades/cabin-wires.mjs). Inside the casings of engines, turbine and boilers there is no lane.
      const open = ['tray', 'over', 'under', 'beside'].includes(l.kind), high = new Uint8Array(l.n);
      if (open || CLOSED.some(c => c.deck === l.d)) for (let j = 0; j < l.n; j++) { const s = S(l, j), x = l.a[0] + l.e[0] * s, y = l.a[1] + l.e[1] * s; if (closedAt([x, y, deckZ(l.d, x) + 1])) { clear.fill(-1, l.at + j * l.rows, l.at + (j + 1) * l.rows); continue; } if (!open || !finishedAt(l.d, x, y)) continue;
        // Out of sight there: behind the frieze at each wall, or above the panel (ship/frieze.mjs). A lane along the middle is the last resort.
        if (l.kind === 'tray' || l.kind === 'over') { high[j] = 1; const foot = footAt(l.d, x), top = panelAt(l.d, x, y) ?? foot, u = l.off ?? Math.min(s, l.L - s) - .05, side = u < FRIEZE.deep - .012; for (let k = 0; k < l.rows; k++) { const h = Z(k); if (!(h > top + .018 && l.kind === 'over') && !(side && h > foot - leans(u) + CLEAR && h < foot - .010)) clear[l.at + j * l.rows + k] = -1; } continue; }
        dear[l.col + j] = LAST;
        if (l.kind === 'beside') { const foot = footAt(l.d, x); high[j] = 1; l.low = Math.min(l.low, foot - .17); l.high = Math.max(l.high, foot - .010); deep[l.col + j] = foot - .17; /* lower only where something is in the way, at more than twice the price */ for (let k = 0; k < l.rows; k++) if (Z(k) < Math.min(l.tray[0], foot - .17) || Z(k) > foot - .010) clear[l.at + j * l.rows + k] = -1; } }
      for (let j = 0; j < l.n; j++) if (!high[j]) for (let k = 0; k < l.rows; k++) { const h = Z(k), no =l.kind === 'under' && (h < l.foot - .042 || h > l.foot - .010) || l.kind === 'over' && h < l.H - .22 && (h < l.foot - .10 || h > l.foot - .010) || l.kind === 'tray' && (h < l.foot - .11 || h > l.foot - .010) || l.kind === 'beside' && (h < l.tray[0] || h > l.tray[1]) || l.kind === 'face' && h > l.H - .27; if (no) clear[l.at + j * l.rows + k] = -1; }
      if (l.kind === 'outside') clear.fill(-1, l.at, l.at + l.n * l.rows);
      // Outboard of the plating's frames nothing lies (ship/systems.mjs).
      if (Math.max(Math.abs(l.a[1]), Math.abs(l.b[1])) > 8) for (let j = 0; j < l.n; j++) { const s = S(l, j), x = l.a[0] + l.e[0] * s, y = Math.abs(l.a[1] + l.e[1] * s); for (let k = 0; k < l.rows; k++) if (y + .014 > half(x, deckZ(l.d, x) + Z(k)) - .12) clear[l.at + j * l.rows + k] = -1; }
    }
    // Corners: where a line ends on another, or two cross.
    for (const l of lines) l.arms = [];
    const up = lines.map((_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; tops = () => { for (const l of lines) for (const a of l.arms) up[top(l.i)] = top(a.to.i); for (const l of lines) l.isle = top(l.i); };
    for (const l of lines) if (l.cross) for (const o of l.cross) { const s = o.a[0] - l.a[0], y = l.a[1] + (l.b[1] - l.a[1]) * s / (l.b[0] - l.a[0]); joint(o, y - o.a[1], l, sOf(l, [o.a[0], y])); }
    // A lane beside a tray meets each wall, bridge or other such lane that it crosses.
    for (const l of lines) if (l.kind === 'beside') for (let k = 0; k <= Math.ceil(l.L / 2); k++) { const s0 = Math.min(l.L, k * 2), p = [l.a[0] + l.e[0] * s0, l.a[1] + l.e[1] * s0]; for (const m of near(l.d, p[0] - 1.1, p[1] - 1.1, p[0] + 1.1, p[1] + 1.1)) { if (m === l || m.kind === 'face' || m.kind === 'outside' || m.kind === 'tray') continue; const x = l.e[0] * m.e[1] - l.e[1] * m.e[0]; if (Math.abs(x) < .1) continue; const dx = m.a[0] - l.a[0], dy = m.a[1] - l.a[1], s = (dx * m.e[1] - dy * m.e[0]) / x, t = (dx * l.e[1] - dy * l.e[0]) / x; if (s < 0 || s > l.L || t < -.01 || t > m.L + .01) continue; joint(l, s, m, t); } }
    for (const l of lines) if (l.kind !== 'tray' && l.kind !== 'beside') for (const [P, s] of [[l.a, 0], [l.b, l.L]]) for (const m of near(l.d, P[0], P[1], P[0], P[1])) { if (m === l || m.kind === 'tray' || m.kind === 'beside' || offOf(m, P) > (l.kind === 'face' || m.kind === 'face' ? .03 : NEAR)) continue; const t = sOf(m, P); if (t < -.03 || t > m.L + .03) continue; if (l.kind === 'face' && m.kind === 'face') continue; joint(l, s, m, t); }
    tops(); // `isle`: walls that hang together have the same number
  }
  // Which cells hang together for a cable of half width r on one deck, with all that lies there now:
  // a pillar in a wall parts it. Gives part(cell), a number or -1, and the size of each part in cells.
  function parts(r, lead = .06) {
    const up = new Int32Array(cells).fill(-1), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, one = (a, b) => { a = top(a); b = top(b); if (a !== b) up[Math.max(a, b)] = Math.min(a, b); }, free = c => clear[c] >= r + AIR;
    for (const l of lines) for (let j = 0; j < l.n; j++) for (let k = 0; k < l.rows; k++) { const c = l.at + j * l.rows + k; if (!free(c)) continue; up[c] = c; if (k && up[c - 1] >= 0) one(c, c - 1); if (j && up[c - l.rows] >= 0 && edge[c - l.rows] >= r + AIR) one(c, c - l.rows); }
    const run = (l, s, way, k) => { const u = l.L / l.n, j0 = Math.max(0, Math.min(l.n - 1, Math.floor(s / u))), n = Math.ceil(2 * lead / u); for (let i = 0; i <= n; i++) { const j = j0 + way * i; if (j < 0 || j >= l.n || !free(l.at + j * l.rows + k)) return -1; } return l.at + (j0 + way * n) * l.rows + k; };
    for (const l of lines) for (const a of l.arms) if (l.i < a.to.i) for (let k = 0; k < Math.min(l.rows, a.to.rows); k += 2) { const p = [-1, 1].map(w => run(l, a.s, w, k)).filter(c => c >= 0), q = [-1, 1].map(w => run(a.to, a.t, w, k)).filter(c => c >= 0); for (const u of p) for (const v of q) one(u, v); }
    const sizes = new Map(); for (let c = 0; c < cells; c++) if (up[c] >= 0) { const t = top(c); up[c] = t; sizes.set(t, (sizes.get(t) ?? 0) + 1); }
    return {of: c => up[c] < 0 ? -1 : top(c), sizes};
  }
  // How far it is to cell `goal` from every upright column of cells, along walls, round corners and
  // (unless `flat`) through decks, with what lies there now. Gives a function of a cell, Infinity
  // where no way is; `search` takes it as `guide`.
  let risers = null;
  const columnOf = c => { const l = lineOf(c); return l.col + Math.floor((c - l.at) / l.rows); };
  function field(goals, r, lead, flat = false, band = 0, shut = null) { // `shut`: columns at which a search came to a stop; no way through the deck or round the corner there
    // A node is one stretch of free rows in a column, four at most: a pipe along the wall parts the
    // lane over it from the lane under it.
    const free = c => clear[c] >= r + AIR && edge[c] >= r + AIR, RUNS = 4, kb = Math.floor(band / ROW), lo = new Int16Array(columns * RUNS).fill(-1), hi = new Int16Array(columns * RUNS), cu = Math.ceil(lead / ROW), at = (l, s) => l.col + Math.max(0, Math.min(l.n - 1, Math.floor(s / l.L * l.n)));
    for (const l of lines) for (let j = 0; j < l.n; j++) { const c0 = l.at + j * l.rows, q = (l.col + j) * RUNS; if (shut?.dead?.has(l.col + j)) continue; for (let k = Math.max(kb, l.low ? Math.floor(l.low / ROW) : 0), top = l.high ? Math.min(l.rows, Math.ceil(l.high / ROW) + 1) : l.rows, i = -1, on = false; k < top; k++) { const f = free(c0 + k); if (f && !on) { if (++i >= RUNS) break; lo[q + i] = k; } if (f) hi[q + i] = k; on = f; } }
    const node = (col, k) => { const q = col * RUNS; for (let i = 0; i < RUNS && lo[q + i] >= 0; i++) if (k <= hi[q + i]) return k >= lo[q + i] || !i ? q + i : k - hi[q + i - 1] < lo[q + i] - k ? q + i - 1 : q + i; let i = RUNS - 1; while (i >= 0 && lo[q + i] < 0) i--; return i < 0 ? -1 : q + i; };
    if (!flat && !risers) { risers = []; for (const l of lines) { const next = ORDER[ORDER.indexOf(l.d) + 1]; if (l.kind !== 'wall' || !decks.includes(next)) continue; for (let j = 0; j < l.n; j++) { const s = S(l, j), q = [l.a[0] + l.e[0] * s, l.a[1] + l.e[1] * s]; for (const m of near(next, q[0], q[1], q[0], q[1])) { if (m.kind !== 'wall' || offOf(m, q) > .015) continue; const t = sOf(m, q); if (t < .04 || t > m.L - .04) continue; risers.push([l, j, m, Math.min(m.n - 1, Math.floor(t / m.L * m.n))]); } } } }
    const link = new Map(), tie = (a, b, w) => { (link.get(a) ?? link.set(a, []).get(a)).push(b, w); (link.get(b) ?? link.set(b, []).get(b)).push(a, w); };
    // Round a corner: on one height there must be room for the bend on both walls.
    const side = (l, s, k) => { const j0 = at(l, s) - l.col, n = Math.ceil(2 * lead / (l.L / l.n)) - 1; for (const way of [-1, 1]) { let good = true; for (let i = 0; good && i <= n; i++) { const j = j0 + way * i; good = j >= 0 && j < l.n && free(l.at + j * l.rows + k); } if (good) return true; } return false; };
    const barred = (l, s) => { if (!shut) return false; const c = at(l, s); for (let i = -2; i <= 2; i++) if (shut.has(c + i)) return true; return false; };
    for (const l of lines) for (const a of l.arms) if (l.i < a.to.i && !(shut && (barred(l, a.s) || barred(a.to, a.t)))) for (let k = Math.floor(band / ROW); k < Math.min(l.rows, a.to.rows); k++) if (side(l, a.s, k) && side(a.to, a.t, k)) { const p = node(at(l, a.s), k), q = node(at(a.to, a.t), k); if (!link.get(p)?.includes(q)) tie(p, q, .3); }
    // Through a deck: free up to it, and over it at least the bend, or as high as `band`.
    if (!flat) for (const [l, j, m, i] of risers) { const u = l.at + j * l.rows, v = m.at + i * m.rows; let good = !shut?.has(l.col + j); for (let k = l.rows - 3 - 3 * cu; good && k < l.rows; k++) good = free(u + k); for (let k = 0; good && k <= Math.max(3 * cu + 2, band / ROW + 2 * cu); k++) good = free(v + k); if (good) tie(node(l.col + j, l.rows - 1), node(m.col + i, kb), 2.9); }
    const D = new Float64Array(columns * RUNS).fill(Infinity), heap = []; const push = (g, c) => { if (g >= D[c]) return; D[c] = g; let k = heap.length; heap.push([g, c]); while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= g) break; heap[k] = heap[p]; k = p; } heap[k] = [g, c]; };
    const ends = new Uint8Array(columns); for (const l of lines) { ends[l.col] |= 1; ends[l.col + l.n - 1] |= 2; } const wide = new Float32Array(columns); for (const l of lines) wide.fill(l.L / l.n, l.col, l.col + l.n);
    for (const c of goals) { const l = lineOf(c), q = node(l.col + Math.floor((c - l.at) / l.rows), (c - l.at) % l.rows); if (q >= 0) push(0, q); }
    while (heap.length) { const top = heap[0], v = heap.pop(); if (heap.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= v[0]) break; heap[k] = heap[c]; k = c; } heap[k] = v; }
      const [g, q] = top; if (g > D[q]) continue; const c = q >> 2; for (const d of [-1, 1]) if (!(ends[c] & (d < 0 ? 1 : 2))) for (let i = (c + d) * RUNS; i < (c + d + 1) * RUNS && lo[i] >= 0; i++) if (lo[i] <= hi[q] && hi[i] >= lo[q]) push(g + wide[c] * dear[c] * (Math.min(hi[i], hi[q]) * ROW > 2 ? 1 : 2), i);
      const w = link.get(q); if (w) for (let i = 0; i < w.length; i += 2) push(g + w[i + 1], w[i]); }
    return (c, l = lineOf(c)) => { const q = node(l.col + Math.floor((c - l.at) / l.rows), (c - l.at) % l.rows); return q < 0 ? Infinity : D[q]; };
  }
  let columns = 0; const stuck = {v: 0, c: 0};
  let tops = null;
  const joint = (l, s, m, t) => { const cos = Math.abs(l.e[0] * m.e[0] + l.e[1] * m.e[1]); if (cos > .9998) return; if (l.arms.some(a => a.to === m && Math.abs(a.s - s) < .02)) return; l.arms.push({s, to: m, t}); m.arms.push({s: t, to: l, t: s}); };

  // --- the search ------------------------------------------------------------------------------
  // From cell `start` to the nearest cell for which goal(c, dir) is true. `r`: half of the cable,
  // `lead`: what a bend takes. Gives the corners, first to last, as cells and points.
  let size = 1 << 23, keys = new Int32Array(size).fill(-1), dist = new Float64Array(size), prev = new Int32Array(size), used = [];
  const slot = k => { let i = Math.imul(k, 0x9E3779B1) >>> 9 & (size - 1); while (keys[i] !== -1 && keys[i] !== k) i = (i + 1) & (size - 1); return i; };
  function search(start, goal, {r, lead, aim = null, about = 0, greed = .98, most = 3e6, free = null, dirs = [0, 1, 2, 3], band = 0, home = [], flat = false, guide = null, first = 1, tail = null}) { // `first`: 2 where a bend lies at the start too; `tail`: the goals at which one lies at the end; under `band` it goes level only on the lines `home`; `flat`: stays on its deck
    for (const i of used) keys[i] = -1; used = [];
    const heap = []; const push = (f, i) => { let k = heap.length; heap.push([f, i]); while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= f) break; heap[k] = heap[p]; k = p; } heap[k] = [f, i]; }, pop = () => { const top = heap[0], v = heap.pop(); if (heap.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= v[0]) break; heap[k] = heap[c]; k = c; } heap[k] = v; } return top; };
    const h = guide ? c => greed * guide(c) : aim ? c => { const p = point(c); return greed * Math.max(0, hyp(p[0] - aim[0], p[1] - aim[1], p[2] - aim[2]) - about); } : () => 0;
    const ok = c => clear[c] >= r + AIR || free?.(c), by = (q, dir, rows) => dir > 1 || edge[dir ? q : q - rows] >= r + AIR; // `by`: from the last cell to q
    const cu = Math.ceil(lead / ROW), see = (c, dir, g, from) => { if (guide && guide(c) === Infinity) return; const key = c * 4 + dir, i = slot(key); if (keys[i] === -1) { if (used.length > size * .7) return; keys[i] = key; used.push(i); dist[i] = Infinity; } if (g < dist[i] - 1e-9) { dist[i] = g; prev[i] = from; push(g + h(c), i); } };
    const closed = new Set(); let end = -1, n = 0; stuck.v = Infinity; stuck.c = start; stuck.full = false;
    // `steps` cells along; a goal on the way counts once the bend is behind.
    const go = (l, c, dir, steps, bendAt, g, from) => {
      const j = Math.floor((c - l.at) / l.rows), k = (c - l.at) % l.rows, du = l.L / l.n; if (dir < 2 && Z(k) < band && !home.includes(l.i)) return; let q = c, G = g;
      for (let i = 1; i <= steps; i++) {
        if (dir === 0 && j + i >= l.n || dir === 1 && j - i < 0 || dir === 2 && k + i >= l.rows || dir === 3 && k - i < 0) return;
        q = dir === 0 ? q + l.rows : dir === 1 ? q - l.rows : dir === 2 ? q + 1 : q - 1; const hit = goal(q, dir);
        const high = Z((q - l.at) % l.rows), w = dir > 1 ? 1 : high < .06 || high > l.H - .04 ? 40 : l.kind === 'face' ? high > l.H - .45 || high < .14 ? 2.5 : 9 : high > 2.08 ? 1 : 2.4; const col = l.col + Math.floor((q - l.at) / l.rows); G += (dir > 1 ? ROW : du * dear[col] * (high < deep[col] ? 2.2 : 1)) * w;
        if (hit) { if (i < bendAt * (tail?.(q) ? 2 : 1)) return; see(q, dir, G, from); return; } if (!ok(q) || !by(q, dir, l.rows)) return;
      } see(q, dir, G, from);
    };
    { const l = lineOf(start); if (goal(start, -1)) return null; for (const dir of dirs) go(l, start, dir, first * (dir > 1 ? cu : Math.ceil(lead / (l.L / l.n))), 1, 0, -1); }
    while (heap.length && n < most) {
      const [, i] = pop(), key = keys[i]; if (closed.has(i)) continue; closed.add(i); n++; const c = key >> 2, dir = key & 3, g = dist[i]; if (guide) { const v = guide(c); if (v < stuck.v) { stuck.v = v; stuck.c = c; } } if (goal(c, dir)) { end = i; break; }
      const l = lineOf(c), cs = Math.ceil(lead / (l.L / l.n)); go(l, c, dir, 1, 0, g, i);
      // Up or down through a deck, where a wall of the next one stands over this one.
      if (!flat && dir > 1 && l.kind === 'wall') { const j = Math.floor((c - l.at) / l.rows), k = (c - l.at) % l.rows, up = dir === 2, near0 = up ? l.rows - 1 - k : k; if (near0 >= cu && near0 <= cu + 6) { const q = point(c), next = ORDER[ORDER.indexOf(l.d) + (up ? 1 : -1)]; let fine = true; for (let v = 1; v <= near0; v++) if (!ok(c + (up ? v : -v))) { fine = false; break; }
        if (fine && decks.includes(next)) for (const m of near(next, q[0], q[1], q[0], q[1])) { if (m.kind !== 'wall' || offOf(m, q) > .015) continue; const s = sOf(m, q); if (s < .04 || s > m.L - .04) continue; const j1 = Math.min(m.n - 1, Math.floor(s / m.L * m.n)), k1 = up ? 2 * cu : m.rows - 1 - 2 * cu; let good = true; for (let v = up ? 0 : m.rows - 1; up ? v <= k1 : v >= k1; v += up ? 1 : -1) if (!ok(m.at + j1 * m.rows + v)) { good = false; break; } if (good) see(m.at + j1 * m.rows + k1, dir, g + .6 + (near0 + 2 * cu) * ROW, i); } } }
      for (const t of dir > 1 ? [0, 1] : [2, 3]) go(l, c, t, 2 * (t > 1 ? cu : cs), t > 1 ? cu : cs, g + .25, i);
      if (dir < 2) { const j = Math.floor((c - l.at) / l.rows), k = (c - l.at) % l.rows, s = S(l, j);
        for (const a of l.arms) { const away = dir === 0 ? a.s - s : s - a.s; if (away < lead - 1e-6 || away > 3 * lead + .1) continue; let fine = true; for (let v = 1; v <= Math.floor(away / (l.L / l.n)); v++) if (!ok(c + (dir === 0 ? v : -v) * l.rows) || !by(c + (dir === 0 ? v : -v) * l.rows, dir, l.rows) || goal(c + (dir === 0 ? v : -v) * l.rows, dir)) { fine = false; break; } if (!fine) continue; const m = a.to; if (k >= m.rows) continue;
          for (const way of [0, 1]) { const mu = m.L / m.n, t2 = a.t + (way ? -1 : 1) * 2 * lead; if (t2 < 0 || t2 > m.L) continue; const j0 = Math.max(0, Math.min(m.n - 1, Math.floor(a.t / mu))), j1 = Math.max(0, Math.min(m.n - 1, way ? Math.floor(t2 / mu - .5 + 1e-9) : Math.ceil(t2 / mu - .5 - 1e-9))); if (Math.abs(S(m, j1) - a.t) < 2 * lead - 1e-6) continue; let good = true; for (let v = j0; way ? v >= j1 : v <= j1; v += way ? -1 : 1) { const q = m.at + v * m.rows + k; if (!ok(q) || v !== j0 && !by(q, way, m.rows) || goal(q, way)) { good = false; break; } } if (good) see(m.at + j1 * m.rows + k, way, g + .25 + away + Math.abs(S(m, j1) - a.t) * (m.kind === 'over' ? 1.5 : 1), i); } } }
    }
    stuck.full = heap.length > 0; stuck.n = n; if (end < 0) return null; // `stuck`: how near a search came that failed, and whether it only ran out of steps
    // Back along the way: corners where it turns, and the corner of the walls between two lines.
    const chain = []; for (let i = end; i !== -1; i = prev[i]) chain.push(keys[i]); chain.reverse(); const P = [point(start)], C = [start]; let c0 = start, d0 = null, l0 = lineOf(start); const cellsOn = [start];
    const between = (a, b, dir, l) => { const st = dir === 0 ? l.rows : dir === 1 ? -l.rows : dir === 2 ? 1 : -1; for (let q = a; q !== b; q += st) cellsOn.push(q + st); };
    for (const key of chain) { const c = key >> 2, dir = key & 3, l = lineOf(c); if (l.d !== l0.d) { // straight through the deck, the small shift between the two walls taken in it
      const p = point(c0), q = point(c), up = dir === 2; if (d0 !== null && d0 !== dir) { P.push(p); C.push(c0); } P.push([p[0], p[1], up ? deckZ(l0.d, p[0]) + l0.H - .06 : deckZ(l0.d, p[0]) + .06], [q[0], q[1], up ? deckZ(l.d, q[0]) + .06 : deckZ(l.d, q[0]) + l.H - .06]); C.push(-1, -1); } else if (l !== l0) { const p = point(c0), a = l0.arms.filter(a => a.to === l).sort((u, v) => Math.abs(u.t - sOf(l, point(c))) - Math.abs(v.t - sOf(l, point(c))))[0], x = l.a[0] + l.e[0] * a.t, y = l.a[1] + l.e[1] * a.t; P.push([x, y, deckZ(l.d, x) + p[2] - deckZ(l0.d, p[0])]); C.push(-1); const back = dir === 0 ? -1 : 1; for (let q = c, s = Math.abs(S(l, Math.floor((c - l.at) / l.rows)) - a.t); s > 0; s -= l.L / l.n, q += back * l.rows) if (q >= l.at && q < l.at + l.n * l.rows) cellsOn.push(q); } else { if (d0 !== null && dir !== d0) { P.push(point(c0)); C.push(c0); } between(c0, c, dir, l); } c0 = c; d0 = dir; l0 = l; }
    P.push(point(c0)); C.push(c0); return {path: P, corners: C, cells: cellsOn, end: c0, dir: d0, tried: n, cost: dist[end]};
  }
  return {lines, add, strip, ready, parts, stamp, stampRun, search, near, sOf, offOf, point, cellAt, lineOf, Z, S, get clear() { return clear; }, get cells() { return cells; }, field, columnOf, stuck};
}
// A long level run follows the sheer of its deck: corners between, where it would stray.
export function sheer(path, deck, r) {
  const over = p => ORDER.filter(d => stripsAt(d, p[0]).length && deckZ(d, p[0]) < p[2] + .01).at(-1) ?? deck; // a cable that changes decks follows each
  const out = [path[0]]; for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], d = over(a), L = hyp(b[0] - a[0], b[1] - a[1]), ha = a[2] - deckZ(d, a[0]), hb = b[2] - deckZ(d, b[0]); if (L > 2 * r + .5 && Math.abs(ha - hb) < .012) { const n = Math.ceil((L - 2 * r) / 4); let last = a; for (let k = 1; k < n; k++) { const t = (r + (L - 2 * r) * k / n) / L, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = deckZ(d, x) + ha + (hb - ha) * t, on = last[2] + (b[2] - last[2]) * hyp(x - last[0], y - last[1]) / hyp(b[0] - last[0], b[1] - last[1]); if (Math.abs(z - on) > ALONG * 2) { last = [x, y, z]; out.push(last); } } } out.push(b); } return out;
}
