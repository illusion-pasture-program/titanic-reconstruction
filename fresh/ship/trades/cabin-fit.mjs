// Fits furniture into a cabin from its walls, doors and side lights. Nothing here belongs
// to a class: what a room gets, and what makes one place better than another, is said by
// the caller. cabin-second.mjs is the first; crew/briefs/cabin-second.md shows how.
//
// A room is `shape(id)` of lower-kit.mjs. A place is {b, s, n, e, poly, ...}: `b` the wall
// behind the piece, `s` its middle along that wall, left to right as seen from the room.
// An object of props/ stands there with g.put(name, ...spot(R, place)).
import {inside} from '../plan.mjs';
import {hingeAt} from '../first-doors.mjs';

export const WAY = .60;                 // breadth a person needs
export const SKIRT_OUT = .016;          // furniture stands clear of the skirting
const BODY = WAY / 2, CELL = .05, CASING = .075, SKIRT = SKIRT_OUT;

// --- plane geometry -------------------------------------------------------------
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
export const within = (poly, x, y, eps = 0) => { let s = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], v = cross(a, b, [x, y]) / Math.hypot(b[0] - a[0], b[1] - a[1]); if (Math.abs(v) < eps) return false; if (v > 0 ? s < 0 : s > 0) return false; s = v > 0 ? 1 : -1; } return true; };
const segment = (x, y, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v))); return Math.hypot(x - a[0] - u * t, y - a[1] - v * t); };
export const gap = (poly, x, y) => within(poly, x, y) ? 0 : Math.min(...poly.map((p, i) => segment(x, y, p, poly[(i + 1) % poly.length])));
// Do two convex outlines overlap by more than `eps`?
export function meet(P, Q, eps = .003) {
  for (const [A, B] of [[P, Q], [Q, P]]) for (let i = 0; i < A.length; i++) {
    const a = A[i], b = A[(i + 1) % A.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], on = v => v[0] * n[0] + v[1] * n[1];
    const p = A.map(on), q = B.map(on); if (Math.max(...p) <= Math.min(...q) + eps || Math.max(...q) <= Math.min(...p) + eps) return false;
  }
  return true;
}
// Outline on the floor of what stands from s0 to s1 along a wall and from d0 to d1 out of it.
export const outline = (b, s0, s1, d0, d1) => [[s0, d0], [s1, d0], [s1, d1], [s0, d1]].map(([s, d]) => b.at(s, 0, d).slice(0, 2));

// --- the room --------------------------------------------------------------------
const rooms = new Map();
export function room(R) {
  if (rooms.has(R.id)) return rooms.get(R.id);
  const doors = [], ports = [], zones = [];
  for (const b of R.edges) for (const h of b.holes) {
    if (h.lo > .5) { if (h.port) { ports.push({b, h}); zones.push({why: 'port', poly: outline(b, h.a - .02, h.b + .02, 0, .30), lo: h.lo, hi: h.hi}); } continue; }
    // The leaf hangs from the edge that first-doors.mjs names, and opens into the room as well.
    const A = b.at(h.a, 0), B = b.at(h.b, 0), atA = !hingeAt(A, B, A[2]), wide = h.b - h.a, hinge = atA ? h.a : h.b, k = atA ? 1 : -1;
    const sector = [[hinge, 0], ...Array.from({length: 9}, (_, i) => { const t = i / 8 * 93 / 180 * Math.PI; return [hinge + k * wide * Math.cos(t), wide * Math.sin(t)]; })].map(([s, d]) => b.at(s, 0, d).slice(0, 2));
    doors.push({b, h, hinge, handle: atA ? h.b : h.a, side: k, wide, sector});
    zones.push({why: 'door', poly: sector, lo: 0, hi: 2.05}, {why: 'casing', poly: outline(b, h.a - CASING, h.b + CASING, 0, .05), lo: 0, hi: 2.12});
  }
  const xs = R.ring.map(p => p[0]), ys = R.ring.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), nx = Math.ceil((Math.max(...xs) - x0) / CELL), ny = Math.ceil((Math.max(...ys) - y0) / CELL);
  // Cells where a person can stand in the empty room.
  const open = new Uint8Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + .5) * CELL, y = y0 + (j + .5) * CELL; if (inside(R.ring, x, y) && gap(R.ring, x, y) >= BODY - .005 || inside(R.ring, x, y) && R.ring.every((p, q) => segment(x, y, p, R.ring[(q + 1) % R.ring.length]) >= BODY - .005)) open[i + j * nx] = 1; }
  const out = {R, doors, ports, zones, x0, y0, nx, ny, open}; rooms.set(R.id, out); return out;
}

// --- places along the walls --------------------------------------------------------
const holds = (R, poly) => { const m = [0, 1].map(k => poly.reduce((s, p) => s + p[k], 0) / poly.length), In = poly.map(p => p.map((v, k) => v + (m[k] - v) * .006)); return In.every(([x, y]) => inside(R.ring, x, y)) && In.every((p, i) => { const q = In[(i + 1) % In.length]; return [.25, .5, .75].every(t => inside(R.ring, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)); }) && !R.ring.some(([x, y]) => within(poly, x, y, .004)); };
// All places for a piece {name, l along the wall, d out of it, top, foot?, hands?, step?}. Corners
// of the room and the edges of doors come first; `step` asks for places between them too.
export function places(R, piece) {
  const {zones} = room(R), {l, d, top, foot = 0, hands = [0], step, over = []} = piece, out = [];
  for (const b of R.edges) {
    if (b.l < l - .001) continue;
    const at = new Set(); for (const v of [0, .012, .03, .06, .1, .15, .2]) { at.add(v); at.add(b.l - l - v); }
    for (const h of b.holes) for (const v of [CASING + .002, .16]) { at.add(h.b + v); at.add(h.a - v - l); }
    if (step) for (let v = 0; v <= b.l - l; v += step) at.add(v);
    let corner = [false, false];
    for (const s0 of [...at].filter(v => v >= -1e-6 && v <= b.l - l + 1e-6).sort((p, q) => p - q)) {
      const poly = outline(b, s0, s0 + l, SKIRT, SKIRT + d); if (!holds(R, poly)) continue;
      const hit = zones.filter(z => z.lo < top && z.hi > foot && meet(poly, z.poly)); if (hit.some(z => !over.includes(z.why))) continue;
      if (!step && corner[0] && s0 < .21 && s0 > 0) continue; corner[0] ||= s0 < .21;
      for (const hand of hands) out.push({name: piece.name, piece, b, s0, s1: s0 + l, s: s0 + l / 2, n: b.n, e: [-b.e[0], -b.e[1]], poly, foot, top, hand, over: hit.map(z => z.why), d: SKIRT + d});
    }
  }
  return out;
}
// A set as plain data, and back: finding one takes a second, so they are kept in crew/runs/.
export const pack = set => set.map(c => ({piece: c.piece, wall: c.b.i, s0: +c.s0.toFixed(4), hand: c.hand, over: c.over}));
export const unpack = (R, list) => list.map(({piece, wall, s0, hand, over}) => { const b = R.edges[wall], s1 = s0 + piece.l; return {name: piece.name, piece, b, s0, s1, s: (s0 + s1) / 2, n: b.n, e: [-b.e[0], -b.e[1]], poly: outline(b, s0, s1, SKIRT, SKIRT + piece.d), foot: piece.foot ?? 0, top: piece.top, hand, over, d: SKIRT + piece.d}; });
// Where an object of props/ is put: origin on the floor at the wall, front to the room.
export const spot = (R, c, s = c.s, out = SKIRT, z = 0) => { const p = c.b.at(s, z, out); return [...p, Math.atan2(c.b.n[1], c.b.n[0])]; };

// --- can one live in it? --------------------------------------------------------------
// Standing places that can be reached from the door with .60 m to walk in, as a map of cells.
const shade = new WeakMap();
export function walk(R, set) {
  const q = room(R), {nx, ny, x0, y0, open} = q, free = new Uint8Array(open), low = set.filter(c => c.foot < 1.6);
  for (const c of low) {
    // Kept with the place: the same one is asked about many times.
    if (!shade.has(c)) { const l = []; for (let k = 0; k < open.length; k++) if (open[k] && gap(c.poly, x0 + (k % nx + .5) * CELL, y0 + (Math.floor(k / nx) + .5) * CELL) < BODY - .005) l.push(k); shade.set(c, l); }
    for (const k of shade.get(c)) free[k] = 0;
  }
  const seen = new Uint8Array(nx * ny), todo = [], cell = (x, y) => Math.floor((x - x0) / CELL) + Math.floor((y - y0) / CELL) * nx;
  let through = q.doors.length > 0;
  for (const [i, D] of q.doors.entries()) {
    const m = (D.h.a + D.h.b) / 2, starts = []; for (const d of [.31, .36, .41]) for (const o of [0, -.05, .05, -.1, .1]) { const [x, y] = D.b.at(m + o, 0, d), k = cell(x, y); if (free[k]) starts.push(k); }
    if (!starts.length) { through = false; continue; }
    if (i === 0) { for (const k of starts) if (!seen[k]) { seen[k] = 1; todo.push(k); } while (todo.length) { const k = todo.pop(), x = k % nx, y = Math.floor(k / nx); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + a, v = y + b, w = u + v * nx; if (u >= 0 && v >= 0 && u < nx && v < ny && free[w] && !seen[w]) { seen[w] = 1; todo.push(w); } } } }
    else if (!starts.some(k => seen[k])) through = false;
  }
  let area = 0; for (const v of seen) area += v;
  return {through, area: area * CELL * CELL, at: (x, y) => seen[cell(x, y)] === 1, cells: f => { for (let k = 0; k < seen.length; k++) if (seen[k]) { const r = f(x0 + (k % nx + .5) * CELL, y0 + (Math.floor(k / nx) + .5) * CELL); if (r) return r; } return null; }};
}
// Does somebody get to stand before it? `reach`: how far he may be from its front.
export const served = (w, c, reach = .16) => !!w.cells((x, y) => { const o = c.b.at(0, 0), s = (x - o[0]) * c.e[0] + (y - o[1]) * c.e[1], d = (x - o[0]) * c.n[0] + (y - o[1]) * c.n[1]; return s > c.s0 + .12 && s < c.s1 - .12 && d > c.d && d < c.d + BODY + reach; });
export const lives = (R, set) => { const w = walk(R, set); return w.through && set.every(c => c.piece.aside || served(w, c, c.piece.reach)) ? w : null; };

// --- the best of all ways to set some pieces down -----------------------------------------
// `score(place, others)` is asked for each piece as it joins those before it; higher is better.
// Returns {set, walk} or null.
const ROOMY = .6;                        // what 1.5 square metres to stand on are worth, in points of `score`
const pairs = new WeakMap(), listed = new WeakMap();
const placesOf = (R, p) => { const m = listed.get(R) ?? listed.set(R, new Map()).get(R); return m.get(p) ?? m.set(p, places(R, p)).get(p); };
export function fit(R, pieces, score, {most = 800, with: given = []} = {}) {
  const all = pieces.map(p => placesOf(R, p)); if (all.some(a => !a.length)) return null;
  const found = [], clash = (a, b) => a.foot < b.top && b.foot < a.top && meet(a.poly, b.poly);
  // What cannot be lived with by itself or in a pair cannot be with more round it: that saves nearly all the work.
  const alright = (a, b) => { const m = pairs.get(a) ?? pairs.set(a, new Map()).get(a), k = b ?? a; if (!m.has(k)) m.set(k, !!lives(R, b ? [a, b] : [a])); return m.get(k); };
  const go = (i, set, sum) => { if (i === all.length) { found.push({set, sum}); return; } for (const c of all[i]) { if (set.some(o => clash(c, o)) || !alright(c) || set.some(o => !alright(c, o))) continue; const v = score(c, set, R); if (v === null) continue; go(i + 1, [...set, c], sum + v); } };
  go(0, given, 0); found.sort((a, b) => b.sum - a.sum);
  let best = null, tried = 0;
  for (const f of found) {
    if (best && f.sum + ROOMY < best.sum || ++tried > most) break;
    const w = lives(R, f.set); if (!w) continue; const sum = f.sum + ROOMY * Math.min(1, w.area / 1.5); if (!best || sum > best.sum) best = {set: f.set, walk: w, sum};
  }
  return best;
}

// --- things on the walls ------------------------------------------------------------------
// Keeps count of what hangs where. hang({wide, lo, hi, out}, prefer) finds the place on a wall
// that is free of openings, furniture and of what hangs already, with the highest `prefer`
// (b, s); null forbids. It returns {b, s} and reserves it.
//
// `plate`: half the breadth of what is screwed to the wall. Such a thing goes on flat wood, never across
// the edge of a panel: `uneven(b)` says where a wall is not flat (uprights() in panels.mjs). Only a room
// without such a place gets it elsewhere; those are in `across`.
export function hanger(R, set, uneven = null) {
  const hung = [], keep = [], across = [], {doors} = room(R), ridges = new Map(), rough = (b, s, half) => { if (!uneven) return false; if (!ridges.has(b)) ridges.set(b, b.side ? [] : uneven(b)); return ridges.get(b).some(([u, v]) => s + half > u - .002 && s - half < v + .002); }; // keep: {foot, top, poly} the caller wants free of hanging things
  const free = (b, s, {wide, lo, hi, out = .10, bare = false, plate = 0}) => {
    if (plate && rough(b, s, plate)) return false;
    if (s - wide / 2 < .035 || s + wide / 2 > b.l - .035) return false;
    if (b.holes.some(h => h.lo - CASING < hi && h.hi + CASING > lo && h.a - CASING < s + wide / 2 && h.b + CASING > s - wide / 2)) return false;
    if (hung.some(h => h.b === b && h.lo < hi && h.hi > lo && Math.abs(h.s - s) < (h.wide + wide) / 2 + .02)) return false;
    const poly = outline(b, s - wide / 2, s + wide / 2, .003, out);
    // Round a corner of the room too.
    if (R.edges.some(c => c !== b && c.holes.some(h => h.lo < hi && h.hi > lo && meet(poly, outline(c, h.a - .02, h.b + .02, 0, .06))))) return false;
    if (hung.some(h => h.b !== b && h.lo < hi && h.hi > lo && meet(poly, outline(h.b, h.s - h.wide / 2, h.s + h.wide / 2, .003, h.out ?? .10)))) return false;
    if (!R.ring.every(([x, y]) => !within(poly, x, y, .004)) || ![.02, .5, .98].every(t => { const p = b.at(s + (t - .5) * wide, 0, out); return inside(R.ring, p[0], p[1]); })) return false;
    // Behind the leaf of an open door a hook is squeezed: only flat things go there.
    if (!bare && doors.some(D => D.b !== b && lo < 2 && meet(poly, D.sector))) return false;
    return ![...set, ...keep].some(c => c.foot < hi && c.top > lo && meet(c.poly, poly));
  };
  const take = (b, s, o) => { hung.push({b, s, ...o}); return {b, s, ...o}; };
  const hang = (o, prefer, step = .03) => {
    let best = null; if (o.plate && uneven) step = Math.min(step, .012);
    for (const b of R.edges) for (let s = o.wide / 2 + .036; s < b.l; s += step) { if (!free(b, s, o)) continue; const v = prefer(b, s); if (v !== null && (!best || v > best.v)) best = {b, s, v}; }
    if (best) return take(best.b, best.s, o); if (!o.plate || !uneven) return null;
    const h = hang({...o, plate: 0}, prefer, .03); if (h) across.push({s: h.s, b: h.b.i, z: (o.lo + o.hi) / 2}); return h;
  };
  return {hung, keep, across, free, take, hang};
}
// How near a point of a wall is to a point of the floor.
export const near = (b, s, [x, y]) => { const p = b.at(s, 0); return Math.hypot(p[0] - x, p[1] - y); };
