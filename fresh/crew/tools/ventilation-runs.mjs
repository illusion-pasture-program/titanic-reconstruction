// Lays the air of the people of the ship: from the shafts marked V beside the boiler
// casings, and from the fans aft and in the bow, to every room that got air by a fan, and
// from every lavatory, bathroom, pantry and galley back.
//
//   node fresh/crew/tools/ventilation-runs.mjs            lays, tells, writes the list
//   node fresh/crew/tools/ventilation-runs.mjs --dry      only tells
//   node fresh/crew/tools/ventilation-runs.mjs --map E    a picture of one deck as text
//
// It writes only groups with `laid: 'air'` in crew/runs/ventilation.json, at the end of the
// list, and never touches another. After it, holes are named by the same rule as everywhere.
//
// How the makers did it (The Shipbuilder, scans p0137 to p0140, Mauretania; `similar`):
// main trunks down the light-and-air spaces beside the casings; trunks athwartships from
// them; branches fore and aft below the beams; a louvre to each stateroom. The mains and
// shafts of this ship are on her plans; nearly all branches here are inferred.
//
// Sizes. Air: ventilation-rooms.mjs. Speed: shafts and mains to 7.5 m/s, branches to 5,
// the last piece to a room 4. No source gives the speeds of this ship. They are what brings
// the air of all rooms through the shafts that the plans show.
//
// The way of a trunk is found on a grid under each deck, .1 in plan and .05 in depth. A
// trunk keeps clear of steel, of all other runs, of openings, of walls it goes along, and
// high enough for a head. Passages are cheap, rooms dear, bulkheads dearest. Where two ways
// come together they are one trunk. Supply first, then foul air.
//
// `flow: 'out'`: the air goes against the path, from the room to the fan. `from` then names
// the piece nearer to the fan. `air` is in cubic metres a second.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {pathToFileURL} from 'node:url';
import {LISTS, plain, overFlights} from '../../ship/networks.mjs';
import {work} from '../../ship/systems.mjs';
import * as P from '../../ship/plan.mjs';
import {exposed} from '../../ship/air.mjs';
import {bitsOf, clashes, counts, flangeBits} from './runs-clash.mjs';
import {bodies, looked, field} from './steel-cross.mjs';
import {holes} from './runs-finish.mjs';
import {doors} from './doorways.mjs';
import {SITES, boxesOf as gearOf} from '../../ship/trades/hand-doors-sites.mjs';
import {need, volume, box, served, AREA, PHOTO} from './ventilation-rooms.mjs';

const {deckZ, deckHalf, stripsAt, above, plan, rooms, inside} = P, has = k => process.argv.includes(k), dry = has('--dry');
const FILE = new URL('../runs/ventilation.json', import.meta.url), url = n => new URL(`../runs/${n}.json`, import.meta.url);
const list = JSON.parse(readFileSync(FILE, 'utf8')), kept = {...list, groups: list.groups.filter(g => g.laid !== 'air')};
const others = LISTS.flatMap(n => { try { return plain(n, n === 'ventilation' ? structuredClone(kept) : JSON.parse(readFileSync(url(n), 'utf8'))); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } });
const byId = new Map(others.map(e => [e.id, e]));
const r3 = v => Math.round(v * 1e3) / 1e3, t0 = Date.now(), tell = t => console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(4)}s ${t}`);

// --- the grid -------------------------------------------------------------------------
const S = .1, X0 = 0, Y0 = -14.6, NX = 2520, NY = 292, H = .05;
const DECKS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'], TOP = {A: .27, B: .29, C: .366, D: .366, E: .366, F: .366, G: .366}, BINS = {A: 11, B: 11, C: 9, D: 12, E: 9, F: 6, G: 3};
const ci = x => Math.floor((x - X0) / S), cj = y => Math.floor((y - Y0) / S), cx = i => X0 + (i + .5) * S, cy = j => Y0 + (j + .5) * S;
const SMALL = {w: .3, r: 1}, mids = d => BINS[d] - 2; // centre levels 1 .. BINS-2, the least height being three bins
const depthOf = (d, k) => TOP[d] + (k + .5) * H;
const exists = (d, x) => stripsAt(d, x).length > 0;
const boxes = []; // every obstacle: [x0, x1, y0, y1, z0, z1]
const cells = new Map(), key = (x, y) => Math.floor(x) * 1000 + Math.floor(y) + 500;
function obstacle(b) { const n = boxes.push(b) - 1; for (let x = Math.floor(b[0]); x <= Math.floor(b[1]); x++) for (let y = Math.floor(b[2]); y <= Math.floor(b[3]); y++) { const k = x * 1000 + y + 500; (cells.get(k) ?? cells.set(k, []).get(k)).push(n); } }
const hits = (b, skip) => { for (let x = Math.floor(b[0]); x <= Math.floor(b[1]); x++) for (let y = Math.floor(b[2]); y <= Math.floor(b[3]); y++) for (const n of cells.get(x * 1000 + y + 500) ?? []) { const o = boxes[n]; if (!o.dead && o[0] < b[1] && o[1] > b[0] && o[2] < b[3] && o[3] > b[2] && o[4] < b[5] && o[5] > b[4] && !skip?.(o)) { stop = o.id ?? o.of; return true; } } return false; };
let stop = ''; // what was in the way last
const GAP = .012;
for (const e of others) if (counts(e)) for (const b of (w => [...bitsOf(w), ...flangeBits(w)])(work(e))) obstacle(Object.assign([b.lo[0] - GAP, b.hi[0] + GAP, b.lo[1] - GAP, b.hi[1] + GAP, b.lo[2] - GAP, b.hi[2] + GAP], {id: e.id}));
for (const m of looked()) for (const b of bodies(m)) obstacle(Object.assign([b.lo[0] - .008, b.hi[0] + .008, b.lo[1] - .008, b.hi[1] + .008, b.lo[2] - .004, b.hi[2] + .004], {of: m.id}));
// The doorways: the opening, and the square through which its leaf swings, to both sides. A
// watertight door also keeps the way of its plate, up into its raised place or beside the
// opening, its guides and what works it.
const LEAF = 2.02;
for (const o of doors()) { const x = [o.a[0], o.b[0]], y = [o.a[1], o.b[1]], g = o.wt ? .35 : .06, h = o.z1 - o.z0, out = o.wt ? h + .1 : 0; obstacle(Object.assign([Math.min(...x) - g, Math.max(...x) + g, Math.min(...y) - (o.wt ? out : g), Math.max(...y) + (o.wt ? out : g), o.z0, o.z1 + (o.wt ? out : .01)], {of: 'doorway/' + o.id})); }
// The hand-worked ones slide sideways: their keeper gives the boxes of plate, shaft and way.
for (const s of SITES) for (const [k, b] of Object.entries(gearOf(s))) obstacle(Object.assign([b[0], b[3], b[1], b[4], b[2], b[5]], {of: `hand door ${s.id} ${k}`}));
for (const d of DECKS) for (const l of plan.houses[d]?.leaves ?? []) { const w = (l.width ?? .7) / 2 + .02, X = Math.abs(l.dx) * w + Math.abs(l.dy) * 2 * w, Y = Math.abs(l.dy) * w + Math.abs(l.dx) * 2 * w, z = deckZ(d, l.cx, l.cy); obstacle(Object.assign([l.cx - X, l.cx + X, l.cy - Y, l.cy + Y, z, z + LEAF + .01], {of: `leaf/${d}/${l.room}`})); }
// "These trunk-ways, of course, should not pierce water-tight bulkheads" (Holms, Practical
// Shipbuilding, Art. 666). The V shafts say the same of this ship: one stands in every
// compartment between bulkheads D and K. So no duct goes through one, up to its top; the parts
// without a shaft are fed from the deck above it.
const BULK = plan.bulkheads.filter(b => DECKS.includes(b.d) && /^Bulkhead/.test(b.id) && Math.hypot(b.a[0] - b.b[0], b.a[1] - b.b[1]) > .05);
for (const b of BULK) obstacle(Object.assign([Math.min(b.a[0], b.b[0]) - .03, Math.max(b.a[0], b.b[0]) + .03, Math.min(b.a[1], b.b[1]) - .03, Math.max(b.a[1], b.b[1]) + .03, deckZ(b.d, b.a[0], b.a[1]) - .05, deckZ(above(b.d), b.a[0], b.a[1])], {of: `${b.id} on ${b.d}`}));
// The new line of the steam pipe to the steering engines, kept free for `steel-runs`: 3.93 to
// port, .50 under D. To go once the pipe lies there in runs/machinery.json.
for (let x = 8; x < 67; x++) { const z = deckZ('D', x + .5, 3.93) - .5; obstacle(Object.assign([x, x + 1, 3.78, 4.08, z - .15, z + .15], {of: 'steam/steering, its new line'})); }
tell(`${boxes.length} bodies in the way`);

const D = {}; // one record for each deck
const zoneOf = new Map(), zones = r => zoneOf.get(r) ?? zoneOf.set(r, zone(r)).get(r), zone = r => /passage|corridor|access|circulation|crew|third|firemen|store|lavator|toilet|closet|washroom|pantry|galley|linen|service|steward|engineering staff|quarters|kitchen/i.test(r.purpose ?? '') ? 'plain' : 'fine';
for (const d of DECKS) {
  const up = above(d), n = NX * NY, g = D[d] = {d, up, base: new Uint8Array(n * BINS[d]), wallX: new Uint8Array(n), wallY: new Uint8Array(n), wall: new Uint8Array(n), block: new Uint8Array(n), hard: new Uint8Array(n), lintel: new Uint8Array(n), tall: new Uint8Array(n), post: new Uint8Array(n) /* the feet and heads of upright pieces: dear to all others */, room: new Int16Array(n).fill(-1)};
  rooms.forEach((r, q) => { if (r.d !== d) return; const [a, b, lo, hi] = box(r); for (let i = Math.max(0, ci(a)); i <= ci(b); i++) for (let j = Math.max(0, cj(lo)); j <= Math.min(NY - 1, cj(hi)); j++) if (inside(r.ring, cx(i), cy(j)) && (g.room[j * NX + i] < 0 || AREA(rooms[g.room[j * NX + i]]) > AREA(r))) g.room[j * NX + i] = q; });
  for (let i = 0; i < NX; i++) {
    const x = cx(i), ok = exists(d, x) && exists(up, x), half = ok ? Math.min(deckHalf(d, x), deckHalf(up, x)) - .32 : 0;
    for (let j = 0; j < NY; j++) { const y = cy(j), c = j * NX + i; if (!ok || Math.abs(y) > half) g.block[c] = 1; else if ((d === 'A' || d === 'B' || d === 'C') && g.room[c] < 0 && exposed(d, x, y)) g.block[c] = 1; }
  }
  const strip = (p, q, A, half) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.ceil(l / .05)); for (let t = 0; t <= m; t++) { const i = ci(p[0] + (q[0] - p[0]) * t / m), j = cj(p[1] + (q[1] - p[1]) * t / m); for (let u = -half; u <= half; u++) for (let v = -half; v <= half; v++) if (i + u >= 0 && i + u < NX && j + v >= 0 && j + v < NY) A[(j + v) * NX + i + u] = 1; } };
  for (const w of plan.houses[d]?.walls ?? []) { const dx = Math.abs(w.q[0] - w.p[0]), dy = Math.abs(w.q[1] - w.p[1]); strip(w.p, w.q, g.wall, 0); if (dx > 2 * dy) strip(w.p, w.q, g.wallX, 0); else if (dy > 2 * dx) strip(w.p, w.q, g.wallY, 0); }
  for (const b of BULK) if (b.d === d) { strip(b.a, b.b, g.hard, 0); strip(b.a, b.b, g.block, 0); }
  // The place over a door, to both sides of it: there a mouth is best (Fig. 111 has a panel there,
  // E 89 and E 90 show none on the other three walls).
  for (const l of plan.houses[d]?.leaves ?? []) { const w = (l.width ?? .7) / 2 + .1, X = Math.abs(l.dx) * w + Math.abs(l.dy) * .35, Y = Math.abs(l.dy) * w + Math.abs(l.dx) * .35; for (let i = Math.max(0, ci(l.cx - X)); i <= ci(l.cx + X); i++) for (let j = Math.max(0, cj(l.cy - Y)); j <= cj(l.cy + Y); j++) g.lintel[j * NX + i] = 1; }
  for (const i of plan.houses[d]?.items ?? []) if (/wardrobe|locker/i.test(i.kind)) { const C = Math.abs(Math.cos(i.angle ?? 0)), T = Math.abs(Math.sin(i.angle ?? 0)), l = (i.length ?? .5) / 2 + .12, h = (i.breadth ?? .5) / 2 + .15, X = l * C + h * T, Y = l * T + h * C; for (let u = Math.max(0, ci(i.x - X)); u <= Math.min(NX - 1, ci(i.x + X)); u++) for (let v = Math.max(0, cj(i.y - Y)); v <= Math.min(NY - 1, cj(i.y + Y)); v++) g.tall[v * NX + u] = 1; }
  for (const c of plan.cuts) if (c.deck === up) for (let i = Math.max(0, ci(c.a + .01)); i <= Math.min(NX - 1, ci(c.b - .01)); i++) for (let j = Math.max(0, cj(c.lo + .01)); j <= Math.min(NY - 1, cj(c.hi - .01)); j++) g.block[j * NX + i] = 1;
  rooms.forEach((r, q) => { if (r.d === d && /shaft|lift|trunk|casing|chain|cold|mutton|fish|beef|poultry|bacon|milk|ice|egg|hatch|tank|bunker|coal/i.test((r.purpose ?? '')) && !/service|office|notice/i.test(r.purpose)) for (let c = 0; c < n; c++) if (g.room[c] === q) g.block[c] = 1; });
}
// Bodies into the bins under each deck.
function burn(d, b) {
  const g = D[d], up = g.up; g.age = (g.age ?? 0) + 1; for (let i = Math.max(0, ci(b[0])); i <= Math.min(NX - 1, ci(b[1])); i++) { const x = cx(i); if (!exists(up, x)) continue; for (let j = Math.max(0, cj(b[2])); j <= Math.min(NY - 1, cj(b[3])); j++) {
    const z = deckZ(up, x, cy(j)) - TOP[d], k0 = Math.max(0, Math.floor((z - b[5]) / H)), k1 = Math.min(BINS[d] - 1, Math.floor((z - b[4]) / H)); for (let k = k0; k <= k1; k++) g.base[(k * NY + j) * NX + i] = 1; } }
}
const near = b => { const x = Math.min(251, Math.max(1, (b[0] + b[1]) / 2)); return DECKS.filter(d => exists(D[d].up, x) && b[5] > deckZ(D[d].up, x) - 1.4 && b[4] < deckZ(D[d].up, x) + .1); };
for (const b of boxes) for (const d of near(b)) burn(d, b);
// The way in of the restaurant's fan, laid below: kept clear.
// It stands where it clears the flue, the feeders and the pipes on its whole height.
const INLET = {at: [81.87, -.55], w: 0};
for (const w of [.46, .4, .36, .3]) { let best = 1; for (let x = 81.3; x < 82.5; x += .02) for (let y = -1.2; y < .4; y += .02) { const h = w / 2 + .008, d = Math.hypot(x - 81.86, y + .55); if (d < best && !hits([x - h, x + h, y - h, y + h, 20.36, 29.92])) { best = d; INLET.at = [r3(x), r3(y)]; INLET.w = w; } } if (INLET.w) break; }
tell(`way in of the restaurant's fan at ${INLET.at}, ${INLET.w} m square, ${stop}`);
for (const z of [22, 24.5, 27]) { const [x, y] = INLET.at, h = INLET.w / 2 + .02, b = [x - h, x + h, y - h, y + h, z - 2.5, z + 2.5]; obstacle(b); for (const d of near(b)) burn(d, b); }
tell('grids are made');
// --at A,177.48,-3.95: what is in the way there, and in which levels.
{ const k = process.argv.indexOf('--at'); if (k > 0) { const [d, x, y] = process.argv[k + 1].split(','), z = deckZ(D[d].up, +x, +y); for (let i = ci(+x) - 3; i <= ci(+x) + 3; i++) console.log(i, [-2, -1, 0, 1, 2].map(j => Array.from({length: BINS[d]}, (_, k) => D[d].base[(k * NY + cj(+y) + j) * NX + i]).join('')).join(' ')); for (const b of boxes) if (b[0] < +x + .3 && b[1] > +x - .3 && b[2] < +y + .3 && b[3] > +y - .3 && b[5] > z - 1 && b[4] < z) console.log(b.id ?? b.of, b.map(v => v.toFixed(3)).join(' '), 'under the deck', (z - b[4]).toFixed(3)); process.exit(0); } }

// Room of a trunk about a cell: w across, h bins about the level k, going along x or y.
function fits(d, i, j, k, w, h, alongX) {
  const g = D[d], r = Math.max(0, Math.ceil(w / 2 / S - .5 - 1e-9)), hb = (Math.round(h / H) - 1) / 2; if (k - hb < 0 || k + hb > BINS[d] - 1) return false;
  for (let u = -r; u <= r; u++) { const a = alongX ? i : i + u, b = alongX ? j + u : j; if (a < 0 || b < 0 || a >= NX || b >= NY) return false; const c = b * NX + a; if (g.block[c] || (alongX ? g.wallX : g.wallY)[c]) return false; for (let q = k - hb; q <= k + hb; q++) if (g.base[q * NX * NY + c]) return false; }
  return true;
}
// Free ways of the least trunk, and how easy each cell is for a broad one. Kept until
// something new is laid on that deck.
const known = new Map();
function ways(d, i0, i1) {
  const name = `${d} ${i0} ${i1}`, was = known.get(name); if (was?.age === D[d].age) return was;
  const g = D[d], n = i1 - i0, K = BINS[d], L = n * NY, free = [new Uint8Array(L * K), new Uint8Array(L * K)], easy = [new Uint8Array(L * K), new Uint8Array(L * K)];
  for (let k = 1; k <= mids(d); k++) for (const X of [0, 1]) {
    const W = X ? g.wallY : g.wallX, m = new Uint8Array(L); for (let j = 0; j < NY; j++) for (let i = 0; i < n; i++) { const c = j * NX + i + i0, N = NX * NY; m[j * n + i] = g.block[c] | W[c] | g.base[(k - 1) * N + c] | g.base[k * N + c] | g.base[(k + 1) * N + c]; }
    const step = X ? 1 : n, F = free[X], Z = easy[X], o = k * L; for (let s = 3 * step; s < L - 3 * step; s++) { if (m[s] | m[s - step] | m[s + step]) continue; F[o + s] = 1; if (m[s - 2 * step] | m[s + 2 * step]) continue; Z[o + s] = m[s - 3 * step] | m[s + 3 * step] ? 1 : 2; }
  }
  const out = {free, easy, age: g.age}; known.set(name, out); return out;
}

// --- finding the way ---------------------------------------------------------------------
// Costs in twentieths of a metre of passage. States: cell, level, way (0 +x, 1 -x, 2 +y, 3 -y).
const DI = [1, -1, 0, 0], DJ = [0, 0, 1, -1], TURN = 14, WALL = 5, HARD = 240;
// A place where nothing broader than .3 passes throttles all that lies behind it: worth a way round.
const NARROW = +(process.env.NARROW ?? 12);
// A room that wants more than one trunk brings gets two or three mouths, this far from each other.
const APART = 6, BIG = new Map(); rooms.forEach((r, q) => { const v = need(r); if (v.list !== 'fan' || r.id === 'd-galley' || r.id === 'd-second' /* the after shaft, beside it, brings it all by one */) return; const n = Math.min(3, Math.ceil(volume(r) * v.rate / 3600 / 1.1)); if (n > 1) BIG.set(q, n); });
console.log('rooms with more than one mouth:', [...BIG].map(([q, n]) => `${rooms[q].id} ${n}`).join(', '));
let high = true; // supply lies high, foul air under it, so that they can cross
// Once all that is wanted is found the search ends, or when for long nothing more was.
function flood(d, i0, i1, sources, {goals = null, wanted = null, skip = new Set()} = {}) {
  let left = (goals?.size ?? 0) + (wanted?.size ?? 0), news = 0;
  const g = D[d], n = i1 - i0, K = BINS[d], {free, easy} = ways(d, i0, i1), N = n * NY * K * 4, dist = new Int32Array(N).fill(1 << 30), from = new Int32Array(N).fill(-1), bucket = [], put = (s, v, p) => { if (v < dist[s]) { dist[s] = v; from[s] = p; (bucket[v] ??= []).push(s); } };
  const st = (i, j, k, q) => ((k * NY + j) * n + i - i0) * 4 + q, found = new Map(), at = new Map(), over = new Map();
  // A trunk under which a tall man stoops is dear.
  const poor = new Map(), more = new Map(), CLEAR = 2.15 /* the middle of a mouth over a wardrobe, 2.05 high, or a door */, room1 = deckZ(g.up, cx((i0 + i1) >> 1)) - deckZ(d, cx((i0 + i1) >> 1));
  const xm = Math.min(245, Math.max(5, cx((i0 + i1) >> 1))), low = Array.from({length: K}, (_, k) => deckZ(g.up, xm) - deckZ(d, xm) - depthOf(d, k) - .075 < 1.95 ? 3 : 0);
  for (const [q, s] of sources.entries()) for (const [i, j, k, w] of s.cells) if (i >= i0 && i < i1 && free[w >> 1][(k * NY + j) * n + i - i0]) put(st(i, j, k, w), s.cost ?? 0, -2 - q);
  const base = g.cost ??= Uint8Array.from(g.room, q => q < 0 ? 2 : zones(rooms[q]) === 'plain' ? 6 : 12), room = g.room, post = g.post;
  const mult = (c, X, s) => base[c] + (2 - easy[X][s]) * (room[c] < 0 ? 3 : 1) + (easy[X][s] ? 0 : NARROW) + (post[c] ? 400 : 0);
  for (let v = 0; v < bucket.length; v++) { const B = bucket[v]; if (!B) continue; if (!left || v > news + 2500 + 200 * NARROW) break; for (let u = 0; u < B.length; u++) {
    const s = B[u]; if (dist[s] !== v) continue; const w = s & 3, a = s >> 2, m = a % n, i = m + i0, k = Math.floor(a / (n * NY)), j = Math.floor(a / n) % NY, c = j * NX + i, X = w >> 1, q = g.room[c];
    if (goals?.has(c) && !at.has(c)) { at.set(c, s); left--; news = v; }
    // Not low over a wardrobe or a door, if the room has any other place.
    const tight = q >= 0 && (g.tall[c] || g.lintel[c]) && room1 - depthOf(d, k) < CLEAR; if (tight && !g.wall[c] && !poor.has(q)) poor.set(q, s);
    if (q >= 0 && !g.wall[c] && !found.has(q) && !tight) { found.set(q, s); if (!wanted || wanted.has(q)) { news = v; if (wanted) left--; } }
    // Over its door, where that is no more than some six metres farther; in the two second-class
    // rooms known from photographs (E 89, E 90), which show none elsewhere, however far.
    if (q >= 0 && g.lintel[c] && !g.wall[c] && !over.has(q) && !tight && v < dist[found.get(q)] + (/^e-2s1[89]$/.test(rooms[q].id) ? 2400 : 120)) over.set(q, s);
    if (q >= 0 && !g.wall[c] && !tight && BIG.has(q)) (more.get(q) ?? more.set(q, []).get(q)).push(s);
    // A room as it stands in a photograph, or another that is no thoroughfare: as far as its wall.
    if (q >= 0 && !g.wall[c] && (PHOTO.has(rooms[q].id) || skip.has(q))) continue;
    for (const t of X ? [0, 1] : [2, 3]) if (free[t >> 1][a]) put(st(i, j, k, t), v + TURN, s);
    { const I = i + DI[w], J = j + DJ[w]; if (I >= i0 && I < i1 && J >= 0 && J < NY) { const e = (k * NY + J) * n + I - i0, C = J * NX + I; if (free[X][e]) put(e * 4 + w, v + mult(C, X, e) + (g.wall[C] && !g.wall[c] ? WALL : 0) + (g.hard[C] && !g.hard[c] ? HARD : 0) + (high ? k > 2 ? 1 : 0 : k < 4 || k > 6 ? 1 : 0) + low[k], s); } }
    for (const dk of [-1, 1, -2, 2]) { const L = Math.abs(dk) + 2, kk = k + dk; if (kk < 1 || kk > mids(d)) continue; let ok = true, sum = 8; for (let t = 1; t <= L && ok; t++) { const I = i + DI[w] * t, J = j + DJ[w] * t; if (I < i0 || I >= i1 || J < 0 || J >= NY || g.wall[J * NX + I]) { ok = false; break; } for (let y = Math.min(k, kk); y <= Math.max(k, kk); y++) if (!free[X][(y * NY + J) * n + I - i0]) ok = false; if (ok) sum += mult(J * NX + I, X, (kk * NY + J) * n + I - i0); } if (ok) put(st(i + DI[w] * L, j + DJ[w] * L, kk, w), v + sum, s); }
  } bucket[v] = undefined; }
  const cell = s => { const a = s >> 2, m = a % n; return {i: m + i0, j: Math.floor(a / n) % NY, k: Math.floor(a / (n * NY)), w: s & 3}; };
  for (const [q, s] of poor) if (!found.has(q)) found.set(q, s);
  for (const [q, s] of over) found.set(q, s);
  // The other mouths of a large room: the nearest way in that is APART from those it has.
  const mouths = q => { const L = found.has(q) ? [found.get(q)] : []; if (!L.length) return L; const n = BIG.get(q) ?? 1; for (const s of [...more.get(q) ?? []].sort((a, b) => dist[a] - dist[b])) { if (L.length >= n) break; const c = cell(s); if (L.every(o => { const p = cell(o); return Math.hypot(p.i - c.i, p.j - c.j) * S > APART; })) L.push(s); } return L; };
  return {d, dist, from, found, at, cell, mouths};
}
// The trunks from the sources to all targets, as a tree: {nodes, roots}.
// A target: {s: state, flow, tag}. Ways that come within two cells of each other join.
function tree(F, targets, sources) {
  const nodes = [], own = new Map(), roots = new Map(), id = (i, j) => j * NX + i;
  const near = (i, j, k) => { const all = []; for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { const q = own.get(id(i + u, j + v)); if (q === undefined) continue; for (const m of q) { const N = nodes[m]; if (Math.abs(N.k - k) <= 3) all.push({c: Math.abs(N.i - i) + Math.abs(N.j - j) + .1 * Math.abs(N.k - k), m}); } } return all.sort((a, b) => a.c - b.c).find(o => open(i, j, k, nodes[o.m])) ?? null; };
  // Whether the last bit to the other trunk is clear, at both levels.
  const open = (i, j, k, N) => { for (let u = Math.min(i, N.i); u <= Math.max(i, N.i); u++) for (let v = Math.min(j, N.j); v <= Math.max(j, N.j); v++) for (let q = Math.min(k, N.k); q <= Math.max(k, N.k); q++) if (!fits(F.d, u, v, q, .3, .15, true) && !fits(F.d, u, v, q, .3, .15, false)) return false; return true; };
  const own1 = (i, j, m) => (own.get(id(i, j)) ?? own.set(id(i, j), []).get(id(i, j))).push(m);
  for (const t of [...targets].sort((a, b) => F.dist[a.s] - F.dist[b.s])) {
    const back = []; let s = t.s, join = null;
    for (;;) { const c = F.cell(s), n = near(c.i, c.j, c.k); if (n) { join = n.m; const N = nodes[n.m]; if (back.length && N.i !== c.i && N.j !== c.j) { const w = back.at(-1), alongX = w.w < 2, over = alongX ? (N.i - c.i) * (c.i - w.i) < 0 : (N.j - c.j) * (c.j - w.j) < 0; /* past it already: not on and back again */ back.push(...over ? [] : [c], alongX ? {i: N.i, j: c.j, k: c.k, w: w.w} : {i: c.i, j: N.j, k: c.k, w: w.w}); } else if (n.c >= 1 || !back.length) back.push(c);
      // At another level it goes on over the trunk and then straight down or up to it.
      if (N.k !== c.k && N.root === undefined) back.push({i: N.i, j: N.j, k: c.k, w: c.w}); break; } back.push(c); const p = F.from[s]; if (p <= -2) { const q = -2 - p; if (!roots.has(q)) { roots.set(q, []); } roots.get(q).push({cell: c, src: sources[q]}); join = {root: q}; break; } s = p; }
    let up = null; if (typeof join === 'number') up = join; else { nodes.push({root: join.root, src: sources[join.root], i: back.at(-1).i, j: back.at(-1).j, k: back.at(-1).k, up: null, kids: [], flow: 0}); up = nodes.length - 1; }
    for (const c of back.reverse()) { const N = nodes[up]; if (N.root === undefined && N.i === c.i && N.j === c.j && N.k === c.k) continue; nodes.push({i: c.i, j: c.j, k: c.k, up, kids: [], flow: 0}); const m = nodes.length - 1; nodes[up].kids.push(m); if (N.root === undefined) { const l = Math.max(Math.abs(c.i - N.i), Math.abs(c.j - N.j)); for (let q = 1; q < l; q++) own1(Math.round(N.i + (c.i - N.i) * q / l), Math.round(N.j + (c.j - N.j) * q / l), m); } own1(c.i, c.j, m); up = m; }
    (nodes[up].ends ??= []).push(t); for (let m = up; m !== null; m = nodes[m].up) nodes[m].flow += t.flow;
  }
  // A way that goes on and comes back over itself ends where it turned: what hangs on the way
  // back hangs on the way out.
  for (let more = true; more;) { more = false; for (let m = 0; m < nodes.length; m++) {
    const N = nodes[m], P = nodes[N.up], G = P && nodes[P.up]; if (N.gone || !G || P.root !== undefined) continue;
    if (G.root !== undefined) { // back to the very place where it left its source: an upright piece goes on from the other
      const r = G.src.root, a = [cx(P.i) - r[0], cy(P.j) - r[1]], b = [cx(N.i) - cx(P.i), cy(N.j) - cy(P.j)], la = Math.hypot(...a), lb = Math.hypot(...b);
      if (N.k === P.k && lb > .05 && lb < la - .05 && Math.abs(a[0] * b[1] - a[1] * b[0]) < .02 * la * lb && a[0] * b[0] + a[1] * b[1] < 0) { const p = N.up, f = P.flow; P.kids = P.kids.filter(k => k !== m); P.flow -= N.flow; N.flow = f; N.kids.push(p); N.up = P.up; P.up = m; G.kids = G.kids.map(k => k === p ? m : k); more = true; continue; }
      if (Math.abs(cx(N.i) - r[0]) > .01 || Math.abs(cy(N.j) - r[1]) > .01 || N.kids.length || !N.ends?.every(t => t.column)) continue;
      (G.ends ??= []).push(...N.ends); P.kids = P.kids.filter(k => k !== m); P.flow -= N.flow; N.ends = undefined; N.gone = more = true; if (!P.kids.length && !P.ends) { G.kids = G.kids.filter(k => k !== N.up); P.gone = true; } continue; }
    const u = [P.i - G.i, P.j - G.j], v = [N.i - P.i, N.j - P.j], lu = Math.abs(u[0]) + Math.abs(u[1]), lv = Math.abs(v[0]) + Math.abs(v[1]);
    if (N.k === P.k && P.k === G.k && lu && lv && lu !== lv && u[0] * v[1] === u[1] * v[0] && u[0] * v[0] + u[1] * v[1] < 0) { // back along the same line, not as far or farther
      P.kids = P.kids.filter(k => k !== m); N.up = P.up; more = true; const p = nodes.indexOf(P), f = N.flow;
      if (lv < lu) { G.kids = G.kids.map(k => k === p ? m : k); P.up = m; N.kids.push(p); N.flow = P.flow; } else G.kids.push(m); P.flow -= f; continue; }
    if (N.i !== G.i || N.j !== G.j || Math.abs(N.k - G.k) > (N.kids.length ? 0 : 1)) continue;
    for (const k of N.kids) { nodes[k].up = P.up; G.kids.push(k); } if (N.ends) (G.ends ??= []).push(...N.ends); P.kids = P.kids.filter(k => k !== m); P.flow -= N.flow; N.kids = []; N.ends = undefined; N.gone = more = true;
    for (let q = N.up; nodes[q].root === undefined && !nodes[q].kids.length && !nodes[q].ends; q = nodes[q].up) { nodes[nodes[q].up].kids = nodes[nodes[q].up].kids.filter(k => k !== q); nodes[q].gone = true; }
  } }
  return nodes;
}

// --- sources --------------------------------------------------------------------------------
// Down a shaft that is there: on every deck out through its four sides.
const started = new Map(); // where the first trunk leaves a shaft on a deck, the others do
function shaft(id, d, way) {
  const e = byId.get(id), w = work(e), out = [], up = above(d); for (let k = 1; k <= mids(d); k++) {
    let q = null; for (let i = 1; i < w.line.length && !q; i++) { const a = w.line[i - 1], b = w.line[i], za = a[2], zb = b[2]; if (Math.abs(za - zb) < .5) continue; const z = deckZ(up, a[0], a[1]) - depthOf(d, k); if ((za - z) * (zb - z) <= 0) { const t = (za - z) / (za - zb); q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z]; } } if (!q) continue;
    for (const v of [0, 1, 2, 3]) { let from = null; const reach = (v < 2 ? e.size[0] === 2.8 || e.size[0] === 1.5 ? .8 : 1.2 : 1.8) + .3; for (let t = Math.round((v < 2 ? .5 : .65) / S); t * S <= reach; t++) { const i = ci(q[0]) + DI[v] * t, j = cj(q[1]) + DJ[v] * t; const blocked = hits([cx(i) - .16, cx(i) + .16, cy(j) - .16, cy(j) + .16, q[2] - .08, q[2] + .08], o => o.id === id); if (has('--exits') && blocked) console.log(`  ${d} ${id} level ${k} way ${v}: ${(t * S).toFixed(1)} out, ${stop}`); if (blocked) break; if (fits(d, i, j, k, .3, .15, v < 2)) { from = [i, j]; break; } } /* Where one shaft carries both, supply goes outboard and foul air along the casing, so that they do not cross at its mouth. */ if (from) out.push({id, cells: [[from[0], from[1], k, v]], root: q, /* On D, whose ceiling carries most, the port shaft gives supply first and the starboard one takes foul air first. */ cost: !BOTH.some(b => id.startsWith(b)) ? 0 : d === 'D' ? (way === 'foul' ? id.endsWith('/p') ? 300 + (v > 1 ? 400 : 0) : 0 : id.endsWith('/s') ? 150 : 0) : way === 'foul' && v > 1 ? 400 : 0}); }
  }
  // All that leaves the shaft on one deck starts at one place of its axis, and where a trunk
  // of the older list starts, at that one.
  const old = started.has(id + d + way) ? {path: [started.get(id + d + way)]} : way === 'foul' ? null : others.find(o => o.path && [].concat(o.from ?? []).includes(id) && Math.abs(o.path[0][2] - (deckZ(up, o.path[0][0], o.path[0][1]) - TOP[d])) < .8), lv = o => o.cells[0][2], ways = k => out.filter(o => Math.abs(lv(o) - k) < 2).length, good = q => mids(d) < 4 || (d === 'D' /* trays along both casings */ ? (way === 'foul' ? q > 6 : q > 3 && q < 6) : way === 'foul' ? q > 3 && q < 7 : q < 3), k = out.map(lv).sort((a, b) => good(b) - good(a) || ways(b) - ways(a) || a - b)[0]; // supply leaves high, foul air under it
  let at = out.find(o => lv(o) === k)?.root, from = k; if (old) { const q = Math.round((deckZ(up, old.path[0][0], old.path[0][1]) - old.path[0][2] - TOP[d]) / H - .5); if (ways(q)) { at = old.path[0]; from = q; } }
  if (at) started.set(id + d + way, at); for (const o of out) o.root = at; const same = out.filter(o => lv(o) === from); return same.length ? same : out.filter(o => Math.abs(lv(o) - from) < 2);
}
// Along a trunk that is there: away from it to both sides.
function along(id, d) {
  const w = work(byId.get(id)), out = []; for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), X = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]); if (!X || l < 3) continue; for (let t = 1.2; t < l - .5; t += .1) { const p = a.map((v, q) => v + (b[q] - v) * t / l), k = Math.round((deckZ(above(d), p[0], p[1]) - p[2] - TOP[d]) / H - .5); if (k < 1 || k > mids(d)) continue; for (const v of [2, 3]) { const h = work(byId.get(id)).sec.w / 2; for (let u = Math.ceil((h + .16) / S); u < (h + .8) / S; u++) { const j = cj(p[1]) + DJ[v] * u; if (!fits(d, ci(p[0]), j, k, .3, .15, false)) break; if (fits(d, ci(p[0]), j + DJ[v], k, .3, .15, false)) { out.push({id, cells: [[ci(p[0]), j, k, v]], root: [cx(ci(p[0])), p[1], p[2]]}); break; } } } } }
  return out;
}

// --- upright pieces between two decks -------------------------------------------------------
// One stands in a passage or a plain room of deck `d`, against a wall, clear of doors,
// berths and pipes, from the trunk under the ceiling of `d` to that under the ceiling of
// the deck below.
const doorsAt = {}, thingsAt = {}; for (const d of DECKS) { doorsAt[d] = (plan.houses[d].leaves ?? []).map(l => [l.cx ?? l.x, l.cy ?? l.y, (l.width ?? .7) + .15]); thingsAt[d] = plan.houses[d].items.map(i => [i.x, i.y, Math.max(i.length ?? i.w ?? .5, .3) / 2, Math.max(i.breadth ?? i.h ?? .5, .3) / 2, i.angle ?? 0]); for (const w of plan.houses[d].walls) if (w.opening) { const l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]), m = [(w.p[0] + w.q[0]) / 2, (w.p[1] + w.q[1]) / 2]; if (l < 3) doorsAt[d].push([...m, l / 2 + .3]); } }
// In a narrow passage a flat one close to the wall, where no room beside it has a place.
const UP = {w: .5, h: .25}, WAY = .75, FLAT = {w: .6, h: .15}, SQUEEZE = .55;
function columns(d, x0, x1) {
  const low = DECKS[DECKS.indexOf(d) + 1], g = D[d], f = D[low], out = [];
  // Every second cell, counted from the stern: two parts that begin at different places must
  // look at the same cells, or the one offers what the other does not ask for.
  for (let i = ci(x0) + (ci(x0) & 1); i < ci(x1); i += 2) for (let j = 3; j < NY - 3; j += 2) {
    const c = j * NX + i, q = g.room[c]; if (g.block[c] || f.block[c] || g.wall[c] || f.wall[c] || q >= 0 && (zones(rooms[q]) !== 'plain' || PHOTO.has(rooms[q].id)) || f.room[c] >= 0 && PHOTO.has(rooms[f.room[c]].id)) continue;
    for (const X of [1, 0]) { // X: its wide side lies fore and aft
      const W = X ? g.wallX : g.wallY; let by = 0; for (const s of [-1, 1]) for (const t of [2, 3]) { const m = X ? (j + s * t) * NX + i : j * NX + i + s * t; if (W[m]) by = by || s; } if (!by) continue;
      // In a passage people must still get by: WAY from its face to the wall across.
      const cell = t => X ? (j - by * t) * NX + i : j * NX + i - by * t, open = far => { for (let t = 1; t <= far; t++) if (g.wall[cell(t)] || g.block[cell(t)]) return false; return true; };
      const flat = q < 0 && !open(Math.ceil((UP.h / 2 + WAY) / S)); if (flat && !(W[cell(-2)] && open(Math.round((FLAT.h / 2 + SQUEEZE) / S)))) continue;
      const Z = flat ? FLAT : UP, x = cx(i), y = cy(j), hx = (X ? Z.w : Z.h) / 2, hy = (X ? Z.h : Z.w) / 2, zt = deckZ(above(d), x, y) - TOP[d] - .02, zb = deckZ(d, x, y) - TOP[low] - .2;
      let ok = true; for (let a = -Math.ceil(hx / S - .5); a <= Math.ceil(hx / S - .5) && ok; a++) for (let b = -Math.ceil(hy / S - .5); b <= Math.ceil(hy / S - .5); b++) { const m = (j + b) * NX + i + a; if (g.wall[m] || f.wall[m] || f.block[m] || g.block[m] || g.hard[m]) { ok = false; break; } } if (!ok) continue;
      if (doorsAt[d].some(v => Math.hypot(v[0] - x, v[1] - y) < v[2] + .2) || thingsAt[d].some(([a, b, l, h, t]) => { const u = Math.abs((x - a) * Math.cos(t) + (y - b) * Math.sin(t)), v = Math.abs((y - b) * Math.cos(t) - (x - a) * Math.sin(t)); return u < l + .22 && v < h + .22; })) continue;
      if (hits([x - hx - .01, x + hx + .01, y - hy - .01, y + hy + .01, zb, zt])) continue;
      const ks = [1, 2, 3].filter(k => k <= mids(low)); let k = null; for (const v of ks) if ([0, 1].some(a => fits(low, i, j, v, .3, .15, a === 1))) { k = v; break; } if (k === null) continue;
      if (!Array.from({length: mids(d)}, (_, v) => v + 1).some(v => fits(d, i, j, v, .3, .15, true) || fits(d, i, j, v, .3, .15, false))) continue;
      out.push({i, j, k, X, x, y, d, low, passage: q < 0, flat, wall: by}); break;
    }
  }
  // The best in each stretch of four metres on each strip of the breadth.
  const best = new Map(); for (const c of out) { const m = `${Math.floor(c.x / 4)} ${Math.floor((c.y + 15) / (low === 'G' ? 1.5 : 3))}`, v = (c.flat ? -2 : c.passage ? 2 : 0) + (c.X ? 1 : 0); if (!best.has(m) || best.get(m).v < v) best.set(m, {...c, v}); } return [...best.values()];
}

// --- the laying --------------------------------------------------------------------------------
const made = {fresh: [], foul: []}, things = [], got = new Map(), lost = [], extra = [];
const PLANS = 'Shafts: NARA deck plans and Shipbuilder 1911 Plates IV and V, V beside each boiler casing. Way of the trunk: inferred, by the practice described for Mauretania (The Shipbuilder, scans p0137 to p0140) and seen on E of Olympic in H1598';
const cap = {fresh: {A: 'supply', B: 'supply', C: 'supply', D: 'supply', E: 'supply', F: 'supply', G: 'supply'}};
let serial = 0;
const sideOf = v => v < 2 ? [0, 1, 0] : [1, 0, 0];
// Boxes of a finished run into the grids.
const boxesOf = e => bitsOf(work(e)).map(b => Object.assign([b.lo[0] - GAP, b.hi[0] + GAP, b.lo[1] - GAP, b.hi[1] + GAP, b.lo[2] - GAP, b.hi[2] + GAP], {id: e.id}));
function settle(e, grid = true) { for (const o of e.boxes ?? []) o.dead = true; e.boxes = boxesOf(e); for (const o of e.boxes) { obstacle(o); if (grid) for (const d of near(o)) burn(d, o); } }
const SIZES = [[.15, .1], [.2, .1], [.3, .1] /* only where nothing higher passes */, [.2, .15], [.3, .15], [.4, .15], [.2, .25], [.2, .35], [.3, .35], [.45, .35], [.3, .25], [.5, .15], [.6, .15], [.75, .15], [.9, .15], [1.1, .15], [.45, .25], [.6, .25], [.75, .25], [.9, .25], [1.1, .25], [.6, .35], [.75, .35], [.9, .35], [1.2, .35]].map(([w, h]) => ({w, h, a: w * h})).sort((a, b) => a.a - b.a || b.h - a.h);
const speed = q => q > .5 ? 7.5 : q > .12 ? 5 : 4;
// The nodes of a tree as runs: a new one where the section changes and at every branch.
function runs(nodes, d, way) {
  const X = n => nodes[n], pos = n => place(d, X(n)), out = [], start = [];
  for (const [m, N] of nodes.entries()) if (N.root !== undefined) { for (const t of N.ends ?? []) if (t.column) { t.column.end = [d, N]; t.column.from = N.src.id; } for (const k of N.kids) start.push({head: m, first: k, from: N.src.id, src: N.src}); }
  while (start.length) {
    const {head, first, from, src} = start.pop(), ns = [head]; let m = first;
    for (;;) { ns.push(m); const N = X(m); if (!N.kids.length) break; const a = X(ns.at(-2)), dir = [Math.sign(N.i - a.i), Math.sign(N.j - a.j)], kids = [...N.kids].sort((p, q) => X(q).flow - X(p).flow || (Math.sign(X(q).i - N.i) === dir[0] ? 1 : -1)); const next = kids[0];
      // Where the flow falls by a third the trunk is drawn in, and is a new piece.
      // A piece that both rises and turns would come out rolled on its axis (systems.mjs carries
      // the wide side round each corner), so a new one starts there with its wide side level.
      let was = null; for (let u = ns.length - 1; u > 0 && !was; u--) { const p = X(ns[u - 1]), q = X(ns[u]); if (p.i !== q.i || p.j !== q.j) was = [Math.sign(q.i - p.i), Math.sign(q.j - p.j)]; }
      const M = X(next), to = [Math.sign(M.i - N.i), Math.sign(M.j - N.j)], rolls = was && (to[0] || to[1]) && (to[0] !== was[0] || to[1] !== was[1]) && (N.k !== a.k || M.k !== N.k);
      const steps = rolls || X(first).flow > 1.5 * X(next).flow && ns.length > 3 && kids.length > 1;
      const id = `air/duct/${d}-${way}-${serial + 1}`; if (steps) { for (const k of kids) start.push({head: m, first: k, from: id, src}); break; }
      for (const k of kids.slice(1)) start.push({head: m, first: k, from: id, src}); m = next; }
    serial++; const id = `air/duct/${d}-${way}-${serial}`, flow = X(first).flow, e = {id, what: 'main', path: null, size: [.2, .15], mitre: true, from: [from], air: r3(flow), ...way === 'foul' ? {flow: 'out'} : {}, deck: d, ns: ns.map(X), shift: 0, taken: [], hub: /\/v-/.test(src?.id) ? src.root : null};
    for (const N of e.ns.slice(1)) N.run = e; course(e); if (e.path.length < 2) alias.set(id, from); // nothing between: what hangs on it hangs on what is before
    if (e.ns.some(N => N.ends?.some(t => t.room)) && flow < .3) e.what = 'branch';
    // Not at its first node: what ends there hangs on the piece before.
    for (const q of ns.slice(1)) for (const t of X(q).ends ?? []) { if (t.column) { t.column.end = [d, X(q)]; t.column.from = id; } else { const o = {id: `air/${way === 'foul' ? 'grating' : 'louvre'}/${t.room.id}${t.n ? '/' + (t.n + 1) : ''}`, what: 'outlet', at: null, end: [d, X(q)], from: [id], room: t.room.id, air: r3(t.flow), ...way === 'foul' ? {flow: 'out'} : {}}; things.push(o); got.set(t.room.id, id); } }
    if (e.path.length > 1) out.push(e);
  }
  return out;
}
const alias = new Map(), real = id => { while (alias.has(id)) id = alias.get(id); return id; };
// Where a node lies: on the axis of its source, or under the deck at its level. A trunk that
// was made higher hangs lower by its `shift`, and what branches from it starts there.
const place = (d, N) => N.root !== undefined ? N.src.root : [cx(N.i), cy(N.j), deckZ(above(d), cx(N.i), cy(N.j)) - depthOf(d, N.k) - (N.run?.shift ?? 0) * H];
// The path: corners, tees and, every four metres, a place on the deck's own line.
function course(e) {
  const d = e.deck, ns = e.ns, pts = [place(d, ns[0]).map(r3)];
  // From a trunk that hangs lower it goes up first, and then on.
  { const [a, b] = ns, z = deckZ(above(d), pts[0][0], pts[0][1]) - depthOf(d, a.k) - e.shift * H; if (a.root === undefined && (a.i !== b.i || a.j !== b.j) && Math.abs(z - pts[0][2]) > .012) pts.push([pts[0][0], pts[0][1], r3(z)]); }
  for (let q = 1; q < ns.length; q++) {
    const a = ns[q - 1], b = ns[q], c = ns[q + 1], da = [Math.sign(b.i - a.i), Math.sign(b.j - a.j), b.k - a.k], db = c && [Math.sign(c.i - b.i), Math.sign(c.j - b.j), c.k - b.k], p = place(d, b).map(r3), last = pts.at(-1);
    const straight = db && da[0] === db[0] && da[1] === db[1] && da[2] === 0 && db[2] === 0 && q > 1; if (straight && Math.hypot(p[0] - last[0], p[1] - last[1]) < (da[0] ? 4 : 1.5) /* athwartships the deck is cambered */ && b.kids.length < 2 && !b.ends) continue;
    if (Math.hypot(...p.map((v, k) => v - last[k])) > 1e-4) pts.push(p); }
  // Nothing goes past a place and straight back to it.
  for (let q = 1; q < pts.length - 1;) { const u = pts[q].map((v, k) => v - pts[q - 1][k]), v = pts[q + 1].map((t, k) => t - pts[q][k]), l = Math.hypot(...u) * Math.hypot(...v); if (u[0] * v[0] + u[1] * v[1] + u[2] * v[2] < -.9999 * l && (pts.length > 3 || Math.hypot(...u.map((t, k) => t + v[k])) > .004)) { pts.splice(q, 1); if (Math.hypot(...pts[q].map((t, k) => t - pts[q - 1][k])) < 1e-3 && pts.length > 2) pts.splice(q, 1); q = Math.max(1, q - 1); } else q++; }
  if (pts.length < 2 || pts.length === 2 && Math.hypot(...pts[1].map((t, k) => t - pts[0][k])) < 1e-3) console.log('no length:', e.id, JSON.stringify(pts), ns.map(N => `${N.i},${N.j},${N.k}`).join(' '), e.shift);
  e.path = pts; if (pts.length > 1) { const s = pts.find((p, i) => i && Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) > .02) ?? pts[1]; e.side = Math.abs(s[0] - pts[0][0]) > Math.abs(s[1] - pts[0][1]) ? [0, 1, 0] : [1, 0, 0]; }
}
// Every section that has room, the narrowest first. The trunk may hang up to `shift` bins
// lower than its first way. Its own branches and what it branches from do not count.
function widen(e, kin, not = new Set(), high = 1) {
  const g = D[e.deck], want = e.air / speed(e.air), was = {size: e.size, shift: e.shift}; let best = null;
  for (const o of SIZES) { if (best && best.a >= want - 1e-6) break; if (o.h > high || o.h < .15 && !not.size) continue; for (const shift of o.h > .3 ? [2, 3, 1, 4, 0] : o.h > .2 ? [1, 0, 2, 3, 4] : high < 1 ? [0] : [0, 1, 2]) {
    if (not.has(`${o.w} ${o.h} ${shift}`)) continue; e.size = [o.w, o.h]; e.shift = shift; course(e); let ok = true;
    const hb = (Math.round(o.h / H) - 1) / 2; for (const N of e.ns.slice(1)) if (N.k + shift + hb > BINS[e.deck] - 1) { ok = false; break; } if (!ok) continue;
    const r = Math.ceil(o.w / 2 / S - .5 - 1e-9); for (let q = 2; q < e.ns.length && ok; q++) { const a = e.ns[q - 1], b = e.ns[q], ax = b.i !== a.i, W = ax ? g.wallX : g.wallY; for (let u = -r; u <= r; u++) { const c = (b.j + (ax ? u : 0)) * NX + b.i + (ax ? 0 : u); if ((g.block[c] || W[c]) && !(e.hub && Math.hypot(cx(b.i) - e.hub[0], cy(b.j) - e.hub[1]) < 1.8)) { /* through the casing about its shaft it may go broad */ ok = false; stop =`${g.block[c] ? 'opening' : 'wall'} at ${cx(b.i).toFixed(1)} ${cy(b.j).toFixed(1)}`; break; } } }
    if (ok) { for (const b of boxesOf(e)) { if (hits(b, x => x.id !== undefined && kin.has(x.id))) { ok = false; break; } } }
    if (ok) { best = {...o, shift}; e.why = ''; break; } else if (!best || o.a > best.a) e.why = (e.why ?? '').length > 200 ? e.why : `${e.why ? e.why + '; ' : ''}${o.w} x ${o.h}: ${stop}`; } }
  if (best) { e.size = [best.w, best.h]; e.shift = best.shift; } else { e.size = was.size; e.shift = was.shift; } course(e); return best;
}

// A trunk that is held narrow by one place only is divided there, so that it is drawn in at
// that place and wide on both sides of it. Gives the pieces, the first keeping the name.
function divide(e, high) {
  const want = e.air / speed(e.air), size = q => q.size[0] * q.size[1], long = q => q.path.reduce((s, p, i, L) => s + (i ? Math.hypot(...p.map((v, k) => v - L[i - 1][k])) : 0), 0);
  const cut = q => { widen(q, q.kin, undefined, high); if (size(q) > .7 * want || long(q) < 1.6 || q.ns.length < 5) return [q]; const half = long(q) / 2; let m = 2, s = 0, way = 0; for (let i = 1; i < q.ns.length - 2; i++) { const a = q.ns[i - 1], b = q.ns[i]; s += (Math.abs(b.i - a.i) + Math.abs(b.j - a.j)) * S; if (i >= 2) { m = i; way = s; } if (s >= half) break; }
    // Only on a straight and level stretch: at a corner the two would have to be mitred.
    const straight = i => { const [a, b, c] = [q.ns[i - 1], q.ns[i], q.ns[i + 1]]; return a.k === b.k && b.k === c.k && (a.i === b.i && b.i === c.i || a.j === b.j && b.j === c.j); }; let t = null; for (let u = 0; u < q.ns.length && t === null; u++) for (const v of [m + u, m - u]) if (v >= 2 && v < q.ns.length - 2 && straight(v)) { t = v; break; } if (t === null) return [q];
    const one = ns => { const o = {...q, ns, size: [.2, .15], shift: 0}; for (const N of ns.slice(1)) N.run = o; course(o); return o; }, was = size(q), a = cut(one(q.ns.slice(0, t + 1))), b = cut(one(q.ns.slice(t))), all = [...a, ...b];
    if (all.some(o => size(o) > 1.25 * was)) return all; for (const N of q.ns.slice(1)) N.run = q; course(q); return [q]; };
  const L = cut(e); if (L.length < 2) return L; const ids = L.map((o, i) => i ? `${e.id}-${++parts}` : e.id); e.kin = new Set([...e.kin, ...ids]);
  for (const o of e.boxes ?? []) o.dead = true; for (const q of [...made.fresh, ...made.foul]) if (q.kin?.has(e.id)) for (const id of ids) q.kin.add(id);
  const out = L.map((o, i) => Object.assign(i ? o : e, {id: ids[i], ns: o.ns, size: o.size, shift: o.shift, path: o.path, side: o.side, boxes: [], kin: e.kin, from: i ? [ids[i - 1]] : e.from})); for (const o of out) for (const N of o.ns.slice(1)) N.run = o;
  // What hung on it hangs on the piece that has its place.
  const at = N => N.run.id; for (const q of [...made.fresh, ...made.foul]) if (!out.includes(q) && q.from[0] === e.id) q.from = [q.ns ? at(q.ns[0]) : at(q.q.end[1])]; for (const o of things) if (o.from[0] === e.id) o.from = [at(o.end[1])]; for (const q of colsMade) if (q.from === e.id) q.from = at(q.end[1]);
  return out;
}
let parts = 0;
function broaden(L, way, high) { for (const e of L.filter(e => e.ns).sort((a, b) => b.air - a.air)) { const out = divide(e, high); for (const o of out) settle(o); made[e.flow === 'out' ? 'foul' : 'fresh'].push(...out.slice(1)); } }

// The parts of the ship, each fed from above, or from the deck below in the poop.
const V = ['v-3aft', 'v-3fore', 'v-2aft', 'v-2fore', 'v-1aft', 'v-1fore'].map(n => 'air/duct/' + n), AFT = 'air/duct/v-aft/side';
// Which shaft carries which air follows from the fans over it on the roof. Hot-air fans and
// thermotanks stand over the port shafts of casings 1 and 2 (8A, 25, 14) and none over their
// starboard ones: those take the foul air. Over casing 3 they stand on both sides (24a, 24b,
// 24c, 26, 46), with plain cowls beside them: each shaft there is divided by a plate, and
// carries both. The division is inferred.
const BOTH = V.slice(0, 2), ONE = V.slice(2), MID = 'air/duct/v-aft/mid';
const shaftsOf = {fresh: [...BOTH.flatMap(v => [v + '/p', v + '/s']), ...ONE.map(v => v + '/p'), AFT + '/p', MID], foul: [...BOTH.flatMap(v => [v + '/p', v + '/s']), ...ONE.map(v => v + '/s'), AFT + '/s']};
// The shafts end at the floor of E. To feed F they go on through it, narrower.
const feet = new Map(); for (const v of V) for (const s of ['p', 's']) {
  const id = `${v}/${s}`, end = byId.get(id).path.at(-1), z = deckZ('E', end[0], end[1]) - TOP.F - .42; let e = null;
  for (const size of [[.9, .9], [.6, .6], [.45, .45]]) { const q = {id: `${v}-f/${s}`, sys: 'air', what: 'riser', path: [end, [end[0], end[1], r3(z)]], size, side: [1, 0, 0], mitre: true, from: [id], hold: {by: 'casing plating', every: 1.8, dir: [0, 1, 0], reach: .2}, status: 'inferred', evidence: 'The plans show the shaft down to the floor of E. That it goes on into the head of F is inferred: F has no other shaft for people'}; if (!boxesOf(q).some(b => hits(b, o => o.id === id))) { e = q; break; } }
  if (e) { feet.set(e.id, e); byId.set(e.id, e); settle(e); } else lost.push(`foot of ${id}: no room under E`); }
const sourcesOf = Object.fromEntries(['fresh', 'foul'].map(way => [way, d => (d === 'F' ? shaftsOf[way].map(id => /v-aft/.test(id) ? id : id.replace(/\/([ps])$/, '-f/$1')).filter(id => byId.has(id)) : shaftsOf[way]).flatMap(id => shaft(id, d, way))]));
if (has('--exits')) { for (const way of ['fresh', 'foul']) for (const d of DECKS) { const o = sourcesOf[way](d); console.log(way, d, JSON.stringify(Object.fromEntries(Object.entries(Object.groupBy(o, q => q.id)).map(([k, l]) => [k, l.map(q => q.cells[0][2] + ':' + q.cells[0][3]).join(' ')])))); } process.exit(0); }
const PARTS = [
  {n: 'G', d: 'G', a: 4, b: 250, col: 'F'}, {n: 'F', d: 'F', a: 4, b: 250, col: 'E', shafts: true},
  {n: 'C poop', d: 'C', a: 4, b: 24, col: 'C', below: true},
  {n: 'E bow', d: 'E', a: 229.2, b: 250, col: 'D'}, {n: 'E', d: 'E', a: 4, b: 229.2, shafts: true, col: 'D'}, {n: 'D aft', d: 'D', a: 1, b: 43.2},
  {n: 'D', d: 'D', a: 43.2, b: 250, shafts: true, col: 'C', colFrom: 221}, {n: 'C bow', d: 'C', a: 221, b: 242, bow: true}, {n: 'C', d: 'C', a: 35, b: 206, shafts: true},
  {n: 'B', d: 'B', a: 35, b: 206, shafts: true}, {n: 'A', d: 'A', a: 50, b: 203, shafts: true}];
// A column between ceiling levels of a deck and the one below stands in the upper of them.
// `below`: the part is fed from the deck under it, so the column stands in the part itself.
{ const k = process.argv.indexOf('--parts'); if (k > 0) { const w = process.argv[k + 1].split(','); PARTS.splice(0, PARTS.length, ...PARTS.filter(p => w.includes(p.n))); } }
const partAt = (d, x) => PARTS.find(p => p.d === d && x >= p.a && x < p.b);
const FAN = {fresh: {id: 'air/fan/c-fore-1', at: [228.6, -.9]}, foul: {id: 'air/fan/c-fore-2', at: [229.5, .9]}};
// The restaurant on B and what belongs to it. A fan of 20 in is drawn in the room on C under
// its galley; it takes its air down the light-and-air trunk. Sirocco 34 over that place draws
// from the galley, its duct going on down through A.
const REST = {fresh: {id: 'air/duct/c-aft-rise', at: [83.05, -.25]}, foul: {id: 'air/duct/roof-34-down', at: [83.75, .15]}};
// The nearest place where such a riser clears pipes and steel, on its whole height.
{ const clear = (x, y, z0, z1) => !hits([x - .24, x + .24, y - .24, y + .24, z0, z1], o => o.id === 'air/duct/roof-34'), look = (f, x0, x1, y0, y1, z0, z1, not) => { let best = null; for (let x = x0; x <= x1; x += .1) for (let y = y0; y <= y1; y += .1) { const p = [cx(ci(x)), cy(cj(y))], d = Math.hypot(p[0] - f.at[0], p[1] - f.at[1]); if (not && Math.max(Math.abs(p[0] - not[0]), Math.abs(p[1] - not[1])) < .6) continue; if ((!best || d < best.d) && clear(...p, z0, z1)) best = {d, p}; } if (best) f.at = best.p; else lost.push(`${f.id}: no clear place for it`); };
  const b = deckZ('B', 83, 0), a = deckZ('A', 83, 0); look(REST.foul, 82.4, 84.8, -1.6, 1.6, a - 1, a + 2); look(REST.fresh, 82.5, 83.6, -.8, .6, b - 1.2, a - .28, REST.foul.at); }
// Each keeps clear of the other's riser.
for (const f of Object.values(REST)) { const [x, y] = f.at, b = Object.assign([x - .24, x + .24, y - .24, y + .24, deckZ('A', x, y) - 1.2, deckZ('A', x, y) - .3], {id: f.id}); obstacle(b); burn('B', b); }
// Fans of Olympic's register of 1935 (lots 4312 to 4381: number, power, suction or delivery,
// place) where the plans show no shaft. In both sorts the numbers run from fore to aft, so
// 28 and 33 to 35, "Third Class Recreation Room", stand forward, between the forecastle (32)
// and the officers' house (37). Each stands on the deck `up` near `at` and blows, or draws,
// through a neck in that deck. Number 24 is the fan st0402 shows in the starboard porch; to
// port st0257 shows none, so 25 stands inside, in the lobby. 45 and 46 stand under B, not in
// the open well: "outer deck" is the covered walk round the second-class library.
const REG = 'Sale list of Olympic, 1935, register of the ventilating fans, ', MORE = [
  {no: '48', lot: 4365, way: 'fresh', part: 'D aft', up: 'C', at: [6.6, -4.6], r: 3, place: 'after wheelhouse'}, {no: '49', lot: 4366, way: 'fresh', part: 'D aft', up: 'C', at: [6.6, 4.6], r: 3, place: 'after wheelhouse'},
  {no: '45', lot: 4362, way: 'fresh', part: 'D aft', up: 'C', at: [42.4, 11], r: 1.8, place: 'after end of the outer deck, C'}, {no: '46', lot: 4363, way: 'fresh', part: 'D aft', up: 'C', at: [42.4, -11], r: 1.8, place: 'after end of the outer deck, C'},
  {no: '42', lot: 4359, way: 'fresh', part: 'D aft', up: 'C', at: [40.5, 8.6], r: 3, place: 'second class outer deck, C, port'}, {no: '43', lot: 4360, way: 'fresh', part: 'D aft', up: 'C', at: [40.5, -8.6], r: 3, place: 'second class outer deck, C, starboard'},
  {no: '33', lot: 4349, way: 'fresh', part: 'E', up: 'D', at: [206.4, -8], r: 3.5, place: 'third class recreation room'}, {no: '34', lot: 4350, way: 'fresh', part: 'E', up: 'D', at: [206.4, 8], r: 3.5, place: 'third class recreation room'}, {no: '35', lot: 4351, way: 'fresh', part: 'E', up: 'D', at: [214, -8], r: 3.5, place: 'third class recreation room'},
  {no: '24', lot: 4339, way: 'foul', part: 'D aft', up: 'C', at: [19.7, -5.7], r: 2.5, place: 'entrance of the third class, C'}, {no: '25', lot: 4340, way: 'foul', part: 'D aft', up: 'C', at: [20.4, 2.6], r: 2.4, place: 'entrance of the third class, C'},
  {no: '28', lot: 4342, way: 'foul', part: 'E', up: 'D', at: [209, 8.6], r: 3.5, place: 'third class recreation room'}];
// The nearest place with a clear way through the deck and two ways on under it.
function seat(f, d) {
  if (f.sought) return f.root; f.sought = true; const g = D[d], U = D[f.up], [x0, y0] = f.at, C = []; for (let i = ci(x0 - f.r); i <= ci(x0 + f.r); i++) for (let j = cj(y0 - f.r); j <= cj(y0 + f.r); j++) { const l = Math.hypot(cx(i) - x0, cy(j) - y0); if (l <= f.r) C.push([l, i, j]); }
  // Where it stands already, drawn and with its cable, it stays as long as that place is clear.
  const now = f.no === '24' /* drawn on the poop by deck-walls.mjs, after st0402: `at` is its place */ ? null : list.groups.flatMap(g => g.entries ?? []).find(e => e.id === 'air/fan/reg-' + f.no)?.at; if (now) C.push([-1, ci(now[0]), cj(now[1])]);
  for (const [first, i, j] of C.sort((a, b) => a[0] - b[0])) {
    if (now && first >= 0 && !f.told) { f.told = true; console.log(`fan ${f.no} cannot stay at ${now}: ${stop}`); }
    const c = j * NX + i, x = cx(i), y = cy(j), q = g.room[c]; if (g.block[c] || g.wall[c] || U.wall[c] || q >= 0 && (PHOTO.has(rooms[q].id) || zones(rooms[q]) !== 'plain') || MORE.some(o => o !== f && o.root && Math.hypot(o.root[0] - x, o.root[1] - y) < 1.4)) continue;
    const floor = deckZ(f.up, x, y); for (let k = 1; k <= mids(d); k++) {
      const o = [0, 1, 2, 3].filter(v => fits(d, i + 4 * DI[v], j + 4 * DJ[v], k, .3, .15, v < 2)), z = floor - depthOf(d, k); if (o.length < 2 || hits([x - .26, x + .26, y - .26, y + .26, z - .09, floor + .3])) continue;
      f.root = [x, y, z]; f.floor = floor; f.out = o; f.cell = [i, j, k]; const b = Object.assign([x - .26, x + .26, y - .26, y + .26, z + .1, floor + .3], {id: 'air/duct/fan-' + f.no}); obstacle(b); burn(d, b); return f.root; } }
  lost.push(`fan ${f.no}: no clear place for its neck`);
}
// All of them before the first trunk is laid, so that none loses its place to one.
for (const f of MORE) seat(f, PARTS.find(p => p.n === f.part)?.d ?? f.part[0]);
const colsMade = [], kinOf = L => { const kids = new Map(), by = new Map(L.map(e => [e.id, e])); for (const e of L) { e.from = e.from.map(real); (kids.get(e.from[0]) ?? kids.set(e.from[0], []).get(e.from[0])).push(e.id); }
  const one = id => [id, ...by.get(id)?.from ?? [], ...kids.get(id) ?? []]; for (const e of L) e.kin = new Set([e.id, ...kids.get(e.from[0]) ?? [], ...one(e.id).flatMap(one)]); };
// The place an upright piece takes under a deck, dear to all other trunks.
const foot = (d, c) => { const hx = c.X ? 3 : 2, hy = c.X ? 2 : 3; for (let u = -hx; u <= hx; u++) for (let v = -hy; v <= hy; v++) D[d].post[(c.j + v) * NX + c.i + u] = 1; };
function lay(way) {
  const wants = rooms.filter(r => { const v = need(r); return v.list === 'fan' && v.way === way && r.id !== 'd-galley'; }), demand = new Map(PARTS.map(p => [p, []]));
  // How far each place lies from a source, from the top down: for the choice of the columns.
  const reach = new Map(), used = new Map(), src = p => {
    const s = []; if (p.shafts) s.push(...sourcesOf[way](p.d)); if (p.d === 'E' && p.shafts && way === 'fresh') for (const id of ['e-port-1', 'e-port-2', 'e-port-3', 'e-aft']) s.push(...along('air/duct/' + id, 'E'));
    if (p.bow) { const f = FAN[way], [x, y] = f.at, i = ci(x), j = cj(y); for (let k = 1; k <= mids('C'); k++) if ([0, 1].some(a => fits('C', i, j, k, .3, .15, a === 0))) { const root = [cx(i), cy(j), deckZ('B', cx(i), cy(j)) - depthOf('C', k)]; f.root ??= root; f.k ??= k; if (k === f.k) for (const v of [0, 1, 2, 3]) s.push({id: f.id, cells: [[i, j, k, v]], root: f.root, atCell: true}); } }
    if (p.n === 'B') { const f = REST[way], [x, y] = f.at, i = ci(x), j = cj(y); for (let k = 1; k <= mids('B') && !f.root; k++) { const o = [0, 1, 2, 3].filter(v => fits('B', i + 4 * DI[v], j + 4 * DJ[v], k, .3, .15, v < 2)); if (o.length < 2) continue; f.root = [cx(i), cy(j), deckZ('A', cx(i), cy(j)) - depthOf('B', k)]; f.k = k; for (const v of o) s.push({id: f.id, cells: [[i + 4 * DI[v], j + 4 * DJ[v], k, v]], root: f.root}); } if (f.root) { /* found */ } else lost.push(`restaurant ${way}: no place for its riser on B`); }
    for (const f of MORE) if (f.way === way && f.part === p.n && seat(f, p.d)) for (const v of f.out) s.push({id: 'air/duct/fan-' + f.no, cells: [[f.cell[0] + 4 * DI[v], f.cell[1] + 4 * DJ[v], f.cell[2], v]], root: f.root});
    return s; };
  // E is shut off by bulkheads K to P, and its foul air is shut in between the pipes on both
  // sides of its passages: air comes and goes through D too, whose ceiling is clear, wherever
  // there is a plain place for a pipe.
  const up1 = p => p.col;
  const candidate = p => { if (!up1(p)) return []; const lower = p.below; // lower: fed from the ceiling of the deck under
    const std = lower ? p.d : up1(p), C = columns(std, Math.max(p.a, p.colFrom ?? p.a), p.b); return C; };
  const ORDER = [...PARTS].reverse(), late = PARTS.filter(p => p.below).reverse(), order = [...ORDER.filter(p => !p.below && !['F', 'G'].includes(p.n)), ...late, ...ORDER.filter(p => ['F', 'G'].includes(p.n))];
  for (const p of order) {
    const S0 = src(p); p.cols = []; for (const c of candidate(p)) { const other = p.below ? DECKS[DECKS.indexOf(p.d) + 1] : c.d, q = partAt(other, c.x), R = q && reach.get(q); if (!R) continue; const s = R.at.get(c.j * NX + c.i); if (s === undefined) continue; p.cols.push({...c, cost: Math.round(R.dist[s] * .35) + 90, other: q}); }
    p.sources = S0; p.colSource = c => { const lv = p.below ? [1, 2, 3, 4].filter(k => k <= mids(p.d) && (fits(p.d, c.i, c.j, k, .3, .15, true) || fits(p.d, c.i, c.j, k, .3, .15, false)))[0] : c.k; const out = v => { for (let t = (v < 2) === !!c.X ? 4 : 3; t < 8; t++) { let ok = true; for (let q = 1; q <= t; q++) if (!fits(p.d, c.i + DI[v] * q, c.j + DJ[v] * q, lv, .3, .15, v < 2)) { ok = false; break; } if (!ok) return null; if (!D[p.d].post[(c.j + DJ[v] * t) * NX + c.i + DI[v] * t] || t > 5) return [c.i + DI[v] * t, c.j + DJ[v] * t, lv, v]; } return null; }; return {id: null, column: c, cost: c.cost, cells: [0, 1, 2, 3].map(out).filter(Boolean), root: [cx(c.i), cy(c.j), deckZ(above(p.d), cx(c.i), cy(c.j)) - depthOf(p.d, lv)], k: lv}; };
    // Which columns other parts may want of this one.
    const goals = new Set(); for (const q of PARTS) if (up1(q) && q !== p) { const std = q.below ? q.d : up1(q), feeds = q.below ? DECKS[DECKS.indexOf(q.d) + 1] : std; if (feeds === p.d) for (const c of columns(std, Math.max(q.a, q.colFrom ?? q.a, p.a), Math.min(q.b, p.b))) goals.add(c.j * NX + c.i); }
    p.goals = goals; if (!goals.size) continue; const all = [...S0, ...p.cols.map(p.colSource)]; reach.set(p, flood(p.d, ci(p.a), ci(p.b), all, {goals})); tell(`${way} ${p.n}: ${S0.length} ways out of shafts, ${p.cols.length} upright places`);  }
  for (const p of [...order].reverse()) {
    const targets = [], wantsHere = wants.filter(r => { const [a, b] = box(r); return r.d === p.d && (a + b) / 2 >= p.a && (a + b) / 2 < p.b; });
    const give = F => { targets.length = 0; const miss = []; for (const r of wantsHere) { const s = F.found.get(rooms.indexOf(r)), v = volume(r) * need(r).rate / 3600; if (s === undefined) { miss.push(r); continue; } const L = F.mouths(rooms.indexOf(r)); L.forEach((s, n) => targets.push({s, flow: v / L.length, room: r, n})); } for (const c of demand.get(p)) { const s = F.at.get(c.j * NX + c.i); if (s === undefined) { c.dead = true; miss.push({id: `column ${c.d} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`, flow: c.flow}); } else targets.push({s, flow: c.flow, column: c}); } return miss; };
    const goals = new Set([...p.goals, ...demand.get(p).map(c => c.j * NX + c.i)]); for (const c of demand.get(p)) foot(p.d, c); let cols = p.cols, sources, F, miss, T; const again = () => { sources = [...p.sources, ...cols.map(p.colSource)]; F = flood(p.d, ci(p.a), ci(p.b), sources, {goals: new Set([...demand.get(p).map(c => c.j * NX + c.i)]), wanted: new Set(wantsHere.map(r => rooms.indexOf(r)))}); miss = give(F); T = tree(F, targets, sources); }; again();
    // Where one shaft is asked for more than its ways out can carry, it is made dearer, and
    // the rooms between it and the next go to the next.
    const SIDE = 1.8, CAP = id => /e-port/.test(id) ? 1.6 : /e-aft/.test(id) ? 1 : /fan-/.test(id) ? .9 : 3.6; /* The round in which least was asked too much, and no fan stood idle, is the one that counts. */ let best = null; const costs = () => p.sources.map(s => s.cost ?? 0), fansHere = new Set(p.sources.map(s => s.id).filter(id => /\/fan-/.test(id))); if (p.sources.length) for (let t = 0; t <= 6; t++) { const load = new Map(); const add = (k, id, cap, v) => { const o = load.get(k) ?? load.set(k, {id, cap, q: 0}).get(k); o.q += v; }; for (const N of T) if (N.root !== undefined && N.src.id) { add(N.src.id, N.src.id, CAP(N.src.id), N.flow); /* each side of a shaft by itself: one trunk is all that leaves by it */ if (/\/v-/.test(N.src.id)) add(N.src, N.src.id, /\/v-aft/.test(N.src.id) ? 3.3 /* 1.2 x .35 has room there */ : SIDE, N.flow); } const score = [...load.values()].reduce((s, {cap, q}) => s + Math.max(0, q - cap), 0) + [...fansHere].filter(id => !load.has(id)).length + miss.length; if (!best || score < best.score - .01) best = {score, t, costs: costs()}; if (t === 6) { if (best.t !== 6) { p.sources.forEach((s, n) => { s.cost = best.costs[n]; }); again(); } tell(`${way} ${p.n}: round ${best.t} of the sharing, ${best.score.toFixed(2)} too much`); break; } let more = false; for (const [k, {id, cap, q}] of load) if (q > 1.25 * cap) { more = true; for (const s of p.sources) if (s === k || k === id && s.id === id) s.cost = (s.cost ?? 0) + Math.round(Math.min(300, 110 * (q / cap - 1))); } if (!more) break; again(); }
    // Columns that serve one or two rooms only are not worth a hole in the deck.
    if (cols.length) { const load = new Map(); const count = m => { const N = T[m]; let n = N.ends?.length ?? 0; for (const k of N.kids) n += count(k); return n; }; T.forEach((N, m) => { if (N.src?.column) load.set(N.src.column, (load.get(N.src.column) ?? 0) + count(m)); }); const good = cols.filter(c => (load.get(c) ?? 0) >= 3).sort((a, b) => load.get(b) - load.get(a)).filter((c, n, L) => !L.slice(0, n).some(o => Math.hypot(o.x - c.x, o.y - c.y) < 1)), was = cols, n = miss.length, lone = cols.filter(c => load.has(c)).sort((a, b) => load.get(b) - load.get(a)).filter((c, n, L) => !L.slice(0, n).some(o => Math.hypot(o.x - c.x, o.y - c.y) < 1)), mark = D[p.d].post.slice(); cols = good; for (const c of good) foot(p.d, c); again(); if (miss.length > n) { D[p.d].post.set(mark); cols = lone; for (const c of lone) foot(p.d, c); again(); } }
    if (has('--map')) { // where the search came: o a level is free and reached, + free only, # wall, x blocked
      const g = D[p.d], n = ci(p.b) - ci(p.a), {free} = ways(p.d, ci(p.a), ci(p.b)), ro = new Uint8Array(n * NY), fr = new Uint8Array(n * NY); for (let k = 1; k <= mids(p.d); k++) for (let c = 0; c < n * NY; c++) for (const X of [0, 1]) { const e = k * NY * n + c; if (free[X][e]) { fr[c] = 1; if (F.dist[e * 4 + X * 2] < 1 << 30 || F.dist[e * 4 + X * 2 + 1] < 1 << 30) ro[c] = 1; } }
      const t = []; for (let j = NY - 1; j >= 0; j -= 2) { let s = ''; for (let i = 0; i < n; i += 2) { const c = j * n + i, w = j * NX + i + ci(p.a); s += g.wall[w] ? '#' : ro[c] ? 'o' : fr[c] ? '+' : g.block[w] ? ' ' : 'x'; } t.push(s); } writeFileSync(new URL(`../../out/air-map-${way}-${p.n.replace(' ', '-')}.txt`, import.meta.url), t.join('\n')); }
    for (const m of miss) lost.push(`${way} ${p.n}: no way to ${m.id}`);
    // The columns this part now asks of the other.
    const asked = new Map(); T.forEach(N => { const c = N.src?.column; if (c && N.root !== undefined) { const q = asked.get(c) ?? asked.set(c, {...c, flow: 0, src: N.src}).get(c); q.flow += N.flow; q.foot = N.src.root; } });
    let n = 0; for (const [c, q] of asked) { n++; const id = `air/duct/${c.d}${c.low}-${way}-${Math.round(c.x)}-${c.y > 0 ? 'p' : 's'}${Math.round(Math.abs(c.y) * 10)}`; q.id = id; for (const N of T) if (N.src?.column === c) N.src = {...N.src, id}; demand.get(c.other).push(q); q.way = way; colsMade.push(q); }
    const R = runs(T, p.d, way); made[way].push(...R); for (const e of R) settle(e);
    for (const q of asked.values()) { const Z = q.flat ? FLAT : UP, x = q.x, y = q.y, hx = (q.X ? Z.w : Z.h) / 2, hy = (q.X ? Z.h : Z.w) / 2, o = [x - hx, x + hx, y - hy, y + hy, deckZ(q.d, x, y) - .7, deckZ(above(q.d), x, y) - TOP[q.d]]; q.box = o; }
    tell(`${way} ${p.n}: ${targets.length} rooms and pieces, ${R.length} runs, ${n} upright, ${miss.length} without a way`);
  }
}
// All ways first, at the least section, supply before foul air; then each is made as wide as
// its air asks, the busiest first.
const upright = [];
for (const way of ['fresh', 'foul']) { high = way === 'fresh'; lay(way); for (const q of colsMade.filter(c => c.end && !c.done)) { q.done = true; const e = column(q); made[way].push(e); settle(e); upright.push(e); }
  // Wide but low at first, so that the foul air still finds a way under it.
  if (way === 'fresh') { kinOf(made.fresh); for (const o of things) o.from = o.from.map(real); for (const q of colsMade) if (q.from) q.from = real(q.from); broaden(made.fresh, way, .15); tell('supply widened'); } }
for (const q of colsMade.filter(c => !c.end)) lost.push(`${q.id}: its trunk above was not reached`);
function column(q) { const need = q.flow / 7.5, e = {id: q.id, what: 'riser', size: q.flat ? [FLAT.w, FLAT.h] : need > .06 ? [.5, .25] : [.4, .2], side: q.X ? [1, 0, 0] : [0, 1, 0], mitre: true, from: [q.from], air: r3(q.flow), ...q.way === 'foul' ? {flow: 'out'} : {}, deck: q.d, q}; stand(e); return e; }
function stand(e) { e.path = [place(...e.q.end), e.q.foot].map(p => p.map(r3)); }
{ const all = [...made.fresh, ...made.foul]; kinOf(all); for (const o of things) o.from = o.from.map(real);
  for (const q of colsMade) if (q.from) q.from = real(q.from); broaden(all); anew(); tell('widened'); }
function anew() { for (const e of [...made.fresh, ...made.foul]) if (e.ns) course(e); for (const e of upright) stand(e); for (const o of things) o.at = place(...o.end).map(r3); }

// --- the fans of the bow --------------------------------------------------------------------------
for (const [way, f] of Object.entries(FAN)) if (f.root) {
  const [x, y] = [f.root[0], f.root[1]], floor = deckZ('C', x, y), inlet = [way === 'fresh' ? 227.96 : 230.24 /* between two beams of B */, r3(y), r3(floor + 1.2)], out = f.root.map(r3), top = [inlet[0], inlet[1], r3(deckZ('B', x, y) + .75)];
  extra.push({id: `air/cowl/${f.id.split('/').at(-1)}`, what: 'cowl', at: top, from: ['open air'], ...way === 'foul' ? {flow: 'out'} : {}, status: way === 'fresh' ? 'measured' : 'inferred', evidence: way === 'fresh' ? 'NARA, forecastle: No 2 air vent over the fan room on C, within a metre of here' : 'A second vent for the foul air is inferred'});
  extra.push({id: f.id, what: 'fan', at: [r3(x), r3(y), r3(floor + .6)], from: [`air/duct/${f.id.split('/').at(-1)}-in`], joints: {in: inlet, out, el: [r3(x), r3(y + .35), r3(floor + .6)]}, ...way === 'foul' ? {flow: 'out'} : {}, status: 'inferred', evidence: 'The room is named on the plan of C, third-class and crew spaces forward; number, size and place of its fans inferred'});
  extra.push({id: `air/duct/${f.id.split('/').at(-1)}-in`, what: 'duct', path: [top, inlet], size: [.4, .4], side: [0, 1, 0], mitre: true, from: [`air/cowl/${f.id.split('/').at(-1)}`], air: r3(made[way].filter(e => e.from[0] === f.id).reduce((s, e) => s + e.air, 0)), ...way === 'foul' ? {flow: 'out'} : {}, status: 'inferred', evidence: 'Between vent and fan'});
}

const airOf = id => r3([...made.fresh, ...made.foul].filter(e => e.from[0] === id).reduce((s, e) => s + e.air, 0));
// The fans of the register that got something to do, each with its neck through the deck.
for (const f of MORE) if (f.root) {
  const [x, y, z] = f.root.map(r3), neck = 'air/duct/fan-' + f.no, air = airOf(neck), top = r3(f.floor + .3), out = f.way === 'foul' ? {flow: 'out'} : {}; if (!air) { console.log(`fan ${f.no} has nothing to do`); continue; }
  const E = {status: 'sister', evidence: `${REG}lot ${f.lot}, number ${f.no}: ${f.place}`, note: 'Number, kind and the part of the deck by the register; the spot inferred.'};
  extra.push({id: 'air/fan/reg-' + f.no, what: 'fan', at: [x, y, r3(f.floor + .6)], from: ['open air'], joints: {out: [x, y, top], el: [x, r3(y + .35), r3(f.floor + .6)]}, ...out, ...E});
  extra.push({id: neck, what: 'riser', path: [[x, y, top], [x, y, z]], size: [.5, .5], side: [1, 0, 0], mitre: true, from: ['air/fan/reg-' + f.no], air, ...out, status: 'inferred', evidence: 'From the fan through the deck it stands on'});
}
// The galley: the light and air trunk over it is its way out, up to the roof and on by two
// ducts to the fourth funnel.
{ const r = rooms.find(r => r.id === 'd-galley'), e = byId.get('air/duct/la-galley'); extra.push({id: 'air/grating/d-galley', what: 'outlet', at: e.path[0], from: [e.id], room: r.id, air: r3(volume(r) * need(r).rate / 3600), flow: 'out', status: 'inferred', evidence: 'Plans: light and air trunk to the galley; Shipbuilder 1911 p. 299: foul air drawn from the galleys', note: 'The open mouth of the trunk in the ceiling of the galley.'}); got.set(r.id, e.id); }
// The feet of the shafts under E, those that are used.
for (const e of feet.values()) { const air = airOf(e.id); if (!air) continue; extra.push({...e, air}); extra.push({id: 'air/end/' + e.id.split('/').slice(2).join('-'), what: 'cap', at: e.path[1], from: [e.id], evidence: 'The shaft ends here, closed'}); }
// The restaurant's fan on C with its way in and up, and the rest of the duct of sirocco 34.
if (REST.fresh.root) { const [x, y, z] = REST.fresh.root.map(r3), f = deckZ('C', x, y), inlet = [...INLET.at, r3(f + .75)], out = [x, y, r3(f + 1.25)], N = {status: 'measured', evidence: 'Plan of C: fan room with one fan of 20 in under the restaurant galley'};
  extra.push({id: 'air/duct/c-aft-in', what: 'duct', path: [[...INLET.at, 29.9], inlet], size: [INLET.w, INLET.w], side: [0, 1, 0], mitre: true, from: ['open air'], air: airOf(REST.fresh.id), status: 'inferred', evidence: 'NARA: light-and-air trunk over this fan room on A and the boat deck. That the fan draws through it is inferred'});
  extra.push({id: 'air/fan/c-aft', what: 'fan', at: [r3((x + 81.95) / 2), y, r3(f + .75)], from: ['air/duct/c-aft-in'], joints: {in: inlet, out, el: [r3((x + 81.95) / 2), r3(y + .4), r3(f + .75)]}, ...N});
  extra.push({id: REST.fresh.id, what: 'riser', path: [out, [x, y, z]], size: [.45, .45], side: [1, 0, 0], mitre: true, from: ['air/fan/c-aft'], air: airOf(REST.fresh.id), status: 'inferred', evidence: 'From the fan on C to the ceiling of B'}); }
if (REST.foul.root) { const [x, y, z] = REST.foul.root.map(r3), e = byId.get('air/duct/roof-34').path.at(-1); extra.push({id: REST.foul.id, what: 'riser', path: [e, [x, y, r3(e[2] - .35)], [x, y, z]], size: [.45, .45], side: [1, 0, 0], mitre: true, from: ['air/duct/roof-34'], flow: 'out', air: airOf(REST.foul.id), status: 'inferred', evidence: 'Fan 34 stands on the roof over the galley of the restaurant (book b132 to b142). Its way down through A is inferred'}); }

// --- checks, and narrowing where something still touches ----------------------------------------------
// A stump that carries no air and has nothing on it is not built.
for (const way of ['fresh', 'foul']) for (let n = -1; n !== made[way].length;) { n = made[way].length; made[way] = made[way].filter(e => e.air > 0 || [...made[way], ...things].some(q => q.from[0] === e.id)); }
const mine = [...made.fresh, ...made.foul], base = {sys: 'air', status: 'inferred', evidence: PLANS, hold: {by: 'strap', every: 2.4, dir: [0, 0, 1], reach: .2}};
// What is tried in turn where no section fits: the least, high and low in its three levels.
const LEAST = [[.2, .15, 0], [.2, .1, .5], [.2, .1, -.5], [.15, .1, .5], [.15, .1, -.5], [.15, .1, 1], [.15, .1, 1.5]];
const bare = ({tries, deck, ns, shift, taken, hub, boxes, kin, q, end, not, why, stuck, ...e}) => e, full = e => ({...base, ...bare(e)});
const steelHit = field(looked());
const ROUNDS = 60, STEPS = 40, pace = e => e.air / e.size[0] / e.size[1]; // so many rounds step by step, then the least section
for (let round = 0; round < ROUNDS; round++) {
  const all = [...others, ...[...mine, ...extra.filter(e => e.path)].map(full), ...[...things, ...extra.filter(e => !e.path)].map(full)], ids = new Set([...mine, ...extra].map(e => e.id)), C = clashes(all, {only: ids}), hit = new Map(), put = (id, t) => hit.set(id, t);
  const known = id => mine.find(e => e.id === id) ?? extra.find(e => e.id === id), kin = (p, q) => p && q && !p.flow === !q.flow && (p.kin?.has(q.id) || q.kin?.has(p.id) || p.from.includes(q.id) || q.from.includes(p.id) || top(p) === top(q) && near2(p, q)), top = e => { for (let q = e; q; q = known(e.from[0])) { e = q; if (q === known(q.from[0])) break; } return e.from[0]; }, near2 = (p, q) => [p.path[0], p.path.at(-1)].some(a => [q.path[0], q.path.at(-1)].some(b => Math.hypot(...a.map((v, k) => v - b[k])) < 1.5)), end = (e, p) => [e.path[0], e.path.at(-1)].some(q => Math.hypot(...q.map((v, k) => v - p[k])) < 1.2); let fitted = 0;
  // Two of one tree that touch beside the place where they part are one piece there: a tee or
  // breeches worked of plate, and said so.
  for (const c of C) { const A = mine.find(e => e.id === c.a), B = mine.find(e => e.id === c.b), p = known(c.a), q = known(c.b); if (kin(p, q) && (end(p, c.at) || end(q, c.at)) && (p.fitting?.filter(f => f.with === q.id).length ?? 0) < 10) { (p.fitting ??= []).push({with: q.id, at: c.at.map(r3), what: 'breeches'}); fitted++; continue; } /* The one with more room for its air gives way. */ const e = A && B ? (B.stuck || !A.stuck && pace(A) <= pace(B) ? A : B) : A ?? B; put(e?.id ?? c.a, `${c.a} and ${c.b}, ${(c.deep * 1000).toFixed(0)} mm at ${c.at.map(v => v.toFixed(2))}`); }
  for (const e of mine) for (const s of steelHit(full(e))) put(e.id, `${e.id} in ${s.what} ${s.steel}, ${(s.deep * 1000).toFixed(0)} mm at ${s.at.map(v => v.toFixed(2))}`);
  tell(`round ${round + 1}: ${hit.size} pieces touch something, ${fitted} joints`); let changed = fitted;
  for (const [id] of hit) { const e = mine.find(q => q.id === id); if (!e) continue; if (!e.ns) { if (e.size[0] > .3) { e.size = [.3, .2]; changed++; } continue; } const now = `${e.size.join(' ')} ${e.shift}`; if (e.stuck) continue; (e.not ??= new Set()).add(now); if (e.tries !== undefined || round > STEPS || !widen(e, e.kin, e.not)) { const t = LEAST[e.tries = (e.tries ?? -1) + 1]; if (!t) e.stuck = true; const [w, h, shift] = t ?? LEAST[0]; e.size = [w, h]; e.shift = shift; } settle(e, false); changed++; }
  anew();
  if (!changed || round === ROUNDS - 1) { for (const [id, t] of hit) { const e = known(id); lost.push('touches: ' + t + (has('--why') ? `\n         ${id} ${e?.size} from ${e?.from} ${e?.why} | side ${e?.side} shift ${e?.shift} ${JSON.stringify(e?.path)} | near it${e?.ns?.filter(N => { const p = / at ([\d.-]+),([\d.-]+),/.exec(t); return N.i !== undefined && Math.abs(cx(N.i) - p[1]) < 1.2 && Math.abs(cy(N.j) - p[2]) < 1.2; }).map(N => `${N.i},${N.j},${N.k} z ${place(e.deck, N)[2].toFixed(3)} bins ${Array.from({length: BINS[e.deck]}, (_, k) => D[e.deck].base[(k * NY + N.j) * NX + N.i]).join('')}`).join('\n            ')}` : '')); } break; }
}
// What a trunk cannot bring at FASTEST, its rooms do not get: their share is less, and told.
// A throat, where it is drawn in for less than three metres, may go faster.
const FASTEST = 12, THROAT = {long: 3, fastest: 20}, limit = e => work(full(e)).length < THROAT.long ? THROAT.fastest : FASTEST; {
  const kids = new Map(); for (const e of [...mine, ...things]) (kids.get(e.from[0]) ?? kids.set(e.from[0], []).get(e.from[0])).push(e);
  const cut = (e, f) => { if (!e.path) e.wants ??= e.air; e.air *= f; for (const q of kids.get(e.id) ?? []) cut(q, f); }, down = (e, f) => { const v = e.air / e.size[0] / e.size[1]; const most = limit(e); if (v > most) { tight.push([e.air * (1 - most / v), `${e.id} ${e.size.join(' x ')} at ${e.path[0].map(q => q.toFixed(1))}: ${e.why}`]); cut(e, most / v * .99); } for (const q of kids.get(e.id) ?? []) if (q.path) down(q); };
  const own = new Set(mine.map(e => e.id)), sum = e => { if (e.path) e.air = r3((kids.get(e.id) ?? []).reduce((s, q) => s + sum(q), 0)); else { e.air = Math.max(.001, r3(e.air)); if (e.wants) e.wants = r3(e.wants); if (e.wants === e.air) delete e.wants; } return e.air; };
  const tight = []; for (const e of mine) if (!own.has(e.from[0])) { down(e); sum(e); }
  console.log('air lost at narrow places, m3/s:\n' + tight.sort((a, b) => b[0] - a[0]).slice(0, 25).map(([q, t]) => `  ${q.toFixed(2)} ${t}`).join('\n'));
  for (const e of extra) if (e.path && e.air) { const a = airOf(e.id) || airOf(e.id.replace(/-in$/, '-rise')) || airOf(`air/fan/${e.id.split('/').at(-1).replace('-in', '')}`); if (a) e.air = a; }
}
const flights = [...plan.runs, ...plan.halls].flatMap(r => (r.c?.flights ?? []).map((f, i) => ({id: `${r.id ?? r.c.name}-${i}`, ...f}))); for (const b of overFlights(flights, mine.map(full))) lost.push(`over a flight: ${b.run} on ${b.flight} at ${b.at.map(v => v.toFixed(2))}`);
for (const e of mine) { const b = work(full(e)).bad; for (const t of b) lost.push(`${e.id}: ${t}`); }

// --- telling and writing ----------------------------------------------------------------------------------
const metres = L => L.reduce((s, e) => s + work(full(e)).length, 0), sq = L => { const n = {}; for (const e of L) { const k = e.size.join(' x '); n[k] = (n[k] ?? 0) + Math.round(work(full(e)).length); } return n; };
// A trunk that goes on past the last piece on it is cut there.
{ const near = (p, q) => Math.hypot(...p.map((v, k) => v - q[k])) < .12; for (const e of mine) { const on = [...mine, ...extra].filter(q => q.from?.[0] === e.id && q.path).map(q => q.path[0]).concat(things.filter(o => o.from[0] === e.id).map(o => o.at)); while (e.path.length > 2 && on.length && !on.some(p => near(p, e.path.at(-1))) && on.some(p => near(p, e.path.at(-2)))) e.path.pop(); } }
const fast = mine.map(e => ({id: e.id, v: e.air / e.size[0] / e.size[1], e})).sort((a, b) => b.v - a.v);
console.log(`fresh ${made.fresh.length} runs, ${metres(made.fresh).toFixed(0)} m; foul ${made.foul.length} runs, ${metres(made.foul).toFixed(0)} m; ${things.length} outlets`);
console.log('sizes, m:', sq(mine)); console.log('faster than 8 m/s:', fast.filter(f => f.v > 8).length, 'than 12:', fast.filter(f => f.v > 12).length, fast.slice(0, 60).map(f => `${f.id} ${f.v.toFixed(0)} (${f.e.air} through ${f.e.size}) ${f.e.path[1].slice(0, 2)} | ${f.e.why}`).join('\n'));
const asked = rooms.filter(r => need(r).list === 'fan'); console.log(`rooms that want a fan: ${asked.length}, reached: ${asked.filter(r => got.has(r.id)).length}, with less than the rule asks: ${things.filter(o => o.wants).length}, less than half: ${things.filter(o => o.wants > 2 * o.air).length}, less than a fifth: ${things.filter(o => o.wants > 5 * o.air).length}; asked ${things.reduce((s, o) => s + (o.wants ?? o.air), 0).toFixed(1)}, brought ${things.reduce((s, o) => s + o.air, 0).toFixed(1)}`);
const byShaft = {}; for (const e of mine) if (byId.has(e.from[0])) byShaft[e.from[0]] = r3((byShaft[e.from[0]] ?? 0) + e.air); console.log(byShaft);
for (const [k, L] of Object.entries(Object.groupBy(lost, t => t.split(':')[0]))) { console.log(`${L.length}  ${k}`); for (const t of L.slice(0, has('--all') ? 1e9 : 12)) console.log('     ' + t); }
// The oak front of the offices on C (ship/purser-plan.mjs, #3299) is thicker than a wall: the mouth is at its inner face.
for (const [room, y] of [['c-enquiry-office', -10.09], ['c-purser-s-office', -9.645]]) { const o = things.find(o => o.id === 'air/louvre/' + room), e = o && mine.find(e => e.id === o.from[0]), p = e?.path.at(-1); if (p && Math.abs(p[1] - o.at[1]) < .02 && Math.abs(p[1] + 9.65) < .2) { p[1] = y; o.at[1] = y; } }
if (!dry) {
  const G = [['supply trunks to passages and rooms', made.fresh], ['foul air from lavatories, pantries and galleys', made.foul], ['louvres and gratings', things], ['fans of the bow', extra]].map(([group, L]) => ({group, laid: 'air', ...base, entries: L.map(e => ({...bare(e), under: .1})) /* laid to the present height of the decks: runs-steel.mjs would lower it otherwise */}));
  for (const g of G) { for (const e of g.entries) Object.setPrototypeOf(e, base); holes(g.entries.filter(e => e.path)); }
  const now = JSON.parse(readFileSync(FILE, 'utf8'));
  // The cable that runs-links.mjs brought to a fan stays with it while the fan stands where it stood.
  { const was = new Map(now.groups.filter(g => g.laid === 'air').flatMap(g => g.entries).filter(e => e.what === 'fan' && e.needs).map(e => [e.id, e])); for (const g of G) for (const e of g.entries) { const o = was.get(e.id); if (o && String(o.at) === String(e.at)) { e.joints = {...e.joints, el: o.joints.el}; e.needs = o.needs; } } }
  now.groups = [...now.groups.filter(g => g.laid !== 'air'), ...G];
  // Rooms that got no mouth, each with the reason, and the rule for the test.
  const has1 = served(now.groups.flatMap(g => g.entries ?? []).map(e => ({sys: 'air', what: e.what, ...e}))), unknown = {}; for (const r of asked) if (!has1.has(r.id)) unknown[r.id] = PHOTO.has(r.id) ? 'Unresolved: the room is made after a photograph that shows no duct, and none was found beside it' : 'Unresolved: no way found from a shaft or fan that is clear of steel, pipes, doors and headroom';
  now.air = {rule: 'crew/tools/ventilation-rooms.mjs. air: cubic metres a second that a piece brings; wants: what the rule asks for the room, where that is more', fastest: FASTEST, throat: THROAT, speeds: 'Chosen; no source of the time gives them for this ship', unknown};
  const rows = a => '[\n' + a.map(e => JSON.stringify(e)).join(',\n') + '\n]', LONG = ['entries', 'runs', 'things', 'outlets', 'plant'];
  // Since 25 December 2026 the list holds what this tool did not lay: rooms served later (`graft-`),
  // some fifty links opened, ducts led round stairs, doors and bulkhead B. To lay all anew would
  // lose it without a word. TRIAL=<file> writes beside; --over-hand says that one means it.
  if (!process.env.TRIAL && !has('--over-hand') && JSON.parse(readFileSync(FILE, 'utf8')).groups.some(g => (g.entries ?? []).some(e => /\/graft-/.test(e.id)))) { console.error('Not written: ventilation.json holds ducts laid by hand (graft-...). TRIAL=<file> writes a copy; --over-hand lays over them.'); process.exit(4); }
  writeFileSync(process.env.TRIAL ?? FILE,'{\n' + Object.entries(now).map(([k, v]) => JSON.stringify(k) + ': ' + (k === 'groups' ? '[\n' + v.map(({entries, ...g}) => JSON.stringify(g).slice(0, -1) + ', "entries": ' + rows(entries) + '}').join(',\n') + '\n]' : LONG.includes(k) && Array.isArray(v) ? rows(v) : JSON.stringify(v))).join(',\n') + '\n}\n'); tell('written');
}
