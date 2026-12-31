// The skeleton of the ship: the one place that says where her steel stands.
//
// A beam is not an ornament of a room. It is riveted to a numbered frame, runs
// from side to side through every wall on its way, and stops only at a hole in
// the deck. So no room and no deck may choose stations of its own: ask here.
// What is only a casing or a false beam says so where it is drawn.
//
//   FRAMES              every frame, {name, x}, from aft forward (frames.json, measured)
//   between(a, b)       those from a to b
//   nearest(x)          the frame a thing at x belongs to, with `off`, how far it misses it
//   middle(x)           midway between the two frames about x: lamps and ports in the plating
//   along(wall)         the frames behind a wall of the ship's side, as distances `s` along it
//   pieces(what, a, b)  web frames, strong beams, stringers, girders, pillars between a and b
//   girdersUnder(d, a, b), linesUnder(d, a, b), pillarsOn(d, a, b)
//                       the girders under a deck, where they lie across the ship, and the
//                       pillars that stand on it: a room draws its columns on these
//   isWeb(x)            whether the frame at x is a deep one
//   lengths(d, x)       [from, to] of each length of the beam under deck d at x
//   beamAt(g, x, ...)   one length of beam, drawn as rolled
//   FRONT_FRAMING       the framing under the boat deck before the house on A, not athwart;
//                       as pieces: 'carling', 'arched web', 'stanchion'
import {existsSync, readFileSync} from 'node:fs';
import {RUNS_AT} from './networks.mjs';
import {plan, deckHalf, inside, stripsAt, A_AFT} from './plan.mjs';
import {edgeHalf} from './sheets.mjs';
import {A_FORE} from './side.mjs';

const T = JSON.parse(readFileSync(new URL('./frames.json', import.meta.url), 'utf8')).x;
export const FRAMES = Object.entries(T).map(([name, x]) => ({name, x})).sort((a, b) => a.x - b.x);
export const between = (a, b) => FRAMES.filter(f => f.x > a && f.x < b);
// Abaft the perpendicular B and C go on over the counter, on frames at the 27 in of those before
// them, named on as in structure/stern.mjs. Inferred: right aft the builders may have led the
// beams out like a fan with the cant frames; no drawing of it is known. FRAMES are the measured ones alone.
export const COUNTER = Array.from({length: 13}, (_, i) => ({name: 150 + i + 'A', x: -.6858 * (i + 1), status: 'inferred'})), NAMED = [...COUNTER].reverse().concat(FRAMES);
export const nearest = x => { const f = NAMED.reduce((m, q) => Math.abs(q.x - x) < Math.abs(m.x - x) ? q : m); return {...f, off: x - f.x}; };
export const middle = x => { const i = Math.min(FRAMES.length - 1, Math.max(1, FRAMES.findIndex(f => f.x > x))); return (FRAMES[i - 1].x + FRAMES[i].x) / 2; };

// Where frames stand along a wall {p, q, e, L} of the ship's side, from its start.
export const along = W => Math.abs(W.e[0]) < .3 ? [] : between(...[W.p[0], W.q[0]].sort((a, b) => a - b)).map(f => ({...f, s: (f.x - W.p[0]) / W.e[0]})).filter(f => f.s > .1 && f.s < W.L - .1);

// The rest of the skeleton as calculated by crew/tools/hull-runs.mjs: 'web frame',
// 'strong beam', 'side stringer', 'girder', 'pillar', 'floor'... Each piece is
// {id, path, size, side, evidence, status}. What is inferred there is inferred here.
// With FRESH_RUNS (networks.mjs) it is the steel of that copy, if the copy has any.
const TRIAL = new URL('hull.json', RUNS_AT); export const HULL_AT = existsSync(TRIAL) ? TRIAL : new URL('../crew/runs/hull.json', import.meta.url);
let made; const all = () => made ??= JSON.parse(readFileSync(HULL_AT, 'utf8'));
export const pieces = (what, a = -Infinity, b = Infinity) => all().runs.filter(r => r.what === what && r.path.some(p => p[0] >= a && p[0] <= b)).map(r => ({...r, evidence: all().groups[r.g]?.evidence, status: all().groups[r.g]?.status}));
const deckOf = r => r.id.split('/')[2];
// The girders under deck d that reach into a to b: {y, from, to} and the piece itself.
export const girdersUnder = (d, a = -Infinity, b = Infinity) => pieces('girder').filter(r => deckOf(r) === d && r.path[0][0] < b && r.path.at(-1)[0] > a).map(r => ({...r, y: r.path[0][1], from: r.path[0][0], to: r.path.at(-1)[0]}));
// Their distances from the middle line, port side positive, each once.
export const linesUnder = (d, a, b) => [...new Set(girdersUnder(d, a, b).map(r => r.y))].sort((p, q) => p - q);
// The pillars that stand on deck d between a and b: {x, y} and the piece itself.
export const pillarsOn = (d, a, b) => pieces('pillar', a, b).filter(r => deckOf(r) === d).map(r => ({...r, x: r.path[0][0], y: r.path[0][1]}));
// The two rails over the engines for the lifting blocks, between bulkheads L and K: rolled, .22 by .32.
// rooms/machinery-engines.mjs draws them, and crew/tools/steel-cross.mjs keeps the runs out of them.
// `section`: boxes [u0, v0, u1, v1] round the middle line of the rail, u athwart, v up.
export const LIFT_RAILS = [-1, 1].map(q => { const z = plan.machinery.drive.room.crane + .14, y = q * 5.2; return {id: `lifting-rail/${q > 0 ? 'port' : 'starboard'}`, what: 'lifting rail', path: [[81.582, y, z], [102.213, y, z]], side: [0, 1, 0], section: [[-.11, -.16, .11, -.14], [-.11, .14, .11, .16], [-.008, -.14, .008, .14]]}; });
// Is the frame at x a deep one (web frame)?
let deep; export const isWeb = x => (deep ??= [...new Set(pieces('web frame').map(r => r.path[0][0]))]).some(w => Math.abs(w - x) < .02);

// Rolled sections, metres. The channel of 10 in is text and drawing (Shipbuilder
// 1911, p. 213 and Fig. 14). Its flange and web are read on Olympic's E 89 (RMG
// 20503). Under the boat deck 6 in is measured (photograph .15, drawing .16), under A
// 7 in comes from the drawing alone: crew/runs/steel-read.json.
export const CHANNEL = {deep: .254, flange: .089, thick: .011, status: 'sister', evidence: 'The Shipbuilder 1911, p. 213 and Fig. 14; RMG 20506 and RMG 20508, Olympic'};
// Covering and plate over the beams of the two raised roofs: planks .05 (trades/deck-wood.mjs) on a
// plate of .007, against .10 on the decks. Inferred from two clear heights in the sale of Olympic, 1935:
// 11 ft 6 in the smoking room, 11 ft 4 in the lounge, under one roof .838 over the boat deck. With .10
// the beams end .023 below the plaster of the smoking room; so they clear both by .02 and .07.
export const ROOF_UNDER = .057;
export const LIGHT = {deep: .152, flange: .089, thick: .010, status: 'sister', evidence: 'P3616 and H1542, Olympic; Fig. 14'};
export const UNDER_A = {...LIGHT, deep: .178, evidence: 'Fig. 14, .182 +-.014; no photograph'};
// B abaft the after well is the deck of the poop, a cover and no part of the main girder:
// 9 in there (RMG 20507, smoking room under it: on 127A and 128A seven readings from toe to toe
// give .231 with the plate 2.679 over the floor by the same camera, .0862 of the height, the ratio
// of E 89, .0861; with the plate at 2.643 that is .228). It was 7 in, read before the camera
// stood. Under the forecastle no beam has been measured; 10 in stands there by the text alone.
// The 9 in ends at the wall between those rooms and the entrance: over the entrance the beams
// are 10 in (RMG 20508: .096 of the height of the plate, .254 under a deck of 2.743).
// `look`: the way the flanges point where that is not the rule of facing(), below.
export const POOP_BEAMS = {...CHANNEL, deep: .2286, look: 1, evidence: 'RMG 20507, Olympic'}, POOP_FORE = 16.4, POOP_END = 23.06;
export const ENTRANCE_BEAMS = {...CHANNEL, look: 1, evidence: 'RMG 20508, Olympic'};
// The text says 10 in "amidships". Under D in the second-class cabins E 89 and E 90 the
// beam is .086 of the height of the plate over the carpet in both pictures, whatever the
// lens; with a deck of 9 ft that is .228 +-.005, 9 in; 10 in would need a deck 3.05 high.
// That 9 in begins where amidships, half her length, ends (x 64.8) is inferred, and no
// other deck and nothing forward has been measured, so those keep 10 in.
export const NINE = {...CHANNEL, deep: .2286, evidence: 'RMG 20503, RMG 20504, Olympic E 89 and E 90; The Shipbuilder 1911, p. 213, "10in. deep amidships"'}, MID_AFT = 64.8;
export const sectionUnder = (d, x) => d === 'D' && x < MID_AFT ? NINE : d === 'boat' || d === 'roof' ? LIGHT : d === 'A' ? UNDER_A : d === 'B' && x < POOP_END ? x < POOP_FORE ? POOP_BEAMS : ENTRANCE_BEAMS : CHANNEL;
// The flanges look away from amidships: forward at 17F to 38F, aft at 64A to 79A
// (Olympic). They turn round between 1A and 1F, for the frames do (Plate VI, read by
// `scantlings`), and a beam lies back to back on its frame: that last step is inferred.
// The flange of a frame on the shell points the other way, toward amidships.
// Under the poop, B abaft the after well, the beams look forward against that rule: RMG 20507
// (126A to 137A) and RMG 20508 (117A to 126A) both look aft and see the upper flange with its
// rivets, the web and the lower flange before it, "DALZELL STEEL" rolled in the web. How the
// frames stand there no picture shows: they keep the rule. Give `d` for a beam.
const TURN = (T['1F'] + T['1A']) / 2; export const facing = (x, d) => d === 'B' && x < POOP_END ? 1 : x < TURN ? -1 : 1, frameFacing = x => -facing(x);

const holes = {}; for (const c of plan.cuts) (holes[c.deck] ??= []).push(c.outline);
// How far out a deck has beams: where the boat deck and A have their full breadth, to the
// plate along the edge; on the narrow terrace at the after end no farther than the walls
// of B, over which the deck reaches out.
export const beamHalf = (d, x) => { const h = deckHalf(d, x); return d === 'A' && x > A_FORE.from && h > 0 ? A_FORE.half(x) : (d === 'boat' || d === 'A') && h > 13 ? edgeHalf(x) : d === 'A' ? Math.max(0, h - A_AFT.rail) : h; };
// Before the front wall of the house on A the boat deck is framed out from the wall, with two
// short beams along it. st0339 (Titanic, starboard, 11 April 1912) by the camera front-of-a:
// the beams of 78F and 79F end on the fore-and-aft members at 7.05 and 5.7 from the middle
// line. Those members have the depth of the beams. At 2.95 stands an arched plate, its lower
// edge `under` the plating as given: along the wall by x, at the post by the distance from
// it. A tee stands at its fore end and one on the middle line (Stuart and st0261 show all
// three from outside, 2.93 and 3.0 apart, .13 to .17 broad). Heights are taken from the
// plating of the photograph, which stands .13 higher than ours. The far ends of the
// members to port are hidden: port follows starboard.
export const FRONT_FRAMING = {
  wall: 199.313, stop: {'78F': 7.05, '79F': 5.7}, post: {x: 201.915, web: .15, table: .13, thick: .0127},
  carlings: [{y: 0, from: 'wall', to: '78F'}, {y: 5.7, from: '78F', to: 'edge'}, {y: 7.05, from: 'wall', to: 'edge'}],
  arch: {y: 2.95, thick: .0095, wall: [[0, .83], [.03, .83], [.07, .71], [.24, .55], [.42, .45], [.70, .36], [1.12, .33]], post: [[.63, .33], [.34, .42], [.17, .52], [0, .65]]},
};
// Where a beam ends short of the side: at a fore-and-aft member that carries its end.
export const stopOf = (d, x) => d === 'boat' ? FRONT_FRAMING.stop[Object.keys(FRONT_FRAMING.stop).find(n => Math.abs(T[n] - x) < .02)] : undefined;
// The outline of the arched plate, [x, depth under the plating], from the wall to the post.
export const archRing = () => { const {arch, wall, post} = FRONT_FRAMING, end = post.x - post.web / 2; return [[wall, 0], ...arch.wall.map(([x, h]) => [wall + x, h]), ...arch.post.map(([x, h]) => [end - x, h]), [end, 0]]; };
// `open(y)` may shut out more: a room that has its own ceiling, or the part under cover.
export function lengths(d, x, {open = () => true, edge = .1, least = .5, step = .1} = {}) {
  if (!stripsAt(d, x).length) return [];
  // Under the boat deck and A they reach the edge of the deck, not the walls (st0399).
  const w = stopOf(d, x) ?? beamHalf(d, x) + (beamHalf(d, x) > deckHalf(d, x) ? .07 : 0) - edge, n = Math.max(1, Math.ceil(2 * w / step)), out = []; let from = null, last = null;
  if (w <= 0) return out;
  for (let i = 0; i <= n; i++) {
    const y = -w + 2 * w * i / n, ok = open(y) && !(holes[d] ?? []).some(o => inside(o, x, y));
    if (ok) { from ??= y; last = y; } if ((!ok || i === n) && from !== null) { if (last - from > least) out.push([from, last]); from = null; }
  }
  return out;
}

// A channel under plating whose under side is at z: web on the station, both
// flanges looking away from amidships, the upper one riveted to the plate.
export function beamAt(g, x, [a, b], z, S = CHANNEL, {step = 1.4} = {}) {
  const {deep, flange, thick} = S, k = S.look ?? facing(x), box = (p, q, z0, z1, o) => g.box([Math.min(x + k * p, x + k * q), a, z0], [Math.max(x + k * p, x + k * q), b, z1], o);
  box(0, thick, z - deep, z, {step, skip: '+z'});
  box(thick, flange, z - deep, z - deep + thick, {step});
  box(thick, flange, z - thick, z, {step, skip: '+z'});
}
