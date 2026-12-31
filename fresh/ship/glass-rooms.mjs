// What a looking-glass shows in a room that is not a plain rectangle.
//
// The app takes a picture of every room whose outline fills .72 of its box (everyRoom() in
// app/mirror.ts). A cabin with a leg to the ship's side does not, so it had none, and its glass showed
// whatever picture was nearest: a ladder in the wardrobe of two assistant engineers on F. Each such
// room with a washstand, a wardrobe or a dressing table is named here with the largest rectangle
// inside its outline that holds its glass. `plain`: a picture is taken only close by, as for the others.
import {plan, roomOf} from './plan.mjs';

// Rooms that lie within the box of a far larger one, whose picture their glass showed: the engineers'
// lavatories on F stand in that of the engine room, small lavatories in that of the room beside them.
const WITHIN = new Set(['a-smoking-room-lavatory', 'a-bath-and-wc-adjacent-to-a36', 'a-bath-and-wc-adjacent-to-a37', ...['port', 'starboard'].flatMap(s => [10, 11, 12].map(n => `b-${s}-cabin-block-aft-of-private-promenade-observed-wrr-${n}`)),
  'b-restaurant-pantry', 'b-restaurant-galley', 'b-service-51', 'b-second-class-smoking-room-lavatory', 'd-scullery', 'd2-s-wing10', 'd2-s-wing11', 'd2-p-wing10', 'd2-p-wing11',
  'f-chief-engineer-lavatory', 'f-engineers-port-aft-bathroom', 'f-engineers-starboard-bathroom', 'f-engineers-starboard-lavatory']);
const GLASS =/^(wash|wardrobe|toiletTable|dressing|salonStand|buffet)/, FILL = .72, LEAST = 1.1;
const inRing = (ring, x, y) => { let q = false; ring.forEach((p, i) => { const n = ring[(i + 1) % ring.length]; if ((p[1] > y) !== (n[1] > y) && x < p[0] + (n[0] - p[0]) * (y - p[1]) / (n[1] - p[1])) q = !q; }); return q; };
export const fill = ring => { const X = ring.map(p => p[0]), Y = ring.map(p => p[1]); let a = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; a += (p[0] * q[1] - q[0] * p[1]) / 2; }); return Math.abs(a) / ((Math.max(...X) - Math.min(...X)) * (Math.max(...Y) - Math.min(...Y))); };

// The largest rectangle on the corners of the ring that lies inside it; one that holds more of the glass goes before a larger one.
export function largest(ring, glass = []) {
  const cuts = k => [...new Set(ring.map(p => Math.round(p[k] * 1e3) / 1e3))].sort((a, b) => a - b), X = cuts(0), Y = cuts(1); let best = null;
  // The plating is a slanting line: a rectangle may stand over it by this much.
  const OVER = .2, holds = (a, b, c, d) => { for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) if (!inRing(ring, a + OVER / 2 + (b - a - OVER) * i / 8, c + OVER / 2 + (d - c - OVER) * j / 8)) return false; return true; };
  for (const a of X) for (const b of X) if (b - a >= .6) for (const c of Y) for (const d of Y) {
    if (d - c < .6) continue; const held = glass.filter(([x, y]) => x > a - .1 && x < b + .1 && y > c - .1 && y < d + .1).length, size = (b - a) * (d - c);
    if (best && (held < best.held || held === best.held && size <= best.size) || !holds(a, b, c, d)) continue; best = {held, size, lo: [a, c], hi: [b, d]};
  }
  return best;
}

export function glassRooms() {
  const out = {}, houses = Object.values(plan.houses), glass = new Map();
  for (const i of houses.flatMap(h => h.items)) if (GLASS.test(i.kind) && i.parent) glass.set(i.parent, [...glass.get(i.parent) ?? [], [i.x, i.y]]);
  for (const r of houses.flatMap(h => h.rooms)) {
    if (!glass.has(r.id)) continue; const m = roomOf(r.id), ring = m.ring, X = ring.map(p => p[0]), Y = ring.map(p => p[1]);
    if (!WITHIN.has(r.id) && fill(ring) >= FILL || Math.min(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)) < LEAST) continue;
    const b = largest(ring, glass.get(r.id)); if (!b) continue; const mid = [0, 1].map(k => (b.lo[k] + b.hi[k]) / 2), z = m.floor(mid[0]), top = z + (m.clear ?? 2.5);
    out[r.id] = {lo: [...b.lo, z], hi: [...b.hi, top], probe: [...mid, z + 1.6], plain: true};
  }
  return out;
}
export const probes = glassRooms();
