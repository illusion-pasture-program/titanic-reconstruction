// The fire service: every hydrant of the ship, and the pipe that brings it salt water from
// the fire main. Writes the entries marked `laid: 'fire'` of crew/runs/plumbing-fresh.json and
// the places, crew/runs/fire-gear.json, which ship/trades/fire-gear.mjs draws.
//
//   node --max-old-space-size=8000 fresh/crew/tools/fire-gear-runs.mjs [--dry] [--things file.json]
//   on a copy of the lists, FRESH_RUNS=<copy>; then runs-finish.mjs on the same copy, then runs-lock.mjs put
//
// It draws the ship once without its mesh, to know what stands on the walls. Run it again when
// the cabins, the plan or another service change; it lays all afresh round what is there.
//
// What is known, in this order (all of it with its source in WEATHER and in crew/props/hydrant-deck.md):
//   * On A to port two hydrants are seen in photographs of Titanic, st0399 (post 17A) and st0312
//     (post 45A): a pipe up the bulwark with a dark valve under the rail. Olympic has the same (P3616).
//   * The plans of the boat deck, A, B, the poop and the forecastle in Davies-Garner, Titanic, A
//     Modelmaker's Manual, 2005, after the plans of Harland & Wolff, mark about forty.
//   * They stand 18 to 21 m apart on either side. Holms, Practical Shipbuilding, 1917, gives 50 ft.
//   * Below, no plan opened marks one. The sale of Olympic, 1935, has 60 to 75 hoses by deck, some
//     by corridor. So the places indoors are worked out: on a wall that looks on a passage, clear of
//     its doors, no room farther from one than REACH.
//   * The way of the pipes is inferred, all of it: up the ship's side between two frames, across
//     between two beams, up or down at the wall.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {above, deckZ, frameX, half, inside, plan, roomAt, roomOf, rooms} from '../../ship/plan.mjs';
import {WALL} from '../../ship/section.mjs';
import {aHalf, edgeHalf} from '../../ship/sheets.mjs';
import {hingeAt} from '../../ship/first-doors.mjs';
import {A_FRAMES} from '../../ship/houses.mjs';
import {LIFTS} from '../../ship/ways-plan.mjs';
import {floorAt} from '../../ship/cargo.mjs';
import * as PURSER from '../../ship/purser-plan.mjs';
import {whereTo, writeFileSync} from './runs-lock.mjs';
import {RUNS_AT, entries} from '../../ship/networks.mjs';
import {passes, plating, work} from '../../ship/systems.mjs';
import {bodies, boxOf, field, gap, looked} from './steel-cross.mjs';
import {bitsOf, counts, depth, flangeBits} from './runs-clash.mjs';
import {doorways, through} from './doorways.mjs';
import {classOf, pictured} from '../owed.mjs';

const r4 = v => Math.round(v * 1e4) / 1e4, hyp = Math.hypot, len = (a, b) => hyp(...a.map((v, k) => v - b[k]));
export const PIPE = {size: .076, bore: .064, bend: .076}, OUT = .075 /* its middle from a wall: AXIS of props/hydrant-valve.mjs */, ASIDE = .19 /* the pipe stands so far left of the middle: VALVE in props/hose-box.mjs */, UP = 1.15, REACH = 15, ROOM = {wide: .86, deep: .30, lo: .30, hi: 1.92};
const F = {size: PIPE.size, bore: PIPE.bore, bend: PIPE.bend, flange: {d: .150, every: 3.66, thick: .016}, hold: {by: 'clip', every: 2.4, dir: [0, 0, 1], reach: .3}, fails: ['cut']};
const S399 = 'st0399 (Titanic, port side of A): a dark valve on a pipe at the post 17A', S312 = 'st0312 (Titanic, port side of A): a dark valve on a pipe at the post 45A', P3616 = 'P3616 (Olympic, starboard side of A): two pipes up the bulwark, each with a dark valve under the rail';
const BOOK = (p, f) => `Titanic, A Modelmaker's Manual, 2005, p. ${p}, after the plans of Harland & Wolff: "high-pressure water valves", read at ${f}`;
// The marks of the plans, by frame; `in`: how far inboard of the edge. Where a photograph of Titanic
// shows the bulwark it goes before the plan: to port 17A and 45A are seen, and none at 4.9A.
const PLAN_A = [[86.9, 'A', 'b105'], [68.9, 'A', 'b105'], [47.9, 'A', 'b105'], [25.9, 'A', 'b106'], [4.9, 'A', 'b106'], [17.0, 'F', 'b106'], [38.0, 'F', 'b107'], [58.6, 'F', 'b107']];
const PLAN_BOAT = [[68.85, 'A', 'b114', 13.3], [46.6, 'A', 'b114', 13.3], [25.5, 'A', 'b115'], [5.4, 'A', 'b115'], [16.3, 'F', 'b115'], [38.6, 'F', 'b116', 13.3], [60.5, 'F', 'b116', 13.1]];
const at = (n, s) => s === 'A' ? 129.845 - .9144 * n : 128.931 + .9144 * n;
export const WEATHER = [];
for (const [side, k] of [['p', 1], ['s', -1]]) {
  for (const [n, s, page] of PLAN_A) { if (k > 0 && [47.9, 25.9, 4.9].includes(n)) continue; WEATHER.push({d: 'A', side, x: at(n, s), status: 'measured', evidence: BOOK(page, n + s)}); }
  if (k > 0) WEATHER.push({d: 'A', side, x: frameX('45A') - .17, status: 'photograph', evidence: S312, seen: true}, {d: 'A', side, x: frameX('17A') + .17, status: 'photograph', evidence: S399, seen: true});
  for (const [n, s, page, y] of PLAN_BOAT) WEATHER.push({d: 'boat', side, x: at(n, s), y, status: 'measured', evidence: BOOK(page, n + s)});
  // The wells of C: that there were hoses is of the sister, where the hydrants stood is a guess. Near the doors of the crew forward and of the third class aft.
  for (const [where, x] of [['fore well', 217], ['after well', 27]]) WEATHER.push({d: 'C', side, x, where, status: 'inferred', evidence: 'Sale of Olympic, 1935: three hoses at the wells of C. No plan or photograph found shows a hydrant there; st0402 (Titanic, after well, port) shows none that can be made out'});
  WEATHER.push({d: 'B', side, x: at(86.9, 'A') - .32, status: 'measured', evidence: BOOK('b098', '86.9A')}, {d: 'B', side, x: at(81.6, 'F'), status: 'measured', evidence: BOOK('b098', '81.6F')});
}

// --- what stands about ------------------------------------------------------------------------
// Everything set down in the ship, as {kind, o, X, half, lo, hi}.
// The electric boxes on the walls. They are drawn as parts, not set down as things, so boxesOf() does not find them: a bucket
// hung before the one by the steering gear. `at` is the middle of the upper edge, where the cable goes in.
export const boardsOf = list => list.filter(e => e.at && e.what === 'box' && e.size?.length === 3).map(e => ({kind: e.id, ...boxOf([e.at[0], e.at[1], e.at[2] - e.size[2] / 2], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], e.size.map(v => v / 2))}));
export function boxesOf(s) {
  const out = [];
  for (const p of s.placed) { const k = s.kinds.byId.get('kind/' + p.kind); if (!k || !Number.isFinite(k.lo[0])) continue; const [sx, sy, sz] = p.scale, c = Math.cos(p.turn), n = Math.sin(p.turn), m = [0, 1, 2].map(i => (k.lo[i] + k.hi[i]) / 2 * p.scale[i]); const h = [sx, sy, sz].map((v, i) => (k.hi[i] - k.lo[i]) / 2 * Math.abs(v)); if (h[2] > 1.7 && Math.max(h[0], h[1]) > 3) continue;
    out.push({kind: p.kind, ...boxOf([p.p[0] + m[0] * c - m[1] * n, p.p[1] + m[0] * n + m[1] * c, p.p[2] + m[2]].map(r4), [[c, n, 0], [-n, c, 0], [0, 0, 1]], h)}); }
  return out;
}
const CELL = 1;
export function hash(list) {
  const m = new Map(), key = (x, y) => x * 1000 + y, f = v => Math.floor(v / CELL), put = b => { if (hyp(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1]) > 80) return; for (let x = f(b.lo[0]); x <= f(b.hi[0]); x++) for (let y = f(b.lo[1]); y <= f(b.hi[1]); y++) { const k = key(x, y); m.has(k) ? m.get(k).push(b) : m.set(k, [b]); } };
  list.forEach(put); return {put, near(lo, hi) { const out = new Set(); for (let x = f(lo[0]); x <= f(hi[0]); x++) for (let y = f(lo[1]); y <= f(hi[1]); y++) for (const b of m.get(key(x, y)) ?? []) if ([0, 1, 2].every(i => b.lo[i] < hi[i] && b.hi[i] > lo[i])) out.add(b); return [...out]; }};
}
// Does a box meet anything of the hash? The nearest of 5 lines through it to each body.
const overlapping = (B, T) => T.near(B.lo, B.hi).find(b => { if (b.X && b.X[2][2] > .99) return meets(B, b); const v = B.half, c = i => [0, 1, 2].map(k => B.o[k] + B.X[0][k] * i * v[0]); return [-.9, -.5, 0, .5, .9].some(i => { const p = c(i); return gap([p[0], p[1], B.lo[2]], [p[0], p[1], B.hi[2]], b).off < Math.min(v[1], .12); }); });
function meets(A, B) { const cs = b => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [0, 1].map(k => b.o[k] + b.X[0][k] * i * b.half[0] + b.X[1][k] * j * b.half[1])), a = cs(A), b = cs(B); if (A.lo[2] >= B.hi[2] || B.lo[2] >= A.hi[2]) return false; for (const n of [A.X[0], A.X[1], B.X[0], B.X[1]]) { const p = a.map(q => q[0] * n[0] + q[1] * n[1]), q = b.map(q => q[0] * n[0] + q[1] * n[1]); if (Math.min(...p) >= Math.max(...q) || Math.min(...q) >= Math.max(...p)) return false; } return true; }

// --- walls that look on a passage -----------------------------------------------------------------
const WAY = /passage|corridor|companion|alley|landing|lobby|circulation|entrance/i, NOWAY = /gangway|first-class entrance|entrance hall|bath|cloak|glazed|promenade|court|ventilation|light|stairs/i;
const isWay = r => !r || WAY.test(`${r.name} ${r.purpose}`) && !NOWAY.test(`${r.name} ${r.purpose}`);
// The plates of the bulkheads that stand athwart on deck d, each from b.a to b.b.
const crossing = d => ['G', 'F', 'E'].includes(d) ? plan.bulkheads.filter(b => { const z = deckZ(d, Math.max(8, Math.min(245, b.a[0]))); return /^Bulkhead/.test(b.id) && Math.abs(b.a[0] - b.b[0]) < .1 && b.h0 > z + 1 && b.z0 < z + 2.3; }) : [];
// Where they meet the ship's side, for the risers down the side: a plate round a stair amidships ends no part there.
const toSide = (d, b) => { const x = b.a[0]; return Math.max(Math.abs(b.a[1]), Math.abs(b.b[1])) > half(x, deckZ(d, Math.max(8, Math.min(245, x))) + 1) - 1; };
export const boundsOf = d => [...new Set(crossing(d).filter(b => toSide(d, b)).map(b => +b.a[0].toFixed(1)))].sort((a, b) => a - b).filter((x, i, a) => !i || x - a[i - 1] > 3);
const wells = d => plan.cuts.filter(c => c.deck === d && c.outline).map(c => c.outline.length ? c.outline : null).filter(Boolean);
// The front of the enquiry office, known from a photograph of Olympic, has no hydrant: post 3299.
const atPurser = (d, x, y) => d === 'C' && x > 155 && x < 163.7 && Math.abs(y - PURSER.Y) < .8;
// The door before which a box or a hung hose would stand, or null: also one in a cross wall beside it, where a man .52 broad
// comes straight at it (board 3438, hospital bath on D). `n` looks out of the wall, `e` runs along it.
const doorsOn = new Map();
export function atDoor(d, [x, y], n, e, {wide = .70, deep = .30, clear = .55} = {}) {
  if (!doorsOn.has(d)) doorsOn.set(d, rooms.filter(r => r.d === d).flatMap(r => { const R = roomOf(r.id); return R.walls.flatMap(w => w.openings.filter(o => o.type === 'door').map(o => { const u = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], m = (o.a + o.b) / 2; return {id: r.id, c: [w.p[0] + u[0] * m, w.p[1] + u[1] * m], u, half: (o.b - o.a) / 2}; })); }));
  for (const o of doorsOn.get(d)) { if (Math.abs(o.c[0] - x) > 2 || Math.abs(o.c[1] - y) > 2) continue; let a0 = 9, a1 = -9, t0 = 9, t1 = -9;
    for (const s of [-wide / 2, wide / 2]) for (const t of [.05, deep]) { const v = [x + e[0] * s + n[0] * t - o.c[0], y + e[1] * s + n[1] * t - o.c[1]], a = v[0] * o.u[0] + v[1] * o.u[1], k = v[1] * o.u[0] - v[0] * o.u[1]; a0 = Math.min(a0, a); a1 = Math.max(a1, a); t0 = Math.min(t0, k); t1 = Math.max(t1, k); }
    // A box that covers only the edge of a broad door leaves a way beside it. Inferred: .60 is our own measure, no source gives one.
    if (a1 > -o.half + .02 && a0 < o.half - .02 && t1 > -clear && t0 < clear && Math.max(a0 + o.half, o.half - a1) < .60) return o.id; }
  return null;
}
// The door whose leaf would strike it before it stands square to its wall, and at what angle, or null. The plan seldom says to
// which side a leaf opens, and in the game it opens away from the walker (app/doors.ts), so both sides have to be clear: inferred.
export function atLeaf(d, [x, y], n, e, {wide = .70, deep = .30} = {}) {
  atDoor(d, [x, y], n, e); const z = deckZ(d, x);
  for (const o of doorsOn.get(d)) { if (Math.abs(o.c[0] - x) > 2.5 || Math.abs(o.c[1] - y) > 2.5) continue;
    const end = k => [o.c[0] + o.u[0] * o.half * k, o.c[1] + o.u[1] * o.half * k], a = end(-1), b = end(1), two = o.half * 2 > 1.15;
    for (const [h, f] of two ? [[a, o.c], [b, o.c]] : [hingeAt(a, b, z) ? [b, a] : [a, b]]) { const l = [f[0] - h[0], f[1] - h[1]];
      for (let i = 0; i * .03 < 1.484; i++) for (const k of [1, -1]) { /* to 85 degrees: the last few make no way broader */ const t = i * .03 * k, c = Math.cos(t), s = Math.sin(t);
        for (let m = .1; m <= 1.001; m += .05) { const v = [h[0] + (l[0] * c - l[1] * s) * m - x, h[1] + (l[0] * s + l[1] * c) * m - y], q = v[0] * e[0] + v[1] * e[1], w = v[0] * n[0] + v[1] * n[1]; if (Math.abs(q) < wide / 2 - .01 && w > .05 && w < deep) return {id: o.id, angle: Math.round(i * .03 * 57.3), at: o.c}; } } } }
  return null;
}
export function spots(d) {
  const out = [], cut = [...wells(d), ...wells(above(d))];
  for (const r0 of rooms) if (r0.d === d) {
    const R = roomOf(r0.id); if (isWay(R)) continue;
    for (const w of R.walls) {
      if (w.length < ROOM.wide + .1) continue; const e = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], n = [e[1], -e[0]]; // the ring runs against the clock, so this looks out
      for (let s = ROOM.wide / 2 + .06; s <= w.length - ROOM.wide / 2 - .06; s += .1) {
        const p = [w.p[0] + e[0] * s, w.p[1] + e[1] * s]; if (w.openings.some(o => o.b > s - ROOM.wide / 2 - .14 && o.a < s + ROOM.wide / 2 + .14) || w.open.some(([a, b]) => b > s - ROOM.wide / 2 - .05 && a < s + ROOM.wide / 2 + .05)) continue; // `open`: there is no wall there
        const free = []; let fine = true, seen = null;
        for (const t of [.12, .45, .75, .98]) for (const u of [-.45, 0, .45]) { const q = [p[0] + n[0] * t + e[0] * u, p[1] + n[1] * t + e[1] * u], z = deckZ(d, q[0]); if (Math.abs(q[1]) > half(q[0], z + .1) - .3 || cut.some(c => inside(c, ...q))) { fine = false; break; } const r = roomAt(d, ...q); if (!isWay(r)) { fine = false; break; } seen ??= r?.id ?? null; free.push(q); }
        if (!fine || atPurser(d, p[0], p[1]) || atDoor(d, p, n, e) || atLeaf(d, p, n, e)) continue; out.push({d, x: p[0], y: p[1], n, e, room: R.id, way: seen, cls: classFor(R)});
      }
    }
  }
  return out;
}
export const classFor = R => { const t = `${R.purpose} ${R.name}`; if (/third|steerage/i.test(t)) return 'third'; if (/second/i.test(t)) return 'second'; const c = classOf(R.purpose); if (c === 'crew') return 'crew'; if (/first|suite|restaurant|smoke|lounge/i.test(t) || c === 'first' || c === 'convertible') return 'first'; return ['B', 'C', 'D'].includes(R.d) ? 'first' : 'crew'; };
// The rooms a hose has to reach: all but wells, shafts and the machinery.
export const wanted = d => rooms.filter(r => r.d === d && !/shaft|trunk|bunker|uptake|casing|well$/i.test(`${r.name} ${r.purpose}`)).map(r => roomOf(r.id));
// How many bulkheads lie aft of a point. One may step round a stair, so each counts once, by its plate
// at y, or the nearest to it: toward the ends the hull is narrower, and no plate comes out as far as y.
const plates = new Map(), platesOf = d => { if (!plates.has(d)) { const by = new Map(); for (const b of crossing(d)) by.set(b.id, [...by.get(b.id) ?? [], {x: b.a[0], lo: Math.min(b.a[1], b.b[1]), hi: Math.max(b.a[1], b.b[1])}]); plates.set(d, [...by.values()]); } return plates.get(d); };
export const partOf = (d, x, y) => platesOf(d).filter(l => { const off = p => Math.max(p.lo - y, y - p.hi, 0); return l.reduce((a, p) => off(p) < off(a) ? p : a).x < x; }).length;

export const follow = (places, laid) => { const at = new Map(laid.filter(e => e.at).map(e => [e.id, e.at])); return places.map(p => ({...p, at: at.get(p.id) ?? p.at})); };

// Last, over all that is laid. Below B each pipe keeps its outside .12 inside the plating, the line of the
// frames in ship/systems.mjs: what stands up to .1 beyond comes inboard, an upright as a whole, and each
// branch begins again on its riser. A riser that goes on below its last branch ends in a blank flange.
export function tidy(out) {
  const PIPE_EVERY = F.flange.every, IN = .16, by = new Map(out.map(e => [e.id, e])), over = p => p[2] < deckZ('B', p[0]) - .05 ? Math.abs(p[1]) - (Math.min(half(p[0], p[2]), plating(p[0], p[2])) - IN) : 0; // systems.mjs measures on a coarser net of the plating: the narrower of the two holds
  const long = P => P.reduce((s, p, i) => s + (i ? len(p, P[i - 1]) : 0), 0), was = new Map(out.filter(e => e.path).map(e => [e.id, long(e.path)]));
  for (const e of out) if (e.path) { const P = e.path; for (let i = 0; i < P.length;) { let j = i; while (j + 1 < P.length && Math.abs(P[j + 1][0] - P[i][0]) < .005 && Math.abs(P[j + 1][1] - P[i][1]) < .005) j++; let o = Math.max(...P.slice(i, j + 1).map(over)); for (let k = i; k < j; k++) for (let n = Math.ceil(Math.abs(P[k + 1][2] - P[k][2]) / .1), m = 1; m < n; m++) o = Math.max(o, over(P[k].map((v, q) => v + (P[k + 1][q] - v) * m / n))); /* the side is not straight between two corners of the pipe */ if (o > .001 && o < .14) for (let k = i; k <= j; k++) P[k][1] = r4(P[k][1] - Math.sign(P[k][1]) * o); i = j + 1; } }
  const near = (P, p) => { let best = {off: Infinity}; for (let i = 1; i < P.length; i++) { const a = P[i - 1], d = P[i].map((v, k) => v - a[k]), l = d.reduce((s, v) => s + v * v, 0) || 1, t = Math.max(0, Math.min(1, d.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / l)), q = a.map((v, k) => v + d[k] * t), off = len(p, q); if (off < best.off) best = {off, q}; } return best; };
  for (const e of out) for (const f of [].concat(e.from ?? [])) { const m = by.get(f); if (!e.path || !m?.path) continue; const {off, q} = near(m.path, e.path[0]); if (off > .001 && off < .12) e.path[0] = q.map(r4); }
  // A hydrant on deck goes with the end of its pipe; `follow` takes it over into the places.
  for (const e of out) if (e.at && /^salt\/hydrant\//.test(e.id)) { const q = by.get([].concat(e.from)[0])?.path?.at(-1), off = q && len(q, e.at); if (off > .001 && off < .12) e.at = [...q]; }
  // The flanges have moved with the length: where one now meets another run, all come a little closer together.
  const changed = out.filter(e => e.path && e.flange && Math.abs(long(e.path) - was.get(e.id)) > .001);
  if (changed.length) { const RUNS = hash([]); for (const e of entries()) if (e.sys && e.laid !== 'fire' && counts(e)) { const w = work(e); for (const b of [...bitsOf(w), ...flangeBits(w)]) RUNS.put(b); }
    for (const e of changed) for (const f of [1, .96, .92, .88, .84]) { const t = {...e, flange: {...e.flange, every: r4(PIPE_EVERY * f)}}; if (f > .85 && flangeBits(work(t)).some(b => RUNS.near(b.lo, b.hi).some(o => depth(b, o)))) continue; e.flange = t.flange; break; } }
  // The port main is not laid here, but its last branch is: without that branch it needs a flange too.
  const caps = []; for (const e of [...out, ...entries().filter(e => e.id === 'salt/fire/port')]) if (e.path && /^salt\/fire\/(low-|fore$|port$)/.test(e.id)) { const p = e.path.at(-1); if (!out.some(c => c !== e && [].concat(c.from ?? []).includes(e.id) && c.what !== 'cap' && len(c.path?.[0] ?? c.at, p) < .05)) caps.push({id: `salt/end/${e.id}`, sys: 'salt', what: 'cap', at: [...p], from: [e.id], fails: [], status: 'inferred', evidence: 'The run goes no farther', note: 'Blank flange behind the last branch.', laid: 'fire'}); }
  return [...out.filter(e => e.what !== 'cap'), ...caps];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
async function main() {
  const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', ...a), dry = process.argv.includes('--dry'), file = process.argv.includes('--things') ? process.argv[process.argv.indexOf('--things') + 1] : null;
  const OLD = /^salt\/(hydrant\/(?!passage)|fire\/(up|low)-)/, LIST = new URL('plumbing-fresh.json', RUNS_AT), mine = e => e.laid === 'fire' || OLD.test(e.id);
  // --put <file>: writes the result of a --dry run that has been tried on a copy, and works out nothing anew.
  // All but --dry on a copy, FRESH_RUNS; both lists then go in together by runs-lock.mjs put.
  if (!dry) whereTo(LIST);
  if (process.argv.includes('--put')) return put(JSON.parse(readFileSync(process.argv[process.argv.indexOf('--put') + 1], 'utf8')));
  const others = entries().filter(e => !mine(e) && !/^salt\/end\/salt\/fire\//.test(e.id)), byId = new Map(others.map(e => [e.id, e]));
  let things; if (file) things = JSON.parse(readFileSync(file, 'utf8')); else { const [{Ship}, {assemble}] = await Promise.all([import('../../ship/core.mjs'), import('../../ship/modules.mjs')]), s = new Ship(); await assemble(s, {mesh: false, without: ['fire-gear']}); things = boxesOf(s); }
  things = [...things.filter(b => !/fire-gear|hydrant/.test(b.kind)), ...boardsOf(others)]; say(things.length, 'things');
  // The shafts of the lifts, .05 about each: post 3264.
  for (const l of LIFTS) { const [x0, y0, x1, y1] = l.box, X = (x0 + x1) / 2, lo = deckZ(l.decks[0], X) - .1, up = above(l.decks.at(-1)), hi = up ? deckZ(up, X) : deckZ(l.decks.at(-1), X) + 2.6; things.push({kind: 'lift shaft ' + l.id, ...boxOf([X, (y0 + y1) / 2, (lo + hi) / 2], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [(x1 - x0) / 2 + .05, (y1 - y0) / 2 + .05, (hi - lo) / 2])}); }
  // Bulkhead D on F will go round the third-class stair, posts 3284 and 3287: nothing new through that corner.
  { const X = 202.55, lo = deckZ('F', X), hi = deckZ('E', X); things.push({kind: 'stair at bulkhead D', ...boxOf([X, 6.75, (lo + hi) / 2], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [2.4, 1.2, (hi - lo) / 2])}); }
  const T = hash(things), steelOf = looked(), hits = field(steelOf), W = new Map();
  const STEEL = hash([...steelOf, ...doorways()].flatMap(m => bodies(m))), RUNS = hash([]), runBits = [];
  const occupy = e => { const w = work(e); W.set(e.id, w); for (const b of [...bitsOf(w), ...flangeBits(w)]) { b.id = e.id; RUNS.put(b); } };
  for (const e of others) if (counts(e)) occupy(e); say('steel and', others.length, 'entries of the other services');
  const out = [], places = [], lost = [], HOLES = Object.fromEntries(['orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'].map(d => [d, wells(d)]));

  // Below B every pipe keeps .06 between its outside and the plating, all along it: the hull draws
  // in downward, at the ends by half a metre in one storey.
  const atPlate = w => { for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i], n = Math.max(1, Math.ceil(len(a, b) / .1)); for (let j = 0; j <= n; j++) { const p = a.map((v, k) => v + (b[k] - v) * j / n); if (p[2] < deckZ('B', p[0]) - .05 && half(p[0], p[2]) - Math.abs(p[1]) - PIPE.size / 2 < .06) return 'the plating'; } } return null; };
  // What is wrong with a run: steel, another run, a doorway, a bend with no room.
  const wrong = e => {
    const w = work(e); if (w.bad.length) return w.bad[0]; const s = atPlate(w); if (s) return s; const h = hits(e, w)[0]; if (h) return `${h.steel} ${(h.deep * 1000).toFixed(0)} mm`;
    const kin = new Set([].concat(e.from ?? [])), tip = w.line[0];
    for (const b of [...bitsOf(w), ...flangeBits(w)]) for (const o of RUNS.near(b.lo, b.hi)) { if (kin.has(o.id) && gap(tip, tip, o).off < .12) { /* only the first leg, straight off the main: a later one beside it lies in it */ if ([b.a ?? b.o, b.b ?? b.o].every(q => len(q, tip) < .75 &&[0, 1, 2].filter(k => Math.abs(q[k] - tip[k]) > .1).length <= 1)) continue; } const c = depth(b, o); if (c) return `${o.id} ${(c.deep * 1000).toFixed(0)} mm at ${c.at.map(v => v.toFixed(2))}`; }
    for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i], lo = a.map((v, k) => Math.min(v, b[k]) - .1), hi = a.map((v, k) => Math.max(v, b[k]) + .1), t = T.near(lo, hi).find(t => gap(a, b, t).off < .04 && !/lamp|rail|bulb/.test(t.kind)); if (t) return `the thing ${t.kind}`; }
    if (through([e]).length) return 'a doorway'; return null;
  };
  const NOTE = 'No drawing of these pipes is known: the way is inferred.';
  const pipe = (id, what, from, path, more = {}) => ({id, sys: 'salt', what, from: [from], path: path.map(p => p.map(r4)), ...F, status: 'inferred', evidence: 'Hydrants on the fire main: Shipbuilder 1911, p. 254; Holms, Practical Shipbuilding, 1917', note: NOTE, laid: 'fire', ...more});
  const lay = e => { out.push(e); byId.set(e.id, e); occupy(e); return e; };

  // --- a way under one deck ----------------------------------------------------------------
  // The space over deck d, under deck o: cells of .1, levels H under the top of o. Steps go along or
  // across the ship, or up and down between the levels, and a turn takes two steps.
  const H = [.17, .27, .37, .47, .57], G = .1;
  function way(o, starts, goals, {span = 9, cross = 40} = {}) {
    // starts: [{p, id, dir}], goals: [{x, y, cost, ref}]
    const X = [...starts.map(s => s.p[0]), ...goals.map(g => g.x)], x0 = Math.min(...X) - 1.5, x1 = Math.max(...X) + 1.5, nx = Math.ceil((x1 - x0) / G) + 1, y0 = -14.4, ny = 289, nh = H.length, N = nx * ny * nh; if (!goals.length || !starts.length) return null;
    const blocked = new Uint8Array(N), top = Float64Array.from({length: nx}, (_, i) => deckZ(o, x0 + i * G));
    const stamp = (b, r) => { const i0 = Math.max(0, Math.floor((b.lo[0] - r - x0) / G)), i1 = Math.min(nx - 1, Math.ceil((b.hi[0] + r - x0) / G)), j0 = Math.max(0, Math.floor((b.lo[1] - r - y0) / G)), j1 = Math.min(ny - 1, Math.ceil((b.hi[1] + r - y0) / G)); for (let i = i0; i <= i1; i++) for (let h = 0; h < nh; h++) { const z = top[i] - H[h]; if (z < b.lo[2] - r || z > b.hi[2] + r) continue; for (let j = j0; j <= j1; j++) { const c = (i * ny + j) * nh + h; if (blocked[c]) continue; const p = [x0 + i * G, y0 + j * G, z]; if (gap(p, p, b).off < r) blocked[c] = 1; } } };
    const lo = [x0, y0, Math.min(...top) - .75], hi = [x1, 14.4, Math.max(...top)];
    for (const b of STEEL.near(lo, hi)) stamp(b, .058); for (const b of RUNS.near(lo, hi)) if (!starts.some(s => s.id === b.id)) stamp(b, .085); else stamp(b, .078); for (const b of T.near(lo, hi)) if (!/glow|side-light/.test(b.kind)) stamp(b, .055); // the box round a leaning side light is far larger than the light: `wrong` looks at the line itself
    const holes = [...HOLES[o] ?? []]; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = x0 + i * G, y = y0 + j * G; const hole = holes.some(c => inside(c, x, y)); for (let h = 0; h < nh; h++) if (hole || Math.abs(y) > half(x, top[i] - H[h]) - .11) blocked[(i * ny + j) * nh + h] = 1; }
    const goal = new Map(); for (const g of goals) { const i = Math.round((g.x - x0) / G), j = Math.round((g.y - y0) / G); for (let h = 0; h < nh; h++) { const c = (i * ny + j) * nh + h, was = goal.get(c); if (!was || was.cost > g.cost) goal.set(c, g); } }
    const D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], dist = new Float64Array(N * 6).fill(Infinity), prev = new Int32Array(N * 6).fill(-1), heap = [], push = (v, s) => { heap.push([v, s]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[i][0] <= heap[k][0]) break; [heap[i], heap[k]] = [heap[k], heap[i]]; i = k; } } return t; };
    // `slide`: a start on a main may stand anywhere along it (x), a goal at a wall anywhere along the wall (0: x, 1: y), so
    // a straight shot does not fail for the few centimetres the squares are out.
    const from = new Map(); for (const s of starts) { const i = Math.round((s.p[0] - x0) / G), j = Math.round((s.p[1] - y0) / G); if (i < 0 || i >= nx || j < 0 || j >= ny) continue; for (const k of s.dirs) { const h0 = s.h ?? 0; let c = -1; for (let m = 2; m <= (s.side ? 6 : 2); m++) { const q = ((i + D[k][0] * m) * ny + j + D[k][1] * m) * nh + h0; if (q >= 0 && q < N && !blocked[q]) { c = q; break; } } /* from a riser at the side the first step may be longer, where the side slopes; `wrong` looks at it */ if (c < 0) continue; const n = c * 6 + k; if (dist[n] > (s.cost ?? 0)) { dist[n] = s.cost ?? 0; from.set(n, s); push(dist[n], n); } } }
    let end = -1, g = null; const best = {v: Infinity};
    while (heap.length) { const [v, s] = pop(); if (v > dist[s] + 1e-9) continue; if (v >= best.v || v > cross) break; const c = Math.floor(s / 6), k = s % 6, q = goal.get(c); if (q && k < 4 && v + q.cost < best.v && !(q.no?.has?.(k))) { best.v = v + q.cost; end = s; g = q; }
      const h = c % nh, ij = (c - h) / nh, j = ij % ny, i = (ij - j) / ny;
      for (let m = 0; m < 6; m++) { if ((m ^ 1) === k) continue; const n = m === k ? 1 : 2, a = i + D[m][0] * n, b = j + D[m][1] * n, l = h + D[m][2] * n; if (a < 1 || a >= nx - 1 || b < 1 || b >= ny - 1 || l < 0 || l >= nh) continue; const e = (a * ny + b) * nh + l; if (blocked[e] || n > 1 && blocked[((i + D[m][0]) * ny + j + D[m][1]) * nh + h + D[m][2]]) continue; const w = v + G * n * (h ? 1.5 : 1) + (m === k ? 0 : .8), t = e * 6 + m; if (w < dist[t] - 1e-9) { dist[t] = w; prev[t] = s; push(w, t); } } }
    if (end < 0) { const seen = new Set(); let far = 0; for (let n = 0; n < dist.length; n++) if (dist[n] < Infinity) { seen.add(Math.floor(n / 6)); far = Math.max(far, dist[n]); } way.why = `${from.size} starts open, ${seen.size} squares, up to ${far.toFixed(0)} m, ${[...goal.keys()].filter(c => !blocked[c]).length} of ${goal.size} goals open${from.size ? '' : '; before the first: ' + [...new Set(starts.slice(0, 5).flatMap(s => { const k = D[s.dirs[0]], q = [s.p[0] + k[0] * .2, s.p[1] + k[1] * .2, s.p[2]], l = q.map(v => v - .1), u = q.map(v => v + .1); return [...STEEL.near(l, u), ...RUNS.near(l, u), ...T.near(l, u)].filter(b => gap(q, q, b).off < .09).map(b => b.id ?? b.kind ?? b.name ?? 'steel').concat(Math.abs(q[1]) > half(q[0], q[2]) - .11 ? ['the shell'] : [], holes.some(c => inside(c, q[0], q[1])) ? ['an opening of the deck'] : []); }))].join(', ')}`; return null; } const cells = []; let s = end; while (s >= 0) { cells.push(s); if (prev[s] < 0) break; s = prev[s]; } let S = from.get(s); cells.reverse();
    // Corners only, at the exact places of the start and the goal.
    const pts = cells.map(s => { const c = Math.floor(s / 6), h = c % nh, ij = (c - h) / nh; return {i: Math.floor(ij / ny), j: ij % ny, h, k: s % 6}; }), P = pts.map(q => [x0 + q.i * G, y0 + q.j * G, H[q.h]]), snap = (list, x, y) => { const [a, b] = [list[0][0], list[0][1]]; for (const q of list) { if (Math.abs(q[0] - a) < 1e-6) q[0] = x; else break; } for (const q of list) { if (Math.abs(q[1] - b) < 1e-6) q[1] = y; else break; } };
    const back = [...P].reverse(); snap(back, g.x, g.y); if (S.slide) S = {...S, p: [P[0][0], S.p[1], S.p[2]]}; else if (g.slide !== undefined && P.every(q => Math.abs(q[g.slide] - P[0][g.slide]) < 1e-6)) { const v = [g.x, g.y]; v[g.slide] = S.p[g.slide]; g = {...g, x: v[0], y: v[1]}; } snap(P, ...(Math.abs(S.p[0] - P[0][0]) < .06 ? [S.p[0], P[0][1]] : [P[0][0], S.p[1]])); if (P.length > 1 && (Math.abs(P.at(-1)[0] - g.x) > 1e-6 || Math.abs(P.at(-1)[1] - g.y) > 1e-6)) return null;
    const line = [], z = q => [q[0], q[1], deckZ(o, q[0]) - q[2]]; P.forEach((q, i) => { if (!i || i === P.length - 1 || pts[i].k !== pts[i + 1].k) line.push(z(q)); });
    return {line, goal: g, start: S, cost: best.v};
  }
  // From a level run: up from its top to the first level, by a tee.
  const alongMain = (id, o, x, reach = 7) => { const e = byId.get(id), w = W.get(id) ?? work(e), res = []; for (let q = Math.ceil((x - reach) * 10) / 10; q <= x + reach; q += .1) for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i]; if (Math.abs(b[1] - a[1]) > .01 || Math.abs(b[2] - a[2]) > .2 || (a[0] - q) * (b[0] - q) > 0 || Math.abs(b[0] - a[0]) < .3) continue; const t = (q - a[0]) / (b[0] - a[0]), p = [q, a[1], a[2] + (b[2] - a[2]) * t]; if (Math.min(Math.abs(q - w.line[0][0]), Math.abs(q - w.line.at(-1)[0])) < .3) continue; const h = deckZ(o, q) - p[2]; if (h < .3 || h > .75) continue; res.push({p, id, slide: true, h: 0, dirs: [2, 3], cost: Math.abs(q - x) * .02}); break; } return res; };
  const tee = s => [s.p, [s.p[0], s.p[1], deckZ('D', s.p[0]) - H[0]]];
  const mains = (x, k) => k > 0 && x > 104 ? ['salt/fire/port'] : k > 0 ? ['salt/fire/port', 'salt/fire/m5', 'salt/fire/m4'] : ['salt/fire/m5', 'salt/fire/m4'];

  // --- the ship's side ------------------------------------------------------------------------
  // Where a riser stands in the hollow between two frames, by the height.
  // The outside of the pipe is .125 from the plating, as runs-links.mjs has it for all water pipes, and inside the depth of the frames, .254.
  const OFF = .165, HOUSE = 13.84 /* the plating stands at 13.78: the pipe .10 off, behind the furniture */, sideY = (x, z) => half(x, z) - OFF;
  const lights = plan.ports, gates = Object.values(plan.gangways).flat().filter(g => g.x && g.w);
  const clearSide = (x, k, lo, hi) => !lights.some(p => Math.sign(p.y) === k && p.z + (p.h ?? 0) * 0 > lo - .4 && p.z < hi + .4 && Math.abs(p.x - x) < (p.w ?? .3) / 2 + .05 + .045) && !gates.some(g => Math.sign(g.y) === k && g.z > lo - 1 && g.z < hi + 1 && Math.abs(g.x - x) < g.w / 2 + .15);
  // A riser goes in storeys: the side lights of C stand over the bays that are blind on D, so few bays
  // are free all the way up. In each storey the pipe takes a free bay near the mark; from one to the
  // next it goes under the beams of the deck between. Storey: D (from D's deckhead, so the main) to C ...
  const TO = {D: 'C', C: 'B', B: 'A'};
  const foot = (x, d) => { const z = q => deckZ(q, x), yC = Math.min(sideY(x, z('C') - .5), sideY(x, z('B') - .4)); return d === 'D' ? Math.min(sideY(x, z('D') - .5), sideY(x, z('C') - .5)) : d === 'C' ? yC : d === 'B' ? (x < 61 || x > 195.5 ? Math.min(yC, sideY(x, z('B') + .6)) : HOUSE - OFF) : aHalf(x) - .125; };
  function storey(x, k, d, down = .17) { // from under deck d to `down` under the deck over it, where it stands in the line of the next storey
    const y0 = foot(x, d), y1 = foot(x, TO[d]), z0 = deckZ(d, x) - .17, l = deckZ(TO[d], x) - down, off = Math.abs(y1 - y0), P = [[x, k * y0, z0]];
    if (off < .003) return [...P, [x, k * y1, l]]; if (off < .20) return [...P, [x, k * y0, l - Math.max(.45, off * 4)], [x, k * y1, l]]; return [...P, [x, k * y0, l], [x, k * y1, l]];
  }
  function climb(id, k, x, floors, tail, more, {near = 1.5, spread = 2.4, far = 7} = {}) {
    const no = more.no, cols = {}; delete more.no;
    floors.forEach((d, i) => { const last = i === floors.length - 1, w = last ? near : spread, list = cols[d] = []; for (let u = -Math.round(w / .025); u <= Math.round(w / .025); u++) { const q = x + u * .025; if (!clearSide(q, k, deckZ(d, q) - .2, deckZ(TO[d], q))) { no('a side light on ' + d); continue; } const S = storey(q, k, d), P = last ? tail(q, S) : S; if (!P) { no('something at the valve'); continue; } const bad = wrong(pipe('t', 'riser', 'none', straight(P))); if (bad) { no(`${d}: ${bad}`); continue; } list.push(q); } });
    if (process.argv.includes('--say')) say(id, floors.map(d => `${d} ${cols[d].length}`).join(', ')); if (floors.some(d => !cols[d].length)) return null; const Y = (q, d) => k * foot(q, d), inn = k > 0 ? 3 : 2;
    const ban = [];
    for (let turn = 0; turn < 8; turn++) {
      const [d0, d1] = floors; let w = way('D', mains(x, k).flatMap(m => alongMain(m, 'D', x, far)).filter(s => !ban.some(b => len(b, s.p) < .25)), cols[d0].map(q => ({x: q, y: Y(q, d0), cost: Math.abs(q - x) * .2 + (!d1 || cols[d1].some(v => Math.abs(v - q) < .001) ? 0 : .8), no: new Set([0, 1])})), {cross: 60}); if (!w) { for (let v = 0; v < 90; v++) no('no way from the main'); return null; }
      let at = w.goal.x, P = [...tee(w.start), ...w.line]; const w0 = w, start = w.start.id, used = [[d0, at]]; let fine = true;
      for (let i = 0; i < floors.length; i++) {
        const d = floors[i], up = TO[d]; if (i === floors.length - 1) { P.push(...tail(at, storey(at, k, d)).slice(1)); break; }
        const next = cols[up]; if (next.some(q => Math.abs(q - at) < .001)) { P.push(...storey(at, k, d).slice(1)); continue; } // straight on
        const starts = [2, 3, 4].map(h => ({p: [at, Y(at, up), deckZ(up, at) - H[h]], id: 'self', h, dirs: [inn], cost: 0})); w = way(up, starts, next.map(q => ({x: q, y: Y(q, up), cost: Math.abs(q - x) * .2, no: new Set([0, 1])})), {cross: 20}); if (!w) { for (let v = 0; v < 90; v++) no(`no way over under ${up}, from ${at.toFixed(2)}`); fine = false; break; }
        P.push(...storey(at, k, d, H[w.start.h]).slice(1), ...w.line); at = w.goal.x; used.push([up, at]);
      }
      if (fine) { const e = pipe(id, 'riser', start, straight(P.filter((p, i, a) => !i || len(p, a[i - 1]) > .004)), more), bad = wrong(e); if (!bad) return e; for (let v = 0; v < 90; v++) no('whole: ' + bad); ban.push(w0.start.p); if (turn < 4) continue; }
      for (const [d, q] of used) { const rest = cols[d].filter(v => Math.abs(v - q) > .06); if (rest.length) cols[d] = rest; }
    }
    return null;
  }
  // The same downward, from under D to under E, and on to under F: any free bay from a to b, the nearest to x.
  function descend(id, k, [a, b], x, floors, no) {
    const UNDER = {E: 'D', F: 'E'}, y = (q, d) => Math.min(sideY(q, deckZ(UNDER[d], q) - .5), sideY(q, deckZ(d, q) + .5)), inn = k > 0 ? 3 : 2, cols = {};
    const leg = (q, d, down = .17) => { const i = floors.indexOf(d), y0 = k * y(q, d), y1 = floors[i + 1] ? k * y(q, floors[i + 1]) : k * Math.min(y(q, d), sideY(q, deckZ(d, q) - .2)) /* the foot under the last deck, where the hull is narrower */, P = [[q, y0, deckZ(UNDER[d], q) - .17]], l = deckZ(d, q) - down; return Math.abs(y1 - y0) < .003 ? [...P, [q, y0, l]] : [...P, [q, y0, deckZ(d, q) + .7], [q, y1, l]]; };
    for (const d of floors) { cols[d] = []; for (let q = a; q <= b; q += .05) { if (Math.abs(y(q, d)) < 1.5) continue; if (!clearSide(q, k, deckZ(d, q), deckZ(UNDER[d], q))) { no('a side light on ' + d); continue; } const bad = wrong(pipe('t', 'riser', 'none', leg(q, d))); if (bad) { no(`${d}: ${bad}`); continue; } cols[d].push(q); } }
    if (floors.some(d => !cols[d].length)) return null; const ban = [];
    for (let turn = 0; turn < 7; turn++) {
      const [d0, d1] = floors; let w = way('D', mains(x, k).flatMap(m => alongMain(m, 'D', x, (b - a) / 2 + 3)).filter(s => !ban.some(q => len(q, s.p) < .25)), cols[d0].map(q => ({x: q, y: k * y(q, d0), cost: Math.abs(q - x) * .15 + (!d1 || cols[d1].some(v => Math.abs(v - q) < .001) ? 0 : .8), no: new Set([0, 1])})), {cross: 60}); if (!w) { no('no way from the main'); return null; }
      const start = w.start, P = [...tee(start), ...w.line]; let at = w.goal.x;
      if (!d1) P.push(...leg(at, d0).slice(1)); else if (cols[d1].some(v => Math.abs(v - at) < .001)) P.push(...leg(at, d0).slice(1), ...leg(at, d1).slice(1));
      else { const y1 = k * y(at, d1), v = way(d0, [2, 3, 4].map(h => ({p: [at, y1, deckZ(d0, at) - H[h]], id: 'self', h, dirs: [inn], cost: 0})), cols[d1].filter(q => Math.abs(q - at) < 7).map(q => ({x: q, y: k * y(q, d1), cost: Math.abs(q - at) * .1, no: new Set([0, 1])})), {cross: 20}); if (!v) { no('no way over under ' + d0); const c = cols[d0].filter(q => Math.abs(q - at) > .6); if (!c.length) return null; cols[d0] = c; continue; } P.push(...leg(at, d0, H[v.start.h]).slice(1), ...v.line); at = v.goal.x; P.push(...leg(at, d1).slice(1)); }
      const e = pipe(id, 'riser', start.id, straight(P.filter((p, i, a) => !i || len(p, a[i - 1]) > .004))), bad = wrong(e); if (!bad) return e; no('whole: ' + bad); ban.push(start.p); if (turn > 2) cols[d0] = cols[d0].filter(q => Math.abs(q - w.goal.x) > .3).concat(cols[d0].slice(0, 1));
    }
    return null;
  }
  const straight = P => P.filter((p, i) => { if (!i || i === P.length - 1) return true; const a = P[i - 1].map((v, q) => p[q] - v), b = P[i + 1].map((v, q) => v - p[q]), c = hyp(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]); return c > 1e-4 * hyp(...a) * hyp(...b); });

  // --- weather decks ---------------------------------------------------------------------------
  const ups = [], count = {};
  const valve = (d, side, p, from, o) => { const n = count[d + side] = (count[d + side] ?? 0) + 1, id = `salt/hydrant/${d}-${side}-${n}`; const e = {id, sys: 'salt', what: 'valve', at: p.map(r4), from: [from], fails: [], deck: d, status: o.status, evidence: o.evidence, note: o.note, laid: 'fire'}; out.push(e); byId.set(id, e); places.push({id, deck: d, side, at: e.at, pipe: from, ...o.put}); return e; };
  const only = process.argv.includes('--only') ? new RegExp(process.argv[process.argv.indexOf('--only') + 1]) : null;
  // --more F,G: what is laid stays, and only what is still out of reach on these decks is tried.
  const more = process.argv.includes('--more') ? process.argv[process.argv.indexOf('--more') + 1].split(',') : null, was = more && JSON.parse(readFileSync(new URL('fire-gear.json', RUNS_AT), 'utf8'));
  // --sides, with --more F,G: the risers down the side go too, with all that hangs on them, and are laid anew.
  const sides = process.argv.includes('--sides'), onSide = id => /^salt\/(fire\/(low|to)-[FG]-|hydrant\/[FG]-)/.test(id); if (sides) was.places = was.places.filter(p => !onSide(p.id));
  if (more) {
    // --drop C-s-4,...: these go first, each with the pipe that serves it alone.
    const drop = new Set(process.argv.includes('--drop') ? process.argv[process.argv.indexOf('--drop') + 1].split(',').map(n => 'salt/hydrant/' + n) : []), gone = new Set([...drop, ...was.places.filter(p => drop.has(p.id) && /\/(to|poop|fore)-/.test(p.pipe)).map(p => p.pipe)]);
    was.places = was.places.filter(p => !drop.has(p.id));
    for (const e of JSON.parse(readFileSync(new URL('plumbing-fresh.json', RUNS_AT), 'utf8')).entries.filter(e => e.laid === 'fire' && !gone.has(e.id) && !(sides && onSide(e.id)))) { out.push(e); byId.set(e.id, e); if (e.path) occupy(e); const m = /^salt\/fire\/up-(A|boat|B)-([ps])-/.exec(e.id); if (m) ups.push({x: e.path.at(-1)[0], k: m[2] === 'p' ? 1 : -1, id: e.id, d: m[1]}); }
    for (const p of was.places) { places.push(p); const m = /^salt\/hydrant\/(\w+-\w)-(\d+)$/.exec(p.id), k = m[1].replace('-', ''); count[k] = Math.max(count[k] ?? 0, +m[2]); if (p.face) T.put({kind: 'fire-gear', ...boxOf([p.face[0] + Math.cos(p.turn) * ROOM.deep / 2, p.face[1] + Math.sin(p.turn) * ROOM.deep / 2, p.face[2] + (ROOM.lo + ROOM.hi) / 2], [[-Math.sin(p.turn), Math.cos(p.turn), 0], [Math.cos(p.turn), Math.sin(p.turn), 0], [0, 0, 1]], [ROOM.wide / 2, ROOM.deep / 2, (ROOM.hi - ROOM.lo) / 2])}); }
  }
  for (const q of WEATHER) {
    if (more && !(q.where && !places.some(p => p.where === q.where && p.side === q.side))) continue; // later than the rest: the wells
    if (only&&!only.test(`${q.d}-${q.side}-${Math.round(q.x)}`)) continue;
    const k = q.side === 'p' ? 1 : -1, name = `${q.d}-${q.side}-${Math.round(q.x)}`; let got = null; const whys = new Map(), no = w => { w = w.replace(/ at .*/, ''); whys.set(w, (whys.get(w) ?? 0) + 1); };
    // What is seen stays where it is seen, and the pipe under A goes over to the next free hollow; a mark of a plan may move by 1.5 m, the tenth of the distance to the next.
    const room = (x, y, z) => overlapping(boxOf([x, y, z + .17], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [.17, .10, .15]), T), stands = m => m && !/rail|deck-a\/post|boat-falls(?!.*spare)|rowing|collapsible@cover=false/.test(m.kind); // the falls hang over it, the boat rowing is the one afloat, and the open collapsible has her oars out as when she is afloat: where she lies the covered one stands for her
    const floors = q.d === 'C' ? ['D'] : q.d === 'B' ? ['D', 'C'] : ['D', 'C', 'B'], tail = (x, S) => {
      const z = q.where === 'fore well' ? deckZ('C', 205) + (x - 205) * .027 /* wellZ in ship/front.mjs */ : deckZ(q.d, x), P = [...S], [, y, l] = P.at(-1);
      if (q.d === 'C') { const v = [.35, .5, .65, .8].map(v => Math.abs(y) - v).find(v => !stands(room(x, k * v, z))); if (!v) return null; P.push([x, k * v, l], [x, k * v, z + .02]); return straight(P.filter((p, i, a) => !i || len(p, a[i - 1]) > .004)); }
      if (q.d === 'B') { P.push([x, y, z + .02]); if (stands(room(x, y, z))) return null; return P; }
      let t = x; if (q.seen) t = q.x; else if (q.d === 'boat') { const f = A_FRAMES.flatMap(a => [a + .15, a - .15]).filter(a => Math.abs(a - x) < .75).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0]; if (f !== undefined && Math.abs(f - x) > .16) t = f; else if (f !== undefined && Math.abs(f - x) < .001) t = x; } // by a post, where one is near
      const web = Array.from({length: 87}, (_, i) => frameX('86A') + i * .9144).concat(Array.from({length: 80}, (_, i) => 128.931 + i * .9144)).find(f => (f - x) * (f - t) < 0);
      if (q.seen && web !== undefined && x > 62) { // a beam lies between: under it in the corner of the room, then up and out through the plating
        const y1 = k * foot(x, 'B'), y2 = k * foot(t, 'B'), w = way('A', [2, 3, 4].map(h => ({p: [x, y1, deckZ('A', x) - H[h]], id: 'self', h, dirs: [k > 0 ? 3 : 2], cost: 0})), [{x: t, y: y2, cost: 0, no: new Set([0, 1])}], {cross: 12}); if (!w) return null; const ztop = deckZ('A', t) - .17, yA = k * (foot(t, 'A') - .026); // inboard of the slim down pipe by the post
        const Q = [S[0], [x, y1, deckZ('A', x) - H[w.start.h]], ...w.line, [t, y2, ztop], [t, yA, ztop], [t, yA, z + .60]]; return stands(room(t, yA, z + .58)) ? null : Q; }
      if (Math.abs(t - x) > .01) { if (Math.abs(t - x) < .16) return null; P.push([t, y, l]); }
      if (q.d === 'A') { P.push([t, y, z + .60]); if (stands(room(t, y, z + .58))) return null; return P; }
      const y0 = q.y ? Math.min(q.y, edgeHalf(t) - .3) : edgeHalf(t) - .32, v = [0, .15, .3, .45, .6, .8, 1, 1.2, 1.4].map(v => y0 - v).find(v => !stands(room(t, k * v, z))); if (!v) return null; P.push([t, y, z - .21], [t, k * v, z - .21], [t, k * v, z + .02]); return P; // clear of the davits, up to 1.4 m inboard of the mark
    };
    got = climb(`salt/fire/up-${name}`, k, q.x, floors, tail, {no, note: `${NOTE} ${q.d === 'boat' ? 'Under the boat deck as P3616 shows one: across from the edge between two beams, and up by an elbow to a flange.' : ''}`.trim()}, {near: q.seen ? 1 : 1.5});
    got ??= climb(`salt/fire/up-${name}`, k, q.x, floors, tail, {no, note: NOTE}, {near: q.seen ? 1.4 : 2.6, spread: 5.5, far: 14}); // no bay free so near: look farther
    const why = [...whys].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([a, n]) => `${n} ${a}`).join('; '); say(name, got ? got.path[0].map(v => +v.toFixed(2)).join() : 'none: ' + why); if (!got) { lost.push(`${name}: ${why}`); continue; }
    lay(got); ups.push({x: got.path.at(-1)[0], k, id: got.id, d: q.d}); valve(q.d, q.side, got.path.at(-1), got.id, {status: q.status, evidence: q.evidence, note: q.seen ? 'Seen. ' + P3616 : q.where ? `In the ${q.where}. The place is a guess, the form that of the other weather decks.` : 'On a pipe from below. ' + (q.d === 'A' ? 'Form after ' + P3616 : 'Form after the drawing on p. b084 of the same book'), put: {kind: 'deck', ...q.where && {where: q.where}, turn: q.d === 'boat' || q.d === 'B' ? (k > 0 ? -Math.PI / 2 : Math.PI / 2) : (k > 0 ? -Math.PI / 2 : Math.PI / 2)}});
  } say(places.length, 'on the weather decks', lost.length ? lost : '');

  // The poop: up at the side near 123A and aft along the bulwark, as the plan has it.
  for (const [side, k] of [['p', 1], ['s', -1]]) {
    if (places.some(p => p.where === 'poop' && p.side === side)) continue; let got = null; const evidence = BOOK('b078', '136.7A, with its pipe along the bulwark from 123A'), whys = new Map(), no = w => { w = w.replace(/ at .*/, ''); whys.set(w, (whys.get(w) ?? 0) + 1); };
    const tail = (x, S) => { const y = q => Math.min(half(q, deckZ('B', q) + .1), half(q, deckZ('B', q) + .4)) - .28, up = q => deckZ('B', q) + .16, P = [...S], yy = Math.abs(P.at(-1)[1]); P.push([x, k * yy, up(x)]); for (const q of [x - .4, 15, 12, 9, 6.5, k > 0 ? 4.9 : 5.3 /* to starboard a stanchion of the rail stands at the mark */]) P.push([q, k * Math.min(y(q), yy + (x - q) * .3), up(q)]); const e = P.at(-1); P.push([e[0], e[1], e[2] + .17]) /* an elbow up into the foot of the hydrant */; return P; };
    for (const far of [{}, {near: 2.4, spread: 4.5, far: 12}]) got ??= climb(`salt/fire/poop-${side}`, k, 18.6, ['D', 'C'], tail, {no, status: 'measured', evidence}, far); let why = [...whys].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([a, n]) => `${n} ${a}`).join('; ');
    if (!got) { lost.push(`poop ${side}: ${why}`); continue; } lay(got); valve('B', side, got.path.at(-1), got.id, {status: 'measured', evidence, note: 'On the poop, at the end of the pipe along the bulwark.', put: {kind: 'deck', turn: k > 0 ? -Math.PI / 2 : Math.PI / 2, where: 'poop'}});
  }
  // The forecastle: the main goes on forward under D, and two pipes rise from it.
  if (!places.some(p => p.where === 'forecastle')) { const evidence = [BOOK('b089', '115F, by the port arm of the breakwater'), BOOK('b089', '138.5F, amidships')], aim = [[232.0, 2.65], [247.95, .6]];
    const p = byId.get('salt/fire/port'); // it crosses the ship at x 214.1
    const starts = []; { const y0 = -6.7, y1 = 5.6; for (let y = Math.ceil(y0 * 10) / 10; y < y1; y += .1) starts.push({p: [214.1, y, 17.669], id: p.id, h: 0, dirs: [0], cost: 0}); }
    const goals = []; for (let y = -4; y <= 4; y += .1) goals.push({x: 243.0, y, cost: Math.abs(y - 1.5) * .3}); const laid = byId.get('salt/fire/fore'), w = laid ?? way('D', starts, goals, {cross: 120});
    if (!w) lost.push('the main forward of 214: no way'); else {
      const e = laid ?? pipe('salt/fire/fore', 'main', p.id, straight([w.start.p, ...w.line].filter((q, i, a) => !i || len(q, a[i - 1]) > .004)), {note: `${NOTE} The main led on to the forecastle.`}); if (!laid) { const bad = wrong(e); if (bad) lost.push(`salt/fire/fore: ${bad}`); lay(e); }
      aim.forEach(([x, y], i) => { let got = null, why = ''; const spotsAt = []; for (let a = -8; a <= 8; a++) for (let b = -8; b <= 8; b++) spotsAt.push([x + a * .1, y + b * .1, Math.abs(a) + Math.abs(b)]); spotsAt.sort((p, q) => p[2] - q[2]);
        for (const [u, v] of spotsAt) { if (['D', 'C', 'B'].some(d => HOLES[d].some(c => inside(c, u, v)))) continue; const col = [[u, v, deckZ('D', u) - .17], [u, v, floorAt('B', u) + .02] /* the forecastle lies higher than the plan has B */]; const w0 = wrong({...pipe('t', 'riser', e.id, col)}); if (w0) { why = w0; continue; } const s = alongMain(e.id, 'D', u, 6).map(s => ({...s, h: 0})), level = straightStarts(e, u); const w = way('D', [...s, ...level], [{x: u, y: v, cost: 0}]); if (!w) { why = 'no way'; continue; } const head = w.start.level ? [w.start.p] : tee(w.start), q = pipe(`salt/fire/fore-${i + 1}`, 'riser', e.id, straight([...head, ...w.line, col[1]].filter((p, i, a) => !i || len(p, a[i - 1]) > .004)), {evidence: evidence[i]}), bad = wrong(q); if (bad) { why = bad; continue; } got = q; break; }
        if (!got) { lost.push(`forecastle ${i + 1}: ${why}`); return; } lay(got); valve('B', i ? 'm' : 'p', got.path.at(-1), got.id, {status: 'measured', evidence: evidence[i], note: 'On the forecastle.', put: {kind: 'deck', turn: Math.PI, where: 'forecastle'}}); }); } }
  // Starts on a run that lies at the first level itself.
  function straightStarts(e, x) { const w = W.get(e.id), res = []; for (let q = Math.ceil((x - 6) * 10) / 10; q <= x + 6; q += .1) for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i]; if (Math.abs(b[1] - a[1]) > .01 || Math.abs(b[0] - a[0]) < .5 || (a[0] - q) * (b[0] - q) > 0) continue; const t = (q - a[0]) / (b[0] - a[0]), z = a[2] + (b[2] - a[2]) * t, h = deckZ('D', q) - z, n = H.findIndex(v => Math.abs(v - h) < .012); if (n < 0 || Math.min(Math.abs(q - a[0]), Math.abs(q - b[0])) < .2) continue; res.push({p: [q, a[1], z], id: e.id, h: n, dirs: [2, 3], level: true, slide: true, cost: Math.abs(q - x) * .02}); } return res; }
  say(places.length, 'with poop and forecastle', lost); if (process.argv.includes('--weather')) return; // to try the weather decks alone

  // --- indoors ------------------------------------------------------------------------------------
  // B and C from below, by a riser to the weather decks; D from the main right under it; E from the
  // main over it; F and G by risers down the side.
  const boxy = c => c === 'first' || c === 'second', lows = [], photo = new Set(rooms.filter(pictured).map(r => r.id));
  const body = (s, lo = ROOM.lo, hi = ROOM.hi) => { const z = deckZ(s.d, s.x), t = WALL.face + ROOM.deep / 2 + .005; return boxOf([s.x + s.n[0] * t, s.y + s.n[1] * t, z + (lo + hi) / 2], [[s.e[0], s.e[1], 0], [s.n[0], s.n[1], 0], [0, 0, 1]], [ROOM.wide / 2, ROOM.deep / 2, (hi - lo) / 2]); };
  const taps = d => { // where a branch for deck d may begin: {starts, o: the deck under which it runs}
    if (d === 'D' || d === 'E') return x => ({o: 'D', starts: ['salt/fire/m5', 'salt/fire/m4', 'salt/fire/port'].flatMap(m => alongMain(m, 'D', x, 10)).concat(byId.has('salt/fire/fore') ? straightStarts(byId.get('salt/fire/fore'), x) : [])});
    if (d === 'C' || d === 'B') { const o = d; return x => ({o, starts: ups.filter(u => Math.abs(u.x - x) < 18 &&!(d === 'B' && u.d === 'B')).flatMap(u => { const w = W.get(u.id), z = deckZ(o, u.x) - H[1]; const res = []; for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i]; if (a[2] < z - .12 && b[2] > z + .12 && Math.abs(a[0] - b[0]) < .02 && Math.abs(b[2] - a[2]) > .5) { const t = (z - a[2]) / (b[2] - a[2]), p = [a[0], a[1] + (b[1] - a[1]) * t, z]; res.push({p, id: u.id, h: 1, dirs: [u.k > 0 ? 3 : 2], cost: 0, side: true}); } } return res; })}); }
    const o = d === 'F' ? 'E' : 'F'; return x => ({o, starts: lows.filter(u => Math.abs(u.x - x) < 18 &&u.to.includes(d)).flatMap(u => H.map((down, h) => { const z = deckZ(o, u.x) - down, w = W.get(u.id); let p = null; for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i]; if (Math.max(a[2], b[2]) >= z - .001 && Math.min(a[2], b[2]) <= z + .001 && Math.abs(a[2] - b[2]) > .05) { const t = (z - a[2]) / (b[2] - a[2]); p = a.map((v, q) => v + (b[q] - v) * t); } } const end = w.line.at(-1), lead = !p && d === 'G' && end[2] > z + .16 && end[2] < z + .5 ? end : null; /* the riser ends higher: the branch goes on down from it */ if (lead) p = [end[0], end[1], z]; return p && {p, lead, id: u.id, h, dirs: u.inner ? [0, 1, 2, 3] : [u.k > 0 ? 3 : 2], cost: h * .2, side: true}; })).filter(Boolean)}); // at any height under the deck: brackets stand in the way at some
  };
  // Risers down the side for F and G, one a side in each watertight part, or each 24 m of it.
  // Those for G come first: they pass F and serve it too.
  if (more && !sides) for (const e of out) { const m = /^salt\/fire\/low-([FG])-(\w)-/.exec(e.id); if (m) lows.push({x: e.path.at(-1)[0], k: Math.sign(e.path.at(-1)[1]), id: e.id, to: m[1] === 'G' ? ['F', 'G'] : ['F'], ...m[2] === 'm' && {inner: true}}); }
  else for (const k of [1, -1]) for (const d of ['G', 'F']) { const B = [8, ...boundsOf(d), 228]; for (let i = 1; i < B.length; i++) { const a = B[i - 1], b = B[i]; if (b - a < 4 || !wanted(d).some(r => r.mid[0] > a && r.mid[0] < b && r.mid[1] * k > -1)) continue; if (d === 'F' && lows.some(l => l.k === k && l.x > a && l.x < b)) continue;
    const n = Math.max(1, Math.round((b - a) / 24)); for (let j = 0; j < n; j++) { const mid = a + (b - a) * (j + .5) / n; const whys = new Map(), no = w => { w = w.replace(/ at .*/, ''); whys.set(w, (whys.get(w) ?? 0) + 1); }, l = (b - a) / n / 2 - .5, name = `low-${d}-${k > 0 ? 'p' : 's'}-${Math.round(mid)}`, got = descend(`salt/fire/${name}`, k, [mid - l, mid + l], mid, d === 'G' ? ['E', 'F'] : ['E'], no);
      const why = [...whys].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([a, n]) => `${n} ${a}`).join('; '); say(name, got ? got.path.at(-1).map(v => +v.toFixed(2)).join() : 'none: ' + why); if (!got) { lost.push(`${name}: ${why}`); continue; } lay(got); lows.push({x: got.path.at(-1)[0], k, id: got.id, to: d === 'G' ? ['F', 'G'] : ['F']}); } } }
  // Right forward every bay of the side has its light: there one pipe goes down the wall of a passage on E.
  if (byId.has('salt/fire/fore') && !lows.some(l => l.x > 229)) {
    const fore = byId.get('salt/fire/fore'), whys = new Map(); let got = null;
    for (const s of spots('E').filter(s => s.x > 229.5 && s.x < 246 && !overlapping(boxOf([s.x + s.n[0] * .12, s.y + s.n[1] * .12, deckZ('E', s.x) + 1.1], [[...s.e, 0], [...s.n, 0], [0, 0, 1]], [.08, .06, 1]), T)).sort((a, b) => Math.abs(a.x - 236) - Math.abs(b.x - 236)).filter((_, i) => i % 3 === 0)) {
      const u = s.x + s.n[0] * (WALL.face + OUT), v = s.y + s.n[1] * (WALL.face + OUT), foot = [u, v, deckZ('E', u) - .17], bad = wrong(pipe('t', 'riser', 'none', [[u, v, deckZ('D', u) - .17], foot])); if (bad) { whys.set(bad, 1); continue; }
      const w = way('D', [...alongMain(fore.id, 'D', u, 7), ...straightStarts(fore, u)], [{x: u, y: v, cost: 0, slide: Math.abs(s.n[0]) < .01 ? 0 : 1}], {cross: 40}); if (!w) { whys.set('no way', 1); continue; }
      const e = pipe('salt/fire/low-F-m-236', 'riser', fore.id, straight([...w.start.level ? [w.start.p] : tee(w.start), ...w.line, [w.goal.x, w.goal.y, foot[2]]].filter((p, i, a) => !i || len(p, a[i - 1]) > .004))), no = wrong(e); if (no) { whys.set(no, 1); continue; } got = e; break; }
    if (got) { lay(got); lows.push({x: got.path.at(-1)[0], k: got.path.at(-1)[1] > 0 ? 1 : -1, id: got.id, to: ['F'], inner: true}); for (let i = lost.length - 1; i >= 0; i--) if (/^low-[FG]-[ps]-239/.test(lost[i])) lost.splice(i, 1); } else lost.push(`low-F-m-236: ${[...whys.keys()].slice(0, 5).join('; ')}`);
  }
  say(lows.length, 'risers down the side',lost.filter(l => l.startsWith('low')));

  const tally = {...was?.tally};
  for (const d of more ?? ['B', 'C', 'D', 'E', 'F', 'G']) {
    const need = wanted(d).filter(r => !(d === 'E' && false)), covered = new Set(), known = places.filter(p => p.deck === d && !p.where), S = spots(d).filter(s => !photo.has(s.way) && !overlapping(body(s), T) && !overlapping(body(s), STEEL) && !overlapping(body(s), RUNS)), tap = taps(d);
    // The one of the E passage stays where the sale list has it.
    if (d === 'E') { const p = byId.get('salt/hydrant/passage')?.at; if (p) known.push({at: p}); }
    const reach = (x, y, r) => hyp(x - r.mid[0], y - r.mid[1]) < REACH && partOf(d, x, y) === partOf(d, ...r.mid); for (const r of need) if (known.some(p => reach(p.at[0], p.at[1], r))) covered.add(r.id);
    // --also <room>,...: rooms fire-reach.mjs finds too far through the doors, though near as the crow flies. They get one within 8 m.
    const also = process.argv.includes('--also') ? process.argv[process.argv.indexOf('--also') + 1].split(',') : []; for (const id of also) covered.delete(id);
    let list = S.map(s => ({...s, serves: need.filter(r => reach(s.x, s.y, r) && (!also.includes(r.id) || hyp(s.x - r.mid[0], s.y - r.mid[1]) < 8)).map(r => r.id)})), tries = 0; const no = new Map(); let made = places.filter(p => p.deck === d && !p.where && p.face).length;
    while (list.length && tries++ < 900) {
      let best = null; for (const s of list) { const g = s.serves.filter(r => !covered.has(r)).length; if (!g) continue; const near = known.length ? Math.min(...known.map(p => hyp(p.at[0] - s.x, p.at[1] - s.y))) : 99; s.g = g - (near < 9 ? 20 : 0) - Math.abs(Math.abs(s.x - 129.4) / 19.4 % 1 - .5) * .5; if (g && (!best || s.g > best.g)) best = s; } if (!best || best.g < -15) break;
      // The best and its neighbours along that wall are tried together: the way decides.
      const group = list.filter(s => hyp(s.x - best.x, s.y - best.y) < 3 && s.g > best.g - 3 && s.serves.some(r => !covered.has(r))); const {o, starts} = tap(best.x), foot = ['D', 'C', 'B'].includes(d);
      const goals = group.map(s => ({x: s.x + s.n[0] * (WALL.face + OUT) - s.e[0] * ASIDE, y: s.y + s.n[1] * (WALL.face + OUT) - s.e[1] * ASIDE, slide: Math.abs(s.n[0]) < .01 ? 0 : Math.abs(s.n[1]) < .01 ? 1 : undefined, cost: (best.g - s.g) * .7 + .1, ref: s})).filter(g => !HOLES[o].some(c => inside(c, g.x, g.y))); let done = null, why = 'no riser near';
      for (let turn = 0; turn < 7 && goals.length && starts.length; turn++) {
        const w = way(o, starts.map(s => s.id.startsWith('salt/fire/') ? s : s), goals, {cross: 65}); if (!w) { why = `no way to ${best.x.toFixed(0)},${best.y.toFixed(0)} from ${starts.map(s => s.p.slice(0, 2).map(v => v.toFixed(1)).join()).join(' ')}: ${way.why}`; break; } const s = w.goal.ref, z = deckZ(d, w.goal.x), head = w.start.lead ? [w.start.lead, w.start.p] : w.start.side || w.start.level ? [w.start.p] : tee(w.start), P =straight([...head, ...w.line, [w.goal.x, w.goal.y, z + (foot ? UP - .10 : UP + .10)]].filter((p, i, a) => !i || len(p, a[i - 1]) > .004)), e = pipe(`salt/fire/to-${d}-${Math.round(s.x)}${s.y > 0 ? 'p' : 's'}${made + 1}`, 'branch', w.start.id, P), bad = wrong(e); if (!bad) { done = {s, e}; break; } why = bad; goals.splice(0, goals.length, ...goals.filter(g => hyp(g.x - w.goal.x, g.y - w.goal.y) > .25)); }
      if (!done) { no.set(best, why); const drop = new Set(group); list = list.filter(s => !drop.has(s)); continue; }
      const {s, e} = done, tip = e.path.at(-1), mid = [0, 1].map(i => tip[i] - s.n[i] * OUT + s.e[i] * ASIDE); lay(e); made++; const side = s.y > 0 ? 'p' : 's', c = s.cls; valve(d, side, e.path.at(-1), e.id, {status: 'inferred', evidence: `Sale of Olympic, 1935: canvas hoses with brass nozzles in the passages of every deck, B to G${boxy(c) ? '; Shipbuilder 1907, Mauretania: in the first and second class in boxes, painted red inside' : '; Shipbuilder 1907, Mauretania: in the third class the valves stood open, without boxes'}`, note: 'Place by rule: on a wall of a passage, clear of its doors, no room farther than ' + REACH + ' m.', put: {kind: boxy(c) ? 'box' : 'open', turn: r4(Math.atan2(s.n[1], s.n[0])), face: [r4(mid[0]), r4(mid[1]), r4(deckZ(d, mid[0]))], cls: c, room: s.room, foot}}); known.push({at: e.path.at(-1)}); T.put({kind: 'fire-gear', ...body(s)}); for (const r of s.serves) covered.add(r); list = list.filter(q => hyp(q.x - s.x, q.y - s.y) > 1.2);
    }
    const left = need.filter(r => !covered.has(r.id)); tally[d] = {made, spots: S.length, rooms: need.length, unreached: left.length}; say(d, JSON.stringify(tally[d]), [...no.values()].slice(0, 6), left.slice(0, 14).map(r => `${r.id} ${r.mid.map(v => v.toFixed(0))}`));
  }
  // --- extinguishers and buckets ----------------------------------------------------------------
  // Only where the sale of Olympic, 1935, has them, by deck and place; whether they hung there in 1912 is
  // not known. Those of the first-class staircase (lots 216, 3582, 3590, 3600) are left out: the
  // photographs of that staircase in 1911 show its walls without them. Each hangs on a free length of wall.
  const gear = [], SIZE = {'extinguisher-cone': [.26, .25, .90, 1.74], 'fire-bucket': [.33, .31, 1.05, 1.56]};
  const hang = (kind, d, from, n, step, o) => { const [w, deep, lo, hi] = SIZE[kind], box = s => boxOf([s.x + s.n[0] * (WALL.face + deep / 2 + .005), s.y + s.n[1] * (WALL.face + deep / 2 + .005), deckZ(d, s.x) + (lo + hi) / 2], [[...s.e, 0], [...s.n, 0], [0, 0, 1]], [w / 2, deep / 2, (hi - lo) / 2]), got = [];
    for (const s of from) { if (got.length >= n) break; if (got.some(g => hyp(g.x - s.x, g.y - s.y) < step)) continue; const b = box(s); if (overlapping(b, T) || overlapping(b, STEEL) || overlapping(b, RUNS)) continue; got.push(s); T.put({kind: 'fire-gear', ...b}); gear.push({id: `${kind}-${d}-${gear.length + 1}`, kind, deck: d, room: s.room, at: [s.x + s.n[0] * WALL.face, s.y + s.n[1] * WALL.face, deckZ(d, s.x)].map(r4), turn: r4(Math.atan2(s.n[1], s.n[0])), status: 'sister', ...o}); } if (got.length < n) lost.push(`${kind} on ${d}: ${got.length} of ${n}`); };
  const inward = id => { const R = roomOf(id); return R.walls.flatMap(w => { const e = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], n = [-e[1], e[0]], l = []; for (let s = .5; s < w.length - .5; s += .1) if (!w.open.some(([a, b]) => b > s - .3 && a < s + .3) && !w.openings.some(o => o.b > s - .4 && o.a < s + .4)) l.push({d: R.d, x: w.p[0] + e[0] * s, y: w.p[1] + e[1] * s, n, e, room: id}); return l; }); };
  const E = spots('E').filter(s => s.x > 104 && s.x < 200 && s.y > 4.6 && s.y < 7.5 && Math.abs(s.n[0]) < .1), near = (list, x) => [...list].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
  for (const x of [118, 132, 146, 160, 174, 188]) hang('extinguisher-cone', 'E', near(E, x), 1, 1, {evidence: 'Sale of Olympic, 1935, lot 2710: six chemical extinguishers in the working passage on E', note: 'Places inferred, in equal steps; whether of 1912 is not known.'});
  for (const x of [125, 181]) hang('fire-bucket', 'E', near(E, x), 3, .38, {evidence: 'Sale of Olympic, 1935, lot 2218: six painted fire buckets on E', note: 'Places inferred, two groups of three; whether of 1912 is not known.'});
  { const C = spots('C').filter(s => s.x < 9 && s.n[0] < -.9); hang('fire-bucket', 'C', C.sort((a, b) => Math.abs(a.y) - Math.abs(b.y)), 12, .38, {evidence: 'Sale of Olympic, 1935, lot 1513: twelve fire buckets near the steering gear', note: 'Wall and spacing inferred; whether of 1912 is not known.'}); }
  for (const id of ['c-second-entrance', 'c-second-aft']) if (!photo.has(id)) hang('extinguisher-cone', 'C', inward(id), 2, 1.2, {evidence: 'Sale of Olympic, 1935, lots 3616 and 3619: two extinguishers on brackets at each second-class staircase', note: 'Deck and wall inferred; whether of 1912 is not known.'}); say(gear.length, 'extinguishers and buckets');
  // Holes, where each goes through a deck or a bulkhead.
  for (const e of out) if (e.path) { const h = passes(work(e)).filter(c => !c.open).map(c => ({what: c.name, at: c.p.map(r4), by: 'flanged piece', d: r4(e.size * 1.35)})); if (h.length) e.through = h; }
  const by = {}; for (const p of places) by[p.deck] = (by[p.deck] ?? 0) + 1; say(by, places.length, 'hydrants;', out.filter(e => e.path).reduce((s, e) => s + W.get(e.id).length, 0).toFixed(0), 'm of pipe'); for (const l of lost) console.log('  lost', l);
  if (dry) { writeFileSync(new URL('../../out/fire-gear/dry.json', import.meta.url), JSON.stringify({out, places, gear, tally, lost}, null, 1)); return; }
  put({out, places, gear, tally, lost});
  // Into the list: what was laid by the old rule and by an earlier run goes. Every other entry stays as it is.
  function put({out, places, gear, tally, lost}) { const now = JSON.parse(readFileSync(LIST, 'utf8')); now.entries = [...now.entries.filter(e => !mine(e) && !/^salt\/end\/salt\/fire\/(low-|fore$|port$)/.test(e.id)), ...tidy(out)]; places = follow(places, out);
  const rows = a => '[\n' + a.map(e => JSON.stringify(e)).join(',\n') + '\n]'; writeFileSync(LIST, '{\n' + Object.entries(now).map(([k, v]) => JSON.stringify(k) + ': ' + (k === 'entries' ? rows(v) : JSON.stringify(v))).join(',\n') + '\n}\n');
  writeFileSync(new URL('fire-gear.json', RUNS_AT), JSON.stringify({who: 'fire-gear', note: 'Places of the hydrants, written by crew/tools/fire-gear-runs.mjs; drawn by ship/trades/fire-gear.mjs.', tally, lost, places, gear}, null, 1) + '\n'); say('written'); }
}
