// A bed gives way to the door of its room (the owner's notes 84 and 98: leaves that stopped half way
// at the bed, and then cut into it with their last few centimetres).
//
// The plan draws every single berth as one symbol, 1.94 by .72, and sets it down near the walls. Where
// that symbol reaches into the way of a leaf, the joiner had the wall and the door to go by, not the
// symbol: the bed goes close to the wall behind or beside it, by the shortest way. It is NEVER made
// smaller: a bed is likelier to be of the usual size than its door to be right. Three were cut by 10 cm
// for a day, and the fault lay in doors of guessed breadth (door-breadths.mjs) and a guessed hinge.
// One that no move frees is given back as `tight`, and tests/fresh-places.test.js names it.
// Beds clear of the door are not touched.
import {plan, rooms, roomOf, inside} from './plan.mjs';
import {doorWays} from './door-ways.mjs';
import {hingeAt} from './first-doors.mjs';
import {shape} from './trades/lower-kit.mjs';

export const KINDS = /^(berth|bed)$/;
const GAP = .012, AIR = .015, OPEN = 92 * Math.PI / 180, EDGE = {berth: .008, bed: .008}; // EDGE: a bedstead's ends stand that much outside the measure of the plan

// The leaves that open into each room: hinge, breadth, the way it lies shut and the way it opens.
let leaves;
function leavesOf(id) {
  if (!leaves) {
    leaves = new Map(); const walls = Object.fromEntries(Object.entries(plan.houses).map(([d, h]) => [d, (h.walls ?? []).filter(w => w.opening?.type === 'door')])), on = {};
    for (const r of small()) (on[r.r.d] ??= []).push(r);
    for (const w of doorWays()) {
      const q = walls[w.d]?.find(q => Math.hypot((q.p[0] + q.q[0]) / 2 - w.at[0], (q.p[1] + q.q[1]) / 2 - w.at[1]) < .02); if (!q) continue;
      const l = Math.hypot(q.q[0] - q.p[0], q.q[1] - q.p[1]), room = on[w.d]?.find(({ring}) => inside(ring, w.at[0] + w.to[0] * .2, w.at[1] + w.to[1] * .2)); if (!room || l > 1.15) continue;
      const [h, e] = hingeAt(q.p, q.q, w.at[2]) ? [q.q, q.p] : [q.p, q.q], shut = [(e[0] - h[0]) / l, (e[1] - h[1]) / l];
      if (!leaves.has(room.r.id)) leaves.set(room.r.id, []); leaves.get(room.r.id).push({at: [h[0] + w.to[0] * .03 + shut[0] * .006, h[1] + w.to[1] * .03 + shut[1] * .006], long: l - .012, shut, to: w.to});
    }
  }
  return leaves.get(id) ?? [];
}
// Does the leaf reach the bed {x, y, u (unit along it), L, B}? Asked at points .02 apart along its four sides.
export function reaches(D, b, air = AIR) {
  const v = [-b.u[1], b.u[0]], R = D.long + air, hit = (s, t) => { const x = b.x + b.u[0] * s + v[0] * t - D.at[0], y = b.y + b.u[1] * s + v[1] * t - D.at[1], r = Math.hypot(x, y); if (r > R) return false; const a = Math.atan2(x * D.to[0] + y * D.to[1], x * D.shut[0] + y * D.shut[1]); return a > -.02 && a < OPEN; };
  for (const [n, f] of [[Math.ceil(b.L / .02), k => [[-b.L / 2 + b.L * k, -b.B / 2], [-b.L / 2 + b.L * k, b.B / 2]]], [Math.ceil(b.B / .02), k => [[-b.L / 2, -b.B / 2 + b.B * k], [b.L / 2, -b.B / 2 + b.B * k]]]]) for (let i = 0; i <= n; i++) if (f(i / n).some(([s, t]) => hit(s, t))) return true;
  return false;
}
// Smallest first: the officers' quarters are a room of the plan too, with all their cabins in it.
let list;
function small() { return list ??= rooms.map(r => ({r, ring: roomOf(r.id).ring})).map(q => ({...q, area: Math.abs(q.ring.reduce((s, p, i) => { const o = q.ring[(i + 1) % q.ring.length]; return s + p[0] * o[1] - o[0] * p[1]; }, 0)) / 2})).sort((a, b) => a.area - b.area); }
const roomIn = (d, x, y) => small().find(({r, ring}) => r.d === d && inside(ring, x, y))?.r;
// The bed as it is built: the item itself, or a copy that has given way. `tight`: no move helps.
export function built(d, i) {
  if (!KINDS.test(i.kind)) return i; const r = roomIn(d, i.x, i.y); if (!r) return i; const D = leavesOf(r.id); if (!D.length) return i;
  const e = EDGE[i.kind] ?? 0, u = [Math.cos(i.angle), Math.sin(i.angle)], v = [-u[1], u[0]], was = {x: i.x, y: i.y, u, L: i.length + 2 * e, B: i.breadth}; if (!D.some(q => reaches(q, was))) return i;
  // As far as the face of the wall there: on the boat deck the lining stands .035 inside the ring (house-fronts.mjs).
  const R = shape(r.id), ring = R.ring, skin = n => Math.max(0, ...R.edges.filter(b => b.n[0] * n[0] + b.n[1] * n[1] < -.9).map(b => b.skin)), far = (n, m, half) => { let t = 0; const free = t => [-half + .05, 0, half - .05].every(k => inside(ring, i.x + n[0] * t + m[0] * k, i.y + n[1] * t + m[1] * k)); while (t < 4 && free(t)) t += .002; return t - skin(n); };
  const others = plan.houses[d].items.filter(o => o !== i && o.id !== i.id && Math.hypot(o.x - i.x, o.y - i.y) < 3 && o.length && o.breadth && inside(ring, o.x, o.y));
  const clash = b => others.some(o => { const c = Math.cos(o.angle), n = Math.sin(o.angle); for (let s = -b.L / 2 + .02; s < b.L / 2; s += .05) for (let t = -b.B / 2 + .02; t < b.B / 2; t += .05) { const x = b.x + u[0] * s + v[0] * t - o.x, y = b.y + u[1] * s + v[1] * t - o.y; if (Math.abs(x * c + y * n) < o.length / 2 && Math.abs(y * c - x * n) < o.breadth / 2) return true; } return false; }), before = clash(was);
  // How far to each wall: beside her, behind her, and both at once. First the walls she stands at; only where
  // that does not help, those across the room.
  const shifts = (n, m, full, across, reach) => [1, -1].map(k => k * (far(n.map(c => c * k), m, across / 2) - GAP - full / 2)).filter((t, j) => (j ? -t : t) > -.1 && Math.abs(t) <= reach), tries = [];
  for (const reach of [.5, 3]) if (!tries.length) {
    const su = shifts(u, v, was.L, was.B, reach), sv = shifts(v, u, was.B, was.L, reach);
    for (const [a, c] of [...su.map(a => [a, 0]), ...sv.map(c => [0, c]), ...su.flatMap(a => sv.map(c => [a, c]))]) { const b = {...was, x: i.x + u[0] * a + v[0] * c, y: i.y + u[1] * a + v[1] * c}; if (!D.some(q => reaches(q, b)) && (before || !clash(b))) tries.push({b, off: Math.hypot(a, c)}); }
  }
  tries.sort((p, q) => p.off - q.off); if (!tries.length) return {...i, tight: true};
  const b = tries[0].b, near = c => Math.round(c * 1e4) / 1e4; return {...i, x: near(b.x), y: near(b.y), gave: true};
}
