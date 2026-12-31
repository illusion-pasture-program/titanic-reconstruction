// Where the eleven winches stand and where a wire lands on them. Taken by winches.mjs,
// which draws them, and by masts.mjs, whose derrick wires end there. It imports neither
// front.mjs nor cargo.mjs, which load one another with masts.mjs: whoever asks brings
// the height of the deck along, `floor(deck, x)`.
//
// Which kind stands where: The Shipbuilder 1911, p0314. Place and length: NARA 5722336.
// Which way round: plan (drums forward on the electric cargo winches, outboard on the boat
// winches, main shaft away from the mast on the steam ones); H1536 for the brake side of
// winch 6, starboard; the boat deck of Olympic looking aft for the forward starboard boat
// winch, brake forward. The brake side of the others is inferred.
import {plan} from './plan.mjs';
import {AXIS, FOOT, onDrum} from './props/winch-steam.mjs';

const PI = Math.PI;
// The standard since 25 December. FRESH_WINCHES=old shows the plain symbols of before, for comparison only.
export const NEW = globalThis.process?.env?.FRESH_WINCHES !== 'old';

const gear = plan.cargo.gear.filter(c => c.kind === 'winch'), near = (d, x, s) => gear.find(c => c.d === d && Math.abs(c.x - x) < 1.5 && Math.sign(c.y) === s) ?? (() => { throw Error(`winches: the plan has none on ${d} at ${x}`); })();
// The plan draws these two 2.15 and 2.28 m long and the machine is 2.30 over its foot: so
// far aft that it clears the coaming of hatch 5 and the rail before the poop.
const AFT = {'cargo-3': .10, 'cargo-4': .10};
const boats = plan.promDeck.items.filter(i => i.kind === 'boatWinch');
const cargo = (id, hatch, d, x, s, prop, turn, more) => { const c = near(d, x, s); return {id, hatch, prop, d, x: c.x - (AFT[id] ?? 0), y: c.y, turn, with: more, plan: [c.w, c.h]}; };
const boat = (id, x, s) => { const c = boats.find(i => Math.abs(i.x - x) < 1 && Math.sign(i.y) === s); return {id, prop: 'winch-boat', d: 'boat', x: c.x, y: c.y, z: c.z, turn: s > 0 ? PI : 0, with: {hand: -s}, plan: [c.w, c.h]}; };

export const WINCHES = [
  cargo('steam-1', 1, 'B', 230.9, 0, 'winch-steam', 0, {}),
  cargo('steam-2', 2, 'B', 222.75, -1, 'winch-steam', PI, {}),
  cargo('steam-3', 2, 'B', 222.75, 1, 'winch-steam', PI, {}),
  cargo('cargo-1', 3, 'C', 207.85, -1, 'winch-cargo', PI / 2, {hand: -1}),
  cargo('cargo-2', 3, 'C', 207.85, 1, 'winch-cargo', PI / 2, {hand: 1}),
  cargo('cargo-3', 5, 'C', 30.65, 0, 'winch-cargo', PI / 2, {hand: -1}),
  cargo('cargo-4', 6, 'B', 21.83, 0, 'winch-cargo', PI / 2, {hand: -1}),
  boat('boat-1', 167.1, -1), boat('boat-2', 167.1, 1), boat('boat-3', 93, -1), boat('boat-4', 93, 1),
];
export const winch = id => WINCHES.find(w => w.id === id);
// The machines stand level and the deck has sheer: the bed lies on the higher of its two
// ends, and a steel seating fills what is left under the other (winches.mjs). `half`: of
// the bed, along the ship.
export const half = w => w.prop === 'winch-steam' ? FOOT.ends[1] : 1.15;
export const foot = (w, floor) => w.z ?? Math.max(floor(w.d, w.x - half(w)), floor(w.d, w.x + half(w)));
// A point of the machine in the ship.
export const inShip = (w, [x, y, z], floor) => { const c = Math.cos(w.turn), s = Math.sin(w.turn); return [w.x + x * c - y * s, w.y + x * s + y * c, foot(w, floor) + z]; };

// The two wires of the stowed derrick end on the inner drums of the pair at hatch 2: the
// runner to port, the span's hauling part to starboard. Where a wire that comes from
// `from` touches its drum, and at what angle about the shaft.
export const ROVE = {'steam-3': {side: 1, what: 'runner'}, 'steam-2': {side: -1, what: 'span'}};
export function landing(id, from, floor) {
  const w = winch(id), {side} = ROVE[id], d = onDrum(side, 0), mid = inShip(w, [AXIS[0], d.y, AXIS[1]], floor), dx = (from[0] - mid[0]) * Math.cos(w.turn) + (from[1] - mid[1]) * Math.sin(w.turn), dz = from[2] - mid[2], far = Math.hypot(dx, dz);
  const a = Math.atan2(dz, dx) + Math.acos(d.r / far); // over the top of the drum
  return {at: inShip(w, [AXIS[0] + d.r * Math.cos(a), d.y, AXIS[1] + d.r * Math.sin(a)], floor), leave: a * 180 / PI, side, r: d.r, y: d.y};
}
