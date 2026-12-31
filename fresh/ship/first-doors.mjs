// Doors of the ordinary first-class cabins: where they stand and at which edge they hang.
//
// The plan data took the places from NARA 5722336 and The Shipbuilder, or from a rule (on D
// every door of a side at the same figure), and the page hung every leaf from the end that
// comes first by x + .37 y. The berths, wardrobes and dressing tables were read from the
// White Star plan of December 1911, and that has many doors elsewhere: they stood where a
// piece belongs. crew/runs/first-doors.json compares each door with the drawings:
//   place   the gap in the wall on the White Star plan
//   hinge   the leaf and its arc on NARA 5722336 (A, B, C) or Plates III and IV (C, D, E)
// `new` is there only where the two are more than .30 apart and the reading is plain. Walls
// stay as the owner laid them; only the opening moves along its wall. Two doors, of D-40 and
// D-41, go from the forward wall to the one beside the passage.
//
// plan.mjs calls moveDoors(). Whoever hangs a leaf or keeps its swing clear asks hingeAt().
import {existsSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// From the copy named by FRESH_RUNS, as RUNS_AT in networks.mjs (which cannot be asked here: it asks plan.mjs, and that us).
// A folder that has only some of the lists gets the doors of the ship, and says so.
const OWN = new URL('../crew/runs/', import.meta.url), AT = process.env.FRESH_RUNS ? pathToFileURL(resolve(process.env.FRESH_RUNS) + '/') : OWN;
const list = f => { let at = new URL(`${f}.json`, AT); if (AT !== OWN && !existsSync(at)) { console.error(`${f}.json is not in ${AT.href}: the ship's own is read`); at = new URL(`${f}.json`, OWN); } return JSON.parse(readFileSync(at, 'utf8')).doors; };
// The connecting doors of C that the plan data lack stand only with this switch, until the furniture,
// pipes and wires of both rooms have been solved with them.
export const CONNECTING = process.env.FRESH_CONNECTING_DOORS === 'drawn';
// Those of the second-class and convertible cabins on D, E and F, read on The Shipbuilder's Plates IV and V
// (crew/runs/second-doors.json). Only with this switch, until furniture, pipes and wires follow.
export const SECOND_READ = process.env.FRESH_SECOND_DOORS === 'drawn';
export const FIRST_DOORS = [...list('first-doors'), ...CONNECTING ? list('first-doors-connecting') : [], ...SECOND_READ ? list('second-doors') : []];
const E3 = v => Math.round(v * 1e3) / 1e3, near = (a, b, e = .015) => Math.abs(a - b) < e, lo = (w, k) => Math.min(w.p[k], w.q[k]), hi = (w, k) => Math.max(w.p[k], w.q[k]);

// The blank wall on both sides of an opening, as far as it parts the same rooms.
function run(walls, w, k) {
  const at = w.p[1 - k], same = v => (v.shared ?? [v.room]).join(), on = walls.filter(v => v !== w && !v.opening && v.room === w.room && same(v) === same(w) && near(v.p[1 - k], at, .004) && near(v.q[1 - k], at, .004));
  let a = lo(w, k), b = hi(w, k); const taken = [w];
  for (let more = true; more;) { more = false; for (const v of on) if (!taken.includes(v)) { if (near(hi(v, k), a, .004)) { a = lo(v, k); more = true; taken.push(v); } else if (near(lo(v, k), b, .004)) { b = hi(v, k); more = true; taken.push(v); } } }
  return {a, b, taken};
}
const put = (walls, r, w, k, opening) => {
  const {opening: old, ...blank} = w, at = w.p[1 - k], point = v => k ? [at, E3(v)] : [E3(v), at], piece = (a, b, o) => b - a > .001 ? [{...blank, p: point(a), q: point(b), ...o && {opening: o}}] : []; void old;
  const fresh = opening ? [...piece(r.a, opening.start), ...piece(opening.start, opening.end, opening), ...piece(opening.end, r.b)] : piece(r.a, r.b);
  walls.splice(walls.indexOf(w), 1, ...fresh); for (const v of r.taken) if (v !== w) walls.splice(walls.indexOf(v), 1);
};
export function moveDoors(houses) {
  const said = [];
  for (const d of FIRST_DOORS) {
    if (!d.new) continue; const walls = houses[d.deck].walls, {k, at} = d, [a, b] = d.new, name = d.rooms.join(' and ');
    // A door between two cabins that the plan data did not have (`added`: who shows it).
    if (d.added) {
      const v = walls.find(v => !v.opening && d.rooms.every(r => (v.shared ?? []).includes(r)) && near(v.p[1 - k], at) && near(v.q[1 - k], at) && lo(v, k) <= a - .02 && hi(v, k) >= b + .02); if (!v) { said.push(`${name}: no wall for the door from ${a} to ${b}`); continue; }
      put(walls, {a: lo(v, k), b: hi(v, k), taken: [v]}, v, k, {type: 'door', start: a, end: b, sill: 0, height: 2.02, status: 'White Star plan, 1911', connects: true}); continue;
    }
    const ours = walls.filter(w => w.opening?.type === 'door' && near(w.p[1 - k], at) && near(w.q[1 - k], at) && near(Math.min(w.opening.start, w.opening.end), d.old[0]) && near(Math.max(w.opening.start, w.opening.end), d.old[1])); if (!ours.length) { said.push(`${name}: no door from ${d.old} at ${at}`); continue; }
    // B-95 and B-96: the end of a partition cut their opening in two. The piece that has room takes it, the other is wall.
    const cut = ours.filter(w => hi(w, k) - lo(w, k) < d.old[1] - d.old[0] - .015), whole = cut.length ? ours.filter(w => { const r = run(walls, w, k); return a >= r.a + .02 && b <= r.b - .02; }) : [];
    for (const w of ours) {
      if (whole.length && !whole.includes(w)) { put(walls, {a: lo(w, k), b: hi(w, k), taken: [w]}, w, k, null); continue; }
      const r = run(walls, w, k), o = {...w.opening, start: a, end: b, status: 'White Star plan, 1911'};
      if (d.turned) {
        const t = d.turned, v = walls.find(v => v.room === w.room && !v.opening && near(v.p[1 - t.k], t.at) && near(v.q[1 - t.k], t.at) && lo(v, t.k) < a && hi(v, t.k) > b); if (!v) { said.push(`${name}: no wall to turn to`); continue; }
        put(walls, r, w, k, null); put(walls, {a: lo(v, t.k), b: hi(v, t.k), taken: [v]}, v, t.k, o); continue;
      }
      if (a < r.a + .02 || b > r.b - .02) { said.push(`${name}: ${a} to ${b} is not within its wall, ${E3(r.a)} to ${E3(r.b)} (${w.room})`); continue; }
      put(walls, r, w, k, o);
    }
  }
  return said;
}

// Where the hinge of each cabin door comes from, written into the plan data as `opening.hinge`:
// the drawing that shows the leaf, 'unread' where nobody could make it out, and 'unchecked' for
// second and third class, where no drawing has been asked yet and the plain rule below stands in.
export function markHinges(houses) {
  for (const d in houses) {
    const purpose = new Map(houses[d].rooms.map(r => [r.id, r.purpose ?? '']));
    for (const w of houses[d].walls) {
      if (w.opening?.type !== 'door') continue; const of = (w.shared ?? [w.room]).map(r => purpose.get(r) ?? '').join(), e = FIRST_DOORS.find(q => q.deck === d && (w.shared ?? [w.room]).some(r => q.rooms.includes(r)) && near(w.p[1 - (q.turned ?? q).k], (q.turned ?? q).at) && near(w.q[1 - (q.turned ?? q).k], (q.turned ?? q).at) && near((w.opening.start + w.opening.end) / 2, ((q.new ?? q.old)[0] + (q.new ?? q.old)[1]) / 2, .12));
      if (e) w.opening.hinge = e.hinge ? e.hand : 'unread'; else if (/(second|third)-class stateroom|convertible/.test(of)) w.opening.hinge = 'unchecked';
    }
  }
}

// 0 if the leaf from a to b hangs at a, 1 if at b. A door that is not in the list, or whose
// hinge no drawing shows, hangs as everywhere else from the end first by x + .37 y.
const cells = new Map();
for (const d of FIRST_DOORS) if (d.hinge) { const {k, at} = d.turned ?? d, m = (d.new ?? d.old).reduce((s, v) => s + v, 0) / 2, p = k ? [at, m] : [m, at], key = p.map(Math.floor).join(); (cells.get(key) ?? cells.set(key, []).get(key)).push({p, k, d}); }
// Hung at the other edge than the plain rule has it, for a bed stands in the way of that side: the butcher's
// room on E, whose berth keeps its full 1.94 m so. Inferred: Plate IV shows no leaf there that we could read.
for (const h of [{deck: 'E', k: 1, p: [99.739, 10.0405], hinge: 'hi'}]) { const key = h.p.map(Math.floor).join(); (cells.get(key) ?? cells.set(key, []).get(key)).push({p: h.p, k: h.k, d: {deck: h.deck, hinge: h.hinge}}); }
const TOP = {A:[24.5, 27.5], B: [21.8, 24.5], C: [19, 21.8], D: [16, 19], E: [13, 16], F: [10, 13]}; // `z` on the floor, anywhere along the sheer
export function doorAt(x, y, z = null) {
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const e of cells.get([Math.floor(x) + i, Math.floor(y) + j].join()) ?? []) if (near(e.p[0], x, .12) && near(e.p[1], y, .12) && (z === null || z > TOP[e.d.deck][0] && z < TOP[e.d.deck][1])) return e;
  return null;
}
// For the question of a kept arrangement: the end at which each door read with SECOND_READ hangs, else nothing.
export const hungIn = R => SECOND_READ ? R.edges.map(b => b.holes.filter(h => h.lo < .5).map(h => { const p = b.at(h.a, 0), q = b.at(h.b, 0); return doorAt((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[2])?.d.n === undefined ? '' : 'ab'[hingeAt(p, q, p[2])]; }).join('')).join('') : '';
export function hingeAt(a, b, z = null) {
  const e = doorAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z); if (e) return (a[e.k] < b[e.k]) === (e.d.hinge === 'lo') ? 0 : 1;
  return a[0] + a[1] * .37 <= b[0] + b[1] * .37 ? 0 : 1;
}
