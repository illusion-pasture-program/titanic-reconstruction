// The aligned plans of the whole ship, as questions a module can ask.
//
//   deckZ('D', x, y)   walking surface of a deck
//   roomOf(id)         name, purpose, ring (anticlockwise, so the room is on
//                      the LEFT of travel), floor(x), height, walls
//   walls of a room    [{p, q, length, openings: [{a, b, lo, hi, type}], open: [[a, b]]}]
//                      distances run from p to q; `open` stretches have no wall
//   itemsIn(id)        furniture marked on the plan inside a room
//   frameX('22F')      station of a frame of the hull
import {readFileSync} from 'node:fs';
import {fit, CRANKED} from './side.mjs';
import {inner} from './promenade-windows.mjs';
import {cafePlaces} from './cafe-places.mjs';
import {betweenFrames, middlesFor} from './port-frames.mjs';
import {photographed, giveWay} from './port-partitions.mjs';
import {batten} from './fair.mjs';
import {coaling, clearShoots} from './coaling.mjs';
import {oval, AFT_BAYS, BAY_STEPS} from './lobby.mjs';
import {saloon, social} from './third-class.mjs';
import {turkishPlan} from './turkish-plan.mjs';
import {markHinges, moveDoors} from './first-doors.mjs';
import {standardDoors} from './door-breadths.mjs';
import {waysPlan} from './ways-plan.mjs';
import {roomDoors} from './room-doors.mjs';
import {crewFore} from './crew-fore-plan.mjs';

export const plan = JSON.parse(readFileSync(new URL('../data/ship.json', import.meta.url), 'utf8'));
// The openings of the side on A and B stand as photographs of Titanic show them.
// What the partitions of the plan would not let into its place is told here.
export const SIDE_LEFT = fit(plan, plan.houses.B.walls);
inner(plan.houses.B.walls);
cafePlaces(plan.houses.B);
// What stood in the corner a partition of B now slants into goes forward with its foot,
// .05 to .21, all of it alike, so that a bed keeps its distance from the washstand.
for (const i of plan.houses.B.items) {
  const c = Math.abs(i.y) > 12.2 && CRANKED.find(c => c.y * i.y > 0 && (i.x - c.x) * Math.sign(c.to - c.x) > 0 && Math.abs(i.x - c.x) < 1.4);
  if (c) i.x = Math.round((i.x + c.to - c.x) * 1e4) / 1e4;
}
// The small side lights of D abaft x 112 and forward of 205. The plan had them from a small
// drawing, up to .3 too high forward, with pairs only from 83 and none from 90 to 98. Read
// one by one on her port side, laid flat (crew/tools/shell-lights.py): H1559 and st0395 aft,
// H1569 from 58 to 133 and from 206, H1560 and H1561 forward. x is the frame space, `over`
// the height over deck C, along one fair line. The pairs keep the height they have amidships
// (over deck D). Starboard has no photograph as near: it repeats port, and is inferred.
// `coal`: at 82.75 H1569 shows one larger dark opening with white below it, by the galley's
// coal and ashes; that it is a large light is inferred.
export const D_SIDE = {
  evidence: {aft: 'H1559 and st0395, Titanic, port', pairs: 'H1569, Titanic, port', forward: 'H1569, H1560 and H1561, Titanic, port'},
  aft: [2.40, 4.46, 5.83, 7.88, 9.26, 10.63, 12.88, 14.40, 15.16, 17.45, 18.97, 20.50, 22.06, 23.74, 25.41, 27.09, 28.80, 29.72, 31.55, 33.38, 35.20, 37.03, 37.95, 39.78, 41.61, 43.43, 46.18, 48.01, 48.92, 50.75, 51.66, 53.49, 56.24, 58.06, 58.98, 60.81, 61.72, 63.55],
  mid: [65.38, 67.21, 69.04],
  pairs: [70.87, 71.78, 74.52, 77.27, 79.10, 85.50, 87.33, 88.24, 90.98, 92.81, 94.64, 96.47, 98.30, 100.13, 101.96, 103.78, 105.61, 107.44, 109.27, 111.10],
  coal: 82.75,
  forward: [206.20, 208.03, 209.86, 211.68, 213.51, 215.34, 217.06, 218.73, 220.41, 222.09, 224.60, 226.28, 228.68, 230.96, 232.37, 233.74, 235.80, 237.86, 239.92, 241.97, 244.03, 245.97, 247.80],
  over: {aft: [[2, -.66], [4.5, -.76], [7.5, -.85], [10, -.91], [14, -.98], [19, -1.05], [25, -1.14], [32, -1.22], [40, -1.27], [46, -1.31], [52, -1.36], [58, -1.39], [64, -1.4], [69.5, -1.44]], forward: [[206, -1.42], [213, -1.44], [218, -1.42], [222, -1.37], [226, -1.31], [231, -1.23], [236, -1.12], [240, -1.02], [244, -.88], [248, -.75]]},
};
if (plan.ports) {
  const at = (d, x) => { const t = plan.strips[d].flatMap(s => s.at), i = Math.min(t.length - 1, Math.max(1, t.findIndex(p => p[0] >= x))), [a, b] = [t[i - 1], t[i]]; return a[2] + (b[2] - a[2]) * (x - a[0]) / (b[0] - a[0]); };
  const L = D_SIDE, rows = ['D aft', 'D upper', 'D lower', 'D forward'], like = Object.fromEntries(rows.map(r => [r, plan.ports.find(p => p.row === r)])), aft = batten(L.over.aft.map(p => [...p, .03])), fore = batten(L.over.forward.map(p => [...p, .03]));
  const beside = plan.ports.filter(p => rows.includes(p.row)); plan.ports = plan.ports.filter(p => !beside.includes(p));
  const put = (row, x, z, evidence, more = {}) => { for (const side of [1, -1]) { const near = beside.filter(p => p.side === side).reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a), name = `${row.replace(' ', '-')}-${side > 0 ? 'p' : 's'}${x.toFixed(2)}`, {u, v, bay, fraction, ...base} = like[row]; plan.ports.push({...base, id: name, path: `D/sidelight ${name}`, x, y: near.y, z, h: z - at('D', x), side, mirrored: side < 0, extrapolated: false, shell: true, status: side > 0 ? 'photograph' : 'inferred', evidence: side > 0 ? evidence : evidence + ', taken over from port', ...more}); } };
  for (const x of L.aft) put('D aft', x, at('C', x) + aft(x), L.evidence.aft);
  for (const x of L.mid) put('D upper', x, at('C', x) + aft(x), L.evidence.aft);
  for (const x of L.pairs) for (const row of ['D upper', 'D lower']) put(row, x, at('D', x) + like[row].h, L.evidence.pairs);
  put('D upper', L.coal, at('C', L.coal) - 1.08, L.evidence.pairs + ': an opening; what closed it is inferred', {kind: 'oval', w: .432, b: .559, rx: .216, rz: .279, status: 'inferred'});
  for (const x of L.forward) put('D forward', x, at('C', x) + fore(x), L.evidence.forward);
}
// The side lights of E, F and G. The deck plan had them from small drawings, and port as a
// mirror of starboard; she differed (51 lights of E abaft x 97 to port, ours 37). Each side
// now has its own table from its own photographs, on frame spaces: crew/runs/shell-ports.json,
// written by crew/tools/shell-ports-table.mjs. `over` is the height over the line these rows
// had in the plan, read against the lights of D in the same pictures, where camera and form
// are wrong alike: shell-port, h1712, shell-bow, shell-quarter and after-quay, good to .05.
// shell-side alone has starboard F .1 to .15 lower at 130 to 175; it stands close under the
// side, where a breadth wrong by .1 does that, so the distant ones are followed.
export const SIDE_EFG = {
  ...JSON.parse(readFileSync(new URL('../crew/runs/shell-ports.json', import.meta.url), 'utf8')),
  over: {
    E: [[0, 0], [30, .02], [60, .03], [130, .02], [165, 0], [185, .03], [200, .10], [215, .12], [230, .13], [240, .18], [250, .22]],
    F: [[0, .15], [10, .12], [20, .07], [30, .08], [42, .16], [55, .12], [75, .10], [95, .08], [110, .10], [150, .09], [165, .08], [180, .15], [200, .20], [215, .18], [230, .16], [250, .16]],
    G: [[0, .25], [10, .20], [15, .11], [25, .06], [44, .06], [200, .01], [215, .06], [250, .06]],
  },
};
if (plan.ports) {
  const on = (P, x) => { const i = Math.min(P.length - 1, Math.max(1, P.findIndex(p => p[0] >= x))), [a, b] = [P[i - 1], P[i]]; return a[1] + (b[1] - a[1]) * Math.min(1.5, Math.max(-.5, (x - a[0]) / (b[0] - a[0]))); };
  for (const d of ['E', 'F', 'G']) {
    const was = plan.ports.filter(p => p.d === d), deck = plan.strips[d].flatMap(s => s.at).map(p => [p[0], p[2]]), row = was.filter(p => p.side < 0 && p.kind !== 'box').sort((a, b) => a.x - b.x).map(p => [p.x, p.z]), wide = was.filter(p => p.side < 0).sort((a, b) => a.x - b.x).map(p => [p.x, Math.abs(p.y)]);
    plan.ports = plan.ports.filter(p => p.d !== d);
    for (const [name, side] of [['port', 1], ['starboard', -1]]) for (const {x, kind = 'round', status, evidence, sets} of SIDE_EFG.rows[name][d]) {
      const near = was.filter(p => p.side === side && p.kind === kind).reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a), z = on(row, x) + on(SIDE_EFG.over[d], x), {u, v, bay, fraction, source, comparison, read, ...base} = near, id = `${d}-${side > 0 ? 'p' : 's'}${x.toFixed(2)}`;
      plan.ports.push({...base, row: d, id, path: `${d}/sidelight ${id}`, x, y: side * on(wide, x), z, h: z - on(deck, x), side, mirrored: false, extrapolated: false, shell: true, status, evidence: [...sets, evidence].filter(Boolean).join(', ')});
    }
  }
}
photographed(plan); // lights of C stand again where the photograph has them
betweenFrames(plan); // no side light breaks a row of rivets
giveWay(plan); // the same for the side lights of C to F
export const DECKS = ['tankTop', 'lowerOrlop', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'];
const lerp = (a, b, t) => a + (b - a) * t;

// Station of a frame by its number on the builders' drawings: '22F', '30A'.
// There is no frame 0 and the spacing closes up towards the ends, so ask here
// and never work it out.
const FRAMES = JSON.parse(readFileSync(new URL('./frames.json', import.meta.url), 'utf8')).x;
export const frameX = name => { const x = FRAMES[name]; if (x === undefined) throw new Error(`No frame ${name}: they run 1A to 149A and 1F to 157F`); return x; };

// Between two bulkheads forward of midships F and G lie lower than elsewhere.
// The builders' sheet of frame offsets for yard numbers 400 and 401 gives the
// middle deck as 8 ft 6 in under the upper deck "except between frames 22 + 60
// forward, where it is dropped down to 10'-0"", and the lower deck as 8 ft
// under the middle one except there, "where it is 7'-6"". So F is 1 ft 6 in
// lower and G 1 ft. Titanic's profile (NARA 5722336) and Plate III of The
// Shipbuilder both draw the step: F falls at the line of bulkhead G where it
// stands on F, a frame aft of the line below, and rises again at bulkhead E.
// The aligned plans were read without it, so it is put in here, before anyone
// asks for a height. Side lights keep their line: both profiles run them
// straight through.
const FT = .3048, G22 = 149.047, G21 = 148.207, E60 = 183.794;
export const DROP = {F: {a: G21, b: E60, by: 1.5 * FT}, G: {a: G22, b: E60, by: FT}};
const E3 = v => +v.toFixed(4), falls = (d, x) => x > DROP[d].a && x < DROP[d].b ? DROP[d].by : 0;
for (const d of ['F', 'G']) {
  const {a, b, by} = DROP[d], [whole] = plan.strips[d], i = whole.at.findIndex(p => p[0] > a), j = whole.at.findIndex(p => p[0] > b);
  const on = (k, x) => { const p = whole.at[k - 1], q = whole.at[k], t = (x - p[0]) / (q[0] - p[0]); return [x, ...[1, 2, 3].map(n => E3(p[n] + (q[n] - p[n]) * t))]; }, low = p => [p[0], p[1], E3(p[2] - by), E3(p[3] - by)];
  const A = on(i, a), B = on(j, b), clear = l => l.filter((p, n) => !n || p[0] - l[n - 1][0] > 1e-3);
  plan.strips[d] = [{...whole, name: whole.name + ', aft', b: a, at: clear([...whole.at.slice(0, i), A]), step: true},
    {...whole, name: whole.name + ', dropped', a, b, at: clear([A, ...whole.at.slice(i, j), B]).map(low), step: true},
    {...whole, name: whole.name + ', forward', a: b, at: clear([B, ...whole.at.slice(j)]), step: true}];
  // What stands on these decks.
  for (const i of plan.houses[d].items) if (Number.isFinite(i.z)) i.z = E3(i.z - falls(d, i.x));
}
for (const b of plan.bulkheads) {
  const f = falls('F', b.a[0]), g = falls('G', b.a[0]), at = b.a[0];
  // On F: the foot, and the lintel over a door, go with the deck. The foot of
  // G stands on the low side of its step. Below: the head meets the deck above.
  if (b.d === 'F') { const k = Math.abs(at - G21) < .01 ? DROP.F.by : f; b.z0 = E3(b.z0 - k); b.z1 = E3(b.z1 - k); }
  if (b.d === 'G') { b.z0 = E3(b.z0 - g); b.z1 = E3(b.z1 - g); b.h0 = E3(b.h0 - f); b.h1 = E3(b.h1 - f); }
  if (b.d === 'tankTop' && b.h0 > 8.3) { b.h0 = E3(b.h0 - g); b.h1 = E3(b.h1 - g); }
}
for (const r of plan.runs) if (r.c) {
  const x = p => p[0], first = r.c.flights[0], last = r.c.flights.at(-1), lo = DROP[r.from] ? falls(r.from, x(first.start)) : 0, hi = DROP[r.to] ? falls(r.to, x(last.finish)) : 0; if (!lo && !hi) continue;
  const {bottom, top} = r.c, to = z => E3(z - lo - (hi - lo) * (z - bottom) / (top - bottom));
  for (const f of r.c.flights) { f.lo = to(f.lo); f.hi = to(f.hi); for (const t of f.treads) t.z = to(t.z); }
  r.c.bottom = to(bottom); r.c.top = to(top);
}
for (const p of new Set([plan.baths.pool, ...plan.cuts.filter(c => c.kind === 'pool')])) { const k = falls('F', p.x); p.rim = p.rim.map(z => E3(z - k)); p.line = E3(p.line - k); p.bottom = E3(p.bottom - k); }
for (const k of plan.machinery.bunkers) { const g = falls('G', k.x + k.sign * .1) || falls('G', k.x); if (!g) continue; for (const p of k.face) if (Math.abs(p[2] - k.h) < .01) p[2] = E3(p[2] - g); k.h = E3(k.h - g); }

// Levels of the plates in the machinery spaces, metres above the keel, and the
// watertight doors that stand on them. The levels are scaled from Plates VI to
// VIII of The Shipbuilder 1911 (Olympic) to about .04; the round feet over the
// tank top are a reading of them. Plate VI draws the steps down from the engine
// room at K, Plate VII those at L, and Plate VI the plate line running level
// through J. That H to D and M are level too is by likeness.
export const FLOORS = {stokehold: 2.362, turbineAft: 2.362, turbineForward: 2.819, engine: 3.429,
  turbineStep: {x: [69.48, 70.25], z: 2.59}, status: 'sister', ship: 'Olympic', evidence: 'The Shipbuilder 1911, Plates VI, VII and VIII; Figs 51 and 53'};
for (const t of plan.machinery.throats) t.floor = FLOORS.stokehold;
const SILLS = {M: {base: FLOORS.turbineAft, y: -3.62}, L: {base: FLOORS.engine}, K: {base: FLOORS.engine, y: -2.57}};
for (const w of plan.machinery.doors) {
  const to = SILLS[w.ref] ?? ('JHGFED'.includes(w.ref) ? {base: FLOORS.stokehold} : null); if (!to) continue;
  const was = {...w}, near = b => b.d === 'tankTop' && b.a[0] === b.b[0] && Math.abs(b.a[0] - w.x) < .01, edge = v => k => Math.abs(k - v) < .02;
  Object.assign(w, to, {source: w.source + '; sill from ' + FLOORS.evidence});
  // The plating is cut round the door: a piece each side, a lintel and, where
  // the sill stands over the foot, a piece under it.
  const lo = edge(was.y - was.width / 2), hi = edge(was.y + was.width / 2), foot = was.ref === 'K' || was.ref === 'L' || was.ref === 'M';
  for (const b of plan.bulkheads.filter(near)) {
    if (foot && b.z0 < 2 && b.h0 > 6) b.z0 = b.z1 = 1.6;
    if (!foot && b.z0 === 2.3) b.z0 = b.z1 = w.base;
    if (Math.abs(b.z0 - (was.base + was.height)) < .01) b.z0 = b.z1 = E3(w.base + w.height);
    for (const p of [b.a, b.b]) p[1] = lo(p[1]) ? E3(w.y - w.width / 2) : hi(p[1]) ? E3(w.y + w.width / 2) : p[1];
    if (foot && Math.abs(b.z0 - (w.base + w.height)) < .01) plan.bulkheads.push({...b, a: [...b.a], b: [...b.b], z0: 1.6, z1: 1.6, h0: w.base, h1: w.base});
  }
}

// The firemen's passage. A tunnel "made thoroughly watertight throughout its
// length", closed at its after end by the vertical doors of bulkhead D (British
// report, accommodation), and led through bulkhead C without a door: the report
// gives those doors to D to O alone. Titanic's profile (NARA 5722336) draws its
// head 2.38 to 2.57 over the tank top, 2.54 at C and forward of it, with cargo
// above. At its fore end the shaft of the two spiral stairs goes up to G with no
// platform on the way, which is also what the plans of the orlops on Plate V
// show. So at C the plating stands round the passage and whole above it: water
// passes along the passage, never between the passage and the holds.
export const PASSAGE = {half: 1.35, head: 4.14, shaft: {a: 229.673, b: 231.343, half: 2.66}, status: 'measured', evidence: 'NARA 5722336, profile; British report, accommodation; Shipbuilder 1911 Plate V for the plan'};
for (const b of [...plan.bulkheads]) if (b.d === 'tankTop' && /^(Bulkhead|Sill) C$/.test(b.id)) {
  if (b.id === 'Sill C') { plan.bulkheads.splice(plan.bulkheads.indexOf(b), 1); continue; }
  for (const p of [b.a, b.b]) if (Math.abs(Math.abs(p[1]) - .6) < .01) p[1] = Math.sign(p[1]) * PASSAGE.half;
  // Not named after the bulkhead: the flood takes every opening of a bulkhead
  // to have a door that shuts, and there was none here.
  if (b.z0 > 3) Object.assign(b, {id: 'Over the passage, C', z0: PASSAGE.head, z1: PASSAGE.head});
}
plan.strips.lowerOrlop = plan.strips.lowerOrlop.filter(t => t.name !== 'Stair platform');
{
  const {a, b, half: h} = PASSAGE.shaft;
  plan.cuts = plan.cuts.filter(c => !(/^engineer bow stairs/.test(c.name) && ['orlop', 'lowerOrlop'].includes(c.deck)));
  plan.cuts.push({deck: 'orlop', name: 'firemen’s stair shaft', kind: 'stairs', a, b, lo: -h, hi: h, outline: [[a, -h], [b, -h], [b, h], [a, h]], margin: 3});
}

// Round holes in the bulkheads where the shafts pass, a little wider than the
// shaft. A stuffing box on the bulkhead closes each: no water passes. For that
// reason they are holes in what is drawn and not in `bulkheads`, which the flood
// takes for tight walls. Lines and stations of the shafts from the plans; size
// and gland inferred. The wing shafts are still outside the ship at O.
export const PIERCED = plan.machinery.drive.glands.filter(w => !w.v.s || w.x > 30).map(w => ({x: w.x, y: w.y, z: w.z, r: w.v.radius * 1.3, what: w.v.id, closes: 'stuffing box', passes: false, status: 'inferred'}));
// The two main steam pipes, as MAINS in rooms/machinery-boilers.mjs has them:
// station, height and size over the lagging. The plating meets the pipe, and a
// flange on it closes the hole.
for (const [x, y, z, wide] of [[102.413, 2.57, 9.62, .66], [113.386, 3.71, 8.02, .66], [131.674, 4.51, 7.84, .61], [149.047, 4.51, 7.84, .54], [166.421, 4.51, 7.84, .45], [183.794, 4.51, 7.84, .33]])
  for (const side of [1, -1]) PIERCED.push({x, y: side * y, z, r: wide / 2 - .01, what: 'Main steam pipe', closes: 'flange', passes: false, status: 'inferred'});
// The exhaust of the two main engines to the turbine goes through bulkhead L: the runs
// steam/exhaust-port-aft and -stbd-aft of crew/runs/machinery.json, 1.65 over the lagging.
for (const side of [1, -1]) PIERCED.push({x: 81.382, y: side * 2.4686, z: 10.2019, r: 1.65 / 2 - .01, what: 'Exhaust to the turbine', closes: 'flange', passes: false, status: 'inferred'});
// Aft of bulkhead J they rise through G. Plate VI draws no beams of G over the
// cross bunkers there, only a hatched cover that rises with the pipe. The deck
// is opened round the pipe as far as the casing, where it is open already.
// The auxiliary pipes rise in the same way. This is no watertight deck: water
// passes, within the one compartment.
for (const [name, end, near] of [['main', 112.6, [[2.93, 3.69], [3.24, 4]]], ['auxiliary', 113.2, [[5.38, 5.82], [5.38, 5.82]]]]) for (const side of [1, -1]) {
  const [[p, q], [r, s]] = near, ys = [p, q, r, s].map(y => side * y), outline = [[109.738, p], [end, r], [end, s], [109.738, q]].map(([x, y]) => [x, side * y]); if (side < 0) outline.reverse();
  plan.cuts.push({deck: 'G', name: `${name} steam pipe ${side > 0 ? 'port' : 'starboard'}`, kind: 'pipe', a: 109.738, b: end, lo: Math.min(...ys), hi: Math.max(...ys), outline, margin: 3});
}
// The well of the after grand staircase in deck A. The plan data had the square of
// deck B there. NARA 5722336, sheet A, bows it aft to x 87.88: that is its depth.
// Its form is a round bow between two shoulders, radius 3.155, as Fig. 83 of The
// Shipbuilder, the photograph of Olympic's and the drawing of Titanic's reception
// show it (stairs-bow-plan.png); sheet A and Plate III only sketch the corners.
{
  const c = plan.cuts.find(c => c.deck === 'A' && c.name === 'aftGrand'), brow = [[87.88, 0], [87.895, .305], [87.939, .608], [88.012, .904], [88.114, 1.192], [88.243, 1.469], [88.398, 1.732], [88.578, 1.979], [88.781, 2.208], [89.005, 2.415], [89.249, 2.6], [89.313, 2.644], [89.375, 2.686], [89.434, 2.727], [89.49, 2.77], [89.543, 2.815], [89.593, 2.866], [89.639, 2.923], [89.677, 2.988], [89.708, 3.059], [89.745, 3.167]];
  Object.assign(c, {a: brow[0][0], brow, outline: [...brow.map(([x, y]) => [x, y && -y]), [c.b, -3.167], [c.b, 3.167], ...brow.slice(1).reverse()]});
}
// The two chain pipes, from the windlass to the locker (cargo.mjs draws them). Their mouth on
// the forecastle is NARA 5722336. On D and E they stand where Plate IV of The Shipbuilder draws
// them: each side one long casing with two tubes and a web between, not at the same slant to
// port and to starboard. [after tube, forward tube] at the floor, read to about .07. E lies .09
// further forward than read, so that the after tube clears the beam over bulkhead A; its after
// tube to port is hidden by the lettering and set by the length of the casing on D. The cable
// goes down the after tube, which bends least from the mouth: by 12 degrees at D to port, by 5
// to starboard. What the forward tube was for is not recorded; it ends under C.
export const CHAIN = {
  r: .25, bore: .21, mouth: [243.736, 1.572], evidence: 'The Shipbuilder 1911, Plate IV, decks D and E (Olympic and Titanic); mouth NARA 5722336',
  C: {1: [[244.441, 1.672], [245.170, 1.482]], [-1]: [[244.385, -1.647], [245.131, -1.214]]},
  D: {1: [[245.130, 1.770], [245.859, 1.580]], [-1]: [[245.020, -1.720], [245.766, -1.287]]},
  E: {1: [[245.420, 1.430], [246.145, 1.241]], [-1]: [[245.410, -1.740], [246.170, -1.300]]},
  foot: {1: [[245.456, 1.388], [246.181, 1.199]], [-1]: [[245.459, -1.742], [246.219, -1.302]]}, low: 16.18, // the ends in the locker
};
// The axis of the after (0) or forward (1) tube, from under C or from the mouth `top` down into the locker.
export const chainAxis = (side, tube = 0, top = null) => { const at = d => { const [x, y] = CHAIN[d][side][tube]; return [x, y, deckZ(d, x)]; }; return [top ?? at('C'), at('D'), at('E'), [...CHAIN.foot[side][tube], CHAIN.low]]; };
// The outline of a casing round two points, or of one tube, `r` from their middle.
export const chainRing = ([p, q], r = CHAIN.r) => { const t = q ? Math.atan2(q[1] - p[1], q[0] - p[0]) : 0, arc = (c, a) => Array.from({length: 9}, (_, i) => [c[0] + r * Math.cos(a + i * Math.PI / 8), c[1] + r * Math.sin(a + i * Math.PI / 8)]); return q ? [...arc(p, t + Math.PI / 2), ...arc(q, t - Math.PI / 2)] : [...arc(p, 0).slice(0, 8), ...arc(p, Math.PI).slice(0, 8)]; };
// Through C goes the after tube alone, through D and E the casing. Each fills its hole: riveted
// to the deck, open only at its ends. Through F the cable hangs free in an open hole, so water
// passes there. All within the one compartment forward of bulkhead A. G is not opened.
for (const [deck, of, r] of [['C', s => [CHAIN.C[s][0]], .28], ['D', s => CHAIN.D[s], .28], ['E', s => CHAIN.E[s], .26], ['F', s => [CHAIN.foot[s][0]], .27]]) for (const side of [1, -1]) {
  const outline = chainRing(of(side), r), X = outline.map(p => p[0]), Y = outline.map(p => p[1]);
  plan.cuts.push({deck, name: `chain pipe ${side > 0 ? 'port' : 'starboard'}`, kind: 'pipe', a: Math.min(...X), b: Math.max(...X), lo: Math.min(...Y), hi: Math.max(...Y), outline, margin: 3});
}

// The carpenter's door on E. Plate IV draws it in his short wall towards the lobby,
// and one door only for the quartermasters; the plan data inferred it between the two
// rooms (board #1090).
{
  const E = plan.houses.E.walls, id = 'e-carpenter-and-joiner-quarters', was = E.find(w => w.opening?.start === 10.203 && w.shared?.includes(id)), wall = E.find(w => w.room === id && !w.opening && w.p[1] === 10.065 && w.q[1] === 10.065), y = 10.065, [a, b] = [191, 191.6];
  delete was.opening;
  E.splice(E.indexOf(wall), 1, {...wall, q: [a, y]}, {...wall, p: [a, y], q: [b, y], opening: {type: 'door', start: a, end: b, sill: 0, height: 2.02, status: 'symbol'}}, {...wall, p: [b, y]});
}

// Openings at the bow (board #1536). `hawse`: the mouth of the hawse pipe in the
// shell, an oval in side view, longer than the plan has it as st0188 and st0343 show
// (cargo.mjs says how). In the forecastle deck: the upper end of that pipe, the chain
// pipe, and the well of the centre anchor (NARA 5722336, B deck). Each is cut a little
// wider than what fills it and stays under its casting, so nothing shows between.
// None is in `cuts`: they lie 9 m over the water and lead into closed pipes.
{
  const oval = (x, y, a, b, n = 40) => Array.from({length: n}, (_, i) => [x + a * Math.cos(i * 2 * Math.PI / n), y + b * Math.sin(i * 2 * Math.PI / n)]), well = plan.moorings.items.find(t => t.kind === 'reserve anchor').ring;
  // The hole lies under the lip, between bore and rim of HAWSE in cargo.mjs, and leans with them.
  plan.bow = {hawse: oval(254.255, 20.94, .525, 1.065).map(([x, z]) => [x - .275 * (z - 20.94) / 1.065, z]), forecastle: [well, ...[1, -1].flatMap(k => [oval(253.552 - .02, k * 1.734, .42, .33, 24), oval(243.736, k * 1.572, .33, .33, 24)])]};
  // Two frames stand in the way of the pipe within, and stop under it: station, from and to which height (hawseRows
  // in cargo.mjs; the test in fresh-bow holds them to it). How the yard framed it round is not known.
  plan.bow.pipe = [[253.594, 21.68, 22.85], [254.204, 20.20, 22.60]];
  // The well as it can stand in iron (cargo): on the plan its after corners lie in the
  // hawse pipes by .15, so each corner is drawn in, past the pipe. All else as read.
  const edge = [[253.095, .638], [253.540, 1.242], [253.885, 1.600], [254.060, 1.927], [258.441, .302]]; // the third stands between the pipe (253.74, 1.84 at z 24.7) and the palm of the centre anchor
  plan.bow.well = [...edge.map(([x, y]) => [x, -y]), ...[...edge].reverse()];
  // The plate of deck B lies half a metre under the forecastle as laid. The well and
  // the four pipes go through it too (cargo, by leave of #1585), the pipes a little to
  // one side, since they lean. What closes the holes: the walls and floor of the well,
  // the hawse pipes, the chain pipes.
  const cut = (name, outline, deck = 'B') => { const X = outline.map(p => p[0]), Y = outline.map(p => p[1]); plan.cuts.push({deck, name, kind: 'pipe', a: Math.min(...X), b: Math.max(...X), lo: Math.min(...Y), hi: Math.max(...Y), outline, margin: 3}); };
  cut('well of the centre anchor', plan.bow.well.map(([x, y]) => [255.6 + (x - 255.6) * 1.008, y * 1.008]));
  // The cylinders of the two steering engines stand up through the poop into the two skylights
  // over them: 2.85 m of engine under 2.77 m of deck (Fig. 139; ship/steering/, board #3233).
  for (const i of plan.moorings.items) if (i.kind === 'skylight' && i.b < 6) { const [a, b, lo, hi] = [i.a + .022, i.b - .022, i.lo + .022, i.hi - .022]; cut('steering engine ' + (i.y > 0 ? 'port' : 'starboard'), [[a, lo], [b, lo], [b, hi], [a, hi]]); }
  // The spindles of cable holders and capstans go down to their engines on C in a casting, under box
  // or bed ring (ship/ground-tackle/). A spindle stands midway between two beams, on carlings, not in
  // one. The plan is not so exact that it says otherwise: it draws the two fore capstans .34 apart
  // along the ship, and its sheets of B and C differ by .1 to 1.1 for one spindle; Rau's picture of
  // Olympic allows .4 either way. So each goes to the middle of its bay (inferred); the holders and
  // the fore capstans aft, since forward of there the holder would meet the mouth of the chain pipe.
  for (const [was, is] of [[242.351, 242.019], [246.999, 246.629], [238.457, 238.589], [5.745, 5.874], [-2.475, -2.356]]) {
    const E = v => Math.round(v * 1000) / 1000;
    for (const i of plan.moorings.items) if (i.kind === 'windlass' && i.drum === was) i.drum = is; // the bed plate stays as drawn
      else if (i.kind === 'capstan' && i.x === was) { i.x = is; i.a = E(i.a + is - was); i.b = E(i.b + is - was); if (i.ring) i.ring = i.ring.map(([x, y]) => [E(x + is - was), y]); }
    for (const l of plan.moorings.lines) if (l.kind === 'chain' && l.p[0] === was) l.p[0] = is;
  }
  for (const i of plan.moorings.items) if (i.kind === 'capstan' || i.kind === 'windlass') cut('spindle ' + i.id, oval(i.drum ?? i.x, i.y, .185, .185, 20));
  for (const k of [1, -1]) { const side = k > 0 ? 'port' : 'starboard'; cut('hawse pipe ' + side,oval(253.57, k * 1.743, .285, .285, 24)); cut('hawse pipe ' + side, oval(253.797, k * 1.717, .52, .48, 32), 'C') /* C ran on across the pipe, and its lit ceiling showed in the mouth at night */; cut('chain pipe ' + side, oval(243.830, k * 1.559, .33, .315, 24)); }
}

// The two expansion joints, two lines .25 apart from the strength deck B up to the
// boat deck. Their places are Titanic's: Stuart shows both lines in the plating of A,
// at x 104.24 and 173.75, and frames 28A and 49F, named by a modern site, stand at
// 104.242 and 173.737. Plate III of The Shipbuilder, drawn for the class while Olympic
// was new, has them 1.5 and .9 further aft. The breadth is still Plate III's.
export const JOINTS = {at: [frameX('28A'), frameX('49F')], wide: .25, status: 'photograph', ship: 'Titanic', evidence: 'Stuart, 11 April 1912, in the plating of A; breadth from The Shipbuilder 1911, Plate III and p0210; Wilding, British inquiry q20922: down to the strength deck and no further'};

// What the plan of a deck rests on. The large sheet in the National Archives
// is of Titanic herself and ends at C deck. Below it the plans are the plates
// of The Shipbuilder, June 1911, drawn for the class while Olympic was new.
// White Star's own plan gives the first-class rooms of D and E, for place.
const ARCHIVES = {evidence: 'NARA 5722336', status: 'measured'}, PLATE = n => ({evidence: `The Shipbuilder 1911, Plate ${n}, class of 1911`, status: 'sister', ship: 'Olympic'});
export const sheetOf = (d, room) => ['boat', 'A', 'B', 'C'].includes(d) ? ARCHIVES : ['D', 'E'].includes(d) ? /^(SSHS-FIRST-1912|White Star Line)/.test(room?.source ?? '') && /^Plan/.test(room.status) ? {evidence: 'White Star Line, plan of the first-class rooms', status: 'measured'} : PLATE('IV') : PLATE('V');

// The lines of the hull, and the counter. The body plan has no section abaft the post.
// Until 23 December the round came from st0395 and Stuart alone; then five photographs of
// Titanic were solved together (st0113, st0395, H1558, st0158, H1568: crew/tools/stern-joint.py),
// their cameras held by marks away from the counter, with one counter for all of them. Edge of
// the white, bar on the knuckle and outline then lie within .02 to .05 m in each. What came out:
//   end   -9.249, length over all, holds: left free it comes to -9.4 +- .14
//   rings half breadths at the paint 4.5 at x -8, 6.8 at -6, 7.9 at -4: .3 wider than before.
//         NARA's plan of the poop is .4 to 1.9 wider still, and its corner would stand .4 to .6
//         outside the outline in st0113, st0395 and st0158: the photographs go before it
//   knuckle ends at -6.86 +- .13; NARA's profile has -6.87
// `rings`: [level in the fitted lines, end, fullness, swell]. Each level runs on from `join`
// in its own direction and closes to its end; swell draws the flank in or out between.
// `under`: the under side is a straight line in NARA's profile, from the knuckle to the head
// of the rudder. With it, one fullness of 2.3 to 2.8 carries every level through the body
// plan's own section at the post, which nobody had asked of it. Close by the rudder it runs
// level: the trunk is seen up to z 18.3 to 18.4 from port in st0113, st0395, H1568 and in
// st0039, all of them from below, and st0039 shows the broad flat round the hole.
export const ROUND = {join: 4, lift: .15, gone: 20, end: -9.249,
  rings: [[20.49, -6.86, 4.5, -1.13], [21, -7.42, 4.4, -1.1], [21.5, -7.97, 4.3, -1.05], [22, -8.52, 4.15, -.97], [22.4, -8.93, 4.05, -.9], [22.7, -9.14, 4, -.86], [23, -9.235, 3.85, -.65], [23.9, -9.249, 3.33, .08]],
  under: [[17.9, 0, 2.8, 0], [18.05, -.25, 2.8, 0], [18.2, -.6, 1.6, 0], [18.4, -1.8, 1.8, 0], [18.6, -2.4, 2.1, 0], [18.8, -2.84, 2.33, -.05], [19.2, -3.73, 2.6, -.15], [19.5, -4.39, 2.95, -.35], [19.8, -5.10, 3.3, -.55], [20.1, -5.90, 3.8, -.8], [20.49, -6.86, 4.5, -1.13]], from: [17.6, 18.3],
  status: 'photograph', evidence: 'st0113, st0395, H1558, st0158, H1568 (Titanic), solved together; NARA 5722336, profile, for the under side'};
// The sheer goes on rising abaft the post, where the plan of the poop had it level off: h1721#1,
// stern#18, h1558#3, after-quay#21 and the five together. Added to the height of deck B.
export const SHEER = [[-9.3, .30], [-6, .26], [-4, .22], [-2, .17], [0, .11], [2, .06], [4, .02], [6, 0]];
const step = (T, x) => { const i = T.findIndex(p => p[0] >= x); if (i < 0) return T.at(-1); if (!i) return T[0]; const [a, b] = [T[i - 1], T[i]], t = (x - a[0]) / (b[0] - a[0]); return a.map((v, k) => lerp(v, b[k], t)); };
for (const s of plan.strips.B) for (const p of s.at) if (p[0] < 6) { const up = step(SHEER, p[0])[1]; p[2] = E3(p[2] + up); p[3] = E3(p[3] + up); }
const easy = t => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
// The forefoot. The body plan gives no profile, and the fitted table cut the curve of the stem
// off from z 2.5 to 6, up to .65 too far aft; besides, its line of the keel shot up to 8.6 at
// x 256, so that the bottom was drawn with a corner there. Fore edge of the stem [z, x] in st0061
// and st0081 (shell-bow#4: 258.1 at 8.3, 257.8 at 6.9, 257.3 at 5.5, 256.9 at 4.6, 256.1 at 3.9,
// 254.6 at 3.2, 251.6 at 2.4), with st0139 (shell-port#15) and Olympic in st0043 (white-bow#18)
// beside it.
// Those single points still left a straight cut with a corner at z 3.5 and one at 8.5 (#2566). Now
// the edge is traced dot by dot in st0061, st0139 and st0043 (crew/tools/stem-edge.py, 136 places)
// and NARA's own profile of Titanic is read with its base line (31 places). One curve goes through
// all of them (crew/tools/stem-fair.py): the prints quarrelled only about where they lie as a
// whole, .03 to .2 along and .1 to .6 in height, which is their cameras; of the FORM all four agree
// within .016 to .044 rms. Over z 12 the stem stays. Its bend rises and falls once: nothing over
// z 9.5, .22 to the metre (4.5 m radius) at z 5, next to nothing under 3, where keel and stem run
// up from the flat at x 238.5 in a nearly straight line.
export const FOREFOOT = {stem: [[0, 238.515], [.25, 240.518], [.5, 242.316], [.75, 243.844], [1, 245.173], [1.25, 246.394], [1.5, 247.554], [1.75, 248.665], [2, 249.725], [2.25, 250.739], [2.5, 251.718], [2.75, 252.658], [3, 253.531], [3.25, 254.297], [3.5, 254.936], [3.75, 255.459], [4, 255.89], [4.25, 256.248], [4.5, 256.55], [4.75, 256.808], [5, 257.028], [5.25, 257.218], [5.5, 257.383], [5.75, 257.526], [6, 257.65], [6.25, 257.757], [6.5, 257.85], [6.75, 257.93], [7, 258], [7.25, 258.06], [7.5, 258.112], [7.75, 258.157], [8, 258.197], [8.25, 258.232], [8.5, 258.263], [8.75, 258.291], [9, 258.317], [9.25, 258.342], [9.5, 258.365], [9.75, 258.388], [10, 258.411], [10.25, 258.433], [10.5, 258.456], [10.75, 258.479], [11, 258.502], [11.25, 258.525], [11.5, 258.548], [11.75, 258.572], [12, 258.595]], run: 5, status: 'photograph', evidence: 'st0061, st0139 (Titanic), st0043 (Olympic), NARA 5722336, profile'};
// The curve itself, a cubic from point to point, so that nothing is drawn straight between the
// levels of the table: x of the fore edge at a height, and height of the keel at an x.
// It met the flat of the keel at x 238.5 with a corner of seven degrees, which the drawing beside
// st0061 showed. NARA's profile runs on in a curve under that height (its keel lies .25 lower), so
// the two are joined by an arc from 235.5 to 241.5, .1 m over the corner at the most.
export const RUN = {from: 235.5, to: 241.5};
export const foreCurve = z => z >= RUN.rise ? stemCurve(z) : RUN.from + (RUN.to - RUN.from) * Math.sqrt(Math.max(0, z) / RUN.rise);
const stemCurve = z => { const S = FOREFOOT.stem, d = S[1][0], n = S.length - 1, t = Math.min(n, Math.max(0, z / d)), i = Math.min(n - 1, Math.floor(t)), f = t - i, a = S[i][1], b = S[i + 1][1], u = (b - (i ? S[i - 1][1] : 2 * a - b)) / 2, v = ((i + 2 <= n ? S[i + 2][1] : 2 * b - a) - a) / 2; return a + f * (u + f * (3 * (b - a) - 2 * u - v + f * (2 * (a - b) + u + v))); };
{ let a = 0, b = 2; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (stemCurve(m) < RUN.to) a = m; else b = m; } RUN.rise = a; }
export const keelCurve = x => { let a = 0, b = 12; if (x <= RUN.from) return 0; if (x < RUN.to) return RUN.rise * ((x - RUN.from) / (RUN.to - RUN.from)) ** 2; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (foreCurve(m) < x) a = m; else b = m; } return a; };
{
  const T = plan.hull, bow = T.ends[1], was = [...T.fwd];
  for (const [z] of FOREFOOT.stem) {
    const x = foreCurve(z), i = Math.round(z / (T.z[1] - T.z[0])); if (Math.abs(T.z[i] - z) > 1e-6) continue; const more = x - was[i]; T.fwd[i] = x;
    // The level goes forward with its end, all of it at the stem and nothing `run` abaft it.
    const slid = (X, H) => { const d = X[1] - X[0], old = X.map((_, j) => H[j][i]), f = q => { if (q >= was[i]) return 0; const v = Math.min(X.length - 1.001, Math.max(0, (q - X[0]) / d)), n = Math.floor(v), [a, b] = [old[n], old[n + 1]]; return b < 1e-3 && a > .02 ? a * Math.sqrt((was[i] - q) / (was[i] - X[n])) : lerp(a, b, v - n); };
      X.forEach((q, j) => { if (q > x - FOREFOOT.run) H[j][i] = q >= x ? 0 : f(q - more * easy((q - x + FOREFOOT.run) / FOREFOOT.run)); }); };
    slid(T.x, T.half); slid(bow.x, bow.half);
  }
  // The keel rises where the stem does, and is the same curve.
  T.x.forEach((x, j) => { if (x >= RUN.from) T.keel[j] = Math.min(8.6, keelCurve(x)); });
}
// The fitted lines bent at some forty frames, by a centimetre or two at each, and ran
// straight between: plates cannot lie on that, and every frame, beam end and outer room
// takes its shape from here. So each level is drawn with a batten (fair.mjs) that stays
// within .02 of the table, .01 on the whole; toward the ends it goes over into the table,
// which is closed there by the rules below.
const FAIR = {from: 14, to: 244, over: 8};
{
  // Forward of 236 the lines are read from the finer table of the bow: one curve through both.
  const {x: xs, z: zs, half: t, ends} = plan.hull, bow = ends[1];
  zs.forEach((z, i) => {
    const P = [...xs.map((x, j) => [x, t[j][i]]).filter(([x]) => x <= 236), ...bow.x.map((x, j) => [x, bow.half[j][i]]).filter(([x]) => x > 236)].filter(([x, y]) => x >= FAIR.from && x <= FAIR.to && y > .3); if (P.length < 60) return;
    const f = batten(P.map(([x, y]) => [x, y, .01])), a = P[0][0], b = P.at(-1)[0];
    const mend = (X, T) => X.forEach((x, j) => { const w = Math.min((x - a) / FAIR.over, (b - x) / FAIR.over, 1); if (w > 0 && T[j][i] > .3) T[j][i] += (f(x) - T[j][i]) * w * w * (3 - 2 * w); });
    mend(xs, t); mend(bow.x, bow.half);
  });
}
const H = plan.hull, DZ = H.z[1] - H.z[0],row = (t, z) => { const v = Math.min(t.length - 1.001, Math.max(0, z / DZ)), i = Math.floor(v); return lerp(t[i], t[i + 1], v - i); };
// The knuckle falls forward with the paint line, as the bar on it does in all five
// photographs, within .03. In the fitted lines the bend lay level, at 20.49. Heights
// from 1.1 under it to 1.9 over it are moved along, so that plating, bar and net have
// one line. Forward of x 20, where the bar ends and the bend is hardly there, it goes
// back by x 34.
const KNUCKLE = [[-6.9, 20.77], [-4, 20.75], [-2, 20.70], [0, 20.61], [2, 20.49], [4, 20.36], [6, 20.23], [8, 20.12], [10, 20.05], [12, 19.98], [16, 19.88], [20, 19.77]];
export const knuckleAt = x => { const i = Math.max(1, KNUCKLE.findIndex(p => p[0] >= x)), [a, b] = x > 20 ? KNUCKLE.slice(-2) : [KNUCKLE[i - 1], KNUCKLE[i]]; return lerp(a[1], b[1], Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])))); };
const liftAt = x => x >= ROUND.gone ? 0 : ROUND.lift * easy((ROUND.gone - x) / (ROUND.gone - 2));
const lifted = (x, z) => {
  if (x >= 34 || z < 14 || z > 24) return z;
  const k = knuckleAt(x), drop = (20.49 + liftAt(x) - k) * (1 - easy((x - 20) / 14));
  return z - liftAt(x) * easy((z - 14) / 3.5) * (1 - easy((z - 22.3) / 1.35)) + drop * (1 - easy(Math.abs(z - k) / (z < k ? 1.1 : 1.9)));
};
// End, fullness and swell of a level abaft `join`.
// Under side of the sole piece, [x, z]: st0395 and st0113 for its depth, .4 under the opening. The
// keel of the fitted lines dips to .05 there and stood out below it as a wedge (white-stern#22).
export const SOLE_FOOT = [[.05, .82], [.5, .67], [1.2, .59], [3, .57], [4.2, .55]];
const ringAt = low => step(low < 20.49 ? ROUND.under : ROUND.rings, low);
export const aftEnd = z => { const low = lifted(-7, z), from = ROUND.under[0][0]; return low > from ? ringAt(low)[1] : low > 17 ? Math.max(0, row(H.aft, low)) : row(H.aft, low); }, foreEnd = z => z < 12 ? foreCurve(z) : row(H.fwd, z);
// The fitted lines alone. At the round of the stern and at the stem the width grows
// as a root of the distance from the end, not in proportion.
export function lines(x, z) {
  const a = row(H.aft, z), f = foreEnd(z);
  if (x <= a || x >= f) return 0;
  const near = x < -1 ? H.ends[0] : x > 236 ? H.ends[1] : null, xs = near ? near.x : H.x, t = near ? near.half : H.half, s = xs[1] - xs[0];
  const v = Math.min(xs.length - 1.001, Math.max(0, (x - xs[0]) / s)), i = Math.floor(v), p = row(t[i], z), q = row(t[i + 1], z);
  if (p < 1e-3 && q > .02 && xs[i + 1] > a) return q * Math.sqrt((x - a) / (xs[i + 1] - a));
  if (q < 1e-3 && p > .02 && xs[i] < f) return p * Math.sqrt((f - x) / (f - xs[i]));
  return lerp(p, q, v - i);
}
// A level closed to its end: from `join` aft it runs on in its own direction and draws
// in to the end, without a corner anywhere.
const closed = (x, low, e) => { const {join} = ROUND, [, , full, swell] = ringAt(low), y = lines(join, low), slope = (lines(join + 1.5, low) - y) / 1.5, u = (join - x) / (join - e); return Math.max(0, y + slope * (x - join) + 2 * swell * u * (1 - u)) * Math.sqrt(Math.max(0, 1 - u ** full)); };
// The flare ends at the paint line: the white strake of the forecastle stands nearly plumb on it.
// Its six forward lights lie at y 3.62, 4.68, 5.41, 6.27, 7.18 and 7.80 in st0043 (Olympic), +- .05,
// and do not lean, there or in Stuart; the fitted lines went on flaring and were .24 to .5 broader
// at that height. With .07 to the metre over the paint line all six come within .05, and the list
// the plan itself has for them within .12. `paint`: hull.mjs `colour`, which reads this file.
// It begins at x 229 and is whole at 239: at 222 to 234 st0139 and st0332 (Titanic) have the lights
// .1 to .2 further out than a plumb strake puts them, on the fitted lines or a little beyond.
export const PLUMB = {from: 229, over: 10, lean: .07, paint: [[200, 22.05], [205, 22.19], [215, 22.47], [225, 22.86], [240, 23.52], [250, 24.07], [256, 24.45], [260, 24.68]], status: 'photograph', ship: 'Olympic', evidence: 'st0043; Stuart for the upright form of the lights'};
export function plumb(x, z, f) {
  if (x <= PLUMB.from || z < 22) return f(x, z); const P = PLUMB.paint, i = Math.min(P.length - 1, Math.max(1, P.findIndex(p => p[0] >= x))), low = lerp(P[i - 1][1], P[i][1], (Math.min(x, 260) - P[i - 1][0]) / (P[i][0] - P[i - 1][0])), y = f(x, z);
  return z <= low || y <= 0 ? y : lerp(y, Math.min(y, f(x, low) + PLUMB.lean * (z - low)), easy((x - PLUMB.from) / PLUMB.over));
}
for (const s of plan.strips.B) for (const p of s.at) if (p[0] > PLUMB.from) p[1] = E3(Math.min(p[1], half(p[0], p[2])));
// Half breadth of the shell.
export function half(x, z) {
  if (x > PLUMB.from) return plumb(x, z, lines);
  if (x >= ROUND.join || z <= 17.2) return lines(x, lifted(x, z));
  const [lo, hi] = ROUND.from, low = lifted(x, z), w = easy((low - lo) / (hi - lo)), e = aftEnd(z); if (x < e || x === e && low > ROUND.under[0][0]) return 0;
  return w >= 1 ? closed(x, low, e) : w > 0 ? lerp(lines(x, low), closed(x, low, e), w) : lines(x, low);
}
// Side lights of C in the counter: sixteen a side, dark .38 across, .52 over the paint line
// at the end and .59 at x 20 (four prints, on the shell). st0395 shows them all to port. Those by the end, given by breadth, stand in
// pairs (left and right read apart in st0395, st0113, H1558 and H1568, mean taken). To
// starboard st0386 shows all thirteen forward of them, each within .3 of its fellow to port:
// both sides alike. In the five photographs solved together the nine from x 7.9 forward come,
// unasked, to the middle of a frame space, within .2. `abaft`: here no frames stand square to
// the ship, so these two are not moved to one. The after of them had gone to .34; h1721 has it
// .7, stern .48, after-quay .42 and white-stern .35 farther aft, shell-quarter and h1558 leave
// it: mean of the readings, -.10 +- .2.
export const COUNTER_LIGHTS = {row: 'C ends', w: .38, over: .55, y: [1.08, 3.5, 6.45], abaft: [-3.22, -.10], port: [3.19, 5.13, 7.82, 9.2, 10.55, 12.75, 14.15, 15.57, 17.08, 18.8, 20.93], z: [[-9.3, 23.49], [-6, 23.42], [-3, 23.33], [0, 23.20], [4, 22.99], [8, 22.82], [16, 22.49], [23, 22.29]], status: 'photograph', evidence: 'st0395, st0113, H1558, st0158, H1568, all Titanic; st0386 for starboard'};
if (plan.ports) {
  const L = COUNTER_LIGHTS, old = plan.ports.filter(p => p.row === L.row && p.x < 24), like = old[0], height = x => { const i = Math.max(1, L.z.findIndex(p => p[0] >= x)), [a, b] = [L.z[i - 1], L.z[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); };
  const byBreadth = y => { let lo = ROUND.end, hi = 0; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (half(m, height(m)) < y) lo = m; else hi = m; } return hi; };
  plan.ports = plan.ports.filter(p => !old.includes(p));
  for (const side of [-1, 1]) {
    const near = L.y.map(byBreadth), far = [...L.abaft, ...middlesFor(L.port)]; // read to .3; between the frames as all others
    for (const x of [...near, ...far]) { const z = height(x), read = side < 0 && !near.includes(x); plan.ports.push({...like, id: `C-counter-${side < 0 ? 's' : 'p'}${x.toFixed(2)}`, path: `C/counter light ${side < 0 ? 'starboard' : 'port'} ${x.toFixed(2)}`, x: E3(x), y: E3(side * half(x, z)), z: E3(z), h: E3(z - lerpDeck(x)), w: L.w, b: L.w, rx: L.w / 2, rz: L.w / 2, side, mirrored: false, extrapolated: false, status: read ? 'measured' : L.status, evidence: read ? 'st0386, Titanic broadside, 11 April 1912; station and height by st0395' : L.evidence}); }
  }
}
// A light that went to the middle of its frame space goes in or out with the shell.
for (const p of plan.ports ?? []) if (p.read !== undefined && !p.shell) p.y = E3(p.y + p.side * (half(p.x, p.z) - half(p.read, p.z)));
for (const p of plan.ports ?? []) if (p.shell) { Object.assign(p, {y: E3(p.side * half(p.x, p.z)), z: E3(p.z), h: E3(p.h)}); delete p.shell; } // D_SIDE
// The large single lights of D, forward of the gangway doors. Stuart's height for the row
// (2.04 over the deck) does not hold: laid flat (crew/tools/shell-flat.py), st0406 has the
// first three at z 18.72, 18.80 and 18.87, where the paired lights abaft the doors come out
// within .02 of ours, and H1560 has the one at 195.6 .85 over the lap below it. Heights
// over the deck; between and beyond the readings inferred. Both sides alike.
// Those heights came .12 too high: the old camera of st0406 made heights up to 5 in 100 too large.
// Its new one has the first two at 18.60 and 18.67 (shell-side#21); st0139, the other side and
// another camera, puts the whole run .11 to .12 under where they stood (shell-port#5).
export const D_LARGE = {h: [[173.3, 1.62], [175.2, 1.66], [177.0, 1.70], [195.6, 1.77]], evidence: 'st0406 and st0139, Titanic, each with a camera of its own'};
for (const p of plan.ports ?? []) if (p.d === 'D' && p.kind === 'oval' && p.x > 172 && p.x < 205) {
  const L = D_LARGE.h, i = Math.min(L.length - 1, Math.max(1, L.findIndex(q => q[0] >= p.x) < 0 ? L.length - 1 : L.findIndex(q => q[0] >= p.x))), [a, b] = [L[i - 1], L[i]], t = Math.min(1, Math.max(0, (p.x - a[0]) / (b[0] - a[0]))), h = lerp(a[1], b[1], t), z = p.z - p.h + h;
  Object.assign(p, {z: E3(z), h: E3(h), y: E3(p.side * half(p.x, z)), status: p.side < 0 && p.x < 178 ? 'photograph' : 'inferred', evidence: D_LARGE.evidence});
}
// The gangway doors of D as st0406 has them, laid flat: 17.28 to 19.23 the after one,
// 17.32 to 19.28 the forward one, 1.95 high. The plan gave 2.13, from .31 lower.
export const D_DOORS = {h: 1.955, z: {'aft': 18.255, 'fore': 18.300}};
for (const d of plan.gangways?.doors ?? []) if (d.d === 'D' && d.panes) {
  if (d.side > 0) d.hinge = 1; // to port both doors hang by their fore edge: st0139, Titanic, two spots before each; Olympic alike
  const z = D_DOORS.z[d.id.split('-').at(-1)]; if (!z) continue;const base = E3(z - D_DOORS.h / 2);
  Object.assign(d, {z, h: D_DOORS.h, rz: E3(D_DOORS.h / 2), sill: E3(d.sill + base - d.base), base});
}
function lerpDeck(x) { const t = plan.strips.C[0].at, j = Math.max(1, t.findIndex(p => p[0] >= x)), [a, b] = [t[j - 1], t[j]]; return lerp(a[2], b[2], (x - a[0]) / (b[0] - a[0])); }
// The two decks that end there follow the shell.
for (const d of ['B', 'C']) {
  const s = plan.strips[d][0], old = s.at, on = (x, n) => { const j = Math.max(1, old.findIndex(p => p[0] >= x)), p = old[j - 1], q = old[j]; return lerp(p[n], q[n], (x - p[0]) / (q[0] - p[0])); };
  s.a = E3(aftEnd(on(s.a, 2)));
  const xs = [.004, .03, .08, .16, .28, .45, .7, 1, 1.4, 1.9, 2.5, 3.2, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(v => s.a + v).filter(x => x < ROUND.join);
  s.at = [...xs.map(x => [x, half(x, on(x, 2)), on(x, 2), on(x, 3)].map(E3)), ...old.filter(p => p[0] >= ROUND.join).map(p => p[0] < ROUND.gone ? [p[0], E3(Math.min(p[1], half(p[0], p[2]))), p[2], p[3]] : p)]; s.at[0][0] = s.a;
}

// The stepped after end of A, `out` from the lines of the walls of B below it, to port
// from forward aft and round to starboard. The plan's own edge lay up to .42 inside
// those walls; st0402 shows the deck reaching out over them (trades/deck-walls.mjs).
export function afterEdge(out) {
  const wall = (room, y = 0) => { const l = plan.houses.B.walls.filter(w => w.room === room).flatMap(w => [w.p, w.q]).filter(p => Math.abs(p[1]) > y); return [Math.min(...l.map(p => p[0])) - out, Math.max(...l.map(p => Math.abs(p[1]))) + out]; };
  const [xa, ya] = wall('b-second-aft'), [xb, yb] = wall('b-second-class-smoking-room-bar'), [xc, yc] = wall('b-second-smoke', 7.6), side = [[plan.weather.A.a, yc], [xc, yc], [xc, yb], [xb, yb], [xb, ya], [xa, ya]];
  return [...side, ...[...side].reverse().map(([x, y]) => [x, -y])];
}
// The deck, its planks and the map for walking all end under the middle of the rail,
// `rail` out from those walls, its corners round by `turn` as the rail is (topside.mjs). A corner has `n` + 1 points.
export const A_AFT = {rail: .10, turn: .5, n: 6, status: 'photograph', evidence: 'st0402 (Titanic), starboard side of the after tongue; the rest and port inferred'};
{
  const S = plan.strips.A, a0 = S[3].a, old = S.slice(0, 3).flatMap(t => t.at), {rail: o, turn: r, n} = A_AFT, e = afterEdge(o), [[, yc], [Xc], [, yb], [Xb], [, ya], [Xa]] = e;
  const height = x => { const i = old.findIndex(p => p[0] >= x); if (i < 1) return old[i < 0 ? old.length - 1 : 0].slice(2); const [p, q] = [old[i - 1], old[i]], t = (x - p[0]) / (q[0] - p[0] || 1); return [lerp(p[2], q[2], t), lerp(p[3], q[3], t)]; };
  const turned = (a, p, b) => Array.from({length: n + 1}, (_, i) => i / n).map(t => [0, 1].map(k => a[k] * (1 - t) ** 2 + 2 * p[k] * t * (1 - t) + b[k] * t ** 2));
  // Each flat begins at a corner that is cut off round and ends in one that is filled round.
  const flat = (t, a, b, y, end) => {
    const line = [...turned([a, y - r], [a, y], [a + r, y]), ...Array.from({length: 20}, (_, i) => Math.ceil(a) + i).filter(x => x > a + r + .1 && x < end - r - .1).map(x => [x, y]), ...turned([end - r, y], [end, y], [end, y + r])], i = line.findIndex(p => p[0] > b + 1e-6);
    if (i > 0) { const [p, q] = [line[i - 1], line[i]]; line.splice(i, line.length, [b, lerp(p[1], q[1], (b - p[0]) / (q[0] - p[0]))]); }
    Object.assign(t, {a: E3(a), b: E3(b), at: line.map(([x, h]) => [E3(x), E3(h), ...height(x)])});
  };
  flat(S[0], Xa, Xb, ya, Xb); flat(S[1], Xb, Xc, yb, Xc); flat(S[2], Xc, a0, yc, a0 + o);
}
// Front of the poop on C, from st0402 (Titanic, starboard, camera `poop`) and st0257
// (Titanic, port). Heights over the deck. That camera puts known edges here .12 too high,
// which is taken off. `foot`: dark paint, the height of that on the drums. `head`: of the
// porches; the white band over it is about .50 deep in both pictures (2.55 was read in Stuart's,
// from far off). `light`: round, three upright bars. `bitts`: the plan has them 1.05 farther
// in. `ladder`: 14 treads .246 apart, first nosing at `nose`, foot at `foot`; the plan's
// arrow is 1.75 long, so only its place and breadth are kept.
export const POOP_FRONT = {x: 23.06, foot: .98, head: 2.28, corner: .20, light: {y: 1.48, z: 1.57, r: .20}, bitts: 10.96, ladder: {nose: 23.20, going: .246, rises: 15, foot: 26.56}};
{
  const {light: L, ladder: D, bitts} = POOP_FRONT;
  for (const w of plan.houses.C.walls) {
    const o = w.opening, flat = Math.abs(w.p[0] - w.q[0]) < .01; if (!o || w.room !== 'c-3lobby') continue;
    if (flat && Math.abs(w.p[0] - 22.994) < .01 && o.type === 'window') {
      // The light moves within its wall, so the plain wall beside it gives way.
      const k = Math.sign(w.p[1]), was = [Math.min(w.p[1], w.q[1]), Math.max(w.p[1], w.q[1])], now = [k * L.y - L.r, k * L.y + L.r];
      for (const n of plan.houses.C.walls) if (n !== w && Math.abs(n.p[0] - 22.994) < .01 && Math.abs(n.q[0] - 22.994) < .01) for (const e of [n.p, n.q]) for (const i of [0, 1]) if (Math.abs(e[1] - was[i]) < .002) e[1] = E3(now[i]);
      const up = w.p[1] < w.q[1]; w.p = [w.p[0], E3(now[up ? 0 : 1])]; w.q = [w.q[0], E3(now[up ? 1 : 0])];
      Object.assign(o, {start: E3(now[0]), end: E3(now[1]), sill: E3(L.z - L.r), height: 2 * L.r, round: true, housed: true, status: k < 0 ? 'st0402' : 'st0257'});
    }
    if (o.type === 'door' && (flat ? Math.abs(w.p[0] - 22.994) < .01 : true)) Object.assign(o, {leafed: true, housed: true});
  }
  for (const b of plan.cargo.gear) if (b.kind === 'bitts' && b.d === 'C' && b.x < 26) { const by = Math.sign(b.y) * bitts - b.y; b.y += by; b.lo += by; b.hi += by; b.ring = b.ring.map(([x, y]) => [x, y + by]); }
  for (const r of plan.runs) if (r.id === 'poop-0' || r.id === 'poop-1') {
    const f = r.c.flights[0], h = (f.hi - f.lo) / D.rises, y = f.start[1], [lo, hi] = [r.lo, r.hi];
    Object.assign(r, {a: f.finish[0], b: D.foot, x: E3((f.finish[0] + D.foot) / 2), length: E3(D.foot - f.finish[0]), count: D.rises, corners: [[f.finish[0], hi], [D.foot, hi], [D.foot, lo], [f.finish[0], lo]], drawn: 'trades/deck-walls.mjs'});
    f.start = [D.foot, y]; f.treads = Array.from({length: D.rises - 1}, (_, i) => { const n = D.nose + D.going * (D.rises - 2 - i), q = Math.max(f.finish[0], n - D.going); return {polygon: [[E3(n), lo], [E3(q), lo], [E3(q), hi], [E3(n), hi]], z: E3(f.lo + h * (i + 1))}; });
  }
}

// The third-class entrance on C is a plain box. Its after wall goes straight across at the
// doors (NARA 5722336, C aft; RMG 20508, Olympic: one camera takes posts, doors, rails and this
// wall to 8 dots). The plan data set it back to 15.05 between the doors, over the
// stair. The room for the head there is the low lid that slopes from the wall over the after edge of
// the well: `up` on the wall, `out` from it, `brow` high at its fore edge, its fascia down to
// `hang`. The two windows of that wall and the one beside the door to port: middle, breadth, sill, head.
// Titanic's plan draws no window in these walls: they are Olympic's.
// The top flight slopes 1 in 1 in the picture, so its foot, and the after edge of the well on D
// below it, stand at 15.50; from 15.05, as the plan data had it, one would meet the lid at 1.66.
export const THIRD_ENTRANCE = {wall: 16.147, side: 4.291, well: 18.5, foot: 15.50, lid: {up: .41, out: .353, brow: .09, hang: -.08}, windows: {y: [-1.35, 1.46], wide: .50, sill: 1.32, high: .76}, port: {x: 17.45, sure: 'RMG 20508'}};
{
  const C = plan.houses.C, E = THIRD_ENTRANCE, {wall: X, windows: W, port} = E, old = 15.05, is = (v, t) => Math.abs(v - t) < .01, of = id => C.rooms.find(r => r.id === id);
  C.walls = C.walls.filter(w => !(w.room === 'c-3lobby' && (is(w.p[0], old) || is(w.q[0], old))));
  for (const w of C.walls) if (w.room === 'c-3smoke' && is(w.p[1], 0) && is(w.q[1], 0) && is(w.q[0], old)) w.q = [X, 0];
  const pane = (at, along) => ({type: 'window', start: E3(at - W.wide / 2), end: E3(at + W.wide / 2), sill: W.sill, height: W.high, status: 'sister', glass: 'glass', dark: true, along});
  // Between the doors, and along the side wall forward of the door to port.
  const lay = (from, to, holes, put) => { let at = from; for (const o of [...holes, null]) { const end = o ? o.start : to; if (end - at > .01) put(at, end); if (o) { put(o.start, o.end, o); at = o.end; } } };
  for (const [s, room] of [[-1, 'c-3general'], [1, 'c-3smoke']]) lay(...(s < 0 ? [-2.837, 0] : [0, 2.837]), [pane(W.y[s < 0 ? 0 : 1])], (a, b, opening) => C.walls.push({room: 'c-3lobby', p: [X, a], q: [X, b], shared: ['c-3lobby', room], ...opening && {opening}}));
  C.walls = C.walls.flatMap(w => { if (w.room !== 'c-3lobby' || !is(w.p[1], E.side) || !is(w.p[0], X)) return [w]; const out = []; lay(w.p[0], w.q[0], [pane(port.x)], (a, b, opening) => out.push({...w, p: [a, w.p[1]], q: [b, w.q[1]], ...opening && {opening}})); return out; });
  const box = of('c-3lobby'); box.a = X; box.ring = [[X, -E.side], [22.994, -E.side], [22.994, E.side], [X, E.side]];
  for (const id of ['c-3smoke', 'c-3general']) { const r = of(id); r.ring = r.ring.filter(p => !(is(p[0], old) && is(Math.abs(p[1]), 2.837)) && !(is(p[0], X) && is(Math.abs(p[1]), 2.837))).map(p => is(p[0], old) ? [X, 0] : is(p[0], 7.597) ? [7.646, p[1]] : p); } // the after wall runs flat to the ship's side (RMG 20507)
  const well = plan.cuts.find(c => c.deck === 'C' && c.name === 'aft-third'); well.a = E3(X + E.lid.out); well.outline = [[well.a, well.lo], [well.b, well.lo], [well.b, well.hi], [well.a, well.hi]];
  const under = plan.cuts.find(c => c.deck === 'D' && c.name === 'aft-third'); under.a = E.foot; under.outline = [[under.a, under.lo], [under.b, under.lo], [under.b, under.hi], [under.a, under.hi]];
}

// Strips of one deck that cover x. The orlop is several flats.
export const stripsAt = (d, x) => {
  const all = plan.strips[d]; if (!all) return [];
  const out = [];
  for (let i = 0; i < all.length; i++) { const s = all[i]; if (x >= s.a - 1e-6 && x <= s.b + 1e-6) out.push(s); }
  return out;
};
function firstStrip(d, x) {
  const all = plan.strips[d]; if (!all) return null;
  for (let i = 0; i < all.length; i++) { const s = all[i]; if (x >= s.a - 1e-6 && x <= s.b + 1e-6) return s; }
  return null;
}
function nearestStrip(d, x) {
  const all = plan.strips[d]; if (!all?.length) throw Error('No deck called ' + d);
  for (let i = 0; i < all.length; i++) { const s = all[i]; if (x >= s.a - 1e-6 && x <= s.b + 1e-6) return s; }
  let best = all[0], bestD = Math.min(Math.abs(best.a - x), Math.abs(best.b - x));
  for (let i = 1; i < all.length; i++) {
    const s = all[i], dist = Math.min(Math.abs(s.a - x), Math.abs(s.b - x));
    if (dist < bestD) { bestD = dist; best = s; }
  }
  return best;
}
function findIdx(at, x) {
  let lo = 0, hi = at.length;
  while (lo < hi) { const mid = (lo + hi) >>> 1; if (at[mid][0] < x) lo = mid + 1; else hi = mid; }
  return lo;
}
export const deckZ = (d, x, y = 0) => {
  const at = nearestStrip(d, x).at, n = at.length, i = findIdx(at, x);
  let half, c, e;
  if (i >= n) { const p = at[n - 1]; half = p[1]; c = p[2]; e = p[3]; }
  else if (i === 0) { const p = at[0]; half = p[1]; c = p[2]; e = p[3]; }
  else {
    const p = at[i - 1], q = at[i], t = (x - p[0]) / (q[0] - p[0] || 1);
    half = p[1] + (q[1] - p[1]) * t; c = p[2] + (q[2] - p[2]) * t; e = p[3] + (q[3] - p[3]) * t;
  }
  return half > .1 ? c + (e - c) * Math.min(1, (y / half) ** 2) : c;
};
// The same at the foot of a wall that ends on, or runs a little past, a step in
// the deck: the height on the side where `within` lies.
export const deckOn = (d, x, within) => {
  const all = plan.strips[d];
  if (all) for (let i = 0; i < all.length; i++) {
    const s = all[i];
    if (s.step && within >= s.a - 1e-6 && within <= s.b + 1e-6) return deckZ(d, Math.min(Math.max(x, s.a + 1e-4), s.b - 1e-4));
  }
  return deckZ(d, x);
};
export const deckHalf = (d, x) => {
  const s = firstStrip(d, x); if (!s) return 0;
  const at = s.at, n = at.length, i = findIdx(at, x);
  if (i >= n) return at[n - 1][1];
  if (i === 0) return at[0][1];
  const p = at[i - 1], q = at[i], t = (x - p[0]) / (q[0] - p[0] || 1);
  return p[1] + (q[1] - p[1]) * t;
};
const DECK_IDX = Object.fromEntries(DECKS.map((d, i) => [d, i]));
export const above = d => DECKS[DECK_IDX[d] + 1];
// From the walking surface of a deck down to the under side of its plate: covering and plate
// together. The one place for it: rooms take it through headAt, the steel through
// crew/tools/hull-runs.mjs and structure/ (#2497). RMG 20506, Olympic, F: 2.487 from covering
// to plate where the decks stand 2.591 apart, so .104. How it divides into covering and
// plate for each kind of floor is not known.
export const UNDER = .10;
// Underside of the deck over a room. The boat deck has none.
export const headAt = (d, x) => {
  const z0 = deckZ(d, x);
  for (let i = DECK_IDX[d] + 1; i < DECKS.length; i++) {
    const di = DECKS[i];
    if (firstStrip(di, x)) { const zi = deckZ(di, x); if (zi > z0 + 1.7) return zi - UNDER; }
  }
  return z0 + 2.6;
};

// The Shipbuilder gives the lounge and smoking room 12 ft 3 in, which is from deck to deck:
// 3.734 over A, .838 over the boat deck. The clear heights are in the sale of Olympic of 1935,
// 11 ft 4 and 11 ft 6, and between the two lie plate, beam and lining, .10, .152 and .04, as
// under every other deck (#2648, #2659). The plan drew the roofs .777 and .874 up. They had
// been raised by .15 each, to get 12 ft 3 of air under them; st0393 and st0394 of Titanic show
// the floor of the after one lower than that. All that stands on a roof goes with it.
export const RAISED = .838;
const HOUSE = plan.houses.boat, drawnAt = x => HOUSE.platforms.find(p => p.id === (x < 100 ? 'boat-smoking-room-raised-roof' : 'boat-lounge-raised-roof')).rise;
const LIFTS = {after: E3(RAISED - drawnAt(70)), lounge: E3(RAISED - drawnAt(130))}, roofLift = x => x < 100 ? LIFTS.after : LIFTS.lounge;
for (const p of HOUSE.platforms) { const l = roofLift(p.a); p.rise = E3(p.rise + l); if (p.start) p.start = E3(p.start + l); }
// The crown over the lounge ("Dome over lounge" on the boat deck plan) was drawn .19 high. The roof of
// Olympic in June 1911 (modelling book, b133) shows it .44 (+-.03) by the man who stands beside it, and
// the raised oval of the lounge, whose field is 3.90 over the floor (H1546, H1547), needs as much.
{ const c = HOUSE.platforms.find(p => p.id === 'lounge-crown'); c.rise = E3(RAISED + .442); }
for (const r of HOUSE.rails) if (r.rise > .5) r.rise = E3(r.rise + roofLift(r.a[0]));
for (const t of HOUSE.stairs) {
  const l = roofLift(t.start[0]);
  if (t.base) { t.base = E3(t.base + l); for (const q of t.treads) if (q.lift) q.lift += l; }     // a stair that starts on the roof keeps its own rise
  else if (t.rise > .5) { for (const q of t.treads) if (q.lift) q.lift *= 1 + l / t.rise; t.rise = E3(t.rise + l); }
}
for (const r of [...HOUSE.rooms, ...HOUSE.roofs]) if (r.floorRise) r.floorRise = E3(r.floorRise + LIFTS.after);
for (const i of HOUSE.items) if (i.z - deckZ('boat', i.x) > .5 && i.z - deckZ('boat', i.x) < 1.2) i.z += roofLift(i.x);
// The four small houses round funnel 4. The plan data gives their roofs 3.007
// over the boat deck but their walls 2.816, which left a slit of .19 all round.
// st0393 and st0394, two photographs of Titanic, show the roof of the after one
// .18 lower than 3.007, so the walls are right. The floor went up by .061 and
// took the doors with it: their heads come back to where the plan has them.
for (const r of [...HOUSE.rooms, ...HOUSE.roofs]) if (r.rise === 3.007) r.rise = HOUSE.walls.find(w => w.room === r.id).rise;
for (const w of HOUSE.walls) if (w.opening?.type === 'door' && w.opening.height === 1.984) w.opening.height = E3(1.984 - LIFTS.after);
// Two doors of the boiler casings, at the heads of the ladders from boiler rooms 2
// and 3, open on the raised roof of the lounge. Their sills and the landings
// behind them go with it. Their heads stay under the roof of the casing.
for (const w of HOUSE.walls) if (w.opening?.sill === .874) Object.assign(w.opening, {sill: RAISED, height: 1.74});
for (const f of plan.fidleys) {
  const top = f.floors.find(q => q.d === 'boat'), was = top.z; if (was - deckZ('boat', f.exit) < .5) continue;
  for (const p of [f.head, ...f.path]) if (Math.abs(p[2] - was) < .001) p[2] = E3(was + LIFTS.lounge);
  for (const r of f.runs) if (r.b === was) r.b = E3(was + LIFTS.lounge);
  top.z = E3(was + LIFTS.lounge);
}
// Clear height of the forward first-class entrance, deck to white ceiling. The
// plan data had it as high as the officers' house beside it. Titanic herself: in
// st0139, from the port bow, the edge of this roof stands against the sky; at four
// places it lies .05 to .07 above a ceiling of 2.87 (38 dots to the metre, side
// lights within 2 dots), and .28 above one of 2.63. h1712 agrees, but is too small
// to say more than "not lower". Inside, by four cameras of Olympic: 2.85 to 2.90
// (H1577), 2.89 (H1578), 2.88 to 2.93 (Rau, LoC 8468), 2.89 (4724, from starboard).
// The frame of the clock, which survives, is 2.825 high and stands .20 under the
// deck: it needs more than 2.63. The sale list of 1935 has 9 ft 2, 2.79.
// Against it: Titanic's profile, NARA 5722336, from line to line 2.67 to 2.75,
// which gave 2.63, .24 less. That sheet has 40 dots to the metre and sketches.
// Good to about .05.
export const ENTRANCE = 2.87;
for (const r of [...HOUSE.rooms, ...HOUSE.roofs]) if (['grand-entrance', 'grand-port', 'grand-starboard'].includes(r.id)) r.rise = ENTRANCE;
for (const w of HOUSE.walls) if (['grand-entrance', 'grand-port', 'grand-starboard'].includes(w.room)) w.rise = ENTRANCE;
// A window inferred on each side of the wheelhouse, x 194.482 to 195.322, stood
// across the front wall of the officers' house, which meets the wheelhouse at
// 194.931. No window can have been there; front.mjs never drew one outside, and
// inside it was half blind. What the sides did have is open (board #1582).
for (const w of HOUSE.walls) if (w.opening?.status === 'inferred' && w.opening.start === 194.482 && w.opening.end === 195.322) delete w.opening;
// The windows of the gymnasium have round heads: H1730 inside, st0386 outside.
for (const w of HOUSE.walls) if (w.room === 'gymnasium' && w.opening?.type === 'window') w.opening.arched = true;
// So have the eight of the forward stair hall on A and its vestibules: Fig. 73 of
// The Shipbuilder 1911 inside (Olympic). The white plate outside follows (#2006).
// The four of the after hall on A and the four of the hall on B have their places
// from NARA 5722336. Their round heads are inferred: aft from two arched windows of
// Olympic's after hall (olympic-after-staircase.jpg), on B from Fig. 73 a deck
// above. Square plates left 11 cm open behind the arches (#1966).
for (const d of ['A', 'B']) for (const w of plan.houses[d].walls) if (['a-entrance', 'a-forward-first-class-port-vestibule', 'a-forward-first-class-starboard-vestibule', 'a-after-entrance', 'b-first-entrance'].includes(w.room) && w.opening?.type === 'window') w.opening.arched = true;
export {LIFT_LOBBY, DOME} from './lobby.mjs';
// The opening over the after stair, in as many steps as the ring and glass under it:
// with the 48 of the plan data its edge was a coarse polygon against the glass.
{ const c = plan.cuts.find(c => c.name === 'After Grand light'); c.outline = oval((c.a + c.b) / 2, c.r, c.r, AFT_BAYS * BAY_STEPS); }
// Both masts go down to C. Openings in the decks they pass, .05 wider than the mast;
// the coat round its foot (masts.mjs) covers the edge above, a collar or the casing
// below. The forecastle as laid stands over the plate of B, so it has its own.
export const mastRing = (m, z, out = .05) => oval(m.base - (z - m.z0) * m.rake, m.r + out, m.r + out, 32);
for (const [m, decks] of [[plan.poles.main, ['A', 'B']], [plan.poles.fore, ['B']]]) for (const deck of decks) {
  const outline = mastRing(m, deckZ(deck, m.base) - .05), X = outline.map(p => p[0]), r = m.r + .05;
  plan.cuts.push({deck, name: m.id + 'mast', kind: 'mast', a: Math.min(...X), b: Math.max(...X), lo: -r, hi: r, outline, margin: 3});
}
// The light and air trunk before the turbine casing goes on through the boat deck: NARA
// 5722336 letters it L & A on A and again in the house above, between casing and fans.
// There its forward wall stands over the one on A, and the fan room begins at it.
{
  const t = plan.houses.A.rooms.find(r => r.id === 'a-smoke-light'), f = HOUSE.rooms.find(r => r.id === 'fan-forward'), w = HOUSE.walls.find(w => w.p[0] === f.a && w.q[0] === f.a), {a, b} = t, {lo, hi} = f;
  const ring = [[a, lo], [b, lo], [b, hi], [a, hi]];
  HOUSE.rooms.push({...f, id: 'boat-smoke-light', name: t.name, purpose: t.purpose, a, b, ring});
  Object.assign(f, {a: b, ring: f.ring.map(([x, y]) => [x === a ? b : x, y])});
  w.shared = w.shared.map(k => k === f.id ? 'boat-smoke-light' : k);
  HOUSE.walls.push({...w, room: 'boat-smoke-light', p: [b, lo], q: [b, hi], shared: ['boat-smoke-light', f.id]});
  plan.cuts.push({deck: 'boat', name: t.name, kind: 'shaft', a, b, lo, hi, outline: ring, margin: 3});
}
// Behind each coaling door of F a shoot goes down through the deck: ship/coaling.mjs.
export const SHOOTS = plan.ports ? coaling({ports: plan.ports, frames: FRAMES, half, deckZ}) : [];
plan.cuts.push(...SHOOTS.flatMap(s => s.cuts));
// The one from the galley, air/duct/la-galley of crew/runs/ventilation.json, on the line of
// that run. NARA 5722336 draws it against the forward side of the wall on B, on A (L & A) and
// before the fan room on the open boat deck (L & A), .89 deep and 4.5 broad. On B our wall
// stands .63 abaft the place where the sheet has it, by the seats before it too: the trunk
// is closed back to our wall there. On C the plan data calls it a lift; left alone.
export const GALLEY_AIR = {run: 'air/duct/la-galley', x: 85.65, deep: .9, broad: 4.4};
{
  const {x, deep, broad} = GALLEY_AIR, b = x + deep / 2, hi = broad / 2, lo = -hi, more = {name: 'Light and air trunk to the galley', purpose: 'ventilation shaft', skin: 'paint', source: `NARA 5722336; ${GALLEY_AIR.run} of crew/runs/ventilation.json`, status: 'measured'};
  const shaft = (d, a) => { const ring = [[a, lo], [b, lo], [b, hi], [a, hi]]; plan.cuts.push({deck: d, name: more.name, kind: 'shaft', a, b, lo, hi, outline: ring, margin: 3}); return {...more, id: `${d.toLowerCase()}-galley-light`, rise: null, a, b, lo, hi, ring}; };
  const door = plan.houses.B.walls.find(w => w.room === 'b-restaurant-galley' && w.opening?.start === -2.697), side = plan.houses.B.walls.filter(w => w.room === door.room && w.p[0] === door.p[0]);
  // The galley's door, itself inferred, makes room by .3.
  for (const w of side) for (const k of ['p', 'q']) for (const y of [-2.697, -1.923]) if (w[k][1] === y) w[k] = [w[k][0], y - .3];
  Object.assign(door.opening, {start: -2.997, end: -2.223});
  for (const [d, hall] of [['A', 'a-after-entrance'], ['B', 'b-reception']]) {
    const H = plan.houses[d], r = H.rooms.find(r => r.id === hall), a = d === 'A' ? 85.224 : 84.574, s = shaft(d, a), i = r.ring.findIndex((p, k) => { const q = r.ring[(k + 1) % r.ring.length]; return p[0] === a && q[0] === a && p[1] > hi && q[1] < lo; });
    if (i < 0) throw Error('No after wall for the light and air trunk on ' + d);
    r.ring = [...r.ring.slice(0, i + 1), [a, hi], [b, hi], [b, lo], [a, lo], ...r.ring.slice(i + 1)]; H.rooms.push(s);
    // The after wall now has the trunk behind it for part of its length.
    for (const w of [...H.walls]) {
      if (w.p[0] !== a || w.q[0] !== a || w.opening || !w.shared?.includes(hall)) continue; const y0 = Math.min(w.p[1], w.q[1]), y1 = Math.max(w.p[1], w.q[1]), marks = [y0, ...[lo, hi].filter(y => y > y0 + .001 && y < y1 - .001), y1];
      const parts = marks.slice(1).map((y, k) => { const m = (marks[k] + y) / 2, within = m > lo && m < hi; return {...w, p: [a, marks[k]], q: [a, y], shared: within ? w.shared.map(v => v === hall ? s.id : v) : w.shared, room: within && w.room === hall ? s.id : w.room}; });
      H.walls.splice(H.walls.indexOf(w), 1, ...parts);
    }
    for (const [p, q] of [[[a, lo], [b, lo]], [[b, lo], [b, hi]], [[a, hi], [b, hi]]]) H.walls.push({room: s.id, p, q, shared: [s.id, hall]});
  }
  const f = HOUSE.rooms.find(r => r.id === 'fan-forward'), after = HOUSE.walls.find(w => w.p[0] === f.b && w.q[0] === f.b), a = f.b, s = {...shaft('boat', a), d: 'boat', rise: f.rise, roof: f.roof};
  HOUSE.rooms.push(s); HOUSE.roofs.push({...s});
  const marks = [f.lo, lo, hi, f.hi]; HOUSE.walls.splice(HOUSE.walls.indexOf(after), 1, ...marks.slice(1).map((y, k) => ({...after, p: [a, marks[k]], q: [a, y], ...(k === 1 ? {shared: [f.id, s.id]} : {})})));
  for (const [p, q] of [[[a, lo], [b, lo]], [[b, lo], [b, hi]], [[a, hi], [b, hi]]]) HOUSE.walls.push({...after, room: s.id, p, q, shared: [s.id]});
  // The seats of the reception room that stood in its place come forward by a hand.
  const seat = (n, to) => Object.assign(plan.houses.B.items.find(i => i.id === 'B/b-reception/' + n), to); for (const n of ['silk-8', 'carmine-35', 'carmine-36']) seat(n, {x: 86.47}); seat('posy-49', {y: 2.45});
}
// The two vestibules at the after corners are rooms of their own. In the plan
// data the hall runs through them, so that every wall, floor and ceiling there
// was drawn twice in one plane and their sides to the hall had no lining. The
// hall gets the outline that the hall on A has under it.
{
  const room = id => HOUSE.rooms.find(r => r.id === id), hall = room('grand-entrance'), span = (r, k) => { const v = r.ring.map(p => p[k]); return [Math.min(...v), Math.max(...v)]; };
  const [a, b] = span(hall, 0), [lo, hi] = span(hall, 1), port = room('grand-port'), star = room('grand-starboard'), [, xp] = span(port, 0), [, xs] = span(star, 0), [yp] = span(port, 1), [, ys] = span(star, 1);
  hall.ring = [[a, ys], [xs, ys], [xs, lo], [b, lo], [b, hi], [xp, hi], [xp, yp], [a, yp]];
}
// Height of the floor above the boat deck: some deckhouses stand on a raised roof.
export const raisedAt = (d, x, y) => d !== 'boat' ? 0 : HOUSE.roofs.find(r => r.floorRise && x > r.a - .13 && x < r.b + .13 && y > r.lo - .13 && y < r.hi + .13)?.floorRise ?? 0;

const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
export const inside = (ring, x, y) => { let q = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const p = ring[i], n = ring[j]; if ((p[1] > y) !== (n[1] > y) && x < p[0] + (n[0] - p[0]) * (y - p[1]) / (n[1] - p[1])) q = !q; } return q; };

turkishPlan(plan.houses.F, x => deckZ('F', x)); // Titanic's own bath: Plate V is Olympic's
waysPlan(plan, deckZ); // stairs the plan data lacks: ways-plan.mjs
export const DOORS_REFUSED =moveDoors(plan.houses); // doors of first-class cabins, White Star plan of 1911: first-doors.mjs
export const DOORS_NARROWED = standardDoors(plan.houses); // cabins on the boat deck, 2 ft 2: door-breadths.mjs
markHinges(plan.houses); // where the hinge of each cabin door was read, or that nobody has yet
roomDoors(plan.houses); // doors that let nobody through, after the original plans: room-doors.mjs
crewFore(plan.houses); // greasers' mess and bread locker, C fore, off Titanic's own sheet: crew-fore-plan.mjs

const byId = new Map();
for (const [d, h] of Object.entries(plan.houses)) for (const r of h.rooms) byId.set(r.id, {...r, d});
// Where the ladders out of the well decks land on a cross rail at x: the spans
// of y to leave open. `spans` gives what is left of a rail from a to b.
export const ladderGates = x => plan.runs.filter(r => r.group === 'Well decks' && r.c && Math.abs(r.c.flights[0].finish[0] - x) < .35).map(r => { const y = r.c.flights[0].finish[1], w = r.width / 2 + .03; return [y - w, y + w]; }).sort((p, q) => p[0] - q[0]);
export const spans = (a, b, gates) => { const out = []; let at = a; for (const [p, q] of gates) { if (q < a || p > b) continue; if (p - at > .05) out.push([at, p]); at = Math.max(at, q); } if (b - at > .05) out.push([at, b]); return out; };

export const rooms = [...byId.values()];
const made = new Map();
export function roomOf(id) {
  if (made.has(id)) return made.get(id);
  const r = byId.get(id); if (!r) throw Error('No room called ' + id);
  // One direction, without points that lie on a straight line.
  let ring = area(r.ring) < 0 ? [...r.ring].reverse() : r.ring;
  ring = ring.filter((p, i) => dist(p, ring[(i + 1) % ring.length]) > .004);
  ring = ring.filter((p, i) => { const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length]; return Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) > 1e-4 * dist(a, b) ** 2 + 1e-5; });
  const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]), mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const records = plan.houses[r.d].walls, walls = ring.map((p, i) => {
    const q = ring[(i + 1) % ring.length], length = dist(p, q), e = [(q[0] - p[0]) / length, (q[1] - p[1]) / length], cover = [], openings = [];
    for (const w of records) {
      const s = v => (v[0] - p[0]) * e[0] + (v[1] - p[1]) * e[1], off = v => Math.abs((v[0] - p[0]) * e[1] - (v[1] - p[1]) * e[0]);
      if (off(w.p) > .07 || off(w.q) > .07) continue;
      const a = Math.max(0, Math.min(s(w.p), s(w.q))), b = Math.min(length, Math.max(s(w.p), s(w.q)));
      if (b - a < .01) continue;
      cover.push([a, b]);
      if (w.opening && b - a > .2 && !openings.some(o => o.a < b - .02 && o.b > a + .02)) {
        const type = w.opening.type, lo = w.opening.sill ?? (type === 'door' ? 0 : .98);
        openings.push({a, b, lo, hi: lo + (w.opening.height ?? (type === 'door' ? 2.02 : 1.19)), type, status: w.opening.status, source: w.opening.source, ...(w.opening.arched ? {arched: true, housed: !!w.opening.housed} : {}), ...(w.opening.leafed ? {leafed: true} : {}), ...(w.opening.round ? {round: true} : {})});
      }
    }
    cover.sort((m, n) => m[0] - n[0]);
    const open = []; let at = 0;
    for (const [a, b] of cover) { if (a > at + .06) open.push([at, a]); at = Math.max(at, b); }
    if (length > at + .06) open.push([at, length]);
    openings.sort((m, n) => m.a - n.a);
    return {p, q, length, openings, open};
  });
  const floor = x => deckOn(r.d, x, mid[0]), z = floor(mid[0]);
  const out = {...r, ring, mid, z, floor, height: r.rise ?? headAt(r.d, mid[0]) - z, area: area(ring), walls, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]};
  made.set(id, out);
  return out;
}
// Tables, benches and posts of the third class in the plan data were a proposal, worked out
// from the number of seats. Photographs of Olympic show how they stood (third-class.mjs);
// the posts are those of the ship (steel.mjs).
for (const [d, ids, lay] of [['F', ['f-third-dining-aft', 'f-third-dining-forward'], saloon], ['C', ['c-3general', 'c-3smoke'], social]]) {
  const H = plan.houses[d]; H.items = H.items.filter(i => !ids.includes(i.parent));
  for (const id of ids) H.items.push(...lay(id, roomOf(id).floor));
}
// In the second-class saloon the two rows between the lines of columns stand .11 farther
// out, so that no chair touches a column of the inner line (3.14).
for (const i of plan.houses.D.items) if (i.parent === 'd-second' && /^(service|swivel)/.test(i.kind) && Math.abs(i.y) > 3.3 && Math.abs(i.y) < 6.9) i.y = E3(i.y + Math.sign(i.y) * .11);
// Closets, baths and basins of the plan data that Plates IV and V contradict: fewer closets in
// two lavatories, three bathrooms where there were four, closets of the lavatory where two
// baths stood, L for a locker, a wash place without closets (crew/tools/fixtures.mjs, DROP).
// They have no pipes, for they were not there.
const NEVER = new Set(['E/e-3gents-6/wc-1', 'E/e-2ladies-wc-4/wc-1', 'E/e-aft-bath-3/bath-1', 'E/e-bath-gentlemen-3/bath-1', 'E/e-bath-gentlemen-4/bath-1', 'F/f-racquet-perimeter-l-labelled-compartment/wash-1', 'F/f-bath-l-compartment-below-shampoo/wash-1', 'F/f-bath-l-compartment-attendants/wash-1', ...[1, 2, 3].map(n => `G/g-firemen-lavatory-at-g-level/wc-${n}`)]);
for (const d of ['E', 'F', 'G']) plan.houses[d].items = plan.houses[d].items.filter(i => !NEVER.has(i.id));
// Beds, basins and tables that stood in a coal shoot; what finds no other place stays named in `lost`.
export const FROM_SHOOTS = clearShoots({shoots: SHOOTS, houses: plan.houses, roomOf, deckZ});
export const itemsIn = id => { const r = roomOf(id); return plan.houses[r.d].items.filter(i => i.parent === id || inside(r.ring, i.x, i.y)); };
export const roomAt = (d, x, y) => rooms.find(r => r.d === d && inside(r.ring, x, y));

// --- plain surfaces of a room -----------------------------------------------
// Ring moved inwards by `by`, to stand clear of the middle of the walls.
export function inset(ring, by) {
  const n = ring.length;
  return ring.map((p, i) => {
    const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n], u = dist(a, p), v = dist(p, b);
    const m = [-(p[1] - a[1]) / u, (p[0] - a[0]) / u], k = [-(b[1] - p[1]) / v, (b[0] - p[0]) / v], c = m[0] * k[0] + m[1] * k[1];
    const d = by / Math.max(.3, 1 + c);
    return [p[0] + (m[0] + k[0]) * d, p[1] + (m[1] + k[1]) * d];
  });
}
export function floorOf(g, id, {lift = .004, step = .4, uv = ([x, y]) => [y, x]} = {}) {
  const r = roomOf(id); g.fill(r.ring, ([x, y]) => [x, y, r.floor(x) + lift], {step, uv});
}
export function ceilingOf(g, id, {height = roomOf(id).height, step = .4, uv = p => p} = {}) {
  const r = roomOf(id); g.fill(r.ring, ([x, y]) => [x, y, r.floor(x) + height], {step, uv, flip: true});
}
// Inner face of every wall, .05 m in from its middle line, with its openings
// cut through. `draw(wall, i)` may return false to leave one out.
export function wallsOf(g, id, {height = roomOf(id).height, face = .05, step = .4, draw} = {}) {
  const r = roomOf(id), ring = inset(r.ring, face);
  r.walls.forEach((w, i) => {
    if (draw && draw(w, i) === false) return;
    const p = ring[i], q = ring[(i + 1) % ring.length], e = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], z = r.floor((p[0] + q[0]) / 2);
    const lead = (p[0] - w.p[0]) * e[0] + (p[1] - w.p[1]) * e[1], l = dist(p, q), holes = [...w.openings.map(o => ({a: o.a, b: o.b, lo: o.lo, hi: o.hi})), ...w.open.map(([a, b]) => ({a, b, lo: 0, hi: height}))];
    // A panel faces the right of travel, so go backwards to face the room.
    g.panel(q, p, z, z + height, {step, openings: holes.map(o => ({a: l - (o.b - lead), b: l - (o.a - lead), lo: o.lo, hi: Math.min(o.hi, height)}))});
  });
}
