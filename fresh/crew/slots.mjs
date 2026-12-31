// Two faults of a plan that only a walk shows, asked of all decks at once.
//
//   node fresh/crew/slots.mjs           slots between two walls
//   node fresh/crew/slots.mjs <pack>    also doors one cannot climb to, in a finished pack
//
// A slot: two parallel walls .08 to .45 apart, alongside each other for .30 or more, no room's own
// ground between them, no casing or shaft, and open at an end, so that one looks in. Walls drawn by hand and not in the
// plan are asked with it (HAND). KNOWN names those that stay, each with its reason.
//
// A door with a drop: more than .45 from its foot to what one stands on, on either side.
import '../ship/cabins.mjs';
import {pathToFileURL} from 'node:url';
import {plan, deckZ} from '../ship/plan.mjs';
import {crewLobby, LIFTS} from '../ship/ways-plan.mjs';
import {Walker} from '../app/walker.ts';
import {go} from './places.mjs';

export const NEAR = .08, FAR = .45, LONG = .30, DROP = .45;
// [deck, x, y, why it stays]
const COLD = 'drawn so: The Shipbuilder 1911, Plate V has the insulated chambers standing clear of the trunk of hatch 5';
export const KNOWN = [
  ...[[34.16, 2.93], [34.16, -2.93], [31.88, 1.56], [31.88, -1.56], [36.44, 1.56], [36.44, -1.56]].map(p => ['orlop', ...p, COLD]),
  ['E', 74.73, -3.14, 'hidden: the trunk’s wall behind the cabins E-79 to E-82; open only into the void between casing and bulkhead, which has no door'],
  ['E', 172.75, -3.14, 'hidden: closed towards the lavatory at 171.81; runs on behind the baths, along the casing'],
  ['B', 121.85, -.92, 'doubtful: NARA and The Shipbuilder draw the niche, the White Star plan of Titanic does not; fresh/NEEDS-HUMAN-REVIEW.md'],
];
export const known = s => KNOWN.find(([d, x, y]) => d === s.d && Math.hypot(x - s.x, y - s.y) < .1)?.[3];
const HAND = () => ({D: crewLobby(plan).map(([p, q]) => ({p, q, room: 'ways/forward/lobby'}))});
const inside = (ring, x, y) => { let on = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) on = !on; } return on; };
// Do the pieces ab and cd cross or touch?
const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) <= 1e-9 && side(c, d, a) * side(c, d, b) <= 1e-9;

export function slots(houses = plan.houses, hand = HAND()) {
  const out = [];
  for (const [d, h] of Object.entries(houses)) {
    if (!h.walls) continue;
    // Pieces of one line on end are one wall: openings cut them up.
    const lines = new Map(), W = [];
    for (const w of [...h.walls, ...hand[d] ?? []]) {
      const l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]); if (l < .02) continue; let u = [(w.q[0] - w.p[0]) / l, (w.q[1] - w.p[1]) / l]; if (u[0] < -1e-6 || Math.abs(u[0]) < 1e-6 && u[1] < 0) u = u.map(v => -v);
      const at = -u[1] * w.p[0] + u[0] * w.p[1], key = `${Math.atan2(u[1], u[0]).toFixed(2)} ${at.toFixed(2)}`, s = [w.p, w.q].map(p => p[0] * u[0] + p[1] * u[1]).sort((a, b) => a - b); if (!lines.has(key)) lines.set(key, {u, at, pieces: []}); lines.get(key).pieces.push({s, w});
    }
    for (const {u, at, pieces} of lines.values()) { let run = null; for (const {s, w} of pieces.sort((a, b) => a.s[0] - b.s[0])) if (run && s[0] < run.b + .03) { run.b = Math.max(run.b, s[1]); run.of.add(w.room); } else W.push(run = {u, at, a: s[0], b: s[1], of: new Set([w.room])}); }
    const pt = (w, s, o) => [w.u[0] * s - w.u[1] * o, w.u[1] * s + w.u[0] * o], cuts = (plan.cuts ?? []).filter(c => c.deck === d), walls = [...h.walls, ...hand[d] ?? []];
    for (let i = 0; i < W.length; i++) for (let j = i + 1; j < W.length; j++) {
      const v = W[i], w = W[j]; if (Math.abs(v.u[0] - w.u[0]) > .01 || Math.abs(v.u[1] - w.u[1]) > .01) continue;
      const wide = Math.abs(v.at - w.at), a = Math.max(v.a, w.a), b = Math.min(v.b, w.b); if (wide < NEAR || wide > FAR || b - a < LONG) continue;
      const mid = (v.at + w.at) / 2, m = pt(v, (a + b) / 2, mid);
      // Ground of a room is no slot, unless that room has nothing broader near: a passage with two walls so near is one.
      const own = (h.rooms ?? []).find(r => r.ring && inside(r.ring, ...m)), lift = LIFTS.some(L => m[0] > L.box[0] - .2 && m[0] < L.box[2] + .2 && m[1] > L.box[1] - .2 && m[1] < L.box[3] + .2);
      if (cuts.some(c => m[0] > c.a - .05 && m[0] < c.b + .05 && m[1] > c.lo - .05 && m[1] < c.hi + .05) || lift) continue;
      // Another wall lengthwise between the two: then each pair is asked by itself.
      if (W.some(x => x !== v && x !== w && Math.abs(x.u[0] - v.u[0]) < .01 && Math.abs(x.u[1] - v.u[1]) < .01 && (x.at - v.at) * (x.at - w.at) < -1e-6 && x.a < (a + b) / 2 && x.b > (a + b) / 2)) continue;
      const open = [[a, -1], [b, 1]].filter(([s, k]) => { const p = pt(v, s - k * .05, mid), q = pt(v, s + k * .35, mid); return !walls.some(x => cross(p, q, x.p, x.q)); });
      if (!open.length) continue;
      out.push({d, x: m[0], y: m[1], wide, long: b - a, ends: open.length, along: Math.abs(v.u[0]) > .99 ? 'x' : Math.abs(v.u[1]) > .99 ? 'y' : 'slant', between: [[...v.of].join('+'), [...w.of].join('+')], ground: own?.id ?? ''});
    }
  }
  return out;
}

// Leaves broad enough for a man, from whose foot one would drop more than DROP on either side. `shut` says where the
// page's walker is stopped, going through from landing to landing; '' if he passes both ways.
export function drops({pack, solid, doors}, machines = []) {
  const out = [], was = solid.leaves; solid.leaves = false;
  for (const d of [...doors.list, ...machines]) {
    if (d.long < .5) continue; const n = [-(d.b[1] - d.a[1]) / d.long, (d.b[0] - d.a[0]) / d.long], z = d.a[2];
    for (const k of [1, -1]) {
      const hit = [.35, .5, .65].map(o => solid.cast([d.mid[0] + n[0] * o * k, d.mid[1] + n[1] * o * k, z + .3], [0, 0, -1], 6)), low = Math.min(...hit.map(q => q ? q.t - .3 : 9));
      if (low <= DROP) continue;
      const path = [.45, 0, -.45].map(o => [d.mid[0] + n[0] * o, d.mid[1] + n[1] * o, z]), shut = go(new Walker(solid), path, pack) || go(new Walker(solid), path.reverse(), pack);
      out.push({x: d.mid[0], y: d.mid[1], z, k, low, long: d.long, n: n.map(v => v * k), shut, on: hit[1] ? hit[1].kind ?? pack.parts[hit[1].part].id : 'nothing'});
    }
  }
  solid.leaves = was; return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const f = v => v.toFixed(2), list = slots();
  for (const s of list) console.log(`slot ${s.d} ${f(s.x)}, ${f(s.y)} ${f(s.wide)} wide, ${f(s.long)} long along ${s.along}, ${s.ends} open | ${s.between.join(' | ')} | ${s.ground && 'ground of ' + s.ground} | ${known(s) ?? 'NOT EXPLAINED'}`);
  console.log(`${list.length} slots, ${list.filter(s => !known(s)).length} not explained`);
  if (process.argv[2]) {
    const {openPack, machines} = await import('./door-swing.mjs'), P = openPack(process.argv[2]), all = drops(P, machines(P.pack, P.spots)), seen = new Set();
    for (const s of all) { const key = `${f(s.x)} ${f(s.y)} ${f(s.z)} ${s.k}`; if (seen.has(key)) continue; seen.add(key); console.log(`drop ${f(s.x)}, ${f(s.y)} z ${f(s.z)}: ${s.low > 6 ? 'no floor' : f(s.low)} towards ${s.n.map(f)}, on ${s.on}: ${s.shut ? 'NOT PASSED, ' + s.shut : 'passed both ways'}`); }
    console.log(`${seen.size} sides of doors with a drop over ${DROP}`);
  }
}
