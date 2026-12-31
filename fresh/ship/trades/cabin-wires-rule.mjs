// Switch, bell pushes and heater of every passenger cabin: what a room gets, and where.
//
// There is no list of rooms here. Each class of cabin has a trade of its own that furnishes it
// and leaves places free: `furnish(id).free` = {push, bell, heater} (crew/briefs/cabin-second.md).
// This module takes those places as they are. A class whose trade is not written yet gets
// nothing until it is; then it needs no change here.
//
// What a class had, and how that is known:
//   switch by the door    first, second. Shipbuilder 1911, Figs 107 to 109, Olympic: a round
//                         switch at the door. Third class: none is to be seen in "3rd Class
//                         Cabin", Byron, Olympic, and none is given.
//   bell push             first, second: one within reach of each berth. The Shipbuilder 1911,
//                         p. 305: 1,500 pushes, and a plate within reach of each berth. Berths
//                         of the two classes are about 1,300; the rest go to baths and public
//                         rooms. A push at the door as well, in every cabin, would make 1,850,
//                         so the door has one only in the suites (H1729).
//   heater                first and the rooms sold as first or second. The Shipbuilder 1911,
//                         p. 298 and Fig. 128. Second class was warmed by air alone.
import {existsSync} from 'node:fs';
import {plan, roomOf, rooms} from '../plan.mjs';
import {gap, hanger, lives, outline} from './cabin-fit.mjs';
import {shape, sizeOf} from './lower-kit.mjs';
import {firstCabin, lining, wallOf} from '../cabins.mjs';
import {PHOTO_WALLS, firstPanels, uprights} from '../panels.mjs';
import {classOf, pictured} from '../../crew/owed.mjs';

// The trades that furnish cabins, each with CABINS and furnish(id).
const TRADES = [];
for (const name of ['cabin-second', 'cabin-first']) if (existsSync(new URL(`./${name}.mjs`, import.meta.url))) { const m = await import(`./${name}.mjs`); if (m.CABINS && m.furnish) TRADES.push({name, ...m}); }
const ids = c => c instanceof Map ? [...c.keys()] : [...c].map(v => typeof v === 'string' ? v : v.id);
export const CABINS = new Map(TRADES.flatMap(t => ids(t.CABINS).filter(id => !pictured(roomOf(id))).map(id => [id, t])));
export const cls = id => classOf(roomOf(id).purpose);
export const LACKING = rooms.filter(r => ['first', 'convertible', 'second'].includes(classOf(r.purpose)) && !CABINS.has(r.id) && !pictured(r)).map(r => r.id); // no trade furnishes them yet

const PUSH = {wide: .07, lo: -.035, hi: .035, out: .035, bare: true};
// The wall of a room a free place lies on, and how far along it: {b, s}.
export function onWall(R, [x, y]) {
  let best = null; for (const b of R.edges) { const o = b.at(0, 0), e = [-b.e[0], -b.e[1]], s = (x - o[0]) * e[0] + (y - o[1]) * e[1], d = Math.abs((x - o[0]) * b.n[0] + (y - o[1]) * b.n[1]); if (s > -.02 && s < b.l + .02 && (!best || d < best.d)) best = {b, s, d}; }
  return best;
}
// Is this wall of a room a bulkhead?
const STEEL = plan.bulkheads.filter(b => /^Bulkhead/.test(b.id));
export function bulkhead(R, b) {
  const z = R.r.z + 1, off = (p, w) => { const dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1], l = Math.hypot(dx, dy) || 1, t = ((p[0] - w.a[0]) * dx + (p[1] - w.a[1]) * dy) / l; return t < -.1 || t > l + .1 ? 9 : Math.abs((p[0] - w.a[0]) * dy - (p[1] - w.a[1]) * dx) / l; };
  return STEEL.some(w => Math.max(w.h0, w.h1) > z && Math.min(w.z0, w.z1) < z && off(b.at(b.l / 2, 0), w) < .2 && off(b.at(b.l * .1, 0), w) < .2 && off(b.at(b.l * .9, 0), w) < .2);
}
// The upright mouldings of a wall as it is drawn, [from, to] along it. The wall lays its lining by the
// same functions, so this follows whichever walls are switched on (PHOTO_WALLS in panels.mjs).
// MOULD: where they stand in the picture of one bay, as shares of it: `frame` and `strip` in textures/ship.py.
export const MOULD = {firstPanel: [[.07, .10], [.90, .93]], secondPanel: [[0, .022], [.978, 1]]};
const BAY2 = [[.041, .069], [.266, .294]]; // metres across a sheet of .335
export function mouldings(R, b) {
  // The cabins of the second class have bays of their own, laid from corner to corner of the room, every
  // other one turned about (walls() in lower-kit.mjs; the ring of bay() in textures/lower.py).
  if (CABINS.get(R.r.id)?.name === 'cabin-second') { const n = Math.max(1, Math.round(b.l / sizeOf('panel2')[0])), k = b.l / n / .335; return Array.from({length: n}, (_, i) => BAY2.map(q => q.map(u => i * b.l / n + u * k))).flat(); }
  // The lining and the panels run over the wall of the plan, corner to corner; `s` counts from the corner of the room.
  const l = b.w.length, lead = (b.p[0] - b.w.p[0]) * b.e[0] + (b.p[1] - b.w.p[1]) * b.e[1], from = l - lead - b.l;
  if (PHOTO_WALLS && firstCabin(R.r)) return uprights(b, firstPanels(R.r.d));
  const m = wallOf(R.r, R.r.d, R.r.mid[0]), map = lining(m, l, 1); if (!map || !MOULD[m]) return [];
  const bays = Math.round(map([l, 0])[0]), wide = l / bays;
  return Array.from({length: bays}, (_, i) => MOULD[m].map(q => q.map(u => (i + u) * wide - from))).flat();
}
// What hangs in a room already, with some places of ours added.
function hung(R, F, own) {
  const H = hanger(R, F.set);
  for (const h of F.hung ?? []) { const w = onWall(R, h.at); if (w) H.take(w.b, w.s, {wide: .26, lo: h.at[2] - R.floor(h.at[0]) - .25, hi: h.at[2] - R.floor(h.at[0]) + .25, out: .1}); }
  for (const p of own) if (p) { const w = onWall(R, p.at), z = p.at[2] - R.floor(p.at[0]); H.take(w.b, w.s, {wide: .12, lo: z - .12, hi: z + .12, out: .05}); }
  return H;
}
// How far it is open before a fitting, from the wall out to the first piece of furniture, in metres (.6 at most).
// CLEAR: what a hand needs, and a heater (.20 deep) not to scorch a coverlet; our own measures, no source.
export const CLEAR = {switch: .40, push: .30, heater: .45}, CLOSE = []; const REACH = {switch: 1.6, push: 2.2, heater: 5}, BEDS = /^(berth|bed|sofa)/;
export function ahead({R, set}, p, kind) {
  const {b, s} = onWall(R, p.at), z = p.at[2] - R.floor(p.at[0]), lo = kind === 'heater' ? .1 : z - .03, hi = kind === 'heater' ? .7 : z + .03, half = kind === 'heater' ? p.wide / 2 - .03 : .03, by = set.filter(c => c.foot < hi && c.top > lo && !(kind === 'push' && BEDS.test(c.name)));
  if (b.holes.some(h => s > h.a - half && s < h.b + half && hi > h.lo && lo < h.hi)) return 0; // in a door or window there is no wall
  for (let d = kind === 'heater' ? .21 : .05; d < .6; d += .02) if ([-half, 0, half].some(t => { const q = b.at(s + t, 0, d); return by.some(c => gap(c.poly, q[0], q[1]) === 0); })) return d;
  return .6;
}
// The upright cover boards beside the heads of the beds, floor to cornice, down which the wire of the bed
// lamp comes (The Shipbuilder 1911, Figs 107, 108 and 111, Olympic; .05 broad in Fig. 111): for each bed
// of an ordinary first-class cabin [{b, s, wire, wide, push}], `s` the middle of the board along wall `b`
// (an edge of shape(id)), `wire` the same of its wire. That other cabins had it too, and where: inferred.
// panels.mjs draws the board (cabin-walls, #3389). Of the push over the pillow it stands clear by 4 cm.
export const BOARD = .05;
export function coverBoards(id) {
  const f = fittings(id); if (f.cls !== 'first' || !f.push.length) return []; const F = CABINS.get(id).furnish(id), H = hung(f.R, F, [f.switch, ...f.push]), out = [];
  for (const p of f.push) { const {b, s} = onWall(f.R, p.at); if (b.side || bulkhead(f.R, b) || /by the door/.test(p.for ?? '')) continue;
    // Only over the height that no bed stands before: the board goes on down behind the bed.
    const z = p.at[2] - f.R.floor(p.at[0]), o = {wide: BOARD, lo: z + .06, hi: 2.25, out: .02, bare: true}, least = .035 + BOARD / 2 + .04, holes = t => b.holes.some(h => t > h.a - BOARD && t < h.b + BOARD);
    for (let d = least; d < .45; d += .01) { const t = [s + d, s - d].find(t => t > BOARD && t < b.l - BOARD && !holes(t) && H.free(b, t, o) && !out.some(q => q.b === b && Math.abs(q.s - t) < .30)); if (t === undefined) continue; out.push({b, s: t, wire: t, wide: BOARD, push: s}); break; } }
  return out;
}
const done = new Map(); export const BARE = new Map(); // room -> why its trade could not furnish it
// {id, cls, R, switch: {at}, push: [{at, for}], heater: {at, wide} | null}; `at` = [x, y, z, turn] on the face of the wall.
export function fittings(id) {
  if (done.has(id)) return done.get(id);
  // A room that its own trade cannot furnish gets nothing from us either; the count of what is owed shows it.
  let F = null; try { F = CABINS.get(id).furnish(id); } catch (e) { BARE.set(id, e.message); } if (!F?.free) { const none = {id, cls: cls(id), R: shape(id), n: 0, switch: null, push: [], heater: null}; done.set(id, none); return none; }
  const {R, free, n} = F, push = [], moved = {};
  // A bulkhead has its stiffeners close behind the lining: no wire goes along it. What would hang
  // there goes to the nearest free place on a partition: the push beside the pillow, the switch
  // still by the door.
  const low = free.bell.map(b => ({at: b.at, for: b.note})), H0 = F.set && [free.push, free.heater, ...low].some(p => p && bulkhead(R, onWall(R, p.at).b)) ? hung(R, F, [free.push, ...low]) : null;
  const shift = (p, o, reach) => { const w = onWall(R, p.at); if (!H0 || !bulkhead(R, w.b)) return p; const z = p.at[2] - R.floor(p.at[0]), h = H0.hang({...o, lo: z + o.lo, hi: z + o.hi}, (b, s) => { if (b.side || bulkhead(R, b)) return null; const q = b.at(s, 0), d = Math.hypot(q[0] - p.at[0], q[1] - p.at[1]); return d > reach ? null : -d; }); return h ? {...p, at: [...h.b.at(h.s, z, .003), Math.atan2(h.b.n[1], h.b.n[0])]} : p; };
  for (const p of low) push.push(shift(p, PUSH, 1.5));
  if (free.push) moved.switch = {...shift(free.push, {wide: .10, lo: -.06, hi: .06, out: .05, bare: true}, 1.6)};
  if (free.heater) moved.heater = shift(free.heater, {wide: free.heater.wide, lo: .06, hi: free.heater.wide > .5 ? .62 : .80, out: .20}, 4);
  // The sofa made up as a bed, and the bed over it, have no place of their own in `free`. It is
  // sought here, clear of what hangs and stands: beside the pillow, on the wall behind or the next.
  if (push.length < n && F.set) {
    const H = hung(R, F, [moved.switch, ...push]), sofa = F.set.find(c => c.name === 'sofa');
    const by = sofa ?? F.set.find(c => /^berths/.test(c.name)), walls = b => b === by.b || Math.abs(b.n[0] * by.b.n[0] + b.n[1] * by.b.n[1]) < .4;
    // On the wall of the sofa itself its own back is in the way to 1.29.
    for (const z of [1.02, 1.42, 1.62, 1.20, 1.80]) { if (push.length >= n) break;
      const mid = by.b.at(by.s, 0).slice(0, 2), h = H.hang({...PUSH, lo: z - .045, hi: z + .045}, (b, s) => { if (!walls(b) || b.side || bulkhead(R, b)) return null; const p = b.at(s, 0), d = Math.hypot(p[0] - mid[0], p[1] - mid[1]); return d > 1.35 ? null : -Math.abs(d - .8); });
      if (h) push.push({at: [...h.b.at(h.s, z, .003), Math.atan2(h.b.n[1], h.b.n[0])], for: sofa ? push.length === n - 1 && n > 3 ? 'bed over the sofa' : 'sofa berth' : 'second berth'}); }
  }
  // The trade of a class keeps a place clear of what stands ON it, not of what stands before it: a
  // wardrobe at a corner hides the push behind it, a bed is close against the heater. Such a one goes
  // to the nearest place that is open: the switch still near the door, the push still over its bed,
  // the heater where a person can still get round it.
  if (F.set) for (const [kind, p] of [['switch', moved.switch], ...push.map(p => ['push', p]), ['heater', moved.heater]]) {
    if (!p || ahead(F, p, kind) >= CLEAR[kind]) continue;
    const z = p.at[2] - R.floor(p.at[0]), wide = kind === 'heater' ? p.wide : .07, o = kind === 'heater' ? {wide, lo: .06, hi: wide > .5 ? .62 : .80, out: .20} : {...PUSH, lo: z - .035, hi: z + .035, out: .05};
    const H = hung(R, F, [moved.switch, ...push].filter(q => q && q !== p)), far = c => gap(c.poly, p.at[0], p.at[1]), bed = kind === 'push' ? F.set.filter(c => BEDS.test(c.name)).sort((a, b) => far(a) - far(b))[0] : null;
    let to = null; for (const b of R.edges) { if (b.side || bulkhead(R, b)) continue; for (let s = wide / 2 + .04; s < b.l; s += .03) {
      const q = b.at(s, 0), d = Math.hypot(q[0] - p.at[0], q[1] - p.at[1]); if (d > REACH[kind] || to && d >= to.d || bed && gap(bed.poly, q[0], q[1]) > .30 || !H.free(b, s, o)) continue;
      const at = [...b.at(s, kind === 'heater' ? 0 : z, .003), Math.atan2(b.n[1], b.n[0])]; if (ahead(F, {...p, at}, kind) < CLEAR[kind]) continue;
      if (kind === 'heater' && !lives(R, [...F.set, {foot: 0, top: .7, poly: outline(b, s - wide / 2, s + wide / 2, .003, .20), piece: {aside: true}}])) continue;
      to = {d, at};
    } }
    if (to) p.at = kind === 'heater' ? [to.at[0], to.at[1], p.at[2] - R.floor(p.at[0]) + R.floor(to.at[0]), to.at[3]] : to.at; else { CLOSE.push(`${id} ${kind}`); p.shut = true; }
  }
  // No open place: a switch or push behind a wardrobe serves nobody and is left out, so it counts as
  // still owed. A heater stays, close to the furniture.
  if (moved.switch?.shut) moved.switch = null; push.splice(0, push.length, ...push.filter(p => !p.shut));
  // A plate across a moulding would stand off the wall on one side. It goes the shortest way,
  // along the wall, on to flat wood.
  if (F.set) {
    const all = [...moved.switch ? [moved.switch] : [], ...push], flat = (b, s, half) => !mouldings(R, b).some(([u, v]) => s + half > u - .003 && s - half < v + .003);
    for (const p of all) {
      const {b, s} = onWall(R, p.at), z = p.at[2] - R.floor(p.at[0]), half = p === moved.switch ? .035 : .028; if (flat(b, s, half)) continue;
      const H = hung(R, F, all.filter(q => q !== p)), o = {wide: 2 * half, lo: z - half, hi: z + half, out: .04, bare: true}, was = H.free(b, s, o); // by the pillow it is inside the outline of the bed
      for (let k = 1; k <= 40; k++) { const t = [s + k * .005, s - k * .005].find(t => t > half + .04 && t < b.l - half - .04 && flat(b, t, half) && (!was || H.free(b, t, o))); if (t === undefined) continue; p.at = [...b.at(t, z, .003), p.at[3]]; break; }
    }
  }
  // Before a push is left out for want of a wall by the pillow, the room gets one beside its switch.
  // Figs 109 to 111 show the head of the bed against a partition and Fig. 111 the push over it; where
  // our furniture has a wardrobe between them, the bed is likely to stand the wrong way round.
  if (F.set && push.length < n && moved.switch) {
    const w = onWall(R, moved.switch.at), z = moved.switch.at[2] - R.floor(moved.switch.at[0]), H = hung(R, F, push), half = .028, o = {...PUSH, lo: z - .035, hi: z + .035}, dry = s => !mouldings(R, w.b).some(([u, v]) => s + half > u - .003 && s - half < v + .003);
    for (let d = .10; d <= .60; d += .01) { const s = [w.s + d, w.s - d].find(s => s > .07 && s < w.b.l - .07 && dry(s) && H.free(w.b, s, o) && ahead(F, {at: w.b.at(s, z, .003)}, 'push') >= CLEAR.push); if (s === undefined) continue; push.push({at: [...w.b.at(s, z, .003), moved.switch.at[3]], for: 'by the door: no wall beside the pillow'}); break; }
  }
  const out = {id, cls: cls(id), R, n, switch: moved.switch ? {at: moved.switch.at} : null, push: push.slice(0, Math.max(n, 1)), heater: free.heater && cls(id) !== 'second' ? moved.heater : null};
  done.set(id, out); return out;
}
