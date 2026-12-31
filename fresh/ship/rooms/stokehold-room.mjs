// What stands in the six fan rooms on F, and the head of the trunks under them.
//
// Fig. 44: from the flange of each fan, which is the width of its casing and reaches from the middle
// line to `out`, the trunk goes down through F, parts from its twin at a cusp some .3 m under the deck,
// and swings outboard into the level trunk of machinery-air.mjs.
import {mix} from '../core.mjs';
import {listOf} from '../networks.mjs';
import {SIZES} from '../props/stokehold-fans.mjs';

// `way` 1: motors forward. They stand away from the air shaft, the mouths toward it: Plate VI and Fig. 44
// for rooms 1 and 2; the doors of Plate V agree in rooms 2, 3 and 4. Which room has the 50 in pair: inferred.
// Room 3: beam 9F of F stands .56 forward of the middle of the pair, and the after wall lets it go no farther
// aft. `open`, half the length of the trunk at the deck, is there .03 less than the flange, so that only 8F is cut.
export const PAIRS = [{n: 1, x: 105.76, way: -1, size: 40}, {n: 2, x: 125.29, way: 1, size: 55}, {n: 3, x: 136.60, way: -1, size: 55, open: .535}, {n: 4, x: 160.90, way: 1, size: 55}, {n: 5, x: 171.30, way: -1, size: 55}, {n: 6, x: 196.55, way: -1, size: 50, below: 195.23}];
// Room 6: the stokers' stair goes down to port through a slot at x 193.73 to 196.05, y 2.28 to 3.02 (machinery-way.mjs),
// so the casings stand forward of it; the trunk below keeps its place at `below`.
const WALL = {1: 102.41, 2: 127.26, 3: 134.63, 4: 163.21, 5: 169.12, 6: 193.73}; // the wall on the side of the motors
export const pairOf = n => PAIRS.find(p => p.n === n);
export const openOf = ({open, size}) => open ?? SIZES[size].half - .01;
// The pairs stand as soon as the list has their mouths at the middle line. Before that (mouths at y 1.4) the
// opening in F, the trunks and the cables are the old ones, and a pair would join nothing.
export const PAIRED = Math.abs(listOf('ventilation').get('air/duct/stoke-1/cross/p').path[0][1]) < 1;
// The simplified fans and boxes of the plan data that the pairs replace, and three more where no source shows a
// fan: Plate V has the word FANS in the six rooms only, none in the cabin on F; the plans of C name neither.
const ROOMS = /^F\/(f-third-no3-fan-room|f-food-service-fan-room|f-ventilation-fan-room-[a-z-]+)\/(ventilator|apparatus)-\d+$/;
const STRAY = new Set(['F/f-third-no3-port-ae/ventilator-2', 'C/c-restaurant-fan/ventilator-1', 'C/c-fan-fore/ventilator-1']);
export function clearSymbols(plan) {
  for (const d of ['C', 'F']) { const list = plan.houses[d].items; for (let i = list.length - 1; i >= 0; i--) if (STRAY.has(list[i].id) || (PAIRED && ROOMS.test(list[i].id))) list.splice(i, 1); }
}
// Plate VI, room 2: no wall stands between the air shaft and the fans. The sloping floor of the shaft comes down to
// .42 over F, where a short plate stands, and over it the room is open to the shaft up to E. So in rooms 2 to 6
// (3 to 6 inferred from it); in room 1 the shaft comes straight down through E.
export const MOUTH = {sill: .42, half: 1.69, top: .05, wall: {2: 123.792, 3: 137.882, 4: 159.862, 5: 172.816, 6: 193.734}};
// The opening between shaft and room, for all that stands across it: across the ship and up, [y0, z0, y1, z1].
export const mouthOf = (n, deckZ) => { const x = MOUTH.wall[n]; return [-MOUTH.half, deckZ('F', x, 0) + MOUTH.sill, MOUTH.half, deckZ('E', x, 0) - MOUTH.top]; };
// From where to where along the ship the shaft of room n reaches at height z. Its last stretch is a wedge: the
// sloping floor on the one side, the wall of the room on the other. `inner` is how far the plates stand in from the size on the list.
export const inner = ([l, w]) => [l / 2 - .13, w / 2 - .06];
export function shaftAt(n, z, deckZ) {
  const {path: p, size} = listOf('ventilation').get(`air/duct/stoke-${n}/trunk`), [l] = inner(size), a = p.at(-2), wall = MOUTH.wall[n], lo = mouthOf(n, deckZ)[1];
  if (z < lo || z > p[0][2]) return null;
  if (z < a[2]) { const x = mix(wall, a[0] - Math.sign(wall - a[0]) * l, (z - lo) / (a[2] - lo)); return [Math.min(x, wall), Math.max(x, wall)]; }
  for (let i = 1; i < p.length - 1; i++) if (z >= p[i][2] && z <= p[i - 1][2]) { const x = mix(p[i][0], p[i - 1][0], (z - p[i][2]) / (p[i - 1][2] - p[i][2] || 1)); return [x - l, x + l]; }
  return null;
}
export function openShafts(plan, deckZ) {
  const walls = plan.houses.F.walls;
  for (const x of Object.values(MOUTH.wall)) {
    const i = walls.findIndex(w => !w.opening && /fan-room/.test(w.room) && Math.abs(w.p[0] - x) < .02 && Math.abs(w.q[0] - x) < .02 && Math.min(w.p[1], w.q[1]) < -MOUTH.half && Math.max(w.p[1], w.q[1]) > MOUTH.half);
    if (i < 0) continue; // done before
    const w = walls[i], cuts = [Math.min(w.p[1], w.q[1]), -MOUTH.half, MOUTH.half, Math.max(w.p[1], w.q[1])], height = +(deckZ('E', x, 0) - deckZ('F', x, 0) - MOUTH.sill - MOUTH.top).toFixed(3);
    walls.splice(i, 1, ...[0, 1, 2].map(k => ({...w, p: [x, cuts[k]], q: [x, cuts[k + 1]], ...(k === 1 ? {opening: {type: 'loading', sill: MOUTH.sill, height, status: 'sister', source: 'The Shipbuilder 1911, Plate VI: the fan room is open to its air shaft'}} : {})})));
  }
}
// Order in which they were stopped: from the engine room forward (inferred; the inquiry gives only that the stokeholds came first).
export const stopOf = n => 900 + (n - 1) * 110;
// Controllers: one to each motor (place inferred). Between the two motors, back to its own motor and clear of
// the box on its side, so that the man who comes in by the door on the middle line has both wheels and the
// lever at hand, with .65 to .9 m to stand in. The small pair of room 1 leaves only .3 m there, and has
// 1.7 m free behind the motors: there they stand at the wall. In the axes of the pair: [x, y], turn.
export const controllers = ({half: H, m, s: [sy]}, wall) => [1, -1].map(q => { const y = sy - .665 * m - .35; return y > .6 ? {q, at: [H + .55, q * y], turn: -q * Math.PI / 2} : {q, at: [wall - .27, q * .62], turn: Math.PI}; });

// The curved head. q: side; F: the deck; z, h: middle and half height of the level trunk; w: half its breadth along the ship; y1: where it is level.
export function head(g, {q, xc, xe = xc, size, open = SIZES[size].half - .01, F, z, h, w, y1, collar}) { // xe: where the level trunk lies, if not under the fan
  const out = SIZES[size].out, N = 10, deep = F - (z - h), high = F - (z + h);
  const bez = (a, b, c, d, t) => { const s = 1 - t; return s * s * s * a + 3 * s * s * t * b + 3 * s * t * t * c + t * t * t * d; }, rows = [];
  // Two lines in the plane across the ship: the inner one down past the cusp and out along the bottom, the outer one round the corner.
  for (let i = 0; i <= N; i++) {
    const t = i / N, inner = [bez(.012, .012, .35 * y1, y1, t), bez(0, -deep * .95, -deep, -deep, t)], outer = [bez(out, out, out + .05, y1, t), bez(0, -high * .8, -high, -high, t)], k = t * t * (3 - 2 * t), b = mix(open, w, k), x = mix(xc, xe, k);
    rows.push([[1, outer], [-1, outer], [-1, inner], [1, inner]].map(([s, [y, d]]) => [x + s * b, q * y, F + d]));
  }
  g.loft(rows, {closeU: true, both: true, creaseCol: [0, 1, 2, 3, 4]});
  // A frame of angle round the opening in the deck, and angles where the plates of the head meet.
  collar(g, rows[0].map(p => [p[0], p[1], F - .024]), [0, 0, 1], .08); collar(g, rows.at(-1), [0, q, 0], .045);
  for (const i of [4, 7]) { const a = rows[i], c = [0, 1, 2].map(k => rows[i + 1][0][k] - rows[i - 1][0][k] + rows[i + 1][3][k] - rows[i - 1][3][k]); collar(g, a, c, .045); }
  return rows.at(-1);
}
// The pair and its controllers in room n, on the floor. The names of the controllers come with the cables; until
// then a controller answers to the cable of its motor.
export function set(g, n, floor) {
  const {x, way, size} = pairOf(n), P = SIZES[size], turn = way > 0 ? 0 : Math.PI, stop = stopOf(n), wires = listOf('electrical');
  g.put('prop/stokehold-fans', x, 0, floor, turn, {with: {size, stop}, net: ['p', 's'].map(s => `air/fan/stoke-${n}/${s}`)});
  // The fan on the +y side of the pair is the one that stops first; a pair turned round has it to starboard.
  for (const c of controllers(P, Math.abs(WALL[n] - x))) { const id = `stoke-${n}/${c.q * way > 0 ? 'p' : 's'}`, own = `el/fan/controller/${id}`; g.put('prop/fan-controller', x + way * c.at[0], way * c.at[1], floor, turn + c.turn, {with: {stop: stop + (c.q > 0 ? 0 : 55)}, net: [wires.has(own) ? own : `el/fan/cable/${id}`]}); }
}
// The six rooms.
export function fans(s) {
  if (!PAIRED) return;
  for (const {n} of PAIRS) s.part({id: `machinery-fans-${n}`, name: `Stokehold fans, boiler room ${n}`, parent: `machinery-br${n}`, material: 'store/grey-paint', evidence: 'The Shipbuilder 1911: p. 49 for number, sizes and makers (Davidson; motors by W. H. Allen); Figs 49 and 50 for form; Plate VI and Fig. 44 for size and place; Plate V for the rooms', status: 'sister', ship: 'Olympic', note: `${n < 3 ? '' : 'Place after rooms 1 and 2. '}Where the controllers stand, and which room has the 50 in pair, is inferred`}, g => { set(g, n, floorOf(n)); FIGURE?.(g, n, floorOf(n)); });
}
// The list has the mouth .02 over the deck, inside the fan.
const floorOf = n => listOf('ventilation').get(`air/fan/stoke-${n}/p`).joints.out[2] - .02;
// Only in a draft: a man of 1.73 m beside the fans, to judge their size by. FAN_FIGURE names the file that draws him.
const FIGURE = process.env.FAN_FIGURE ? (await import(process.env.FAN_FIGURE)).default : null;
