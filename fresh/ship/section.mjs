// One section through the walls and one through the ceilings, for every trade.
// Metres. The reasons and what each figure rests on stand in RULES.md, section 3.
import {deckZ, above, UNDER} from './plan.mjs';
import {sectionUnder} from './steel.mjs';

// Partition between two rooms, from its middle line outward. The .10 is the
// convention of the model: no drawing opened gives the thickness.
export const WALL = {thick: .10, face: .05, board: .019, hollow: .062, widest: .06};
// Ship's side, inward from the outside of the plating, `half(x, z)`.
// C to G: the frames are 10 in channels, so a lining clears them only at .30.
// Upright things up to `pocket` deep stand between two frames, `bay` wide.
export const SIDE = {plate: .025, frame: .254, face: .30, pocket: .25, bay: .82, decks: ['C', 'D', 'E', 'F', 'G']};
// Above B the framing is lighter and the lining stays where it was.
export const sideFace = d => SIDE.decks.includes(d) ? SIDE.face : .15;

// Ceilings, down from the walking surface of the deck above.
//   flat    a lining under every beam          cased   beams boxed, panels between
//   bare    plating and beams in view          hall    cased, panels close under the plating
//
// Covering and plate together are UNDER, .10, everywhere, and the beams hang under that with
// their whole depth. There was a second number, .03, for the cabins (#1428, #2506), from a
// cornice at 2.52 in E 90. Cameras solved from the frames for RMG 20503 and 20504 take it
// back: beams 9 in deep (steel.mjs NINE), and .08 +-.035 of deck over them. H1550 has
// .08 +-.03 over the bath. Together .03 misses by two errors, .10 by less than one.
export const DECK = UNDER, BEAM_EVERY = .9144;
// (It gave .152 for the beams under A too; those are .178, steel.mjs UNDER_A.)
export const steelDepth = (d, x) => sectionUnder(above(d), x).deep;     // of the beams over a room of deck d, at x where it matters
export const beam = steelDepth;     // how much of them shows under the deck as drawn
export function ceiling(d, type) {
  const steel = DECK + steelDepth(d);
  return {steel, girder: steel + .114,     // the tee under the beams: hull-runs.mjs RIDER
    lowest: type === 'flat' ? steel + .036 : type === 'bare' ? steel : steel + .02,
    panel: type === 'flat' ? steel + .036 : type === 'cased' ? .17 : type === 'hall' ? .126 : DECK,
    // Room for services over the lining: athwart between two beams, or none.
    hollow: type === 'flat' ? steelDepth(d) : type === 'cased' ? .07 : 0};
}
// Runs fore and aft pass under the beams. Where they must not show, a soffit
// with its face at .64 hides them.
export const SERVICES = {from: .36, to: .60, face: .64};
// Height left under the lowest of it, amidships unless a station is given.
export const clear = (d, type, x = 130) => deckZ(above(d), x) - deckZ(d, x) - ceiling(d, type).lowest;
export const clearPanel = (d, type, x = 130) => deckZ(above(d), x) - deckZ(d, x) - ceiling(d, type).panel;
export const clearSoffit = (d, x = 130) => deckZ(above(d), x) - deckZ(d, x) - SERVICES.face;
