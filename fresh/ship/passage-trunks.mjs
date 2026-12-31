// The boxed trunks under the lining of a first-class passage: where a duct or a row of pipes hangs lower
// than the lining, a casing painted as the ceiling is drawn round it, in one line along the side it is nearest to.
//
// Known: a boxed casing under the deckhead close to the wall of an alleyway of Olympic (Harland & Wolff H1598, a
// working passage). Inferred: that the first class had the same, finished as its ceiling. No photograph shows one.
//
//   trunksOver(d)   [{along: 'x' | 'y', a, b, u0, u1, low, wall: [is u0 at a wall, is u1]}]: from a to b along
//                   the passage, u0 to u1 across it, `low` its underside over the floor
//   lanesOf(d)      the passages as strips: [{along, at, u0, u1}] each STEP long
//   sunk(d)         the runs under the lining: [{id, list, x, y, low, r, m}]
//
// Nothing is typed in: sides, breadth and depth come from the runs in the lists and the walls of the plan.
import {LISTS, listOf} from './networks.mjs';
import {work} from './systems.mjs';
import {deckZ, headAt, stripsAt} from './plan.mjs';
import {passable, placeOver, showsAt} from './bare-steel.mjs';
import {everyWay, linedAt} from './passage-lining.mjs';

export const STEP = .30, AIR = .02, LEAST = 2.12; // the casings of the doors reach to 2.10: a trunk lower than LEAST would cut into them, so such a run is not boxed but told
const REACH = 9, kept = new Map(), once = (k, f) => { if (!kept.has(k)) kept.set(k, f()); return kept.get(k); };
export const isLined = (d, x, y) => stripsAt(d, x).length > 0 && linedAt(d, x, y) !== null && placeOver(d, x, y) === null && passable(d, x, y) && showsAt(d, null, x, y) === 'flat';
// How far the passage goes on from a point, one way.
const far = (d, x, y, i, j) => { let t = 0; while (t < 2.6 && isLined(d, x + i * (t + .05), y + j * (t + .05))) t += .05; return t; };
export function laneAt(d, x, y) {
  if (!isLined(d, x, y)) return null; const E = far(d, x, y, 1, 0), W = far(d, x, y, -1, 0), N = far(d, x, y, 0, 1), S = far(d, x, y, 0, -1);
  return E + W >= N + S ? {along: 'x', u0: y - S, u1: y + N, v: x} : {along: 'y', u0: x - W, u1: x + E, v: y};
}
export const sunk = d => once('s' + d, () => {
  const out = [];
  for (const list of LISTS) for (const e of listOf(list).values()) { if (!e.path || e.inside) continue; let line; try { line = work(e).line; } catch { continue; }
    const s = [e.size].flat(), wide = +(s[0]?.d ?? s[0] ?? .02), deep = +(s[1] ?? wide);
    for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], L = Math.hypot(...a.map((v, k) => b[k] - v)), n = Math.max(1, Math.round(L / .1)); if (Math.abs(b[2] - a[2]) > .7 * L) continue;
      for (let k = 0; k < n; k++) { const p = a.map((v, j) => v + (b[j] - v) * (k + .5) / n); if (!stripsAt(d, p[0]).length) continue; const h = p[2] - deckZ(d, p[0]); if (h < 1.6 || h > headAt(d, p[0]) - deckZ(d, p[0]) + .1) continue;
        const top = linedAt(d, p[0], p[1]); if (top === null || h - deep / 2 > top - .01 || !isLined(d, p[0], p[1])) continue;
        out.push({id: e.id, list, x: p[0], y: p[1], z: p[2], low: h - deep / 2, top, r: wide / 2, dir: Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? 'x' : 'y', m: L / n}); } } }
  return out;
});
// Does a trunk stand where a lamp would hang? r: half the breadth of its bowl, with air round it.
// Not so under one that goes from wall to wall: that is the ceiling there, and the lamp hangs from it.
const within = (t, x, y, r) => { const [v, u] = t.along === 'x' ? [x, y] : [y, x]; return v > t.a - r && v < t.b + r && u > t.u0 - r && u < t.u1 + r; };
export const boxedAt = (d, x, y, r = .16) => everyWay(d) && trunksOver(d).some(t => t.whole ? within(t, x, y, r) && !within(t, x, y, -r) : within(t, x, y, r));
// Height over the floor of a ceiling of that kind, or null.
export const ceilingAt = (d, x, y) => everyWay(d) ? trunksOver(d).filter(t => t.whole && within(t, x, y, 0)).reduce((m, t) => Math.min(m ?? 9, t.low), null) : null;
// Two trunks that leave less than SLIT between them are one ceiling: a slit would show nothing and take no lamp.
const SLIT = .60;
function joined(T, u0, u1) {
  for (let again = true; again;) { again = false; for (const p of T) for (const q of T) { if (p === q || again || p.b < q.a - .01 || q.b < p.a - .01) continue; const gap = p.whole || q.whole ? 0 : p.side === q.side ? 9 : (p.side === 'L' ? q.u0 - p.u1 : p.u0 - q.u1); if (gap >= SLIT) continue;
    T.splice(T.indexOf(q), 1); Object.assign(p, {a: Math.min(p.a, q.a), b: Math.max(p.b, q.b), low: Math.min(p.low, q.low), u0, u1, whole: true, wall: [true, true]}); again = true; } }
  return T;
}
export const trunksOver = d => once('t' + d, () => {
  // Each point falls into a strip of its passage and to the wall it is nearer to.
  const lanes = new Map();
  for (const q of sunk(d)) { if (q.low < LEAST) continue; const l = laneAt(d, q.x, q.y); if (!l) continue; const n = Math.floor(l.v / STEP), key = `${l.along} ${Math.round(l.u0 * 2)} ${Math.round(l.u1 * 2)}`, lane = lanes.get(key) ?? lanes.set(key, {along: l.along, u0: l.u0, u1: l.u1, at: new Map()}).get(key);
    const u = l.along === 'x' ? q.y : q.x, half = q.dir === l.along ? q.r : .05, s = lane.at.get(n) ?? lane.at.set(n, {n, u0: l.u0, u1: l.u1, L: null, R: null}).get(n), side = u - l.u0 < l.u1 - u ? 'L' : 'R', reach = (side === 'L' ? u + half - l.u0 : l.u1 - u + half) + AIR, was = s[side]; s[side] = {reach: Math.max(was?.reach ?? 0, reach), low: Math.min(was?.low ?? 9, q.low - .006 /* the thickness of its board: with .012 of moulding it still clears the casings */)}; }
  const out = [];
  const ends = (lane, t) => [t.a - .12, t.b + .12].map(v => { const u = (t.u0 + t.u1) / 2; return !(lane.along === 'x' ? isLined(d, v, u) : isLined(d, u, v)); });
  for (const lane of lanes.values()) { const from = out.length; for (const side of ['L', 'R']) {
    const S = [...lane.at.values()].filter(s => s[side]).sort((a, b) => a.n - b.n); let run = [];
    const close = () => { if (!run.length) return; const first = run[0], reach = Math.max(...run.map(s => s[side].reach)), low = Math.min(...run.map(s => s[side].low)), u0 = Math.max(...run.map(s => s.u0)), u1 = Math.min(...run.map(s => s.u1)), whole = reach > u1 - u0 - .25;
      out.push({along: lane.along, a: first.n * STEP, b: (run.at(-1).n + 1) * STEP, u0: whole || side === 'L' ? u0 : u1 - reach, u1: whole || side === 'R' ? u1 : u0 + reach, low, side, whole, wall: [whole || side === 'L', whole || side === 'R']}); run = []; };
    // One line as long as the gaps are short: a trunk that began and stopped at each branch would be a row of boxes.
    for (const s of S) { if (run.length && s.n - run.at(-1).n > REACH) close(); run.push(s); } close(); }
    // No end is wanted where a wall closes the passage there: past it lies no lining any more.
    for (const t of joined(out.splice(from), lane.u0, lane.u1)) out.push({...t, shut: ends(lane, t)});
  }
  return out;
});
