// The ship, top down: the handful of numbers everything else must fit inside.
//
// Metres. x runs forward from the aft perpendicular (AP), y to port from the
// centreline, z up from the keel line. Imperial figures are kept as written
// in the sources and converted here, so nothing is a measurement of a scan.
//
// Every value has a tier in PROVENANCE below:
//   documented  printed as a number in a period source (or quoted from one)
//   inferred    read off a period drawing or derived from documented values
//   invented    chosen to look and behave right; nothing records it
//
// Some figures are not written here at all: those that come from what was
// marked by hand in the tools (how wide a hatch trunk is, where a stair is).
// They are worked out from the marks by tools/follow-marks.mjs into
// fromMarks.js and read from there (`FM.` below), so the model follows the
// marks and nothing has to be copied across.

import { footprints } from './alignedFootprints.js';
import { FROM_MARKS as FM } from './fromMarks.js';

// A casing opening's two walls, from the marks, with a half-breadth that a
// larger drawing rules instead of the plan.
const walls = ([a, f]) => [a, f];

const FT = 0.3048;
const ft = (feet, inches = 0) => (feet + inches / 12) * FT;
const LONG_TON = 1.0160469; // tonnes
const SQFT = FT * FT;

export const SHIP = {
  name: 'RMS Titanic',
  lengthBP: ft(850), // forward side of the rudder post to the stem at E deck level
  lengthOA: ft(882, 9),
  beam: ft(92), // moulded
  draft: ft(34, 7), // load
  displacement: 52310 * LONG_TON, // tonnes at load draft

  // What Harland & Wolff's own figures say the underwater hull must do. The
  // hull form is solved against these (tools/fit-hull.mjs) and tested on them.
  hydrostatics: {
    tonsPerInch: 143.8, // at load draft: fixes the waterplane area there
    april14: {
      draft: ft(32, 3),
      displacement: 48300 * LONG_TON,
      waterplane: 59894 * SQFT, // m^2 (the paper gives 59,889 and 59,899 sq ft)
      lcfAft: ft(10), // centre of flotation, aft of amidships
      bm: ft(20.86), // transverse metacentric radius
    },
    olympicLcb: { draft: ft(34, 3), aft: ft(5.7) }, // centre of buoyancy aft of amidships, sister ship
  },

  // Deck heights above the keel at the ship's side, amidships. C and B are the
  // moulded depths; the rest follow from the deck-to-deck heights on the
  // midship section.
  decks: {
    tankTop: ft(5, 3),
    G: ft(28, 3),
    F: ft(36, 3),
    E: ft(44, 9),
    D: ft(53, 9),
    C: ft(64, 3),
    B: ft(73, 3),
    A: ft(82, 3),
    boat: ft(91, 9),
  },
  camber: ft(0, 3), // rise of a deck at the centreline over the full beam

  // The decks below G deck. Neither runs the length of the ship: the boiler
  // and engine rooms between bulkheads M and D rise through where they would
  // be. Each stretch lies between two bulkheads, either a set depth below G
  // deck (so it follows the sheer) or at a height above the keel; a pair of
  // heights is a flat that slopes from its after end to its forward end.
  flats: [
    { id: 'watertight flat over the after tunnel', deck: 'orlop', from: 'P', to: 'O', z: [7.25, 6.2] },
    { id: 'orlop, aft', deck: 'orlop', from: 'O', to: 'M', z: 6.8 },
    { id: 'orlop, hold 3', deck: 'orlop', from: 'D', to: 'C', belowG: 2.4 },
    { id: 'orlop, hold 2', deck: 'orlop', from: 'C', to: 'B', belowG: 3.2 },
    { id: 'orlop, hold 1', deck: 'orlop', from: 'B', to: 'A', belowG: 2.42 },
    { id: 'lower orlop', deck: 'lower orlop', from: 'B', to: 'A', belowG: 4.77 },
  ],
  // The firemen's passage and pipe tunnel: a watertight tunnel on the
  // centreline through holds 2 and 3, standing on the tank top.
  firemensTunnel: { from: 'D', to: 'B', roof: 4.8 },

  // The double bottom: an inner skin over the bottom only, from the after peak
  // bulkhead to the fore peak bulkhead. The ship's sides are a single skin.
  // Its top (the tank top) is level across the middle of the ship. Through the
  // machinery spaces it turns up at a knuckle either side and meets the shell
  // higher, so the turn of the bilge is doubled there too.
  doubleBottom: {
    from: 'P', to: 'A', // bulkheads
    depth: ft(5, 3), // above the bottom of the hull at the centreline
    engineRoom: { from: 'L', to: 'K', depth: ft(6, 3), ramp: 2.0 }, // deeper under the main engines; ramp is the run back down outside each end
    wings: { from: 'M', to: 'D', knuckle: 9.3, top: ft(7) }, // knuckle: metres from the centreline; top: height where it meets the shell
    fore: { from: 'B', height: 3.3 }, // forward of this bulkhead the tank top climbs straight to this height at the fore end
    // Watertight girders running fore and aft inside it: one on the centreline
    // throughout, and one under each knuckle where the wings are, which makes
    // four tanks in the breadth of the ship there.
  },

  // Watertight bulkheads: feet forward of the AP, and the deck each is
  // watertight up to.
  bulkheads: [
    ['P', 36, 'D'], ['O', 93, 'D'], ['N', 147, 'D'], ['M', 210, 'D'], ['L', 267, 'D'], ['K', 336, 'D'],
    ['J', 372, 'E'], ['H', 432, 'E'], ['G', 489, 'E'], ['F', 546, 'E'], ['E', 603, 'E'], ['D', 657, 'E'], ['C', 708, 'E'],
    ['B', 759, 'D'], ['A', 804, 'C'],
  ].map(([id, feet, top]) => ({ id, x: ft(feet), top })),
  // Two of them are not flat walls. Between boiler rooms the bulkhead stands
  // where the report has it up to F deck, and from F deck up it is set back
  // from No. 4 boiler room: bulkhead G further aft, bulkhead F further
  // forward. `from` is the deck the upper part stands on, `dx` how far along
  // the ship it is from the lower part (metres, forward positive).
  bulkheadSteps: { G: { from: 'F', dx: -0.84 }, F: { from: 'F', dx: 0.65 } },

  // What lies between the bulkheads, stern to bow: the space low in the ship
  // and the deck (or height) that roofs it. `aft` is the bulkhead at its
  // after end, or null for the stern itself.
  compartments: [
    { aft: null, name: 'After peak', use: 'tank', top: 'G' },
    { aft: 'P', name: 'Shaft tunnel, aft', use: 'tunnel', top: 'orlop' },
    { aft: 'O', name: 'Shaft tunnel', use: 'tunnel', top: 'orlop' },
    { aft: 'N', name: 'Electric engine room', use: 'machinery', top: 'orlop' },
    { aft: 'M', name: 'Turbine engine room', use: 'machinery', top: 'F' },
    { aft: 'L', name: 'Reciprocating engine room', use: 'machinery', top: 'E' },
    { aft: 'K', name: 'Boiler room 1', use: 'boilers', top: 'G' },
    { aft: 'J', name: 'Boiler room 2', use: 'boilers', top: 'G' },
    { aft: 'H', name: 'Boiler room 3', use: 'boilers', top: 'G' },
    { aft: 'G', name: 'Boiler room 4', use: 'boilers', top: 'G' },
    { aft: 'F', name: 'Boiler room 5', use: 'boilers', top: 'G' },
    { aft: 'E', name: 'Boiler room 6', use: 'boilers', top: 'G' },
    { aft: 'D', name: 'Hold 3', use: 'hold', top: 'G' },
    { aft: 'C', name: 'Hold 2', use: 'hold', top: 'G' },
    { aft: 'B', name: 'Hold 1', use: 'hold', top: 'G' },
    { aft: 'A', name: 'Fore peak', use: 'tank', top: 'G' },
  ],

  // Level 2: the structures that run up through the decks. Every deck has to
  // be arranged around these, so they are placed before any deck is drawn.
  // x ranges are metres from the AP; `from` and `to` are deck names or heights.
  structures: {
    // Funnels: elliptical, raked aft. x is the centre at the base.
    // The top is cut square to the funnel's own axis, so it tilts with the rake.
    funnels: {
      x: [77.25, 112.82, 148.82, 184.56], // No. 4 (aft, a dummy) to No. 1
      // Each stands the same height above the boat deck, so the bases rise
      // forward with the sheer; the tops are drawn at one level.
      aboveBoatDeck: 2.83, topZ: 51.87, // topZ: the middle of the top
      length: ft(24, 6), breadth: ft(19), // fore and aft, and across
      rake: 2 / 12,
    },
    masts: { rake: 2 / 12, topZ: 67, at: [{ id: 'mainmast', x: 41.8, from: 'B' }, { id: 'foremast', x: 224.2, from: 'C' }] },
    // Casings: the shafts that carry boiler uptakes and engine-room light and
    // air up through the accommodation. Each is a stack of footprints: at each
    // level (a deck, or a height) the rectangles [aft, forward, half-breadth]
    // that deck must leave open. Between one level and the next the walls run
    // straight from the lower footprint to the upper one, so a boiler uptake
    // starts as one wide opening over each boiler room and narrows, leaning
    // towards its funnel, into a single trunk above D deck.
    // `straddles` is the bulkhead a boiler uptake sits astride.
    // `trunk` is the steel casing proper above the boat deck house; the wider
    // footprint below it includes the fan and vent trunks built on to its ends.
    // `top` is a height, or 'funnel': the base of the funnel it carries.
    casings: [
      {
        id: 'turbine casing', funnel: 4, top: 'funnel',
        // Above E deck: the blank shaft on the profile just aft of bulkhead L.
        // The dummy funnel stands on the deck house over it, not on the shaft alone.
        levels: [['G', [FM.openings.G['turbine casing']]], ['F', [FM.openings.F['turbine casing']]], ['E', [FM.openings.E['turbine casing']]]],
      },
      {
        id: 'engine casing', top: 32.9,
        levels: [['G', [FM.openings.G['engine casing']]], ['F', [FM.openings.F['engine casing']]], ['E', [[81.6, 102.2, 6.88]]], ['D', [[95.43, 102.47, FM.trunkHalf['engine casing']]]]],
      },
      {
        id: 'uptake 3', funnel: 3, straddles: 'J', top: 'funnel', trunk: [107.82, 117.86],
        levels: [
          ['G', [FM.openings.G['uptake 3, after opening'], FM.openings.G['uptake 3, forward opening']]],
          // (On F the half-breadth is Fig. 14's wall between F and E decks, not the plan's.)
          ['F', [[...walls(FM.openings.F['uptake 3, after opening']), 6.07], [...walls(FM.openings.F['uptake 3, forward opening']), 6.07]]],
          ['E', [[...walls(FM.openings.E['uptake 3']), FM.trunkHalf['uptake 3']]]],
          ['D', [[106.11, 121.14, FM.trunkHalf['uptake 3']]]],
          ['C', [[106.11, 120.13, FM.trunkHalf['uptake 3']]]],
        ],
      },
      {
        id: 'uptake 2', funnel: 2, straddles: 'G', top: 'funnel', trunk: [143.68, 153.77],
        levels: [
          ['G', [FM.openings.G['uptake 2, after opening'], FM.openings.G['uptake 2, forward opening']]],
          ['F', [[...walls(FM.openings.F['uptake 2, after opening']), 6.07], [...walls(FM.openings.F['uptake 2, forward opening']), 6.07]]],
          ['E', [[...walls(FM.openings.E['uptake 2']), FM.trunkHalf['uptake 2']]]],
          ['D', [[140.28, 155.28, FM.trunkHalf['uptake 2']]]],
          ['C', [[141.35, 155.47, FM.trunkHalf['uptake 2']]]],
        ],
      },
      {
        id: 'uptake 1', funnel: 1, straddles: 'E', top: 'funnel', trunk: [179.53, 189.27],
        levels: [
          ['G', [FM.openings.G['uptake 1, after opening'], FM.openings.G['uptake 1, forward opening']]],
          ['F', [FM.openings.F['uptake 1, after opening'], FM.openings.F['uptake 1, forward opening']]],
          ['E', [[...walls(FM.openings.E['uptake 1']), FM.trunkHalf['uptake 1']]]],
          // On D the plan draws this one as long as on C (14.0 m against 14.1):
          // its walls are already upright there, so it has C deck's footprint.
          ['D', [[177.22, 191.29, FM.trunkHalf['uptake 1']]]],
          ['C', [[177.22, 191.29, FM.trunkHalf['uptake 1']]]],
        ],
      },
    ],
    // Inside the casings, the flues themselves. Each boiler room's boilers
    // are fired from both ends (No. 1's from one), so a flue rises from each
    // end of the room and the two lean together into the funnel's trunk.
    // `legs` are each flue's outline in the centreplane, [x, z], as marked on
    // the NARA profile: down one edge from where it joins its neighbour or the
    // trunk, across the foot at the top of the boiler, and back up the other
    // edge. A leg is about 0.7 m through, fore and aft. The inner legs of a
    // pair run into each other before they reach the trunk, so an outline can
    // start on its neighbour's. `trunk` is the single trunk's two sides and
    // `bottom` the height the legs join it at. (data/evidence/structure-marks.json;
    // a test holds these figures to it.)
    // `trunkHalf` is the half-breadth of the box the legs join under the
    // funnel, from the outline drawn on The Shipbuilder's plan of boiler
    // rooms 1 and 2. The flues as solids, across the ship as well, are built
    // from that plan and its elevation by tools/flues.mjs: src/ship/flueSolids.js.
    flues: ['uptake 3', 'uptake 2', 'uptake 1'].map(casing => ({
      casing, trunkHalf: 2.41, ...FM.flues[casing]
    })),
    // Cargo hatches: a trunk from the weather deck down through the lowest
    // cargo deck (the orlop, or the lower orlop in hold 1), below which the
    // hold itself is open.
    // `y` is the centre off the centreline (the No. 4 trunks are a pair).
    // No. 3 is lettered "bunker hatch" on the 1911 plans.
    hatches: [
      { id: 'No. 6', x: [23.49, 26.32], halfBreadth: FM.trunkHalf['No. 6'], from: 'orlop', to: 'C' },
      { id: 'No. 5', x: [32.0, 35.7], halfBreadth: FM.trunkHalf['No. 5'], from: 'orlop', to: 'C' },
      { id: 'No. 4 port', x: [45.3, 47.8], halfBreadth: 1.0, y: 9.0, from: 'G', to: 'B' },
      { id: 'No. 4 starboard', x: [45.3, 47.8], halfBreadth: 1.0, y: -9.0, from: 'G', to: 'B' },
      { id: 'No. 3', x: [209.33, 212.87], halfBreadth: FM.trunkHalf['No. 3'], from: 'orlop', to: 'C' },
      { id: 'No. 2', x: [215.88, 220.79], halfBreadth: FM.trunkHalf['No. 2'], from: 'orlop', to: 'C' },
      { id: 'No. 1', x: [232.64, 236.55], halfBreadth: FM.trunkHalf['No. 1'], from: 'lower orlop', to: 'B' },
    ],
    // Stairways. `class` is 1, 2 or 3, or 'crew'. A `radius` makes it a spiral
    // stair about (x, y); `straddles` names a bulkhead it comes down on both
    // sides of.
    stairs: [
      { id: 'third class, aft', class: 3, x: [13.0, 18.2], halfBreadth: 2.44, from: 'G', to: 'C' },
      { id: 'second class, aft', class: 2, x: [37.4, 39.8], halfBreadth: 2.9, from: 'G', to: 'B' },
      { id: 'second class, forward', class: 2, x: [58.2, 61.6], halfBreadth: 2.9, from: 'F', to: 'boat' },
      { id: 'first class, aft', class: 1, ...footprints['first class, aft'], from: 'C', to: 'A' },
      { id: 'first class, forward', class: 1, x: [160.4, 165.0], halfBreadth: 3.3, from: 'E', to: 'boat' },
      { id: 'first class, to the baths', class: 1, x: [162.0, 164.8], halfBreadth: 2.5, from: 'F', to: 'E' },
      { id: 'third class dining saloon', class: 3, x: [129.7, 132.9], halfBreadth: 3.05, from: 'F', to: 'E', straddles: 'H' },
      { id: 'third class, forward, port aft', class: 3, x: [207.4, 210.2], halfBreadth: 1.3, y: 6.4, from: 'E', to: 'D' },
      { id: 'third class, forward, starboard aft', class: 3, x: [207.4, 210.2], halfBreadth: 1.3, y: -6.4, from: 'E', to: 'D' },
      // Under the forecastle, just forward of No. 2 hatch: on the starboard
      // side one stair runs from the well deck entrance right down to G deck,
      // a flight to each deck, each starting again at the after end. Down to
      // F deck it is drawn two flights wide; the last flight, to G deck, is
      // drawn single and further inboard, where the hull has narrowed. Its
      // twin to port goes down one deck only, to the open space on D.
      { id: 'third class, forward, starboard', class: 3, x: [222.1, 225.9], halfBreadth: 1.25, y: -5.9, from: 'F', to: 'C' },
      { id: 'third class, forward, starboard, to G deck', class: 3, x: [222.1, 225.9], halfBreadth: 0.75, y: -5.35, from: 'G', to: 'F' },
      { id: 'third class, forward, port', class: 3, x: [222.1, 225.9], halfBreadth: 1.25, y: 5.8, from: 'D', to: 'C' },
      // Crew stairs in the same part of the ship. The firemen's pair come up
      // from D deck, beside the heads of their spiral stairs, to their mess
      // on C deck; the centreline stair joins C, D and E decks.
      { id: 'firemen to C deck, port', class: 'crew', x: [228.9, 230.9], halfBreadth: 0.7, y: 4.6, from: 'D', to: 'C' },
      { id: 'firemen to C deck, starboard', class: 'crew', x: [228.9, 230.9], halfBreadth: 0.7, y: -4.6, from: 'D', to: 'C' },
      { id: 'crew, forward, centreline', class: 'crew', x: [227.2, 228.6], halfBreadth: 1.0, from: 'E', to: 'C' },
      { id: 'stewards', class: 'crew', x: [104.6, 105.7], halfBreadth: 2.5, from: 'E', to: 'boat' },
      { id: 'firemen, port', class: 'crew', ...footprints['firemen, port'], from: 'tankTop', to: 'D' },
      { id: 'firemen, starboard', class: 'crew', ...footprints['firemen, starboard'], from: 'tankTop', to: 'D' },
      // The smaller stairs and ladders, as found on the deck plans: every one
      // sorted as a stair in data/evidence/stair-verdicts.json. Where each is,
      // and which decks it joins (the lowest and the highest whose plan draws
      // it), come from the marks: FM.stairs. Each box is the one round its
      // treads. Whose stair each is, is said here; it has not been worked out
      // yet except at the ends of the ship, and any other is class '?'.
      ...Object.entries(FM.stairs).map(([id, s]) => ({
        id, class: { 'poop to the after well deck, port': 3, 'poop to the after well deck, starboard': 3, 'forecastle to the forward well deck, port': 'crew', 'forecastle to the forward well deck, starboard': 'crew', 'bridge, port': 'crew', 'bridge, starboard': 'crew' }[id] ?? '?',
        x: s.x, halfBreadth: s.halfBreadth, y: s.y, from: s.from, to: s.to,
      })),
    ],
    lifts: [
      { id: 'second class lift', class: 2, ...footprints['second class lift'], from: 'F', to: 'boat', within: 'second class, forward' },
      { id: 'first class lifts', class: 1, ...footprints['first class lifts'], from: 'E', to: 'A' },
    ],
  },

  // Sheer: how much the decks rise towards the ends. C deck and those above it
  // run parallel. D deck is 10 ft 6 in below C amidships but only 9 ft 6 in
  // below it at the transom and 9 ft at the stem, and the decks below D run
  // parallel to D: so D and everything under it rise that much more.
  sheer: {
    lowAt: 105, fwd: 3.05, fwdExp: 2, aft: 1.1, aftExp: 2,
    lowerDecks: { from: 'D', aft: ft(1), fwd: ft(1, 6) },
  },

  // Midship section.
  section: {
    riseOfFloor: 0.41, // rise of the bottom from keel to the turn of the bilge, taken at half-beam
    bilgeRadius: 2.85,
    tumblehome: 0, // each side, at C deck: none (the body plan's sides stand upright to the top)
    tumblehomeFrom: ft(44, 9), // starts above E deck
  },

  // Stem. Above the forefoot it is straight, raked 1 ft forward for every 12 ft
  // of height, and crosses the forward perpendicular at about E deck level.
  // Below, the forefoot is cut away: [z, metres from the perpendicular].
  stem: {
    rake: 1 / 12,
    perpendicularZ: ft(58),
    // The handles marked on the NARA profile (data/evidence/hull-marks.json),
    // up to where they meet the straight stem above.
    forefoot: [
      [0, -21.5], [0.07, -20.76], [0.49, -17.3], [1.1, -13.93], [1.82, -10.47], [2.62, -7.13],
      [3.13, -5.3], [3.71, -3.78], [4.36, -2.82], [5.28, -1.96], [8.6, -0.757],
    ],
  },

  // Stern. A vertical sternpost at the AP up to D deck; from there the
  // counter's underside sweeps aft and up to a knuckle just below C deck, and
  // the plating above the knuckle rakes aft to the taffrail. All as marked on
  // the NARA profile (data/evidence/hull-marks.json), except how far aft the
  // taffrail is, which follows from the documented length overall.
  stern: {
    postTop: 17.84, // the counter leaves the sternpost here
    // The counter's underside and the plating above it: [z, x], from the top
    // of the sternpost to the last handle before the taffrail.
    counter: [[17.84, 0], [17.9, -0.46], [18.57, -1.95], [20.39, -6.82], [21.7, -8.15]],
    knuckle: [-6.82, 20.39], // [x, z]: the handle of `counter` where the underside turns up
    top: 22.51, // the plating is at its aftmost from here up
    // The hull's underside between bulkhead P and the sternpost: it arches up
    // clear of the keel line and comes back down to it at the heel of the
    // post. [x, height of the underside above the keel line].
    keelRise: [
      [0, 0.51], [0.82, 0.29], [1.45, 0.1], [2.06, 0.04], [2.56, 0.08], [3.2, 0.15], [3.85, 0.29], [4.43, 0.42],
      [4.81, 0.6], [5.93, 0.74], [6.87, 0.75], [7.89, 0.68], [8.77, 0.57], [9.66, 0.4], [10.97, 0],
    ],
  },

  // The opening in the deadwood ahead of the sternpost where the centre
  // propeller turns: a rounded rectangle in the centreplane.
  aperture: { x: [0.4, 4.75], z: [1.2, 7.5], power: 3 },

  // Raised parts of the hull along its length, from the stern: lengths in feet.
  // The poop and the forecastle are measured from the ship's two ends. The
  // bridge deck's length is documented too (`bridge`), but not where it sits:
  // `bridgeAt` is where its side plating begins and ends, metres forward of
  // the AP, as marked on the B deck plan and the profile.
  profile: { poop: 106, bridge: 550, forecastle: 128, bulwark: 1.1, bridgeAt: FM.bridgeAt },

  // Things on the outside of the hull that are not hull.
  appendages: {
    // Rudder blade in the centreplane, [x, z], hung on the sternpost.
    rudder: {
      outline: [
        [-0.3, 17.75], [-0.72, 17.75], [-1.55, 16.75], [-3.05, 13.9], [-4.2, 11.45], [-4.55, 9.85],
        [-4.35, 7.7], [-3.85, 5.55], [-2.85, 3.35], [-1.75, 1.9], [-0.7, 1.1], [-0.3, 1.1],
      ],
      thickness: 0.45,
    },
    // Propellers: where the hub is and the diameter. y is the offset of the
    // two wing shafts from the centreline.
    centrePropeller: { x: 2.6, z: 4.2, diameter: ft(16, 6), blades: 4 },
    wingPropellers: { x: 9.1, y: 6.0, z: 4.15, diameter: ft(23, 6), blades: 3 },
    // Shaft bossings: the fairing that carries each wing shaft from where it
    // leaves the hull out to its propeller.
    // `web` is half its height where it leaves the hull, `radius` that of the
    // casing round the shaft.
    bossing: { from: 44, to: 10.3, radius: 1.0, web: 1.9 },
  },

  // Waterline shapes. Each level of the hull is a full-width middle body that
  // tapers to the stem over the entrance and to the stern over the run.
  //   entrance: half-breadth = (1 - s^p)^q        (a point at the stem; q > 1 finer at the stem, with p larger for a fuller shoulder)
  //   run:      half-breadth = (1 - s^a)^b        (b < 1 rounded, b >= 1 drawn to a point)
  // p, a, b by height, as rows of [z, value]. The rows at the keel and the load
  // waterline are solved against the hydrostatics above; the rows above them
  // against the body plan's sections and the deck plans' hull lines. All by
  // tools/fit-hull.mjs: re-run the tool, do not edit by hand. (Then re-run
  // tools/fit-sections.mjs, which keeps what this formula leaves over at each
  // station of the body plan: src/ship/hullSections.js.)
  form: {
    entranceFrom: 166.251,
    runFrom: 109.69,
    entrance: [[0, 1], [ft(34, 7), 2.288], [13.5, 2.379], [16.2, 2.601], [19.0, 2.914], [21.85, 3.303], [25.0, 4.185]],
    entranceB: [[0, 1], [ft(34, 7), 1.331], [13.5, 1.269], [16.2, 1.246], [19.0, 1.198], [21.85, 1.127], [25.0, 1.042]],
    runA: [[0, 1.317], [ft(34, 7), 4.611], [12.5, 4.796], [15.0, 5.615], [18.0, 5.302], [20.6, 3.848], [23.4, 2.413]],
    runB: [[0, 1.628], [ft(34, 7), 1.628], [12.5, 1.418], [15.0, 1.241], [18.0, 0.581], [20.6, 0.288], [23.4, 0.216]],
    shellAllowance: 0.001, // plating and appendages, as a fraction of moulded volume
  },
  seawater: 1.025, // t/m^3
};

const HW = 'Harland & Wolff "Particulars of Completed Ships", as quoted by S. Halpern, "A Matter of Stability and Trim"';
export const PROVENANCE = {
  lengthBP: ['documented', 'The Shipbuilder, 1911, table of dimensions. Where the perpendiculars are: Halpern, from the H&W sheer plan'],
  lengthOA: ['documented', 'The Shipbuilder, 1911, table of dimensions'],
  beam: ['documented', 'The Shipbuilder, 1911: moulded breadth 92 ft'],
  draft: ['documented', `${HW}: load draft 34 ft 7 in. (The Shipbuilder's June 1911 table prints 34 ft 6 in.)`],
  displacement: ['documented', `${HW}: 52,310 tons at load draft`],
  'hydrostatics.tonsPerInch': ['documented', HW],
  'hydrostatics.april14': ['documented', 'Halpern, worked from the H&W body plan by Simpson\'s rule; displacement from Wilding at the British inquiry'],
  'hydrostatics.olympicLcb': ['documented', 'H&W calculation for Olympic at 51,290 tons, quoted by Halpern'],
  'decks.C': ['documented', 'The Shipbuilder, 1911: depth moulded to shelter deck 64 ft 3 in'],
  'decks.B': ['documented', 'The Shipbuilder, 1911: depth moulded to bridge deck 73 ft 3 in'],
  'decks.*': ['documented', 'The Shipbuilder, 1911, Fig. 14: deck-to-deck heights written on the midship section'],
  'decks.tankTop': ['documented', 'The Shipbuilder, 1911, Fig. 14: double bottom 5 ft 3 in deep'],
  camber: ['documented', 'Wilding, British inquiry Q19811: 3 in in the extreme beam'],
  flats: ['inferred', 'Measured on the NARA profile, where the orlop and lower orlop are lettered in hold 1 and the after flat is lettered "W.T. flat" (data/evidence/level2.json, "belowG"). The drawn G deck is within 0.06 m of the model at every place measured, and the orlop runs 2.4 m below it in holds 1 and 3 and 3.2 m below it in hold 2. Aft it is taken as level; the readings run from 6.5 to 7.0 m. How far each reaches out to the ship\'s side is not measured yet'],
  firemensTunnel: ['inferred', 'Its roof is drawn level, 4.8 m above the keel, from bulkhead D to bulkhead B on the NARA profile. Its breadth is not measured'],
  doubleBottom: ['inferred', 'Depths are documented: The Shipbuilder, Fig. 14, "cellular double bottom 5-3 deep in holds", "tank 6-3 deep in engine room" (the British report says 63 in and 78 in). Height at the side is documented: British report, "Structure": "for about half of the length of the vessel this double bottom extended up the ship\'s side to a height of 7 ft above the keel", divided into "four separate watertight compartments in the breadth", with "a watertight division at the centre line only" before and abaft the machinery space. Inferred: the knuckle 9.3 m out, measured on Fig. 14; the ends at bulkheads P and A and the ramps at the engine room, read off the NARA profile, as is the climb of the tank top through the forward hold to 3.3 m at bulkhead A; the wings running from bulkhead M to D (447 ft of 850), from the margin drawn on the tank top plan. How high it reaches at the side outside the machinery spaces is not recorded ("a less height"); here it runs level to the shell'],
  bulkheads: ['documented', 'British Wreck Commissioner\'s report, "Watertight Compartments": the table of the decks the bulkheads extended to (A to C deck; B to D; C to J to E; K to P to D) and the length of each compartment (46, 45, 51, 51, 54, 57, 57, 57, 60, 36, 69, 57, 63, 54, 57 and 36 ft from the bow), which add up to these positions'],
  bulkheadSteps: ['inferred', 'Bulkhead G: the NARA profile draws it with a step at F deck, the part above standing about 0.8 m further aft than the part below (read off the straightened drawing: 148.0 m above, 148.85 m below, against the documented 149.05 m), and the F deck plan, as marked by hand and straightened, has it 0.84 m aft of the documented place while the G deck plan has it within 0.1 m. Bulkhead F: the F deck plan has it 0.65 m forward of the documented place and the G deck plan within 0.1 m; the profile is crowded there (a stair and a casing stand on F deck at that place) and shows a wall about 0.8 m forward of the bulkhead below. So at F deck No. 4 boiler room is drawn 19.0 m long between them, against 17.4 m below. The amounts are the F deck plan\'s. Bulkheads L (0.46 m forward) and E (0.27 m aft) are also off their documented places on the F plan; no step is drawn for them on the profile and none is modelled'],
  compartments: ['documented', 'Contents: the same table of the British report. The roof of each space is read off the NARA profile'],
  'structures.funnels': ['inferred', 'Where each stands and how high its foot is: the box marked by hand at each funnel\'s foot on the NARA profile once that drawing was straightened (data/evidence/structure-marks.json; a test holds these figures to it). The four feet are 2.77 to 2.89 m above the boat deck (2.83 used) and 7.2 to 7.4 m long; each funnel stands 0.1 to 0.5 m further forward than my earlier reading had it. Their breadth is not measured: no deck plan draws a funnel (the boat deck plan draws the boiler casings they stand on), so it stays the 19 ft usually quoted. The tops and the earlier reading: each funnel\'s base and the two corners of its top (data/evidence/level2.json), measured up from the drawn keel (the print is bent: data/evidence/profile-registration.json), the four bases stand 2.99, 3.11, 3.13 and 3.06 m above the boat deck, so they follow the sheer and No. 1 stands 0.7 m higher than No. 4; the tops are at 51.72, 52.15, 51.94 and 51.68 m, taken as one level. Section 24 ft 6 in by 19 ft and rake 2 in per foot are as usually quoted; the drawing gives 7.5 m and 0.16'],
  'structures.masts': ['inferred', 'Read off the NARA profile; the height is rough'],
  'structures.casings': ['inferred', 'Fore and aft, where the walls stand upright (each boiler uptake\'s outer walls on C deck and its casing proper, and the engine casing above D deck): as marked by hand on the NARA profile in the control-point tool once that drawing was straightened (data/controls/profile.json; a test holds these figures to those marks). On D deck the boiler uptakes are from the marks on the corrected D plan (data/controls/D.json): Nos. 2 and 3 are drawn 15.0 m long there, a metre longer than on C (No. 2 at its after end, No. 3 at its forward end), and No. 1 the same length as on C, so it is given C deck\'s footprint; that plan is the least well fixed of the deck plans, so these walls are good to about 0.3 m. Where the walls slope, on E, F and G decks: each opening is the box marked by hand on that deck\'s plan (data/evidence/structure-marks.json; a test holds these figures to it), its walls referred to that plan\'s own bulkheads either side, since the F plan leaves bulkheads L, G, F and E 0.3 to 0.8 m from their documented places even after it is straightened. On F and G the engine casing runs from bulkhead L to bulkhead K exactly, and the turbine casing ends at L. Breadths: the boxes marked on the boat, A, B, C and D plans come to 3.0 to 3.2 m either side of the centre (mean 3.09 over 32 boxes) and the wall marked on Fig. 14 to 3.00 m, either side of the 10 ft (3.05 m) used from E deck up; between F and E, Fig. 14\'s wall is marked at 6.07 m; the engine casing on E deck is marked 6.88 m either side on the E plan, between bulkheads L and K. The footprints on F and G decks: The Shipbuilder plates IV and V, rectified (evidence/plans). The turbine casing above E deck is the weakest: the profile does not show it and the D deck plan is unclear. Half-breadths where the walls stand upright (each boiler uptake from E deck up, the engine casing from D deck up): the median of the casing as marked by hand on every deck plan that draws it there, six plans for each uptake and five for the engine casing (tools/trunk-breadths.mjs; a test holds these figures to those marks). The plans draw them within 0.07 m of that'],
  'structures.flues': ['inferred', 'Each leg\'s outline, and each trunk\'s sides and the height the legs join it at, as marked by hand on the NARA profile in the control-point tool (data/evidence/structure-marks.json; a test holds these figures to it): 41 to 50 handles a boiler uptake, round both edges of every leg. A leg is about 0.7 m through fore and aft, half what my earlier tracing by eye drew. Across the ship, and as solids: src/ship/flueSolids.js, built by tools/flues.mjs from two outlines drawn by hand on The Shipbuilder\'s Plate VI, the elevation and the plan of boiler rooms 1 and 2, which show No. 3 funnel\'s flues from the side and from above. The way the smoke goes, each side: up out of the outermost boiler into a hood (a plain box, as the foot is drawn on both), along one rectangular duct of the same section in one or two straight lengths, in through the side of the box under the funnel, and up the trunk. The duct\'s line is the middle of the leg as each drawing has it, the elevation giving its height and the plan how far out it is, matched by how far along the leg each is; its corners are the leg\'s own bends. The box is the part of the elevation\'s outline between the legs, as broad as the plan draws it (2.41 m either side). A test follows the smoke the whole way. That the hood is a box, and that the duct keeps one section, are inferences; the two outlines are not. Nos. 1 and 2 funnels\' flues have no plan: their legs from the side are the NARA profile\'s, and their reach across the ship is borrowed from No. 3\'s plan, narrowed in proportion to each casing\'s opening on G deck'],
  'structures.hatches': ['inferred', 'Fore and aft: the trunk walls of Nos. 1, 2, 3, 5 and 6 as marked by hand on the NARA profile in the control-point tool, after that drawing had been straightened by its keel line, the documented bulkheads and the deck heights (data/controls/profile.json; a test holds these figures to those marks). An earlier reading by eye had Nos. 5 and 6 0.3 to 0.4 m too far aft. The deck plans draw No. 2 about 0.3 m longer than the profile does. Breadths of Nos. 1, 2, 3, 5 and 6: the median of the hatch as marked by hand on every deck plan that draws it (six plans each, eight for No. 1), each plan under its own correction (tools/trunk-breadths.mjs; a test holds these figures to those marks). A trunk is upright and so one size on every deck, but the plans draw its half-breadth up to 0.25 m different from deck to deck; the median keeps one badly drawn plan from moving the figure. The No. 4 pair are off the centreline and not on the profile: their place and breadth are read off The Shipbuilder plate IV (C deck plan)'],
  'structures.stairs': ['inferred', 'The aft first-class stair and both firemen’s spirals use the aligned staircase and engineer bow stairs sightings (alignedFootprints.js). Which decks each joins: British report, "Decks and Accommodation" (second class forward boat to F with a lift, aft B to G; third class aft C to G, 16 ft wide; first class forward to E, aft A to C; lifts E to A; stewards\' stair between the engine casing and No. 3 funnel casing, E to boat; a spiral stair each side from D deck to the firemen\'s tunnel; a 20 ft ladderway from E to the third class dining saloon; four ladderways from the forward open space on D). Positions: the 1911 plans and the NARA profile. The stairs under the forecastle are placed fore and aft from the flights dashed on the profile, and across the ship from the C, D, E, F and G plans (data/evidence/level2.json, "forwardStairs"): the starboard stair is on all five plans, the port one on C and D only, and the E plan has a seamen\'s room where a port flight would land. The centreline crew stair there is on three plans that disagree by a metre, and is not drawn on the profile. The after pair of third class ladderways (E to D, abreast of No. 3 hatch) are from the D plan alone. The smaller stairs and ladders (from "poop to the after well deck" on): every row of evenly spaced treads on the eleven deck plans was found by machine (tools/find-stairs.py, 273 finds), each looked at by eye on its plan and sorted (data/evidence/stair-verdicts.json), and those that are stairs put into ship metres under each plan\'s control marks (tools/connections.mjs, data/evidence/connections.json). A stair is taken to join the lowest and the highest deck whose plan draws it at that place; the plans agree on where each is to within 0.1 to 1.4 m. The two bridge stairs are several flights round a landing, drawn 2.8 m apart on different plans, and are one box here. Whose stair each is (class) is set only at the ends of the ship. Not yet in: ten finds drawn on one plan only (listed as unsure in connections.json), a stair abreast of the after second class stair that the E, F and G plans draw 3 m apart, whatever the finder missed (it does not see flights drawn with dashed treads), and the escapes inside the casings'],
  'structures.lifts': ['inferred', 'Decks served from the British report; footprints from the aligned bow and stern elevator sightings. See alignedFootprints.js'],
  sheer: ['inferred', 'Deck lines on The Shipbuilder plate III and the NARA profile; see data/evidence/hull.json. Forward, the rise (3.05 m at the stem, as a square law) is from the six deck lines marked by hand at the bow of the NARA profile in the control-point tool (data/evidence/hull-marks.json): they put every deck about 0.2 m lower at the stem than an earlier reading did, and agree with one another to 0.1 m. Each was marked at two places only, 248 and 258 m, so the curve between there and amidships still rests on the earlier readings. Aft, the same marks ask for 1.15 m against the 1.1 m here, which is within their scatter'],
  'sheer.lowerDecks': ['documented', 'Handwritten note on the H&W frame-offsets sheet for Nos. 400-1 ("Saloon deck 10-6 parallel to Shelter deck, tapering to 9-0 at stem and 9-6 at transom"), read from a photograph of it; the deck lines on the profile agree'],
  section: ['inferred', 'Fitted to the middle-body sections (stations 10, 11, 12, 14 and 15) marked by hand on Harland & Wolff\'s body plan (data/evidence/body-plan.json): the bottom rises 0.41 m in the half-breadth and the bilge turns on a 2.85 m radius, within 0.16 m rms of the 41 handles below 6 m. That gives a midship coefficient of 0.970, which is what H&W\'s block and prismatic coefficients imply; an earlier reading by eye of The Shipbuilder Fig. 14 had a 3.7 m bilge and 0.960. The same stations\' sides stand upright from the bilge to above B deck (their handles average 14.05 to 14.14 m out at every height, against a half-breadth of 14.02 m), so the 0.15 m of tumblehome read off Fig. 14 is dropped. The picture\'s pixel is 0.07 m, so the bilge radius is good to about 0.2 m'],
  'stem.rake': ['documented', 'Halpern, from the H&W sheer plan: 1 ft for every 12 ft'],
  'stem.perpendicularZ': ['documented', 'Halpern, from the H&W sheer plan: the forward perpendicular meets the stem at E deck, about 58 ft above the keel'],
  'stem.forefoot': ['inferred', 'The bow outline marked by hand on the NARA profile in the control-point tool (data/evidence/hull-marks.json; a test holds the model to it). The same outline has the straight stem above it at the documented rake but about 0.25 m further aft than the documented crossing of the perpendicular puts it; the documented figures are kept'],
  stern: ['inferred', 'The stern outline marked by hand on the NARA profile in the control-point tool (data/evidence/hull-marks.json; a test holds the model to it): the counter leaves the sternpost just above D deck, 17.84 m up, and turns up at a knuckle 6.8 m aft and 20.4 m up. The underside between bulkhead P and the sternpost is as marked: it arches up to 0.75 m off the keel line and comes back down to it at the heel of the post. Whether that arch is the hull\'s underside or a line inside the hull is not certain from the drawing'],
  aperture: ['inferred', 'Read off the NARA profile'],
  'profile.poop': ['documented', 'The Shipbuilder, 1911, "Structural Design": 106 ft'],
  'profile.bridge': ['documented', 'The Shipbuilder, 1911, "Structural Design": 550 ft. Not used to place the deck: see profile.bridgeAt'],
  'profile.bridgeAt': ['inferred', 'Marked by hand in the control-point tool (data/evidence/structure-marks.json). Forward end: 204.99 m on the B deck plan and 204.89 m on the NARA profile, taken as 204.94. After end: 39.78 m on the B deck plan, where the deck\'s after edge meets the ship\'s side. That makes the deck 165.2 m (542 ft) long at the side, 8 ft short of the documented 550 ft. On the profile the step is drawn at 35.75 m, 4 m further aft: that is the bay in the middle of the deck\'s after end, round the second class entrance, which the B plan also draws; measured to it the deck is 555 ft. The documented length falls between the two and matches neither. Before these marks the deck was placed midway between the poop and the forecastle, 0.8 m further forward at its forward end and 1.7 m further aft at its after end'],
  'profile.forecastle': ['documented', 'The Shipbuilder, 1911, "Structural Design": 128 ft'],
  'profile.bulwark': ['invented', 'A typical bulwark height'],
  'appendages.rudder': ['inferred', 'Outline read off the NARA profile; its 4.4 m breadth agrees with the 15 ft 3 in usually quoted. Its top was lowered 0.45 m to stay under the counter once the counter was set from the marked stern outline; the rudder itself has not been marked'],
  'appendages.centrePropeller': ['inferred', 'Position from the NARA profile. Diameter as usually quoted for the class; what Titanic herself carried is disputed'],
  'appendages.wingPropellers': ['inferred', 'Position from the NARA profile and the Olympic body plan; diameter as usually quoted'],
  'appendages.bossing': ['invented', 'Sized to carry the shaft; only its outer end is placed from drawings'],
  'form.entranceB': ['inferred', 'Solved with the entrance: see form.entrance. Added because the marked lines have a fuller shoulder and a finer entrance than one power could give'],
  'form.entrance': ['inferred', 'Solved (tools/fit-hull.mjs), first of all against the sections marked on Harland & Wolff\'s body plan in the control-point tool (data/evidence/body-plan.json: 27 stations from the keel to the deck, 424 handles, each half of the plan scaled so its middle-body sides stand at the documented half-breadth). The formula alone comes within 0.18 m rms of them; what it leaves over at each station is kept in src/ship/hullSections.js (tools/fit-sections.mjs) and added back, so the hull passes within 0.04 m rms of the handles. The plan may be the 1926 redrawing for Olympic, said to differ only in the propeller. Then, at half the weight, against the dashed hull lines marked by hand on the B, C, D, E, F and G deck plans (data/evidence/hull-marks.json, 84 handles; the hull is within 0.16 to 0.27 m rms of each deck\'s). Each plan\'s breadths are first scaled so its midbody handles sit on the documented beam (the plans read 2.7 per cent wide to 1.9 per cent narrow), and the handles where an outline closes are left to the profile. The lines traced by machine (data/evidence/hull-lines.json) are now used only for the limits their solid outlines set. Each plan draws the hull dashed at its own floor: those lines are what the hull is fitted to. The solid outline is the hull higher up in that deck\'s space but at no fixed height (a fifth of the way to all the way up to the next floor), so it is used only as a limit: a floor is no wider than its own plan\'s solid line and no narrower than the solid line on the plan below. Keel and waterline rows against the H&W hydrostatics. An earlier fit took the solid lines to be at their own deck\'s floor and came out 1 to 2 m too full at the ends. Weak points: the dashed line on the D plan could not be traced under the counter (aft of 15 m), and B deck\'s floor rests on the C plan\'s solid line'],
  'form.runA': ['inferred', 'Solved with the entrance: see form.entrance'],
  'form.runB': ['inferred', 'Solved with the entrance: see form.entrance'],
  'form.entranceFrom': ['inferred', 'Solved with the rows'],
  'form.runFrom': ['inferred', 'Solved with the rows'],
  'form.shellAllowance': ['inferred', 'What makes the volume inside the sections marked on H&W\'s body plan weigh the documented displacement: 0.1 per cent, at both the load draught and the 14 April draught. A typical allowance for a riveted ship\'s plating and appendages is 0.5 to 1 per cent, and 0.6 was used here before the body plan was marked. The gap is half a per cent of the volume, which is what the marked sections would give if they sat 7 cm (one pixel of the picture) too far out below the waterline; the waterplane area, tons per inch, centre of flotation and metacentric radius from the same sections all agree with the builders\' figures without any allowance. So either the builders\' displacement was reckoned to the moulded lines, or the handles are a pixel wide: this number cannot tell which'],
};
