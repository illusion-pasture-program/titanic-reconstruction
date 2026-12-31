// The lobbies before the first-class lifts, which the plan does not name as rooms.
// The Shipbuilder 1911, Fig. 74 (sister, Olympic): the star tiles of the stair
// halls, and three glass bowls, one before each lift. How far from the lifts the
// bowls hang is inferred. from, to, half-width between the walls of the plan;
// `hall` is the stair hall on the same floor. A file of its own, without imports,
// for the page reads it too (app/moods.ts). plan.mjs passes it on to the ship.
const lobby = (hall, from, to, half) => ({hall, from, to, half, lamps: [-2.015, 0, 2.015].map(y => [(167.878 + to) / 2, y])});
// The dome over the forward stair: middle, and half axes at the lower edge of the
// white corona, from two plates of 1911 whose cameras were solved together
// (Olympic, #2025; rx good to .03, only the fore third is seen). The middle is
// that of the solve on our stair, 161.51; Titanic's profile has her skylight
// from 157.47 to 165.60, middle 161.54. The glass begins .096 further in.
// The after end was that solve carried on, rx 3.83, and lay .22 too far aft: the two columns at
// the bow of the well stood under the plaster instead of the oak (note 182). On LoC 8468 the
// oak of the ring lies on their capitals, and the list of 1935 gives the glass as about 24 ft
// by 19. With the fore end kept where the plates have it, 165.34, both come right: the glass
// is 23 ft 9 long, and the plates move by .02 to .04 on the fore third (inferred).
export const DOME = {x: 161.61, rx: 3.72, ry: 2.92};
// An oval of n equal steps of angle from the fore end: the rings and glass of both
// domes and the openings round them take their points here, so that no edge is
// coarser than its neighbour. Bays of each dome, and steps to a bay. Both
// domes have 24: on H1579 (Olympic) ten feet of bars of the after one fit 24 on its circle
// within 2.7 dots, 22 within 6.4 (rooms/stairs-dome.mjs). It was 20, a guess, then 22.
export const FORE_BAYS = 24, AFT_BAYS = 24, BAY_STEPS = 8;
export const oval = (x, rx, ry, n, y = 0) => Array.from({length: n}, (_, i) => { const a = i / n * 2 * Math.PI; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
// `lined`: from the middle of the ship to the oak on the side of the lift block,
// where that lobby has oak walls (rooms/stairs-lifts.mjs).
export const LIFT_LOBBY = {A: {...lobby('a-entrance', 165.63, 170.70, 5.56), lined: 3.11}, B: {...lobby('b-first-entrance', 165.63, 170.85, 5.70), lined: 3.11},
  // On C the bowls hang by likeness: the same three fronts, floor and place. The
  // plan has no room there for the stair hall, so the light keeps to the passage.
  C: lobby(null, 165.63, 171.6, 7.03)};
