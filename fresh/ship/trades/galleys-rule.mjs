// The working rooms where food was made: what stands in each and where. Drawn by galleys.mjs.
//
// Three sources, in this order. The plant of crew/runs/galleys.json, to which the pipes were
// laid. The dressers, tables and lockers that Paul Lee's plan (modern) draws: galley-plan.json.
// In rooms he does not detail, the pieces of the plan data, which follow Plates IV and V.
// A piece goes to its wall, slides or shortens where a door or another piece is in its way, and
// is left out where a person could no longer pass: `left` names those.
import {readFileSync} from 'node:fs';
import {inside, itemsIn, plan, roomAt, roomOf} from '../plan.mjs';
import {hingeAt} from '../first-doors.mjs';
import {LIFTS} from '../ways-plan.mjs';
import {entries, listOf} from '../networks.mjs';
import {gap, meet, within} from './cabin-fit.mjs';
import {shape} from './lower-kit.mjs';

const read = n => JSON.parse(readFileSync(new URL(`../../crew/runs/${n}.json`, import.meta.url), 'utf8'));
const LEE = read('galley-plan'), PLANT = read('galleys').plant;
const DEG = Math.PI / 180, SKIRT = .018, BODY = .30, CELL = .06, WIDE = 1.6;

// The first-class pantries and the ways to the saloon beside them are one room: what the plan
// data has as walls between them are the fronts of counters (Lee's plan; BL24990/038 looks across).
export const ZONES = [['d-pantry1-port', 'd-pantry-door-1'], ['d-pantry1-starboard', 'd-pantry-door--1'], ['d-stewards-way'],
  ...['d-galley', 'd-pantry2', 'd-butchers', 'd-bakers', 'd-bake', 'd-scullery', 'd-knives', 'd-veg', 'd-scour', 'd-larder', 'd-saloon-locker', 'd-china', 'd-glass', 'd-china2a', 'd-china2b', 'd-glass2', 'd-pl2', 'd-bar1', 'd-bar2', 'd-fore-pantry',
    'b-restaurant-galley', 'b-restaurant-pantry', 'b-restaurant-confectionery', 'b-restaurant-scullery', 'b-restaurant-larder', 'b-restaurant-fish-store', 'b-restaurant-wine-room', 'b-chef-s-larder', 'b-foremost-pantry', 'b-aft-pantry', 'b-second-class-smoking-room-bar',
    'a-fore-pantry', 'a-lounge-pantry', 'a-lounge-bar', 'a-first-class-smoking-room-bar', 'a-smoking-room-pantry', 'officers-pantry', 'boat-officers-smoking-room-pantry',
    'c-forward-pantry-by-first-class-entrance', 'c-pantry-beside-c117', 'c-maids-and-valets-pantry', 'c-3bar', 'c-crew-galley',
    'e-potato-washing-space', 'e-engineers-pantry', 'e-third-bar', 'e-3mid-pantry', 'e-stewards-pantry', 'e-mid-pantry', 'e-court-pantry',
    'f-third-galley', 'f-bakery', 'f-butchers-shop', 'f-potato-washing-place', 'f-third-class-pantry-starboard', 'f-third-class-pantry-port', 'f-third-pantry-starboard-c-compartment', 'g-thawing', 'g-ice-making'].map(id => [id])];
export const HOME = new Map(ZONES.flatMap(z => z.map(id => [id, z[0]])));

// --- the room ----------------------------------------------------------------------
const seg = (x, y, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1))); return Math.hypot(x - a[0] - u * t, y - a[1] - v * t); };
const zones = new Map();
// Plate IV draws a closed box on D at x 81 to 82.8, y -2.2 to 1.2, just where the main smoke pipe
// (galley/flue/main) rises. Lee takes it for a dresser; here it is the casing of the pipe (inferred).
// Its after side is the wall of the room, and it stops short of the grill to starboard.
export const CASE = {room: 'd-galley', box: [81.382, -2.05, 82.8, 1.15], tall: 2.3};
export function zone(id) {
  if (zones.has(id)) return zones.get(id);
  const ids = ZONES.find(z => z[0] === id), Rs = ids.map(shape), r = Rs[0].r, raw = Rs.map(R => R.r.ring), In = (x, y) => raw.some(q => inside(q, x, y));
  // Stretches of wall that are there: a line with the same room on both sides is none.
  const edges = Rs.flatMap(R => R.edges.flatMap(b => {
    const n = Math.max(1, Math.ceil(b.l / .1)), real = Array.from({length: n}, (_, i) => { const p = b.at((i + .5) * b.l / n, 0, -.17); return b.side || Rs.length === 1 || !In(p[0], p[1]); }), out = [];
    for (let i = 0; i < n; i++) if (real[i]) { let j = i; while (j < n && real[j]) j++; out.push({b, R, n: b.n, e: [-b.e[0], -b.e[1]], a: i * b.l / n, z: j * b.l / n, holes: b.holes.filter(h => h.b > i * b.l / n + .05 && h.a < j * b.l / n - .05)}); i = j; }
    return out;
  }));
  const doors = [], keep = [];
  for (const w of edges) for (const h of w.holes) {
    const out = (a, b, d0, d1) => [[a, d0], [b, d0], [b, d1], [a, d1]].map(([s, d]) => w.b.at(s, 0, d).slice(0, 2));
    if (h.lo > .5) { keep.push({why: 'light', poly: out(h.a, h.b, 0, .22), lo: h.lo, hi: h.hi}); continue; }
    const wide = h.b - h.a, m = (h.a + h.b) / 2; doors.push({w, h, at: w.b.at(m, 0, BODY + .06), out});
    if (wide > WIDE) { keep.push({why: 'way', poly: out(m - .5, m + .5, 0, .8), lo: 0, hi: 2}); continue; }
    const A = w.b.at(h.a, 0), B = w.b.at(h.b, 0), atA = !hingeAt(A, B, A[2]), s = atA ? h.a : h.b, k = atA ? 1 : -1;
    keep.push({why: 'door', poly: [[s, 0], ...Array.from({length: 7}, (_, i) => { const t = i / 6 * 92 * DEG; return [s + k * wide * Math.cos(t), wide * Math.sin(t)]; })].map(([u, d]) => w.b.at(u, 0, d).slice(0, 2)), lo: 0, hi: 2.05}, {why: 'casing', poly: out(h.a - .07, h.b + .07, 0, .06), lo: 0, hi: 2.1});
  }
  const xs = raw.flat().map(p => p[0]), ys = raw.flat().map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), nx = Math.ceil((Math.max(...xs) - x0) / CELL), ny = Math.ceil((Math.max(...ys) - y0) / CELL), open = new Uint8Array(nx * ny);
  const lines = edges.map(w => [w.b.at(w.a, 0).slice(0, 2), w.b.at(w.z, 0).slice(0, 2)]);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + .5) * CELL, y = y0 + (j + .5) * CELL; if (In(x, y) && lines.every(([a, b]) => seg(x, y, a, b) >= BODY - .03)) open[i + j * nx] = 1; }
  // The goods lifts, ship/ways-plan.mjs: their shafts, and before each hatch room for a man.
  for (const L of LIFTS) if (L.decks.includes(r.d)) {
    const [a, b, c, e] = L.box, put = (why, x0, y0, x1, y1) => keep.push({why, poly: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], lo: 0, hi: 2.6}), s = L.stops[r.d]; put('lift', a - .04, b - .04, c + .04, e + .04);
    if (s === '-x') put('lift', a - .6, b, a, e); else if (s === '+x') put('lift', c, b, c + .6, e); else if (s === '-y') put('lift', a, b - .6, c, b); else if (s === '+y') put('lift', a, e, c, e + .6);
  }
  // The casing of the main smoke pipe, which comes up through the floor of the galley by its after wall.
  if (id === CASE.room) { const [a, b, c, e] = CASE.box; keep.push({why: 'flue', poly: [[a, b], [c, b], [c, e], [a, e]], lo: 0, hi: CASE.tall}); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + .5) * CELL, y = y0 + (j + .5) * CELL; if (x < c + BODY && y > b - BODY && y < e + BODY) open[i + j * nx] = 0; } }
  const Z = {id, ids, Rs, r, d: r.d, In, edges, doors, keep, x0, y0, nx, ny, open, lines, box: [x0, y0, Math.max(...xs), Math.max(...ys)], floor: r.floor, h: r.height, steel: Math.min(...Rs.map(R => R.steel))};
  Z.base = walk(Z, []); zones.set(id, Z); return Z;
}
const shade = new WeakMap();
// Where a person can stand and get to: {doors: which are joined, at(x, y)}.
export function walk(Z, set) {
  const {nx, ny, x0, y0} = Z, free = new Uint8Array(Z.open), cell = (x, y) => Math.floor((x - x0) / CELL) + Math.floor((y - y0) / CELL) * nx;
  for (const c of set) {
    if (c.foot > 1.7 || c.top < .06) continue;
    if (!shade.has(c)) { const l = [], X = c.poly.map(p => p[0]), Y = c.poly.map(p => p[1]); for (let j = Math.max(0, Math.floor((Math.min(...Y) - .4 - y0) / CELL)); j < Math.min(ny, (Math.max(...Y) + .4 - y0) / CELL); j++) for (let i = Math.max(0, Math.floor((Math.min(...X) - .4 - x0) / CELL)); i < Math.min(nx, (Math.max(...X) + .4 - x0) / CELL); i++) if (gap(c.poly, x0 + (i + .5) * CELL, y0 + (j + .5) * CELL) < BODY - .03) l.push(i + j * nx); shade.set(c, l); }
    for (const k of shade.get(c)) free[k] = 0;
  }
  const mark = new Int32Array(nx * ny), size = [0]; let n = 0;
  const starts = Z.doors.map(D => { for (const r of [0, .06, .12, .18, .24, .32]) for (let a = 0; a < 8; a++) { const k = cell(D.at[0] + r * Math.cos(a * Math.PI / 4), D.at[1] + r * Math.sin(a * Math.PI / 4)); if (free[k]) return k; } return -1; });
  const flood = k0 => { n++; let s = 0; const todo = [k0]; mark[k0] = n; while (todo.length) { const k = todo.pop(), i = k % nx; s++; for (const v of [i ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if (v >= 0 && v < free.length && free[v] && !mark[v]) { mark[v] = n; todo.push(v); } } size.push(s); };
  for (const k of starts) if (k >= 0 && !mark[k]) flood(k);
  const main = size.indexOf(Math.max(...size)), doors = starts.map(k => k >= 0 && mark[k] === main);
  return {doors, area: Math.max(...size) * CELL * CELL, at: (x, y) => main > 0 && mark[cell(x, y)] === main};
}

// --- one piece in its place ----------------------------------------------------------
// A piece is {x, y: middle of its foot, a: which way its front looks, l along the front, d deep}.
export const poly = (c, m = 0) => { const X = [Math.cos(c.a), Math.sin(c.a)], Y = [-X[1], X[0]]; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [c.x + X[0] * i * (c.d / 2 + m) + Y[0] * j * (c.l / 2 + m), c.y + X[1] * i * (c.d / 2 + m) + Y[1] * j * (c.l / 2 + m)]); };
const holds = (Z, P) => P.every((p, i) => { const q = P[(i + 1) % 4], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / .25); return Array.from({length: n}, (_, k) => k / n).every(t => { const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; return Z.In(x, y); }); }) && !Z.lines.some(([a, b]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s <= L; s += .12) if (within(P, a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L, .004)) return true; return false; });
const clash = (a, b) => a.foot < b.top - .002 && b.foot < a.top - .002 && meet(a.poly, b.poly, .004);
// To the wall behind it, if that is near.
function backed(Z, c, reach) {
  const X = [Math.cos(c.a), Math.sin(c.a)]; let best = null;
  for (const w of Z.edges) { if (w.n[0] * X[0] + w.n[1] * X[1] < .97) continue; const o = w.b.at(0, 0), s = (c.x - o[0]) * w.e[0] + (c.y - o[1]) * w.e[1], off = (c.x - o[0]) * w.n[0] + (c.y - o[1]) * w.n[1] - c.d / 2; if (s < w.a - .3 || s > w.z + .3 || off < -.9 || off > reach) continue; if (!best || Math.abs(off) < Math.abs(best.off)) best = {w, s, off}; }
  return best;
}
const turned = (Z, c, near = .5) => { // no front given: the wall that is nearest behind one of its long sides
  let best = null; for (const w of Z.edges) { const o = w.b.at(0, 0), s = (c.x - o[0]) * w.e[0] + (c.y - o[1]) * w.e[1], off = (c.x - o[0]) * w.n[0] + (c.y - o[1]) * w.n[1]; if (s < w.a - .2 || s > w.z + .2 || off < -.6) continue; const long = Math.abs(w.e[0]) > .7 ? c.w >= c.v * .8 : c.v >= c.w * .8; if (!long) continue; if (!best || off < best.off) best = {off, w}; }
  return best && best.off < near + 1.2 ? Math.atan2(best.w.n[1], best.w.n[0]) : null;
};
const why = new Map();
function set(Z, stand, c, {slide = .6, shrink = [1], reach = .5, fixed = false, face = true} = {}) {
  const tries = [0]; for (let s = .06; s <= slide + 1e-6; s += .06) tries.push(s, -s);
  let last = 'no room'; const was = walk(Z, stand).doors;
  for (const k of shrink) for (const t of tries) {
    const q = {...c, l: c.l * k}, Y = [-Math.sin(c.a), Math.cos(c.a)]; q.x += Y[0] * t; q.y += Y[1] * t;
    const w = backed(Z, q, reach); if (w) { q.wall = w.w; q.a = Math.atan2(w.w.n[1], w.w.n[0]); q.x -= w.w.n[0] * (w.off - SKIRT); q.y -= w.w.n[1] * (w.off - SKIRT); }
    q.poly = poly(q); if (!holds(Z, poly(q, -.004))) { last = 'a wall'; continue; }
    const hit = stand.find(o => clash(o, q)); if (hit) { last = hit.name; continue; }
    const z = Z.keep.find(z => z.lo < q.top && z.hi > q.foot && meet(z.poly, q.poly, .01)); if (z) { last = 'a ' + z.why; continue; }
    if (q.top > .06 && q.foot < 1.7) {
      const W = walk(Z, [...stand, q]); const lost = was.some((v, i) => v && !W.doors[i]); if (lost) { last = 'the way to a door'; continue; }
      const X = [Math.cos(q.a), Math.sin(q.a)], before = o => [-.3, -.15, 0, .15, .3].some(u => [.33, .39, .45, .55].some(v => W.at(o.x + X[0] * (o.d / 2 + v) - X[1] * o.l * u, o.y + X[1] * (o.d / 2 + v) + X[0] * o.l * u)));
      if (face && !before(q)) { last = 'nobody can stand before it'; continue; }
      const shut = stand.find(o => o.top > .06 && o.foot < 1.7 && o.served && !((X, o) => [-.3, -.15, 0, .15, .3].some(u => [.33, .39, .45, .55].some(v => W.at(o.x + X[0] * (o.d / 2 + v) - X[1] * o.l * u, o.y + X[1] * (o.d / 2 + v) + X[0] * o.l * u))))([Math.cos(o.a), Math.sin(o.a)], o)); if (shut) { last = 'the front of ' + shut.name; continue; }
      q.served = face;
    }
    q.moved = Math.hypot(q.x - c.x, q.y - c.y); return q;
  }
  why.set(c, last);
  if (fixed) { const q = {...c, forced: last}; q.poly = poly(q); return q; }
  return null;
}
const nay = c => why.get(c);

// --- the plant ------------------------------------------------------------------------
// What each thing of the list is, by its id: pieces about its middle, `at` along the front and
// `back` behind the middle; `a` in degrees, 0 forward, 90 to port.
const P = (prop, a, l, d, top, w = {}, more = {}) => ({prop, a, l, d, top, with: w, ...more});
// A hot press with the bain-marie in the middle, as Lee draws it, and 1.3 of its top kept
// bare for the electric hot plates and the egg boiler, which take their steam from the press.
const BARE = 1.3, ON_PRESS = [['egg-boiler', -.3, {n: 4}], ['hot-plate', .32, {n: 2}]];
const press = (a, l, d) => { const m = 1.3, s = (l - m) / 2, t = s - BARE; return [P('hot-press', a, s, d, 1.05, {long: s, deep: d}, {at: -(m + s) / 2}), P('bain-marie', a, m, d, 1.05, {long: m, deep: d}), P('hot-press', a, BARE, d, 1.05, {long: BARE, deep: d, ware: false}, {at: (m + BARE) / 2, on: ON_PRESS}), P('hot-press', a, t, d, 1.05, {long: t, deep: d}, {at: m / 2 + BARE + t / 2})]; };
const pot = (a, size, tall, o = {}) => P('stockpot', a, size, size, tall + .25, {size, tall, ...o});
const sink = (a, l, d = .7, o = {}) => P('sink', a, l, d, 1.2, {long: l, deep: d, ...o});
export const MAKE = {
  'range-1': () => [P('range', 0, 6.4, 2.5, 1.1, {long: 6.4, deep: 2.5, bays: 6, two: true, open: true})],
  'range-2': () => [P('range', 180, 6.7, 1.2, 1.1, {long: 6.7, deep: 1.2, bays: 6, two: false, open: true})],
  'bainmarie-1-p': () => [P('bain-marie', 90, 2.5, .8, 1.05, {long: 2.5, deep: .8})], 'bainmarie-1-s': () => [P('bain-marie', -90, 2.5, .8, 1.05, {long: 2.5, deep: .8})],
  'roaster-p': () => [P('roaster', 0, 1.0, .95, 1.6, {long: 1.0})], 'roaster-s': () => [P('roaster', 0, 1.7, .95, 1.6, {long: 1.7})],
  'grill-p': () => [P('grill', 0, 1.4, .8, 1.9, {long: 1.4})], 'grill-s': () => [P('grill', 0, 1.4, .8, 1.9, {long: 1.4})],
  'stockpot-1': () => [pot(0, .7, 1)], 'stockpot-2': () => [pot(90, .7, 1)], 'stockpot-3': () => [pot(90, .7, 1)], 'stockpot-4': () => [pot(90, .7, 1)], 'stockpot-5': () => [pot(-90, .7, 1)], 'stockpot-6': () => [pot(-90, .7, 1)],
  ...Object.fromEntries(['p', 's'].map(k => ['ovens-' + k, () => [P('steam-oven', 180, 2.6, .82, 1.7, {long: 2.6, cols: 3}, {back: -.42}), P('steam-oven', 0, 2.6, .82, 1.7, {long: 2.6, cols: 3}, {back: -.42})]])),
  'producer-p': () => [P('producer', 180, .6, .6, 1.6)], 'producer-s': () => [P('producer', 180, .6, .6, 1.6)],
  'sinks-p': () => [sink(-90, 1.9)], machines: () => [P('table', 90, 2.4, .8, .87, {long: 2.4, things: false}, {on: [['slicer', -.75], ['mincer', -.1, {does: 'mince'}], ['mincer', .4, {does: 'whisk'}], ['mincer', .88, {does: 'rub'}]]})],
  'veg-sink': () => [sink(90, 1.4)], 'scour-86.5': () => [sink(90, .9, .7, {bowls: 1, lining: 'copper'})], 'scour-88.2': () => [sink(90, .9, .7, {bowls: 1, lining: 'copper'})], 'scour-89.2': () => [sink(90, .85, .7, {bowls: 1, lining: 'copper'})],
  'bake-perkins': () => [P('bread-oven', 0, 1.3, 2.25, 1.9, {long: 1.3, deep: 2.25})], 'bake-tube': () => [P('bread-oven', 0, 1.4, 2.7, 1.9, {long: 1.4, tube: true})], 'bake-range': () => [P('range', 180, 1.6, 1.0, 1.1, {long: 1.6, deep: 1, bays: 2, two: false})],
  dough: () => [P('dough-mixer', -90, 1.4, 1, 1.4)], prover: () => [P('prover', 180, 1.2, .7, 1.9)],
  'butcher-sinks': () => [sink(-90, 1.8)], 'butcher-cold': () => [P('cold-locker', 180, 2.2, .9, 1.95, {long: 2.2, deep: .9, tall: 1.95, top: false}, {at: -1.1}), P('cold-locker', 180, 2.2, .9, 1.95, {long: 2.2, deep: .9, tall: 1.95, top: false}, {at: 1.1})],
  'p1-press-p': () => press(90, 9.6, .85), 'p1-press-s': () => press(-90, 7.7, .85), 'p1-casing-press-p': () => [P('hot-press', 90, 2.9, .8, 1.05, {long: 2.9, deep: .8})], 'p1-casing-press-s': () => [[107.09, 1.45], [108.95, 1.25]].map(([x, l]) => P('hot-press', -90, l, .8, 1.05, {long: l, deep: .8}, {to: [x, -3.65]})), // under the plate racks of BL24990/038, forward of the open bay
  'p1-sinks-p': () => [sink(-90, 1.8, .7, {}), sink(-90, 1.8)].map((c, i) => ({...c, at: i ? .9 : -.9})), 'p1-sinks-s': () => [sink(90, 1.8), sink(90, 1.8)].map((c, i) => ({...c, at: i ? .9 : -.9})),
  // BL24990/038: next to the corner a dresser like the others, beyond it doors with levers, which are the lockers.
    // Its length, 1.99, comes from the camera of that picture, as does the leg of 1.72.
  'p1-cold-p': () => [P('dresser', 90, 2, .8, .92, {long: 2, deep: .8}, {at: 1.5}), P('cold-locker', 90, 3, .8, .95, {long: 3, deep: .8, tall: .92}, {at: -1})], 'p1-cold-s': () => [P('dresser', -90, 2, .8, .92, {long: 2, deep: .8}, {at: -1.5}), P('cold-locker', -90, 3, .8, .95, {long: 3, deep: .8, tall: .92}, {at: 1})],
  'p1-urns': () => [P('urns', 0, 1.9, .7, 1.7, {n: 3}, {at: -1}), P('urns', 0, 1.9, .7, 1.7, {n: 3}, {at: 1})],
  // Broken where the door to the saloon stands.
  'p2-press': () => [P('hot-press', 0, 3.4, .8, 1.05, {long: 3.4, deep: .8}, {at: -2.6}), P('bain-marie', 0, 1.3, .8, 1.05, {long: 1.3, deep: .8}, {at: -.2}), P('hot-press', 0, 1.3, .8, 1.05, {long: 1.3, deep: .8, ware: false}, {at: 3.45, on: ON_PRESS}), P('hot-press', 0, 1.3, .8, 1.05, {long: 1.3, deep: .8}, {at: 4.75})], 'p2-sinks': () => [-1, 1].map(k => sink(180, 1.5, .7, {}, 0)).map((c, i) => ({...c, at: i ? .75 : -.75})),
  'b-range': () => [P('range', 0, 6.4, .8, 1.1, {long: 6.4, deep: .8, bays: 6, two: false})], 'b-grill': () => [P('grill', 0, .7, .7, 1.9, {long: .7, deep: .7})], 'b-press': () => [P('hot-press', 0, 1.7, .7, 1.05, {long: 1.7, deep: .7})],
  'b-oven': () => [P('steam-oven', -90, .9, .8, 1.6, {long: .9, cols: 1, deep: .8, tall: 1.6})], 'b-conf-sink': () => [sink(90, .8, .6, {bowls: 1, board: false})], 'b-pantry-sinks': () => [sink(-90, 1.2, .7, {bowls: 1, lining: 'copper'}), sink(-90, 1.2, .7, {bowls: 1, lining: 'copper'})].map((c, i) => ({...c, at: i ? .6 : -.6})),
  'b-pantry-press': () => [P('hot-press', 180, 2, .7, 1.05, {long: 2, deep: .7})], 'b-scullery': () => [sink(-90, 2)], 'b-fish': () => [P('tank', 180, 1, .7, .82, {long: 1, does: 'fish'})],
  'f-range': () => [P('range', 0, 3.3, 1.2, 1.1, {long: 3.3, deep: 1.2, bays: 3, two: false, open: true})], 'f-oven-8.35': () => [P('bread-oven', 0, 1.1, 1.2, 1.7, {long: 1.1, deep: 1.2, tall: 1.7})], 'f-oven-9.65': () => [P('bread-oven', 0, 1.1, 1.2, 1.7, {long: 1.1, deep: 1.2, tall: 1.7})],
  ...Object.fromEntries(['8.1', '9.8', '10.9', '11.9'].map(k => ['f-boiler-' + k, () => [pot(180, .9, 1.1)]])), ...Object.fromEntries(['5.2', '6.4', '7.6'].map(k => ['c-boiler' + k, () => [pot(180, .9, 1.1)]])),
  'f-sinks': () => [sink(90, 1.2), sink(90, 1.2)].map((c, i) => ({...c, at: i ? .6 : -.6})), 'f-potato': () => [{...sink(90, 1.3), at: .4}, P('peeler', 90, .6, .6, 1.1, {}, {at: -.7})], 'f-dough': () => [P('dough-mixer', 0, 1.4, 1, 1.4)],
  'f-press-p': () => [P('hot-press', 180, 3.6, .8, 1.05, {long: 3.6, deep: .8})], 'f-press-s': () => [P('hot-press', 180, 3.6, .8, 1.05, {long: 3.6, deep: .8})],
  'f-sinks-p': () => [sink(-90, 1.5), sink(-90, 1.5)].map((c, i) => ({...c, at: i ? .75 : -.75})), 'f-sinks-s': () => [{...sink(180, 1.5), to: [117.3, -13.044]}], // One, at the forward wall, where the plan has it: Plate V gives the corner by the side to the ashes (ways-plan.mjs)
  // The after wall is 2.9 long in the plan data; Lee has the range farther aft, beside the stairs.
  'c-range': () => [P('range', 0, 2.2, .9, 1.1, {long: 2.2, deep: .9, bays: 2, two: false}, {to: [224.1, 9.3]})], 'c-oven': () => [P('steam-oven', 90, .8, .8, 1.6, {long: .8, cols: 1, deep: .8, tall: 1.6}, {to: [225.6, 7.8]})], 'c-sink': () => [sink(-90, 1.4, .7, {}), ].map(c => ({...c, to: [228.6, 9.3]})),
  'e-potato': () => [{...sink(-90, 1.5), at: .4}, P('peeler', -90, .6, .6, 1.1, {}, {at: -.8})], 'g-thaw': () => [sink(-90, 1.4)], 'g-ice': () => [P('tank', 90, 3, 1.1, 1.2, {long: 3, deep: 1.1, tall: 1.2, does: 'ice'})],
};
// Why a room of the list is not the one its middle lies in: these stand where the plan has them.
const ROOM = {'p1-urns': 'd-stewards-way', 'b-oven': 'b-restaurant-confectionery', 'b-conf-sink': 'b-restaurant-confectionery'};
// Pieces of the list that stand on others, or that the hot press contains.
const ON = new Set(['p1-plates']);

// What a word of the plan becomes. l and d come from the drawing.
const deepOf = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const THINGS = {
  dresser: (l, d) => ({d: d = deepOf(d, .5, .8), top: .92, ...o('dresser', {long: l, deep: d})}), table: (l, d, t) => ({d: d = deepOf(d, .65, 1), top: .87, ...o('table', {long: l, deep: d, ...t.marble && {marble: true}, ...t.cloth && {cloth: true}})}), tablemarble: (l, d) => ({d: .6, top: .87, ...o('table', {long: l, deep: .6, marble: true})}),
  block: l => ({l: deepOf(l, .7, 1.3), d: .65, top: .85, ...o('block', {long: deepOf(l, .7, 1.3)})}), coal: () => ({l: 1.0 /* with the shovel beside it: it stood in the swing of a door */, d: .55, top: .8, ...o('coal-box', {long: 1.0})}), cupboard: l => ({d: .5, top: 1.95, ...o('cupboard', {long: l})}), shelves: l => ({d: .5, top: 1.95, ...o('cupboard', {long: l, open: true})}),
  cabinet: l => ({l: deepOf(l, .9, 1.6), d: .5, top: 2.14, ...o('cabinet', {long: deepOf(l, .9, 1.6)})}), cold: l => ({d: .75, top: .95, ...o('cold-locker', {long: l})}), coldtall: l => ({d: .75, top: 1.95, ...o('cold-locker', {long: l, tall: 1.95, top: false})}),
  washer: () => ({l: .9, d: .7, top: 1.3, ...o('dish-washer')}), urns: () => ({l: 1.9, d: .7, top: 1.7, ...o('urns', {n: 3})}), bin: l => ({l: deepOf(l, .9, 1.4), d: .6, top: .85, ...o('tank', {long: deepOf(l, .9, 1.4), deep: .6, does: 'flour'})}), trough: l => ({d: .7, top: .85, ...o('tank', {long: l, deep: .7, does: 'flour'})}),
  breadrack: l => ({l: deepOf(l, .9, 1.6), d: .5, top: 1.9, ...o('prover', {long: deepOf(l, .9, 1.6), deep: .5, racks: true})}), prover: () => ({l: 1.2, d: .7, top: 1.9, ...o('prover')}), sink: l => ({l: deepOf(l, .8, 1.8), d: .6, top: 1.2, ...o('sink', {long: deepOf(l, .8, 1.8), deep: .6, bowls: l > 1.2 ? 2 : 1})}), sinkdry: l => ({l: deepOf(l, .8, 1.8), d: .6, top: 1.2, ...o('sink', {long: deepOf(l, .8, 1.8), deep: .6, bowls: l > 1.2 ? 2 : 1})}),
  panshelf: l => ({d: .5, top: 1.95, ...o('cupboard', {long: l, open: true})}),
};
function o(prop, w = {}) { return {prop, with: w}; }
// The plan data of the smaller rooms: lengths are those of its symbols where it gives them.
const ITEMS = {pantry: 'dresser', dresser: 'dresser', cabinet: 'cupboard', shelves: 'shelves', worktop: 'table', block: 'block', sink: 'sink', wash: 'sink', basket: 'coal', staffTable: 'table', boilerPot: null, range9: null, range10: null, grill: null, roaster: null, oven: null};
const LONG = {dresser: 1.5, cupboard: 1.2, shelves: 1.2, table: 1.8, block: 1.0, sink: .8, coal: .8};

export const taps = [...listOf('plumbing-fresh').values()].filter(e => /^fresh\/tap\//.test(e.id));
// Runs of the networks that end at a piece: within `r` of its outline and not far over it.
const tapped = (c, z) => taps.some(t => Math.abs(t.at[2] - z - .7) < .8 && gap(c.poly, t.at[0], t.at[1]) < .35);

// --- the whole room ---------------------------------------------------------------------
const done = new Map();
export function plan4(id) {
  if (done.has(id)) return done.get(id);
  const Z = zone(id), stand = [], left = [], S = LEE.sheets[Z.d], lee = LEE.things.filter(t => Z.ids.includes(t[0]));
  const add = (c, how) => { const q = set(Z, stand, c, how); if (q) { q.z = Z.floor(q.x); stand.push(q); } else left.push({name: c.name, from: c.from, why: nay(c)}); return q; };
  // The two cabinets with a pediment stand against the casing: their feet in BL24990/038, thrown on
  // the floor by the camera that fits the counter, lie at x 101.2 to 102.4 and 102.6 to 103.8, on
  // the wall of the casing within what a dot means there (.3 m). The list of the plant has a hot press there after a modern plan; it goes forward.
  // The second stands before the after end of the bay to the urns, whose width is an inference
  // (x 102.5 to 106.05): in the picture the bay is open from about 103.8 to 105.9.
  if (id === 'd-pantry1-starboard') for (const x of [101.75, 103.12]) add({x, y: -3.5, a: -Math.PI / 2, foot: 0, name: 'cabinet', from: 'BL24990/038', ...THINGS.cabinet(1.25)}, {slide: .1, reach: .4});
  for (const e of PLANT) {
    const key = e.id.replace('galley/', ''), home = ROOM[key] ?? (key === 'p2-sinks' ? 'd-pantry2' : e.room); if (!Z.ids.includes(home) || ON.has(key)) continue;
    if (!MAKE[key]) throw Error(`galleys: nobody says what ${e.id} looks like`);
    for (const {at = 0, back = 0, a: deg, to = e.at, ...m} of MAKE[key]()) {
      const a = deg * DEG, X = [Math.cos(a), Math.sin(a)], c = {...m, name: m.prop, a, x: to[0] - X[1] * at - X[0] * back, y: to[1] + X[0] * at - X[1] * back, foot: 0, plant: e.id, from: e.id, evidence: e.evidence, needs: e.needs, drain: e.drain};
      // How far it may slide along its front: farther where the place of the list lies in a door or in a wall.
      const far = /p2-sinks/.test(key) ? 4 : /stockpot-2/.test(key) ? 3 : /[cf]-boiler|c-oven|c-range|veg-sink/.test(key) ? 1.5 : .5;
      add(c, {slide: far, reach: key === 'p2-sinks' ? 2 : /range-1|range-2|ovens|stockpot-[3-6]|bainmarie|machines|p1-(press|cold)|urns/.test(key) ? .02 : .75, shrink: /stockpot|boiler|mixer|dough|peeler/.test(m.prop + key) ? [1] : [1], fixed: true, face: !/producer|tank/.test(m.prop)});
    }
  }
  // The rounded corner and the short leg of the pantry counters, joined to the cold lockers.
  for (const [k, sy] of [['d-pantry1-port', 1], ['d-pantry1-starboard', -1]]) if (id === k) {
    const cold = stand.filter(c => /p1-cold/.test(c.plant)), x0 = Math.min(...cold.map(c => c.x - c.l / 2)), yi = cold[0].y - sy * .4, T = .92, L = 1.72;
    // Beyond a way of .68 a short dresser stands in line with the leg.
    const far = {name: 'dresser', prop: 'dresser', with: {long: 1.2, deep: .77}, a: Math.PI, x: x0 - .8 + .385, y: yi - sy * (L + .68 + .6), l: 1.2, d: .77, foot: 0, top: T, from: 'BL24990/038'}; far.poly = poly(far); far.z = Z.floor(far.x);
    if (sy < 0) stand.push(far);
    // Its square, for the checks; it is drawn from its inner corner.
    const q = {name: 'dresser-corner', prop: 'dresser-corner', with: {deep: .8}, a: sy > 0 ? 90 * DEG : 180 * DEG, x: x0 - .4, y: yi + sy * .4, l: .8, d: .8, foot: 0, top: T, origin: [x0, yi], from: 'BL24990/038'}; q.poly = poly(q); q.z = Z.floor(q.x); stand.push(q);
    const g = {name: 'dresser', prop: 'dresser', with: {long: L, deep: .8, stands: true}, a: Math.PI, x: x0 - .4, y: yi - sy * L / 2, l: L, d: .8, foot: 0, top: T, from: 'BL24990/038', served: true}; g.poly = poly(g); g.z = Z.floor(g.x); stand.push(g);
  }
  for (const [room, word, b, more = {}] of lee) {
    if (word === 'corner' || more.leg || word === 'hoist') continue;
    if (word === 'plates' || word === 'bottles') continue;
    const x0 = S.at + (b[0] - S.px0) / S.k, x1 = S.at + (b[2] - S.px0) / S.k, y0 = (S.mid - b[3]) / S.ky, y1 = (S.mid - b[1]) / S.ky, c0 = {x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, v: y1 - y0}, face = more.face, a = face ? {'+x': 0, '-x': Math.PI, '+y': Math.PI / 2, '-y': -Math.PI / 2}[face] : turned(Z, c0);
    if (id === CASE.room && word === 'dresser' && c0.x < CASE.box[2] && c0.y > CASE.box[1] && c0.y < CASE.box[3]) { left.push({name: word, from: 'Lee', why: 'it is the box round the smoke pipe'}); continue; }
    if (a === null) { left.push({name: word, from: 'Lee', why: 'no wall behind it'}); continue; }
    const across = Math.abs(Math.cos(a)) > .7, l = across ? c0.v : c0.w, d = across ? c0.w : c0.v, make = THINGS[word]; if (!make) throw Error('galleys: no object for ' + word);
    add({x: c0.x, y: c0.y, a, foot: 0, l, name: word, from: 'Lee', ...make(l, d, more), room}, {slide: .9, reach: face ? .12 : 1.0, shrink: [1, .9, .8, .65, .5]});
  }
  // Rooms the plan leaves empty get what the plan data has.
  if (!lee.length || lee.length < 2 && !PLANT.some(p => Z.ids.includes(p.room))) for (const i of Z.ids.flatMap(itemsIn)) {
    const word = ITEMS[i.kind]; if (word === undefined || word === null) continue; const l = Math.min(2, i.length ?? LONG[word]) || LONG[word], make = THINGS[word](l, .55, {});
    add({x: i.x, y: i.y, a: i.angle + Math.PI / 2, foot: 0, l, name: word, from: i.id, ...make}, {slide: 1.2, reach: .8, shrink: [1, .85, .7, .55]});
  }
  for (const c of stand) {
    if (c.with?.long &&Math.abs(c.with.long - c.l) > .001) c.with = {...c.with, long: +c.l.toFixed(3)};
    if (c.prop === 'urns') c.with = {...c.with, n: Math.max(1, Math.floor(c.l / .62))};
    // No water, no tap.
    if (c.prop === 'sink') { c.wet = !!c.plant || tapped(c, c.z); if (!c.wet) c.with = {...c.with, taps: false}; }
  }
  // What a plan drew within a few centimetres comes in even sizes, never larger than drawn, its back
  // where it was: else every dresser of the ship would be a form of its own.
  for (const c of stand) if (!c.plant && c.from !== 'BL24990/038' && c.with.long && !c.with.leg && !c.origin) {
    const even = (v, s) => +(Math.floor(v / s + .02) * s).toFixed(2), l = even(c.l, c.l > 1.6 ? .2 : .1), d = c.with.deep ? Math.max(.5, even(c.d, .1)) : c.d; if (d > c.d + .001) continue;
    const by = (c.d - d) / 2; c.x -= Math.cos(c.a) * by; c.y -= Math.sin(c.a) * by; c.with = {...c.with, long: l, ...c.with.deep && {deep: d}}; c.l = l; c.d = d; c.poly = poly(c); c.z = Z.floor(c.x);
  }
  // Where one counter follows another without a gap the cloth runs on, and there is no rim between them.
  const tops = stand.filter(c => /^(dresser|cold-locker|dresser-corner)$/.test(c.prop) && Math.abs(c.top - .93) < .06);
  for (const c of tops) if (c.prop !== 'dresser-corner') { const Y = [-Math.sin(c.a), Math.cos(c.a)], join = [-1, 1].map(s => tops.some(o => o !== c && inside(o.poly, c.x + Y[0] * s * (c.l / 2 + .04), c.y + Y[1] * s * (c.l / 2 + .04))) ? s < 0 ? '-' : '+' : '').join(''); if (join) c.with = {...c.with, join}; }
  const out = {Z, stand, left, hung: hang(Z, stand), boards: boards(Z, stand), walk: walk(Z, stand)}; done.set(id, out); return out;
}
// Slatted boards to stand on, before the ranges and the sinks (RMG 20344).
function boards(Z, stand) {
  const out = []; for (const c of stand) if (c.plant && /^(range|sink)$/.test(c.prop)) for (const k of c.with.two ? [1, -1] : [1]) {
    const n = Math.max(1, Math.floor((c.l + .1) / 1.9)), l = Math.min(1.8, c.l / n - .1), X = [Math.cos(c.a), Math.sin(c.a)];
    for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * c.l / n, off = k * (c.d / 2 + (c.prop === 'range' ? .46 : .30)), q = {prop: 'duckboard', name: 'duckboard', a: c.a, l, d: .46, foot: 0, top: .04, x: c.x + X[0] * off - X[1] * u, y: c.y + X[1] * off + X[0] * u, with: {long: +l.toFixed(2)}, from: 'rule'}; q.poly = poly(q); q.z = Z.floor(q.x);
      if (holds(Z, q.poly) && ![...stand, ...out].some(o => clash(q, o)) && !Z.keep.some(z => z.why === 'door' && meet(z.poly, q.poly, .01))) out.push(q); }
  }
  return out;
}

// --- to what it is joined ----------------------------------------------------------------------
const lines = listsOf(), NEARBY = /^(galley\/flue|steam\/galley|fresh\/(drink|hot|cold)|waste|salt\/cold)\//;
function listsOf() { const all = []; for (const e of entries()) if (e.path?.length > 1 && /^(steam|fresh|salt|waste|el|galley|air|brine)$/.test(e.sys ?? e.id.split('/')[0])) all.push(e); return all; }
const sysOf = e => e.id.split('/')[0] === 'galley' ? e.sys : e.sys ?? e.id.split('/')[0];
// The runs that end at a piece: an end of theirs within .45 of its outline and not over 2.1 up.
export function netOf(c) {
  const z = c.z, name = c.plant, own = lines.filter(e => name && (e.id.endsWith('/' + name) || e.id.endsWith(name.replace('galley/', '/')) || [e.from, e.to].flat().includes(name))), got = new Map(own.map(e => [e.id, sysOf(e)]));
  // What only ends near by counts where it is of a service a kitchen uses; not a duct or a feeder on its way past.
  for (const e of lines) if (!got.has(e.id) && NEARBY.test(e.id) && !/vent|wc|soil|\/plant\//.test(e.id)) for (const p of [e.path[0], e.path.at(-1)]) if (p[2] > z - .5 && p[2] < z + 2.1 && Math.abs(p[0] - c.x) < 4 && Math.abs(p[1] - c.y) < 4 && gap(c.poly, p[0], p[1]) < .45) { got.set(e.id, sysOf(e)); break; }
  return [...got].map(([id, sys]) => ({id, sys}));
}

// --- what hangs -----------------------------------------------------------------------------
const BAR = /bar\d?$|-bar\b|wine/;
function hang(Z, stand) {
  const hung = [], id = Z.id, top = c => Z.steel, galley = /galley|scour|butchers/.test(id);
  // On a wall: `lo` to `hi` over the floor, `out` from it, near x, y.
  const wall = (prop, l, lo, hi, out, near, w = {}, reach = .5) => {
    let best = null; if (hi > Z.steel - .03) return null;
    for (const e of Z.edges) { if (e.b.side) continue; for (let s = e.a + l / 2 + .06; s <= e.z - l / 2 - .06; s += .06) {
      const p = e.b.at(s, 0, SKIRT / 3), v = Math.hypot(p[0] - near[0], p[1] - near[1]); if (v > reach || best && v >= best.v) continue;
      if (e.holes.some(h => h.lo - .08 < hi && h.hi + .08 > lo && h.a - .08 < s + l / 2 && h.b + .08 > s - l / 2)) continue;
      const q = {x: p[0] + e.n[0] * out / 2, y: p[1] + e.n[1] * out / 2, a: Math.atan2(e.n[1], e.n[0]), l, d: out, foot: lo, top: hi}; q.poly = poly(q);
      if ([...stand, ...hung].some(o => clash(o, q)) || !holds(Z, poly(q, -.01)) || Z.keep.some(z => z.why === 'door' && lo < 2.05 && meet(z.poly, q.poly, .01))) continue;
      best = {v, q, p};
    } }
    if (!best) return null; const c = {...best.q, prop, name: prop, with: w, at: best.p, z: Z.floor(best.p[0]) + lo, origin: best.p, from: 'rule'}; hung.push(c); return c;
  };
  const back = c => [c.x - Math.cos(c.a) * c.d / 2, c.y - Math.sin(c.a) * c.d / 2];
  // Under the beams, over a piece: it hangs from the plate between them.
  const over = (prop, x, y, a, l, d, low, w) => { const c = {prop, name: prop, x, y, a, l, d, foot: low, top: Z.h, with: w, from: 'rule'}; c.poly = poly(c); if (hung.some(o => clash(o, c))) return; c.z = Z.floor(x) + low; hung.push(c); };
  for (const c of stand) {
    // Where the flue rises behind the plate (the third-class galley) the rack hangs forward of it and is narrower.
    if (c.prop === 'range' && c.l > 1.9 && Z.h > 2.4) { const rises = c.plant === 'galley/f-range', D = rises ? .66 : Math.min(1.1, c.d - .2), off = rises ? .13 : c.d < 2 ? -.1 : 0, l = Math.min(c.l - .5, 5.6), n = l > 3.2 ? 2 : 1; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * l / n; over('pan-rack', c.x - Math.sin(c.a) * u + Math.cos(c.a) * off, c.y + Math.cos(c.a) * u + Math.sin(c.a) * off, c.a, l / n - .1, D, 1.85, {long: +(l / n - .1).toFixed(2), deep: D, up: +(Z.h - 1.85 - .01).toFixed(3), tiers: Z.h > 2.9 ? 2 : 1}); } }
  }
  // A hood over each pair of stock pots, where a trunk of foul air passes near enough to take its neck
  // (RMG 20651: Wilson's hood stands over the pots, not over the range).
  const pots = stand.filter(c => /^galley\/stockpot/.test(c.plant)); for (const a of pots) for (const b of pots) if (a.x < b.x && a.a === b.a && Math.abs(b.y - a.y) < .1 && b.x - a.x < 1.2) {
    const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, k = Math.sign(Math.sin(a.a)), low = 1.95; let best = null;
    for (const e of lines) if (/^air\/duct\/.-foul/.test(e.id) && Array.isArray(e.size)) for (let i = 1; i < e.path.length; i++) { const [p, q] = [e.path[i - 1], e.path[i]]; if (Math.abs(p[1] - q[1]) > .01 || Math.min(p[0], q[0]) > x - .14 || Math.max(p[0], q[0]) < x + .14) continue; const h = (p[2] + q[2]) / 2 - Z.floor(x) - low, off = p[1] - y, side = off - Math.sign(off) * e.size[0] / 2; if (h < .3 || h > .9 || Math.abs(side) > .75 || Math.abs(side) < .2) continue; if (!best || Math.abs(side) < Math.abs(best.side)) best = {e, h, side}; }
    if (best) { over('hood', x, y, a.a, b.x - a.x + 1.1, .96, low, {long: +(b.x - a.x + 1.1).toFixed(2), deep: .96, up: +(Z.h - low - .01).toFixed(3), to: +(k * best.side).toFixed(3), at: +best.h.toFixed(3), neck: +Math.min(.2, best.e.size[1] - .02).toFixed(3)}); const c = hung.at(-1); if (c.prop === 'hood') c.net = [best.e.id]; }
  }
  // The rack for jugs and cups over the counter: photograph on the starboard side, sister ship.
  for (const [k, sy] of [['d-pantry1-port', 1], ['d-pantry1-starboard', -1]]) if (id === k) { const g = stand.find(c => c.prop === 'dresser-corner'); for (let i = 0; i < 3; i++) over('cup-rack', g.x + .5 + i * 1.8, g.y - sy * .35, sy * Math.PI / 2, 1.78, 1.5, 1.80, {long: 1.78, deep: 1.5, up: +(Z.h - 1.81).toFixed(3), post: 1.80, back: -.12}); } // white posts along the inner edge of the counter, about .9 apart in the picture
  if (id === 'd-pantry2') { const t = stand.find(c => c.prop === 'table'); if (t) for (const u of [-1.6, 1.6]) over('cup-rack', t.x, t.y + u, 0, 1.78, 1.2, 1.95, {long: 1.78, up: +(Z.h - 1.96).toFixed(3)}); }
  const bar = BAR.test(id), low = 1.22;
  for (const c of stand) {
    const b = back(c);
    if (/^dresser$|^table$/.test(c.prop) && c.wall) { const n = Math.max(1, Math.floor(c.l / 1.12)); for (let i = 0; i < Math.min(3, n); i++) { const u = (i - (Math.min(3, n) - 1) / 2) * 1.12, at = [b[0] - Math.sin(c.a) * u, b[1] + Math.cos(c.a) * u], l = Math.min(1.05, c.l - .1); if (l < .55) continue;
      if (galley && c.prop === 'dresser') wall('coppers', Math.min(1.5, Math.max(1.05, l)), 1.25, 1.95, .2, at, {long: +Math.min(1.5, Math.max(1.05, l)).toFixed(2)}); else wall('plate-rack', l, low, low + .82, .28, at, {long: +l.toFixed(2), ware: bar ? 'bottles' : i % 3 === 1 ? 'cups' : 'plates'}); } }
    if (c.prop === 'hot-press' && /casing/.test(c.plant)) for (const u of [-.75, .55]) wall('plate-rack', 1.05, 1.3, 2.12, .28, [b[0] + u, b[1]], {long: 1.05, ware: u < 0 ? 'plates' : 'cups'}, .7);
  }
  if (id === 'd-galley') for (const c of stand.filter(c => /^(grill|stockpot)/.test(c.prop) && c.wall)) wall('coppers', 1.5, 1.35, 2.0, .2, [back(c)[0], back(c)[1] + 1.2], {long: 1.5}, 1.4);
  void top; return hung;
}
void plan; void roomAt; void roomOf;
