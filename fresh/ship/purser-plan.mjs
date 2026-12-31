// Enquiry office and purser's office of the first class, C deck, starboard, beside the forward
// grand staircase: every measured place, once. The rooms, the objects, the tube, the papers and
// the tests all read it from here. Dossier: crew/briefs/purser.md.
//
// THE CAMERA of the one photograph (Olympic, 1920s, found/purser/olympic_first_office_C.jpg) was
// solved from the front itself: 66 readings, usual miss 1 to 2 pixels of 1000. Breadth of the
// front from Titanic's plan. Two scales that know nothing of each other: the ceiling of lot 3725
// (8 ft 6) puts the head of the cornice at 2.57; the beams that end on it, one every frame of
// .9144, at 2.41 +- .12. The lowest steel of our hall, cased, is at 2.37: the second is taken.
// Checks that were not asked for: the foot of the counter comes out on the floor (.00) when the
// counter stands .25 before the front; the case at the left ends 1.04 over the floor.
//
// Axes here: a = metres forward of the after wall, v = metres from the front toward the hall
// (less than nothing inside), z = over the floor. The photographer faced starboard, so his left
// is forward.
import {roomOf, headAt, deckZ} from './plan.mjs';

export const ENQUIRY = 'c-enquiry-office', PURSER = 'c-purser-s-office';
export const SIDE = {status: 'sister', ship: 'Olympic'};
export const PHOTO = 'Olympic, enquiry office on C deck, photograph of the 1920s (found/purser/olympic_first_office_C.jpg)';
export const LOT = 'Knight, Frank & Rutley, sale of Olympic, November 1935, lot';
export const PLANS = 'NARA 5722336, Titanic, C deck; White Star plan of Titanic, December 1911';

export const X0 = 155.375, MID = 160.592, X1 = 163.629, Y = -9.542, WALL = .05;
export const floor = x => roomOf(ENQUIRY).floor(x);
export const at = (a, v = 0, z = 0) => [X0 + a, Y + v, floor(X0 + a) + z];
// The frame of the whole suite: a, v, z as above, following the sheer. v looks into the hall.
export const suite = () => { const z0 = floor(X0), z1 = floor(X1); return {X: [1, 0, (z1 - z0) / (X1 - X0)], Y: [0, 1, 0], Z: [0, 0, 1], o: [X0, Y, z0], flip: false}; };

// Over the floor: the flat panel between the beams, and the under side of the cases.
export const PANEL = x => headAt('C', x) - .17 - floor(x), CLEAR = x => headAt('C', x) - .374 - floor(x);

// The front. a runs from the after wall; the photograph is read from the other end.
export const FRONT = (() => {
  const a0 = WALL, a1 = MID - X0 - WALL, narrow = .74, ring = .075, spring = 1.77, r = narrow / 2 - ring;
  return {
    a0, a1, narrow, ring, spring, r,
    deep: .51,                                  // from the front to the shutters: back edge of the left arch
    arches: [[a0, a0 + narrow], [a0 + narrow, a1 - narrow], [a1 - narrow, a1]],   // outer edges of the bands
    crown: spring + narrow / 2, head: 2.18, top: 2.37,
    ledge: 1.07,                                // foot of the shutters
    counter: {out: .25, high: 1.02, back: -.56},
    status: 'sister', evidence: `${PHOTO}, camera solved; breadth ${PLANS}; ${LOT} 3725`,
  };
})();

// The after end of the front. At the right edge of the plate, by the solved camera: the frieze ends
// at a .66 to .73 and an entablature of the same height (2.20 to 2.37) comes out from there into the
// hall, seen as far as v .98; under it a wall as dark as the oak in the flash, at a .05, with an
// upright double moulding at v .26 to .31 whose head is at 2.05. White it was not. Titanic's plan has
// a wall there 1.163 long, up to the starboard passage.
export const RETURN = {
  long: 1.163, out: .66, edge: .20,
  // The white wall of the passage begins at `long` with a face .05 thick. The oak is cased round its end
  // and .17 along it, and the frieze goes with it and returns into that wall, as a joiner ends such work.
  end: 1.163 + .074, turn: -.16, status: 'sister', ship: 'Olympic',
  note: 'Read at the edge of the one photograph: dark wall, upright moulding, and the frieze carried out about .66 over it, seen to .98 from the front. Inferred: that it ends with the wall, at the passage; its closed soffit; the panels below, hidden by a man.',
};

// Three high writing stands before the counter. Not on the plans; the owner's decision of 25
// December 2026 to have them. Middles read .37, 1.94 and 3.53 from the forward end, 1.41 +- .33
// from the front; drawn at 1.15 for a trial they came out 9 per cent too small at the camera's
// place, so they stand at 1.41. The starboard passage comes into the hall 1.2 aft of the last one,
// at y -8.38 to -7.00: 1.03 of its breadth runs on past their hall side, and the hall is open to port.
export const STANDS = {
  size: {wide: .76, body: .13, top: .20, high: .875}, gap: 1.41 - FRONT.counter.out,
  at: [.37, 1.94, 3.53].map(u => [FRONT.a1 - u, 1.41]),
  status: 'sister', ship: 'Olympic', note: 'Year unknown; decided by the owner on 25 December 2026. In the picture they are not deep desks but stands .13 deep under a top of .20: their side is seen beside their front.',
};

// The rack of 48 divisions. Against the ship's side its head would go through the ceiling (2.55);
// at 2.2 to 2.5 behind the front it fits, on the double-sided centre cupboard of lot 3725.
export const RACK = {
  wide: 1.86, rows: 4, cols: 12, a: FRONT.a1 - 2.74, v: -2.32, foot: 1.025, cornice: 2.088, top: 2.258,
  cupboard: {wide: 1.90, deep: .62, high: 1.025}, disc: .26,
  status: 'sister', ship: 'Olympic', note: 'Place from the solved camera, breadth read 1.83. The white round thing in the break of its pediment is .27 broad: read as a clock on the ship’s circuit; a lamp is not excluded.',
};

// Partition between the offices, half glazed, with two sliding windows; door at mid-depth
// swinging into the enquiry office (NARA). v from the front.
export const DIVIDE = {a: MID - X0, door: [-2.70, -2.04], sill: 1.06, head: 2.0, windows: [[-1.72, -.72], [-3.95, -2.95]], status: 'sister', ship: 'Olympic', note: 'Line and door by the plan of Titanic. Lot 3725 counts two sliding windows and partitions partly half glazed: that they are here is inferred.'};
// Door from the hall into the purser's office, at the forward end (NARA; the White Star plan has a gap at the after end).
export const DOOR = {a: [X1 - X0 - .96, X1 - X0 - .30], high: 2.02};
export const CASE = {a: [MID - X0 + .24, MID - X0 + 1.20], lo: 1.04, hi: 2.10};   // the glazed notice case beside the front

// Bowls on the hall's ceiling before the front. The solved camera puts the two of the photograph at
// a 2.5 and 4.4, 1.0 to 1.15 before the front: one in every second bay between the beams. The row is
// carried on by one bay pair forward, inferred; aft the entablature of RETURN stands in its place. In the offices, whose sixteen lamps are lot 932,
// two rows of three and three of the purser's: number by what the catalogue allows, places inferred.
export const HALL_LAMPS = [2.5, 4.4, 6.2].map(a => [X0 + a, Y + 1.07]);
export const LAMPS = [[.95, -1.35], [2.70, -1.35], [4.30, -1.35], [.95, -3.45], [2.70, -3.45], [4.30, -3.45], [5.75, -1.30], [7.30, -1.30], [6.60, -3.35]];

// Ship's side: the lining stands before the frames.
export const LINING = -14.021 - Y + .15;

// What the sale lists for these offices, set where it can stand and be used: [object, a, v, z, turn,
// options]. Turn 0 looks forward, a quarter to the hall, a half aft. The places are inferred, but
// for the book safe: the White Star plan has an oblong of its size on that wall.
const Q = Math.PI / 2, F = X1 - X0 - WALL, P = MID - X0;
// Papers that a visitor can take up and read: [id in app/papers, object, a, v, z, turn, options].
// Turn: where its reader stands, 0 forward, a quarter to the hall, a half aft.
export const PAPERS = [
  ['cabin-list', 'purser-list', 3.32, -.33, FRONT.counter.high + .001, -Q + .12],
  ['second', 'purser-book', 1.62, LINING + .44, .767, Q - .08, {cloth: 'store/bookcloth-red', label: 'bookSecond'}],
  ['third', 'purser-book', 2.12, LINING + .43, .767, Q + .06],
  ['receipt', 'purser-sheet', 2.86, -.32, FRONT.counter.high + .001, -Q - .1, {kind: 'receipt'}],
  ['rates', 'purser-sheet', 2.40, -.16, FRONT.counter.high + .001, Q, {kind: 'rates'}],
  ['cash', 'purser-book', 6.35, LINING + .46, .767, Q + .05, {label: 'bookCash'}],
  ['label', 'purser-sheet', 6.66, LINING + .45, .767, Q - .3, {kind: 'label'}],
];
// The steward Ray came up the staircase after the first boat had left on the starboard side, about
// 00:45, and saw both pursers here and the clerks taking things out of the safe into bags (American
// inquiry). That the safes were opened at 00:20 is inferred; nobody tells of their being shut again.
const OPENED = [{t: 2400, to: 100}];
// The tall dark piece behind the counter, right half of the photograph. With its front .60 from the after
// wall the solved camera gives a top at 1.70 and plated pulls one under another at 1.55, 1.30 and 1.06: lot
// 934, ten drawers on a locker base, 4 ft 9. Likely, not proved: its two pulls in the top row read .84
// apart, ours stand .72. Earlier these lights were wrongly taken for the corners of a dark notice board.
export const CHEST = {a: .335, v: -2.42, status: 'sister', ship: 'Olympic'};
export const THINGS = [
  ['purser-desk-three', 1.90, LINING + .42, 0, Q], ['purser-chest-five', .36, LINING + .30, 0, Q], 
  ['purser-chest-ten', CHEST.a, CHEST.v, 0, 0],
  ['chair-cane', 1.42, LINING + 1.12, 0, -Q - .25], ['purser-stool', 3.55, -1.18, 0, .3],
  ['purser-lamp-bracket', 1.42, LINING, 1.45, Q], ['purser-lamp-bracket', 3.02, LINING, 1.45, Q], ['purser-lamp-bracket', 6.60, LINING, 1.45, Q], ['purser-key-cabinet', 7.12, LINING, 1.22, Q],
  ['purser-telephone', 1.87, LINING + .15, .767, Q + .3], ['purser-telephone', 6.68, LINING + .15, .767, Q - .2],
  ['purser-desk-set', 1.12, LINING + .30, .767, Q], ['purser-desk-set', 5.82, LINING + .32, .767, Q],
  // The boards hang before the raised panels of the wall, on two battens .024 thick.
  // That on the after wall hangs where the chest hides it from the photographer: its place is inferred.
  ['purser-notice-board', WALL + .024, -3.60, 1.20, 0, {with: {wide: .70, high: .62}}], ['purser-notice-board', F - .024, -.80, 1.12, Math.PI, {with: {set: 1}}], ['purser-notice-board', 6.20, -.124, 1.335, -Q, {with: {set: 2}}],
  ['purser-brochure-rack', RACK.a - .46, RACK.v - .15, 1.10, -Q], ['purser-brochure-rack', RACK.a + .46, RACK.v - .15, 1.10, -Q, {with: {set: 1}}],
  ['purser-dater', 3.95, -.34, FRONT.counter.high, -Q], ['purser-letterbox', 6.86, 0, 1.10, Q],
  ['purser-desk', 6.10, LINING + .41, 0, Q], ['purser-chair', 6.10, LINING + 1.10, 0, -Q + .2], ['purser-safe-book', F - .325, -3.10, 0, Math.PI, {night: OPENED}], ['purser-safe', F - .39, -1.98, 0, Math.PI, {night: OPENED}],
  ['purser-typewriter', 2.80, LINING + .44, .767, Q], ['purser-basket', 3.34, LINING + .26, 0, 0], ['purser-basket', 7.07, LINING + .26, 0, Q],
  ['purser-radiator', P - WALL - .02, -3.45, 0, Math.PI], ['purser-radiator', P + WALL + .02, -1.22, 0, 0], ['purser-radiator', WALL + .02, -.92, 0, 0],
];
