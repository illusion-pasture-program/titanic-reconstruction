// Another way for a piece of a run, where moving a straight aside does not do: between
// beams, over a girder, round a pillar, over the head of a door. Called by runs-steel.mjs,
// which decides whether the way found may be taken (joints, falls, holes, neighbours).
//
// The search goes square to the ship in steps of STEP, along the sheer of the deck below, from
// a point of the run to a point farther on. Each turn has room for its bend. It keeps clear of
// steel, doorways, other runs and the plating, goes through no deck or bulkhead that the piece
// did not go through before, and does not come down to the height of a head where the run was
// over it. Shortest wins; a turn costs a quarter of a metre, a metre at the height of a man
// three. A drain only goes down, and by its fall on every level metre.
//
// RULE: the way found is `inferred`, as was the way it replaces. No drawing shows either.
import {add, sub, mul, dot, len} from '../../ship/core.mjs';
import {passes, plating} from '../../ship/systems.mjs';
import {plan, deckZ} from '../../ship/plan.mjs';
import {gap} from './steel-cross.mjs';

const WALLS = plan.bulkheads.map(b => [Math.min(b.a[0], b.b[0]), Math.max(b.a[0], b.b[0])]);
const STEP = .05, TURN = .25, LOW = [.12, 1.95], MOST = 60000, DECKS = ['tankTop', 'lowerOrlop', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'];
const DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], r4 = p => p.map(v => Math.round(v * 1e4) / 1e4);
const floorOf = p => { let best = null; for (const d of DECKS) { const z = deckZ(d, p[0]); if (z < p[2] + .02 && (!best || z > best.z)) best = {d, z}; } return best; };

class Heap {
  a = []; get size() { return this.a.length; }
  push(f, v) { const a = this.a; let i = a.length; a.push([f, v]); while (i) { const p = i - 1 >> 1; if (a[p][0] <= f) break; a[i] = a[p]; i = p; } a[i] = [f, v]; }
  pop() { const a = this.a, top = a[0], x = a.pop(); if (a.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[c][0] >= x[0]) break; a[i] = a[c]; i = c; } a[i] = x; } return top[1]; }
}

// S, T: places [x, y, z]. `into`, `out`: the ways the run comes to S and leaves T, or null
// where it ends there. `r`: half its thickness, `bend`: the radius of its bends.
// `solids`: bodies as steel-cross.mjs makes them, each with lo and hi. `pipes`: [{a, b, r}].
// `names`: the decks and bulkheads it may go through. `least`: how low over a floor it may
// hang, or null. `skin`: how near to the plating. Returns the corners from S to T, or null.
export function way({S, T, into = null, out = null, r, bend, fall = null, solids, pipes = [], names, least = null, skin = .116, room = 1, most = MOST}) {
  const drain = typeof fall === 'number', deck = !drain && S[2] > 3 ? floorOf(S)?.d : null, sheer = deck ? x => deckZ(deck, x) - deckZ(deck, S[0]) : () => 0, tz = T[2] - sheer(T[0]);
  const lo = [0, 1].map(k => Math.min(S[k], T[k]) - room), hi = [0, 1].map(k => Math.max(S[k], T[k]) + room); lo[2] = Math.min(S[2], tz) - (drain ? 0 : room); hi[2] = Math.max(S[2], tz) + (drain ? 0 : room);
  const axis = (s, t, a, b) => { const v = [s]; for (let q = s - STEP; q > a - 1e-9; q -= STEP) v.unshift(q); for (let q = s + STEP; q < b + 1e-9; q += STEP) v.push(q); if (!v.some(q => Math.abs(q - t) < 1e-6)) { v.push(t); v.sort((m, n) => m - n); } return v; };
  const X = axis(S[0], T[0], lo[0], hi[0]), Y = axis(S[1], T[1], lo[1], hi[1]), Z = axis(S[2], drain ? S[2] : tz, lo[2], hi[2]), A = [X, Y, Z], N = A.map(a => a.length), find = (a, v) => a.findIndex(q => Math.abs(q - v) < 1e-6);
  const key = (i, j, k) => (i * N[1] + j) * N[2] + k, from = [find(X, S[0]), find(Y, S[1]), find(Z, S[2])], to = [find(X, T[0]), find(Y, T[1]), drain ? -1 : find(Z, tz)];
  // What stands in the window, by squares of a quarter metre.
  const Q = .25, sq = v => Math.floor(v / Q), cells = new Map(), pad = r + STEP + .01, W = [lo.map((v, k) => v - .3 - (k === 2 ? 1 : 0)), hi.map((v, k) => v + .3 + (k === 2 ? 1 : 0))];
  const put = (o, l, h) => { if ([0, 1, 2].some(k => l[k] - pad > W[1][k] || h[k] + pad < W[0][k])) return; const u = l.map((v, k) => sq(Math.max(v - pad, W[0][k]))), v = h.map((q, k) => sq(Math.min(q + pad, W[1][k]))); for (let a = u[0]; a <= v[0]; a++) for (let b = u[1]; b <= v[1]; b++) for (let c = u[2]; c <= v[2]; c++) { const n = `${a},${b},${c}`; (cells.get(n) ?? cells.set(n, []).get(n)).push(o); } };
  for (const s of solids) put(s, s.lo, s.hi); for (const p of pipes) put({pipe: true, a: p.a, b: p.b, r: p.r}, p.a.map((v, k) => Math.min(v, p.b[k]) - p.r), p.a.map((v, k) => Math.max(v, p.b[k]) + p.r));
  const floors = new Map(), under = p => { const n = Math.round(p[0] * 20); let F = floors.get(n); if (!F) floors.set(n, F = DECKS.map(d => deckZ(d, p[0]))); let z = -9; for (const q of F) if (q < p[2] - .02 && q > z) z = q; return p[2] - z; };
  const free = (p, q) => {
    const m = p.map((v, k) => (v + q[k]) / 2); if (Math.abs(q[1]) + r > plating(q[0], q[2]) - skin && Math.abs(q[1]) > .3) return 0; const h = under(q); if (least !== null && h < least && (p[0] !== q[0] || p[1] !== q[1])) return 0;
    for (const s of cells.get(`${sq(m[0])},${sq(m[1])},${sq(m[2])}`) ?? []) if (gap(p, q, s, r + .01).off < r + (s.pipe ? .004 : .001)) return 0;
    const side = Math.min(p[0], q[0]) - .01, fore = Math.max(p[0], q[0]) + .01; // passes() only where it can say anything
    if (Math.abs(under(p) - h - p[2] + q[2]) > 1e-3 || WALLS.some(w => w[1] > side && w[0] < fore)) for (const c of passes({line: [p, q]})) if (!names.has(c.name)) return 0;
    return h > LOW[0] && h < LOW[1] ? 2 : 1;
  };
  const known = new Map(), at = (c, s) => [X[c[0]], Y[c[1]], Z[c[2]] + sheer(X[c[0]]) - (drain ? fall * s : 0)];
  const edge = (c, d, n, s, l) => { if (drain) return free(at(c, s), at(n, s + (d > 3 ? 0 : l))); const k = key(...c) * 6 + d; let v = known.get(k); if (v === undefined) known.set(k, v = free(at(c, 0), at(n, 0))); return v; };
  const axisOf = v => { if (!v) return -1; let b = 0; for (let d = 1; d < 6; d++) if (dot(v, DIR[d]) > dot(v, DIR[b])) b = d; return b; }, d0 = axisOf(into), d1 = axisOf(out);
  const guess = c => Math.abs(X[c[0]] - T[0]) + Math.abs(Y[c[1]] - T[1]) + (drain ? 0 : Math.abs(Z[c[2]] - tz)), best = new Map(), heap = new Heap(), open = (c, d, g, s, back, end = false) => { const k = end ? -1 : key(...c) * 7 + d + 1; if ((best.get(k)?.g ?? Infinity) <= g + 1e-9) return; const n = {c, d, g, s, back, end, k}; best.set(k, n); heap.push(g + (end ? 0 : guess(c) * 1.3 /* a little greedy, and many times quicker */), n); };
  open(from, d0, 0, 0, null); let count = 0, goal = null;
  while (heap.size && count++ < most) {
    const n = heap.pop(); if (best.get(n.k) !== n) continue; if (n.end) { goal = n; break; }
    for (let d = 0; d < 6; d++) {
      if (drain && d === 4 || n.d >= 0 && d !== n.d && (d ^ 1) === n.d) continue; // no pipe turns back on itself
      const turned = d !== n.d, k = d >> 1, w = d & 1 ? -1 : 1, first = n.d < 0; let c = n.c, l = 0, g = n.g + (turned && !first ? TURN : 0), s = n.s, ok = true;
      // After a turn the leg is long enough for two bends, or for one from an end.
      const need = !turned ? 0 : first ? bend * 1.02 : bend * 2.04;
      do {
        const i = c[k] + w; if (i < 0 || i >= N[k]) { ok = false; break; } const e = [...c]; e[k] = i; const m = Math.abs(A[k][i] - A[k][c[k]]), f = edge(c, d, e, s, m); if (!f) { ok = false; break; }
        c = e; l += m; g += m * (f === 2 ? 3 : 1); if (d < 4) s += m;
        // There, with room left for the bend at the far end.
        if (c[0] === to[0] && c[1] === to[1] && (!turned || l >= bend * 1.02 * (d1 >= 0 && d !== d1 && !first ? 2 : 1))) {
          const z = Z[c[2]] - (drain ? fall * s : 0), over = z - T[2]; if (d1 >= 0 && (d ^ 1) === d1) continue;
          if (drain ? over > -1e-6 && over <= STEP + 1e-6 : c[2] === to[2]) open(c, d, g + (d1 >= 0 && d !== d1 ? TURN : 0), s, n, true);
        }
      } while (l < need - 1e-9);
      if (ok) open(c, d, g, s, n);
    }
  }
  if (!goal) return null;
  const L = []; for (let n = goal; n; n = n.back) L.unshift(at(n.c, n.s));
  // Only the corners, and on a long way along the ship a point every 3 m for the sheer.
  let P = [L[0]]; for (let i = 1; i < L.length - 1; i++) { const u = sub(L[i], L[i - 1]), v = sub(L[i + 1], L[i]); if (len(u) < 1e-6) continue; if (dot(u, v) < len(u) * len(v) * .99) P.push(L[i]); } P.push(L.at(-1));
  if (deck) P = P.flatMap((p, i) => { const q = P[i + 1]; if (!q || Math.abs(q[0] - p[0]) < 4) return [p]; const n = Math.ceil(Math.abs(q[0] - p[0]) / 3.5); return Array.from({length: n}, (_, k) => { const x = p[0] + (q[0] - p[0]) * k / n; return [x, p[1], p[2] - sheer(p[0]) + sheer(x)]; }); });
  if (drain) { // what is left over goes into the last drop, or else into the slope
    const d = P.at(-1)[2] - T[2]; let i = P.length - 1; while (i > 0 && P[i - 1][2] - P[i][2] < .06) i--;
    if (i > 0) for (let k = i; k < P.length; k++) P[k] = [P[k][0], P[k][1], P[k][2] - d]; else { let s = 0; const all = P.slice(1).reduce((q, p, k) => q + Math.hypot(p[0] - P[k][0], p[1] - P[k][1]), 0) || 1, was = P.map(p => [...p]); for (let k = 1; k < P.length; k++) { s += Math.hypot(was[k][0] - was[k - 1][0], was[k][1] - was[k - 1][1]); P[k][2] -= d * s / all; } }
  }
  P[0] = S; P[P.length - 1] = T; return P.map(r4);
}
