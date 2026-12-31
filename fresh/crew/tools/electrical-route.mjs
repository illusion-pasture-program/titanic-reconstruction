// Finds a way for a cable or tray that stands in nothing. The place is a
// lattice of .1 m along and across and .05 m up, which follows the sheer of one
// deck. A leg is tried with its whole section against everything that is known:
// the runs of every trade, hull's steel, doors, windows, stairs, lifts, hatches,
// decks, the ship's side and the built ship (electrical-built.mjs). Corners keep
// the room their bend needs. What costs more: rooms before passages, public and
// first-class rooms most, low down in a room, along inside a wall.
// Used by electrical-runs.mjs.
import {existsSync, readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {createHash} from 'node:crypto';
import * as P from '../../ship/plan.mjs';
import {exposed} from '../../ship/air.mjs';
import {readDrafts, TRADES, work} from '../clash-runs.mjs';
import {legOf, legsOf, siteOf} from '../clash-fit.mjs';
import {built} from './electrical-built.mjs';
import {hasRust, rustRoute} from '../fast.mjs';
import {fileURLToPath} from 'node:url';

const {plan, DECKS, deckZ, deckHalf, headAt, stripsAt, inside} = P;
export const S = .1, SZ = .05, X0 = -8, Y0 = -15.54, NI = 2700, NJ = 310, NK = 700, K0 = 350;
export const site = siteOf(P, JSON.parse(readFileSync(new URL('../runs/ceilings.json', import.meta.url), 'utf8')).rooms);
const ship = built(); if (!ship) console.log('No picture of the built ship: run electrical-built.mjs first');

// ---- what is in the way
const bins = new Map(), allBoxes = [], CELL = 1, key = (i, j, k) => (i * 64 + j) * 64 + k;
let stamp = 0;
function put(lo, hi, o) {
  const b = {lo, hi, seen: 0, ...o};
  allBoxes.push(b);
  for (let i = Math.floor(lo[0] + 20); i <= Math.floor(hi[0] + 20); i++) for (let j = Math.floor(lo[1] + 20); j <= Math.floor(hi[1] + 20); j++) for (let k = Math.max(0, Math.floor(lo[2])); k <= Math.min(63, Math.floor(hi[2])); k++) { const q = key(i, j, k), l = bins.get(q); if (l) l.push(b); else bins.set(q, [b]); }
}
export const HOTGAP = .155, GAP = .014;
export function layRun(run, o = {}) {
  const m = run.hot ? HOTGAP : run.sys === 'steel' ? .005 : GAP; o = {cable: ['el', 'signal'].includes(run.sys) && !/pipe|rod|wires/.test(run.what), ...o};
  for (const g of legsOf(run)) {
    const n = g.d.filter(v => Math.abs(v) > .02).length > 1 ? Math.max(1, Math.ceil(g.L / .3)) : 1;
    for (let q = 0; q < n; q++) { const p = t => g.a.map((v, k) => v + g.d[k] * g.L * t / n), h = legOf(p(q), p(q + 1), g.W ? [g.w, g.h] : g.R, g.W); put(h.lo.map(v => v - m), h.hi.map(v => v + m), {id: run.id, by: run.by, ...o}); }
  }
  for (const f of run.flanges ?? []) { const r = [0, 1, 2].map(k => f.d / 2 * Math.sqrt(Math.max(0, 1 - f.dir[k] ** 2)) + Math.abs(f.dir[k]) * .03 + GAP); put(f.p.map((v, k) => v - r[k]), f.p.map((v, k) => v + r[k]), {id: run.id, by: run.by, ...o}); }
}
export const layBox = (lo, hi, o) => put(lo.map(v => v - GAP), hi.map(v => v + GAP), o);
export const others = readDrafts(new URL('../runs/', import.meta.url), TRADES.filter(t => t !== 'electrical')).entries;
for (const e of others) {
  if (!e.line) { const s = e.solid ?? (Array.isArray(e.size) && e.size.length === 3 ? {lo: e.at.map((v, k) => v - e.size[k] / 2), hi: e.at.map((v, k) => v + e.size[k] / 2)} : null); if (s) layBox(s.lo, s.hi, {id: e.id, by: e.by}); continue; }
  layRun(e);
  // Hull has not lowered F and G yet: keep clear of the beams where they are and where they will be.
  const d = e.sys === 'steel' ? e.id.split('/')[2] : null, D = P.DROP[d]; if (D && e.line.every(p => p[0] > D.a && p[0] < D.b)) layRun({...e, line: e.line.map(p => [p[0], p[1], p[2] - D.by])});
}
for (const s of site.spaces) { const g = s.leg ?? s; put([...g.lo], [...g.hi], {id: s.name, by: 'space'}); }
put([200.2, 5.6, 12.27], [204.9, 7.9, 17.0], {id: 'third-class stair F to E, bulkhead D round it', by: 'space'}); // #3311, #3287: el/feeder/cable/G-D-C-p went down through its steps
// Reserved by trades that have no runs file with solids.
const RES = new URL('./electrical-reserves.json', import.meta.url);
if (existsSync(RES)) for (const r of JSON.parse(readFileSync(RES, 'utf8'))) if (['stairs', 'crewspaces', 'fittings'].includes(r.who) && r.box && !['withdrawn', 'done'].includes(r.state)) { const b = typeof r.box === 'string' ? JSON.parse(r.box) : r.box; put(b.slice(0, 3), b.slice(3), {id: `#${r.id}`, by: r.who}); }

// 0 free, Infinity shut, else what it costs to go through there.
// A hot run keeps .15 from cables.
function meets(lo, hi, free, soft, hot) {
  let c = 0; stamp++; const w = hot ? HOTGAP - GAP : 0;
  for (let i = Math.floor(lo[0] - w + 20); i <= Math.floor(hi[0] + w + 20); i++) for (let j = Math.floor(lo[1] - w + 20); j <= Math.floor(hi[1] + w + 20); j++) for (let k = Math.max(0, Math.floor(lo[2] - w)); k <= Math.min(63, Math.floor(hi[2] + w)); k++) {
    const l = bins.get(key(i, j, k)); if (!l) continue;
    for (const b of l) { if (b.seen === stamp || b.off) continue; b.seen = stamp; const e = b.cable ? w : 0;
      if (b.lo[0] >= hi[0] + e || b.hi[0] <= lo[0] - e || b.lo[1] >= hi[1] + e || b.hi[1] <= lo[1] - e || b.lo[2] >= hi[2] + e || b.hi[2] <= lo[2] - e) continue;
      if (free?.some(f => (f.id === b.id || f.ids?.has(b.id)) && Math.hypot((lo[0] + hi[0]) / 2 - f.p[0], (lo[1] + hi[1]) / 2 - f.p[1], (lo[2] + hi[2]) / 2 - f.p[2]) < f.r)) continue;
      const s = soft?.(b); if (!s) return Infinity; c += s; }
  }
  return c;
}
export const whatMeets = (lo, hi, hot) => { const out = []; meets(lo, hi, null, b => { out.push(`${b.by}:${b.id} ${[0, 1, 2].map(k => Math.min(hi[k] - b.lo[k], b.hi[k] - lo[k]).toFixed(3)).join()}`); return 1; }, hot); return out; };
export const takeAway =id => { for (const l of bins.values()) for (const b of l) if (b.id === id) b.off = true; };
export const isFree =(lo, hi, free, hot) => meets(lo, hi, free, undefined, hot) === 0;
export const inShip = (lo, hi) => !!ship && ship.any(0, lo, hi);

// ---- the decks
const AIRLAW = readFileSync(new URL('../../ship/air.mjs', import.meta.url), 'utf8'), maps = new Map(), STOP = new Set(['stairs', 'lift', 'cargo', 'shaft', 'light', 'pool']);
const OUT = 0, PASS = 1, CREW = 2, LINED = 3, FINE = 4, AIR = 5, HOLLOW = 6, SHUT = 7, WELL = 8;
const LOW = ['tankTop', 'lowerOrlop', 'orlop'], I = x => Math.round((x - X0) / S), J = y => Math.round((y - Y0) / S);
export const px = i => X0 + i * S, py = j => Y0 + j * S;
function deckMap(d) {
  let m = maps.get(d); if (m) return m; const n = NI * NJ, type = new Uint8Array(n), wx = new Float32Array(n).fill(9), wy = new Float32Array(n).fill(9), below = new Float32Array(n);
  for (let i = 0; i < NI; i++) { const x = px(i); if (!stripsAt(d, x).length) continue; const h = deckHalf(d, x) - .3; for (let j = 0; j < NJ; j++) if (Math.abs(py(j)) < h) type[i * NJ + j] = LOW.includes(d) ? HOLLOW : PASS; }
  const area = r => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)), rs = P.rooms.filter(r => r.d === d).sort((a, b) => area(b.ring) - area(a.ring));
  const wall = (p, q) => { const near = 5; if (Math.abs(p[1] - q[1]) < .03) for (let i = Math.max(0, I(Math.min(p[0], q[0])) ); i <= Math.min(NI - 1, I(Math.max(p[0], q[0]))); i++) for (let j = Math.max(0, J(p[1]) - near); j <= Math.min(NJ - 1, J(p[1]) + near); j++) wx[i * NJ + j] = Math.min(wx[i * NJ + j], Math.abs(py(j) - p[1]));
    else if (Math.abs(p[0] - q[0]) < .03) for (let i = Math.max(0, I(p[0]) - near); i <= Math.min(NI - 1, I(p[0]) + near); i++) for (let j = Math.max(0, J(Math.min(p[1], q[1]))); j <= Math.min(NJ - 1, J(Math.max(p[1], q[1]))); j++) wy[i * NJ + j] = Math.min(wy[i * NJ + j], Math.abs(px(i) - p[0])); };
  for (const r of rs) {
    const xs = r.ring.map(p => p[0]), ys = r.ring.map(p => p[1]), x = (Math.min(...xs) + Math.max(...xs)) / 2, y = (Math.min(...ys) + Math.max(...ys)) / 2;
    let q = null; for (const p of [[x, y], ...r.ring.map(p => [p[0] + (x - p[0]) * .1, p[1] + (y - p[1]) * .1])]) { const g = site.room([p[0], p[1], deckZ(d, p[0], p[1]) + P.raisedAt(d, p[0], p[1]) + 1]); if (g?.id === r.id) { q = g; break; } }
    const c = lined.get(r.id), t = LOW.includes(d) || q?.hollow ? HOLLOW : q?.fine ? c?.lined && c.below != null ? LINED : FINE : CREW;
    for (let i = Math.max(0, I(Math.min(...xs))); i <= Math.min(NI - 1, I(Math.max(...xs))); i++) for (let j = Math.max(0, J(Math.min(...ys))); j <= Math.min(NJ - 1, J(Math.max(...ys))); j++) if (type[i * NJ + j] && inside(r.ring, px(i), py(j))) { type[i * NJ + j] = t; below[i * NJ + j] = c?.below ?? 0; }
    r.ring.forEach((p, k) => wall(p, r.ring[(k + 1) % r.ring.length]));
  }
  for (const w of plan.houses[d]?.walls ?? []) wall(w.p, w.q);
  // Which cells lie in the open air takes minutes to work out, so it is kept, by the shape of the deck.
  if (!LOW.includes(d)) {
    const file = new URL(`../../out/electrical-air-${d}-${createHash('sha1').update(type).update(AIRLAW).digest('hex').slice(0, 12)}.bin`, import.meta.url); let air;
    if (existsSync(file)) air = readFileSync(file); else { air = new Uint8Array(n); for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) if (type[i * NJ + j] === PASS && exposed(d, px(i), py(j))) air[i * NJ + j] = 1; writeFileSync(file, air); }
    for (let c = 0; c < n; c++) if (air[c]) type[c] = AIR;
  }
  for (const c of plan.cuts) { const up = DECKS[DECKS.indexOf(d) + 1]; if (c.deck !== d && c.deck !== up) continue; const stop = STOP.has(c.kind) && !(c.kind === 'pool'), well = c.kind === 'well' && c.deck === d; if (!stop && !well) continue;
    for (let i = Math.max(0, I(c.a)); i <= Math.min(NI - 1, I(c.b)); i++) for (let j = Math.max(0, J(c.lo)); j <= Math.min(NJ - 1, J(c.hi)); j++) if (inside(c.outline, px(i), py(j)) && type[i * NJ + j] !== SHUT) type[i * NJ + j] = stop ? SHUT : WELL; if (well) c.outline.forEach((p, k) => wall(p, c.outline[(k + 1) % c.outline.length])); }
  maps.set(d, m = {type, wx, wy, below}); return m;
}
const lined = new Map(JSON.parse(readFileSync(new URL('../runs/ceilings.json', import.meta.url), 'utf8')).rooms.map(r => [r.id, r]));
const cols = []; const floors = i => cols[i] ??= DECKS.filter(d => stripsAt(d, px(i)).length).map(d => ({d, z: deckZ(d, px(i))})).sort((a, b) => a.z - b.z);
export const kindAt = (d, x, y) => deckMap(d).type[I(x) * NJ + J(y)];
export const T = {OUT, PASS, CREW, LINED, FINE, AIR, HOLLOW, SHUT, WELL};
export const wallsAt = (d, x, y) => { const m = deckMap(d), c = I(x) * NJ + J(y); return [m.wx[c], m.wy[c]]; };

// What a metre costs here; Infinity where it cannot go. way: 0 along x, 1 along y, 2 up.
function ground(i, j, z, way, hw, hh, end) {
  const F = floors(i); let a = -1; for (let k = 0; k < F.length; k++) if (F[k].z <= z + .001) a = k; else break;
  const c = i * NJ + j;
  // The plate of a deck over it, .1 thick, from which it keeps clear unless it goes up through it.
  const up = F[a + 1], bottom = a >= 0 ? F[a].z : -9, cap = up ? up.z - .1 : 99, m0 = a >= 0 ? deckMap(F[a].d) : null, inPlate = z > cap - (way === 2 ? 0 : hh + .012) || way !== 2 && z < bottom + hh + .02;
  if (inPlate) { const e = z > cap - (way === 2 ? 0 : hh + .012) ? up : F[a], t = deckMap(e.d).type[c]; if (t === SHUT || t === OUT) return Infinity; if (t === WELL) return 1.1; if (way !== 2) return Infinity; if (e.d === 'tankTop') return Infinity; return 12; }
  if (!m0) return Infinity; const t = m0.type[c]; if (t === OUT || t === SHUT) return Infinity;
  const near = way === 0 ? m0.wx[c] : way === 1 ? m0.wy[c] : 9, w = Math.min(m0.wx[c], m0.wy[c]); let k;
  const u = (up ? up.z - .1 : bottom + 2.6) - z;
  if (t === WELL || t === HOLLOW) k = 1.1;
  else {
    k = t === PASS ? 1 : t === CREW ? 1.7 : t === LINED ? u + .1 + hh < m0.below[c] + .015 /* `below` counts from the surface of the deck, .1 over its underside */ ? 1.6 : 9 : t === FINE ? 6 : 12;
    if (end) k = 1.2; else if (way === 2 && w < hw + .15 && t !== AIR) k = 2; /* up or down close to a wall, behind its panel */ else if (u > .6 || z - hh < bottom + 2.02 /* heads */) k =way === 2 ? k * (w < hw + .15 ? 2 : 8) : k * 14; else if (u < -.05) k *= 3;
    else if (w > .35) k += .15;
  }
  if (near < hw + .055 || way === 2 && w < hw + .05) k += 7;
  return k;
}

// ---- directions
const D = []; for (const s of [1, -1]) D.push([s, 0, 0]); for (const s of [1, -1]) D.push([0, s, 0]); for (const s of [1, -1]) D.push([0, 0, s]); // 0..5
for (const a of [1, -1]) for (const b of [1, -1]) D.push([a, 0, b]); for (const a of [1, -1]) for (const b of [1, -1]) D.push([0, a, b]); for (const a of [1, -1]) for (const b of [1, -1]) D.push([a, b, 0]); // 6..17
D.push([0, 0, 1], [0, 0, -1]); // 18, 19: up and down with the width of a tray along x
const ND = D.length, LEN = D.map(d => Math.hypot(d[0] * S, d[1] * S, d[2] * SZ)), UNIT = D.map((d, k) => [d[0] * S / LEN[k], d[1] * S / LEN[k], d[2] * SZ / LEN[k]]);
const WAY = D.map(d => d[0] && d[1] ? 3 : d[0] ? 0 : d[1] ? 1 : 2);
const TURN = D.map((_, a) => D.map((_, b) => { const c = UNIT[a].reduce((s, v, k) => s + v * UNIT[b][k], 0); return Math.acos(Math.max(-1, Math.min(1, c))); }));
// A tray that turns aside and up in one bend leans over like a road in a curve and takes more room than was tried: so it turns level, or in its own upright plane.
const BANKS = D.map(a => D.map(b => (a[0] || a[1]) && (b[0] || b[1]) && (a[0] * b[1] !== a[1] * b[0] || a[0] * b[0] + a[1] * b[1] <= 0) && (a[2] !== 0 || b[2] !== 0)));
export const isLevel = (path, o) => !o.w || work({id: 'try', sys: 'el', what: 'tray', path, bend: o.r, size: [o.w, o.h], side: Math.abs(path[1][0] - path[0][0]) > .01 ? [0, 1, 0] : [1, 0, 0]}, 'electrical', () => {}).sides.every(s => Math.abs(s[2]) < .08);
export const dirOf = v => D.findIndex(d => d.every((q, k) => q === v[k]));

// Two tables that empty themselves between searches.
class Table { constructor(bits) { this.n = 1 << bits; this.k = new Float64Array(this.n); this.s = new Int32Array(this.n); this.v = new Float64Array(this.n); this.p = new Int32Array(this.n); this.now = 0; this.used = 0; }
  clear() { this.now++; this.used = 0; } at(k) { let h = (Math.imul(k % 4294967291 | 0, 2654435761) ^ Math.imul(k / 65536 | 0, 73856093)) >>> 0 & this.n - 1; while (this.s[h] === this.now && this.k[h] !== k) h = h + 1 & this.n - 1; if (this.s[h] !== this.now) { this.s[h] = this.now; this.k[h] = k; this.v[h] = NaN; this.p[h] = -1; this.used++; } return h; } }
const dist = new Table(23), memo = new Table(22);

// o: {ref(x), w, h | d, r, starts: [{p: [x,y,z], dir?, cost?, free?}], goal: {p, dir?, r?}, free, soft, lane, most}
export function route(o) {
  const flat = !!o.w, hw = flat ? o.w / 2 : o.d / 2, hh = flat ? o.h / 2 : o.d / 2, r = o.r ?? .15, cap = Math.ceil(r / SZ - 1e-6), Q = 2 * cap + 1, refs = new Float64Array(NI); for (let i = 0; i < NI; i++) refs[i] = o.ref(px(i));
  const K = (i, z) => Math.round((z - refs[i]) / SZ) + K0, Zz = (i, k) => refs[i] + (k - K0) * SZ, soft = o.soft, free = o.free;
  const ends = []; for (const g of o.goals ?? [o.goal]) { const i = I(g.p[0]), j = J(g.p[1]); ends.push({i, j, k: K(i, g.p[2]), dir: g.dir == null ? null : [].concat(g.dir), r: g.r ?? 0, up: g.up ?? 0, g}); }
  if (hasRust() && !o.bar && !o.soft && !o.lane && !o.dear) {
    const deckIndex = new Map(), decks = [];
    const floorsAll = [];
    for (let i = 0; i < NI; i++) {
      const col = floors(i);
      for (const f of col) if (!deckIndex.has(f.d)) { deckIndex.set(f.d, decks.length); decks.push({...deckMap(f.d), isTankTop: f.d === 'tankTop'}); }
      floorsAll.push(col);
    }
    const starts = o.starts.map(s => { const i = I(s.p[0]), j = J(s.p[1]); return {i, j, k: K(i, s.p[2]), dir: s.dir, cost: s.cost}; });
    const builtPath = ship ? fileURLToPath(new URL('../../out/electrical-built.bin', import.meta.url)) : '';
    const rr = rustRoute({o, refs, decks, deckIndex, floors: floorsAll, boxes: allBoxes, builtPath, starts, ends});
    if (!rr) return null;
    const raw = rr.pts.map(c => [px(c[0]), py(c[1]), Zz(c[0], c[2])]), path = [raw[0]];
    const split = (p, q0, ka, kb, deep) => { const m = (p[0] + q0[0]) / 2, zm = o.ref(m) + ((ka + kb) / 2 - K0) * SZ; if (deep < 7 && Math.abs(q0[0] - p[0]) > 1.6 && Math.abs(q0[1] - p[1]) < 1e-6 && ka === kb && Math.abs(zm - (p[2] + q0[2]) / 2) > .004) { const c = [m, p[1], zm]; split(p, c, ka, kb, deep + 1); split(c, q0, ka, kb, deep + 1); } else path.push(q0); };
    for (let m = 1; m < raw.length; m++) split(raw[m - 1], raw[m], rr.pts[m - 1][2], rr.pts[m][2], 0);
    return {path: path.map(p => p.map(c => +c.toFixed(4))), cost: rr.cost, start: rr.start, end: rr.end, dirs: rr.dirs, tries: rr.tries};
  }
  let field = null, far = 0;
  const h = (i, j, k) => { let b = 1e9; if (field) { const v = field.get(i * NJ + j) ?? far; for (const e of ends) b = Math.min(b, Math.max(0, Math.abs(k - e.k) * SZ - e.up)); return (v + b) * (o.greed ?? 1.15); } for (const e of ends) b = Math.min(b, Math.max(0, Math.hypot(i - e.i, j - e.j) * S * .35 + (Math.abs(i - e.i) + Math.abs(j - e.j)) * S * .65 - e.r) + Math.max(0, Math.abs(k - e.k) * SZ - e.up)); return b * (o.greed ?? 1.15); };
  dist.clear(); memo.clear(); const heapF = [], heapS = [];
  const push = (f, s) => { let i = heapF.length; heapF.push(f); heapS.push(s); while (i) { const p = i - 1 >> 1; if (heapF[p] <= f) break; heapF[i] = heapF[p]; heapS[i] = heapS[p]; i = p; } heapF[i] = f; heapS[i] = s; };
  const pop = () => { const s = heapS[0], f = heapF.pop(), t = heapS.pop(), n = heapF.length; if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && heapF[c + 1] < heapF[c]) c++; if (heapF[c] >= f) break; heapF[i] = heapF[c]; heapS[i] = heapS[c]; i = c; } heapF[i] = f; heapS[i] = t; } return s; };
  const step = (i, j, k, n) => { // cost of the piece that ends in this cell
    if (memo.used > memo.n * .75) memo.clear(); const m = memo.at(((i * NJ + j) * NK + k) * ND + n); if (!Number.isNaN(memo.v[m])) return memo.v[m];
    const d = D[n], way = WAY[n], a = i - d[0], b = j - d[1], z1 = Zz(i, k), z0 = Zz(a, k - d[2]), x1 = px(i), x0 = px(a), y1 = py(j), y0 = py(b); let c;
    const ax = flat ? way === 0 ? [.001, hw, hh] : way === 1 ? [hw, .001, hh] : way === 3 ? [hw * .71 + .01, hw * .71 + .01, hh] : n >= 18 ? [hw, hh, .001] : [hh, hw, .001] : [way === 0 ? .001 : hw, way === 1 ? .001 : hw, way === 2 ? .001 : hw];
    const by = ends.some(e => Math.abs(i - e.i) < 7 && Math.abs(j - e.j) < 7 && Math.abs(k - e.k) < 45);
    c = ground(i, j, z1, way === 3 ? 0 : way, way === 2 && flat ? Math.min(hw, hh) : hw, hh, by); if (way === 3 && c < Infinity) c = Math.max(c, ground(i, j, z1, 1, hw, hh, by));
    if (c < Infinity) {
      const lo = [Math.min(x0, x1) - ax[0], Math.min(y0, y1) - ax[1], Math.min(z0, z1) - ax[2]], hi = [Math.max(x0, x1) + ax[0], Math.max(y0, y1) + ax[1], Math.max(z0, z1) + ax[2]];
      const s = o.bar?.(x1, y1, z1) ? Infinity : meets(lo, hi, free, soft, o.hot); c = s === Infinity ? s : c + s / LEN[n];
      if (c < Infinity && ship && !o.blind) { const L = lo.map((v, k) => v + Math.min(.012, (hi[k] - v) / 2 - .001)) /* a cable of .02 must not shrink to less than nothing */, H = hi.map((v, k) => v - Math.min(.012, (v - lo[k]) / 2 - .001)), near = Math.min(...hi.map((v, k) => (v - lo[k]) / 2)), G = Math.min(.012, near - .02), /* thin cables keep .02 off an uptake */ hit = ship.any(4, lo.map(v => v + G), hi.map(v => v - G)) ? Infinity /* the plate of an uptake: nothing goes through that */ : ship.any(0, L, H) ? 25 : 0, face = way !== 0 && ship.any(1, L, H) || way !== 1 && ship.any(2, L, H) || way !== 2 && ship.any(3, L, H) ? 8 : 0; c += hit + face; }
      if (o.lane && c < Infinity && o.lane(i, j, z1, way)) c *= .55;
      if (o.dear && c < Infinity) c *= o.dear(x1, y1, z1); // 1, or how many times dearer to go there
    }
    memo.v[m] = c = c * LEN[n] * (n > 5 && n < 14 ? 1.35 : 1); return c; // slanting legs are for small steps
  };
  // The guide: what the way costs from each place to the goal if it only ran flat under this deck, at the best of a few heights. Worked back from the goal until a start is reached.
  if (o.guide) {
    const st = o.starts.map(s => [I(s.p[0]), J(s.p[1])]), a0 = Math.min(...st.map(s => s[0])), a1 = Math.max(...st.map(s => s[0])), b0 = Math.min(...st.map(s => s[1])), b1 = Math.max(...st.map(s => s[1])), want = new Set(st.map(s => s[0] * NJ + s[1])), bias = (i, j) => .8 * S * (Math.max(0, a0 - i, i - a1) + Math.max(0, b0 - j, j - b1));
    const open = new Map(), F = new Map(); let found = Infinity, last = 0; route.reach = null;
    for (const e of ends) { const R = Math.max(0, Math.round(e.r / S)); for (let i = e.i - R; i <= e.i + R; i++) for (let j = e.j - R; j <= e.j + R; j++) if (Math.hypot(i - e.i, j - e.j) <= R + .01) { const c = i * NJ + j; open.set(c, 0); push(bias(i, j), c); } }
    while (heapF.length) { const c = pop(), v = open.get(c); if (F.has(c)) continue; F.set(c, v); const j = c % NJ, i = (c - j) / NJ; last = v + bias(i, j); if (want.has(c) && found === Infinity) found = last; if (last > found + 3 || F.size > (flat || Math.max(0, a0 - ends[0].i, ends[0].i - a1) > 400 ? 6e5 : 1.5e5)) break; if (!route.reach || bias(i, j) < route.reach.h) route.reach = {h: +bias(i, j).toFixed(1), at: [+px(i).toFixed(1), +py(j).toFixed(1)]};
      for (let n = 0; n < 4; n++) { const a = i + D[n][0], b = j + D[n][1], q = a * NJ + b; if (a < 1 || b < 1 || a >= NI - 1 || b >= NJ - 1 || F.has(q)) continue; let w = Infinity; for (let m = 3; m <= 14 && w > 1.3 * S; m += m < 9 ? 1 : 2) w = Math.min(w, step(a, b, K0 - m, n)); if (w === Infinity) continue; const g = v + w; if (!(open.get(q) <= g)) { open.set(q, g); push(g + bias(a, b), q); } } }
    heapF.length = heapS.length = 0; if (found < Infinity) { field = F; far = 0; for (const v of F.values()) far = Math.max(far, v); far += 5; } else return null;
  }
  const code = (i, j, k, n, q) => (((i * NJ + j) * NK + k) * ND + n) * Q + q, slots = [];
  o.starts.forEach((s, w) => { const i = I(s.p[0]), j = J(s.p[1]), k = K(i, s.p[2]); if (i < 1 || j < 1 || i >= NI - 1 || j >= NJ - 1) return; const dirs = s.dir == null ? D.map((_, n) => n).filter(n => flat || n < 18) : [].concat(s.dir); for (const n of dirs) { const t = dist.at(code(i, j, k, n, cap)), v = s.cost ?? 0; if (!(dist.v[t] <= v)) { dist.v[t] = v; dist.p[t] = -2 - w; push(v + h(i, j, k), t); } } });
  let left = o.most ?? 1.6e6; route.near = {h: 1e9};
  while (heapF.length && left-- > 0 && dist.used < dist.n * .7) {
    const f = heapF[0], t = pop(), cd = dist.k[t], v = dist.v[t], q = cd % Q; let e = (cd - q) / Q; const n = e % ND; e = (e - n) / ND; const k = e % NK; e = (e - k) / NK; const j = e % NJ, i = (e - j) / NJ; if (f > v + h(i, j, k) + 1e-6) continue;
    const hv = (f - v) / (o.greed ?? 1.15); if (hv < route.near.h) route.near = {h: hv, at: [px(i), py(j), Zz(i, k)].map(q => +q.toFixed(2)), n};
    const L = (q - cap) * SZ, end = ends.find(g => (g.r ? Math.hypot(i - g.i, j - g.j) * S <= g.r && Math.abs(k - g.k) * SZ <= g.up + 1e-6 && (g.dir || n < 4) : i === g.i && j === g.j && k === g.k) && (!g.dir || g.dir.includes(n)) && L >= -1e-6);
    if (end && dist.p[t] >= 0) {
      const cells = []; let a = t; for (;;) { const c = dist.k[a], qq = c % Q; let b = (c - qq) / Q; const nn = b % ND; b = (b - nn) / ND; const kk = b % NK; b = (b - kk) / NK; const jj = b % NJ; cells.push([(b - jj) / NJ, jj, kk, nn]); if (dist.p[a] < 0) { slots.push(-2 - dist.p[a]); break; } a = dist.p[a]; } cells.reverse();
      const pts = [cells[0]]; for (let m = 1; m < cells.length - 1; m++) if (cells[m][3] !== cells[m + 1][3]) pts.push(cells[m]); pts.push(cells.at(-1));
      const raw = pts.map(c => [px(c[0]), py(c[1]), Zz(c[0], c[2])]), path = [raw[0]];
      // More points where the sheer leaves the straight line.
      const split = (p, q0, ka, kb, deep) => { const m = (p[0] + q0[0]) / 2, zm = o.ref(m) + ((ka + kb) / 2 - K0) * SZ; if (deep < 7 && Math.abs(q0[0] - p[0]) > 1.6 && Math.abs(q0[1] - p[1]) < 1e-6 && ka === kb && Math.abs(zm - (p[2] + q0[2]) / 2) > .004) { const c = [m, p[1], zm]; split(p, c, ka, kb, deep + 1); split(c, q0, ka, kb, deep + 1); } else path.push(q0); };
      for (let m = 1; m < raw.length; m++) split(raw[m - 1], raw[m], pts[m - 1][2], pts[m][2], 0);
      return {path: path.map(p => p.map(c => +c.toFixed(4))), cost: v, start: slots[0], end: end.g, dirs: [cells[0][3], cells.at(-1)[3]], tries: (o.most ?? 1.6e6) - left};
    }
    for (let m = 0; m < ND; m++) {
      if (!flat && m >= 18) break; const turn = TURN[n][m]; if (turn > 1.75) continue; let L2 = L, extra = 0;
      if (m !== n) { if (dist.p[t] < 0) continue; if (flat) { const A = WAY[n], B = WAY[m]; if (A === 2 && B === 2) continue; if (A === 3 && B === 2 || A === 2 && B === 3) continue; if (B === 2 && (m >= 18) !== (A === 1)) continue; if (A === 2 && B !== (n >= 18 ? 1 : 0)) continue; if (BANKS[n][m]) continue; }
        if (turn > .01) { const need = r * Math.tan(turn / 2); if (L < need - 1e-6) continue; L2 = -need; extra = (flat ? .5 : .28) * turn; } }
      const d = D[m], a = i + d[0], b = j + d[1], c = k + d[2]; if (a < 1 || b < 1 || c < 1 || a >= NI - 1 || b >= NJ - 1 || c >= NK - 1) continue;
      const w = step(a, b, c, m); if (w === Infinity) continue; const g = v + w + extra, qq = Math.max(0, Math.min(Q - 1, Math.floor((L2 + LEN[m]) / SZ + 1e-6) + cap)), s = dist.at(code(a, b, c, m, qq)); if (!(dist.v[s] <= g + 1e-9)) { dist.v[s] = g; dist.p[s] = t; push(g + h(a, b, c), s); }
    }
  }
  route.near.left = left; route.near.used = dist.used; route.near.open = heapF.length; return null;
}
// Is a way that was found before still clear of everything?
export function stillClear(path, o) {
  const run = work({id: 'try', sys: 'el', what: 'cable', path, bend: o.r, size: o.w ? [o.w, o.h] : o.d, side: Math.abs(path[1][0] - path[0][0]) > .01 ? [0, 1, 0] : [1, 0, 0]}, 'electrical', () => {});
  for (const g of legsOf(run)) { const n = Math.max(1, Math.ceil(g.L / .1 - 1e-6)); for (let q = 0; q < n; q++) { const p = t => g.a.map((v, k) => v + g.d[k] * g.L * t / n), h = legOf(p(q), p(q + 1), g.W ? [g.w, g.h] : g.R, g.W), e = Math.max(...g.d.map(Math.abs)) > .98 ? .008 : .032 /* a slanting piece is smaller than the box round it */; if (meets(h.lo.map(v => v + e), h.hi.map(v => v - e), o.free, undefined, o.hot)) return false; } }
  // Uptakes on the square line, as the search tries them: a rounded corner may brush a cell of .1 m that the plate only touches.
  const R = Math.max(.012, (o.d ?? o.h) / 2 - .02); if (ship) for (let i = 1; i < path.length; i++) { const a = path[i - 1], v = path[i].map((q, k) => q - a[k]), l = Math.hypot(...v), n = Math.max(1, Math.ceil(l / .05)), w = v.map(q => Math.abs(q) === Math.max(...v.map(Math.abs)) ? 0 : R); for (let q = 1; q < n; q++) { const p = a.map((c, k) => c + v[k] * q / n); if (ship.any(4, p.map((c, k) => c - w[k]), p.map((c, k) => c + w[k]))) return false; } }
  return true;
}
// Nearest lattice point, on a lattice that follows ref.
export const snap = (p, ref) => { const i = I(p[0]), z = ref(px(i)); return [+px(i).toFixed(4), +py(J(p[1])).toFixed(4), +(z + Math.round((p[2] - z) / SZ) * SZ).toFixed(4)]; };
export {work};
