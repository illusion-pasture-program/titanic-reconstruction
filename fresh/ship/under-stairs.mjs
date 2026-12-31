// Where a room runs on under a flight of stairs: the low piece of its wall beneath the flight, the boarded under side
// of the flight, and the cheeks that close the well of the stair off from the room beside and below it.
//
// The firemen's wash place and W.C.s on D (walk-2, 159). Plate IV of The Shipbuilder (Olympic) carries both rooms
// inboard under the after end of the stair to C, 1.9 to 2.1 broad. Ours ended .70 broad to port, because the wall had
// been taken for one from deck to deck, which would have stood across the flight. The flight climbs aft: at the wall
// its under side is already 1.1 m (port) and 2 m (starboard) up and it rises to the deck.
//
// Places of the walls: Plate IV, +-.1. That the under side was boarded, with cheeks beside it, is inferred: it is what
// closes such a room from the well; the plate has no section there.
//
//   UNDER_STAIRS          {run, deck, room, wall}: the wall at x, a wall of the plan marked `under: run`
//   shape(U)              the form in numbers: under side of the flight, cheeks, wall
//   underStairs(g, U)     draws it
import {plan, deckZ, headAt} from './plan.mjs';
import {CHANNEL} from './steel.mjs';

export const UNDER_STAIRS = [
  {run: 'fire-p', deck: 'D', room: 'd-crew-wash', wall: 229.88, status: 'sister', ship: 'Olympic', evidence: 'The Shipbuilder 1911, Plate IV, D: the wall at 229.90'},
  {run: 'fire-s', deck: 'D', room: 'd-crew-wc', wall: 229.70, status: 'sister', ship: 'Olympic', evidence: 'The Shipbuilder 1911, Plate IV, D: the room 1.9 to 2.1 broad there'},
];
const HALF = .049, BOARD = .020, CLEAR = .005; // half a partition as cabins.mjs draws it; a board; the air beside the string

export function shape(U) {
  const r = plan.runs.find(r => r.id === U.run), f = r.c.flights[0], L = Math.abs(f.finish[0] - f.start[0]), H = f.hi - f.lo, up = H / Math.max(2, Math.round(H / .2)), way = Math.sign(f.finish[0] - f.start[0]);
  // The foot of the string as cabins.mjs draws it (stringLine): .24 under the line of the nosings, square to it.
  const s = (H - up) / L, c = Math.hypot(1, s), run = x => (x - f.start[0]) * way, string = x => f.lo + up + s * run(x) - .24 * c, y = f.start[1], half = r.width / 2 + CLEAR, end = f.finish[0] + way * CLEAR;
  const k = Math.sign(y), room = plan.houses[U.deck].rooms.find(q => q.id === U.room), ins = k * Math.min(...room.ring.map(p => Math.abs(p[1]))), out = k * Math.min(...room.ring.map(p => Math.abs(p[1])).filter(v => v > Math.abs(y) + half));
  return {r, f, way, y, half, end, string, low: x => string(x) - .003 - BOARD, inner: ins, outer: out, wall: U.wall, top: x => headAt(U.deck, x), under: x => headAt(U.deck, x) - CHANNEL.deep - .002 /* the carlings and the end plate of the opening hang down so far */};
}

export function underStairs(g, U) {
  const S = shape(U), {way, y, half, end, low, wall, top} = S, X0 = wall, X1 = end + way * BOARD, m = 'thirdBoards', z0 = deckZ(U.deck, wall) + .002;
  const uv = ([a, z]) => [a / .8, (z - z0) / 2.8]; g.mat(m);
  // A flat body between two upright planes: `ring` in (a, z), counted so that a goes up.
  const plate = (ring, at, b0, b1, flip) => {
    g.fill(ring, ([a, z]) => at(a, b0, z), {step: .6, uv, flip}); g.fill(ring, ([a, z]) => at(a, b1, z), {step: .6, uv, flip: !flip});
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], o = at(p[0], b0, p[1]), v = at(q[0], b0, q[1]), t = at(p[0], b1, p[1]), d = (u, w) => u.map((n, j) => n - w[j]); if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-4) g.quad(o, d(v, o), d(t, o), {step: .6, back: !flip, uv: (e, w) => [w / .8, e / 2.8]}); });
  };
  const along = (a, b, z) => [a, b, z], across = (a, b, z) => [b, a, z], A = Math.min(X0, X1), B = Math.max(X0, X1);
  // The cheeks, from under the flight to the deck over it, seen from the room and from the stair.
  const cheek = [[A, low(A)], [B, low(B)], [B, S.under(B)], [A, S.under(A)]]; for (const k of [-1, 1]) plate(cheek, along, ...[y + k * half, y + k * (half + BOARD)].sort((p, q) => p - q), false);
  // Its under side, and the board that closes the end where the flight meets the deck.
  plate([[A, low(A)], [B, low(B)], [B, low(B) + BOARD], [A, low(A) + BOARD]], along, y - half, y + half, false);
  const e = [end, X1].sort((p, q) => p - q); plate([[y - half, low(end)], [y + half, low(end)], [y + half, S.under(end)], [y - half, S.under(end)]], across, ...e, true);
  // The wall: from deck to deck beside the stair, up to the flight beneath it.
  const k = Math.sign(y), a = Math.abs(S.inner) - HALF + .005, b = Math.abs(S.outer) + HALF - .005, p = Math.abs(y) - half, q = Math.abs(y) + half, hi = top(wall) - .002, mid = low(wall + way * HALF) + .003, ring = [[a, z0], [b, z0], [b, hi], [q, hi], [q, mid], [p, mid], [p, hi], [a, hi]].map(([u, z]) => [k * u, z]);
  plate(k > 0 ? ring : ring.reverse(), across, wall - HALF, wall + HALF, true);
}
