// Where every instrument by which she was conned stands, and where its cable or pipe enters it: one
// list for the trade that sets them down (trades/bridge-gear.mjs) and for the runs that end on them
// (crew/tools/runs-bridge-gear.mjs). Board #3486, #3496. Ship's axes; turn 0 looks forward.
//
// status: measured = NARA's boat deck or poop; photograph; sister; inferred. What is inferred says why.
import {deckZ} from '../plan.mjs';
import {STANDS} from './telegraph-lines.mjs';

const PI = Math.PI;
export const z = x => deckZ('boat', x);
export const ROOF = 2.46;                         // rise of wheelhouse and bridge: front.mjs
export const BOARD = .015;                        // the lining of upright boards, on the bare walls of front.mjs
export const AFTER = 193.90, FORE_OUT = 198.079, FORE = FORE_OUT - .070 - .015; // faces of the wheelhouse's after and front walls, inside, on that lining; front.mjs makes the front wall .07 thick, its outside at FORE_OUT
export const CHART = 191.15, CHART_FORE = 193.862 - .045 - .015; // faces of the chart room's after and front walls, inside, likewise; front.mjs makes its partitions .045 thick, aft and to port of the plan's line
export const HEAD = x => z(x) + ROOF - .03;       // the middle of a cable under the ceiling
export const HEAD_OPEN = x => z(x) + ROOF - .012 - .115 - .014; // on the open bridge: under the beams (bridge/open.mjs), as the pipe runs aft in cBridge.jpg
export const DOCK = 25.688;                      // top of the planks of the docking bridge: topside.mjs

// The wall of the telephones: The Electrician, 4 August 1911, Fig. 17, a photograph of Olympic's
// wheelhouse (found/bridge-instruments/el-661a-WheelHouseTelephones.jpg; the copy has been sharpened by a
// program: arrangement and proportion only). Its 1500 pixels are taken as 2.70 m, by a telephone
// .30 to .34 broad: that fits the 2.89 between the two doors of the after wall, the only wall of the room
// that long without a window. So the wall is inferred, the order on it is not. `onWall` turns its
// pixels into [y, height over the floor]; its left is starboard, for one looks aft.
const PX = .0018;
export const onWall = (u, v) => [-.12 + (u - 750) * PX, 1.50 + (620 - v) * PX];
// Which speaks to which place is not told: inferred, so that the cables under the deck do not cross.
export const PHONES = {forecastle: onWall(160, 0)[0], nest: onWall(350, 0)[0], poop: onWall(930, 0)[0], 'engine-room': onWall(1190, 0)[0]};
export const PHONE_FOOT = onWall(0, 1135)[1];     // foot of the iron box under each: there its cable comes up
export const JUNCTION = [AFTER + .06, onWall(475, 0)[0], z(AFTER) + onWall(0, 1140)[1]]; // the lead that comes up between the pairs: current
export const PHONE_BOX = onWall(393, 240), WALL_CLOCK = onWall(1143, 270), PORT_LIGHT = [...onWall(630, 565), .39]; // the last is a round light through to the chart room
export const BOX = [AFTER + .07, -1.32 /* its right side at u 230 */, z(AFTER) + onWall(0, 232)[1]], BOX_SIZE = [.13, .54, .48]; // switch and fuse box of the bridge: that it is the large case at the left is inferred
export const DOOR_SWITCH = [FORE, 2.215];         // between two windows of the front wall; no source names the wall
export const SIDE = 2.948;                        // faces of the wheelhouse's side walls, on the lining
export const LIGHTS_BOARD = [194.17, -SIDE];
export const MASTERS = [.21, .91];                // the two master clocks on the chart room's front wall, between corner and door
export const MORSE_KEY = [197.64, 12.6];          // on the after wall of each wing cab, inboard of its window
export const WHISTLE = [195.6, -.67], CEILING = ROOF - .011; // the face of the wheelhouse's ceiling: cabins.mjs lays it .010 under the rise
export const PHONE_BATTERY = [191.6, 3.018, z(191.6) + .009]; // its back to the port wall of the chart room, on the linoleum; no source gives the place
export const HELM = [201.95, -.78, z(201.95) + 2.15]; // photograph: cBridge.jpg, ray2.py
export const RECEIVER = [CHART, 1.80];            // the box of the master clocks fills the wall beside it
export const COURSE = [FORE, -.655];
export const POOP_PHONE = [4.2, -.72, DOCK], POOP_TURN = PI / 2; // st0402; it is spoken into from the middle, and its plug stays on the platform: inferred
export const POOP_PLUG = [4.2 - .10, -.72 - .42, DOCK + .012];
// Forecastle: where the run came up already (inferred), so that its plug stands on it. Crow's nest: starboard
// after corner (Fleet, q2435), hung on the curved plate as masts.mjs hung it: angle .176, half its breadth .125.
export const FORE_PHONE = [226.42, 1.10, 24.494]; // front.mjs foreTop(226.42)
const N = {a: .176, r: .97 - .010 - .125 ** 2 / 1.94, x: 222.85, z: 35.63 + 1.18};
export const NEST_PHONE = [N.x + N.r * Math.sin(N.a), -N.r * Math.cos(N.a), N.z], NEST_TURN = PI / 2 + N.a;
export const NEST_END = [NEST_PHONE[0] + .03 * Math.cos(NEST_TURN), NEST_PHONE[1] + .03 * Math.sin(NEST_TURN), N.z - .346];
// The four compasses; the cable of the lamp enters the foot of the two forward ones (their maker, #3524).
export const PLATFORM = z(132.036) + 4.30;        // floor of the compass platform: topside.mjs
export const BINNACLES = {bridge: [201.18, 0, z(201.18)], wheelhouse: [197.0, 0, z(197)], standard: [132.036, .094, PLATFORM], docking: [4.272, 0, DOCK]}, BINNACLE_CABLE = [.241, .309];

// Gratings the helmsmen stand on: [x of the middle, size]. Outside: cBridge.jpg, its corners cast on the deck: from
// .17 abaft the wheel, centred on it. Inside: no picture of hers; Aquitania's.
export const GRATINGS = {outside: [200.258 - .49, {long: .64, wide: 1.50, high: .055}], inside: [196.17 - 1.02, {long: .60, wide: .84, high: .15}]};

export const PLACES = [
  ['bridge-telemotor', [196.17, 0, z(196.17)], PI, {}, 'measured'], ['bridge-wheel', [196.17, 0, z(196.17)], PI, {}, 'measured'],
  ...Object.values(STANDS).map(({at, kind, tell = false, red = false, aft = false, id}) => ['bridge-telegraph', at, 0, {kind, tell, red, ...(id.endsWith('emergency') && {emergency: true}), ...(aft && {paint: 'bronze'})}, aft ? 'photograph' : 'measured']),
  ...Object.entries(BINNACLES).map(([where, at]) => ['bridge-binnacle', at, 0, {where}, 'measured']),
  ['bridge-helm-indicator', HELM, PI, {}, 'photograph'], ['bridge-submarine', [...RECEIVER, z(CHART) + 1.40], 0, {}, 'inferred'],
  // The small instruments: joints of props/bridge-*.mjs, and tests/fresh-bridge-gear.test.js holds them to the runs.
  ['bridge-telephone-wall', [AFTER, -.12, z(AFTER)], 0, {}, 'sister'], ['bridge-clock', [AFTER, WALL_CLOCK[0], z(AFTER) + WALL_CLOCK[1]], 0, {}, 'sister'],
  ['bridge-clinometer', [FORE, 0, z(FORE) + 2.24], PI, {}, 'inferred'], ['bridge-course-board', [FORE, COURSE[1], z(FORE) + 1.62], PI, {}, 'inferred'], ['bridge-door-switch', [FORE, DOOR_SWITCH[1], z(FORE) + 1.48], PI, {}, 'inferred'],
  ['bridge-lights-board', [...LIGHTS_BOARD, z(LIGHTS_BOARD[0]) + 1.50], PI / 2, {}, 'inferred'], ['bridge-whistle', [...WHISTLE, z(WHISTLE[0]) + CEILING], PI, {}, 'inferred'],
  ['bridge-fuse-box', [AFTER, BOX[1], BOX[2]], 0, {}, 'inferred'], ['bridge-phone-battery', PHONE_BATTERY, -PI / 2, {}, 'inferred'],
  ...MASTERS.map(y => ['bridge-master-clock', [CHART_FORE, y, z(CHART_FORE) + 1.55], PI, {}, 'sister']), ['bridge-barometer', [CHART_FORE, -.38, z(CHART_FORE) + 1.60], PI, {}, 'sister'],
  ...[1, -1].map(s => ['bridge-morse-key', [MORSE_KEY[0], s * MORSE_KEY[1], z(MORSE_KEY[0]) + 1.25], 0, {}, 'inferred']),
  ['bridge-dock-wheel', [3.324, 0, DOCK], PI, {}, 'measured'], ['bridge-telephone-pillar', POOP_PHONE, POOP_TURN, {says: 'POOP'}, 'photograph'],
  ['bridge-telephone-pillar', FORE_PHONE, 0, {says: 'FORECASTLE'}, 'inferred'], ['bridge-telephone', NEST_PHONE, NEST_TURN, {says: 'BRIDGE', hood: true}, 'inferred'],
];
