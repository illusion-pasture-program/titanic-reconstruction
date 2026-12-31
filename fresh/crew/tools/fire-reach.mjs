// How long the way of the hose is from the nearest hydrant, by doors and stairs, to every room.
//
// The rule of 1912, Merchant Shipping Act 1894, s. 285 (2) and s. 432 (1): a hose, joined to the engines,
// that serves any part of the ship. No number, no length, nothing of bulkheads. That two jets must
// reach every place with the watertight doors shut came with the convention of January 1914 (text in
// The Shipbuilder, vol. 10). So a hose may go through an open bulkhead door here.
//
// The way goes over squares of .2 m, from a room to a passage only by a door or an open side, and
// through a bulkhead only by one of its doors. It ends at the first square of the room: what lies
// farther in is left to the jet. One hose is 60 ft, the length the sale of Olympic names most often.
//
//   node fresh/crew/tools/fire-reach.mjs           rooms no single hose reaches, by deck, with the reason
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {RUNS_AT} from '../../ship/networks.mjs';
import {deckZ, half, plan, roomAt, roomOf, rooms} from '../../ship/plan.mjs';
import {doors} from './doorways.mjs';

export const HOSE = 18.3, DECKS = ['B', 'C', 'D', 'E', 'F', 'G'];
const G = .2, X0 = -8, Y0 = -14.4, NX = Math.ceil(268 / G), NY = Math.ceil(28.8 / G), at = (i, j) => [X0 + i * G, Y0 + j * G];
const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), toSeg = (p, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], l = d[0] ** 2 + d[1] ** 2 || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / l)); return d2(p, [a[0] + d[0] * t, a[1] + d[1] * t]); };
const cross = (p, q, a, b) => { const o = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]); return o(p, q, a) * o(p, q, b) <= 0 && o(a, b, p) * o(a, b, q) <= 0; };

// The squares of a deck, and whether one may step from (i, j) to (a, b).
const floors = new Map(), floor = d => floors.get(d) ?? floors.set(d, lay(d)).get(d);
function lay(d) {
  const Z = x => deckZ(d, Math.max(-7, Math.min(255, x))), id = new Array(NX * NY).fill(null), near = new Map(), key = (x, y) => Math.floor(x) + ',' + Math.floor(y), byX = new Map();
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const [x, y] = at(i, j); if (Math.abs(y) <= half(x, Z(x) + 1) - .1) id[i * NY + j] = roomAt(d, x, y)?.id ?? 'way'; }
  const put = s => { const n = Math.max(1, Math.ceil(d2(s.a, s.b) / .5)), seen = new Set(); for (let k = 0; k <= n; k++) for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const q = key(s.a[0] + (s.b[0] - s.a[0]) * k / n + u, s.a[1] + (s.b[1] - s.a[1]) * k / n + v); if (seen.has(q)) continue; seen.add(q); if (!near.has(q)) near.set(q, []); near.get(q).push(s); } };
  for (const o of doors()) if (o.a && o.z0 < Z(o.a[0]) + 1 && o.z1 > Z(o.a[0]) + 1) put({a: o.a, b: o.b});
  for (const r of rooms) if (r.d === d) for (const w of roomOf(r.id).walls) for (const [a, b] of w.open) { const p = s => [w.p[0] + (w.q[0] - w.p[0]) * s / w.length, w.p[1] + (w.q[1] - w.p[1]) * s / w.length]; put({a: p(a), b: p(b), side: true}); }
  for (const b of plan.bulkheads) if (/^Bulkhead/.test(b.id) && b.h0 > Z(b.a[0]) + 1 && (b.z0 ?? -9) < Z(b.a[0]) + 1) for (let i = Math.floor((Math.min(b.a[0], b.b[0]) - X0) / G) - 1; i <= Math.ceil((Math.max(b.a[0], b.b[0]) - X0) / G) + 1; i++) { if (!byX.has(i)) byX.set(i, []); byX.get(i).push(b); }
  // A door serves the two places it stands between, and over its own breadth. Asked only whether it was near, one let the hose
  // slip past its post through the wall of a third room: into C-126 past the door of a closet.
  const across = (s, m) => { const l = d2(s.a, s.b) || 1, t = ((m[0] - s.a[0]) * (s.b[0] - s.a[0]) + (m[1] - s.a[1]) * (s.b[1] - s.a[1])) / l; return t > -.06 && t < l + .06; };
  const joins = (s, p, q) => { if (!s.of) { s.of = new Set(); const l = d2(s.a, s.b) || 1, n = [-(s.b[1] - s.a[1]) / l, (s.b[0] - s.a[0]) / l], who = (t, o) => roomAt(d, s.a[0] + (s.b[0] - s.a[0]) * t + n[0] * o, s.a[1] + (s.b[1] - s.a[1]) * t + n[1] * o)?.id ?? 'way'; for (const t of [.2, .5, .8]) for (const o of [.08, .2, .3]) for (const u of [.08, .2, .3]) { const a = who(t, o), b = who(t, -u); s.of.add(a + '|' + b).add(b + '|' + a); } } return p === q || s.of.has(p + '|' + q); };
  const go = (i, j, a, b) => { const e = id[a * NY + b]; if (!e) return false; const p = at(i, j), q = at(a, b), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], hole = f => (near.get(key(...m)) ?? []).some(s => f(s) && toSeg(m, s.a, s.b) < .25 && across(s, m) && joins(s, id[i * NY + j], e)); if ((byX.get(i) ?? []).some(w => cross(p, q, w.a, w.b)) && !hole(s => !s.side)) return false; return id[i * NY + j] === e || hole(() => true); };
  return {id, go};
}

// The stairs of the plan. The post office, the squash court, the baggage room of G and the ash places of E have no other way in.
// A stair is a chain of ends of flights: each flight as long as its slope, and from one flight to the next over the landing.
// Where an end lies level with a deck one steps off it, .3 m before the foot or beyond the head.
let climbs; const stairs = () => climbs ??= (() => {
  const ends = [], links = [];
  for (const c of [...plan.runs.map(r => r.c), ...plan.halls.map(h => h.c)]) { const mine = [];
    for (const f of c?.flights ?? []) { const l = d2(f.start, f.finish) || 1, u = [(f.finish[0] - f.start[0]) / l, (f.finish[1] - f.start[1]) / l], n = ends.length;
      for (const [p, z, s] of [[f.start, f.lo, -1], [f.finish, f.hi, 1]]) { const e = {p, z, off: [p[0] + u[0] * .3 * s, p[1] + u[1] * .3 * s], n: ends.length}; ends.push(e); mine.push(e); }
      links.push([n, n + 1, Math.hypot(l, f.hi - f.lo)]); }
    for (const a of mine) for (const b of mine) if (a.n < b.n && a.n >> 1 !== b.n >> 1 && Math.abs(a.z - b.z) < .15) links.push([a.n, b.n, d2(a.p, b.p)]); }
  const next = ends.map(() => []); for (const [a, b, w] of links) { next[a].push([b, w]); next[b].push([a, w]); }
  // The deck an end is level with, and the square there.
  for (const e of ends) for (const d of DECKS) if (Math.abs(deckZ(d, e.p[0]) - e.z) < .35) { const c = Math.round((e.off[0] - X0) / G) * NY + Math.round((e.off[1] - Y0) / G); if (floor(d).id[c]) e.on = {d, c}; }
  return {ends, next};
})();

// For each room of deck `d`: metres of hose from the nearest of `hydrants` ({id, deck, at, turn}), and which that is.
// Hydrants of other decks count too, by the stairs.
export function hoseWays(d, hydrants, most = 90 /* m, no farther is looked */) {
  const N = NX * NY, S = stairs(), dist = new Float64Array(N * DECKS.length + S.ends.length).fill(Infinity), from = new Map(), bins = [], foot = N * DECKS.length, off = new Map();
  for (const e of S.ends) if (e.on) { const c = DECKS.indexOf(e.on.d) * N + e.on.c; off.set(c, [...off.get(c) ?? [], e.n]); }
  const push = (c, v, by) => { if (v >= dist[c] - 1e-9) return; dist[c] = v; from.set(c, by); (bins[Math.floor(v / .1)] ??= []).push(c); };
  for (const p of hydrants) { const k = DECKS.indexOf(p.deck ?? d), i = Math.round((p.at[0] + Math.cos(p.turn ?? 0) * .3 - X0) / G), j = Math.round((p.at[1] + Math.sin(p.turn ?? 0) * .3 - Y0) / G); if (floor(DECKS[k]).id[i * NY + j]) push(k * N + i * NY + j, 0, p.id); }
  for (let b = 0; b < bins.length && b < most * 10; b++) for (const c of bins[b] ?? []) { if (Math.floor(dist[c] / .1) !== b) continue; const by = from.get(c);
    if (c >= foot) { const e = S.ends[c - foot]; for (const [n, w] of S.next[e.n]) push(foot + n, dist[c] + w, by); if (e.on) push(DECKS.indexOf(e.on.d) * N + e.on.c, dist[c] + .3, by); continue; }
    for (const n of off.get(c) ?? []) push(foot + n, dist[c] + .3, by);
    const k = Math.floor(c / N), base = k * N, j = (c - base) % NY, i = (c - base - j) / NY, {go} = floor(DECKS[k]);
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (go(i, j, i + u, j + v)) push(base + (i + u) * NY + j + v, dist[c] + G, by);
    for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (go(i, j, i + u, j) && go(i + u, j, i + u, j + v) && go(i, j, i, j + v)) push(base + (i + u) * NY + j + v, dist[c] + G * Math.SQRT2, by); }
  const {id} = floor(d), base = DECKS.indexOf(d) * N, best = new Map(); for (let c = 0; c < N; c++) if (id[c] && id[c] !== 'way') { const o = best.get(id[c]), v = dist[base + c]; if (!o || v < o.way) best.set(id[c], {way: v, by: from.get(base + c) ?? null}); }
  return best;
}

// The rooms of `need` ({id, mid}) that one hose does not reach: {room, way, by, why}.
export function beyond(d, hydrants, need) {
  const best = hoseWays(d, hydrants);
  return need.map(r => ({room: r.id, mid: r.mid, ...(best.get(r.id) ?? {way: Infinity, by: null})})).filter(r => r.way > HOSE).map(r => ({...r, why: r.way === Infinity ? 'no way by a door or a stair of the plan' : r.way <= 2 * HOSE ? 'two hoses joined reach it' : 'too far for two hoses'}));
}
// All hydrants of the lists that stand indoors, with the one passage.mjs draws.
export function indoors() {
  const read = f => JSON.parse(readFileSync(new URL(f, RUNS_AT), 'utf8')), p = read('plumbing-fresh.json').entries.find(e => e.id === 'salt/hydrant/passage');
  return [...read('fire-gear.json').places.filter(p => p.deck !== 'A' && p.deck !== 'boat' && (!p.where || /well/.test(p.where)) /* the houses of C open on the wells */), ...p?.at ? [{id: p.id, deck: 'E', at: p.at}] : []];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {wanted} = await import('./fire-gear-runs.mjs'), all = indoors();
  for (const d of DECKS) { const need = wanted(d), out = beyond(d, all, need), T = {}; for (const r of out) (T[r.why] ??= []).push(`${r.room} ${r.way === Infinity ? '' : r.way.toFixed(0)}`.trim()); console.log(`${d}: ${out.length} of ${need.length} rooms beyond one hose`); for (const k in T) console.log(`   ${k}, ${T[k].length}: ${T[k].join(', ')}`); }
}
