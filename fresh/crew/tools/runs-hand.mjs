// Ways that were set by hand where the mender of runs-steel.mjs found none: round, over or
// under one member of the ship's steel. Called at the end of runs-links.mjs. A second call
// changes nothing, for the piece that is replaced is not there any more.
//
// Every line says which steel it clears; the numbers of the steel are those of
// structure/list.mjs. No drawing shows these ways: all of them stay `inferred`.
import {plating, work} from '../../ship/systems.mjs';
import {SITES} from '../../ship/trades/hand-doors-sites.mjs';

const len = (a, b) => Math.hypot(...a.map((v, k) => v - b[k])), r3 = p => p.map(v => Math.round(v * 1e4) / 1e4), list = v => v == null ? [] : Array.isArray(v) ? v : [v];

// [run, what it goes into]
const JOINS = [['waste/A.a-fore-ladies-lavatory.wash-1', 'waste/boat.officers-wc.wc-1']];
// [run, first point of the piece, last point of it, the points instead]
export const PIECES = [
  // Pipes that lay in one another. The lavatory's waste beside the bath's in the same bay, .118
  // from middle to middle, and into its drop from the side.
  ['waste/E.e-lavatory-forward-gentlemen.wash-1', [196.368, -2.53, 14.735], null, [[196.25, -2.53, 14.731], [196.25, -9.104, 14.594], [196.25, -9.104, 14.48], [196.368, -9.104, 14.47]]],
  // Each supply goes up under its own tap, not one through the other.
  ['salt/cold/to/C/c-middle-central-bath-stack-observed-bath-2/bath-1', [134.4, .2, 19.914], null, [[134.4, .2, 19.914], [134.08, .2, 19.912], [134.08, .2, 20.292]]],
  // And the four leads go forward inboard of the taps, not across the risers.
  ...[['fresh/cold', 133.923, 19.84, 19.844], ['salt/cold', 133.995, 19.911, 19.914], ['fresh/hot', 134.08, 19.992, 19.994], ['salt/hot', 134.178, 20.072, 20.074]].map(([s, x, a, b]) => [`${s}/to/C/c-middle-central-bath-stack-observed-bath-2/bath-1`, [x, .3, a], [134.4, .3, b], [[134.4, 0, b]]]),
  // The basin's waste turns outboard abaft the four risers of S49 and goes down there.
  ['waste/C.cabin-c-77.wash-3', [111.329, -11.27, 19.0973], [111.329, -13.57, 14.83], [[111.08, -11.27, 19.1024], [111.08, -13.57, 19.055], [111.08, -13.57, 14.83]]],
  ['waste/C.cabin-c-121.wash-3', [111.3193, -10.42, 19.2679], null, [[111.08, -10.42, 19.263], [111.08, -11.2, 19.2465], [111.08, -11.36, 19.0975]]], // from over it
  ['waste/C.cabin-c-73.wash-3', [111.557, -11.27, 19.114], null, [[111.45, -11.4, 19.111], [111.08, -11.55, 19.0927]]], // from forward
  // The floor drains enter the soil pipe over the joint of its vent.
  ['waste/floor-drain/S59B', [124.976, 4.83, 22.2366], null, [[124.976, 4.83, 22.329], [124.816, 4.83, 22.321]]],
  ['waste/floor-drain/S70B', [146.694, -4.83, 22.369], null, [[146.694, -4.83, 22.468], [146.534, -4.83, 22.46]]],
  // Under the cable tray of the working passage.
  ['waste/D.cabin-d-2.wash-3', [203.226, -5.75, 17.081], [203.226, -5.75, 14.6928], [[203.226, -4.1, 17.1148], [203.226, -4.3, 16.99], [203.226, -5.75, 16.96], [203.226, -5.75, 14.6928]]],
  // and its branches, each into it at a place of its own.
  ['waste/D.cabin-d-38.wash-3', [203.226, -5.75, 16.994], null, [[203.226, -4.22, 17.025]]],
  ['waste/D.cabin-d-9.wash-3', [202.997, -5.75, 17.123], null, [[202.9, -5.75, 17.125], [203.1, -5.5, 17.02], [203.226, -5.45, 16.9665]]],
  ['waste/D.cabin-d-5.wash-3', [203.226, -5.7294, 17.0608], null, [[203.226, -5.75, 17.1], [203.226, -5.75, 16.96]]],
  // The vent stands clear of the floor drain and goes over at its old place, for a hydrant pipe is outboard.
  ['waste/vent/B.b-aft-port-suite-cabin-block-observed-wc-4.wc-1', [125.045, 4.83, 22.137], [125.045, 4.83, 24.931], [[125.085, 4.83, 22.137], [125.085, 4.83, 24.931], [125.045, 5, 24.932]]],
  // The officers' soil pipe clear of the tap of the ladies' wash basin on B, and its branches after it.
  ['waste/boat.officers-wc.wc-1', [173.966, -2.25, 25.34], [173.966, -2.76, 22.486], [[173.895, -2.25, 25.339], [173.895, -2.76, 25.328], [173.895, -2.76, 22.486]]],
  ['waste/A.cabin-a-31.wash-4', [173.966, -2.657, 25.331], null, [[173.895, -2.657, 25.332]]],
  ['waste/A.cabin-a-27.wash-4', [173.966, -2.715, 25.308], null, [[173.895, -2.7, 25.29]]],
  // The ladies' basin on A stands beside that soil pipe and goes into it (JOINS), not through it.
  ['waste/A.a-fore-ladies-lavatory.wash-1', [174.1748, -2.25, 25.3945], null, [[174.194, -2.25, 25.395]]],
  // Over bulkhead M's stiffener the two salt mains stay .10 from middle to middle.
  ['salt/cold/m3a', [64.428, 4.336, 16.098], [63.808, 4.336, 16.103], [[64.428, 4.336, 16.121], [63.808, 4.336, 16.126]]],
  ['salt/cold/m3a', [45.506, 4.336, 16.1358], [45.006, 4.336, 16.3225], [[45.62, 4.336, 16.1342], [45.3, 4.336, 16.319]]],
  ['salt/cold/m3a', [63.808, 4.336, 16.126],[63.308, 4.336, 15.957], [[63.5, 4.336, 16.128], [63.2, 4.336, 15.958]]],
  // Bulkhead B on E steps aft, from x 229.033 to 227.915, inboard of y -3.26 it stands forward
  // (#3370). Tray and lamp cable go straight through its after part, each between two stiffeners,
  // and not along the step; the tray under the ducts. It keeps its number of corners, or it
  // would turn on its side. The soil pipe of the crew's closets on D goes down before the plate
  // and athwart there, and passes the step at right angles.
  ['el/tray/cable/E-s-fore', [227.1, -3.94, 17.655], [228.9, -3.41, 18.036], [[227.1, -3.94, 17.655], [227.4, -4.15, 17.6], [228.1, -4.15, 17.6], [228.9, -4.15, 18.036], [230.9, -4.15, 18.13], [231.3, -3.41, 18.148]]],
  ['el/em/cable/E-s-fore', [227, -3.64, 17.851], [232.6, -3.94, 17.908], [[227, -3.64, 17.851], [227.3, -3.5, 17.7], [231, -3.5, 17.74], [231.4, -3.94, 17.83], [232.6, -3.94, 17.908]]],
  ['waste/D.d-crew-wc.wc-3', [227.915, -7.13, 18.431], [227.915, 4.72, 17.926], [[227.915, -7.13, 18.431], [228.08, -7.13, 18.25], [228.08, -7.13, 18.172], [228.08, -2.6, 18.08], [227.915, -2.4, 18.075], [227.915, 4.72, 17.926]]],
  ['waste/D.d-crew-wc.wc-1', [227.915, -3.45, 18.431], null, [[227.915, -3.45, 18.431], [228.08, -3.45, 18.25], [228.08, -3.45, 18.097]]],
  ['waste/floor-drain/S103D', [227.915, -3.68, 18.431], null, [[227.915, -3.68, 18.431], [228.08, -3.68, 18.25], [228.08, -3.68, 18.102]]],
  ['waste/vent/D.d-crew-wc.wc-3', [227.915, -7.097, 18.193], [227.915, -7.13, 21.334], [[228.08, -7, 18.169], [228.08, -7, 18.4], [227.915, -7, 18.57], [227.915, -7.13, 21.334]]],
  // Athwart abaft bulkhead K, not through the shaft of its hand door; through again between
  // the stiffeners 3.04 and 3.79.
  ['fresh/hot/return', [102.653, -7.919, 15.784], [102.653, -2.95, 16.144], [[102.653, -7.919, 15.924], [102.2, -7.919, 15.924], [102.2, -7.919, 16.144], [102.2, -3.35, 16.144], [102.2, -3.35, 15.93], [102.653, -3.35, 15.93], [102.653, -3.35, 16.144], [102.653, -2.95, 16.144]]],
  // Tray and cable of E come inboard before the wires of the telegraphs go up at bulkhead K.
  // (All its corners as before: one more would turn the tray on its side from here on.)
  ['el/tray/cable/E-p-fore', [102, 7.16, 15.814], [102, 3.96, 15.614], [[100.9, 7.16, 15.814], [100.9, 6.66, 15.814], [100.9, 6.66, 15.435], [100.9, 5.06, 14.684], [100.9, 4.46, 14.684], [100.9, 4.46, 15.614], [100.9, 3.96, 15.614]]],
  ['el/em/cable/E-p-fore', [101.9, 7.36, 15.964], [102.2, 6.56, 15.964], [[101.1, 7.36, 15.965], [101.4, 7.06, 15.964], [101.4, 6.56, 15.964]]],
  // Round the stairs: the drain of the crew's galley past the one from D to C, and the brine
  // pipe to the head of the one from the orlop to G, up beside its fellow.
  ['waste/tap/galley/c-boiler7.6', [229.2, 7.4, 21.205], [229.2, -9.483, 20.849], [[229.2, 7.4, 21.155], [229.2, 5.305, 21.115], [231.05, 5.305, 21.095], [231.05, 4.023, 21.082], [229.2, 4.023, 21.063], [229.2, -9.483, 20.849]]],
  ['salt/brine-return', [63.25, 4.3, 10.473], [63.25, 10.42, 10.473], [[63.34, 4.3, 10.473], [63.34, 4.3, 10.74], [63.34, 10.42, 10.74]]],
  ['el/em/cable/E-s-fore', [102.6, -6.94, 15.963], [102.7, -6.94, 15.763], [[102.85, -6.94, 15.963], [103.15, -6.94, 15.763]]],
  // Two cables that began in one point; now each has its own place on the one they leave.
  ['signal/doors/cable/N', [179.25, 1.5, 15.98], [179.4, 2.36, 15.974], [[179.25, 1.2, 15.98], [179.3, 1.25, 15.98], [179.425, 1.4, 15.98], [179.425, 2.36, 15.974]]],
  // The ejector of room 4 goes up beside the feeds along the bunker face, as far as F.
  ['waste/E.e-wc-forward-ladies-3.wc-1', [172.594, -.92, 14.247], null, [[172.594, -.92, 14.247], [172.594, -.92, 14.05], [172.12, -.92, 14.03], [172.12, -.92, 13.748]]],
  // Under the air trunk that crosses room 5.
  ...[10.857, 10.836].map(z => ['signal/doors/cable/G', [173, -2.38, z], [169.8, -2.38, 9.273], [[173, -2.38, 10.855], [172.05, -2.38, 9.6], [170.6, -2.38, 9.6], [169.8, -2.38, 9.273]]]),
  // The feed main of rooms 5 and 6 crosses under the check pipe before it goes up, not through it.
  ['fresh/feed-main-port', [187.55, -5.89, 4.17], [187.85, -5.536, 6.4], [[187.55, -5.536, 4.17], [187.55, -5.536, 6.4]]],
  // Two cables out of the way of air trunks: forward of the one from the fore fan room on C, and
  // abaft the mouth of shaft v-3aft on D, beside pillar 26A (their trays: SHIFTS).
  ['el/feeder/cable/fans-C-fore', [230.6, -3.24, 23.885], [229.1, 2.26, 23.399], [[230.6, -3.24, 23.885], [230.6, -3.24, 23.5], [230.6, 1.86, 23.45], [229.1, 1.86, 23.42], [229.1, 2.26, 23.399]]],
  ['el/feeder/cable/D-K-J-p', [106.2, -3.24, 18.964], [106.6, -3.34, 18.284], [[106.2, -3.24, 18.964], [106.2, -3.04, 19.164], [106.2, -3.04, 18.284], [106.6, -3.04, 18.284], [106.6, -3.34, 18.284]]],
  // Round the shaft of the restaurant's lift, whose carlings stand where these drains went.
  ['waste/B.b-restaurant-galley.wash-8', [83.668, 7.36, 21.96], [83.668, 6.906, 19.15], [[83.668, 7.36, 21.96], [83.668, 6.906, 21.95], [83.668, 6.906, 19.15]]],
  ['waste/C.cabin-c-142.wash-2', [83.897, 5.06, 19.475], null, [[83.897, 5.06, 19.4], [83.35, 5.06, 19.385], [83.35, 6.47, 19.355], [83.35, 6.47, 19.18], [83.35, 9.25, 19.11]]],
  // Supplies that go up beside their trap: under the mains or over a pipe on their way there,
  // and clear of the drain before they turn over the mouth of the trap.
  ['fresh/cold/to/D/d-galley/boilerPot-5', [94.638, -8.025, 15.794], [94.702, -2.53, 15.794], [[94.638, -8.025, 15.794], [94.638, -8.025, 15.61], [94.712, -2.53, 15.61], [94.712, -2.53, 16.45]]],
  ['fresh/cold/to/D/d-galley/boilerPot-6', [94.638, -8.025, 15.794], [94.641, -3.281, 15.794], [[94.57, -8.025, 15.794], [94.57, -8.025, 15.61], [94.57, -3.281, 15.61], [94.57, -3.281, 16.45]]],
  ['fresh/cold/to/D/d-galley/boilerPot-13', [94.93, 1.61, 16.153], [94.93, 1.61, 16.153], [[94.94, 1.61, 16.153], [94.94, 1.61, 16.45]]],
  // Into the drain of the pot beside it at once (#3348): on its own way it lay in the steam pipe
  // and the tray that cross here.
  ['waste/D.d-galley.boilerPot-14', [94.641, 1.999, 16.272], null, [[94.641, 1.999, 16.272], [94.869, 1.999, 16.267], [94.869, 1.61, 16.256]]],
  ['fresh/cold/to/D/d-scour/wash-3', [85.139, -8.97, 16.182], [85.442, -8.97, 16.182], [[85.139, -8.97, 16.182], [85.139, -8.97, 16.242], [85.442, -8.97, 16.242]]],
  ['fresh/cold/to/D/d-butchers/sink-3', [74.624, 11.27, 16.155], [72.985, 11.27, 16.155], [[74.624, 11.27, 16.155], [74.624, 11.27, 16.1], [72.995, 11.27, 16.1], [72.995, 11.27, 16.48]]],
  ['fresh/cold/to/D/d-pantry2/sink-7', [69.026, 2.76, 16.192], [67.956, 2.76, 16.192], [[69.026, 2.76, 16.192], [69.026, 2.76, 16.135], [67.966, 2.76, 16.135], [67.966, 2.76, 16.52]]],
  // The salt riser stood in the stack of the officers' closets, and turned aside into the cold
  // one: straight up now, and over A the stack comes down before the three risers, where the
  // drain of A-26 meets it.
  ['salt/cold/soil-S85', [174.215, -2.667, 25.078], [174.215, -2.667, 25.658], [[174.215, -2.667, 25.078], [174.215, -2.667, 25.658]]],
  ['waste/boat.officers-wc.wc-1', [174.194, -2.76, 28.229], [173.966, -2.76, 25.329], [[174.194, -2.25, 28.239], [174.194, -2.25, 25.345], [173.966, -2.25, 25.34], [173.966, -2.76, 25.33]]],
  ['waste/boat.boat-water-closet-beside-unnumbered-port-staterooms.wc-1', [173.966, -2.76, 28.052], null, [[173.966, -2.25, 28.066], [174.194, -2.25, 28.061]]],
  ['waste/boat.boat-captain-bathroom.wc-3', [173.966, -2.99, 28.179], null, [[173.966, -2.4, 28.169], [173.966, -2.25, 28.066]]],
  ['waste/A.cabin-a-26.wash-4', [174.194, -2.53, 25.373], null, [[174.194, -2.25, 25.38]]],
  // Between the tray of B and the emergency cables that lie over it.
  ['waste/A.cabin-a-15.wash-4', [188.596, -4.6, 25.681], null, [[188.596, -4.6, 25.66], [191.339, -4.6, 25.605], [191.339, -3.9, 25.59], [191.339, -3.6, 25.533], [191.339, 1.61, 25.43]]],
  ['waste/A.a-fore-ladies-lavatory.wash-1', [174.194, -2.53, 25.371], null, [[174.194, -2.53, 25.386]]],
  // Clear of the feeder that comes down to the same box.
  ['el/fan/cable/reg-28', [201.9, 5.26, 19.489], [201.9, 5.32, 20.393], [[201.9, 5.26, 19.489], [202.1, 5.32, 19.489], [202.1, 5.32, 20.393]]],
  // Down to its motor abaft the trunk, not through it, and under the beam 111F.
  ['el/fan/cable/c-fore-2', [228.9, 2.26, 23.398], null, [[228.9, 2.26, 23.398], [228.9, 2.26, 22.177], [229.55, 2.26, 22.177], [229.55, 1.3, 22.177]]],
  // Under the carling of the crew's lift forward.
  ['salt/cold/soil-S103', [227.752, 5.394, 18.044], [227.752, -5.272, 18.044], [[227.752, 5.394, 18.044], [227.752, 2, 18.044], [227.752, 1.75, 18.005], [227.752, 1.1, 18.005], [227.752, .85, 18.044], [227.752, -5.272, 18.044]]],
  ['salt/cold/soil-S103', [227.752, 5.394, 18.284], [227.752, -5.272, 18.284], [[227.752, 5.394, 18.284], [227.752, 1.8, 18.284], [227.752, 1.8, 18.005], [227.752, 1.05, 18.005], [227.752, 1.05, 18.284], [227.752, -5.272, 18.284]]],
  ['salt/cold/to/E/e-firemen-water-closets/wc-3', [227.752, -3.68, 18.044], [227.752, -3.53, 18.194], [[227.752, -3.53, 18.044], [227.752, -3.53, 18.194]]],
  // Crossings of small pipes on one height: one of the two goes over, under or beside.
  ['fresh/cold/to/D/d-pantry1-port/sink-4', [99.087, 11.5, 16.167], [99.38, 11.5, 16.167], [[99.087, 11.5, 16.167], [99.087, 11.5, 16.225], [99.37, 11.5, 16.225], [99.37, 11.5, 16.45]]],
  ['fresh/cold/to/D/cabin-d-40/wash-2', [195.948, 3.04, 17.596], [198.3, 3.04, 17.651], [[195.948, 3.04, 17.655], [198.3, 3.04, 17.66]]],
  ['fresh/cold/to/B/b-restaurant-scullery/wash-2', [81.54, 11.4, 20.388], [82.525, 11.4, 20.388], [[81.54, 11.4, 20.388], [81.54, 11.45, 20.388], [82.525, 11.45, 20.388]]],
  ['fresh/hot/to/C/cabin-c-36/wash-4', [172.2, 11.124, 20.466], [172.2, 11.36, 20.463], [[172.2, 11.124, 20.466], [172.15, 11.124, 20.466], [172.15, 11.36, 20.463]]],
  ['fresh/cold/to/D/cabin-d-10/wash-3', [202.692, 11.292, 17.76], [200.9, 11.3, 17.714], [[202.384, 11.36, 17.752], [200.9, 11.36, 17.714]]],
  ['el/feeder/cable/G-s-1/1', [64.44, -4.98, 10.693], null, [[64.44, -4.98, 10.693], [64.44, -5.07, 10.693], [64.5, -5.07, 10.693]]],
  ['el/em/cable/A-J-H-s', [118.8, -3.94, 24.774], [113, -3.94, 24.774], [[113, -3.94, 24.757]]],
  ['el/heater/cable/boat-hall-2', [157.8, -6.74, 30.228], [157.94, -6.74, 28.049], [[157.8, -6.74, 30.228], [157.8, -6.8, 30.228], [157.94, -6.8, 30.228], [157.94, -6.8, 28.049]]],
  // It turned back on itself where it hands over to the main (which now begins here: SHIFTS).
  ['fresh/hot/down', [101.96, 8.109, 13.041], null, [[101.96, 8.109, 13.041], [101.96, 8.543, 13.041]]],
  // The heater's riser and the hot main to the tanks give way to each other: that main has the
  // stiffeners of K close before it and may step forward only between them (y -1.44 to -.76);
  // the cold main goes round behind (SHIFTS).
  ...[[-2, -.6], [-2.7, 8.109]].map(([a, b]) => ['fresh/hot/down', [102.21, a, 13.401], [102.21, b, 13.401], [[102.21, a, 13.401], [102.21, -1.44, 13.401], [102.27, -1.33, 13.401], [102.27, -1.27, 13.401], [102.21, -1.16, 13.401], [102.21, b, 13.401]]]),
  ['fresh/drink/down', [101.974, -2.7, 13.401], [101.974, 8.976, 13.401], [[101.974, -2.7, 13.401], [101.974, -1.6, 13.401], [101.922, -1.44, 13.401], [101.922, -1.16, 13.401], [101.974, -1, 13.401], [101.974, 8.976, 13.401]]],
  ...[102.1, 102].map(x => ['fresh/heater-out', [x, -1.3, 10.32], [x, -1.3, 17.285], [[102.076, -1.3, 10.32], [102.076, -1.3, 17.285]]]),
  // The drain of the galley urns comes down before the mains athwart, not through them.
  ['waste/tap/galley/p1-urns', [103.38, 0, 15.783], [103.38, -14.051, 15.489], [[103.38, 0, 15.791], [103, 0, 15.783], [103, -14.051, 15.489]]],
  // Into the straight part of the drain of the bain-marie, not into its bend.
  ['waste/plant/waste/machines', [87.5, 8.97, 16.3565], null, [[87.5, 8.6, 16.352], [87.15, 8.6, 16.3478], [87.15, 8.6, 16.095]]],
  ['waste/tap/galley/c-boiler5.2', [228.95, 5.4, 21.235], [229.2, 5.399, 21.23], [[228.95, 5.3, 21.58], [229.2, 5.3, 21.575], [229.2, 5.3, 21.232], [229.2, 5.399, 21.23]]],
  ['waste/E.e-wc-forward-ladies-2.wc-1', [173.051, -2.07, 13.783], null, [[173.051, -2.07, 13.808], [172.12, -2.07, 13.787]]],
  ['waste/tap/galley/p1-urns', [103, 0, 16.403], [103, 0, 15.783], [[103.385, 0, 16.403], [103.385, 0, 15.79], [103, 0, 15.783]]],
  // Drains under E past the sloping side of the fan trunk of room 5.
  ['waste/E.e-wc-forward-ladies-1.wc-1', [172.594, -2.53, 13.78], [172.594, 13.57, 13.452], [[172.594, -2.53, 13.78], [172.594, -2.07, 13.771], [172.12, -1.87, 13.76], [172.12, 2, 13.683], [172.594, 2.3, 13.675], [172.594, 13.57, 13.452]]],
  ['waste/E.e-wc-forward-ladies-1.wc-1', [172.12, -2.53, 13.79], [172.12, 13.57, 13.461], [[172.12, -2.53, 13.79], [172.12, 2, 13.697], [172.594, 2.3, 13.687], [172.594, 13.57, 13.461]]],
  ['waste/E.e-bath-forward-ladies-1.bath-1', [172.365, -.46, 13.743], null, [[172.12, -.46, 13.735]]],
  // The drain of the crew's closets on D goes under the mains of E, not through four of them.
  ['waste/D.d-crew-wc.wc-3', [227.915, 7.59, 17.867], [227.915, 7.59, 17.867], [[227.915, 4.72, 17.926], [227.915, 4.72, 17.69], [227.915, 7.59, 17.62]]],
  ['el/cable/emergency-dynamo-s', [73.4, -1.54, 17.079], [73.4, .06, 17.079], [[73.28, -1.54, 17.079], [73.28, .06, 17.079], [73.4, .06, 17.079]]],
  // The drain of the smoking-room lavatory goes under the tray of B and the cable beneath it,
  // not through them. The feeder G-L-K crosses over the tray of E, not through its cables.
  ['waste/A.a-smoking-room-lavatory.wc-4', [82.982, 0, 24.737], [82.982, -6.44, 24.605], [[82.982, 0, 24.737], [82.982, -3.2, 24.67], [82.982, -3.2, 24.34], [82.982, -6.44, 24.27]]],
  ['el/feeder/cable/G-L-K-s', [82.099, -7.45, 15.97], [82.1, -3.22, 15.961], [[82.099, -7.45, 15.97], [82.1, -7.4, 16.055], [82.1, -6.1, 16.055], [82.1, -5.85, 15.965], [82.1, -3.22, 15.961]]],
  ['el/feeder/cable/G-L-K-s', [82.1, -6.85, 16.055], [82.1, -6.6, 15.965], [[82.1, -6.1, 16.055], [82.1, -5.85, 15.965]]], // the tray lies farther inboard now, for the hand door in L
  // To the magnets of the doors K, L and M where these stand now (runs-links.mjs).
  ['signal/doors/cable/K', [103, -1.84, 4.633], null, [[103, -1.631, 4.633], [103, -1.631, 5.729], [102.413, -1.631, 5.729]]],
  ['signal/doors/cable/L', [80.8, -.24, 5.721], null, [[80.8, -.587, 5.721], [81.382, -.587, 5.729]]],
  ['signal/doors/cable/M', [65.4, -2.94, 4.874], null, [[65.4, -2.652, 4.874], [65.017, -2.652, 4.662]]],
  // Engine room, clear of the main engines and their crank gear (board #2986): the door cables go
  // clipped side by side under the knees of the guide galleries, inboard of the columns, and up or
  // down at the bulkheads K and L; in the turbine room over the thrust blocks and beside the
  // condensers. The feed of the instrument board takes the starboard gallery; the lamps of G cross
  // over the exhaust pipes, abaft the cylinder tops.
  ['signal/doors/cable/L', [97.6, .36, 5.418], [83.2, .26, 5.46], [[101.72, .36, 5.414], [101.72, 1.36, 5.414], [101.72, 1.36, 6.36], [81.55, 1.36, 6.36], [81.55, .26, 6.36], [81.55, .26, 5.469]]],
  ['signal/doors/cable/N', [102.5, 3.46, 5.414], [76.4, 3.36, 4.8955], [[102.5, 3.36, 5.414], [101.72, 3.36, 5.414], [101.72, 1.42, 5.414], [101.72, 1.42, 6.36], [81.55, 1.42, 6.36], [81.55, 3.64, 6.36], [81.55, 3.64, 5.47], [80.8, 3.64, 5.47], [80.5, 3.84, 5.47], [72.8, 3.84, 5.47], [72.8, 3.84, 5], [65.9, 3.84, 5], [65.4, 3.36, 4.964]]],
  ['signal/doors/cable/O', [102.4, 3.46, 5.414], [66.7, 3.26, 4.9506], [[102.4, 3.46, 5.474], [101.72, 3.46, 5.474], [101.72, 1.48, 5.474], [101.72, 1.48, 6.36], [81.55, 1.48, 6.36], [81.55, 3.56, 6.36], [81.55, 3.56, 5.41], [80.8, 3.56, 5.41], [80.5, 3.76, 5.41], [72.7, 3.76, 5.41], [72.7, 3.76, 4.94], [65.9, 3.76, 4.94], [65.4, 3.26, 4.96]]],
  ['signal/doors/cable/M', [100.6, -6.28, 4.6138], [65.5, -7.08, 4.8732], [[102.6, -6.28, 4.5], [101.72, -6.28, 4.5], [101.72, -6.28, 5.415], [101.72, -1.42, 5.415], [101.72, -1.42, 6.36], [81.55, -1.42, 6.36], [81.55, -4.75, 6.36], [81.55, -4.75, 4.92], [65.5, -4.75, 4.873]]],
  ['el/fixed/cable/engine-room-board', [65.1, -5.54, 8.2722], [99.3, .76, 4.8709], [[65.4, -5.54, 8.273], [65.4, -5.54, 5], [65.4, -5.1, 5], [81.61, -5.1, 5], [81.61, -5.1, 6.3], [81.61, -1.36, 6.3], [99.3, -1.36, 6.3], [99.3, .76, 6.3]]],
  ['el/feeder/cable/G-L-K-s', [81.5, -1.24, 15.489], [91.3, 7.96, 10.4821], [[81.62, -1.24, 15.489], [81.62, -1.24, 13.85], [81.62, 6.55, 13.85], [81.62, 6.55, 13.2], [81.62, 7.72, 13.2], [81.62, 7.72, 10.48], [81.62, 8.3, 10.48], [91.3, 8.3, 10.48]]],
  // The rises of the water beside the bed, the receivers of the low-pressure cylinders and their flanges (#2988, #2990).
  // At y -8.28 they stand outboard of the lane of the outboard gallery, y -7.30 to -8.20 (#3110), and go in above it.
  // runs-aux.mjs sets their beginnings afresh in every run, so each stands here twice: as the
  // generator ends it, and as this list has left it.
  ...[[95.9, -7.88, 12.2], [95.33, -7.88, 12.2]].map(b => ['fresh/drink/rise', [95.33, -7.9, 3.1], b, [[95.33, -8.28, 3.1], [95.33, -8.28, 10.6], [95.33, -7.88, 10.6], [95.33, -7.88, 12.2]]]),
  // Above z 8.95 the cold rise stands at y -7.60, 67 mm from the lower receiver (#3134).
  ...[-7.6, -7.55].map(y => ['fresh/cold/rise', [96.8, -7.6, 5.4], [102.114, y, 12.5707], [[95.6, -8.55, 5.4], [95.6, -8.28, 5.4], [95.6, -8.28, 8.95], [95.6, -7.6, 8.95], [95.6, -7.6, 12.5717], [102.114, -7.6, 12.5707]]]),
  // The delivery of the after air pump leaves its barrel on the inboard side: astern of it
  // stands the thrust block. Up before the block, and over it in one line with that of the other pump.
  ...[['port', 1], ['stbd', -1]].flatMap(([n, s]) => [
    [`fresh/airpump-out-${n}`, [73.98, 4.22 * s, 2.55], [74.5, 4.22 * s, 5.45], [[73.55, s > 0 ? 3.82 : -3.88, 2.48], [73.55, 3.34 * s, 2.48], [73.55, 3.34 * s, 5.45], [74.2, 3.34 * s, 5.45], [75.08, 4.22 * s, 5.45]]],
    [`fresh/airpump-lift-${n}`, [75.2, 4.22 * s, 5.45], null, [[75.36, 4.22 * s, 5.45]]],
    // .15 lower along the ship, so that it stands straight in the neck of its tee.
    [`fresh/airpump-lift-${n}`, [66.7, 4.22 * s, 4.99], null, [[66.7, 4.22 * s, 4.84], [75.36, 4.22 * s, 4.84], [75.36, 4.22 * s, 5.45]]]]),
  // Two cables of the watertight doors go under it, forward of oil/supply at x 75.5.
  ['signal/doors/cable/N', [72.8, 3.84, 5.47], [72.8, 3.84, 5], [[75.3, 3.84, 5.47], [75.3, 3.84, 5]]], ['signal/doors/cable/O', [72.7, 3.76, 5.41], [72.7, 3.76, 4.94], [[75.2, 3.76, 5.41], [75.2, 3.76, 4.94]]],
  ['salt/cold/rise', [92.2, -7.3, 5.55], [92.2, -7.7, 12.4], [[92.2, -8.28, 5.55], [92.2, -8.28, 8.95], [92.2, -7.7, 8.95], [92.2, -7.7, 12.4]]],
  ['salt/fire/rise', [87.2, -8.4, 3.08], [88.4, -7.75, 5.8], [[87.2, -8.28, 3.08], [87.2, -8.28, 5.8], [88.4, -8.28, 5.8], [88.4, -8.28, 8.95], [88.4, -7.75, 8.95]]],
  // Outer girder of E from G to F, moved to y 8.875 (board #2784): one drain comes down outboard
  // of it, the other goes over it to meet the first.
  ['waste/E.e-midship-stewards-wc-6.wc-1', [160.478, 8.97, 14.055], [161.164, 8.97, 13.578], [[160.478, 8.97, 14.055], [160.478, 8.97, 13.96], [160.478, 9.1, 13.83], [160.478, 9.1, 13.592], [161.164, 9.1, 13.578]]],
  // The outer girder of C and its pillars on D, moved to y 8.88 (#2840): the drains of the port
  // cabins go down outboard of them.
  ['waste/C.c-aft-port-outside-block-c98-through-c86-vicinity-observed-wc-2.wc-1', [77.953, 8.97, 19.676], [89.383, 8.97, 18.98], [[77.953, 8.97, 19.676], [77.953, 9.25, 19.67], [77.953, 9.25, 19.209], [89.383, 9.25, 18.975]]],
  ['waste/C.c-aft-port-outside-block-c98-through-c86-vicinity-observed-bath-2.bath-1', [76.581, 8.97, 19.684], null, [[76.581, 8.97, 19.684], [76.581, 9.25, 19.678], [76.581, 9.25, 19.24], [77.983, 9.25, 19.209]]],
  ['waste/vent/C.c-aft-port-outside-block-c98-through-c86-vicinity-observed-wc-2.wc-1', [78.182, 8.97, 19.202], [78.182, 9.2, 22.208], [[78.182, 9.25, 19.204], [78.182, 9.25, 22.208]]],
  ['waste/C.cabin-c-146.wash-3', [77.5963, 9.08, 19.4618], null, [[77.5963, 9.25, 19.459], [77.5963, 9.25, 19.2175]]],
  ['waste/floor-drain/S27C', [78.113, 8.97, 19.676], null, [[78.113, 8.97, 19.676], [78.05, 9.25, 19.665], [78.05, 9.25, 19.207]]],
  // Over the lifting rails of the engine room (steel.mjs, LIFT_RAILS), between rail and deck and between
  // two beams; the returns drop beyond the rail, so that they fall all the way to their main.
  ['steam/plant/steam/p1-casing-press-p', [100.6969, 6.3, 15.9363], [100.8469, 3.647, 15.9362], [[100.6969, 6.3, 15.9363], [100.6969, 5.7, 15.996], [100.6969, 3.647, 15.996], [100.8469, 3.647, 15.996]]],
  ['steam/plant/steam/producer-p', [93.9894, 6.3, 15.9455], [93.9894, 4.46, 15.9455], [[93.9894, 6.3, 15.9455], [93.9894, 5.7, 15.996], [93.9894, 4.46, 15.996]]],
  ['steam/plant/steam/bainmarie-1-p', [86.3854, 6.3, 15.9693], [86.5354, 3.6, 15.9687], [[86.3854, 6.3, 15.9693], [86.3854, 5.7, 15.996], [86.3854, 3.6, 15.996], [86.5354, 3.6, 15.996]]],
  ['steam/plant/steam/bainmarie-1-s', [86.69, -6.3, 15.9683], [86.69, -3.6, 15.9683], [[86.69, -6.3, 15.9683], [86.69, -5.7, 15.996], [86.69, -3.6, 15.996]]],
  ['steam/plant/return/bainmarie-1-p', [86.69, 3.6, 15.728], [86.69, 5.7, 15.728], [[86.69, 3.6, 16.02], [86.69, 5.48, 15.99], [86.69, 5.48, 15.735], [86.69, 5.7, 15.728]]],
  ['steam/plant/return/bainmarie-1-s', [86.41, -3.6, 15.7313], [86.41, -5.9, 15.7313], [[86.41, -3.6, 16.02], [86.41, -5.48, 15.99], [86.41, -5.48, 15.735], [86.41, -5.9, 15.7313]]],
  // Two feeds that only grazed it from below, where the block goes along.
  ['fresh/cold/to/D/d-galley/boilerPot-5', [94.638, -8.025, 15.61], [94.712, -2.59, 15.61], [[94.638, -8.025, 15.61], [94.669, -5.75, 15.61], [94.669, -5.75, 15.985], [94.684, -4.65, 15.985], [94.684, -4.65, 15.61], [94.712, -2.59, 15.61]]],
  ['fresh/cold/to/D/d-galley/boilerPot-6', [94.57, -8.025, 15.61], [94.57, -3.281, 15.61], [[94.57, -8.025, 15.61], [94.57, -5.75, 15.61], [94.57, -5.75, 15.985], [94.57, -4.65, 15.985], [94.57, -4.65, 15.61], [94.57, -3.281, 15.61]]],
  ['signal/phone/engine-room', [99.47, 7.025, 15.648], [99.47, .4, 15.648], [[99.47, 7.025, 15.648], [99.47, 5.65, 15.648], [99.47, 5.65, 15.985], [99.47, 4.75, 15.985], [99.47, 4.75, 15.648], [99.47, .4, 15.648]]],
  // Under the carling of the firemen's stair, which reaches to the beam abaft it.
  ['waste/D.d-crew-wc.wc-3', [227.915, -2.4, 18.075], [227.915, 4.72, 17.926], [[227.915, -2.4, 18.075], [227.915, -1.3, 18.052], [227.915, -1.1, 17.967], [227.915, 4.72, 17.85]]],
  // Over the duct D-fresh-835-38, then under the carling of the restaurant lift.
  ['waste/C.cabin-c-142.wash-2', [83.35, 5.06, 19.385], [83.35, 6.47, 19.18], [[83.35, 5.06, 19.385], [83.35, 5.45, 19.377], [83.35, 5.6, 19.21], [83.35, 6.47, 19.18]]],
  // Forward of the step ladder from the ash closet on F (#3518), not over it.
  ['waste/E.e-forward-stewards-wc-6.wc-1', [185.166, 9.89, 13.9881], [185.686, 13.57, 13.9012], [[185.686, 9.89, 13.9773], [185.686, 13.57, 13.9012]]],
  // Over the crown of the port fan of room 3 (#3478).
  ['waste/add.E.urinal-36', [136.704, 1.38, 13.524], [136.704, 8.864, 13.3709], [[136.704, 1.38, 13.644], [136.704, 8.864, 13.491]]],
  ['waste/add.E.wc-14',[160.707, 6.67, 13.79], null, [[160.707, 6.67, 13.875], [160.707, 9.1, 13.826], [160.707, 9.1, 13.588]]],
  // Straight down to its box, not past the head of the door at x 163.21.
  ['el/feeder/cable/stoke-fans-4', [163.5, -3.34, 13.453], null, [[163.5, -3.34, 13.412], [163.4, -3.24, 13.271], [163.4, -3.24, 12.908]]],
  // Over the girders of A, which end .02 over the foot of the beams, in the bay 31F to 32F.
  ['el/em/cable/boat-G-F-s', [158.8, -5.34, 25.121], [157.7, -6.44, 25.107], [[158.8, -4.8, 25.121], [157.9, -5.6, 25.12], [157.9, -5.95, 25.21], [157.7, -6.44, 25.21]]],
  ['el/feeder/cable/boat-G-F-s', [157.2, -6.54, 25.15], [157.2, -6.54, 25.15], [[157.2, -5.6, 25.15], [157.2, -5.9, 25.2], [157.2, -6.54, 25.2]]],
  ['el/feeder/cable/boat-G-F-p', [157.8, 5.96, 25.158], [157.5, 6.26, 25.154], [[157.8, 5.6, 25.158], [157.7, 5.9, 25.2], [157.5, 6.26, 25.2]]],
  // Over girder C/pi-0 between 59A and 58A.
  ['el/em/cable/D-p-aft', [76.3, 3.26, 19.296], [76.2, 3.36, 19.296], [[76.3, 2.6, 19.296], [76.3, 2.85, 19.36], [76.3, 3.28, 19.36], [76.2, 3.36, 19.3]]],
  // Over girder E/sri-1, between 6F and 7F.
  ['el/feeder/cable/stoke-fans-3', [136.6, -3.3, 13.38], [134.8, -0.74, 13.38], [[136.6, -3.6, 13.37], [134.8, -3.6, 13.37], [134.8, -3.25, 13.45], [134.8, -0.74, 13.45]]],
  // Down outboard of girder C/sai-0, not through it and back.
  ['el/feeder/cable-in-tray/D-N-M-s', [55.1, -3.14, 19.412], [55.1, -3.14, 19.412], []],
  ['el/feeder/cable/D-N-M-s', [55.1, -3.14, 19.412], [55.3, -3.34, 18.53], [[55.1004, -3.3672, 19.4129], [55.1, -3.3672, 18.64], [55.22, -3.34, 18.53]]],
  // The risers from F stand outboard of the outer girders (8.35 to 8.61) and of pillar 32A.
  ['fresh/hot/m3a', [102.21, 8.543, 13.041], [98.527, 8.543, 13.044], [[102.21, 8.543, 13.041], [101.9, 8.7, 13.041], [98.9, 8.7, 13.043], [98.5, 8.543, 13.044]]],
  ['fresh/hot/m3a', [76.178, 8.603, 13.123], [76.178, 8.603, 16.226], [[76.55, 8.603, 13.121], [76.3, 8.76, 13.123], [76.3, 8.76, 16.226]]],
  ['fresh/hot/m3a', [76.178, 4.204, 16.226], [76.178, 4.204, 15.866], [[76.3, 4.204, 16.226], [76.3, 4.204, 15.866]]],
  ['fresh/hot/wing-p', [100.862, 8.543, 13.041], [100.862, 8.543, 16.145], [[100.862, 8.7, 13.041], [100.862, 8.7, 16.145]]],
  ['fresh/hot/m3f', [102.695, 8.543, 13.04], [102.695, 8.543, 15.827], [[102.45, 8.543, 13.041], [102.695, 8.8, 13.04], [102.695, 8.8, 15.827]]],
  // The pillar 59A stands in the way of the waiters' hot water.
  ['fresh/hot/to/E/e-waiters-lavatory/wash-2', [75.56, 8.4, 14.03], [75.56, 8.4, 14.03], [[76.4, 8.36, 14.025], [75.56, 8.36, 14.03]]],
  // The steam for the pool under beam 47F.
  ['steam/pool-coil', [171.421, -9.5, 13.917], [172.422, -10.4, 13.917], [[171.421, -9.5, 13.76], [171.421, -10.4, 13.76], [172.422, -10.4, 13.76]]],
  // The telegraphs of the bridge go aft and inboard under beam 79F (foot 28.901).
  ['signal/telegraph/main-starboard', [201.44, -3.48, 28.92], [201.05, -3.48, 28.8], [[201.44, -3.48, 28.8], [201.05, -3.48, 28.8]]],
  ['signal/telegraph/main-port', [201.65, 3.38, 28.925], [201.35, 3.38, 28.808], [[201.65, 3.38, 28.808], [201.35, 3.38, 28.808]]],
  ['signal/telegraph/emergency-port', [201.61, 2.27, 28.924], [201.25, 2.27, 28.806], [[201.61, 2.27, 28.806], [201.25, 2.27, 28.806]]],
  ['signal/telegraph/emergency-starboard', [201.58, -2.44, 28.924], [201.15, -2.44, 28.803], [[201.58, -2.44, 28.803], [201.15, -2.44, 28.803]]],
  // The two steam risers of room 1 meet the slope of the main.
  ...['port', 'stbd'].map((n, i) => { const s = i ? -1 : 1; return [`steam/riser-${n}-1`, [104.418, 2.73 * s, 7.57], [104.5, 2.73 * s, 9.42], [[104.418, 2.73 * s, 7.57], [104.5, 2.73 * s, 7.75], [104.5, 2.7386 * s, 9.4078]]]; }),
  // Down to its box as it stands.
  ['el/em/cable/A-E-D-p', [193.055, 4.66, 27.965], [193.055, 4.66, 27.965], [[193, 4.66, 27.965]]],
  ['salt/hot/to/C/c-aft-service-core-bath-stacks-observed-bath-2/bath-1', [73.2, 3.24, 20.065], [73.2, 3.8, 20.065], [[73.3, 3.24, 20.065]]],
  // The fire main aft before the foot of frame 132A, and closed there behind its last branch:
  // farther on it came between the frames, for the side draws in.
  ['salt/fire/m5', [12, -6.98, 16.897], [12, -6.98, 16.897], [[12.3, -6.45, 16.889], [11.6, -6.45, 16.907]]],
  ['salt/fire/m5', [11.6, -6.45, 16.907], null, [[11.6, -6.45, 16.907]]],
  // Beside a door and not across its sill, eight doorways.
  ['fresh/hot/to/E/e-bath-forward-gentlemen-1/bath-1', [194.9, -1.9, 14.978], [193.7, -2.28, 14.95], [[194.9, -1.9, 14.978], [194.9, -2.28, 14.978], [193.7, -2.28, 14.95]]],
  ['fresh/cold/to/C/c-aft-gentlemen-s-lavatory/wash-1', [69.8, 0.5, 19.857], [69.8, 0.5, 20.457], [[71.9, 0.53, 19.843], [69.8, 0.53, 19.857], [69.8, 0.53, 20.457]]],
  ['fresh/cold/to/C/c-aft-ladies-lavatory/wash-2', [70.2, 0.5, 19.855], [69.8, -0.4, 20.457], [[70.2, 0.53, 19.8545], [70.2, 0.1, 19.855], [69.9, 0.1, 19.856], [69.9, 0.1, 20.457], [69.9, -0.4, 20.457], [69.8, -0.4, 20.457]]],
  ['fresh/cold/to/A/a-fore-bath-port-2/bath-1', [172.985, 0, 25.814], [171.3, 0, 25.784], [[172.985, -0.47, 25.814], [172.3, -0.47, 25.802], [172.3, 0, 25.802], [171.3, 0, 25.784]]],
  ['fresh/cold/to/A/a-fore-bath-port-2/bath-1', [171.3, -0.47, 25.784], [171.3, 0, 25.784], [[172.3, -0.47, 25.802], [172.3, 0, 25.802], [171.3, 0, 25.784]]],
  ['fresh/cold/to/F/f-aft-port-bath-recess/bath-1', [43.89, 4.79, 11.572], [43.9, 5.3, 11.572], [[43.33, 4.72, 11.579], [43.9, 5.3, 11.572]]],
  ['salt/hot/to/E/e-wc-forward-ladies-3/wc-1', [171.739, -0.8, 14.592], [172.6, -0.8, 14.607], [[171.739, -1.23, 14.592], [172.6, -1.23, 14.607], [172.6, -0.8, 14.607]]],
  ['fresh/cold/to/F/f-aft-port-bath-recess/wash-2', [43.9, 3.2, 11.572], [43.9, 4.8, 11.572], [[43.33, 3.2, 11.579], [43.33, 4.8, 11.579]]],
  ['salt/cold/to/B/b-aft-port-suite-cabin-block-observed-bath-1/bath-1', [100.824, 6.6, 22.548], [100.6, 6.6, 22.548], [[100.9, 6.75, 22.548], [100.9, 5.8, 22.548], [100.6, 5.8, 22.548]]],
  ['el/feeder/cable/F-E-D-s', [192.4, -6.24, 16.644], [192.4, -6.44, 13.844], [[192.86, -5.84, 16.644], [192.86, -6.24, 16.644], [192.86, -6.24, 13.944], [192.76, -6.44, 13.844]]],
  // What comes in to a drain that was moved.
  ['waste/D.cabin-d-19.wash-3', [192.482, -3.45, 17.046], [192.482, -3.22, 16.877], [[192.482, -2.93, 17.03], [192.482, -2.7, 16.82]]],
  ['waste/D.cabin-d-43.wash-2', [190.653, -3.22, 16.971], [191.796, -2.954, 16.942], [[190.653, -3.22, 16.952], [191.83, -3.195, 16.928], [191.796, -2.955, 16.92]]],
  // The taps of the swimming bath outboard of girder F/so-5 (to -7.90) and under it, foot 10.849.
  ['waste/F.pool-taps', [183.54, -7.87, 12], null, [[183.54, -7.87, 12], [183.54, -7.87, 11.7], [183.54, -8, 11.45], [183.54, -8, 10.8], [182.56, -8, 10.78], [182.56, 'side', 10.66]]],
  // Over girder E/sr-1.
  ['waste/add.E.wc-8', [137.39, -0.23, 13.517], [137.39, -9.75, 13.407], [[137.39, -0.23, 13.541], [137.39, -9.42, 13.494], [137.39, -9.75, 13.407]]],
  // Drains. Six beams of A over one washstand row, one of C over another, two of E over the closets of the seamen.
  ['waste/A.cabin-a-23.wash-4', [181.281, -4.6, 25.523], [175.76, -2.53, 25.32], [[181.281, -4.6, 25.475], [175.79, -4.6, 25.36], [175.79, -2.76, 25.32], [175.794, -2.53, 25.27]]],
  ['waste/C.cabin-c-11.wash-4', [200.033, -11.5, 20.37], [196.24, -9.2, 20.22], [[200.033, -11.5, 20.342], [198.54, -11.5, 20.31], [198.54, -9.2, 20.262], [196.24, -9.2, 20.212]]],
  ['waste/E.e-seamen-water-closets.wc-1', [225.648, 5.98, 15.322], [223.6, 7.9, 15.24], [[225.648, 5.98, 15.17], [225.648, 7.9, 15.115], [223.6, 7.9, 15.07]]],
  ['waste/E.e-seamen-wash-place.wash-1', [225.648, 5.75, 15.214], [225.648, 5.75, 15.214], [[225.648, 5.98, 15.19]]],
  // Before the foot of frame 132A, whose inner edge stands at 7.22 there, and into the next one.
  ...[1, -1].flatMap(s => { const k = s > 0 ? 'p' : 's'; return [[`waste/D.d3-${k}-wc.wc-1`, [11.545, 6.67 * s, 17.259], [13.868, 7.33 * s, 17.006], [[11.545, 6.67 * s, 17.112], [13.831, 6.67 * s, 17.06]]], [`waste/D.d3-${k}-wc.wc-2`, [13.831, 6.44 * s, 17.198], [13.831, 6.44 * s, 17.198], [[13.831, 6.44 * s, 17.066]]],
    [`waste/D.d3-${k}-bath.bath-1`, [11.926, 7.13 * s, 17.199], [11.926, 7.36 * s, 17.046], [[11.926, 6.67 * s, 17.103]]], [`waste/D.d3-${k}-lav.wash-3`, [11.354, 7.36 * s, 17.111], [11.58, 7.33 * s, 17.062], [[11.545, 6.67 * s, 17.112]]]]; }),
  // Beside the ring of the trunk to stokehold fans 6, under the carling of that to 4.
  ['waste/D.d-fore-gents-0.wc-1', [191.796, -2.99, 17.081], [194.082, 2.53, 16.726], [[191.796, -2.955, 17.2], [191.796, -2.955, 16.84], [191.796, -2.7, 16.834], [194.082, -2.7, 16.788], [194.082, 2.53, 16.68]]],
  // Under the girders of E by the closets of the ladies, not between them.
  ['waste/E.e-wc-forward-ladies-6.wc-1', [173.048, 2.07, 13.79], [172.82, 13.57, 13.45], [[173.048, 2.07, 13.715], [172.82, 2.07, 13.7], [172.82, 13.34, 13.47], [172.82, 13.57, 13.42]]],
  ['waste/C.c-starboard-outside-wardrobe-bath-modules-observed-wc-4.wc-1', [153.391, -2.76, 16.5], [153.391, -13.57, 16.279], [[153.391, -2.76, 16.47], [153.391, -13.57, 16.25]]],
  // Round the coal shoots in the bay next to them, and to the side there.
  ['waste/E.e-forward-stewards-wc-5.wc-1', [184.481, 13.49, 14.009], [184.938, 13.856, 13.989], [[184.481, 13.49, 14.009], [184.481, 'side', 13.999]]],
  ['waste/E.e-midship-stewards-lavatory-forward-group.wash-1', [155.906, 13.8, 13.626], [155.906, 14.051, 13.616], [[155.906, 13, 13.58], [155.2, 13, 13.565], [155.2, 'side', 13.54]]],
  ['waste/B.b-private-promenade-suites-observed-wc-1.wc-1', [164.128, 13.57, 16.39], [164.36, 14.051, 13.83], [[164.128, 13.57, 15.95], [163.2, 13.57, 15.93], [163.2, 13.57, 13.84], [163.2, 'side', 13.83]]],
  ['waste/A.a-fore-gents-lavatory.wc-4', [194.082, 8.105, 13.959], [194.881, 13.247, 13.835], [[194.082, 8.105, 13.879], [194.082, 12.014, 13.797], [194.881, 12.014, 13.781], [194.881, 13.247, 13.755]]],
  ['waste/E.e-wc-forward-gentlemen-2.wc-1', [194.311, 12.88, 14.162], [194.539, 13.311, 14.147], [[194.311, 11, 14.2], [193.625, 11, 14.186], [193.625, 'side', 14.14]]],
  ['waste/E.e-wc-forward-gentlemen-4.wc-1', [193.625, 12.99, 14.183], [194.344, 12.847, 14.162], [[193.625, 11, 14.186]]],
  // Before the frames 1A and 1F, then to the opening of the photographs.
  ['waste/C.cabin-c-67.wash-3', [128.702, -13.8, 15], [129.6, -13.8, 14.97], [[128.702, -13.8, 15.25], [128.702, -13.66, 15], [129.6, -13.66, 14.98]]],
  // Water for the baths at the side of C comes up before the frames, not in them.
  ['salt/cold/to/C/c-aft-starboard-outside-block-c91-through-c79-vicinity-observed-wc-6/wc-1', [98.02, -13.7, 19.81], [98, -13.6, 19.81], [[98.02, -13.6, 19.81]]],
  ['salt/cold/to/C/c-starboard-outside-wardrobe-bath-modules-observed-bath-1/bath-1', [111.68, -13.5, 19.81], [111.6, -13.69, 20.189], [[111.6, -13.5, 19.81], [111.6, -13.69, 19.81], [111.6, -13.69, 20.189]]],
  // --- Second look: clear of the steel these lay in another run.
  // The mains dip beside their neighbour at the stiffeners 4.55 of M (over the head of its
  // door, 15.819), N and O, and 5.31 of B.
  ['salt/hot/m3a', [65.025, 4.476, 15.943], [61.184, 4.476, 15.974], [[65.025, 4.476, 15.943], [64.5, 4.476, 15.947], [64.35, 4.415, 16.052], [63.55, 4.415, 16.056], [63.3,4.476, 15.956], [61.184, 4.476, 15.974]]],
  ['salt/hot/m3a', [45.82, 4.476, 16.132], [41.978, 4.476, 16.182], [[45.82, 4.476, 16.132], [45.4, 4.476, 16.137], [45.1, 4.402, 16.23], [44.4, 4.402, 16.238], [44.15,4.476, 16.151], [41.978, 4.476, 16.182]]],
  ['salt/hot/m3a', [30.455, 4.476, 16.411], [26.614, 4.476, 16.506], [[30.455, 4.476, 16.411], [28.75, 4.476, 16.453], [28.5, 4.402, 16.364], [28.08, 4.402, 16.374], [27.83, 4.476, 16.476], [26.614, 4.476, 16.506]]],
  ['fresh/hot/m1', [228.033, 5.243, 17.816], [231.786, 5.243, 17.989], [[228.033, 5.243, 17.816], [228.72, 5.243, 17.848], [228.86, 5.17, 17.759], [229.1, 5.17, 17.77], [229.3, 5.243, 17.874], [231.786, 5.243, 17.989]]],
  // The hot fresh water of F inboard of pillar 32A, not in the salt water outboard of it.
  ['fresh/hot/m3a', [102.21, 8.543, 13.041], [98.5, 8.543, 13.044], [[102.21, 8.543, 13.041], [101.35, 8.543, 13.041], [101.05, 8.3, 13.041], [98.9, 8.3, 13.043], [98.5, 8.543, 13.044]]],
  ['fresh/hot/wing-p', [100.862, 8.7, 13.041], [100.862, 8.7, 16.145], [[100.862, 8.3, 13.041], [100.862, 8.2, 13.041], [100.862, 8.2, 13.75], [100.862, 8.543, 13.75], [100.862, 8.543, 16.145]]],
  ['fresh/hot/m3f', [102.21, 8.543, 13.041], [102.695, 8.159, 16.143], [[102.21, 8.543, 13.041], [102.5, 8.543, 13.04], [102.695, 8.28, 13.04], [102.695, 8.28, 16.143]]],
  ['fresh/hot/m3a', [76.55, 8.603, 13.121], [76.3, 8.76, 16.226], [[76.75, 8.603, 13.12], [76.6, 8.603, 13.02], [76.24, 8.665, 13.02], [76.24, 8.665, 16.226]]],
  ['fresh/hot/m3a', [76.3, 4.204, 16.226], [76.3, 4.204, 15.866], [[76.24, 4.204, 16.226], [76.24, 4.204, 15.866]]],
  ['salt/hot/soil-S27', [75.981, 4.476, 15.869], [75.981, 8.779, 20.048], [[75.77, 4.476, 15.869], [75.77, 4.476, 16.228], [75.77, 8.779, 16.228], [75.77, 8.779, 20.048], [75.981, 8.779, 20.048]]],
  // Sea chest 6 forward of frame 63F, then back to where it passed the bilge main.
  ['salt/sea-6', [186.829, 8.6, 1.92], [186.829, 0.3, 1.92], [[186.429, 8.6, 1.92], [186.429, 0.3, 1.92]]],
  // Steam for the galley forward of the stokehold duct, not through it.
  ['steam/galley-third', [108.424, -5.89, 10.49], [108.424, -9.8, 10.49], [[108.424, -5.89, 10.49], [109.6, -5.89, 10.49], [109.6, -9.8, 10.49]]],
  // Under tray and duct.
  ['el/em/cable/F-E-D-p', [191.4, 4.43, 16.774], [191.4, 2.96, 16.879], [[191.4, 4.43, 16.63], [191.4, 2.96, 16.63]]],
  ['fresh/cold/to/E/e-waiters-lavatory/wash-2', [77.4, 8.76, 13.866], [75.5, 8.76, 14.477], [[77.4, 8.58, 13.866], [75.5, 8.58, 13.877], [75.5, 8.58, 14.477]]],
  ['el/feeder/cable/D-J-H-s', [122.8, -3.44, 19.204], [121, -3.54, 19.196], [[122.8, -3.44, 19.204], [122.6, -3.24, 19.203], [121.1, -3.24, 19.197], [120.9, -3.54, 19.196]]],
  ['fresh/cold/to/C/c-forward-ladies-lavatory/wash-2', [176.4, -2.9, 20.388], [176.4, -2.8, 20.988], [[174.12, -2.8, 20.347], [176.4, -2.8, 20.388], [176.4, -2.8, 20.988]]],
  ['fresh/hot/galley-14', [73.329, 4.204, 15.883], [73.329, 3.2, 16.243], [[73.4, 4.204, 15.883], [73.4, 4.204, 16.243], [73.4, 3.2, 16.243], [73.329, 3.2, 16.4]]],
  ['signal/telegraph/emergency-port', [201.61, 2.27, 28.806], [201.25, 0.05, 28.696], [[201.61, 2.27, 28.735], [201.25, 2.27, 28.735], [201.25, 0.05, 28.696]]],
  ['fresh/cold/to/C/c-aft-ladies-lavatory/wash-2', [70.2, 0.1, 19.855], [69.8, -0.4, 20.457], [[70.2, 0.1, 19.855], [69.8, 0.1, 19.857], [69.8, 0.1, 20.457], [69.8, -0.4, 20.457]]],
  ['fresh/hot/to/D/d3-p-bath/bath-1', [11.537, 1.8, 17.809], [11.8, 1.8, 17.802], [[11.8, 2.073, 17.802]]],
  ['signal/helm-indicator', [46.75, 3.47, 15.973], [46.148, 2.52, 15.99], [[46.75, 3.47, 15.973], [46.25, 2.52, 15.985]]],
  // Two washstands on one branch.
  ['fresh/cold/to/C/c-aft-ladies-lavatory/wash-2', [70.2, 0.53, 19.855], null, [[69.8, 0, 20.457], [69.8, -0.4, 20.457]]],
  // Between the hot fresh water and beam 82A, over the duct aft.
  ['salt/hot/soil-S17/low', [54.908, 4.476, 16.035], [54.908, 0.532, 11.681], [[54.739, 4.476, 16.035], [54.739, 4.476, 16.396], [54.739, 0.532, 16.396], [54.739, 0.532, 11.681]]],
  // Clear of pillar 59A of C.
  ['salt/hot/soil-S27', [75.77, 8.779, 20.048], null, [[75.77, 8.779, 19.8], [75.77, 8.72, 19.9], [75.77, 8.72, 20.048]]],
  ['salt/hot/soil-S27', [75.981, 8.779, 20.048], null, []],
  ['salt/hot/to/C/c-aft-port-outside-block-c98-through-c86-vicinity-observed-bath-2/bath-1', [75.981, 8.779, 20.048], [76.22, 9.04, 20.046], [[75.77, 8.72, 20.048], [76.05, 8.72, 20.048], [76.05, 9.04, 20.048], [76.22, 9.04, 20.046]]],
  // Over girder D/po-1 it stands outboard of it.
  ['fresh/hot/wing-p', [100.862, 8.543, 13.75], [100.862, 8.543, 16.145], [[100.862, 8.7, 13.75], [100.862, 8.7, 16.145]]],
  ['el/em/cable/F-E-D-p', [191.4, 4.43, 16.59], [191.4, 2.96, 16.59], [[191.4, 4.43, 16.55], [191.4, 2.96, 16.55]]],
  // Under the tray (16.57) and the lines to the engines (16.53).
  ['el/em/cable/F-E-D-p', [191.4, 4.43, 16.55], [191.4, 2.96, 16.55], [[191.4, 4.43, 16.505], [191.4, 2.96, 16.505]]],
  ['el/em/cable/F-E-D-p', [191.4, 4.43, 16.63], [191.4, 2.96, 16.63], [[191.4, 4.43, 16.505], [191.4, 2.96, 16.505]]],
  ['el/feeder/cable/D-J-H-s', [121.1, -3.24, 19.197], [120.6, -3.34, 18.314], [[120.8, -3.24, 19.195], [120.6, -3.24, 19.094], [120.6, -3.24, 18.314], [120.6, -3.34, 18.314]]],
  ['el/em/cable/C-P-O-p', [18.8, 4.44, 22.162], null, [[18.8, 4.44, 22.25], [18.8, 4.56, 22.162]]],
  // Beside the suction from the fresh-water tanks aft.
  ['bilge/suction/flat-n-port', [38.5, -2.068, 5.796], [38.5, -2.068, 2.109], [[38.5, -2.045, 5.796], [38.5, -2.045, 2.109]]],
  // Before beam 73F of F.
  ['el/fan/cable/stoke-6/p', [195.63, -0.44, 11.707], [195.63, -0.44, 11.764], [[195.55, -0.44, 11.707], [195.6, -0.2, 11.764]]],
  // Forward of the duct of its fan, not under its mouth.
  ['el/fan/cable/roof-48b', [78.1, -2.7, 27.696], [78.1, -3.63, 27.886], [[78.42, -2.7, 27.696], [78.42, -2.84, 27.886], [78.42, -3.63, 27.886], [78.1, -3.63, 27.886]]],
  // Over the trays and girder D/so-2 (16.356), not through them.
  ['waste/C.c-starboard-outside-wardrobe-bath-modules-observed-wc-4.wc-1', [153.36, -2.76, 16.47], [153.36, -13.57, 16.037], [[153.36, -2.76, 16.51], [153.36, -8.75, 16.435], [153.36, -13.57, 16.037]]],
  ['el/fan/cable/roof-7', [191.265, -3.68, 28.699], [191.265, -3.68, 28.412], [[191.265, -3.4, 28.699], [191.265, -3.4, 28.412], [191.265, -3.68, 28.412]]],
  // The steam risers of room 1 step forward over the neck of their tee, which ends at 7.91.
  ...['port', 'stbd'].map((s, i) => [`steam/riser-${s}-1`, [104.418, i ? -2.73 : 2.73, 7.57], [104.5, i ? -2.73 : 2.73, 7.75], [[104.418, i ? -2.73 : 2.73, 7.57], [104.418, i ? -2.73 : 2.73, 7.91], [104.5, i ? -2.73 : 2.73, 8.08]]]),
  ['waste/D.d3-s-bath.bath-1', [11.164, -7.351, 17.103], [11.58, -7.33, 17.062], [[11.164, -6.67, 17.125], [11.545, -6.67, 17.112]]],
];

// [thing or run, axis, from, to]: every point of it at `from` goes to `to`, and with it the
// first points of what starts on it there. `after`: only at x beyond it; `top`, `over`: only
// below or above that height.
const SHIFTS = [
  // A vent clear of the floor drain beside it.
  ['waste/vent/B.b-private-promenade-suites-observed-wc-2.wc-1', 0, 146.762, 146.802],
  // The cables of the watertight doors lay in one another, and to port in the pipes to the
  // check valves (y to 3.20), which were set after them. They are clipped side by side, a
  // finger's breadth from middle to middle.
  ...[['J', 3.215], ['L', 3.24], ['N', 3.265], ['O', 3.29]].flatMap(([n, y]) => [3.16, 3.26].map(was => [`signal/doors/cable/${n}`, 1, was, y, {after: 140.2}])),
  ...[['L', 3.835], ['O', 3.885]].map(([n, y]) => [`signal/doors/cable/${n}`, 1, 3.86, y]), ...[['L', 4.135], ['O', 4.185]].map(([n, y]) => [`signal/doors/cable/${n}`, 1, 4.16, y]), ['signal/doors/cable/L', 1, 3.36, 3.335],
  ['signal/doors/cable/O', 0, 179.25, 179.175], ['signal/doors/cable/O', 0, 179.3, 179.325], ['signal/doors/cable/O', 0, 140.1, 140.125], ['signal/doors/cable/O', 0, 81.55, 81.58],
  // J over, O under the two that lie level between them where all four go aside in room 2.
  ...[[4.787, 4.837], [4.75, 4.8], [4.739, 4.789]].map(([z, to]) => ['signal/doors/cable/J', 2, z, to, {after: 111.95}]), ...[[4.756, 4.706], [4.744, 4.694], [4.743, 4.693]].map(([z, to]) => ['signal/doors/cable/O', 2, z, to, {after: 113.7}]),
  // H and K lay in one line from the wheelhouse to x 134; between them the stiffener 6.07 of F.
  ['signal/doors/cable/K', 0, 179.8, 179.825], ['signal/doors/cable/K', 0, 177.7, 177.735], ...[-3.14, -5.24, -5.44, -6.06, -5.86, -5.76].map(y => ['signal/doors/cable/K', 1, y, y - .025, {after: 134.55}]), ['signal/doors/cable/H', 1, -5.96, -5.933], ['signal/doors/cable/K', 1, -5.96, -5.958],
  // The mains athwart before bulkhead K stood in the plates and shafts of its two hand doors.
  ['fresh/cold/m3f', 0, 102.518, 102.76], ['fresh/hot/m3f', 0, 102.695, 102.87], ['salt/cold/m3f', 0, 102.884, 103], ['salt/hot/m3f', 0, 103.02, 103.13], ['fresh/drink/m3f', 0, 103.12, 103.21],
  ['el/feeder/cable-in-tray/fans-C-fore', 0, 229.1, 230.6], ['el/feeder/cable-in-tray/D-K-J-p', 0, 106.6, 106.2],
  ['fresh/hot/m3a', 0, 102.21, 101.96],
  // Side by side where they met.
  ['salt/cold/to/add/C/urinal-31', 1, 2.6, 2.65],
  ...['cold', 'hot'].map(k => [`fresh/${k}/to/E/e-Men-starboard-3/wc-1`, 1, -7.4, -7.46]),
  ...['a', 'b', 'c'].map(k => [`el/dynamo/cable/1-out-${k}`, 2, 5.834, 5.7]), ['steam/el-main-stbd', 0, 66.2, 66.24],
  // The cable of the fan on the steering-gear flat comes down on the side away from the steam pipe.
  ['el/fan/cable/reg-49', 1, 3.9, 4.6], ...[104.706, 104.726].map(x => ['el/fan/cable/stoke-1/s', 0, x, 104.75]),
  ...['el/feeder/cable/A-p-1/3', 'el/lead/cable/A-p'].map(id => [id, 1, 3.96, 3.91]),
  // The steam to the steering gear a little lower under the drain of the third-class lavatory.
  ['steam/steering', 2, 17.065, 17.02], ['steam/steering', 2, 17.091, 17.046],
  ['steam/steering', 0, 7.42, 7.35], ['steam/steering', 2, 20.12, 19.95],
  // Drains under E clear of the sloping sides of the fan trunks of rooms 2 and 3.
  ...[124.13, 124.3].map(x => ['waste/E.e-wc-ladies-2.wc-1', 0, x, 124.17]), ...[137.39, 137.26].map(x => ['waste/add.E.wc-7', 0, x, 137.33]),
  ['waste/tap/galley/p1-urns/trap', 0, 103, 103.385, {top: 16.5}], ...[101.896, 101.815].map(x => ['fresh/cold/down', 0, x, 101.86]), ['fresh/drink/m3f', 0, 103.225, 103.21],
  // Outboard of the trunk stoke-2, whose breadth its openings on D and E give. The sources
  // show the course of this pipe only as a pattern.
  ['steam/waste-2', 1, 1.35, 1.97],
  // The mouth of the after air pump of each side, now inboard on its barrel (PIECES).
  ...[['port', 1], ['stbd', -1]].flatMap(([n, s]) => [[1, 4.22 * s, s > 0 ? 3.82 : -3.88], [2, 2.55, 2.48], [0, 73.98, 73.55]].map(v => [`fresh/airpump-${n}-2`, ...v, {after: 73.9}])),
  // Beside the beams 68F, 70F: 191.110 to .199 and 192.939 to 193.028.
  ['el/em/cable/master-clocks', 0, 191.2, 191.225], ['el/feeder/cable/master-clocks', 0, 191.2, 191.225], ['el/feeder/cable/boat-E-D-p', 0, 191.2, 191.225], ['el/em/cable/A-E-D-p', 0, 193, 193.055, {top: 27.9}],
  // The hot salt water aft and the hot fresh water forward keep their lines, and dip at the
  // stiffeners (PIECES): moved over their whole length they lay in the pipes beside them.
  ['salt/hot/m3a', 1, 4.4, 4.476], ['fresh/hot/m1', 1, 5.15, 5.243, {after: 226}],
  // Between the cold salt water and the drinking water.
  ['salt/hot/m3f', 0, 103.08, 103.02],
  // Over the duct aft on E, and before the carling of stokehold fan 4.
['salt/hot/soil-S17/low', 2, 16.275, 16.3],
  ['waste/C.c-starboard-outside-wardrobe-bath-modules-observed-wc-4.wc-1', 0, 153.391, 153.36],
  // Risers beside the beams 29A, 62A, 59A, 46A, 132A, 38A.
  ['fresh/drink/m3f', 0, 103.243, 103.12], ['salt/hot/soil-S23', 0, 73.063, 73.3], ['salt/hot/soil-S23', 0, 73.22, 73.3], ['salt/hot/soil-S32', 0, 87.675, 87.84], ['salt/hot/soil-S04', 0, 11.627, 11.56], ['fresh/hot/wash-W25', 0, 95.007, 95.147],
  // Inboard of girder C/si-1.
  ['salt/hot/soil-S85', 1, -3.067, -2.9], ['fresh/hot/soil-S85', 1, -3.067, -2.9],
  // The rod of the after wheel comes down behind beam 140A of B, not in it.
  ['signal/after-wheel/rod-1', 0, 6.25, 6.32], ['signal/after-wheel/bevel-1', 0, 6.25, 6.32], ['signal/after-wheel/rod-2', 0, 6.25, 6.32], ['signal/after-wheel/bevel-2', 0, 6.25, 6.32],
  // The lines to the after bridge cross over abaft the door of a second-class lavatory, x 46.65.
  ...['signal/telegraph/docking', 'signal/telegraph/steering', 'signal/telemotor-pipe/a', 'signal/telemotor-pipe/b', 'signal/phone/poop', 'signal/helm-indicator'].flatMap(id => [[id, 0, 46.6, 46.25], [id, 0, 47.6, 46.75]]), // and forward of the next, x 45.4 to 46.05
  // The rod of the hand door in bulkhead F, inboard of the girder under E.
  ['door/F-F-stbd-rod', 1, -2.892, -2.82], ['door/F-F-stbd-plate', 1, -2.892, -2.82], ['door/F-F-stbd', 1, -2.892, -2.82],
  // Between the beam 68F and the waste of the second officer's washstand.
  ['el/fan/cable/roof-7', 0, 191.459, 191.265],
  // The two steam risers of room 1 forward of the strong beam 28A (to 104.344).
  ['steam/riser-port-1', 0, 104.418, 104.5, {over: 8}], ['steam/riser-stbd-1', 0, 104.418, 104.5, {over: 8}],
  // The taps of two baths stood in the frames 20A and 19F: they stand before them.
  ...['fresh/tap/C/', 'C/', 'fresh/cold/to/C/', 'salt/cold/to/C/', 'fresh/hot/to/C/', 'salt/hot/to/C/'].flatMap(s => [[-13.881, -13.69], [-13.879, -13.69], [-13.875, -13.69], [-13.86, -13.64], [-13.8, -13.59]].map(([y, to]) => [s + 'c-starboard-outside-wardrobe-bath-modules-observed-bath-1/bath-1', 1, y, to])),
  // Those of the next bath were pressed together against the side: .06 apart again.
  ...['fresh/tap/C/', 'C/', 'fresh/hot/to/C/', 'salt/hot/to/C/'].flatMap(s => [[-13.86, -13.81], [-13.8, -13.75]].map(([y, to]) => [s + 'c-starboard-outside-wardrobe-bath-modules-observed-bath-2/bath-1', 1, y, to])),
  ['fresh/tap/C/c-starboard-outside-wardrobe-bath-modules-observed-bath-4/bath-1', 1, -13.8, -13.66], ['C/c-starboard-outside-wardrobe-bath-modules-observed-bath-4/bath-1', 1, -13.8, -13.66], ...['fresh/cold', 'salt/cold', 'fresh/hot', 'salt/hot'].map(s => [`${s}/to/C/c-starboard-outside-wardrobe-bath-modules-observed-bath-4/bath-1`, 1, -13.8, -13.66]),
];

// Over the frame of a hand door and past its shaft: H1598 (Olympic, E, bulkhead K) has the pipes
// 2.27 to 2.37 over the deck there, above plate and guides. The runs of one bundle go up and
// aside together before the bulkhead and come back behind it.
// [door, how far aside (y), how far up, runs]
const SIGNALS = ['signal/telemotor-pipe/a', 'signal/telemotor-pipe/b', 'signal/helm-indicator', 'signal/phone/poop', 'signal/telegraph/steering', 'signal/telegraph/docking'], WASH = ['fresh/cold/m3a', 'fresh/hot/m3a', 'salt/cold/m3a', 'fresh/drink/m3a']; // salt/hot/m3a: PIECES, it has a stiffener to pass as well
const OVER = [
  ['E-O', 0, .245, SIGNALS], ['E-N-port', 0, .24, SIGNALS], ['E-N-port', 0, .18, WASH],
  ['E-M-port', -.22, .332, SIGNALS], ['E-M-port', 0, .15, WASH], ['E-M-port', -.275, .06, ['el/em/cable/E-p-aft']],
  ['E-L-port', -.09, 0, SIGNALS],
  ['E-K-port', -.16, .327, [...SIGNALS, 'signal/telegraph/main-port', 'signal/telegraph/emergency-starboard', 'signal/telegraph/emergency-port', 'signal/phone/engine-room', 'signal/stokehold/main']],
  ['E-K-port', -.12, .237, ['signal/telegraph/main-starboard']], // beside the stiffener y 6.755 to 6.831
  ['E-N-stbd', 0, .075, ['el/tray/cable/E-s-aft']], ['E-N-stbd', 0, .06, ['el/em/cable/E-p-aft']],
  ['E-M-stbd', .16, .08, ['salt/fire/m5']], ['E-L-stbd', 0, .08, ['salt/fire/m5']],
  // The tray, .40 broad, goes between the stiffeners y 6.07 and 6.83, inboard of the shaft.
  ['E-L-stbd', .79, 0, ['el/tray/cable/E-s-fore']], ['E-L-stbd', 0, .20, ['el/em/cable/E-s-fore']],
  ['E-K-stbd', .79, 0, ['el/tray/cable/E-s-fore']], ['E-K-stbd', .10, .20, ['el/em/cable/E-s-fore']], ['E-K-stbd', .40, 0, ['steam/galley-s-fwd']], // inboard of stiffener 6.07, for the tray
  ['E-K-stbd', 0, .14, [/* 2.28 over the deck: H1598, this very place */ 'salt/fire/m4', 'fresh/cold/main-s', 'fresh/cold/wing-s', 'fresh/hot/main-s', 'salt/cold/wing-s', 'salt/hot/main-s', 'fresh/drink/wing-s']],
];
const RAMP = .5;
function overDoor(e, s, dy, dz) {
  const a = s.x - (s.face > 0 ? .20 : .42), b = s.x + (s.face > 0 ? .42 : .20), P = e.path;
  for (let i = 1; i < P.length; i++) {
    const [p, q] = [P[i - 1], P[i]]; if (p[0] > s.x === q[0] > s.x || Math.abs((p[1] + q[1]) / 2 - s.y) > 2.5 || p[2] < s.z + 1.5 || p[2] > s.deck) continue;
    const dir = q[0] > p[0] ? 1 : -1; let i0 = i - 1, i1 = i; const lo = dir > 0 ? a - RAMP : b + RAMP, hi = dir > 0 ? b + RAMP : a - RAMP, before = v => (v - lo) * dir < 0, past = v => (v - hi) * dir > 0;
    if (P.some(v => Math.abs(v[0] - a) < .002 || Math.abs(v[0] - b) < .002)) return; // it was done
    while (i0 > 0 && !before(P[i0][0]) && Math.abs(P[i0 - 1][1] - P[i0][1]) < .02 && (P[i0][0] - P[i0 - 1][0]) * dir > 0) i0--; while (i1 < P.length - 1 && !past(P[i1][0]) && Math.abs(P[i1 + 1][1] - P[i1][1]) < .02 && (P[i1 + 1][0] - P[i1][0]) * dir > 0) i1++;
    const at = x => { let k = i0 + 1; while (k < i1 && (P[k][0] - x) * dir < 0) k++; const [m, n] = [P[k - 1], P[k]], t = Math.max(0, Math.min(1, (x - m[0]) / (n[0] - m[0]))); return m.map((v, c) => c ? v + (n[c] - v) * t : x); }, up = x => { const v = at(x); return [x, v[1] + dy, v[2] + dz]; };
    const [near, far] = dir > 0 ? [a, b] : [b, a], within = v => v > a - .03 && v < b + .03;
    // An end that lies beside the plate itself goes up along the pipe it comes from.
    const head = before(P[i0][0]) ? [...P.slice(0, i0 + 1), at(lo), up(near)] : within(P[i0][0]) ? [...P.slice(0, i0), up(P[i0][0])] : [...P.slice(0, i0 + 1), up(near)], tail = past(P[i1][0]) ? [up(far), at(hi), ...P.slice(i1)] : within(P[i1][0]) ? [up(P[i1][0]), ...P.slice(i1 + 1)] : [up(far), ...P.slice(i1)];
    e.path = [...head, ...tail].map(r3); delete e.through; if (Array.isArray(e.bend)) e.bend = e.bend[0]; return;
  }
}

// A supply that came up in the middle of its own trap comes up beside it.
function besideTrap({names, rows, row}) {
  for (const n of names) for (const e of rows(n)) {
    const m = /^(fresh|salt)\/(cold|hot)\/to\/(.+)$/.exec(e.id); if (!m || !e.path) continue; const w = row('waste/' + m[3].replaceAll('/', '.')); if (!w?.path) continue;
    const p = e.path.at(-1), q = w.path[0], room = [e, w].reduce((r, x) => { const s = x.size?.d ? x.size : work(x).sec; /* the drains have {d} here */ return r + (s.d ?? s.h) / 2; }, .012); if (!(room > 0)) continue; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > room || p[2] < q[2] + .15) continue;
    let i =e.path.length - 1; while (i > 0 && Math.hypot(e.path[i - 1][0] - p[0], e.path[i - 1][1] - p[1]) < .005) i--; const out = w.path.find(v => Math.hypot(v[0] - q[0], v[1] - q[1]) > .05), along = out && Math.abs(out[1] - q[1]) > Math.abs(out[0] - q[0]) ? 0 : 1, from = e.path[i - 1], s = from && Math.abs(from[along] - p[along]) > .05 ? Math.sign(from[along] - p[along]) : 1;
    // Up beside the trap, and over its mouth to the place of the tap.
    const top = q[2] + .07; if (!i || e.path[i][2] > q[2] - .02 || p[2] < top + .06) continue; const beside = z => { const u = [e.path[i][0], e.path[i][1], z]; u[along] += s * (room + .005); return r3(u); };
    e.path = [...e.path.slice(0, i), beside(e.path[i][2]), beside(top), r3([p[0], p[1], top]), p]; delete e.through;
  }
}

// Two mains to starboard lay across the outer stair from E to D (x 207.50 to 210.14, y -7.65
// to -6.47); the others pass between it and the inner one. They go round it outboard, short
// of the girder at 8.18, and the outer of the two turns first and comes back last.
const ASIDE = {by: -.97, x: [207.23, 210.37], y: -6.953, runs: ['salt/fire/m4', 'fresh/cold/main-s']};
function roundStair(e) {
  const P = e.path; for (let i = 1; i < P.length; i++) {
    const dir = Math.sign(P[i][0] - P[i - 1][0]), y = P[i][1], d = y - ASIDE.y, a = ASIDE.x[0] + d, b = ASIDE.x[1] - d, past = v => dir > 0 ? v > b : v < a; if (!dir || Math.abs(P[i - 1][1] - y) > .02 || y > -6.3) continue;
    const from = dir > 0 ? a : b, to = dir > 0 ? b : a; if ((P[i - 1][0] - from) * dir > 0 || (P[i][0] - from) * dir < 0) continue;
    if (P.some(p => Math.abs(p[1] - y - ASIDE.by) < .02 && p[0] > a - .05 && p[0] < b + .05)) return; // it goes round already
    let j = i; while (j < P.length - 1 && !past(P[j][0])) j++; if (!past(P[j][0])) return;
    const at = x => { let k = i; while (k < j && (P[k][0] - x) * dir < 0) k++; const t = (x - P[k - 1][0]) / (P[k][0] - P[k - 1][0]); return P[k - 1][2] + (P[k][2] - P[k - 1][2]) * t; };
    e.path = [...P.slice(0, i), [from, y, at(from)], [from, y + ASIDE.by, at(from)], [to, y + ASIDE.by, at(to)], [to, y, at(to)], ...P.slice(j)].map(r3); delete e.through; return;
  }
}

export function hand(net) {
  const {row, names, rows} = net, missing = [];
  besideTrap(net);
  for (const id of ASIDE.runs) { const e = row(id); if (e?.path) roundStair(e); else missing.push(id); }
  const kids = new Map(); for (const n of names) for (const e of rows(n)) if (e.path) for (const f of list(e.from)) (kids.get(f) ?? kids.set(f, []).get(f)).push(e);
  for (const [id, k, from, to, {after = -99, top = 99, over = -99} = {}] of SHIFTS) {
    const e = row(id), at = p => Math.abs(p[k] - from) < .0025 && p[0] > after && p[2] < top && p[2] > over, go = p => r3(p.map((v, q) => q === k ? to : v)); if (!e) { missing.push(id); continue; }
    if (e.at && at(e.at)) e.at = go(e.at); for (const q in e.joints) if (at(e.joints[q])) e.joints[q] = go(e.joints[q]);
    if (!e.path?.some(at)) continue; e.path = e.path.map(p => at(p) ? go(p) : p); delete e.through;
    for (const c of kids.get(id) ?? []) for (let i = 0; i < c.path.length - 1 && at(c.path[i]); i++) { c.path[i] = go(c.path[i]); delete c.through; }
  }
  // After the shifts, for a main may begin beside the plate itself.
  for (const [id, dy, dz, runs] of OVER) { const s = SITES.find(s => s.id === id); for (const r of runs) { const e = row(r); if (!s || !e?.path) missing.push(`${id} ${r}`); else overDoor(e, s, dy, dz); } }
  for (const [id, to] of JOINS) { const e = row(id); if (!e) missing.push(id); else e.to = to; }
  for (const [id, a, b, to] of PIECES) {
    const e = row(id); if (!e?.path) { missing.push(id); continue; }
    const i = e.path.findIndex(p => len(p, a) < .02), j = b ? e.path.findLastIndex(p => len(p, b) < .02) : e.path.length - 1; if (i < 0 || j < i) continue;
    const s = Math.sign(e.path[i][1]), next = [...e.path.slice(0, i), ...to.map(p => r3(p[1] === 'side' ? [p[0], s * (plating(p[0], p[2]) + .03), p[2]] : p)), ...e.path.slice(j + 1)]; if (JSON.stringify(next) === JSON.stringify(e.path)) continue; e.path = next; delete e.through;
  }
  // The wastes of the plant (galley-branches.json) go on to the drain they enter where that was
  // led aside.
  for (const e of names.includes('galley-branches') ? rows('galley-branches') : []) if (e.sys === 'waste' && e.path) for (const id of list(e.to)) {
    const m = row(id), end = e.path.at(-1); if (!m?.path) continue; let best = null;
    for (let i = 1; i < m.path.length; i++) { const a = m.path[i - 1], d = m.path[i].map((v, k) => v - a[k]), l = d.reduce((s, v) => s + v * v, 0) || 1, t = Math.max(0, Math.min(1, d.reduce((s, v, k) => s + v * (end[k] - a[k]), 0) / l)), q = a.map((v, k) => v + d[k] * t), off = len(q, end); if (!best || off < best.off) best = {q, off}; }
    if (best.off > .012 && best.off < .7 && best.q[2] < end[2] + .03) { e.path = [...e.path, r3(best.q)]; delete e.through; }
  }
  // A drain that was led round a frame has its opening in the side where it comes out now.
  for (const n of names) for (const o of rows(n)) if (o.what === 'outlet' && o.at && !o.photo) for (const id of list(o.from)) { const e = row(id), q = e?.path?.at(-1); if (q && !e.side && len(q, o.at) > .0095 && len(q, o.at) < 1.3) { for (const k in o.joints) if (len(o.joints[k], o.at) < .02) o.joints[k] = [...q]; o.at = [...q]; } }
  // A maker who closes a room takes its pipes out: that is no reason to stop the whole hand.
  if (missing.length) console.log('runs-hand: not in the ship any more, take them out of these lists: ' + [...new Set(missing)].join(', '));
}
