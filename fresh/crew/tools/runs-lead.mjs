// Leads one pipe from a place to the nearest pipe of its own service, clear of all that stands in the
// ship: steel, doorways, stairs, the plating, other runs, fittings, and the free floor of the rooms,
// where a pipe may only stand by a wall. Called by runs-sanitary-lead.mjs, which decides whether
// the way may be taken.
//
// The search is that of runs-way.mjs, square to the ship in steps of STEP, a drain by its fall. What is
// other here: it ends on ANY of several pipes, at the best place of each, and it knows the rooms.
//
// RULE: a way found so is `inferred`. No drawing of these pipes is known.
import {gap} from './steel-cross.mjs';
import {REACH} from './runs-clash.mjs';
import {passes, plating} from '../../ship/systems.mjs';
import {DECKS, deckZ, inside, plan, rooms} from '../../ship/plan.mjs';

const STEP = .05, TURN = .22, HEAD = 2.0, Q = .25, DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], r4 = p => p.map(v => Math.round(v * 1e4) / 1e4);
const WALLS = plan.bulkheads.map(b => [Math.min(b.a[0], b.b[0]), Math.max(b.a[0], b.b[0])]);
export const BAND = .25; // how far from the middle of a partition a pipe may stand in a room

class Heap {
  a = []; get size() { return this.a.length; }
  push(f, v) { const a = this.a; let i = a.length; a.push([f, v]); while (i) { const p = i - 1 >> 1; if (a[p][0] <= f) break; a[i] = a[p]; i = p; } a[i] = [f, v]; }
  pop() { const a = this.a, top = a[0], x = a.pop(); if (a.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[c][0] >= x[0]) break; a[i] = a[c]; i = c; } a[i] = x; } return top[1]; }
}

// The deck a point stands over, and how high.
export function deckUnder(p) { let best = null; for (const d of DECKS) { const z = deckZ(d, p[0]); if (z < p[2] + .015 && (!best || z > best.z)) best = {d, z}; } return best ? {d: best.d, h: p[2] - best.z} : {d: null, h: 9}; }
// The room of a deck at a place, and how far from the middle of its nearest wall.
const byDeck = new Map(); for (const r of rooms) { const l = byDeck.get(r.d) ?? byDeck.set(r.d, []).get(r.d); l.push({r, lo: [0, 1].map(k => Math.min(...r.ring.map(p => p[k]))), hi: [0, 1].map(k => Math.max(...r.ring.map(p => p[k])))}); }
export function wallNear(d, x, y) {
  for (const {r, lo, hi} of byDeck.get(d) ?? []) if (x >= lo[0] && x <= hi[0] && y >= lo[1] && y <= hi[1] && inside(r.ring, x, y)) { let m = 9; r.ring.forEach((a, i) => { const b = r.ring[(i + 1) % r.ring.length], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1))); m = Math.min(m, Math.hypot(a[0] + ex * t - x, a[1] + ey * t - y)); }); return m; }
  return null;
}

// S: where it begins. goals: [{id, r, a, b}], straight stretches of pipes it may end on, upright or level.
// solids: bodies with lo, hi and, if part of a run, `id`. fall: a drain. first: the ways it may set out.
// names: decks and bulkheads it may go through. Returns {path from S, id, at} or null.
export function lead({S, goals, r, bend, fall = null, solids, first = [0, 1, 2, 3, 4, 5], names = new Set(), room = 1.5, high = 1.5, deep = 1.5, most = 40000, skin = .116, band = BAND, knee = false, self = null, under = () => false}) { // under(x, y): beneath its own fitting, where it need keep to no wall. self: the run it is a part of, which it does not branch from but turns into, with a bend. // knee: S lies on an upright pipe, so a level first leg has a bend at both ends
  const drain = typeof fall === 'number', lo = [S[0] - room, S[1] - room, S[2] - deep], hi = [S[0] + room, S[1] + room, S[2] + (drain ? 0 : high)];
  const G = goals.map(g => { const up = Math.hypot(g.a[0] - g.b[0], g.a[1] - g.b[1]) < .012, ax = up ? 2 : Math.abs(g.a[1] - g.b[1]) < .004 ? 0 : Math.abs(g.a[0] - g.b[0]) < .004 ? 1 : -1; return {...g, ax, lo: g.a.map((v, k) => Math.min(v, g.b[k])), hi: g.a.map((v, k) => Math.max(v, g.b[k]))}; })
    .filter(g => g.ax >= 0 && [0, 1, 2].every(k => g.hi[k] > lo[k] && g.lo[k] < hi[k]) && (g.hi[g.ax] - g.lo[g.ax] > .06)).map(g => ({...g, far: [0, 1, 2].reduce((s, k) => s + Math.max(0, g.lo[k] - S[k], S[k] - g.hi[k]), 0)})).sort((a, b) => a.far - b.far).slice(0, 24); if (!G.length) return null;
  const axis = k => { const v = []; for (let q = S[k]; q > lo[k] - 1e-9; q -= STEP) v.unshift(q); for (let q = S[k] + STEP; q < hi[k] + 1e-9; q += STEP) v.push(q); if (k < 2) for (const g of G) if (g.ax !== k && g.a[k] > lo[k] && g.a[k] < hi[k] && !v.some(q => Math.abs(q - g.a[k]) < 1e-5)) v.push(g.a[k]); return v.sort((m, n) => m - n); };
  const A = [axis(0), axis(1), axis(2)], N = A.map(a => a.length), key = c => (c[0] * N[1] + c[1]) * N[2] + c[2], from = [0, 1, 2].map(k => A[k].findIndex(q => Math.abs(q - S[k]) < 1e-9));
  const sq = v => Math.floor(v / Q), cells = new Map(), pad = r + STEP + .01, num = (a, b, c) => ((a + 2000) * 4096 + b + 2000) * 4096 + c + 2000;
  for (const s of solids) { if ([0, 1, 2].some(k => s.lo[k] - pad > hi[k] + .1 || s.hi[k] + pad < lo[k] - .3)) continue; const u = s.lo.map((v, k) => sq(Math.max(v - pad, lo[k] - .3))), v = s.hi.map((q, k) => sq(Math.min(q + pad, hi[k] + .3))); for (let a = u[0]; a <= v[0]; a++) for (let b = u[1]; b <= v[1]; b++) for (let c = u[2]; c <= v[2]; c++) { const n = num(a, b, c); (cells.get(n) ?? cells.set(n, []).get(n)).push(s); } }
  const zs = new Map(), decks = x => { const n = Math.round(x * 20); let z = zs.get(n); if (!z) zs.set(n, z = DECKS.map(d => [d, deckZ(d, x)])); return z; }, over = p => { let best = null; for (const q of decks(p[0])) if (q[1] < p[2] + .015 && (!best || q[1] > best[1])) best = q; return best ? {d: best[0], h: p[2] - best[1]} : {d: null, h: 9}; };
  const near = new Map(), wall = (d, x, y) => { const n = d + Math.round(x * 100) + ',' + Math.round(y * 100); let v = near.get(n); if (v === undefined) near.set(n, v = wallNear(d, x, y)); return v; };
  // 0: barred. Else what a metre costs. `but`: a run it may touch here, for it ends on it.
  const free = (p, q, but = null) => {
    const m = p.map((v, k) => (v + q[k]) / 2); if (Math.abs(q[1]) + r > plating(q[0], q[2]) - skin && Math.abs(q[1]) > .3) return 0;
    for (const s of cells.get(num(sq(m[0]), sq(m[1]), sq(m[2]))) ?? []) if (!(but && s.id === but) && gap(p, q, s, r + .012).off < r + (s.id ? .005 : .002)) return 0;
    const u = over(p), v = over(q), side = Math.min(p[0], q[0]) - .01, fore = Math.max(p[0], q[0]) + .01;
    if (u.d !== v.d || WALLS.some(w => w[1] > side && w[0] < fore)) for (const c of passes({line: [p, q]})) if (c.open || !names.has(c.name)) return 0;
    if (v.h > HEAD || v.h < .03) return 1; const w = wall(v.d, q[0], q[1]); return w === null ? 4 : w > band && !under(q[0], q[1]) ? 0 : 1.6;
  };
  const known = new Map(), at = (c, s) => [A[0][c[0]], A[1][c[1]], A[2][c[2]] - (drain ? fall * s : 0)];
  const edge = (c, d, n, s, l) => { const p = at(c, s), k = drain ? ((c[0] * N[1] + c[1]) * 1024 + Math.round((p[2] - lo[2]) * 100)) * 6 + d : key(c) * 6 + d; let v = known.get(k); if (v === undefined) known.set(k, v = free(p, at(n, s + (d > 3 ? 0 : l)))); return v; };
  const guess = p => { let m = 99; for (const g of G) { let s = 0; for (let k = 0; k < 3; k++) s += Math.max(0, g.lo[k] - p[k], p[k] - g.hi[k]); if (s < m) m = s; } return m; };
  // Straight from here, the way d, onto one of the pipes: a level leg onto an upright one, an upright leg onto a level one.
  const onto = (n, p, d) => {
    let best = null; const k = d >> 1, w = d & 1 ? -1 : 1; if (n.d >= 0 && (d ^ 1) === n.d) return null; if (n.d < 0 && !first.includes(d)) return null;
    for (const g of G) {
      if (g.ax === k || g.ax === 2 && k === 2) continue; const o = [0, 1, 2].find(v => v !== k && v !== g.ax), side = k < 2 && g.ax < 2; let l, z, dz = 0;
      if (!side && Math.abs(p[o] - g.a[o]) > 2e-4) continue;
      if (side) { // level into the side of a level one: the heights agree to half a step, and the leg before is made longer or shorter by the rest
        const t = (p[g.ax] - g.a[g.ax]) / (g.b[g.ax] - g.a[g.ax]), e = .03 / Math.abs(g.b[g.ax] - g.a[g.ax]); if (t < e || t > 1 - e) continue; let q = n; while (q && q.d >= 0 && q.d < 4) q = q.back; if (!q || q.d < 0) continue;
        z = g.a[2] + (g.b[2] - g.a[2]) * t; l = (g.a[k] - p[k]) * w; dz = z - (p[2] - (drain ? fall * l : 0)); if (Math.abs(dz) > STEP / 2 + .001) continue;
      } else
      if (g.ax === 2) { l = (g.a[k] - p[k]) * w; z = p[2] - (drain ? fall * l : 0); if (z < g.lo[2] + .03 || z > g.hi[2] - .03) continue; }
      else { const t = (p[g.ax] - g.a[g.ax]) / (g.b[g.ax] - g.a[g.ax]), e = .03 / Math.abs(g.b[g.ax] - g.a[g.ax]); if (t < e || t > 1 - e) continue; z = g.a[2] + (g.b[2] - g.a[2]) * t; l = (z - p[2]) * w; if (drain && w > 0) continue; }
      if (l < bend * ((n.d >= 0 && n.d !== d || n.d < 0 && knee && d < 4 ? 1.03 : 0) + (g.id === self ? 1.03 : 0)) + .02 || l > 2.5 || best && l >= best.l) continue;
      const q = [...p]; q[k] = g.a[k] !== undefined && k !== 2 ? g.a[k] : q[k]; q[2] = z - dz; const reach = REACH(r, g.r) * .9, m = Math.ceil(l / STEP); let ok = true, cost = 0;
      for (let i = 0; i < m && ok; i++) { const u = p.map((v, j) => v + (q[j] - v) * i / m), v = p.map((v, j) => v + (q[j] - v) * (i + 1) / m), f = free(u, v, l * (1 - i / m) < reach ? g.id : null); if (!f) ok = false; cost += f * l / m; }
      if (ok) best = {l, q, dz, g, id: g.id, cost: cost + (n.d >= 0 && n.d !== d ? TURN : 0)};
    }
    return best;
  };
  const best = new Map(), heap = new Heap(), open = n => { const k = n.end ? -1 : key(n.c) * 7 + n.d + 1; if ((best.get(k)?.g ?? Infinity) <= n.g + 1e-9) return; n.k = k; best.set(k, n); heap.push(n.g + (n.end ? 0 : guess(at(n.c, n.s)) * 1.25), n); };
  open({c: from, d: -1, g: 0, s: 0, back: null}); let count = 0, goal = null;
  while (heap.size && count++ < most) {
    const n = heap.pop(); if (best.get(n.k) !== n) continue; if (n.end) { goal = n; break; } const here = at(n.c, n.s);
    for (let d = 0; d < 6; d++) {
      const e = onto(n, here, d); if (e) open({end: e, g: n.g + e.cost, back: n, d});
      if (drain && d === 4 || n.d >= 0 && d !== n.d && (d ^ 1) === n.d || n.d < 0 && !first.includes(d)) continue;
      const turned = d !== n.d, k = d >> 1, w = d & 1 ? -1 : 1, start = n.d < 0, need = !turned ? 0 : start && !(knee && d < 4) ? bend * 1.03 + .01 : bend * 2.06; let c = n.c, l = 0, g = n.g + (turned && !start ? TURN : 0), s = n.s, ok = true;
      do { const i = c[k] + w; if (i < 0 || i >= N[k]) { ok = false; break; } const e = [...c]; e[k] = i; const m = Math.abs(A[k][i] - A[k][c[k]]), f = edge(c, d, e, s, m); if (!f) { ok = false; break; } c = e; l += m; g += m * f; if (d < 4) s += m; } while (l < need - 1e-9);
      if (ok) open({c, d, g, s, back: n});
    }
  }
  if (!goal) return null;
  let up = goal.end.dz ?? 0; const lift = p => [p[0], p[1], p[2] + up]; goal.end.q = lift(goal.end.q); const L = [goal.end.q]; for (let n = goal.back; n; n = n.back) { L.unshift(lift(at(n.c, n.s))); if (n.d > 3) up = 0; }
  const P = [L[0]]; for (let i = 1; i < L.length - 1; i++) { const u = L[i].map((v, k) => v - L[i - 1][k]), v = L[i + 1].map((v, k) => v - L[i][k]), a = Math.hypot(...u), b = Math.hypot(...v); if (a < 1e-6 || b < 1e-6) continue; if (u.reduce((s, q, k) => s + q * v[k], 0) < a * b * .99) P.push(L[i]); } P.push(L.at(-1));
  // A pipe that leans by some millimetres is taken as square in the search: the end goes onto its true line.
  const {a, b} = goal.end.g, u = b.map((v, k) => v - a[k]), t = P.at(-1).reduce((s, v, k) => s + (v - a[k]) * u[k], 0) / u.reduce((s, v) => s + v * v, 0), end = a.map((v, k) => v + u[k] * t); P[P.length - 1] = end;
  P[0] = S; return {path: P.map(r4), id: goal.end.id, at: r4(end), cost: goal.g, looked: count};
}
