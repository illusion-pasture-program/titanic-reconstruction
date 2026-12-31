// The room the watertight doors need for plate, rods and gear, all the way up and
// down. Whatever is laid along a bulkhead with such a door asks here first, so
// that nothing can stand where a plate is raised.
//
// `ROOM` is the rule: a few boxes, read off the swept drawing of
// props/_watertight-door.mjs. `sweep` measures that drawing itself, every part
// at every place of its travel; the test holds both against each other and
// against all that machinery draws.
import {plan} from '../plan.mjs';
import {HAND} from '../bulkhead-sides.mjs';
import {STILL} from '../works.mjs';

const PI = Math.PI;
export const CLEAR = .03;             // left free all round
// Which object of props/ hangs at each bulkhead, and the side of its gear: 1 is
// to the right of a man who faces it. At D the lead ruled for the right (#1876).
const HANGS = {
  J: ['watertight-door', 1], H: ['watertight-door-e', 1], G: ['watertight-door-e', 1], F: ['watertight-door-e', 1], E: ['watertight-door-e', 1], K: ['watertight-door-k', -1], L: ['watertight-door-l', -1],
  M: ['watertight-door-m', 1], N: ['watertight-door-n', -1], O: ['watertight-door-o', 0], 'D-aft': ['watertight-door-d-aft', 1], D: ['watertight-door-d', 0],
};
export const SITES = plan.machinery.doors.map(w => {
  const id = w.ref === 'D' && w.x < 198 ? 'D-aft' : w.ref, face = HAND(w),[prop, hand] = HANGS[id], turn = face > 0 ? 0 : PI;
  // hull.mjs draws the bulkhead with a sheet .03 to either side of its middle, and in a
  // stokehold the bunker plate lies over that, .037 out (FACE in machinery-passages.mjs).
  // At .03 the back of the frame lay in the plane of the sheet, and flickered: the
  // owner's notes 45 and 46. Now it lies behind the one and before the other.
  return {id, prop, hand, face, turn, x: w.x + face * .0335, y: w.y, base: w.base, wide: id === 'D' ? 1.2 : w.width, high: id === 'D' ? 2.03 : w.height};
});
// From the ship to the axes of the door, and back. x out of the bulkhead, y to the right.
export const toDoor = (s, [x, y, z]) => [(x - s.x) * s.face, (y - s.y) * s.face, z - s.base], toShip = (s, [x, y, z]) => [s.x + s.face * x, s.y + s.face * y, s.base + z];

// Boxes [x0, y0, z0, x1, y1, z1] in the axes of the door.
export function ROOM(s) {
  const J = s.wide / 2, out = [], low = ['N', 'O', 'D'].includes(s.id), h = s.hand, side = (a, b) => h > 0 ? [J + a, J + b] : [-J - b, -J - a];
  out.push([0, -J - .13, -.40, .27, J + .13, 4.40]);                        // guides, the plate raised, rack and rods in it
  out.push([0, -J - .43, 1.98, .54, J + .43, 2.82], [0, -J - .20, 2.8, .34, J + .20, 3.21]); // the shaft across, its bearings and hood
  // Rods and cylinders over the door: one, or two beside the rack where a deck or the main steam pipe is low (J, K: #1960).
  if (!low) { const two = ['E', 'F', 'G', 'H', 'J', 'K', 'M', 'D-aft'].includes(s.id), w = two ? .19 * s.wide + .13 : .15; out.push([0, -w, 4.35, .27, w, !two ? 6.90 : {J: 5.81, K: 5.71, M: 6.26, 'D-aft': 6.52}[s.id] ?? 5.99]); }
  if (h) {
    const put = (a, b, z0, z1, x = .54) => { const [p, q] = side(a, b); out.push([0, p, z0, x, q, z1]); };
    put(.10, 1.46, -.40, 3.21); put(.10, 1.66, -2.2, .02);                  // wheel, clutch, lever, magnet, crank; the float under the plates
    put(.13, .28, 3.2, 4.33, .18);                                          // the upright shaft, on to the deck
  }
  return out;
}
// The same in the ship, the free edge added: [x0, y0, z0, x1, y1, z1].
export const rooms = (free = CLEAR) => SITES.flatMap(s => ROOM(s).map(b => { const p = toShip(s, b.slice(0, 3)), q = toShip(s, b.slice(3)); return {id: s.id, box: [0, 1, 2].map(k => Math.min(p[k], q[k]) - free).concat([0, 1, 2].map(k => Math.max(p[k], q[k]) + free))}; }));
// Stretches of y on the bulkhead at x that a door needs between two heights, for
// what stands less than `deep` from it.
export const taken = (x, z0, z1, deep = .3, free = CLEAR) => SITES.filter(s => Math.abs(s.x - x) < .12).flatMap(s => ROOM(s).filter(b => b[0] < deep && s.base + b[2] - free < z1 && s.base + b[5] + free > z0).map(b => [s.y + s.face * b[1], s.y + s.face * b[4]].sort((p, q) => p - q)).map(([p, q]) => [p - free, q + free]));
// The place nearest to y that is free for a thing `half` to each side.
export function free(x, y, half, z0, z1, deep = .54) {
  const list = taken(x, z0, z1, deep); for (let d = 0; d < 6; d += .05) for (const q of d ? [y + d, y - d] : [y]) if (list.every(([a, b]) => q + half <= a || q - half >= b)) return q;
  throw Error(`No free place on the bulkhead at x ${x} near y ${y}`);
}
// A stiffener wished at s, `w` wide, from z0 to z1: where it stands and in which
// lengths. It ends over the gear, or goes to one side when that leaves it longer.
export function upright(x, face, s, w, z0, z1, deep = .12) {
  const sites = SITES.filter(q => Math.abs(q.x - x) < .12 && q.face === face); if (!sites.length) return {s, lengths: [[z0, z1]]};
  let best = null;
  for (let d = 0; d < .5; d += .02) for (const q of d ? [s + d, s - d] : [s]) {
    let left = [[z0, z1]];
    for (const o of sites) for (const b of ROOM(o)) { const [p, r] = [o.y + o.face * b[1], o.y + o.face * b[4]].sort((a, b) => a - b); if (b[0] >= deep || q >= r + CLEAR || q + w <= p - CLEAR) continue; const lo = o.base + b[2] - CLEAR, hi = o.base + b[5] + CLEAR; left = left.flatMap(([a, e]) => [[a, Math.min(e, lo)], [Math.max(a, hi), e]].filter(([a, e]) => e - a > .4)); }
    const worth = left.reduce((t, [a, e]) => t + e - a, 0) - 3 * d; if (!best || worth > best.worth + 1e-9) best = {s: q, lengths: left, worth};
  }
  return best;
}
// A pipe along the bulkhead at x, from y0 to y1 at height z, its middle `off`
// before it on the side `f`. Where a door needs the room it goes round in a set:
// out at 45 degrees, past, and back. `points` for pipe(); `at(y)` its x there.
export function along(x, f, off, y0, y1, z, r) {
  const R = 1.5 * r + .02, list = []; let far = off; // R: its flanges
  for (const s of SITES) if (Math.abs(s.x - x) < .12 && s.face === f) for (const b of ROOM(s)) {
    if (s.base + b[5] + CLEAR < z - R || s.base + b[2] - CLEAR > z + R) continue; const need = Math.abs(s.x - x) + b[3] + CLEAR + R; if (off >= need) continue;
    far = Math.max(far, need); list.push([s.y + s.face * b[1], s.y + s.face * b[4]].sort((p, q) => p - q));
  }
  if (!list.length) return {points: [[x + f * off, y0, z], [x + f * off, y1, z]], at: () => x + f * off, set: null};
  const a = Math.min(...list.map(p => p[0])) - CLEAR - R, b = Math.max(...list.map(p => p[1])) + CLEAR + R, d = far - off;
  const Y = [y0, a - d, a, b, b + d, y1], X = [off, off, far, far, off, off];
  return {points: Y.map((y, i) => [x + f * X[i], y, z]), set: [a, b], at: y => { for (let i = 1; i < 6; i++) if (y <= Y[i]) return x + f * (X[i - 1] + (X[i] - X[i - 1]) * (y - Y[i - 1]) / (Y[i] - Y[i - 1])); return x + f * off; }};
}
// Triangles of what carries a door: the bulkhead behind its back, and the plates
// at its sill, which end round it.
export const wallOf = T => T.every(p => p[0] < .035) || T.every(p => p[2] < .03);

// --- measured -------------------------------------------------------------------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = v => Math.min(1, Math.max(0, v));
function edges(p, q, r, s) { // least distance of two edges, squared
  const d = sub(q, p), e = sub(s, r), w = sub(p, r), a = dot(d, d), b = dot(e, e), f = dot(e, w); let t, u;
  if (a < 1e-12 && b < 1e-12) return dot(w, w); if (a < 1e-12) { t = 0; u = clamp(f / b); } else { const c = dot(d, w); if (b < 1e-12) { u = 0; t = clamp(-c / a); } else { const g = dot(d, e), n = a * b - g * g; t = n > 1e-12 ? clamp((g * f - c * b) / n) : 0; u = (g * t + f) / b; if (u < 0) { u = 0; t = clamp(-c / a); } else if (u > 1) { u = 1; t = clamp((g - c) / a); } } }
  const v = [0, 1, 2].map(k => w[k] + d[k] * t - e[k] * u); return dot(v, v);
}
function over(p, a, b, c) { // point to the inside of a triangle, squared; or none
  const u = sub(b, a), v = sub(c, a), n = cross(u, v), l = dot(n, n); if (l < 1e-16) return Infinity; const w = sub(p, a), s = dot(cross(w, v), n) / l, t = dot(cross(u, w), n) / l; return s >= 0 && t >= 0 && s + t <= 1 ? dot(w, n) ** 2 / l : Infinity;
}
function pierced(p, q, a, b, c) { const n = cross(sub(b, a), sub(c, a)), d = dot(sub(p, a), n), e = dot(sub(q, a), n); if (d * e >= 0) return false; const t = d / (d - e), x = [0, 1, 2].map(k => p[k] + (q[k] - p[k]) * t); return over(x, a, b, c) < Infinity; }
export function apart(A, B) {
  let m = Infinity; for (const [P, Q] of [[A, B], [B, A]]) for (let k = 0; k < 3; k++) { if (pierced(P[k], P[(k + 1) % 3], ...Q)) return 0; m = Math.min(m, over(P[k], ...Q)); }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m = Math.min(m, edges(A[i], A[(i + 1) % 3], B[j], B[(j + 1) % 3])); return Math.sqrt(m);
}
const boxOf = T => [0, 1, 2].map(k => Math.min(...T.map(p => p[k]))).concat([0, 1, 2].map(k => Math.max(...T.map(p => p[k])))), meet = (a, b, e) => a[0] - e < b[3] && a[3] + e > b[0] && a[1] - e < b[4] && a[4] + e > b[1] && a[2] - e < b[5] && a[5] + e > b[2];

// Every triangle of a door in its own axes, part by part, at each place of its
// travel: calls `see(name, triangle, metres the plate has fallen)`. `step` is how
// far the plate goes between two places.
export function sweep({mesh, works}, see, {step = .04, keep = () => true} = {}) {
  const bag = Array.from({length: works.names.length + 1}, () => []); for (let i = 0; i < mesh.idx.length; i += 3) bag[mesh.leaf[mesh.idx[i]]].push([0, 1, 2].map(k => [0, 1, 2].map(c => mesh.pos[mesh.idx[i + k] * 3 + c])));
  const had = bag.map(() => new Set());
  for (const d of Object.values(works.drives)) {
    const falls = Math.abs(works.at(d.to, {drive: d.name}).plate - works.at(d.from, {drive: d.name}).plate), n = Math.max(8, Math.ceil(falls / step));
    for (let i = 0; i <= n; i++) {
      const v = works.at(d.from + (d.to - d.from) * i / n, {drive: d.name}), P = works.pose(v);
      bag.forEach((list, k) => {
        const m = k ? P[works.names[k - 1]] : STILL, key = [m.X, m.Y, m.Z, m.o].flat().map(q => q.toFixed(3)).join(); if (had[k].has(key)) return; had[k].add(key);
        for (const t of list) { const T = t.map(p => [0, 1, 2].map(c => m.o[c] + m.X[c] * p[0] + m.Y[c] * p[1] + m.Z[c] * p[2])); if (keep(T)) see(k ? works.names[k - 1] : 'frame', T, -v.plate); }
      });
    }
  }
}

// What of `others` ([{id, T}], in the ship) comes nearer than `free` to a door.
// The door is bolted to its bulkhead and stands on the plates: `lies(T)` in the
// axes of the door says which triangles belong to those.
export function against(site, door, others, {free = CLEAR, lies = () => false, step} = {}) {
  const near = others.map(o => ({id: o.id, T: o.T.map(p => toDoor(site, p))})).map(o => ({...o, box: boxOf(o.T)})).filter(o => meet(o.box, [-.1, -2.6, -.9, .7, 2.6, 7.2], 0) && !lies(o.T)), found = new Map();
  const cell = .125, lowest = [-.2, -2.7, -1], highest = [.8, 2.7, 7.3], grid = new Map(), index = (v, k) => Math.floor((Math.min(highest[k], Math.max(lowest[k], v)) - lowest[k]) / cell);
  const cells = (b, e, f) => { const lo = [0, 1, 2].map(k => index(b[k] - e, k)), hi = [0, 1, 2].map(k => index(b[k + 3] + e, k)); for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let l = lo[2]; l <= hi[2]; l++) f((i * 64 + j) * 128 + l); };
  near.forEach(o => cells(o.box, 0, k => { if (!grid.has(k)) grid.set(k, []); grid.get(k).push(o); }));
  let turn = 0;
  sweep(door, (name, T, down) => {
    const b = boxOf(T); turn++;
    cells(b, free, k => {
      for (const o of grid.get(k) ?? []) {
        if (o.asked === turn || !meet(o.box, b, free)) continue; o.asked = turn;
        // Known to meet, and here again: nothing new to learn from it.
        const key = `${name} and ${o.id}`, f = found.get(key), c = toShip(site, [0, 1, 2].map(q => (Math.max(b[q], o.box[q]) + Math.min(b[q + 3], o.box[q + 3])) / 2)); if (f?.d === 0 && c.every((v, q) => v >= f.lo[q] - .01 && v <= f.hi[q] + .01)) continue;
        const d = apart(T, o.T); if (d >= free - 1e-4) continue;
        const g = !f ? {name, id: o.id, d, down, at: c, lo: [...c], hi: [...c]} : f; if (d < g.d) Object.assign(g, {d, down, at: c}); for (let q = 0; q < 3; q++) { g.lo[q] = Math.min(g.lo[q], c[q]); g.hi[q] = Math.max(g.hi[q], c[q]); } found.set(key, g);
      }
    });
  }, {step});
  return [...found.values()];
}
// All triangles a ship holds near a door: those drawn in place and those of what is set down.
export function around(ship, site, names = () => true) {
  const out = [], P = (s, i) => s.pos.slice(i * 3, i * 3 + 3), box = [toShip(site, [-.1, -2.6, -.9]), toShip(site, [.7, 2.6, 7.2])], B = [0, 1, 2].map(k => Math.min(box[0][k], box[1][k])).concat([0, 1, 2].map(k => Math.max(box[0][k], box[1][k])));
  for (let i = 0; i < ship.idx.length; i += 3) { const X = [0, 1, 2].map(k => ship.pos[ship.idx[i + k] * 3]); if (Math.min(...X) > B[3] || Math.max(...X) < B[0]) continue; const id = ship.parts[ship.vpart[ship.idx[i]]].id; if (!names(id)) continue; const T = [0, 1, 2].map(k => P(ship, ship.idx[i + k])); if (meet(boxOf(T), B, 0)) out.push({id, T}); }
  const K = ship.kinds, of = new Map(), near = ship.placed.filter(p => names(ship.parts[p.part].id) && Math.abs(p.p[0] - site.x) < 4 && Math.abs(p.p[1] - site.y) < 5), want = new Set(near.map(p => 'kind/' + p.kind));
  for (let i = 0; i < K.idx.length; i += 3) { const id = K.parts[K.vpart[K.idx[i]]].id; if (want.has(id)) { if (!of.has(id)) of.set(id, []); of.get(id).push([0, 1, 2].map(k => P(K, K.idx[i + k]))); } }
  for (const p of near) { const c = Math.cos(p.turn), s = Math.sin(p.turn); for (const t of of.get('kind/' + p.kind) ?? []) { const T = t.map(v => { const [x, y, z] = v.map((q, k) => q * p.scale[k]); return [p.p[0] + x * c - y * s, p.p[1] + x * s + y * c, p.p[2] + z]; }); if (meet(boxOf(T), B, 0)) out.push({id: `${ship.parts[p.part].id} ${p.kind}`, T}); } }
  return out;
}
