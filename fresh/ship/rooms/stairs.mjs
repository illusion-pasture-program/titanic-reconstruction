// The two first-class staircases, their entrance halls and the lifts.
//
// Places of treads, landings, wells and walls: Titanic's own aligned plans.
// Everything one sees: Olympic, The Shipbuilder 1911, Figs. 73, 74, 77 and 83.
// The text (p. 69) gives the style of William and Mary, oak panelling carved
// "in a few places", wrought iron relieved with bronze flowers, and says that
// the after stair is "in style exactly similar" but runs only from A to C.
import {place, mix, clamp} from '../core.mjs';
import {plan, roomOf, itemsIn, deckZ, sheetOf, ENTRANCE, DOME as OVAL} from '../plan.mjs';
import {oval, FORE_BAYS, AFT_BAYS, BAY_STEPS} from '../lobby.mjs';
import {CAP} from '../props/dome-modillion.mjs';
import {hang} from '../pictures.mjs';
import {middle} from '../steel.mjs';
import {casedDepth, falsely} from '../overhead.mjs';
import {beamsIn, onFrame} from './steel-rooms.mjs';
import {range, relief, rolls, honour, cherub, dropHeight} from './stairs-sculpt.mjs';
import {BEAMS, CASE, F73, F77, F83, NARA, OLY, T, POSTS, PLAIN, PEDESTAL, dist, mirrored, setProp, drop, band, pedestalOn, COVER, COVER_D, COVERED, stepFront, newel, post, finial, column, capital, bowl, inWall, inSlopedWall, raised, tallPanel, broadPilaster, strip, oakWall, entablature, archWindow, squareWindow, oakDoor, beamed, beam, beadReel} from './stairs-parts.mjs';
import {RAU, BAND_UNDER, levelRail, stairRail, easedLine, cheeks} from './stairs-iron.mjs';
import {lobby} from './stairs-lobby.mjs';
import {lifts} from './stairs-lifts.mjs';
import {wicker, settee} from './stairs-seats.mjs';
import {domeIron, RISE, AFTER_IRON} from './stairs-dome.mjs';

const TAU = Math.PI * 2, WARM = [1, .80, .57], HEAD = deckZ('boat', 165.6) + ENTRANCE + .002;   // ceiling over the clock
export const SALE = 'Sale list of Olympic, 1935, lots';
const PORT = {id: 'a-forward-first-class-port-vestibule'}, STAR = {id: 'a-forward-first-class-starboard-vestibule'};
export const rooms = ['grand-entrance', 'grand-port', 'grand-starboard', 'a-entrance', PORT.id, STAR.id, 'a-first-lifts', 'b-first-entrance', 'a-after-entrance'];

const zA = deckZ('A', 160.6), zBoat = deckZ('boat', 160.6), zB = deckZ('B', 160.6), zC = deckZ('C', 160.6), zD = deckZ('D', 160.6), zAft = deckZ('A', 90);
const aim = (eye, yaw, pitch, d = 5) => { const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180; return [eye[0] + d * Math.cos(y) * Math.cos(p), eye[1] + d * Math.sin(y) * Math.cos(p), eye[2] + d * Math.sin(p)]; };
export const FIG73 = {eye: [156.37, -2.25, zA + 1.14], yaw: 32.74, pitch: 6.54, fov: 77};
export const views = {
  stairs: {name: 'Grand staircase, A deck (Fig. 73)', group: 'Boat and A decks', eye: FIG73.eye, target: aim(FIG73.eye, FIG73.yaw, FIG73.pitch), fov: 77},
  stairsBoat: {name: 'Grand staircase, boat deck', group: 'Boat and A decks', eye: [157.3, 4.6, zBoat + 1.6], target: [163.2, -.6, zBoat + .5], fov: 74},
  stairsB: {name: 'Grand staircase, B deck', group: 'B and C decks', eye: [156.6, 3.1, zB + 1.6], target: [163, -.4, zB + 1.3], fov: 74},
  stairsAft: {name: 'After grand staircase, A deck', group: 'Boat and A decks', eye: [86.3, -4.6, zAft + 1.6], target: [92.4, .3, zAft + .9], fov: 74},
  stairsLifts: {name: 'First-class lifts, A deck (Fig. 74)', group: 'Boat and A decks', eye: [170.55, .3, deckZ('A', 170) + 1.5], target: [167.9, .1, deckZ('A', 168) + 1.38], fov: 100},
};
// Take the picture a hall mirrors from its LIGHT part, under the well. The page darkens it
// where a spot gets less (around() in app/scene.wgsl) and never lightens it: taken under the
// boat deck beside the well, it stood 3.5 times too dark round the torch boy, as hard brown spots.
export const probes = {
  'stairs-boat': {lo: [155.6, -8.4, zBoat], hi: [165.9, 8.4, zBoat + 2.5], probe: [160.6, 5.2, zBoat + 1.5]},
  'stairs-A': {lo: [155.6, -8.3, zA], hi: [165.6, 8.3, zA + 2.8], probe: [158.9, 1.5, zA + 1.5]},
  'stairs-B': {lo: [155.6, -8.5, zB], hi: [165.6, 8.5, zB + 2.65], probe: [159.2, 4.6, zB + 1.4]},
  'stairs-aft-A': {lo: [85.2, -8.3, zAft], hi: [95, 8.3, zAft + 2.8], probe: [87.3, 4.0, zAft + 1.5]},
};

// Stars at x 160.44, y 1.93 either side, half under the band, and at 159.48, .99: none
// shows on the middle line (H1575, LoC 13235 and 4724). The one that belongs at 160.44
// on that line would lie before the lowest riser, where the floor is plain. The
// picture runs the other way along the ship, so the row of tiles counts from .49
// further forward; without that a star lay on the middle line at 159.94.
export const TILE = ([x, y]) => [y + .245, x - 160.93 + .245];

// --- one storey of a stair ---------------------------------------------------------
// Numbers taken from the plan record; `lo` and `hi` are the decks it joins.
//
// The plan data fixes where a flight stands, its lowest nosing and its landing
// in plan. It gave each flight a rise of its own, .145 in one and .194 in the
// next. The 1935 list counts 38 nosings from A to the boat deck, 2 x 12 and
// 2 x 7, and Rau's photograph shows the 12: one rise of .156 for both. The
// other storeys come to the same .155 to .156 with the steps below, so each
// has one rise from floor to floor (inferred there). The after stair, B to A: H1576
// counts 11 rises to the landing and H1579 seven from there; one rise of .152 puts
// the landing at 24.02, and H1579 reads it at 23.95 to .03. It had 10 and 6 of two
// heights from the plan data. C to B follows it (inferred).
const STEPS = {A: [12, 7], B: [11, 7], C: [11, 7], D: [13, 8], E: [11, 7]}, AFT_STEPS = {B: [11, 7], C: [11, 7]};
// Half breadth of the landing, to the inner side of its newels. Their axis stands
// .055 further out: .458 of the distance of the columns from the middle line, on five
// plates of Olympic, whatever scale each of them gives (1.45 on H1578, 1.50 on H1577 and
// LoC 4724; 1.34 and 1.365 on Rau's two, that have the columns at 3.0). It was 1.285.
const LANDING = 1.395;
// Half widths of the lowest flight of A, from the ends of the treads on LoC 13235,
// 10900 and 4724. The lowest ends .16 further out, in the round: 5.72 over all, as
// the list has it (18 ft 9).
const FLARE = [2.70, 2.57, 2.29, 2.01, 1.82, 1.68, 1.57, 1.50, 1.46, 1.43, 1.41, LANDING];
// D, H1597: nose of the lowest step at 160.10 and .286 from step to step; ends of the
// first four 3.1, 2.9, 2.64 and 2.44 from the middle.
const FLARE_D = [2.97, 2.79, 2.55, 2.36, 2.20, 2.05, 1.92, 1.80, 1.69, 1.60, 1.51, 1.44, LANDING], FOOT_D = 160.10;
// Middle of the edge of a landing, and how far its ends lie forward of that: H1578.
const LAND_X = 163.53, LAND_BOW = .19;
const sampled = (list, t) => { const v = clamp(t) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(v)); return mix(list[i], list[i + 1], v - i); };
// Edge of the landings of the after stair, 1.83 from the panelling behind them.
// The plan data had 2.27; the forward stair has 1.77. NARA has 1.71 on A, 2.00 on
// B and 1.93 on C, Fig. 83 1.74, the photograph of Olympic's 1.8 to 2.0. The
// lowest step keeps its place, so each tread gains 4 cm.
const AFT_EDGE = 92.375;
// The two doors from the boat-deck hall forward, beside the stair wall, to the passages of the first-class
// cabins and of the officers' quarters. That Titanic had one on each side is drawn on her own plan, NARA
// 5722336; Olympic had the starboard one alone (H1577, H1578; Plate III: the Marconi bedroom to port).
// Its breadth, 2 ft 3 in., is measured on H1577, .69 +-.03. It was .60 after the leaf of the plan, but
// the leaves there are drawn by hand, .6 to .9 long. The case, CASE broad, stands between the end of the
// stair wall and the wall of the cabins, a hair from the former: the whole breadth of the passage.
const DOOR_WIDE = .686;
export const DECK_DOOR = (() => {
  const {walls, leaves} = plan.houses.boat, l = leaves.find(l => l.room === 'grand-entrance' && l.cy > 0), wall = Math.min(...walls.flatMap(w => [w.p, w.q]).filter(([x, y]) => Math.abs(x - l.cx) < .001 && y > 2.5).map(p => p[1])), lo = wall + CASE + .012;
  return {wall, lo, hi: lo + DOOR_WIDE};
})();
function storey(name, from, to) {
  const h = plan.halls.find(h => h.c.name === name && h.c.from === from && h.c.to === to), c = h.c, L = c.landing, t = c.flights[0].treads, w = name === 'grand' && from !== 'E' ? LANDING : L[2][1], x1 = L[2][0], edge = c.flights[1].finish[1]; let x0 = L[0][0];
  // The top tread ends in a straight line of two points, the rest in a curve.
  let front = t.map(q => q.polygon.slice(0, q.polygon.length % 2 ? q.polygon.length - 2 : q.polygon.length / 2)), zs = t.map(q => q.z), up = c.flights[1].treads.map(q => q.z), land = c.z;
  if (name === 'aftGrand') { const a = Math.min(...front[0].map(p => p[0])), m = (AFT_EDGE - a) / (x0 - a); front = front.map(f => f.map(([x, y]) => [a + (x - a) * m, y])); x0 = AFT_EDGE; }
  const straight = front[0].length < 3, steps = (name === 'grand' ? STEPS : AFT_STEPS)[from];
  {
    const [n, m] = steps, rise = (c.top - c.bottom) / (n + m), own = front.map(f => f.at(-1)[1]), wide = name === 'grand' && {A: FLARE, D: FLARE_D}[from] || own.map((y, i) => y + (straight ? 0 : (w + .003 - own.at(-1)) * i / (own.length - 1)));
    const mid = front.map(f => f.length < 3 ? f[0][0] : f[Math.floor(f.length / 2)][0]), foot = name === 'grand' && from === 'D' ? FOOT_D : mid[0], head = straight ? mid.at(-1) : name === 'grand' ? LAND_X : AFT_EDGE - .10 - LAND_BOW, bow = front[0].at(-1)[0] - mid[0];
    front = range(0, 1, n - 1).map(q => { const X = mix(foot, head, q), B = mix(bow, LAND_BOW, q), Y = sampled(wide, q); return straight ? [[X, -Y], [X, Y]] : range(-1, 1, 16).map(u => [X + B * u * u, Y * u]); });
    land = c.bottom + n * rise; zs = range(1, n, n - 1).map(i => c.bottom + i * rise); up = range(1, m, m - 1).map(i => land + i * rise);
  }
  const side = front.map((f, i) => [...f.at(-1), zs[i]]);                  // port end of each front edge
  // `wall`: end of the wall behind the landings. On the boat deck it is the line the plan
  // draws beside the doors to the deck; it stood .13 further out, over the doorway itself,
  // and left the doors no room for their trim (note 183).
  return {wall: name === 'grand' && from === 'A' ? DECK_DOOR.wall : edge + .14, name, from, to, n: zs.length, w, x0, x1, edge, front, zs, side, land, bottom: c.bottom, top: c.top, foot: front[0][Math.floor(front[0].length / 2)][0], up, straight, broad: from === 'A' && name === 'grand', paired: from === 'D' && name === 'grand', lip: LIPS[(name === 'grand' ? '' : 'a') + from]};
}
// Where the floor ends before the well, under the lowest steps: [x on the middle
// line, x at the side of the well]. H1597 looks up at that edge of C: it is bowed
// like the steps, 160.63 at y .6, 160.82 at 1.8, 161.03 at 3.0. On A, B and C it is a
// curve since; at the side it lies as far forward as the round end of the lowest
// step needs it. On D the flight below wants the room, and the edge stays straight.
const LIPS = {A: [160.60, 161.72], B: [160.60, 161.22], C: [160.60, 161.22], D: [161.42, 161.42], aB: [90.0, 90.0], aC: [89.93, 89.93]};
export const lipAt = (k, y) => { const [a, b] = k.lip, v = Math.min(1, Math.abs(y) / k.edge); return a + (b - a) * v ** 1.6; };
// The edge from the port side to the starboard side, `o` metres outside the opening.
export const lipLine = (k, o = 0, n = 14) => (k.lip[0] === k.lip[1] ? [k.edge, 0, -k.edge] : range(k.edge, -k.edge, n)).map((y, i, a) => { const e = .01, m = k.lip[0] === k.lip[1] ? 0 : (lipAt(k, y + e) - lipAt(k, y - e)) / (2 * e), l = Math.hypot(1, m), end = !i || i === a.length - 1; return end ? [lipAt(k, y) - o, y + Math.sign(y) * o] : [lipAt(k, y) - o / l, y + o * m / l]; });
const TURNED = 45 * Math.PI / 180;
export const S = {A: storey('grand', 'A', 'boat'), B: storey('grand', 'B', 'A'), C: storey('grand', 'C', 'B'), D: storey('grand', 'D', 'C'), E: storey('grand', 'E', 'D'), aB: storey('aftGrand', 'B', 'A'), aC: storey('aftGrand', 'C', 'B')};

// Line of the nosings along the port side, from the foot post to the landing.
export function sideLine(k) {
  const start = footPost(k), end = [k.x0, k.w + .055, k.land], p = k.side.map(([x, y, z]) => [x, y + .035, z]).filter(q => q[0] > start[0] + .16 && q[0] < end[0] - .2);
  const [o, t] = k.paired ? [.05, .10] : k.broad ? [.03, .06] : [.10, .35];   // on A it comes athwart and must begin in the post
  const way = [[start[0] + o, mix(start[1], p[0][1], t), p[0][2] - (p[0][0] - start[0] - o) * slopeOf(k)], ...p, [end[0] - .09, end[1], k.land + .0]];
  return k.straight ? way : fair(smoothed(way, 4), .06);   // with 2 the rail showed its corners (stairs-rau-2 27)
}
// The ends of the steps are readings, each a little off, and on A the line turned from 62
// to 26 degrees within .2 m and back again: a corner in the hand rail, where Rau's is one
// even sweep. The line is let spring, as a batten does, to where it bends least, at most
// `far` from the readings; its height follows the slope it had there.
function fair(line, far) {
  const zAt = x => { let i = 1; while (i < line.length - 1 && line[i][0] < x) i++; const [a, b] = [line[i - 1], line[i]]; return mix(a[2], b[2], (x - a[0]) / (b[0] - a[0])); }, l = line.map(p => [p[0], p[1]]);
  const e = l.length - 1, rest = (i, k) => i === 1 ? (2 * l[0][k] + 4 * l[2][k] - l[3][k]) / 5 : i === e - 1 ? (2 * l[e][k] + 4 * l[e - 2][k] - l[e - 3][k]) / 5 : (4 * (l[i - 1][k] + l[i + 1][k]) - l[i - 2][k] - l[i + 2][k]) / 6;
  for (let n = 0; n < 3000; n++) for (let i = 1; i < e; i++) { const c = [0, 1].map(k => rest(i, k) - line[i][k]), d = Math.hypot(...c), m = d > far ? far / d : 1; l[i] = [line[i][0] + c[0] * m, line[i][1] + c[1] * m]; }
  return l.map(([x, y], i) => i && i < l.length - 1 ? [x, y, zAt(x)] : line[i]);
}
// Points added along a line so that it turns evenly.
const smoothed = (p, n) => n < 2 ? p : p.flatMap((b, i) => { if (i === p.length - 1) return [b]; const a = p[i - 1] ?? b, c = p[i + 1], d = p[i + 2] ?? c; return range(0, 1 - 1 / n, n - 1).map(t => [0, 1, 2].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); });
const slopeOf = k => (k.land - k.zs[0]) / (k.x0 - .3 - k.side[0][0]);
// On A its cap is .29 broad, the inner after corner at 161.207, 2.585 (LoC 4724); LoC
// 10900 has its middle at 161.38, 2.58 with the columns at 3.0, which is 2.72 here.
const footPost = k => k.straight ? [k.foot - .08, k.w + .055] : k.broad ? [161.34, 2.71] : k.paired ? [PAIR.x, PAIR.y[0]] : [k.side[0][0] + (k.name === 'grand' ? .14 : .255), k.side[0][1] - .05];
// It stands on the lowest tread, in the bow of its end; before a straight
// flight on the floor (Rau; H1576).
const footZ = k => k.straight || k.paired ? k.bottom : k.zs[0];
// The posts at the ends of each rail and how it meets them: see meeting(). On D
// there is no newel at the foot: the rail eases to the level and runs into the shaft
// of the double column (H1597). The foot newels of the after stair are turned 40 to
// 49 degrees, along the rail (H1576).
const sideRun = k => ({posts: [[k.paired ? 'pairFoot' : 'newel', ...footPost(k), footZ(k), ...k.name === 'aftGrand' ? [-TURNED] : []], ['newelHead', k.x0, k.w + .055, k.land - .12]], how: ['ease', 'shaft']});
// The double column of D beside the foot: x, and the two y (H1597).
const PAIR = {x: 161.0, y: [3.085, 3.435]};
// Middle of the pedestal behind the edge of the lowest step. Rau: its foot
// stands .16 back from the edge.
// Floors at the head of the flights, with their pictures as the halls lay them.
const LANDS = {hall: ['stairsFloor', TILE], plain: ['stairsFloorPlain', p => p], reception: ['restTile', p => p], D: ['receptionCarpet', ([x, y]) => [y, x]]};
// On D its after face stands .10 behind that edge and it is .30 deep (H1597); on A
// the after corners of its foot are at 160.46 to 160.52 (LoC 4724, 10900).
export const PED = .25;
// How far the end of a step goes into the string beside it, to its middle, and how
// deep the string of the middle rail goes under the line of the nosings.
export const IN_STRING = .035, MID_STRING = .22;
export const railY = k => k.edge + .145;
// Height of the tread of the lower flight at a place, and of the upper one at y.
const frontAt = (f, y) => { const v = Math.abs(y), h = f.filter(p => p[1] >= -1e-6); if (h[0][1] > 1e-6) h.unshift([f.length < 3 ? h[0][0] : f[Math.floor(f.length / 2)][0], 0]); let i = 1; while (i < h.length - 1 && h[i][1] < v) i++; const [a, b] = [h[i - 1], h[i]]; return mix(a[0], b[0], (v - a[1]) / (b[1] - a[1])); };
export const treadAt = k => (x, y) => { if (x > k.x0) return k.land; let z; for (let i = 0; i < k.n; i++) if (x >= frontAt(k.front[i], y)) z = k.zs[i]; return z; };
export const upTreadAt = k => (x, y) => { const i = Math.floor((Math.abs(y) - k.w) / (k.edge - k.w) * k.up.length); return i < 0 ? k.land : k.up[Math.min(i, k.up.length - 1)]; };
// A line of [x, y] with a point of its own wherever it crosses one of `ys`.
const withPoints = (line, ys) => line.flatMap((b, i) => { const a = line[i - 1]; if (!i) return [b]; return [...ys.filter(y => (a[1] - y) * (b[1] - y) < 0).sort((p, q) => (p - q) * (b[1] - a[1])).map(y => [mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])), y]), b]; });

function flight(s, k, id, {parent, note, lower = false, cherubHere = false, candle = false, centre = true}) {
  const cover = k.paired ? COVER_D : COVER;
  s.part({id: `${id}/treads`, name: 'Treads and landing', parent, material: cover, ...sheetOf(id.at(-1)), evidence: k.broad ? `${RAU}: 12 to the landing; ${SALE} 3524: 38 nosings, 18 ft 9 at the foot; ${NARA} for the place` : `${sheetOf(id.at(-1)).evidence} for place and outline; ${RAU} for the form`, ...k.broad ? OLY : {status: 'inferred'}, note: k.broad ? 'NARA draws the flare narrower, about 5.2 m at the foot, and only nine steps: it is a sketch of them.' : 'The number of steps is not on any plan. It gives the rise of the flight above.'}, g => {
    g.step = .3;
    const {front, zs, n} = k;
    // Lowest steps run out beyond the foot post in a round end: [half its length, how
    // far out]. On D the first four do (H1597).
    const rounds = k.straight ? [] : k.broad ? [[.36, .16], [.10, .09]] : k.paired ? [[.20, .15], [.17, .11], [.15, .10], [.13, .08]] : k.name === 'grand' ? [[.15, .20], [.12, .10]] : [[.22, .27], [.17, .13]];
    // Straight steps need points along them, or only their buried ends are lit.
    const dense = f => f.length > 2 ? f : range(0, 1, 8).map(t => [mix(f[0][0], f[1][0], t), mix(f[0][1], f[1][1], t)]);
    // Every step ends in the middle of the string, and its sides follow the string:
    // a step that ended at the face left a slit wherever the string bends away
    // from the straight line between two noses (note 51).
    const string = sideLine(k), into = f => {
      // Where the string swings out to the newel, the step runs on until it meets it.
      const [a, b] = f.slice(-2), l = dist(a, b), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], way = [[...footPost(k)], ...string], cross = (u, v) => (u[0] * v[1] - u[1] * v[0]);
      let q = IN_STRING / Math.max(.5, t[1]); for (let i = 1; i < way.length; i++) { const p = way[i - 1], d = [way[i][0] - p[0], way[i][1] - p[1]], w = [p[0] - b[0], p[1] - b[1]], D = cross(t, d); if (Math.abs(D) < 1e-9) continue; const s = cross(w, d) / D, m = cross(w, t) / D; if (m >= 0 && m <= 1 && s > q && s < .45) { q = s; break; } }
      const e = [b[0] + t[0] * q, b[1] + t[1] * q];
      return [[e[0], -e[1]], ...f, e];
    };
    const ends = front.map(dense).map(into), beside = (a, b) => string.filter(p => p[0] > a[0] + .02 && p[0] < b[0] - .02).map(p => [p[0], p[1]]);
    const outer = front.map(dense).map((f, i) => {
      if (i >= rounds.length) return ends[i];
      const [r, b] = rounds[i], end = f.at(-1), round = range(0, Math.PI, 18).map(q => [end[0] + r - r * Math.cos(q), end[1] + b * Math.sin(q)]); if (k.broad && !i) round.push([end[0] + 2 * r - .05, end[1] - .10]);
      return [...[...round].reverse().map(([x, y]) => [x, -y]), ...f, ...round];
    });
    for (let i = 0; i < n; i++) {
      // The pedestal stands on the lowest tread, astride the riser of the second
      // step, which is cut out round it and ends a centimetre inside its sides.
      const round = i === 1 && centre && !k.straight, Yp = .185;
      const f = round ? withPoints(outer[i], [-Yp, Yp]) : outer[i], z = zs[i], low = i ? zs[i - 1] : k.bottom, m = f.length;
      const dir = f.map((_, j) => { const a = f[Math.max(0, j - 1)], b = f[Math.min(m - 1, j + 1)], l = dist(a, b) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
      const at = (o, h) => f.map((p, j) => [p[0] + dir[j][0] * o, p[1] + dir[j][1] * o, h]);
      // Riser, moulding and strip, then the pale top.
      const way = [0]; for (let j = 1; j < m; j++) way.push(way[j - 1] + dist(f[j - 1], f[j]));
      const c0 = f.findIndex(p => Math.abs(p[1] + Yp) < 1e-6), c1 = f.findIndex(p => Math.abs(p[1] - Yp) < 1e-6), nose = at(COVERED, 0).map(p => [p[0], p[1]]);
      for (const [from, to] of round ? [[0, c0], [c1, m - 1]] : [[0, m - 1]]) stepFront(g, (o, h) => at(o, h).slice(from, to + 1), low, z, {flip: true, grain: i * .37, way: way.slice(from, to + 1)});
      g.mat(cover);
      const rear = k.foot + PED + .135, back = i + 1 < n ? ends[i + 1] : [[k.x0 + .002, -k.w - IN_STRING], [k.x0 + .002, k.w + IN_STRING]], port = i >= rounds.length ? beside(nose.at(-1), back.at(-1)) : [], ring = [...round ? [...nose.slice(0, c0 + 1), [rear, nose[c0][1]], [rear, nose[c1][1]], ...nose.slice(c1)] : nose, ...port, ...[...back].reverse(), ...port.map(([x, y]) => [x, -y]).reverse()];
      g.fill(ring, ([x, y]) => [x, y, z], {uv: TILE});
    }
    // Landing: the plain pale stuff of the treads, without joint or star (H1577,
    // H1579). It had the tiles of the halls.
    g.mat(cover); g.fill([[k.x0, -k.w], [k.x1 - .04, -k.w], [k.x1 - .04, k.w], [k.x0, k.w]], ([x, y]) => [x, y, k.land], {uv: TILE});
    // Two flights at right angles, up to the deck on either side.
    mirrored(s, q => {
      const N = k.up.length, d = (k.edge - k.w) / N;
      for (let i = 0; i < N; i++) {
        const y = k.w + d * i, z = k.up[i], low = i ? k.up[i - 1] : k.land, X0 = k.x0 + .005, X1 = k.x1 - .045, Y0 = y - COVERED;   // into the string and the wall
        stepFront(q, (o, h) => [0, .03, .1, .3, .7, .9, .965, 1].map(t => [mix(X1, X0, t), y - o, h]), low, z, {flip: true, grain: i * .37});
        // The last step is the deck itself: the floor of the hall runs on to its
        // nose. In the pale stuff of the treads it looked like a hole in the floor.
        if (i === N - 1) { const [mat, uv] = LANDS[k.name !== 'aftGrand' ? k.to : k.to === 'B' ? 'reception' : 'plain'] ?? LANDS.hall; q.mat(mat); q.fill([[X0, Y0], [X1, Y0], [X1, y + d + .02], [X0, y + d + .02]], ([x, y]) => [x, y, z], {uv}); }
        else { q.mat(cover); q.quad([X0, Y0, z], [X1 - X0, 0, 0], [0, y + d - Y0, 0], {uv: (a, b) => [a, b]}); }
      }
    });
  });
  // Undersides follow the slope.
  s.part({id: `${id}/soffit`, name: 'Panelled underside', parent: `${id}/treads`, material: 'stairsOak', evidence: F73 + ': the raised flight at the right', ...OLY, note: 'Only the edge of the underside shows in the print.'}, g => {
    g.step = .35; const {posts, how} = sideRun(k), line = easedLine(sideLine(k), posts, how), u = .325;
    // On A, B and C it goes on to the bowed edge of the floor, .85 abaft the newel.
    const [l0, l1] = k.lip ?? [0, 0], [X0, , Z0] = line[0], on = l1 > l0 && X0 > l0 + .05 ? range(l0 + .02, X0 - .02, 6).map(x => [x, Math.min(line[0][1], k.edge * Math.min(1, (x - l0) / (l1 - l0)) ** (1 / 1.6)) + .02, Math.max(Z0 - (X0 - x) * slopeOf(k), k.bottom - .02)]) : [];
    const rows = [...on, ...line].map(([x, y, z]) => [[x, y - .02, z - u], [x, y * .5, z - u], [x, 0, z - u], [x, -y * .5, z - u], [x, -y + .02, z - u]]);
    if (!lower) {
      g.loft(rows, {flip: line.at(-1)[0] > line[0][0], uv: (i, j) => [rows[i][j][1], rows[i][0][0]]});
      // Ribs on it.
      for (const e of [-.92, 0, .92]) g.mould([[.05, 0], [.04, .022], [-.04, .022], [-.05, 0]], line.map(([x, y, z]) => [x, y * e, z - u]), {up: [0, 0, -1], step: .5});
    }
    g.box([k.x0 + .004, -k.w - .07, k.land - .30], [k.x1 - .04, k.w + .07, k.land - .05], {bevel: .01, skip: '+z', step: .35});
    g.box([k.x0 - .32, -k.w - .07, k.land - .30], [k.x0 + .02, k.w + .07, k.land - .175], {bevel: .01, skip: '+z+x', step: .35});   // under the highest tread
    raisedCeil(g, k.x0 - .16, -k.w + .16, k.x1 - .2, k.w - .16, k.land - .30);
    mirrored(s, q => {
      // As deep under the line of the nosings as the foot of the string, less .02.
      const deep = BAND_UNDER - .02, a = [k.w - .02, k.up[0] - deep], b = [k.edge + .02, k.top - deep];
      q.mat('stairsOak'); // Points between the edges, which lie buried in the strings, catch the light.
      q.loft([0, .05, .2, .4, .6, .8, .95, 1].map(t => [0, .06, .2, .31, .42, .58, .7, .8, .94, 1].map(v => [mix(k.x1 - .04, k.x0 - .03, v), mix(a[0], b[0], t), mix(a[1], b[1], t)])), {uv: (i, j) => [j / 9 * 1.8, i / 7 * 1.9]});
      // Board behind the string, so that the underside meets it.
      const x = k.x0 - .028, up = .13, ts = [.02, .25, .5, .75, .98].map(t => [mix(a[0], b[0], t), mix(a[1], b[1], t)]);
      q.loft([ts.map(([y, z]) => [x, y, z]), ts.map(([y, z]) => [x, y, z + up])], {flip: true, uv: (i, j) => [i * up, Math.hypot(ts[j][0] - ts[0][0], ts[j][1] - ts[0][1])]});
      // One long sunk panel in it (H1577, LoC 13235): there were three ribs along it.
      const S = t => [mix(a[0], b[0], t), mix(a[1], b[1], t)], p = [[k.x0 + .16, .10], [k.x1 - .20, .10], [k.x1 - .20, .90], [k.x0 + .16, .90]].map(([u, t]) => [u, ...S(t)]);
      q.mould([[.06, 0], [.055, .014], [.035, .020], [.015, .012], [0, .002]], p, {closed: true, up: [0, 0, -1], step: .5});
    });
  });
  // Balustrades, drawn to port and mirrored.
  s.part({id: `${id}/balustrades`, name: 'Wrought-iron balustrades', parent: `${id}/treads`, material: 'stairsIron', evidence: `${F73}; text p. 69`, ...OLY, note: note ?? 'The bays are spaced to fit each length, as they are in the print.'}, g => mirrored(s, q => {
    q.step = .25;
    const low = sideRun(k), top = [k.to === 'D' ? 'stoolD' : 'stool', k.x0, railY(k), k.top];
    stairRail(q, sideLine(k), {parts: 2, ...low}); cheeks(q, easedLine(sideLine(k), low.posts, low.how), treadAt(k));
    // The first nosing lies one rise over the landing, the last is the deck's edge.
    const y0 = k.w + .055 + .10, y1 = railY(k) - .10, z = y => mix(k.up[0], k.top, (y - k.w) / (k.edge - k.w));
    const line = [[k.x0, y0, z(y0)], [k.x0, (y0 + y1) / 2, z((y0 + y1) / 2)], [k.x0, y1, z(y1)]], ends = {posts: [low.posts[1], top], how: ['ease', 'sweep']};
    stairRail(q, line, {band: true, under: BAND_UNDER, ...ends}); cheeks(q, easedLine(line, ends.posts, ends.how), upTreadAt(k));
  }));
  if (centre) s.part({id: `${id}/centre-rail`, name: 'Rail up the middle', parent: `${id}/treads`, material: 'stairsIron', evidence: `${F73}; ${sheetOf(id.at(-1)).evidence}: a double line up the middle`, ...OLY}, g => {
    g.step = .25; const mid = i => k.front[i][Math.floor(k.front[i].length / 2)][0], a = [k.foot + (k.straight ? .315 : .36), 0], b = [k.x0 - .10, 0];
    const x0 = k.straight ? k.foot : mid(0), z = x => k.zs[0] + (x - x0) * (k.land - k.zs[0]) / (k.x0 - .28 - x0);
    // At its foot it sweeps down on the pedestal, at its head up to a slim post.
    // Its string goes down into every tread. At the back of a tread the line of
    // the nosings lies a whole rise over it; the string ended .05 under the line,
    // and one looked through between the two (note 51; closed on H1576).
    const line = [[a[0], 0, z(a[0])], [(a[0] + b[0]) / 2, 0, z((a[0] + b[0]) / 2)], [b[0], 0, Math.min(k.land + .02, z(b[0]))]], ends = {posts: [k.straight ? ['slim', k.foot + .24, 0, k.zs[0]] : ['pedestal', k.foot + PED, 0, k.zs[0]], ['slim', k.x0 - .02, 0, k.land]], how: [k.straight ? 'ease' : 'drop', 'curl']};
    stairRail(g, line, {under: MID_STRING, parts: 2, ...ends}); cheeks(g, easedLine(line, ends.posts, ends.how), treadAt(k), {sides: [1, -1]});
  });
  s.part({id: `${id}/posts`, name: 'Newel posts', parent: `${id}/treads`, material: 'stairsOak', evidence: RAU + ': square posts with carved drops, on each a pineapple in an urn', ...OLY}, g => {
    mirrored(s, q => {
      const [foot, head] = sideRun(k).posts;
      if (!k.paired) { newel(q, ...foot); crown(q, ...foot); }
      newel(q, ...head);
      // On D the posts of the landing carry a round column up to the landing over them (H1597).
      if (k.paired) { const [, x, y, z] = head; q.put('stairs/colLanding', x, y, z); impost(q, x, y, z + COLS.colLanding[0], .245); setProp(q, 'column-capital', 'stairs/capital', x, y, z + COLS.colLanding[0], 0, {scale: .885, with: {form: 'round', order: 'ionic'}}); } else crown(q, ...head);
    });
    // The post at the head of the middle rail, on every landing.
    if (centre) newel(g, 'slim', k.x0 - .02, 0, k.land);
    if (centre && k.straight) { const p = ['slim', k.foot + .24, 0, k.zs[0]]; newel(g, ...p); crown(g, ...p); }
    if (centre && !k.straight) {
      const x = k.foot + PED, z = k.zs[0] + .455; g.put('stairs/pedestal', x, 0, k.zs[0]);
      // Carved in the bowed bay before and behind, and on both sides.
      for (const [w, o, a] of [[.140, .1885, 0], [.150, .2005, 1], [.140, .1885, 2], [.150, .2005, 3]]) drop(g, w, .47, x + o * [1, 0, -1, 0][a], o * [0, 1, 0, -1][a], z, a * Math.PI / 2, 2 + a);   // the drop towards the hall is the maker's 2: Rau
    }
    // On D the middle post carries the great candelabrum (Fig. 77, H1597). It had one
    // on either foot newel, where no newel stands.
    if (candle) { const p = [k.foot + PED, 0, k.zs[0] + PEDESTAL]; setProp(g, 'candelabrum-grand', 'stairs/candelabrum', ...p); g.lamp([p[0], 0, p[2] + .62], WARM, 8, .16); }
    else if (centre && !k.straight && !cherubHere) crown(g, 'pedestal', k.foot + PED, 0, k.zs[0]);
  });
}
// The pineapple in its urn on the head of a post, of one size everywhere: its
// lower leaves stand on the faces of the post, the upper ones on its corners.
const crown = (g, sort, x, y, foot, turn = 0) => setProp(g, 'newel-finial', 'stairs/finial', x, y, foot + (sort === 'pedestal' ? PEDESTAL : POSTS[sort][1]), turn, {scale: 1});
// Moulded panel on a level underside.
function raisedCeil(g, x0, y0, x1, y1, z) {
  g.mould([[.05, 0], [.045, .012], [.02, .022], [0, .012], [0, 0]], [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], {closed: true, up: [0, 0, -1], step: .6});
}

// Oak at the back of the landings. `head` is the height it goes up to. DADO: the rail
// of the uppermost ones over their landing, less the .03 of its top.
const DADO = .845;
//
// Beside a landing with another storey over it the wall has tall panels whose foot rakes
// with the rail and whose head with the flight `over` it: .22, .85 and .22 broad, edges
// 1.31, 1.53, 1.65, 2.50, 2.60 and 2.82 from the middle, heads .27 under the oak of the
// flight (LoC 13235 and Rau, rays on the wall under the starboard flight on A; the foot and
// the inner one: H1597). One raked panel .7 high stood there under bare boards.
const RAKED = [[1.31, 1.53], [1.65, 2.50], [2.60, 2.82]];
function backWall(s, k, id, parent, head, {feature, foot = k.bottom - .1, last = false, arch = false, over} = {}) {
  s.part({id: `${id}/back`, name: 'Panelling behind the landing', parent, material: 'stairsOak', evidence: F73, ...OLY}, g => {
    g.step = .3;
    const y = T - .01, rise = (k.top - k.land) / (k.edge - k.w), s0 = k.up[0] - k.land;
    inWall(g, [k.x1, -k.wall], [k.x1, k.wall], 0, l => {
      const c = l / 2, w = k.w;
      g.mat('stairsOak'); g.panel([l, y], [0, y], foot, head, {step: .3, rows: [k.land - .36, k.land + .205, k.land + .84, k.land + 1.0, head - (last ? .36 : .40), head - .05].map(z => z - foot)});
      // Below the landing.
      for (const [a, b] of [[c - w + .05, c - .05], [c + .05, c + w - .05]]) raised(g, a, foot + .30, b, k.land - .42, y);
      // Middle bay: skirting, low panel and rail.
      // Behind the uppermost landings the rail is .875 to its top (H1577, H1578, LoC 4724).
      const F = k.land, D = F + (last ? DADO : .92), run = (o, z) => g.mould(o.map(([a, b]) => [a, b + z]), [[c + w, y, 0], [c - w, y, 0]], {step: .5});
      run([[.028, 0], [.028, .13], [.018, .15], [.010, .165], [0, .17]], F); run([[0, -.05], [.016, -.045], [.022, -.022], [.040, -.016], [.044, 0], [.034, .012], [.010, .018], [0, .03]], D);
      const mids = arch ? 1.21 : 1.06;            // the pedestals of the two pilasters
      if (last) raised(g, c - mids + .37, F + .256, c + mids - .37, F + .666, y); else raised(g, c - w * .52, F + .24, c + w * .52, D - .12, y);
      if (!last) for (const e of [-1, 1]) raised(g, Math.min(c + e * w * .60, c + e * (w - .06)), F + .24, Math.max(c + e * w * .60, c + e * (w - .06)), D - .12, y);
      const top = last ? head - .31 : head - .34;
      // The carved frieze of the hall goes on over the stair wall (H1577, H1578).
      if (last) entablature(g, [[l, y, 0], [0, y, 0]], head, {carved: !arch});
      const W = .80;
      if (last) for (const e of [-1, 1]) pedestalOn(g, c + e * mids, arch ? .34 : .345, F, D + .03, y);
      if (arch) for (const e of [-1, 1]) broadPilaster(g, c + e * mids, .24, [c + e * 1.04, c + e * 1.38].sort((a, b) => a - b), D + .03, top, y);
      // Beside the clock: face .24 wide, 1.03 to 1.085 from the middle on five plates,
      // its backing to 1.27. The clock piece at its true size stands before the rest.
      else if (last) for (const e of [-1, 1]) broadPilaster(g, c + e * mids, .24, [c + e * .74, c + e * 1.27].sort((a, b) => a - b), D + .03, top, y);
      else for (const e of [-1, 1]) { const x = c + e * (W + .11); strip(g, x, .11, D + .03, top, y); if (!over) strip(g, c + e * (w - .04), .11, D + .03, top, y); const a = Math.min(x + e * .075, c + e * (w - .115)), b = Math.max(x + e * .075, c + e * (w - .115)); raised(g, a + .02, D + .13, b - .02, top - .10, y); }
      feature?.(g, c, D, top, y, W);
      // Side bays: rail and skirting rise with the steps.
      for (const e of [-1, 1]) {
        const at = v => c + e * v, z = v => F + s0 * .9 + (v - w) * rise, a = [at(w), y, 0], b = [at(k.edge), y, 0], p = o => { const r = [[a[0], y, z(w) + o], [b[0], y, z(k.edge) + o]]; return e > 0 ? r.reverse() : r; };
        // On the uppermost landing the rail leaves the slope at the plain pilaster and
        // sweeps in a hollow curve up to the level, .94 over the deck, before the last
        // pilaster (H1577, H1578, LoC 13235).
        const [t0, t1] = arch ? [2.62, 3.0] : [2.60, k.wall - .162], level = k.top + .91, sweep = o => { const l = [...range(w, t0, 4), ...range(t0, t1, 8).slice(1), k.wall].map(v => [at(v), y, v <= t0 ? z(v) + o : v >= t1 ? level : mix(z(t0) + o, level, ((v - t0) / (t1 - t0)) ** 1.8)]); return e > 0 ? l.reverse() : l; };
        g.mat('stairsOak');
        g.mould([[0, -.30], [.028, -.30], [.028, .13], [.018, .15], [.010, .165], [0, .17]], p(0), {step: .4});
        g.mould([[0, -.05], [.016, -.045], [.022, -.022], [.040, -.016], [.044, 0], [.034, .012], [.010, .018], [0, .03]], last ? sweep(DADO) : p(.92), {step: .4});
        const shear = {X: [1, 0, e * rise], Y: [0, 1, 0], Z: [0, 0, 1], o: [at(w), 0, z(w)], flip: false}, W1 = k.edge - w, lo = e > 0 ? .10 : -W1 + .10, hi = e > 0 ? W1 - .10 : -.10;
        // Under the raked rail one panel, which on the uppermost landing ends at 2.20,
        // before the raked foot of the pilaster; a small upright one under the level part.
        g.at(shear, () => { const [a, b] = last ? (e > 0 ? [lo, 2.20 - w] : [w - 2.20, hi]) : [lo, hi]; raised(g, a, .25, b, last ? .70 : .80, y); if (!last && !over) raised(g, lo, 1.04, hi, Math.max(1.3, head - z(k.edge) + .34), y);
          if (over) {
            const slope = (over.top - over.up[0]) / (over.edge - over.w), oak = v => Math.min(over.up[0] - (BAND_UNDER - .02) + (v - over.w) * slope, v < over.w + .10 ? over.land - .30 : 9e9), long = (k.edge - k.w) / 1.62;
            for (const pq of RAKED) { const [p, q] = pq.map(v => k.w + (v - 1.40) * long), top = Math.min(oak(p) - z(p), oak(q) - z(q)) - .27, [a, b] = e > 0 ? [p - w, q - w] : [w - q, w - p]; if (b - a > .4) tallPanel(g, a, 1.04, b, 1.04, top, y); else raised(g, a, 1.04, b, top, y); }
          }
        });
        if (last) {
          const [p, q] = [at(2.66), at(Math.min(k.edge - .10, k.wall - .19))].sort((a, b) => a - b); raised(g, p, z(k.edge - .10) + .22, q, level - .12, y);
          // A tall flat panel that ends .11 under the entablature and at its foot runs
          // along the rail; then a plain pilaster on the raked rail and a thin panel.
          const [v0, v1] = arch ? [1.48, 2.32] : [1.34, 2.235], m = [at(v0), at(v1)], zz = v => z(v) + DADO + .08, u = e > 0 ? [m[0], zz(v0), m[1], zz(v1)] : [m[1], zz(v1), m[0], zz(v0)];
          tallPanel(g, ...u, top - .11, y);
          // The last pilaster stands on a pedestal of its own on the deck, with a
          // Corinthian cap. After the forward stair; H1576 has it at the after one too.
          const X = at(k.wall - .085), foot = k.top + .94, cap = top - .005; pedestalOn(g, X, .16, k.top, foot, y, {out: .05}); drop(g, .10, .46, X, y + .0505, k.top + .47, Math.PI / 2, 1); strip(g, X, .15, foot, cap - .17, y);   // its face is plain (H1577); it had five flutes
          setProp(g, 'column-capital', 'stairs/capital', X, y, cap, 0, {scale: .80, with: {form: 'round', order: 'corinthian'}});
          if (!arch) { const [p, q] = [at(2.70), at(2.84)].sort((a, b) => a - b); raised(g, p, level + .16, q, top - .11, y); }
          for (const [p, q, d] of arch ? [[2.38, 2.50, .028]] : [[2.37, 2.60, .028]]) { const l0 = Math.min(at(p), at(q)), l1 = Math.max(at(p), at(q)); g.mat('stairsOak'); const zf = x => z(e * (x - c)) + DADO + .005, sect = [[l1, 0], [l1, d], [(l0 + l1) / 2, d], [l0, d], [l0, 0]]; g.loft(range(0, 1, 5).map(t => sect.map(([x, o]) => [x, y + o, mix(zf(x), top, t)])), {creaseCol: [1, 3], uv: (i, j) => [sect[j][0], i / 5 * (top - zf(l0))]}); if (d > .02) for (const [o, lo, hi] of [[.012, .150, .128], [.024, .095, .050], [.040, .050, 0]]) g.box([l0 - o, y, top - lo], [l1 + o, y + d + o, top - hi], {bevel: .006}); }
        }
      }
    });
  });
}

// --- edges of the wells -------------------------------------------------------------
// Cased beam under the edge of a well, along any line with the well on the left
// of travel. z(x) is the ceiling. The well face runs up through the deck.
function wellBeam(g, path, ceil, deck, {d = .26, w = .24, closed = false, soffit, room = path} = {}) {
  // `room`: the line of the side to the room, where that is shorter.
  BEAMS.push({sort: 'well', p: path[0].slice(0, 2), q: path.at(-1).slice(0, 2), h: w / 2, z: ceil(path[0][0]), path: path.map(v => v.slice(0, 2)), closed});
  const h = w / 2, up = deck(path[0][0]) - ceil(path[0][0]), lift = p => [p[0], p[1], ceil(p[0])], L = path.map(lift), R = room.map(lift), m = (o, mat, line = L) => { g.mat(mat); g.mould(o, line, {step: .35, closed}); };
  // Room side.
  if (soffit) m([[-h + .02, -d], [h - .01, -d]], soffit, R);
  // Underside, from the well: a bead, a flat of .12, two hollows with a bead between
  // them (stairs-rau-3 28, the beam overhead in Rau's plate). It was one flat board.
  m([...soffit ? [[h - .01, -d]] : [[-h + .02, -d], [-h + .024, -d - .007], [-h + .036, -d - .007], [-h + .040, -d], [-h + .150, -d], [-h + .152, -d + .010], [-h + .164, -d + .016], [-h + .176, -d + .008], [-h + .182, -d + .002], [-h + .192, -d + .002], [-h + .198, -d + .008], [-h + .210, -d + .016], [h - .010, -d + .008], [h - .008, -d]], [h, -d], [h + .012, -d + .015], [h + .012, -d + .03], [h, -d + .04]], 'stairsOak', R);
  band(g, 'beam-leaf-band', R, [h, -d + .04], [h + .004, -.09], {closed});
  m([[h + .004, -.09], [h + .022, -.082], [h + .030, -.06], [h + .052, -.036], [h + .056, -.018], [h + .070, -.014], [h + .070, 0]], 'stairsOak', R);
  // Well side, up to the floor above: a fillet, a broad rounded band, a leaf
  // moulding (Rau).
  const all = up + d, p = all * .40, a = up - .055, b = a - p - .012, leaf = Math.min(.11, all * .26);
  m([[-h, up + .002], [-h - .020, up - .008], [-h - .020, up - .030], [-h - .006, up - .044], [-h - .006, a], ...range(0, Math.PI, 7).map(q => [-h - .006 - Math.min(.055, p * .36) * Math.sin(q), a - p * (1 - Math.cos(q)) / 2]), [-h - .006, b], [-h - .028, b - .008], [-h - .032, b - .026], [-h - .010, b - .040]], 'stairsOak');
  const low = Math.max(-d + .012, b - .040 - leaf);
  band(g, 'beam-leaf-band', L, [-h - .002, low], [-h - .010, b - .040], {closed});
  m([[-h - .002, low], [-h - .012, Math.min(low - .004, -d + .010)], [-h, -d], [-h + .02, -d]], 'stairsOak');
}
// Beam on three sides of the well of a storey, along the bowed edge under its lowest
// steps (lipLine), and the port half of the opening from the wall aft and in.
const rim = (g, k, x1, ceil, deck, d = .22) => wellBeam(g, [[x1, k.edge + .12], ...lipLine(k, .12), [x1, -k.edge - .12]], ceil, deck, {d});
const lipHalf = (k, o = 0) => lipLine(k, o).filter(p => p[1] >= -1e-9).map(([x, y]) => [x, Math.max(0, y)]);

// Brow of the boat-deck well, seen from above: port half from the middle aft.
const brow = plan.wells.forward.brow, boatWell = [...[...brow].reverse().map(([x, y]) => [x, -y]).slice(0, -1), ...brow];
const thin = (p, d) => p.reduce((o, q, i) => { if (!o.length || dist(o.at(-1), q) > d || i === p.length - 1) o.push(q); return o; }, []);
// Move a line to the right of its travel.
const shift = (p, o) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], u = i ? dist(a, q) : 1, v = i < p.length - 1 ? dist(q, b) : 1, m = i ? [(q[1] - a[1]) / u, -(q[0] - a[0]) / u] : null, k = i < p.length - 1 ? [(b[1] - q[1]) / v, -(b[0] - q[0]) / v] : null, A = m ?? k, B = k ?? m, c = A[0] * B[0] + A[1] * B[1], t = o / Math.max(.4, 1 + c); return [q[0] + (A[0] + B[0]) * t, q[1] + (A[1] + B[1]) * t]; });
// Whole edge from the port side of the flights, aft and round to starboard.
const EDGE = 3.022, wellEdge = [[165.6, EDGE], [159.35, EDGE], ...thin([...boatWell].reverse(), .16), [159.35, -EDGE], [165.6, -EDGE]].filter((p, i, a) => !i || dist(p, a[i - 1]) > .03);
const roundWell = o => shift(wellEdge, o);          // o metres outside the opening

// --- floors and ceilings with a well ------------------------------------------------
// Half of a floor or ceiling on the port side, less the well.
function halves(s, ring, well, lift, opts) {
  const port = clip(ring), holes = well;
  const ring2 = [...port, ...[...holes].reverse()].filter((p, i, a) => dist(p, a[(i + a.length - 1) % a.length]) > 1e-4);
  mirrored(s, (q, e) => q.fill(ring2, lift, opts.uv ? {...opts, uv: ([x, y]) => opts.uv([x, y * e])} : opts));
}
// The part of a symmetrical ring at y > 0, from the forward end round to aft.
function clip(ring) {
  const out = []; const n = ring.length;
  for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n]; if (p[1] >= 0) out.push(p); if (p[1] < -1e-6 && q[1] > 1e-6 || p[1] > 1e-6 && q[1] < -1e-6) out.push([mix(p[0], q[0], p[1] / (p[1] - q[1])), 0]); }
  // Start with the crossing at the forward end.
  const i = out.reduce((b, p, k) => p[1] < 1e-6 && p[0] > (out[b][1] < 1e-6 ? out[b][0] : -1) ? k : b, out.findIndex(p => p[1] < 1e-6));
  return [...out.slice(i), ...out.slice(0, i)];
}

// Room walls, each with doors and windows from the plan.
function roomWalls(s, id, name, parent, {H, only, window = 'arch', port = false, keep = () => [], cut, note, evidence, carvedFrieze = false, single = false, white = 0, pilasters = [], doorHead = () => 0, doorway} = {}) {
  // `doorway(w, o, a)`: {a, b} of the clear way between the posts, on the piece from `a`.
  // `pilasters`: [x, y] where a girder comes down on a wall. `doorHead(w)`: how high the
  // doors of a wall are, where a photograph has them higher than the plan data.
  const r = roomOf(id); H ??= r.height;
  r.walls.forEach((w, i) => {
    if (only && !only(w, i)) return;
    const pieces =cut?.(w) ?? [[0, w.length]];
    s.part({id: `${name}-${i}`, name: 'Oak panelling', parent, material: 'stairsOak', evidence: evidence ?? `${F73}; openings from ${NARA}`, ...OLY, note}, g => {
      g.step = .3;
      // At an outer corner the lining runs on to meet its neighbour.
      const N = r.walls.length, turnsOut = (u, v) => (u.q[0] - u.p[0]) * (v.q[1] - v.p[1]) - (u.q[1] - u.p[1]) * (v.q[0] - v.p[0]) < -1e-6, own = pieces.map(([a, b]) => [a < .01 && turnsOut(r.walls[(i + N - 1) % N], w) ? -T : a, b > w.length - .01 && turnsOut(w, r.walls[(i + 1) % N]) ? b + T : b]);
      for (const [a, b] of own) {
        const e = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], P = t => [w.p[0] + e[0] * t, w.p[1] + e[1] * t], holes = w.openings.filter(o => o.a > a - .01 && o.b < b + .01).map(o => ({...o, a: o.a - a, b: o.b - a, hi: o.type === 'door' && doorHead(w) || o.hi, ...o.type === 'door' && doorway?.(w, o, a)})), open = w.open.filter(o => o[1] > a && o[0] < b).map(([m, n]) => ({a: Math.max(0, m - a), b: Math.min(b, n) - a, lo: 0, hi: H}));
        // Corners: a wall that meets another inside the room starts at its face.
        inSlopedWall(g, P(a), P(b), r.floor, l => {
          // The carved friezes of two walls meet at their faces, .09 out.
          oakWall(g, l, H, {holes: [...holes, ...open], keep: keep(w, a), carvedFrieze, single, white, pilasters: pilasters.map(([x, y]) => [(x - w.p[0]) * e[0] + (y - w.p[1]) * e[1], (x - w.p[0]) * e[1] - (y - w.p[1]) * e[0]]).filter(([t, off]) => Math.abs(off) < .5 && t > a + .12 && t < b - .12).map(([t]) => t - a), corners: [Math.abs(a) < .001 ? T + .03 : 0, Math.abs(b - w.length) < .001 ? T + .03 : 0], out: [a < -.001, b > w.length + .001]});
          for (const o of holes) g.at(place((o.a + o.b) / 2, 0, o.lo), () => {
            const wd = o.b - o.a, h = o.hi - o.lo;
            if (o.type === 'door') oakDoor(g, wd, h, {port, glazed: single && wd > 1.3, carvedCase: single});
            else if (window === 'arch') archWindow(g, wd, h, {deep: single}); else squareWindow(g, wd, h);
          });
        });
      }
    });
  });
}

// Leaves out the bare ground round a piece of carving.
const carved = h => (u, v) => h(u, v) > .0025;
// By day the clock stands at 10.53, as in Rau's picture. Before the night begins
// it is set on by 47 minutes, to 11.40, and keeps time from there (#1666).
export const CLOCK = {with: {time: '10.53'}, night: [{t: -600, drive: 'set', to: 47 / 60}, {t: 0}]};
// Height of the whole surround: the survivor's 112 inches (#2401).
export const CLOCK_PIECE = 2.825;
// Round-headed carved frame with the clock, on the uppermost landing.
function clockPiece(s, k, parent) {
  // Two objects on the middle bay: the surround, and the clock in it. Each has
  // its origin on the wall behind its middle. The surround stands on the rail at its
  // true size: six prints put the foot at 28.20 to 28.24 and measure it 1.46 to 1.62
  // over the capitals. It was .8655 of that under a ceiling .24 too low.
  const back = k.x1 - (T - .01), foot = k.land + DADO + .03, H = CLOCK_PIECE, size = {width: 0, height: H};
  s.part({id: 'stairs/clock-frame', name: 'Carved arch round the clock', parent, material: 'stairsCarved', evidence: `${RAU}; ${F73}`, ...OLY}, g => setProp(g, 'clock-surround', 'stairs/clock-surround', back, 0, foot + H / 2, Math.PI, {with: size}));
  s.part({id: 'stairs/clock', name: '“Honour and Glory crowning Time”', parent: 'stairs/clock-frame', material: 'stairsCarved', evidence: `${F73}; text p. 69: a clock with a female figure on either side`, ...OLY}, g => setProp(g, 'clock-honour-glory', 'stairs/clock', back, 0, foot + 1.160 * H / 2.825, Math.PI, {...CLOCK, scale: H / 2.445}));   // middle of the opening (#1468, #2401)
}
function clockKinds(s) {
  const k = S.A, D = k.land + .92, H = HEAD - .31 - D - .06, W = .68, r = .56, sp = H - r - .10;
  s.kind('stairs/clock-surround', {material: 'stairsCarved', evidence: F73, ...OLY, note: 'Swags, drops and corner scrolls stand where the print shows them. Their detail is inferred.'}, g => g.at(place(0, 0, -H / 2, -Math.PI / 2), () => {
    g.mat('stairsOak'); g.step = .2;
    // Side strips under the arch and the arch itself.
    for (const e of [-1, 1]) { const x = e * (W - .06); strip(g, x, .12, 0, sp + .05, 0); raised(g, x - .035, .14, x + .035, sp - .07, .028, {bold: .6}); }
    g.mould([[.10, 0], [.10, .035], [.085, .052], [.06, .05], [.05, .065], [.02, .06], [0, .03], [0, 0]], range(Math.PI, 0, 22).map(q => [r * Math.cos(q), 0, sp + .05 + r * Math.sin(q)]), {up: [0, 1, 0], step: .5});
    g.at(place(0, .05, sp + .05 + r), () => { g.mat('stairsCarved'); g.box([-.05, 0, -.10], [.05, .05, .12], {bevel: .015}); });
    g.mat('stairsCarved');
    // Ground of the arch with swags; side drops; shell below the clock.
    const pw = r * 2 - .02, ph = sp + .05 + r - 1.62;
    void ph;
    const swag = []; const cx = r - .01, base = 1.50;
    const S1 = (x0, z0, x1, z1, a, b = a, l = 0) => swag.push([x0 + cx, z0 - base, x1 + cx, z1 - base, a, b, l]);
    for (const e of [-1, 1]) {
      for (let i = 0; i <= 12; i++) { const t = i / 12, x = e * mix(.03, .40, t), z = sp + .43 - .30 * t + .0 - .17 * Math.sin(t * Math.PI); S1(x, z, x, z, .026 + .020 * Math.sin(t * Math.PI)); if (i % 2) for (const f of [-1, 1]) S1(x, z, x + f * .03, z + .05 * f, .012, .005, .006); }
      for (let i = 0; i < 6; i++) S1(e * (.41 + .01 * (i % 2)), sp + .10 - i * .05, e * (.41 + .01 * (i % 2)), sp + .10 - i * .05, .030 - .003 * i);
      for (let i = 0; i < 5; i++) S1(e * .05, sp + .46 - i * .03, e * (.10 + .05 * i), sp + .47 - i * .012, .012, .006, .004);
      S1(e * .10, sp + .20, e * .24, sp + .06, .030, .016); S1(e * .24, sp + .06, e * .34, sp + .10, .016, .010);
    }
    S1(0, sp + .46, 0, sp + .30, .045, .030, .01); S1(0, sp + .28, 0, sp + .10, .028, .040); for (const e of [-1, 0, 1]) S1(0, sp + .12, e * .10, sp + .02, .020, .010, .006);
    const f = rolls(swag, .008), arch = (u, v) => { const x = u - cx, z = v + base; return z < sp + .05 || x * x + (z - sp - .05) ** 2 < r * r; };
    relief(g, -cx, base, cx, sp + .05 + r, .006, f, .0118, {mask: (u, v) => arch(u, v)});
    for (const e of [-1, 1]) {
      // Drops beside the frame.
      const d = []; for (let i = 0; i < 15; i++) { const z = 1.36 - i * .068, q = .017 + .009 * Math.sin(i * 2.1) + .004; d.push([.05 + .008 * Math.sin(i * 1.7), z, .05, z, q, q]); for (const v of [-1, 1]) d.push([.05, z + .01, .05 + v * .034, z + .03, .010, .004]); }
      relief(g, e * .47 - .05, .16, e * .47 + .05, 1.50, .006, rolls(d, .005), .0118, {mask: carved(rolls(d, .005))});
      // Scrolled corners over the arch.
      const c = []; for (let i = 0; i < 22; i++) { const t = i / 21, a = Math.PI * (.3 + 2.6 * t), q = .10 * (1 - .8 * t); c.push([.17 + q * Math.cos(a), .19 + q * Math.sin(a), .17 + q * Math.cos(a), .19 + q * Math.sin(a), .020 * (1.1 - .5 * t), .020 * (1.1 - .5 * t)]); }
      for (let i = 0; i < 6; i++) c.push([.08 + .02 * i, .10 - .01 * i, .10 + .03 * i, .02 + .05 * i, .016, .008]);
      const sc = rolls(c, .006), x0 = e > 0 ? W - .28 : -W - .02;
      relief(g, x0, H - .32, x0 + .30, H - .01, .004, (u, v) => sc(e > 0 ? u : .30 - u, v), .010, {mask: (u, v) => { const x = x0 + u, z = H - .32 + v; return sc(e > 0 ? u : .30 - u, v) > .0025 && x * x + (z - sp - .05) ** 2 > (r + .10) ** 2; }});
    }
    // Shell and gadroons under the clock.
    const sh = []; for (let i = -7; i <= 7; i++) { const a = i / 7 * 1.25; sh.push([.40 + .06 * Math.sin(a), .30, .40 + .37 * Math.sin(a), .30 - .25 * Math.cos(a) * .92, .010, .024]); }
    for (const e of [-1, 1]) { sh.push([.40 + e * .10, .29, .40 + e * .26, .22, .030, .014, .012]); sh.push([.40 + e * .26, .22, .40 + e * .33, .28, .016, .010, .010]); } sh.push([.40, .28, .40, .20, .055, .035, .012]);
    relief(g, -.40, .02, .40, .34, .0, rolls(sh, .006), .0118, {mask: carved(rolls(sh, .006))});
    // Frame and shelf round the panel of the clock.
    const w = .80, t = 1.16, z = .35;
    g.mat('stairsOak'); g.box([-w / 2 - .02, 0, z - .02], [w / 2 + .02, .020, z + t + .02], {});
    g.mould([[.075, 0], [.075, .045], [.060, .062], [.040, .060], [.030, .045], [.012, .048], [0, .034], [0, .018]], [[-w / 2, 0, z], [-w / 2, 0, z + t], [w / 2, 0, z + t], [w / 2, 0, z]], {closed: true, up: [0, 1, 0], step: .5});
    g.box([-w / 2 - .10, 0, z + t + .07], [w / 2 + .10, .085, z + t + .10], {bevel: .008}); g.box([-w / 2 - .09, 0, z - .11], [w / 2 + .09, .075, z - .07], {bevel: .008});
  }));
  s.kind('stairs/clock', {material: 'stairsCarved', evidence: `${F73}; text p. 69: a clock with a female figure on either side`, ...OLY, note: 'The pose of the figures is read from a print about 85 dots wide.'}, g => g.at(place(0, 0, -.58, -Math.PI / 2), () => {
    const w = .80, t = 1.16, z = 0, {h, clock} = honour(w, t); g.step = .2;
    g.mat('stairsCarved'); relief(g, -w / 2, z, w / 2, z + t, .018, h, .0076);
    const [cx, cz, cr] = clock, ring = (R, o) => Array.from({length: 40}, (_, i) => { const a = -i / 40 * TAU; return [cx - w / 2 + R * Math.cos(a), .018 + o, z + cz + R * Math.sin(a)]; });
    g.mat('stairsGilt'); g.loft([ring(cr + .012, .012), ring(cr + .012, .034), ring(cr + .004, .040), ring(cr - .008, .036), ring(cr - .010, .026)], {closeU: true, flip: true, creaseRow: [1]});
    g.mat('stairsDial'); const face = (R, o) => ring(R, o).map(p => g.vertex(p, [0, 1, 0], [.5 - (p[0] - cx + w / 2) / (2 * cr - .016), .5 + (p[2] - z - cz) / (2 * cr - .016)])), v = face(cr - .008, .033), m = face(cr * .55, .036), o = g.vertex([cx - w / 2, .055, z + cz], [0, 1, 0], [.5, .5]); v.forEach((a, i) => { const j = (i + 1) % 40; g.tri(o, m[i], m[j]); g.tri(m[i], a, v[j]); g.tri(m[i], v[j], m[j]); });
  }));
}
// Oil paintings on the lower landings, each in an oak frame with garlands of
// fruit down both sides and a scrolled crest. Four canvases and the lots name
// the subjects. They are painted anew by Codex after the survivors (pictures.mjs,
// crew/art.json); the portrait is lost, and ours is an invented man.
// [name, number, width over height, evidence]
const SURV = 'found/survivors/', PAINT = {
  landscape: ['Landscape with a ruin', 0, .83, `${SALE} 3525; ${SURV}ro_landscapewithruinpainting.jpg`],
  nymphs: ['Nymphs bathing', 1, .74, `${SALE} 3527; ${SURV}ro_nymphspainting.jpg`],
  portrait: ['Portrait of a man', 2, .78, `${SALE} 3528: a half-length male portrait. The canvas is lost`],
  flowers: ['Flower piece', 3, 29 / 36, `${SALE} 3531: 36 in. by 29 in.; ${SURV}ro_flowerspainting.jpg`],
  peasants: ['Landscape with peasants', 4, 29 / 54, `${SALE} 3534: 54 in. by 29 in.; ${SURV}ro_musicianspainting.jpg, marked for ship 400`],
};
function painting(s, k, id, parent, what, head) {
  const [name, cell, shape, evidence] = PAINT[what], y = T - .01, z0 = k.land + 1.02, room = head - .34 - z0, h = Math.min(what === 'peasants' ? 1.37 : .914, room - .26), w = h * shape, c = 3, z = z0 + .07;
  s.part({id: `${id}/painting`, name, parent, material: 'artOil', evidence, ...OLY, note: (what === 'portrait' ? 'The canvas is lost: this is an invented man, painted by Codex.' : 'Painted anew by Codex after the canvas that survives.') + ' The list dates from 1935, so that it hung here in 1912 is likely, not certain.'}, g => inWall(g, [k.x1, -3], [k.x1, 3], 0, () => {
    g.step = .2; hang(g, {landscape: 'ruin', peasants: 'musicians'}[what] ?? what, [c + w / 2, y + .030, z], [-w, 0, 0], [0, 0, h], {step: .2});
    // The frame is an object, made for each size of picture. Its origin lies on
    // the wall behind the middle of the picture.
    const size = {width: +w.toFixed(3), height: +h.toFixed(3)}, kind = `stairs/picture-frame-${what}-${Math.round(h * 1000)}`;
    if (!g.props?.make(g, 'picture-frame-landing', {with: size}).kind) g.kind(kind, {material: 'stairsCarved', evidence: `${SURV}ro_flowerspainting.jpg: the garlands and the crest`, ...OLY}, q => q.at(place(0, 0, -h / 2, -Math.PI / 2), () => pictureFrame(q, w, h, cell)));
    setProp(g, 'picture-frame-landing', kind, c, y, z + h / 2, Math.PI / 2, {with: size});
  }));
}
// Carved arch on the uppermost after landing with a clock in a case in it (H1576, H1579),
// where the forward stair has Honour and Glory. Heights over A deck, from the end wall
// of the photograph of Olympic's: pilasters 1.70 over all, their outer edges .79 from
// the middle, imposts at 1.64, the crown under the entablature. The case is .56 to .62
// wide and .79 to .89 high, from z 25.96 to 26.75, its cornice .69 wide and the white
// dial .22 across with Roman numerals. A picture on a rod was read there from a
// small print before these two were found.
export const ARCH = {spring: 1.64, r: .57, ring: .163, out: .775, wide: .82, clock: {w: .59, h: .84, middle: 1.29, cornice: .69, dial: .22}};
function afterArch(s, k, id, parent, head) {
  const A = deckZ('A', 94), {spring, r, ring, out, wide, clock} = ARCH, y = T - .01, c = 3, sp = A + spring, top = head - .315, foot = k.land + DADO + .03, evidence = 'the arch of Olympic’s itself, off its wall (titanic-references, found/survivors/ro_adeckaftgrand.jpg); in place H1576 and H1579', at = f => g => inWall(g, [k.x1, -3], [k.x1, 3], 0, () => { g.step = .2; f(g); });
  s.part({id: id + '/arch', name: 'Carved arch on the landing', parent, material: 'stairsCarved', evidence, ...OLY, note: 'Profiles, pilasters, key and carved corners traced from the photograph of the survivor, .0033 to a dot. The depth of the carving is inferred.'}, at(g => {
    for (const e of [-1, 1]) {
      // A shaft with a sunk panel in a twisted bead, a plain foot under a slope of
      // three members, a thin ring, a plain neck, egg and dart under a crisp plate.
      const x = c + e * (r + out) / 2, h = (out - r) / 2, f = y + .030, p = [x - h + .034, x + h - .030], z0 = foot + .20, z1 = sp - .235, round = (o, z) => g.mould(o, [[x + h, y, z], [x - h, y, z]].flatMap(([a, b, z], i) => i ? [[a, f, z], [a, b, z]] : [[a, b, z], [a, f, z]]), {step: 1});
      g.mat('stairsOak'); for (const [a, b, u, v] of [[x - h, x + h, foot, z0], [x - h, x + h, z1, sp], [x - h, p[0], z0, z1], [p[1], x + h, z0, z1]]) g.box([a, y, u], [b, f, v], {skip: '-y-z+z', step: .5});
      g.quad([p[1], f - .016, z0], [p[0] - p[1], 0, 0], [0, 0, z1 - z0], {step: .4, uv: (s, t) => [s, t]});
      g.mat('stairsLeafRail'); g.mould([[.002, 0], [-.002, .006], [-.009, .007], [-.015, .001], [-.017, -.016]], [[p[0], f, z0], [p[0], f, z1], [p[1], f, z1], [p[1], f, z0]], {closed: true, up: [0, 1, 0], step: .6});
      g.mat('stairsOak'); round([[.024, 0], [.024, .115], [.020, .125], [.020, .140], [.010, .158], [.004, .180], [0, .196]], foot);
      round([[0, 0], [.012, .006], [.014, .016], [.004, .024], [0, .026]], sp - .190); round([[.002, 0], [.010, .010], [.012, .014]], sp - .096);
      g.mat('stairsLeafRail'); round([[.012, 0], [.022, .014], [.026, .034]], sp - .082); g.mat('stairsOak'); round([[.026, 0], [.042, .010], [.044, .040], [.040, .048], [-h, .048]], sp - .048);
    }
    // The arch itself, off its wall and square on in the photograph of the survivor: a
    // leaf moulding outside, a broad flat band, a twisted bead inside. .163 broad, outer
    // edge .73 from the middle. The scale is the clock case, .572 wide.
    const bow = range(Math.PI, 0, 36).map(q => [c + r * Math.cos(q), y, sp + r * Math.sin(q)]), arc = o => g.mould(o, bow, {up: [0, 1, 0], step: .5});
    g.mat('stairsOak'); arc([[ring, 0], [ring, .034], [ring - .004, .040]]); arc([[ring - .034, .040], [ring - .038, .030], [.030, .030], [.028, .036]]); arc([[.004, .036], [0, .030], [0, 0]]);
    g.mat('stairsLeafRail'); arc([[ring - .004, .040], [ring - .012, .050], [ring - .026, .050], [ring - .034, .040]]); arc([[.028, .036], [.022, .043], [.010, .043], [.004, .036]]);
    // The plain field has a fine line round it, .08 inside the arch.
    g.mat('stairsOak'); const n = r - .083; g.mould([[.008, 0], [.006, .004], [0, .002], [-.006, .004], [-.008, 0]], [[c - n, y, foot + .16], ...range(Math.PI, 0, 28).map(q => [c + n * Math.cos(q), y, sp + n * Math.sin(q)]), [c + n, y, foot + .16]], {closed: true, up: [0, 1, 0], step: .5});
    // Corners over the arch, traced from the same photograph in dots of its upper left
    // part at 5:1; the arch stands on 1340 and its middle on 1260. Two flowers in
    // scrolls, leaves and stalks toward the key, husks down to the impost.
    const l = [], H = top - sp, R = r + ring, S = .000652, at2 = (X, Y) => [(1260 - X) * S, (1340 - Y) * S], roll = (X0, Y0, X1, Y1, r0, r1 = r0, lift = 0) => l.push([...at2(X0, Y0), ...at2(X1, Y1), r0 * S, r1 * S, lift]);
    const coil = (X, Y, q0, q1, a0, a1, w0, w1) => { for (let i = 0; i < 26; i++) { const t = i / 25, a = mix(a0, a1, t), q = mix(q0, q1, t); roll(X + q * Math.cos(a), Y + q * Math.sin(a), X + q * Math.cos(a), Y + q * Math.sin(a), mix(w0, w1, t)); } };
    const flower = (X, Y, q, n) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; roll(X + q * .35 * Math.cos(a), Y + q * .35 * Math.sin(a), X + q * .78 * Math.cos(a), Y + q * .78 * Math.sin(a), q * .20, q * .27, .003); } roll(X, Y, X, Y, q * .33, q * .33, .008); };
    const sprig = (X, Y, a, n, w) => { for (const [o, k] of [[-.8, .62], [-.4, .86], [0, 1], [.4, .86], [.8, .62]]) roll(X, Y, X + n * k * Math.cos(a + o), Y + n * k * Math.sin(a + o), w, w * .4, .003); };
    flower(175, 335, 66, 10); flower(590, 200, 52, 7); flower(205, 660, 50, 6); flower(420, 350, 34, 6); flower(345, 440, 40, 6);
    coil(355, 255, 118, 40, Math.PI * 1.02, Math.PI * 3.1, 20, 11); coil(355, 250, 88, 62, Math.PI * 1.1, Math.PI * 1.9, 10, 8); coil(595, 205, 92, 72, Math.PI * .95, Math.PI * 2.75, 13, 8);
    for (const [X, Y, a, q, w] of [[235, 215, -2.2, 95, 15], [250, 190, -1.7, 70, 12], [330, 290, .6, 80, 15], [370, 215, 1.2, 70, 13], [495, 215, -1.8, 100, 13], [250, 430, .2, 85, 15], [180, 500, 1.9, 90, 15], [235, 500, 1.1, 95, 15], [290, 545, 2.2, 80, 15], [150, 590, 2.0, 60, 12], [250, 640, 2.4, 60, 13], [165, 760, 1.7, 70, 14], [680, 175, .7, 95, 13], [745, 165, .2, 95, 13], [700, 155, -.35, 100, 9]]) sprig(X, Y, a, q, w);
    for (const [X0, Y0, X1, Y1, a, b] of [[430, 455, 575, 300, 12, 20], [470, 430, 560, 330, 9, 14], [400, 470, 510, 410, 10, 13], [820, 180, 1005, 135, 9, 17], [800, 160, 925, 122, 7, 11], [130, 740, 130, 800, 27, 20], [180, 800, 200, 730, 13, 9], [130, 890, 130, 940, 27, 19], [165, 900, 175, 880, 9, 6], [110, 960, 110, 1005, 19, 13], [104, 1015, 100, 1070, 9, 6]]) roll(X0, Y0, X1, Y1, a, b, .002);
    coil(130, 840, 30, 30, 0, TAU, 9, 9);
    const f = rolls(l, .004); g.mat('stairsCarved');
    for (const e of [-1, 1]) relief(g, e > 0 ? c + .10 : c - wide, sp + .12, e > 0 ? c + wide : c - .10, top, y - .002, (u, v) => f(e > 0 ? u + .10 : wide - u, v + .12) * 2.2, .0062, {mask: (u, v) => { const q = e > 0 ? u + .10 : wide - u; return q ** 2 + (v + .12) ** 2 > R * R && f(q, v + .12) > .002; }});
    // The key: a console that tapers from .156 to .124, leaves between three reeds,
    // rolled over at its head and with a small bound roll at its foot.
    const k1 = sp + .876, k0 = sp + .548, K = z => mix(.062, .078, (z - k0) / (k1 - k0)), D = z => { const t = (z - k0) / (k1 - k0); return .052 + .030 * t + .022 * Math.exp(-(((t - .94) / .10) ** 2)) + .016 * Math.exp(-(((t - .09) / .07) ** 2)); }, hs = range(k0, Math.min(k1, top), 26), us = range(-1, 1, 36);
    const deep = (u, z) => { const t = (z - k0) / (k1 - k0), reed = Math.max(...[[0, .10], [-.93, .07], [.93, .07]].map(([m, w]) => Math.sqrt(Math.max(0, 1 - ((u - m) / w) ** 2)))) * .008, o = Math.min(1, Math.abs(Math.abs(u) - .5) / .34), vein = t > .2 ? .005 * (1 - o * o) * (.55 + .45 * Math.sin(t * 60 + Math.abs(Math.abs(u) - .5) * 14)) : .004 * Math.abs(Math.cos(u * 9)); return D(z) + reed + vein; };
    g.loft(hs.map(z => [[1, 0], ...us.map(u => [-u, 1]), [-1, 0]].map(([u, k], i, a) => [c + u * K(z), k ? y + deep(u, z) : y, z])), {creaseCol: [1, us.length]});
    for (const z of [hs[0], hs.at(-1)]) g.quad([c - K(z), y, z], [2 * K(z), 0, 0], [0, D(z), 0], {back: z === hs[0]});
  }));
  // The case is an object, its origin on the wall behind its middle.
  s.kind('stairs/clock-after', {material: 'stairsOak', evidence: 'H1576, H1579', ...OLY, note: 'Stand-in until the case is made: outline, cornice and dial as measured, the carving left out.'}, g => g.at(place(0, 0, 0, -Math.PI / 2), () => {
    const {w, h, cornice, dial} = clock, z0 = -h / 2, z1 = h / 2, R = dial / 2, d = .10; g.step = .2; g.mat('stairsOak');
    g.box([-w / 2, 0, z0 + .10], [w / 2, d, z1 - .08], {bevel: .006}); g.box([-w / 2 - .02, 0, z0], [w / 2 + .02, d + .02, z0 + .10], {bevel: .010});
    for (const [o, a, b] of [[.012, .080, .055], [(cornice - w) / 4 + .006, .055, .030], [(cornice - w) / 2, .030, 0]]) g.box([-w / 2 - o, 0, z1 - a], [w / 2 + o, d + o, z1 - b], {bevel: .005});
    raised(g, -w / 2 + .05, z0 + .14, w / 2 - .05, -.12, d, {bold: .7});
    const ring = (q, o) => Array.from({length: 32}, (_, i) => { const a = -i / 32 * TAU; return [q * Math.cos(a), d + o, .10 + q * Math.sin(a)]; });
    g.mat('stairsGilt'); g.loft([ring(R + .022, 0), ring(R + .020, .016), ring(R + .008, .020), ring(R, .008)], {closeU: true, flip: true});
    g.mat('stairsDial'); const v = ring(R + .001, .009).map(p => g.vertex(p, [0, 1, 0], [.5 - p[0] / dial, .5 + (p[2] - .10) / dial])), o = g.vertex([0, d + .010, .10], [0, 1, 0], [.5, .5]); v.forEach((a, i) => g.tri(o, a, v[(i + 1) % 32]));
  }));
  s.part({id: id + '/clock', name: 'Clock in the arch of the after stair', parent: id + '/arch', material: 'stairsOak', evidence: 'H1576 and H1579', ...OLY, note: 'Size and dial from the two plates.'}, at(g => setProp(g, 'clock-after', 'stairs/clock-after', c, y, A + clock.middle, Math.PI / 2)));
}
function pictureFrame(g, w, h, cell) {
    const c = 0, y = 0, z = 0; g.step = .2; g.mat('stairsOak');
    g.mould([[.060, 0], [.060, .026], [.050, .042], [.034, .040], [.022, .050], [.010, .040], [-.004, .034], [-.006, .028]], [[c - w / 2, y, z], [c - w / 2, y, z + h], [c + w / 2, y, z + h], [c + w / 2, y, z]], {closed: true, up: [0, 1, 0], step: .5});
    // Drops of fruit beside the frame, shorter than it by a hand.
    g.mat('stairsCarved'); const dw = .13, dh = h * .92;
    for (const e of [-1, 1]) { const f = dropHeight(dw, dh, 200 + cell * 7 + e), x = c + e * (w / 2 + .060 + .075); relief(g, x - dw / 2, z + h + .05 - dh, x + dw / 2, z + h + .05, y - .0005, f, .0125, {mask: carved(f)}); }
    // Swags from a scrolled crest to the heads of the drops.
    const l = [], W = w / 2 + .15, H = .24, base = z + h + .035, add = (x0, v0, x1, v1, a, b = a, q = 0) => { for (const e of [-1, 1]) l.push([W + e * x0, v0, W + e * x1, v1, a, b, q]); };
    for (let i = 0; i <= 8; i++) { const t = i / 8, x = mix(.12, W - .07, t), v = .12 - .055 * Math.sin(t * Math.PI); add(x, v, x, v, .017 + .013 * Math.sin(t * Math.PI)); if (i % 2) for (const f of [-1, 1]) add(x, v, x + f * .022, v + f * .034, .010, .004, .005); }
    for (let i = 0; i < 12; i++) { const a = i / 11 * 4.6, r = .052 * (1 - i / 15); add(.055 + r * Math.cos(a), .12 + r * Math.sin(a), .055 + r * Math.cos(a + .35), .12 + r * Math.sin(a + .35), .013, .011, .006); }
    add(0, .20, .05, .185, .020, .012, .008); add(0, .09, .03, .045, .020, .010, .008); add(0, .145, 0, .145, .030, .030, .010);
    const f = rolls(l, .006); relief(g, c - W, base, c + W, base + H, y - .0005, f, .0125, {mask: carved(f)});
}

// Glazed dome on an oval ring. rx along the ship, ry across it, both at the lower
// edge of the white corona; z the ceiling round it.
//
// The section is measured on Rau's plate 13235 (Olympic, forward dome): white
// down to the joint and the brackets by dome-modillion (#2025), the oak under it
// from the same camera (brief, part 11). Outlines run from the glass down: out
// from the corona, up from it. The corona lies UP over the ceiling, and the oak
// hangs to the under side of the girders it runs into: `trim` keeps it in them.
const UP = .08, OVAL_OUT = .42, FRIEZE = .054, PITCH = {bracket: .1527, dentil: .0345, egg: .074};
const WHITE_TOP = [[-.110, .135], [-.110, .111], [-.096, .106], [-.092, .096], [-.078, .084], [-.058, .077], [-.036, .076], [-.034, .066], [-.022, .063], [-.020, .056], [-.004, .054], [-.004, .018], [0, .016], [0, 0]];
const WHITE_LOW = [[FRIEZE, -.112], [.050, -.114], [.050, -.121], [.060, -.128], [.066, -.138], [.066, -.150], [.076, -.156], [.078, -.163], [.104, -.194], [.112, -.198], [.112, -.210], [.120, -.216], [.125, -.233]];
const RING_OAK = [[.125, -.233], [.138, -.240], [.150, -.254], [.157, -.270], [.158, -.282], [.166, -.286], [.166, -.296]], LEAF = [[.236, -.352], [.166, -.296]];
const RING_OUT = o => [LEAF[0], [.244, -.360], [.256, -.357], [.264, -.363], [.284, -.363], [.292, -.356], [.300, -.363], ...o > .32 ? [[o, -.363]] : [], [o, -UP]];
// The after ring has a section of its own (H1579, Olympic): between glass and
// dentils a plain fascia, square blocks one every .15 close under the dentils, a tall
// smooth hollow below them and a fine bead for the eggs. Ring and glass are one piece.
const PLAIN_TOP = [[-.024, .19], [-.024, .172], [-.030, .168], [-.030, .150], [-.012, .144], [-.004, .070], [-.004, .018], [0, .016], [0, 0]];
const PLAIN_LOW = [[.030, 0], [.030, -.006], [.040, -.010], [.040, -.052], [.043, -.080], [.052, -.108], [.068, -.130], [.086, -.142], [.086, -.150], [.093, -.154], [.096, -.161], [.093, -.168], [.100, -.176], [.112, -.198], [.112, -.210], [.120, -.216], [.125, -.233]];
// The glass within the crown, from the height angle CROWN up: rings of points about CELL apart,
// ever fewer inward, each sewn to the next. `share(i)`: radius of a ring; `at(r, a)`: point and normal.
const CROWN = 1.10, CELL = .12;
function crownGlass(g, n, rings, share, at, big) {
  const ring = i => { const r = share(i / rings), m = i ? Math.max(8, Math.min(n, Math.round(TAU * r * big / CELL))) : n; return Array.from({length: m}, (_, j) => { const [p, d] = at(r, j / m * TAU), l = Math.hypot(...d); return g.vertex(p, d.map(v => v / l), [p[0], p[1]]); }); };
  let low = ring(0); for (let i = 1; i <= rings; i++) {
    const up = ring(i), A = low.length, B = up.length;
    for (let a = 0, b = 0; a < A || b < B;) if (b >= B || a < A && (a + 1) / A <= (b + 1) / B) { g.tri(low[a % A], low[(a + 1) % A], up[b % B]); a++; } else { g.tri(low[a % A], up[(b + 1) % B], up[b % B]); b++; }
    low = up;
  }
}
function dome(s, id, parent, {x, rx, ry, z, rise, bays = FORE_BAYS, iron = {}, lamps = 7, out = OVAL_OUT, trim = p => p, evidence, note, light = false, size: k = 1, up = UP, inset = .096, plain = false}) {
  // Like the ceiling the whole follows the sheer of the deck. `size` scales the
  // section; `inset` is how far within the corona the glass begins; `iron`: see
  // stairs-dome.mjs.
  const n = bays * BAY_STEPS, lift = u => z(u) + up, foot = z(x) + up + (plain ? .172 : .111) * k, a0 = rx - inset, b0 = ry - inset, sized = l => l.map(([o, h]) => [o * k, h * k]);
  // Places at equal steps round the corona, o out from it: x, y and the way in.
  const T = [[0, 0]]; for (let i = 1; i <= 4000; i++) { const a = i / 4000 * TAU, b = T[i - 1][0]; T.push([a, T[i - 1][1] + Math.hypot(rx * (Math.cos(a) - Math.cos(b)), ry * (Math.sin(a) - Math.sin(b)))]); }
  const around = T.at(-1)[1], round = (pitch, o, f) => { const N = Math.round(around / pitch); let k = 1; for (let i = 0; i < N; i++) { const l = (i + .5) / N * around; while (T[k][1] < l) k++; const a = mix(T[k - 1][0], T[k][0], (l - T[k - 1][1]) / (T[k][1] - T[k - 1][1])), w = Math.atan2(Math.sin(a) / ry, Math.cos(a) / rx), u = x + rx * Math.cos(a) + o * Math.cos(w); f(u, ry * Math.sin(a) + o * Math.sin(w), w + Math.PI, lift(u)); } };
  s.part({id: `${id}/ring`, name: 'Moulded ring of the dome', parent, material: 'stairsPlaster', evidence: evidence ?? RAU, ...OLY, note}, g => {
    g.step = .6; const path = oval(x, rx, ry, n).map(([u, v]) => [u, v, lift(u)]), m = (o, mat) => { g.mat(mat); g.mould(o, path, {closed: true, step: 1}); };
    m(sized(plain ? [...PLAIN_TOP, ...PLAIN_LOW] : [...WHITE_TOP, ...CAP.full.map(([o, h]) => [FRIEZE - o / 1000, h / 1000]).reverse(), ...WHITE_LOW]), 'stairsPlaster');
    m(sized(RING_OAK), 'stairsOak'); band(g, 'beam-leaf-band', path, ...sized(LEAF), {closed: true, left: true});
    const at = ([o, h]) => path.map(([u, v, w], i) => { const c = Math.atan2(Math.sin(i / n * TAU) / ry, Math.cos(i / n * TAU) / rx); return trim([u + o * Math.cos(c), v + o * Math.sin(c), w + h]); }), line = [...sized(RING_OUT(out / k).slice(0, -1)), [out, -up]];
    g.mat('stairsOak'); for (let i = 0; i + 1 < line.length; i++) g.loft([at(line[i]), at(line[i + 1])], {closeU: true});
    // In the corners between ring and girders the oak goes up to the ceiling as a curved
    // face with the leaf frieze of the girders, at their height (LoC 8468). It was bare.
    if (!plain) {
      const raw = path.map(([u, v, w], i) => { const c = Math.atan2(Math.sin(i / n * TAU) / ry, Math.cos(i / n * TAU) / rx); return [u + out * Math.cos(c), v + out * Math.sin(c), w - up]; }), free = raw.map(p => { const t = trim(p); return Math.hypot(t[0] - p[0], t[1] - p[1]) < 1e-6; }), top = -BOAT_BEAM - .025, low = top - .11, first = free.findIndex((v, i) => v && !free[(i + n - 1) % n]);
      let run = []; const close = () => { if (run.length > 2) { band(g, 'beam-leaf-band', run, [0, low], [.004, top]); g.mat('stairsOak'); g.mould([[0, low - .030], [.006, low - .030], [.006, low - .020], [.012, low - .020], [.012, low - .008], [.008, low]], run, {step: .5}); g.mould([[.004, top], [.022, top + .005], [.042, top + .014], [.048, top + .020], [.048, -.004]], run, {step: .5}); } run = []; };
      if (first >= 0) { for (let i = 0; i < n; i++) { const j = (first + i) % n; if (free[j]) run.push(raw[j]); else close(); } close(); }
    }
    if (plain) { g.mat('stairsPlaster'); round(.15, .040 * k, (u, v, w, h) => g.at(place(u, v, h - .010 * k, w), () => g.box([-.01, -.034, -.045], [.052, .034, 0], {bevel: .003, step: 1}))); }
    else round(PITCH.bracket * k, FRIEZE * k, (u, v, w, h) => setProp(g, 'dome-modillion', 'stairs/modillion', u, v, h - .047 * k, w, {scale: k}));
    g.mat('stairsPlaster'); round(PITCH.dentil * k, -.004 * k, (u, v, w, h) => g.at(place(u, v, h + .022 * k, w, {scale: k}), () => g.box([0, -.0115, 0], [.016, .0115, .031], {skip: '-x', step: 1})));
    if (!plain) round(PITCH.egg * k, .091 * k, (u, v, w, h) => g.put('stairs/egg-and-dart', u, v, h - .1785 * k, w, {scale: k}));
  });
  [rx, ry] = [a0, b0];
  const shell = q => { const k = Math.cos(q); return oval(x, rx * k, ry * k, n).map(([u, v]) => [u, v, foot + z(u) - z(x) + rise * Math.sin(q)]); }, end = 1.53;
  s.part({id: `${id}/glass`, name: 'Dome of iron and glass', parent: `${id}/ring`, material: 'stairsDome', evidence: `H1577, H1578, H1579 and LoC 8468 for the pattern; text p. 69: “a large dome of iron and glass”`, ...OLY, note: 'The iron is wrought here, not drawn on the glass. The after half of either dome is in no picture: the pattern goes on. The glass within the crown is inferred to be plain.'}, g => {
    // Within the crown even cells of .12, not one row of long points to the middle: the light is
    // kept at the corners, and those drew the shade of the skylight's bars out into rays (note 181).
    g.loft(range(0, CROWN, 10).map(shell), {closeU: true, uv: (i, j) => [j / BAY_STEPS, i / 12]});
    g.mat('stairsCrown'); // opal: evenly lit
    crownGlass(g, n, Math.ceil(rx * Math.cos(CROWN) / CELL), i => mix(Math.cos(CROWN), Math.cos(end), i), (r, a) => { const u = x + rx * r * Math.cos(a), k = Math.sqrt(1 - r * r); return [[u, ry * r * Math.sin(a), foot + z(u) - z(x) + rise * k], [r * Math.cos(a) / rx, r * Math.sin(a) / ry, k / rise]]; }, Math.max(rx, ry));
    domeIron(g, {bays, ...iron, end: 1.42, at: (q, a) => { const c = Math.cos(q), u = x + rx * c * Math.cos(a); return [u, ry * c * Math.sin(a), foot + z(u) - z(x) + rise * Math.sin(q)]; }});
    // A small rose closes the glass in the middle.
    const top = foot + rise * Math.sin(end), k = Math.cos(end);
    g.at({X: [rx * k * 1.05, 0, 0], Y: [0, ry * k * 1.05, 0], Z: [0, 0, 1], o: [x, 0, top], flip: false}, () => { g.mat('stairsIron'); g.loft([[0, -.05], [.40, -.04], [1, -.012], [1.02, .02]].map(([r, h]) => Array.from({length: 20}, (_, j) => { const a = -j / 20 * TAU; return [r * Math.cos(a), r * Math.sin(a), h]; })), {closeU: true}); });
    for (let i = 0; i < lamps; i++) { const a = (i + .5) / lamps * TAU, q = .75; g.lamp([x + rx * Math.cos(q) * Math.cos(a), ry * Math.cos(q) * Math.sin(a), foot + rise * Math.sin(q) + .22], [1, .82, .60], 4.5, .12); }
  });
  if (light) s.part({id: `${id}/electrolier`, name: 'Electrolier in the middle of the dome', parent: `${id}/glass`, material: 'stairsGilt', evidence: `${SALE} 3522: “the centre fitted large gilt metal framed ceiling electrolier, with glass bead panels and cut-glass bowl”`, ...OLY, note: 'No photograph shows it: the middle of the dome lies outside both of 1911. The words of the list give its parts, not its size or whether it is of 1911. .9 m across is inferred.'}, g => {
    const top = foot + rise * Math.sin(end) - .10, R = .45; g.step = .3;
    g.at(place(x, 0, top), () => {
      const ring = (r, h, n = 32, o = 0) => Array.from({length: n}, (_, j) => { const a = -(j + o) / n * TAU; return [r * Math.cos(a), r * Math.sin(a), h]; });
      g.mat('stairsGilt'); g.turn([[.030, -.16], [.045, -.12], [.034, -.08], [.060, -.03], [.10, 0], [.035, .008], [.035, .055]], 16);
      // Rim and lower ring, joined by eight ribs; panels of beads between.
      for (const [r, h, k] of [[R, -.26, 1], [.27, -.44, .8]]) g.turn([[r - .016 * k, h - .034 * k], [r + .006, h - .030 * k], [r + .014 * k, h - .008 * k], [r + .010 * k, h + .016 * k], [r - .016 * k, h + .020 * k], [r - .016 * k, h - .034 * k]], 32);
      for (let i = 0; i < 24; i++) g.at(place(R * Math.cos(i / 24 * TAU), R * Math.sin(i / 24 * TAU), -.24, i / 24 * TAU), () => g.turn([[0, -.01], [.018, .015], [.012, .038], [0, .058]], 5));
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, P = (r, h) => [r * Math.cos(a), r * Math.sin(a), h]; g.tube([P(R, -.27), P(.40, -.36), P(.33, -.42), P(.27, -.44)], .008, 5); g.tube([P(.035, -.10), P(.16, -.13), P(.31, -.18), P(R - .01, -.25)], .007, 5); }
      g.mat('stairsBeads'); g.loft([ring(R - .008, -.29), ring(.385, -.375), ring(.32, -.425), ring(.27, -.45)], {closeU: true, uv: (i, j) => [j / 32 * 2.6, i * .06]});
      g.loft([ring(.255, -.46), ring(.225, -.52), ring(.15, -.575), ring(.05, -.60)], {closeU: true, uv: (i, j) => [j / 32 * 1.2, i * .07]});
      g.mat('stairsGilt'); g.turn([[0, -.665], [.018, -.65], [.022, -.63], [.012, -.615], [.045, -.605], [.055, -.592], [.03, -.585]], 12);
    });
    g.lamp([x, 0, top - .36], WARM, 9, .3, {joint: [x, 0, top]});
  });
}

// Lamps under the plaster between two beams.
function bowls(g, xs, ys, z, power = .95, scale = 1) {
  for (const x of xs) for (const y of ys) { g.put('stairs/bowl', x, y, z(x), 0, {scale}); g.lamp([x, y, z(x) - .30], WARM, power, .14); }
}
// One in a corner beside a dome, `low` under the plaster on a stem.
function hungBowl(g, x, y, top, low, power, scale = 1) {
  if (low) { g.mat('stairsBronze'); g.at(place(x, y, top - low - .01), () => g.turn([[.011, 0], [.011, low - .01], [.034, low], [.038, low + .012]], 10)); }
  g.put('stairs/bowl', x, y, top - low, 0, {scale}); g.lamp([x, y, top - low - .30 * scale], WARM, power, .14);
}
// The beams of the halls are the ship's: one to every frame. On Rau's plate three
// of them read 164.56, 163.72 and 162.77 (his camera set on the column, .13), and
// the frames 39, 38 and 37 stand at 164.59, 163.68 and 162.76. A second girder of
// oak runs outboard, 6.10 to 6.37 from the middle, and two bowls hang at the
// quarters between the girders in every other bay: 38 to 39 and 36 to 37, at y 3.75 to
// 3.80 and 5.04 (LoC 4724).
// The outer one is no line of girders of the ship: no pillar stands under it. It goes on
// from the side of the house aft of the hall (6.40), whose plating carries the beams there.
const OUTER = 6.24, LIT = [164.1, 162.3, 160.5, 158.6].map(middle), AFT_LIT = middle(156.8), QUARTERS = [3.80, 5.04];

// A column: pedestal, shaft and capital. Under the two domes the capital is
// Corinthian, in the halls below Ionic (column-capital, #1741).
const DOMED = ['stairs/colBoat', 'stairs/colAftDome'];
function pillar(g, kind, x, y, z, sort = COLS[kind.slice(7)][1]?.square ? 'stoolD' : 'stool') {
  newel(g, sort, x, y, z); shaft(g, kind, x, y, z);
}
// Shaft and capital alone. The capitals are .885 of their first size, as the shafts
// are. On D a block .20 high, like the wall's entablature, lies on every capital (H1597).
function shaft(g, kind, x, y, z) {
  const [H, o] = COLS[kind.slice(7)], form = o?.square ? 'square' : 'round'; g.put(kind, x, y, z);
  setProp(g, 'column-capital', form === 'square' ? 'stairs/capital-square' : 'stairs/capital', x, y, z + H, 0, {scale: form === 'square' ? 1 : .885, with: {form, order: DOMED.includes(kind) ? 'corinthian' : 'ionic'}});
}
// A cased piece of the beam `h` high over a capital that stands under the end or the edge of it,
// so that the whole abacus bears. Inferred: no picture shows these places.
function impost(g, x, y, z, h) { const w = .135; g.mat('stairsOak'); g.box([x - w, y - w, z - .001], [x + w, y + w, z + h], {bevel: .004, step: .3}); }
function block(g, x, y0, y1, z) { const h = .14; g.mat('stairsOak'); g.box([x - h, y0 - h, z], [x + h, y1 + h, z + BLOCK], {bevel: .004, step: .3}); g.mould([[0, BLOCK - .075], [.012, BLOCK - .066], [.026, BLOCK - .036], [.040, BLOCK - .020], [.040, BLOCK]].map(([o, u]) => [o, u + z]), [[x - h, y0 - h, 0], [x + h, y0 - h, 0], [x + h, y1 + h, 0], [x - h, y1 + h, 0]], {closed: true, step: .5}); }
// Two columns on one long pedestal, .32 to .35 apart: beside the foot of the stair,
// along the ship on A (H1577, H1578, LoC 4724), athwart on D (H1597). A single one
// stood there. B and C have no picture and follow A.
const TWO = {x: [161.32, 161.64]}, TWIN = (TWO.x[0] + TWO.x[1]) / 2;
const twin = y => ({post: ['pair', TWIN, y], at: TWO.x.map(x => [x, y])});
function pairAt(g, kind, y, z) { newel(g, 'pair', TWIN, y, z, Math.PI / 2); for (const x of TWO.x) shaft(g, kind, x, y, z); }

// Ceilings. A: 2.77 between the ribs and 2.62 under them, and B with the same
// ribs under its beams (RULES.md 3). `up` is how far a ceiling hangs under the
// walking surface of the deck above, less the .10 of its plating.
// The ribs case the beams of the deck above, whose depth and height the list of steel gives
// (overhead.mjs): .146 under the plaster of the hall on A, .172 on B, where the beams are
// deeper, .168 in the after hall. They were .16 in all three. The girders of the after hall
// show their oak clear below them (Rau 1911): .11 of it here, where Olympic has .22 under a
// higher ceiling.
const HALL = 2.77, B_DROP = .026, AFT_DROP = .104, GIRDER = .28, AFT_BEAM = .030;   // AFT_BEAM: the beam of the after well hangs so far below the slab
const RIB = casedDepth('A', 158, deckZ('boat', 158) - deckZ('A', 158) - HALL), RIB_B = casedDepth('B', 158, .1 + B_DROP), RIB_AFT = casedDepth('A', 90, AFT_DROP);
// The oak girders lie on girders of the list (crew/tools/hull-upper.mjs). Lines that lie on none say
// what they are.
const unlisted = () => {
  falsely('white beams fore and aft in the after hall', 'Seen on H1579 and in the photograph of Olympic’s after hall, as deep as the beams they cross, and on no pillar: a case without steel, to make square fields', {d: 'A', ys: [0, 4.95]});
};
// Under the forward dome Rau has the girders .25 deep (good to .05) and the oak
// of the ring down to their under side, which with its section comes to .285. The
// white beams end .09 above that. The girder abaft the dome is on frame 31.
// The white beams lie on the oak (LoC 4724): it begins .11 under the plaster, where
// Rau's after hall has .11 to .17. With .19 they hung in front of the whole frieze.
const BOAT_GIRDER = .285, BOAT_BEAM = .11, AFT_GIRDER = onFrame(157.43);
// One pillar for each headroom, up to the beam round the well above: height to
// the top of its capital, and what differs from the round ones.
const BLOCK = .20, headroom = (a, b, x) => deckZ(b, x) - .1 - deckZ(a, x) - .21;
// The oak round the well of the hall on A hangs A_OAK under its plaster, and the abacus of each
// column goes .01 up into it.
const A_OAK = .26;
export const COLS = {colA: [HALL - A_OAK + .01], colB: [headroom('B', 'A', 162) - B_DROP], colC: [headroom('C', 'B', 162)], colD: [headroom('D', 'C', 162) - BLOCK, {square: true, ped: POSTS.stoolD[1], w: .27, r: .110}],
  // The same on the pedestal of the pair, which is .02 lower: its shaft stood that much over it.
  colDPair: [headroom('D', 'C', 162) - BLOCK, {square: true, ped: POSTS.pairD[1], w: .27, r: .110}], colLanding: [S.C.land - .30 - (S.D.land - .12), {ped: POSTS.newelHead[1], r: .075}], colAft: [headroom('B', 'A', 90.8) - AFT_BEAM], colAftDome: [deckZ('boat', 90) - .104 - deckZ('A', 90) - GIRDER + .01],colBoat: [ENTRANCE - BOAT_GIRDER + .01]};

function kinds(s) {
  const rec = {material: 'stairsOak', evidence: F73, ...OLY};
  clockKinds(s);
  for (const [k, [w, H, base, long]] of Object.entries(POSTS)) if (k !== 'pairFoot') s.kind('stairs/' + k, /D$/.test(k) ? {...rec, evidence: F77} : rec, g => {
    post(g, w, H, {base, long, plain: PLAIN[k], ring: k === 'pairD'});
    // The light on a side of a post is taken .06 before it, at its foot and at its
    // top. The level end of a rail (note 52) covers the upper place, and the side
    // came out black. A grain in the foot of the column lifts that place clear.
    if (/^stool/.test(k)) { g.mat('stairsOak'); const [a, b, c] = [[0, 0], [.001, 0], [0, .001]].map(([x, y]) => g.vertex([x, y, H + .075], [0, 0, 1], [x, y])); g.tri(a, b, c); }
  });
  for (const [k, [H, o]] of Object.entries(COLS)) s.kind('stairs/' + k, o ? {...rec, evidence: F77} : rec, g => column(g, H, o));
  s.kind('stairs/capital', rec, g => capital(g, .078)); s.kind('stairs/capital-square', {...rec, evidence: F77}, g => capital(g, .110, {flat: true}));
  s.kind('stairs/finial',{...rec, material: 'stairsCarved'}, g => finial(g));
  s.kind('stairs/bowl', {...rec, material: 'stairsBeads'}, g => bowl(g));
  // Pair of scrolls under the pedestal of a column, on the face of the well.
  s.kind('stairs/console', {...rec, material: 'stairsCarved', evidence: RAU}, g => g.at(place(0, 0, .12), () => {
    for (const e of [-1, 1]) {
      const S = [[.030, -.235], [.052, -.205], [.044, -.165], [.050, -.125], [.092, -.090], [.124, -.052], [.120, -.018], [.085, -.004]], y = e * .056;
      g.loft(S.map(([o, z]) => range(0, 1, 8).map(t => [o + .006 * Math.cos(t * 6 * Math.PI) - .006, y + (.5 - t) * .100, z])), {flip: true, both: true});
      for (const q of [-1, 1]) g.fill([[0, -.235], ...S, [0, -.004]], ([o, z]) => [o - .006, y + q * .050, z], {step: .5, flip: q > 0});
      g.tube([[.098, y - .055, -.042], [.098, y + .055, -.042]], .030, 10, {caps: true}); g.tube([[.036, y - .053, -.212], [.036, y + .053, -.212]], .020, 8, {caps: true});
    }
  }));
  // One egg of the white ring in its shell, with the dart beside it: .074 along,
  // .040 from edge to edge, on the slope of the moulding. Facing the middle.
  s.kind('stairs/bead-and-reel', {...rec, material: 'stairsPlaster', evidence: 'LoC 8468, H1577'}, g => beadReel(g));
  s.kind('stairs/egg-and-dart',{...rec, material: 'stairsPlaster', evidence: RAU, note: 'Pitch and height measured; how far the egg stands out is inferred.'}, g => {
    const D = [.766, -.643], P = (y, u, o) => [u * -D[1] + o * D[0], y, u * D[0] + o * D[1]];   // y along, u up the slope, o out of it
    const oval = (a, b, o, c = 0) => Array.from({length: 10}, (_, i) => { const q = i / 10 * TAU; return P(a * Math.cos(q), c + b * Math.sin(q), o); });
    g.loft([oval(.029, .021, 0), oval(.027, .0195, .006), oval(.0235, .0175, .003)], {closeU: true, creaseRow: [1]});
    g.loft([oval(.021, .0165, .002), oval(.0175, .0140, .010), oval(.009, .0075, .0155), oval(0, 0, .017)], {closeU: true});
    g.loft([[P(.0315, .018, 0), P(.036, -.020, 0)], [P(.037, .016, .009), P(.037, -.018, .006)], [P(.0425, .018, 0), P(.038, -.020, 0)]], {creaseRow: [1]});
  });
  s.kind('stairs/modillion', {...rec, material: 'stairsPlaster'}, g => {
    // On the wall behind its middle.
    g.at(place(0, 0, .0425), () => {
      const c = range(0, 1, 6).map(t => [.012 + .038 * Math.sin(t * 2.4) ** 2 + .020 * t, -.085 + .080 * t]);
      g.loft(c.map(([o, z]) => [[o, .032, z], [o + .008, 0, z], [o, -.032, z]]), {flip: true}); g.quad([0, .032, -.085], [.02, 0, 0], [0, 0, .08], {step: 1}); g.quad([.02, -.032, -.085], [-.02, 0, 0], [0, 0, .08], {step: 1});
      g.box([0, -.040, -.008], [.085, .040, .006], {});
    });
  });
  // Pedestal in the middle of the lowest steps: canted corners, and faces
  // that swell a little.
  s.kind('stairs/pedestal', {...rec, evidence: RAU}, g => {
    // The front bay stands out between two plain piers and is bowed.
    // .40 athwart and .30 deep over the shaft on H1597, H1577 and LoC 4724; it was
    // .47 by .23. The piers at the corners stand .06 broad beside the bowed bay.
    const X = .150, Y = .200, B = .135, half = o => [[-X - o, -Y - o], [-X - o, -B - o], ...range(-1, 1, 6).map(t => [-X - .022 - o - .016 * (1 - t * t), (B + o) * t]), [-X - o, B + o], [-X - o, Y + o]], oct = o => { const h = half(o); return [...h, ...h.map(([x, y]) => [-x, -y])].reverse(); }, ring = oct(0).map(p => [...p, 0]);
    const m = o => g.mould(o, ring, {closed: true, step: 1});
    m([[.028, 0], [.028, .13], [.018, .145], [.006, .155], [0, .17]]); 
    { const p = [...ring, ring[0]]; let u = 0; const at = p.map((q, i) => u += i ? dist(q, p[i - 1]) : 0); for (let i = 1; i < p.length; i++) g.quad([p[i - 1][0], p[i - 1][1], .17], [p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], 0], [0, 0, .57], {step: .6, uv: (a, b) => [at[i - 1] + a, b]}); }
    m([[0, .74],[.010, .748], [.010, .765], [0, .77], [0, .83], [.010, .84], [.018, .865], [.034, .88], [.040, .90], [.040, .925], [.032, .93]]);
    g.fill(oct(.034), ([x, y]) => [x, y, .93], {step: 1});
    for (let i = 0; i < 4; i++) g.at(place(0, 0, 0, i * Math.PI / 2), () => g.at(place(i % 2 ? Y : X, 0, 0, -Math.PI / 2), () => {
      const w = i % 2 ? .092 : .082, y = i % 2 ? 0 : .034;
      g.mat('stairsOak'); g.mould([[.012, 0], [.010, .010], [0, .014], [-.008, .010], [-.012, .001]], [[-w, y, .20], [-w, y, .71], [w, y, .71], [w, y, .20]], {closed: true, up: [0, 1, 0], step: 1});
    }));
  });
  s.kind('stairs/cherub', {...rec, material: 'stairsBronze', note: 'A boy with wings holding up a torch in both hands, as the print shows. His face and the folds are inferred.'}, g => cherub(g));
  s.kind('stairs/candelabrum', {...rec, material: 'stairsGilt', evidence: F77}, g => {
    g.mat('stairsGilt');
    g.turn([[.085, 0], [.09, .012], [.07, .025], [.035, .04], [.028, .07], [.05, .10], [.075, .16], [.08, .20], [.06, .235], [.03, .25], [.024, .30], [.05, .33], [.045, .36], [.018, .38], [.014, .50], [.02, .52], [0, .53]], 20);
    const cup = (x, y, z) => g.at(place(x, y, z), () => { g.mat('stairsGilt'); g.turn([[.006, -.02], [.026, -.004], [.030, .008], [.010, .012]], 10); g.mat('china'); g.turn([[.010, .01], [.010, .085], [0, .087]], 8); g.mat('stairsFlame'); g.turn([[.006, .087], [.015, .108], [.010, .138], [0, .16]], 8); });
    for (const [n, R, z0, up, o] of [[8, .235, .25, .13, 0], [6, .155, .36, .16, .4]]) for (let i = 0; i < n; i++) { const a = (i + o) / n * TAU, c = Math.cos(a), q = Math.sin(a); g.mat('stairsGilt'); g.tube(range(0, 1, 10).map(t => { const r = .03 + (R - .03) * t, z = z0 - .06 * Math.sin(t * Math.PI * 1.05) + up * t ** 3; return [r * c, r * q, z]; }), .0065, 5); cup(R * c, R * q, z0 + up + .03); }
    cup(0, 0, .56);
  });
  s.kind('stairs/wicker', {material: 'wicker', evidence: F73, ...OLY, solid: true}, g => wicker(g));
  s.kind('stairs/settee', {material: 'stairsRose', evidence: F73 + ': a long seat against the wall', ...OLY, solid: true}, g => settee(g));
}

// Short rail from the corner column to the foot post, one oval bay long.
// On A Rau shows two stems with a rose above and below in it; beside the after
// stair H1576 a bow and its foot, without garlands (#1437, #1438).
function stub(q, k, y, f, x) {
  const post = x === undefined ? ['pair', TWIN, y, f, Math.PI / 2] : ['stool', x, y, f]; x ??= TWO.x[0];
  const [a, b] = footPost(k), d = dist([a, b], [x, y]), u = [(x - a) / d, (y - b) / d], P = t => [a + u[0] * t, b + u[1] * t, f];
  // Beside the after stair it is bowed aft, .1 in its length of .7: string, plinth, iron
  // and rail (H1576 17). On the others Rau shows it straight.
  const bow = k.name === 'aftGrand' ? .10 : 0, way = bow ? range(.11, d - .12, 8).map(t => { const p = P(t), o = bow * Math.sin((t - .11) / (d - .23) * Math.PI), e = u[1] > 0 ? 1 : -1; return [p[0] - u[1] * o * e, p[1] + u[0] * o * e, p[2]]; }) : [P(.11), P(d - .12)];
  if (d > .42) levelRail(q, way, {posts: [['newel', a, b, footZ(k), ...sideRun(k).posts[0].slice(4)], post], ends: k.broad ? 'stem' : k.name === 'aftGrand' && d > .75 ? 'none' : undefined});
}

export default function stairs(s) {
  s.step = .35;
  kinds(s);
  s.part({id: 'stairs', name: 'First-class staircases', parent: 'ship', material: 'stairsOak', evidence: `The Shipbuilder 1911, p. 69; ${NARA}`, status: 'measured', region: 'stairs'});
  unlisted();
  forward(s);
  after(s);
  lifts(s);
}

const flat = (d, up = 0) => x => deckZ(d, x) + up, under = d => x => deckZ(d, x) - .1;

// Titanic's own bronze base, raised in 2000, is .330 across: with it the tip of the
// flame comes 1.40 over the pedestal. Prints of Olympic give 1.40 to 1.62 (board 2412). On
// the after stair the companion stands, his right arm up (H1576).
const boy = (g, k, hand = 'left') => {
  const x = k.foot + PED, z = k.zs[0] + PEDESTAL + .025, e = hand === 'left' ? 1 : -1;
  if (e > 0) g.put('stairs/cherub', x, 0, z, Math.PI - .15); else setProp(g, 'cherub-torch', 'stairs/cherub', x, 0, z, Math.PI, {with: {hand}});
  g.lamp([x - .17, -.10 * e, z + 1.13], [1, .76, .48], 6, .09);
};
function forward(s) {
  s.part({id: 'stairs/fwd', name: 'Forward grand staircase', parent: 'stairs', material: 'stairsOak', evidence: NARA, status: 'measured'});
  boatHall(s); aHall(s); bHall(s);
  const F = {A: 'stairs/fwd-A', B: 'stairs/fwd-B', C: 'stairs/fwd-C', D: 'stairs/fwd-D', E: 'stairs/fwd-E'}, names = {A: 'A to boat deck', B: 'B to A deck', C: 'C to B deck', D: 'D to C deck', E: 'E to D deck'};
  for (const k of 'ABCDE') s.part({id: F[k], name: 'Stairs, ' + names[k], parent: 'stairs/fwd', material: 'stairsOak', ...sheetOf(k)});
  for (const k of 'ABCDE') flight(s, S[k], F[k], {parent: F[k], lower: k === 'E', cherubHere: k === 'A', candle: k === 'D'});
  // Walls behind the landings, each up to the underside of the next landing.
  const head = k => S[k].land - .295, paint = (k, what, up) => painting(s, S[k], F[k], F[k] + '/back', what, head(up));
  backWall(s, S.A, F.A, F.A, HEAD, {foot: head('A') - .01, last: true});
  backWall(s, S.B, F.B, F.B, head('A'), {foot: head('B') - .01, over: S.A}); paint('B', 'nymphs', 'A');
  backWall(s, S.C, F.C, F.C, head('B'), {foot: head('C') - .01, over: S.B}); paint('C', 'portrait', 'B');
  backWall(s, S.D, F.D, F.D, head('C'), {foot: head('D') - .01, over: S.C}); paint('D', 'flowers', 'C');
  backWall(s, S.E, F.E, F.E, head('D'), {foot: deckZ('E', 164)}); paint('E', 'peasants', 'D');
  clockPiece(s, S.A, F.A + '/back');
  s.part({id: 'stairs/cherub', name: 'Bronze boy with a lamp', parent: F.A + '/posts', material: 'stairsBronze', evidence: F73, ...OLY}, g => boy(g, S.A));
  // Decks whose halls belong to others: only the edge of each well and its rails.
  for (const d of ['C', 'D']) {
    const k = S[d], f = deckZ(d, 162.4), id = F[d];
    s.part({id: id + '/well', name: 'Edge of the well', parent: id, material: 'stairsOak', ...sheetOf(d)}, g => edgePatch(s, g, k, d));
    s.part({id: id + '/rails', name: 'Rails and columns beside the well', parent: id + '/well', material: 'stairsIron', evidence: `${F77}; line from ${sheetOf(d).evidence}`, ...OLY}, g => mirrored(s, q => {
      q.step = .25; const y = EDGE + .145, z = f - .01;
      if (d === 'D') {
        // Two square columns side by side on one pedestal, a block over both; the rail of
        // the flight runs into the inner one (H1597). There was one, and a stub to a newel.
        const m = (PAIR.y[0] + PAIR.y[1]) / 2, posts = [['pairD', PAIR.x, m, z], ['stoolD', 163.8, y, z]];
        levelRail(q, [[PAIR.x + .13, y, f], [(PAIR.x + 163.8) / 2, y, f], [163.67, y, f]], {posts, parts: 1}); newel(q, ...posts[0]); for (const v of PAIR.y) shaft(q, 'stairs/colDPair', PAIR.x, v, z); pillar(q, 'stairs/colD', 163.8, y, z);
        const top = z + COLS.colD[0]; block(q, PAIR.x, ...PAIR.y, top); block(q, 163.8, y, y, top);
      } else {
        // The deck and the beam over it rise .02 to the forward column, which stood at the
        // height of the middle and ended under the beam by as much.
        const z1 = deckZ(d, 163.8) - .01;
        levelRail(q, [[TWO.x[1] + .13, y, f], [(TWO.x[1] + 163.8) / 2, y, f], [163.67, y, f]], {posts: [['pair', TWIN, y, z, Math.PI / 2], ['stool', 163.8, y, z1]]}); stub(q, k, y, f);
        pairAt(q, 'stairs/colC', y, z); pillar(q, 'stairs/colC', 163.8, y, z1);
      }
    }));
  }
  lobby(s, S.E, F.E, {tile: TILE, sale: SALE, bulb: (g, x, y, z, k = 1) => { g.put('stairs/bowl', x, y, z, 0, {scale: k}); g.lamp([x, y, z - .30 * k], WARM, 1.5 * k * k, .14); }});
}
// Floor under the round steps, and the beam and face of the deck beside them.
function edgePatch(s, g, k, d) {
  // The lobby on E has a flat ceiling 8 ft up, and the beam runs down to it.
  const low = d === 'D', deck = flat(d), ceil = low ? x => deckZ('E', x) + 2.44 : under(d), x1 = k.lip[1], y0 = Math.min(k.side[0][1], 2.44) - .35;
  mirrored(s, q => {
    // The carpet of the reception room runs on to the well.
    q.mat(low ? 'receptionCarpet' : 'stairsFloor'); q.fill(low ? [[161.11, y0], [x1, y0], [x1, EDGE + .02], [161.11, EDGE + .02]] : [[k.foot - .15, .0], ...lipHalf(k).reverse(), [k.lip[1], EDGE + .02], [k.foot - .15, EDGE + .02]], ([x, y]) => [x, y, deck(x) + (low ? .010 : .006)], {uv: low ? ([x, y]) => [y, x] : TILE});
  });
  g.mat('jacobeanCeiling'); if (!low) mirrored(s, q => q.fill([[k.foot - .15, 0], ...lipHalf(k, .1).reverse(), [k.foot - .15, EDGE + .1]], ([x, y]) => [x, y, ceil(x) - .004], {flip: true}));
  // On E the wall of the working passage stands under the port edge, and under
  // the starboard one the wall of the cabins at y -3.191: there the beam has no
  // side of its own beyond the well.
  if (low) wellBeam(g, [[x1 - .12, 2.98], [x1 - .12, 0], [x1 - .12, -EDGE - .12], [165.58, -EDGE - .12]], ceil, deck, {d: .10, room: [[x1 - .12, 2.98], [x1 - .12, 0], [x1 - .12, -3.185]]}); else rim(g, k, 165.58, ceil, deck);
  apron(g, k, deck);
}
// The floor stops at the face of the well, under the lowest steps. An apron of
// oak runs up from it to the underside of the step above, so that nobody looks
// through behind the steps (#523).
function apron(g, k, deck) {
  const face = y => lipAt(k, y) - .014, at = (f, y) => { if (f.length < 3) return f[0][0]; const i = clamp(f.findIndex(p => p[1] >= y), 1, f.length - 1), a = f[i - 1], b = f[i]; return mix(a[0], b[0], clamp((y - a[1]) / (b[1] - a[1] || 1))); };
  const top = y => { const x = face(y), n = k.front.filter(f => at(f, y) < x && Math.abs(y) <= f.at(-1)[1] + .02).length; return n ? k.zs[n - 1] - .005 : deck(x) + .02; }, Y = k.side[0][1] + .02, d = Y / 45, rows = range(-Y, Y, 90).map(y => [y, Math.min(top(y - d), top(y), top(y + d))]);
  // Only the points where the outline steps, and one every .3 m between.
  const cols = rows.filter(([y, z], i) => !i || i === 90 || i % 6 === 0 || Math.abs(z - rows[i - 1][1]) > .01 || Math.abs(z - rows[i + 1][1]) > .01);
  g.mat('stairsOak'); g.loft([-.04, .012, .05, .10, 9].map(h => cols.map(([y, z]) => [face(y), y, Math.min(z, deck(face(y)) + h)])),{uv: (i, j) => [cols[j][0], i * .3]});   // it is only seen from forward
}

// Two lines beside `p`, o1 and o2 to the right of its travel, with as many points each, for a
// flat band between them. In the bay of a corner the short pieces of a bow have no room at the
// far line: shift() turned them round there, and the band lay over itself in one plane, lit from
// above and from below by turns (the well of the boat deck at x 158.87, y 2.89 either side).
// Here such pieces go, and their neighbours meet in a mitre.
export function bandLines(p, o1, o2) {
  const far = Math.abs(o1) > Math.abs(o2) ? o1 : o2, run = p.slice(1).map((b, i) => { const a = p[i], l = dist(a, b); return {a, b, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l]}; });
  const meet = (s, t, o) => {
    const on = (q, v) => [q[0] + v[1] * o, q[1] - v[0] * o], A = on(s.b, s.u), B = on(t.a, t.u), k = s.u[0] * t.u[1] - s.u[1] * t.u[0];
    if (Math.abs(k) < .02) return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const w = ((B[0] - A[0]) * t.u[1] - (B[1] - A[1]) * t.u[0]) / k; return [A[0] + s.u[0] * w, A[1] + s.u[1] * w];
  };
  const line = o => [[run[0].a[0] + run[0].u[1] * o, run[0].a[1] - run[0].u[0] * o], ...run.slice(1).map((t, i) => meet(run[i], t, o)), [run.at(-1).b[0] + run.at(-1).u[1] * o, run.at(-1).b[1] - run.at(-1).u[0] * o]];
  for (;;) {
    const l = line(far), back = run.map((s, i) => (l[i + 1][0] - l[i][0]) * s.u[0] + (l[i + 1][1] - l[i][1]) * s.u[1]), i = back.indexOf(Math.min(...back));
    if (back[i] > 1e-4 || run.length < 3) return [line(o1), line(o2)]; run.splice(i, 1);
  }
}
// Dark band laid in the floor along a well, between two lines of as many points.
function edging(g, a, b, deck) { g.mat('stairsFloorBand'); g.loft([a, b].map(l => l.map(([x, y]) => [x, y, deck(x) + .0055])), {flip: up(a, b)}); }
// The line runs along a well either way: its face must look up all the same.
const up = (a, b) => { const k = a.length >> 1, [p, q, r] = [a[k - 1], a[k], b[k]]; return (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]) < 0; };
function boatHall(s) {
  const id = 'grand-entrance', r = roomOf(id), H = r.height, z = x => r.floor(x) + H, P = 'stairs/boat', deck = r.floor;
  s.part({id: P, name: 'Boat deck entrance', parent: 'stairs/fwd', material: 'stairsFloor', evidence: NARA, status: 'measured'}, g => {
    g.step = .35;
    halves(s, r.ring, [[165.96, 0], [165.60, 0], [165.60, EDGE], [159.35, EDGE], ...thin([...brow].reverse(), .03)].filter((p, i, a) => !i || dist(p, a[i - 1]) > .01).slice(0), ([x, y]) => [x, y, deck(x) + .004], {uv: TILE});
    edging(g, ...bandLines(wellEdge, .430, .538), deck);  // y 3.45 to 3.56 beside the rail (LoC 4724)
  });
  s.part({id: P + '/ceiling', name: 'White ceiling', parent: P, material: 'stairsPlaster', evidence: RAU + ': beams, their spacing and the lamps between them', ...OLY}, g => {
    const D = OVAL, arc = range(0, Math.PI, 36).map(q => [D.x + (D.rx + .1) * Math.cos(q), (D.ry + .1) * Math.sin(q)]);
    // A little under the plate of the roof, which lies at the same height.
    g.step = .35; halves(s, r.ring, [[165.96, 0], ...arc], ([x, y]) => [x, y, z(x) - .004], {flip: true});
    // Beams outside the dome and abaft it. The corners round its ring are plain in
    // Rau. The 1935 list counts 29 bowls of .28: four round the dome, sixteen as
    // Rau has them, and here eight outboard and one aft, which no picture shows.
    const ends = [155.62, 165.94], xs = beamsIn(...ends), out = (x, y) => y < (x < 157.65 ? 6.40 : 8.35) && Math.abs(y - OUTER) > .08;
    mirrored(s, q => { beamed(q, xs, ends, [3.27, OUTER, 8.36], z, (x, y) => y > 3.24 && out(x, y), {t: BOAT_BEAM, side: [.21, .32, .24], end: [.24, .24], reel: 'stairs/bead-and-reel'}); bowls(q, LIT, [...QUARTERS, 7.32], z, 1.65, .92); });
    beamed(g, beamsIn(155.62, AFT_GIRDER), [155.62, AFT_GIRDER], [-3.07, 3.07], z, () => true, {t: BOAT_BEAM, side: [.21, .21], end: [.24, .31], reel: 'stairs/bead-and-reel'}); bowls(g, [AFT_LIT], [0], z, 1.8, .92);
    // The forward one to port is in Rau's plate, the rest by symmetry.
    // Those by the clock wall: the rays of H1577, H1578 and LoC 10900 meet at 164.75,
    // 2.50 with the middle of the bowl at z 30.98, so they hang on a short stem.
    for (const [u, w, low] of [[157.88, 2.33, 0], [164.75, 2.50, .15]]) for (const v of [-w, w]) hungBowl(g, u, v, z(u), low, 1.2, .92);
  });
  // The oak outside runs into the girders and into the wall over the clock.
  dome(s, P + '/dome', P, {...OVAL, z, rise: RISE, lamps: 6, light: true, trim: ([x, y, h]) => [clamp(x, AFT_GIRDER + .03, 165.58), clamp(y, -EDGE - .18, EDGE + .18), h], evidence:`${RAU}; ${SALE} 3522: “the frosted glass oval dome in ornamental painted iron framework”, about 24 ft. by 19 ft.; ${NARA} for its place`});
  s.part({id: P + '/girders', name: 'Oak girders each side of the dome', parent: P, material: 'stairsOak', evidence: `${RAU}: one runs from the stair wall over the columns, a second farther out`, ...OLY}, g => {
    mirrored(s, q => beam(q, [165.94, OUTER], [155.62, OUTER], z, {w: .24, d: BOAT_GIRDER, white: BOAT_BEAM}));
    // Where the ring runs into a girder the side of the girder is not drawn.
    const o = OVAL_OUT - .02, d = BOAT_GIRDER, half = (a, b, off) => a * Math.sqrt(Math.max(0, 1 - (off / b) ** 2)), /* 0: the ring stays clear of it */ u = half(OVAL.rx + o, OVAL.ry + o, EDGE + .045), v = half(OVAL.ry + o, OVAL.rx + o, OVAL.x - AFT_GIRDER - .10);
    // It goes on past the end of the stair wall to the wall of the hall.
    mirrored(s, q => beam(q, [165.94, EDGE + .145], [155.62, EDGE + .145], z, {w: .20, d, white: BOAT_BEAM, gap: [165.94 - OVAL.x - u, 165.94 - OVAL.x + u]})); beam(g, [AFT_GIRDER, 3.16], [AFT_GIRDER, -3.16], z(AFT_GIRDER), {w: .20, d, white: BOAT_BEAM, gap: v ? [3.16 - v, 3.16 + v] : undefined});
  });
  roomWalls(s, id, P + '/wall', P, {H, window: 'arch', carvedFrieze: true, single: true, white: BOAT_BEAM, pilasters: [165.94, 155.62].flatMap(x => [[x, OUTER], [x, -OUTER]]), doorHead: w => w.p[0] > 165 && w.q[0] > 165 ? 2.13 : 0, doorway: (w, o, a) => { if (!(w.p[0] > 165 && w.q[0] > 165)) return; const c = (o.a + o.b) / 2 - a, r = (DECK_DOOR.hi - DECK_DOOR.lo) / 2; return {a: c - r, b: c + r}; }, evidence: `${RAU}: walls and leaf frieze; ${SALE} 3521: “eleven arched windows, two doors to outer deck”; openings from ${NARA}`, cut: w => Math.abs(w.p[0] - w.q[0]) < .01 && w.p[0] > 165 ? [[0, w.length / 2 - DECK_DOOR.wall], [w.length / 2 + DECK_DOOR.wall, w.length]] : null, note: 'Rau shows the forward wall to port. The others follow it. Whether Titanic’s windows here were arched is not shown by any picture found.'});
  // A long settee before the window wall to starboard (LoC 8468) and two wicker chairs behind
  // the rail to port, y 5 to 6 (H1578). The plan marks no seats on this deck.
  s.part({id: P + '/seats', name: 'Seats', parent: P, material: 'wicker', evidence: 'LoC 8468 and H1578', ...OLY, note: 'Three seats with high backs against the forward wall to starboard and a low padded one in the corner are in the print too; their form is not made yet.'}, g => {
    g.put('stairs/settee', 161.85, -7.99, deck(161.85), Math.PI / 2); for (const [u, v, a] of [[164.9, 5.0, 2.9], [164.9, 6.0, 3.4]]) g.put('stairs/wicker', u, v, deck(u), a);
  });
  // Oak cheeks where the stair wall stands forward of the hall's own.
  s.part({id: P + '/cheeks', name: 'Ends of the stair wall', parent: P, material: 'stairsOak', evidence: NARA, status: 'measured'}, g => mirrored(s, q => q.quad([166.0, S.A.wall, deck(165.8)], [-.43, 0, 0], [0, 0, H + .06], {step: .4, uv: (a, b) => [a, b]})));   // upright grain
  // The rail follows the well round, with columns to the ceiling.
  s.part({id: P + '/rail', name: 'Rail round the well', parent: P, material: 'stairsIron', evidence: `${F73}; line from ${NARA}`, ...OLY}, g => {
    // Posts and columns stand as on H1577, H1578, LoC 8468 and 4724: columns at the
    // stair wall, at 161.46, at the corner and at .89 either side of the crest of the
    // bow; a pineapple only on the post at y 2.62, where the short bay across the corner
    // turns into the bow. One column was .48 too far aft and three were missing.
    g.step = .22; const y = EDGE + .145, [cx, py] = [BOAT_POSTS.corner, BOAT_POSTS.turn], lift = p => [p[0], p[1], deck(p[0])], crest = arcAt(.145, BOAT_POSTS.crest);
    const arc = roundWell(.145).filter(p => p[0] < cx - .01), mid = [crest, ...arc.filter(p => Math.abs(p[1]) < crest[1] - .04), [crest[0], -crest[1]]], side = [[cx, py], ...arc.filter(p => p[1] > crest[1] + .04 && p[1] < py - .06).sort((a, b) => b[1] - a[1]), crest];
    const at = (sort, x, v) => [sort, x, v, deck(x)], posts = [1, -1].flatMap(e => [at('stoolWell', 163.8, e * y), at('stool', BOAT_POSTS.second, e * y), at('stool', cx, e * y), at('newelLow', cx, e * py), at('stool', crest[0], e * crest[1])]);
    mirrored(s, q => {
      const [wall, second, corner, turn, bow] = posts, ends = 'single', to = (a, b) => [a, [(a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b].map(p => lift(p.length > 2 ? [p[1], p[2]] : p));
      levelRail(q, to(wall, second), {posts}); levelRail(q, to(second, corner), {posts}); levelRail(q, to(corner, turn), {posts});
      levelRail(q, side.map(lift), {posts, ends});       // single ovals at the ends of the curved bays (Rau, #1438)
      for (const p of [wall, second, corner, bow]) pillar(q, 'stairs/colBoat', ...p.slice(1), p[0]); newel(q, ...turn); crown(q, ...turn); wellFace(q, ...wall.slice(1));
      for (const x of [BOAT_POSTS.second, 159.35 + .02]) setProp(q, 'stair-console', 'stairs/console', x, EDGE - .002, deck(x) - .113, -Math.PI / 2);
      // Columns free of the rail: under the crossing of the girders, and two under the
      // outer girder (LoC 8468, H1578).
      for (const [x, v] of [[AFT_GIRDER, y], [161.96, OUTER], [159.15, OUTER]]) pillar(q, 'stairs/colBoat', x, v, deck(x));
    });
    levelRail(g, (mid[0][1] > mid[1][1] ? mid : mid.reverse()).map(lift), {posts, ends: 'single'});
    ledge(g, roundWell(0), deck, S.A);
  });
  for (const [v, name] of [['grand-port', 'port'], ['grand-starboard', 'starboard']]) vestibule(s, v, `${P}/${name}`, P, 'arch');
}
// Oak from the edge of a well in to the plinth of the rail beside it: one unbroken
// face goes down from the iron to the foot of the beam (H1577, H1578, LoC 13235). A
// strip of the pale floor lay open there. The well lies on the left of travel.
// It ends in the post at the head of the upper flight, `k.x0`: there one steps from the
// stair on to the floor (H1579). It ran on to the wall, a sill .152 high across the head
// of all ten upper flights.
const ledge = (g, path, deck, k) => { g.mat('stairsOak'); g.mould([[.10, .152], [.030, .152], [.006, .140], [-.010, .122], [-.010, .012], [.004, .001]], path.map(([x, y]) => [Math.min(x, k.x0), y]).map(([x, y]) => [x, y, deck(x)]), {step: .35}); };
// The post of a gallery at the stair wall goes down plain over the face of the well, to
// the two fillets over the leaves, which run on below it into the string (LoC, starboard
// plate, dots 880,1270). It went .33 down and ended in a loose block under the leaves.
const wellFace = (g, x, y, z) => { g.mat('stairsOak'); g.box([x - .13, EDGE - .018, z - .205], [x + .13, EDGE + .03, z + .20], {bevel: .003, step: .3}); };
// Places of the rail round the well of the boat deck.
export const BOAT_POSTS = {second: 161.46, corner: 159.205, turn: 2.62, crest: .89};
// Point on the edge of the well at a given distance to port.
const arcAt = (o, y) => { const p = roundWell(o).filter(q => q[0] < 159.2); let b = p[0]; for (let i = 1; i < p.length; i++) if ((p[i - 1][1] - y) * (p[i][1] - y) <= 0) { const t = (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1] || 1); b = [mix(p[i - 1][0], p[i][0], t), y]; break; } return b; };

function vestibule(s, id, name, parent, window) {
  const r = roomOf(id), [x0, y0, x1, y1] = r.box, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  // At the plate, too high for the beams over A (.188): no picture or written height of these
  // vestibules is known, and the rule alone lowers no room (board #2695).
  const H = r.height;
  s.part({id: name, name: r.name, parent, material: 'stairsFloor', evidence: NARA, status: 'measured'}, g => {
    g.step = .4; g.fill(r.ring, ([x, y]) => [x, y, r.floor(x) + .004], {uv: TILE});
    g.mat('stairsPlaster'); g.fill(r.ring, ([x, y]) => [x, y, r.floor(x) + H], {flip: true});
    g.put('stairs/bowl', cx, cy, r.floor(cx) + H); g.lamp([cx, cy, r.floor(cx) + H - .3], WARM, 1.4, .14);
  });
  roomWalls(s, id, name + '/wall', name, {H, window, note: 'Panelled like the hall it opens from. Inferred.'});
}

// Port half of the opening in the floor round a stair: the floor runs in under
// the lowest steps to the bowed edge of the well.
const underSteps = k => [[165.63, 0], [165.60, 0], [165.60, EDGE], ...lipHalf(k)];

// Middle of the dark band before the stair on A, [y, x less the foot of the
// lowest step], from Rau's plate laid flat with his camera: .25 clear of the
// riser, out round the end of the step to a sharp corner at 161.00, 3.06: 161.001, 3.015
// by stairs-rau-3 and 161.005, 3.110 by stairs-starboard, 161.0 on H1575. It lies .22
// before the foot of the pedestal; at 161.18, where it was, that hid it. From there it
// runs straight outboard to a second corner, where the star at y 3.92 touches it, and then forward beside the rail of the well.
export const BAND = {w: .064, side: 3.62, line: [[0, -.256], [.5, -.247], [1, -.214], [1.4, -.152], [1.7, -.105], [2, -.025], [2.3, .055], [2.52, .125], [2.75, .227], [2.88, .312], [2.98, .428], [3.06, .553]]};
export function bandLine(k) {
  const e = k.side[0][1] / S.A.side[0][1], l = BAND.line.map(([y, x]) => [k.foot + x, y * e]), c = l.at(-1);
  return [...l, [c[0], BAND.side], [165.60, BAND.side]];
}
// Floor of a hall in three pieces that meet: the field with its stars, the
// band, and plain grey from there to the steps and the well.
function bandedFloor(s, g, ring, k, deck) {
  const mid = bandLine(k), n = mid.length, lift = ([x, y]) => [x, y, deck(x) + .004];
  const off = d => mid.map((p, i) => {
    const u = (a, b) => { const l = dist(a, b); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, a = i ? u(mid[i - 1], p) : [1, 0], b = i < n - 1 ? u(p, mid[i + 1]) : a, q = i ? 1 + a[0] * b[0] + a[1] * b[1] : 0;
    return i ? [p[0] + d * (a[0] + b[0]) / q, p[1] + d * (a[1] + b[1]) / q] : [p[0] + d, 0];
  });
  const aft = off(-BAND.w / 2), fore = off(BAND.w / 2);
  halves(s, ring, [[165.63, 0], ...[...aft].reverse()], lift, {uv: TILE});
  mirrored(s, q => {
    q.mat('stairsFloorBand'); q.fill([...aft, ...[...fore].reverse()], lift);
    q.mat('stairsFloorPlain'); q.fill([...fore, ...underSteps(k).slice(2)], lift);
  });
}

// The beam across the hall on A: Fig. 73 puts it at 157.50, frame 31 is at 157.28.
const CROSS = onFrame(157.50);
function aHall(s) {
  const id = 'a-entrance', r = roomOf(id), H = HALL, z = x => r.floor(x) + HALL, P = 'stairs/A', deck = r.floor, k = S.A, yc = EDGE + .145;
  s.part({id: P, name: 'A deck entrance hall', parent: 'stairs/fwd', material: 'stairsFloor', evidence: `${F73} for the tiles; ${NARA}`, ...OLY}, g => {
    g.step = .35; bandedFloor(s, g, r.ring, k, deck);
  });
  s.part({id: P + '/well', name: 'Edge of the well', parent: P, material: 'stairsOak', evidence: `${NARA}; bowed like the steps: H1597, a deck lower`, status: 'measured'}, g => { rim(g, k, 165.58, x => deckZ('A', x) - .1 - B_DROP, deck); apron(g, k, deck); mirrored(s, q => { ledge(q, [[165.58, EDGE], [161.4, EDGE]], deck, S.B); wellFace(q, 163.8, yc, deck(163.8)); }); });
  s.part({id: P + '/ceiling', name: 'White ceiling', parent: P, material: 'stairsPlaster', evidence: `${RAU}, for the boat deck; ${F73}`, status: 'inferred', ship: 'Olympic', note: 'One beam to every frame, as seen a deck higher.'}, g => {
    const inner = thin([...brow].reverse(), .12), lift = ([x, y]) => [x, y, z(x)];
    g.step = .35; halves(s, r.ring, [[165.63, 0], [165.60, 0], [165.60, EDGE + .1], ...thin(shift([[165.6, EDGE], [159.35, EDGE], ...inner], .1).slice(1), .05).map(([x, y]) => [x, Math.max(0, y)])], lift, {flip: true});
    // The beams of the boat deck, a deck lower: inferred from Rau's plate. The grid
    // of small panels in Fig. 73, a retouched print, stands over both halls there,
    // and where Rau shows the same ceiling there is none.
    const ends = [155.62, 165.60], cross = x => Math.abs(x - CROSS) > .10;
    // Beside the well the beams run into its oak, whose face is at 3.266: they ended in
    // stubs .07 before it. Abaft the cross girder they meet those of the middle at 3.40.
    mirrored(s, q => { beamed(q, beamsIn(...ends, .15).filter(cross), ends, [3.24, OUTER, 8.25], z, (x, y) => y > (x < CROSS ? 3.39 : 3.23) && y < (x < 157.56 ? 6.38 : 8.24) && Math.abs(y - OUTER) > .06, {t: RIB, side: [.31]}); bowls(q, LIT, [...QUARTERS, 7.26], z, 1.5); });
    // Between the bow, the cross girder and the oak along y 3.30 lies a corner that one beam
    // of the deck goes through (32F, x 158.19); it hung .127 bare under the plaster there.
    const oakAt = x => { const l = roundWell(.24).filter(p => p[1] > 0); for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0] && a[1] < 3.2) return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return null; };
    // The bow lies aslant to it: the after edge of the casing, .09 off, meets the oak furthest in.
    for (const x of beamsIn(CROSS + .3, 159.1)) { const v = oakAt(x - .09) ?? oakAt(x); if (v !== null && v < 2.9) mirrored(s, q => beamed(q, [x], [x - .5, x + .5], [v - .02, 3.20], z, u => Math.abs(u - x) < .001, {t: RIB})); }   // the hollows under the oak go up to .154, and the case ends above them
    beamed(g, beamsIn(155.62, CROSS), [155.62, CROSS], [-3.40, 3.40], z, () => true, {t: RIB}); bowls(g, [AFT_LIT], [-4.7, 0, 4.7], z, 1.7);
  });
  s.part({id: P + '/beams', name: 'Oak beams and the carved edge of the well', parent: P + '/ceiling', material: 'stairsOak', evidence: F73, ...OLY, note: 'The beam round the well stands where the print puts it, the one across the hall on the frame .22 abaft that place. The two outer ones repeat those of the boat deck: inferred.'}, g => {
    mirrored(s, q => beam(q, [165.62, OUTER], [155.60, OUTER], z, {w: .20, d: .24}));
    // LoC 13235 (Rau), measured with the camera set on the column: the capital of the crest
    // ends 2.51 to 2.54 over A, the under side of the beam lies at 2.51 to 2.55, the leaf band
    // at 2.55 to 2.64, the roll at 2.69 to 2.84. That is this beam .26 deep. It was .17, and
    // the ten columns of the hall ended .08 to .11 under it in the open.
    wellBeam(g, roundWell(.12), z, x => deckZ('boat', x), {d: A_OAK});
    // Across the hall, and out from the well to the sides. A little less deep: where the oaks
    // run into each other their under sides must not lie in one plane.
    beam2(g, [CROSS, OUTER - .08], [CROSS, .08 - OUTER], z(CROSS), A_OAK - .005); mirrored(s, q => { beam2(q, [CROSS + .12, 3.30], [159.15, 3.30], z(158.4), A_OAK - .005); });
  });
  s.part({id: P + '/columns', name: 'Oak columns', parent: P, material: 'stairsOak', evidence: F73 + ': round shafts on carved pedestals', ...OLY, note: 'Two stand under the curve of the well, two at its shoulders, two beside the foot of the stair and two under the upper flights.'}, g => mirrored(s, q => {
    const [ax, ay] = arcAt(.12, .80); pillar(q, 'stairs/colA', ax, ay, deck(ax)); pillar(q, 'stairs/colA', 159.24, EDGE + .12, deck(159.24)); pairAt(q, 'stairs/colA', yc, deck(TWIN)); pillar(q, 'stairs/colA', 163.8, yc, deck(163.8), 'stoolWell'); pillar(q, 'stairs/colA', CROSS, 3.30, deck(CROSS));
  }));
  s.part({id: P + '/rails', name: 'Rails beside the well', parent: P, material: 'stairsIron', evidence: `${F73}; line from ${NARA}`, ...OLY}, g => mirrored(s, q => { q.step = .22; levelRail(q, [[TWO.x[1] + .13, yc, deck(162)], [162.6, yc, deck(162)], [163.67, yc, deck(162)]], {posts: [['pair', TWIN, yc, deck(TWIN), Math.PI / 2], ['stoolWell', 163.8, yc, deck(163.8)]]}); stub(q, k, yc, deck(TWIN)); }));
  // No round light in the doors of these halls: H1575, H1577, H1578 and LoC 13235 show
  // panelled ones.
  roomWalls(s, id, P + '/wall', P, {H, cut: w => Math.abs(w.p[0] - w.q[0]) < .01 && w.p[0] > 165 ? [[0, 8.27 - 3.14], [8.27 + 3.14, w.length]] : null});
  s.part({id: P + '/seats', name: 'Seats', parent: P, material: 'wicker', evidence: `White Star Line sheet 2 for their places; ${F73} for their form`, ...OLY}, g => {
    for (const i of itemsIn(id)) {
      if (i.kind === 'sofa') g.put('stairs/settee', clamp(i.x, 156.02, 165.12), clamp(i.y, -7.72, 7.72), deck(i.x), wallTurn(i, r));
      else g.put('stairs/wicker', clamp(i.x, 156.1, 165.1), clamp(i.y, -7.6, 7.6), deck(i.x), wallTurn(i, r));
    }
    // The pair in the foreground of the print.
    g.put('stairs/wicker', 157.25, 2.10, deck(157), -1.25); g.put('stairs/wicker', 157.62, 1.34, deck(158), 1.95);
  });
  for (const [v, name] of [[PORT.id, 'port'], [STAR.id, 'starboard']]) vestibule(s, v, `${P}/${name}`, P, 'arch');
}
// Seats turn their backs to the wall they stand nearest.
function wallTurn(i, r) {
  const best = r.walls.map(w => { const d = [w.q[0] - w.p[0], w.q[1] - w.p[1]], t = clamp(((i.x - w.p[0]) * d[0] + (i.y - w.p[1]) * d[1]) / w.length ** 2); return {o: Math.hypot(i.x - w.p[0] - d[0] * t, i.y - w.p[1] - d[1] * t), a: Math.atan2(d[0], -d[1])}; }).sort((a, b) => a.o - b.o)[0];
  return best.a;
}
// Straight cased beam.
function beam2(g, p, q, z, d) { const f = () => z; wellBeam(g, [p, q], f, () => z + .001, {d}); g.mat('stairsOak'); }

function bHall(s) {
  const id = 'b-first-entrance', r = roomOf(id), z = x => deckZ('A', x) - .1 - B_DROP, P = 'stairs/B', deck = r.floor, k = S.B, yc = EDGE + .145;
  s.part({id: P, name: 'B deck entrance hall', parent: 'stairs/fwd', material: 'stairsFloor', evidence: `${F73}: the floor of A deck; ${NARA}`, ...OLY}, g => {
    g.step = .35; bandedFloor(s, g, r.ring, k, deck);
  });
  s.part({id: P + '/well', name: 'Edge of the well', parent: P, material: 'stairsOak', evidence: `${NARA}; bowed like the steps: H1597, a deck lower`, status: 'measured'}, g => { rim(g, k, 165.58, under('B'), deck); apron(g, k, deck); mirrored(s, q => { ledge(q, [[165.58, EDGE], [161.3, EDGE]], deck, S.C); wellFace(q, 163.8, yc, deck(163.8)); }); });
  s.part({id: P + '/ceiling', name: 'White ceiling', parent: P, material: 'stairsPlaster', evidence: `${RAU}, for the boat deck`, status: 'inferred', ship: 'Olympic', note: 'One beam to every frame, as seen two decks higher.'}, g => {
    g.step = .35; halves(s, r.ring, [[165.63, 0], [165.60, 0], [165.60, EDGE + .1], ...lipHalf(S.A, .1)], ([x, y]) => [x, y, z(x)], {flip: true});
    const ends = [155.62, 165.60], Y = EDGE + .145; mirrored(s, q => { beamed(q, beamsIn(...ends, .15), ends, [Y + .08, OUTER, 8.43], z, (x, y) => y > Y + .06 && y < 8.42 && Math.abs(y - OUTER) > .06, {t: RIB_B}); bowls(q, LIT, [...QUARTERS, 7.36], z, 1.6); bowls(q, [AFT_LIT], [...QUARTERS, 7.36], z, 1.4); });
    beamed(g, beamsIn(155.62, 160.70), [155.62, 160.90], [-Y + .1, Y - .1], z, (x, y) => x < lipAt(S.A, y) - .28, {t: RIB_B}); bowls(g, [AFT_LIT, LIT[3]], [-1.2, 1.2], z, 1.4);
  });
  s.part({id: P + '/girders', name: 'Oak girders', parent: P + '/ceiling', material: 'stairsOak', evidence: RAU + ': the girders of the boat deck', status: 'inferred', ship: 'Olympic', note: 'In line with those above: over the columns, and a second one outboard.'}, g => mirrored(s, q => {
    beam(q, [161.64, EDGE + .145], [155.60, EDGE + .145], z, {w: .20, d: .22}); beam(q, [165.62, OUTER], [155.60, OUTER], z, {w: .20, d: .22});
  }));
  s.part({id: P + '/columns', name: 'Oak columns', parent: P, material: 'stairsOak', evidence: `${F73}: the columns of A deck; posts from ${NARA}`, ...OLY}, g => mirrored(s, q => { pairAt(q, 'stairs/colB', yc, deck(TWIN)); pillar(q, 'stairs/colB', 163.8, yc, deck(163.8), 'stoolWell'); }));
  s.part({id: P + '/rails', name: 'Rails beside the well', parent: P, material: 'stairsIron', evidence: `${F73}; line from ${NARA}`, ...OLY}, g => mirrored(s, q => { q.step = .22; levelRail(q, [[TWO.x[1] + .13, yc, deck(162)], [162.6, yc, deck(162)], [163.67, yc, deck(162)]], {posts: [['pair', TWIN, yc, deck(TWIN), Math.PI / 2], ['stoolWell', 163.8, yc, deck(163.8)]]}); stub(q, k, yc, deck(TWIN)); }));
  roomWalls(s, id, P + '/wall', P, {H: r.height - B_DROP, note: 'The panelling of A deck, one deck lower. Inferred.', cut: w => Math.abs(w.p[0] - w.q[0]) < .01 && w.p[0] > 165 ? [[0, 8.46 - 3.14], [8.46 + 3.14, w.length]] : null});
  s.part({id: P + '/seats', name: 'Seats', parent: P, material: 'stairsRose', evidence: F73, status: 'inferred', ship: 'Olympic', note: 'Repeated from A deck. The plans mark none here.'}, g => mirrored(s, q => { q.put('stairs/settee', 156.05, 2.0, deck(156), 0); q.put('stairs/wicker', 156.15, 5.05, deck(156), .1); })); // clear of the door at 3.2 to 4.4
}

// --- after staircase ----------------------------------------------------------------
// Well in A deck. Sheet A of the archives' plan bows it out aft to x 87.88; only
// that of B is square (#1520, #1590). The form of the curve is that of Fig. 83.
// The curve is the `brow` of the cut in the deck, from the middle to the side.
const AFT = plan.cuts.find(c => c.name === 'aftGrand' && c.deck === 'A'), aftBrow = smoothed(AFT.brow.map(p => [...p, 0]), 3).map(p => p.slice(0, 2));
const aftEdge = [[94.22, S.aB.edge], ...[...aftBrow].reverse(), ...aftBrow.slice(1).map(([x, y]) => [x, -y]), [94.22, -S.aB.edge]], aftWell = o => shift(aftEdge, o);
// Part of a line between two places on it.
function between(line, p, q) {
  const at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + dist(line[i - 1], line[i]));
  const s = c => { let best = [9, 0]; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = dist(a, b), t = clamp(((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1])) / l / l), d = dist(c, [mix(a[0], b[0], t), mix(a[1], b[1], t)]); if (d < best[0]) best = [d, at[i - 1] + t * l]; } return best[1]; }, a = s(p), b = s(q);
  return [p, ...line.filter((_, i) => at[i] > a + .03 && at[i] < b - .03), q];
}
// Rail, columns and beams on A, after the photograph of Olympic's with a camera
// fitted without rail and well (briefs/stairs.md, part 9). The rail swings out
// of a post at each shoulder into one round bow. In the middle of the bow stands
// a post with a column, under the beam that crosses the hall; 2 m to each side a
// post without one, turned to the line of the rail. Two columns stand free of
// the rail, where that beam meets the girders beside the dome.
const BOW_SIDE = 2.0;
export function afterPosts(y) {
  const line = aftWell(.145), i = line.findIndex((p, j) => j && line[j - 1][1] > BOW_SIDE && p[1] <= BOW_SIDE), [a, b] = [line[i - 1], line[i]], t = (a[1] - BOW_SIDE) / (a[1] - b[1]), crest = Math.min(...line.map(p => p[0]));
  return {line, ahead: [S.aB.x0, y], corner: [AFT.brow.at(-1)[0] - .145, y], side: [mix(a[0], b[0], t), BOW_SIDE], turn: Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, mid: [crest, 0], free: [onFrame(crest), y]};   // the beam and the free columns on frame 46 aft, .05 before the rail
}
function afterBow(s, P, {f, y, z, evidence}) {
  const {line, ahead, corner, side, turn, mid, free} = afterPosts(y);
  const own = {parent: P, evidence, ...OLY};
  s.part({id: P + '/rail', name: 'Rail round the well', material: 'stairsIron', ...own, note: 'The depth of the bow is that of Titanic’s own plan, its round form that of Fig. 83 and the photograph. Posts and columns stand on it as on Olympic.'}, g => {
    g.step = .22; const posts = [...[ahead, corner].flatMap(([u, v]) => [['stoolAftSide', u, v, f], ['stoolAftSide', u, -v, f]]), ['stoolAftMid', ...mid, f], ['stoolAftBow', ...side, f, turn], ['stoolAftBow', side[0], -side[1], f, -turn]], up = l => l.map(([u, v]) => [u, v, f]), ends = 'bow';
    mirrored(s, q => { levelRail(q, up([ahead, [(ahead[0] + corner[0]) / 2, y], corner]), {posts, ends}); newel(q, 'stoolAftBow', ...side, f, turn);
      // The posts beside the stair go down plain over the face of the well (H1576, H1579).
      for (const [u] of [ahead, corner]) { const e = S.aB.edge; q.mat('stairsOak'); q.box([u - .135, e - .018, f - .33], [u + .135, e + .03, f + .24], {bevel: .003, step: .3}); }
    });
    const over = ([u, v]) => [u, -v], run = [corner, side, mid, over(side), over(corner)]; for (let i = 1; i < run.length; i++) levelRail(g, up(between(line, run[i - 1], run[i])), {posts});   // a scroll either side of one great oval (H1576, H1579), not three ovals alike
  });
  s.part({id: P + '/columns', name: 'Oak columns round the well', material: 'stairsOak', ...own}, g => { mirrored(s, q => { for (const [u, v] of [ahead, corner]) pillar(q, 'stairs/colAftDome', u, v, f, 'stoolAftSide'); pillar(q, 'stairs/colAftDome', ...free, f, 'stoolAft'); }); pillar(g, 'stairs/colAftDome', ...mid, f, 'stoolAftMid'); });
  s.part({id: P + '/girders', name: 'Oak girders round the dome', material: 'stairsOak', ...own}, g => {
    mirrored(s, q => beam(q, [94.24, y], [85.26, y], z, {w: .20, d: GIRDER, plain: true, white: RIB_AFT})); beam(g, [free[0], y - .1], [free[0], .1 - y], z(free[0]), {w: .20, d: GIRDER, plain: true, white: RIB_AFT});
  });
}
function after(s) {
  const id = 'a-after-entrance', r = roomOf(id), z = x => deckZ('boat', x) - AFT_DROP, P = 'stairs/aft', deck = r.floor, B = S.aB, C = S.aC, Y = B.edge, DOME = {x: 91.02, rx: 2.60, ry: 2.60};   // the dentils: see the section of the ring below
  const note = 'The text says this stair is “in style exactly similar” to the forward one.', PIC = 'photograph of Olympic’s (titanic-references, found/stairs/olympic-after-staircase.jpg)';
  s.part({id: P, name: 'After grand staircase, A deck', parent: 'stairs', material: 'stairsFloor', evidence: `The Shipbuilder 1911, p. 69; ${F83}; ${NARA}`, ...OLY, note}, g => {
    // Plain, without a star (H1579, and the hall itself in the photograph from aft).
    g.step = .35; g.mat('stairsFloorPlain'); halves(s, r.ring, [[95.07, 0], [94.24, 0], [94.24, Y], ...[...aftBrow].reverse()],([x, y]) => [x, y, deck(x) + .004], {uv: TILE});
    edging(g, ...bandLines(aftEdge, .42, .47), deck);  // a dark line along the well (H1579)
  });
  s.part({id: P + '/ceiling', name: 'White ceiling', parent: P, material: 'stairsPlaster', evidence: PIC, ...OLY, note}, g => {
    g.step = .35; const R = DOME.rx + .1, arc = range(0, Math.PI, 24).map(q => [DOME.x + R * Math.cos(q), R * Math.sin(q)]);
    halves(s, r.ring, [[95.07, 0], ...arc], ([x, y]) => [x, y, z(x)], {flip: true});
    // In the photograph one white beam goes to every frame (with the camera scaled
    // on the columns: 87.71, 88.75, 89.77, 90.57 for frames 46 to 43 aft at 87.78,
    // 88.70, 89.61, 90.53), one as deep crosses them at about y 4.95. The line in the
    // middle of the after bay is inferred: only an end of it shows.
    //
    // Bowls. H1579 shows eleven to starboard; laid on the ceiling with its camera (a bay is
    // .91, the camera good to .08) they stand in the bays by turns, like the black squares
    // of a board: at y 4.45 in 90.07 (and 88.24, 91.90: the other photograph), at 5.65 and
    // 7.5 in 89.15, 90.98, 92.81 and 94.64, farther out in 90.07 again. All rows hung in the
    // same bays. Titanic's hall ends at y 6.19 forward of 89.68: there the second row hangs
    // .09 farther in and the third falls away. One hangs in each corner by the ring, on a
    // stem of .08: the rays of both photographs meet at 88.24 and 93.73, 2.88 (they had
    // been put at 88.47 and 93.57, .23 from a frame). Port by symmetry.
    const step = onFrame(89.6), even = [88.2, 90.1, 91.9].map(middle), odd = [87.3, 89.15, 90.98, 92.81, 94.64].map(middle), corners = [88.2, 93.7].map(middle), wide = middle(86.4), Y3 = Y + .145, yes = () => true;
    mirrored(s, q => {
      beamed(q, beamsIn(85.28, step), [85.28, step], [Y3 + .06, 4.95, 8.27], z, yes, {t: RIB_AFT, long: [4.95], side: [.25, undefined, .24], end: [.24]});
      beamed(q, [step, ...beamsIn(step, 95.03)], [step, 95.03], [Y3 + .06, 4.95, 6.15], z, yes, {t: RIB_AFT, long: [4.95], side: [.25, undefined, .24], end: [undefined, .24]});
      bowls(q, [wide, ...even], [4.45], z, 1.3); bowls(q, odd, [5.56], z, 1.1); bowls(q, odd.slice(0, 2), [7.5], z, 1.3); for (const u of corners) hungBowl(q, u, 2.88, z(u), .08, 1.1);
    });
    // Behind the well up to the beam over its bow.
    const x1 = onFrame(afterPosts(Y3).mid[0]); beamed(g, beamsIn(85.28, x1), [85.28, x1], [-Y3 + .06, 0, Y3 - .06], z, yes, {t: RIB_AFT, long: [0], side: [.25, undefined, .25], end: [.24, .31]}); bowls(g, [wide], [-2.4, 2.4], z, 1.3);   // 2.2 to 2.7 in the photograph; ±1.6 was a guess
  });
  // Its section is on H1579: lower edge of the oak 2.82 from the middle at z 27.62,
  // joint of oak and white 2.71 at 27.71, foot of the glass 2.59 at 28.07. The list of
  // 1935 has the dome 18 ft 6 across, 2.82 in radius. The opening of the deck on the
  // plan is 5.30 across, and the ring goes up through it.
  dome(s, P + '/dome', P, {...DOME, z, rise: .78, bays: AFT_BAYS, iron: AFTER_IRON, lamps: 6, out: .34, size: 1, up: .05, inset: .024, plain: true, evidence: `${NARA}: “Dome over 1st Cl Ent”; ${RAU} for its form`, note});
  s.part({id: P + '/well', name: 'Edge of the well', parent: P, material: 'stairsOak', evidence: NARA, status: 'measured'}, g => { wellBeam(g, aftWell(.12), under('A'), deck); ledge(g, aftWell(0), deck, S.aB); });
  // Hers had a settee against the aft wall (end at y -2.2), long ones at either side wall
  // and one before the forward wall to starboard (y -4.1 and outward), and a figured carpet
  // whose corner lies at x 89.15, y -3.49 (the photograph; H1579). Between the doors and
  // windows of Titanic's walls they stand as near those places as they can. How far the
  // carpet goes on aft and outboard is not in the picture.
  s.part({id: P + '/seats', name: 'Settees and carpet', parent: P, material: 'stairsRose', evidence: `H1579; ${PIC}`, ...OLY, note: 'Titanic’s plan marks no seats here. Settees of the form made for the forward halls; hers have cabriole legs.'}, g => {
    for (const [u, v, a] of [[85.60, -2.97, 0], [94.69, -4.84, Math.PI], ...[86.05, 88.86].flatMap(u => [[u, -7.93, Math.PI / 2], [u, 7.93, -Math.PI / 2]])]) g.put('stairs/settee', u, v, deck(u), a);
    const [a, b, c, d] = [86.30, 89.15, -7.45, -3.49], h = u => deck(u) + .016; g.mat('restRug');
    g.quad([b, c, h(b)], [0, d - c, 0], [a - b, 0, h(a) - h(b)], {step: .4, uv: (p, q) => [p / (d - c), q / (b - a)]}); g.mould([[0, 0], [0, .011]], [[a, c], [a, d], [b, d], [b, c]].map(([u, v]) => [u, v, h(u) - .011]), {closed: true});
  });
  // Long bays of the after stair end in a bow with garlands (H1576, #1437).
  afterBow(s, P, {f: deck(90), y: Y + .145, z, evidence: `${PIC}; ${F83}; depth from ${NARA}, sheet A`});
  // The house over it stands .1 into the deck: ceiling and oak end just below.
  roomWalls(s, id, P + '/wall', P, {H: r.height - .004, white: RIB_AFT, note, cut: w => Math.abs(w.p[0] - w.q[0]) < .01 && w.p[0] > 95 ? [[0, 6.19 - 3.31], [6.19 + 3.31, w.length]] : null});
  s.part({id: P + '/cheeks', name: 'Ends of the stair wall', parent: P, material: 'stairsOak', evidence: NARA, status: 'measured'}, g => mirrored(s, q => { q.step = .3; inWall(q, [94.27 - T + .01, Y + .14], [95.11, Y + .14], deck(95), l => oakWall(q, l, r.height, {y: 0, bay: .8, strips: [false, false]})); }));
  const F = {B: P + '-B', C: P + '-C'};
  for (const [k, n, q] of [['B', 'B to A deck', B], ['C', 'C to B deck', C]]) { s.part({id: F[k], name: 'Stairs, ' + n, parent: 'stairs', material: 'stairsOak', evidence: NARA, status: 'measured', note}); flight(s, q, F[k], {parent: F[k], lower: k === 'C', cherubHere: k === 'B'}); }
  const topH = deckZ('boat', 94) - .1;
  backWall(s, B, F.B, F.B, topH, {foot: B.land - .31, last: true, arch: true}); afterArch(s, B, F.B, F.B + '/back', topH);
  backWall(s, C, F.C, F.C, B.land - .30, {foot: deckZ('C', 93), over: B}); painting(s, C, F.C, F.C + '/back', 'landscape', B.land - .30);
  // On B deck the hall is the restaurant's reception room, so only the well's edge and rails.
  s.part({id: F.B + '/well', name: 'Edge of the well', parent: F.B, material: 'stairsOak', evidence: NARA, status: 'measured'}, g => {
    const d = flat('B'), c = under('B'), k = B, x1 = k.lip[1], x0 = plan.cuts.find(c => c.name === 'aftGrand' && c.deck === 'B').a;
    // The tiles of the reception room go on under the lowest step, joint to joint.
    // They lay only beside the step: before its bowed front a slit of up to .1 was open (H1576 29).
    g.mat('restTile'); g.fill([[x0, -Y - .02], [x1, -Y - .02], [x1, Y + .02], [x0, Y + .02]], ([x, y]) => [x, y, d(x) + .006]); g.mat('stairsOak'); rim(g, k, 94.22, c, d); apron(g, k, d); mirrored(s, q => ledge(q, [[94.22, Y], [90.1, Y]], d, S.aC));
  });
  // The boy with the lamp stands here too, on the pedestal of the middle rail (H1576).
  s.part({id: 'stairs/cherub-after', name: 'Bronze boy with a lamp, after stair', parent: F.B + '/posts', material: 'stairsBronze', evidence: 'H1576', ...OLY}, g => boy(g, B, 'right'));
  s.part({id: F.B + '/rails', name: 'Rails beside the well', parent: F.B + '/well', material: 'stairsIron', evidence: `${F73}; line from ${NARA}`, ...OLY, note}, g => mirrored(s, q => {
    q.step = .22; const f = deckZ('B', 91), y = Y + .145, x = B.side[0][0] + .12, e = B.x0; levelRail(q, [[x + .13, y, f], [(x + e) / 2, y, f], [e - .13, y, f]], {posts: [x, e].map(u => ['stool', u, y, f]), ends: 'bow'}); stub(q, B, y, f, x); pillar(q, 'stairs/colAft', x, y, f); pillar(q, 'stairs/colAft', e, y, f); impost(q, e, y, f + COLS.colAft[0], .33);
  }));
}
