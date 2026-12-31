// Light is kept at the corners of the triangles and runs straight between them.
// Beside a lamp it falls off within a hand's breadth, so a ceiling drawn in
// squares of .6 m shows one bright square with hard edges. Here the surfaces a
// lamp shines on from close by get smaller triangles, and only those: whatever
// drew them, and without a crack, since a side is cut by its length and place
// alone and so in the same way from both of its triangles.
//
// The same holds for a floor on which a chair stands in the light of a window: in
// squares of .4 m its shadow has no corner to lie on, and every table and chair
// stood in the daylight rooms without one (RMG 20506, B-58). So floors get smaller
// triangles round what stands on them as well, but only where daylight comes in:
// by lamps from above the shadows are soft, and lie under the thing.
import {MATERIALS} from './materials.mjs';
import {hasRust, rustFiner} from '../crew/fast.mjs';

const ROUNDS = 6, CELL = 1, THIN = .03; // nobody sees an edge of light across a cable: in one passage they took 28,711 triangles (#3883)

// How far the segment p to q passes from o.
const off = (P, p, q, o) => {
  const d = [P[q] - P[p], P[q + 1] - P[p + 1], P[q + 2] - P[p + 2]], e = [o[0] - P[p], o[1] - P[p + 1], o[2] - P[p + 2]], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  const t = l ? Math.min(1, Math.max(0, (d[0] * e[0] + d[1] * e[1] + d[2] * e[2]) / l)) : 0;
  return Math.hypot(e[0] - d[0] * t, e[1] - d[1] * t, e[2] - d[2] * t);
};
const key = (i, j, k) => (i + 100) * 4e6 + (j + 1000) * 2000 + k + 1000, cell = v => Math.floor(v / CELL);

// REACH: how near the lamp must be. A side is cut when it is longer than SHARE of
// its distance from the lamp, but never under LEAST. FOOT: no side of the floor
// round a thing in daylight is longer.
// With .6 and 1.2 the bright patch ended on the squares of the ceiling a step from the lamp, with
// corners (walk-2, notes 105, 148 and 178). Counted on hull, cabins, ceilings and
// passage, 26 December: 2.06 million triangles added, with .6 and 1.2 it was .76 million; 1.27 of them lie on the ceilings.
// WALL and FAR, off: with WALL given, no side of a wall of a passage or lobby up to FAR from a lamp is longer. Tried for
// the blots of walk-2, 178, with .45 (573,119 triangles in the ship of 26 December): the wall looked worse, for the
// blots were noise of the light baker and finer walls showed more of it. Mended there: bake-gpu/src/flow.rs, third round.
export function finer(ship, {REACH = 1.6, LEAST = .24, SHARE = .8, FOOT = .2, WALL = 0, FAR = 3.6} = {}) {
  if (!WALL && hasRust() && ship.idx.length >= 150_000) {
    const lamps = ship.lamps.map(l => l.p);
    const things = collectThings(ship);
    return rustFiner(ship, lamps, things, {REACH, LEAST, SHARE, THIN, FOOT});
  }
  const w = WALL ? byLamps(ship, FAR, WALL, 0, .3, BROAD) : {touched: 0, more: 0}, a = byLamps(ship, REACH, LEAST, SHARE), b = underThings(ship, FOOT);
  return {touched: w.touched + a.touched + b.touched, more: w.more + a.more + b.more, feet: b.more, walls: w.more};
}

// `steep`: only faces of passages whose normal rises or falls less than this, and lamps of their own deck. `thin`: see cut().
const BROAD = .3, HIGH = 2.6; // no blot shows on a moulding
function byLamps(ship, REACH, LEAST, SHARE, steep = 2, thin = THIN) {
  const wall = steep < 2, ways = new Set(ship.parts.filter(p => /\/way-/.test(p.id)).map(p => p.index)); if (wall && !ways.size) return {touched: 0, more: 0};
  const {pos: P, nrm: N} = ship, grid = new Map(), C = Math.ceil(REACH / CELL);
  for (const {p} of ship.lamps) for (let i = -C; i <= C; i++) for (let j = -C; j <= C; j++) for (let k = -C; k <= C; k++) { const c = key(cell(p[0]) + i, cell(p[1]) + j, cell(p[2]) + k); if (!grid.has(c)) grid.set(c, []); grid.get(c).push(p); }
  // The lamps a triangle may have to do with, and that shine on its face.
  const near = (a, b, c) => {
    if (wall && (Math.abs(N[a + 2]) > steep || !ways.has(ship.vpart[a / 3]))) return null;
    const ax = P[a], ay = P[a + 1], az = P[a + 2], bx = P[b], by = P[b + 1], bz = P[b + 2], cx = P[c], cy = P[c + 1], cz = P[c + 2];
    const lox = ax < bx ? (ax < cx ? ax : cx) : (bx < cx ? bx : cx);
    const loy = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy);
    const loz = az < bz ? (az < cz ? az : cz) : (bz < cz ? bz : cz);
    const hix = ax > bx ? (ax > cx ? ax : cx) : (bx > cx ? bx : cx);
    const hiy = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy);
    const hiz = az > bz ? (az > cz ? az : cz) : (bz > cz ? bz : cz);
    const nx = N[a], ny = N[a + 1], nz = N[a + 2];
    const i0 = Math.floor(lox), i1 = Math.floor(hix), j0 = Math.floor(loy), j1 = Math.floor(hiy), k0 = Math.floor(loz), k1 = Math.floor(hiz);
    let out = null;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
      const L = grid.get(key(i, j, k)); if (!L) continue;
      for (let q = 0; q < L.length; q++) {
        const l = L[q];
        if ((l[0] - ax) * nx + (l[1] - ay) * ny + (l[2] - az) * nz > .01 && (!wall || l[2] > loz - .3 && l[2] < hiz + HIGH) && l[0] > lox - REACH && l[0] < hix + REACH && l[1] > loy - REACH && l[1] < hiy + REACH && l[2] > loz - REACH && l[2] < hiz + REACH) (out ??= new Set()).add(l);
      }
    }
    return out;
  };
  return cut(ship, LEAST, near, (p, q, l, lamps) => {
    for (const o of lamps) { const d = off(P, p, q, o); if (d < REACH && l > Math.max(LEAST, SHARE * d)) return true; }
    return false;
  }, thin);
}

// Things set down on a floor within DAY of a window or side light of their deck.
// A shadow is looked for as far from one as most of its height, for light comes in low.
const DAY = 7, STOREY = 3.2;
function collectThings(ship) {
  if (!ship.kinds || !ship.placed.length) return [];
  const {pos: P, vmat} = ship, panes = new Map(), at = p => key(Math.floor(p[0] / DAY), Math.floor(p[1] / DAY), Math.floor(p[2] / STOREY)), add = p => { const c = at(p); if (!panes.has(c)) panes.set(c, []); const l = panes.get(c); if (l.length < 40) l.push(p); };
  const lets = Object.values(MATERIALS).map(m => m.kind === 'view' || m.kind === 'portOutside' && !!m.pass);
  for (const q of ship.ports) add(q.p);
  for (let v = 0; v < vmat.length; v++) if (lets[vmat[v]]) add([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]);
  const lit = p => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (panes.get(at([p[0] + i * DAY, p[1] + j * DAY, p[2] + k * STOREY]))?.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < DAY && q[2] > p[2] + .3 && q[2] < p[2] + STOREY)) return true; return false; };
  const out = [], seen = new Map();
  for (const s of ship.placed) {
    const k = ship.kinds.byId.get('kind/' + s.kind), lo = k.lo.map((v, a) => v * s.scale[a]), hi = k.hi.map((v, a) => v * s.scale[a]), high = hi[2] - lo[2], wide = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]);
    if (Math.abs(k.lo[2]) > .05 || high < .4 || high > 1.3 || wide < .3 || wide > 6 || k.solid && !/table|refectory|chair|stool|spindle|swivel|host/i.test(s.kind) || /side-light|^port-|door|window/.test(s.kind)) continue;
    const c = Math.cos(s.turn), n = Math.sin(s.turn), m = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], o = [s.p[0] + m[0] * c - m[1] * n, s.p[1] + m[0] * n + m[1] * c, s.p[2] + lo[2]];
    const near = `${Math.round(o[0])},${Math.round(o[1])},${Math.round(o[2])}`; if (!seen.has(near)) seen.set(near, lit(o)); if (!seen.get(near)) continue;
    o.push(wide / 2 + .7 * high);
    out.push(o);
  }
  return out;
}
function underThings(ship, FOOT) {
  if (!ship.kinds || !ship.placed.length) return {touched: 0, more: 0};
  const {pos: P, nrm: N, vmat} = ship, panes = new Map(), at = p => key(Math.floor(p[0] / DAY), Math.floor(p[1] / DAY), Math.floor(p[2] / STOREY)), add = p => { const c = at(p); if (!panes.has(c)) panes.set(c, []); const l = panes.get(c); if (l.length < 40) l.push(p); };
  const lets = Object.values(MATERIALS).map(m => m.kind === 'view' || m.kind === 'portOutside' && !!m.pass);
  for (const q of ship.ports) add(q.p);
  for (let v = 0; v < vmat.length; v++) if (lets[vmat[v]]) add([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]);
  const lit = p => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (panes.get(at([p[0] + i * DAY, p[1] + j * DAY, p[2] + k * STOREY]))?.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < DAY && q[2] > p[2] + .3 && q[2] < p[2] + STOREY)) return true; return false; };
  const grid = new Map(), seen = new Map();
  for (const s of ship.placed) {
    const k = ship.kinds.byId.get('kind/' + s.kind), lo = k.lo.map((v, a) => v * s.scale[a]), hi = k.hi.map((v, a) => v * s.scale[a]), high = hi[2] - lo[2], wide = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]);
    // Chairs, stools and tables, which stand on legs. What is drawn as solid, a bed, a chest
    // or a washstand, reaches to the floor and hides its own shadow: cut round those too,
    // the cabins alone took 1.4 million triangles.
    if (Math.abs(k.lo[2]) > .05 || high < .4 || high > 1.3 || wide < .3 || wide > 6 || k.solid && !/table|refectory|chair|stool|spindle|swivel|host/i.test(s.kind) || /side-light|^port-|door|window/.test(s.kind)) continue;
    const c = Math.cos(s.turn), n = Math.sin(s.turn), m = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], o = [s.p[0] + m[0] * c - m[1] * n, s.p[1] + m[0] * n + m[1] * c, s.p[2] + lo[2]];
    const near = `${Math.round(o[0])},${Math.round(o[1])},${Math.round(o[2])}`; if (!seen.has(near)) seen.set(near, lit(o)); if (!seen.get(near)) continue;
    o.push(wide / 2 + .7 * high); // and how far from its middle
    for (let i = cell(o[0] - o[3]); i <= cell(o[0] + o[3]); i++) for (let j = cell(o[1] - o[3]); j <= cell(o[1] + o[3]); j++) for (const z of new Set([cell(o[2] - .06), cell(o[2] + .06)])) { const q = key(i, j, z); if (!grid.has(q)) grid.set(q, []); grid.get(q).push(o); }
  }
  if (!grid.size) return {touched: 0, more: 0};
  const near = (a, b, c) => {
    if (N[a + 2] < .95) return null;
    const ax = P[a], ay = P[a + 1], az = P[a + 2], bx = P[b], by = P[b + 1], bz = P[b + 2], cx = P[c], cy = P[c + 1], cz = P[c + 2];
    const lox = ax < bx ? (ax < cx ? ax : cx) : (bx < cx ? bx : cx);
    const loy = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy);
    const loz = az < bz ? (az < cz ? az : cz) : (bz < cz ? bz : cz);
    const hix = ax > bx ? (ax > cx ? ax : cx) : (bx > cx ? bx : cx);
    const hiy = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy);
    const hiz = az > bz ? (az > cz ? az : cz) : (bz > cz ? bz : cz);
    const i0 = Math.floor(lox), i1 = Math.floor(hix), j0 = Math.floor(loy), j1 = Math.floor(hiy), k0 = Math.floor(loz), k1 = Math.floor(hiz);
    let out = null;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
      const L = grid.get(key(i, j, k)); if (!L) continue;
      for (let q = 0; q < L.length; q++) {
        const o = L[q];
        if (o[2] > loz - .06 && o[2] < hiz + .06 && o[0] > lox - o[3] && o[0] < hix + o[3] && o[1] > loy - o[3] && o[1] < hiy + o[3]) (out ??= new Set()).add(o);
      }
    }
    return out;
  };
  return cut(ship, FOOT, near, (p, q, l, things) => { for (const o of things) if (off(P, p, q, o) < o[3]) return true; return false; });
}

// Triangles on the same three corners as another, each with that other.
function backs({pos: P, idx}, asked) {
  const nt = idx.length / 3, out = new Map(), bits = Math.max(10, Math.ceil(Math.log2(nt + 1)) + 1), mask = (1 << bits) - 1, table = new Int32Array(1 << bits).fill(-1);
  const place = v => { let h = 0; for (let k = 0; k < 3; k++) h = Math.imul(h ^ Math.round(P[v * 3 + k] * 1e5), 0x9e3779b1) ^ h >>> 15; return h; };
  const same = (t, u) => [0, 1, 2].every(i => [0, 1, 2].some(j => { const p = idx[t * 3 + i] * 3, q = idx[u * 3 + j] * 3; return P[p] === P[q] && P[p + 1] === P[q + 1] && P[p + 2] === P[q + 2]; }));
  for (let t = 0; t < nt; t++) {
    if (!asked(t)) continue; let h = place(idx[t * 3]) + place(idx[t * 3 + 1]) + place(idx[t * 3 + 2]) | 0; h = Math.imul(h ^ h >>> 13, 0x5bd1e995) & mask;
    for (;; h = h + 1 & mask) { const u = table[h]; if (u < 0) { table[h] = t; break; } if (same(t, u)) { if (!out.has(u)) { out.set(u, t); out.set(t, u); } break; } }
  }
  return out;
}

// Cables, rods and thin pipes: triangles narrower than `thin` that meet no broader one along a side that
// may be cut. The edge of a plate meets its face, and is cut with it, or a crack would open between them.
function slender({pos: P, idx}, least, thin, asked) {
  const narrow = [], broad = [], sides = new Map(), group = [], top = i => { while (group[i] !== i) i = group[i] = group[group[i]]; return i; };
  const far = (p, q) => Math.hypot(P[p * 3] - P[q * 3], P[p * 3 + 1] - P[q * 3 + 1], P[p * 3 + 2] - P[q * 3 + 2]), place = v => [0, 1, 2].map(k => Math.round(P[v * 3 + k] * 1e4)).join();
  const long = t => [[0, 1], [1, 2], [2, 0]].map(([i, j]) => [idx[t * 3 + i], idx[t * 3 + j]]).filter(([p, q]) => far(p, q) > least).map(([p, q]) => [place(p), place(q)].sort().join(' '));
  for (let t = 0; t < idx.length / 3; t++) {
    if (!asked(t)) continue; const [a, b, c] = [0, 1, 2].map(k => idx[t * 3 + k]), L = [far(a, b), far(b, c), far(c, a)], s = (L[0] + L[1] + L[2]) / 2, area = Math.sqrt(Math.max(0, s * (s - L[0]) * (s - L[1]) * (s - L[2])));
    (2 * area / Math.max(...L) < thin ? narrow : broad).push(t);
  }
  narrow.forEach((t, i) => { group.push(i); for (const k of long(t)) { const j = sides.get(k); if (j === undefined) sides.set(k, i); else group[top(i)] = top(j); } });
  const met = new Set(); for (const t of broad) for (const k of long(t)) { const j = sides.get(k); if (j !== undefined) met.add(top(j)); }
  return new Set(narrow.filter((_, i) => !met.has(top(i))));
}

// Cuts every side longer than `least` that `wants(p, q, length, those)` asks for,
// among the triangles that `near(a, b, c)` finds anything for.
// `thin`: what hangs together and is nowhere broader than this stays whole.
function cut(ship, least, near, wants, thin = 0) {
  const {pos: P, nrm: N, uv: U, vmat, vpart, vleaf, idx} = ship, nt = idx.length / 3;
  const asks = (p, q, those) => { const l = Math.hypot(P[q] - P[p], P[q + 1] - P[p + 1], P[q + 2] - P[p + 2]); return l > least && wants(p, q, l, those); };
  // `c`, the third corner: where the two ends face opposite ways their middle faces as the triangle does.
  const facing = (a, b, c) => { const [u, v] = [b, c].map(q => [0, 1, 2].map(k => P[q * 3 + k] - P[a * 3 + k])), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; return Math.hypot(...n) > 1e-9 ? n : [0, 1, 2].map(k => N[a * 3 + k]); };
  const mids = new Map(), middle = (a, b, c) => {
    const k = a < b ? a * 2 ** 26 + b : b * 2 ** 26 + a; let m = mids.get(k); if (m !== undefined) return m;
    m = P.length / 3; mids.set(k, m);
    for (let q = 0; q < 3; q++) P.push((P[a * 3 + q] + P[b * 3 + q]) / 2);
    let n = [0, 1, 2].map(q => N[a * 3 + q] + N[b * 3 + q]); if (Math.hypot(...n) < 1e-3) n = facing(a, b, c); const l = Math.hypot(...n); for (const v of n) N.push(v / l);
    U.push((U[a * 2] + U[b * 2]) / 2, (U[a * 2 + 1] + U[b * 2 + 1]) / 2); vmat.push(vmat[a]); vpart.push(vpart[a]); vleaf.push(vleaf[a]);
    return m;
  };
  const out = [], at = new Uint32Array(nt + 1), least2 = least * least;
  const big = new Uint8Array(nt);
  for (let t = 0; t < nt; t++) {
    const a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, c = idx[t * 3 + 2] * 3;
    const dx1 = P[a] - P[b], dy1 = P[a + 1] - P[b + 1], dz1 = P[a + 2] - P[b + 2];
    if (dx1 * dx1 + dy1 * dy1 + dz1 * dz1 > least2) { big[t] = 1; continue; }
    const dx2 = P[b] - P[c], dy2 = P[b + 1] - P[c + 1], dz2 = P[b + 2] - P[c + 2];
    if (dx2 * dx2 + dy2 * dy2 + dz2 * dz2 > least2) { big[t] = 1; continue; }
    const dx3 = P[c] - P[a], dy3 = P[c + 1] - P[a + 1], dz3 = P[c + 2] - P[a + 2];
    if (dx3 * dx3 + dy3 * dy3 + dz3 * dz3 > least2) big[t] = 1;
  }
  let touched = 0;
  // A thin sheet is drawn once for each side, on the same three corners, and then keeps still. With
  // only the side of the lamp cut, the two lay in one plane in different triangles, and the lit
  // and the dark side showed in patches that changed with every step. So both sides are cut, alike.
  const twin = backs(ship, t => big[t]), before = (p, q) => P[p * 3] - P[q * 3] || P[p * 3 + 1] - P[q * 3 + 1] || P[p * 3 + 2] - P[q * 3 + 2];
  const long = (p, q) => Math.hypot(P[p * 3] - P[q * 3], P[p * 3 + 1] - P[q * 3 + 1], P[p * 3 + 2] - P[q * 3 + 2]);
  // Of the two ways to part the rest of a triangle: the shorter, whichever way round it is wound.
  const other = (A, C, X, Y) => { const d = long(A, Y) - long(C, X); return Math.abs(d) > 1e-7 ? d > 0 : before(A, C) > 0; };
  const aboutCache = new Map();
  const about = t => {
    if (!big[t]) return null;
    let those = aboutCache.get(t);
    if (those !== undefined) return those;
    those = near(idx[t * 3] * 3, idx[t * 3 + 1] * 3, idx[t * 3 + 2] * 3);
    const w = twin.get(t);
    if (w !== undefined) {
      const tw = near(idx[w * 3] * 3, idx[w * 3 + 1] * 3, idx[w * 3 + 2] * 3);
      if (tw) { if (!those) those = tw; else for (const l of tw) those.add(l); }
    }
    aboutCache.set(t, those);
    return those;
  };
  const still = thin ? slender(ship, least, thin, t => about(t)?.size) : null;
  for (let t = 0; t < nt; t++) {
    at[t] = out.length; const [a, b, c] = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]], w = twin.get(t);
    const those = still?.has(t) ? null : about(t);
    if (!those?.size) { out.push(a, b, c); continue; }
    let list = [[a, b, c]];
    for (let r = 0; r < ROUNDS; r++) {
      let cuts = 0; const next = [];
      for (const [a, b, c] of list) {
        const [x, y, z] = [[a, b, c], [b, c, a], [c, a, b]].map(([p, q, o]) => asks(p * 3, q * 3, those) ? middle(p, q, o) : -1), n = (x >= 0) + (y >= 0) + (z >= 0);
        if (!n) { next.push([a, b, c]); continue; } cuts++;
        if (n === 3) next.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]);
        else if (n === 2) { const [A, B, C, X, Y] = x < 0 ? [b, c, a, y, z] : y < 0 ? [c, a, b, z, x] : [a, b, c, x, y]; if (w !== undefined && other(A, C, X, Y)) next.push([X, B, Y], [A, X, C], [X, Y, C]); else next.push([X, B, Y], [A, X, Y], [A, Y, C]); }
        else { const [A, B, C, X] = x >= 0 ? [a, b, c, x] : y >= 0 ? [b, c, a, y] : [c, a, b, z]; next.push([A, X, C], [X, B, C]); }
      }
      list = next; if (!cuts) break;
    }
    if (list.length > 1) touched++;
    for (const t of list) out.push(...t);
  }
  at[nt] = out.length;
  for (const p of ship.parts) { p.from = at[p.from / 3]; p.to = at[p.to / 3]; }
  ship.idx = out;
  return {touched, more: out.length / 3 - nt};
}
