// The machinery spaces on the tank top, and the holds beside them.
//
// Everything stands where the aligned plans put it. Shapes follow the figures
// and folding plates of The Shipbuilder 1911. See the other machinery-*.mjs.
import {plan, FLOORS, roomOf, deckZ} from '../plan.mjs';
import {lampKinds, side, alone} from './machinery-kit.mjs';
import {roundBig} from './machinery-joints.mjs';
import {boilers} from './machinery-boilers.mjs';
import {passageProbes} from './machinery-passages.mjs';
import {engines} from './machinery-engines.mjs';
import {pumpKinds, turbineRoom} from './machinery-turbine.mjs';
import {electricRoom} from './machinery-electric.mjs';
import {before as takeSwitchboard, switchboard, views as boardViews} from './machinery-switchboard.mjs';
import {spaces, holds, casings} from './machinery-holds.mjs';

export const rooms = ['boiler-room-1', 'boiler-room-2', 'boiler-room-3', 'boiler-room-4', 'boiler-room-5', 'boiler-room-6',
  'low-wt-passage-e', 'low-wt-passage-f', 'low-wt-passage-g', 'low-wt-passage-h', 'low-wt-passage-j', 'reciprocating-engine-room', 'turbine-engine-room', 'electrical-engine-room', ...holds, ...casings];

const group = 'Machinery and holds', UP = 1.62, STOKE = FLOORS.stokehold + UP; // eyes of a man on the plates
export function before() { takeSwitchboard(); }
export const views = {...boardViews,
  'boiler-room-6': {name: 'Boiler room 6, forward stokehold', group, eye: [196.5, -8.6, STOKE], target: [195.4, 3, 3.6], fov: 70},
  'boiler-room-6-ladders': {name: 'Boiler room 6, foot of the ladders', group, eye: [196.0, -.4, STOKE], target: [196.5, 5, 4.9], fov: 72},
  'boiler-room-6-after': {name: 'Boiler room 6, after stokehold', group, eye: [187.2, 8.8, STOKE], target: [187.9, -3, 3.6], fov: 70},
  stokehold: {name: 'Stokehold, boiler room 2 (Fig. 44)', group, eye: [126.9, -9.6, STOKE], target: [125.6, 4, 4.4], fov: 68},
  engines: {name: 'Reciprocating engines, starboard wing (Fig. 53)', group, eye: [99.6, -9.9, FLOORS.engine + UP], target: [89, -5.6, 6.2], fov: 78},
  galleries: {name: 'Between the engines, from the after gallery', group, eye: [82.7, 1.8, 8.4], target: [94, -3, 7.5], fov: 78},
  turbine: {name: 'Exhaust turbine and condensers (Fig. 51)', group, eye: [77.6, -3.3, FLOORS.turbineForward + UP], target: [70, .9, 5.4], fov: 82},
  dynamos: {name: 'Electric engine room (Figs. 122 to 124)', group, eye: [54.9, -1.1, 3.23], target: [60, 2.9, 3.1], fov: 78},
};
// Rooms over 120 square metres get no picture of themselves (everyRoom in app/mirror.ts), and
// steel without one is flat and pale (#2975). So the three engine rooms name theirs. One picture
// to a room: with one to each side of an engine the shaft would show where they meet. Each is
// taken where a man can stand: between the engines, beside the turbine, between the dynamos.
const hall = (id, top, probe) => { const b = roomOf(id).box; return {lo: [b[0], b[1], FLOORS.engine - 1.5], hi: [b[2], b[3], top], probe}; };
export const probes = {...passageProbes,
  'reciprocating-engine-room': hall('reciprocating-engine-room', deckZ('E', 92), [91.8, 0, FLOORS.engine + 2.2]),
  'turbine-engine-room': hall('turbine-engine-room', deckZ('F', 73), [77.6, -3.3, FLOORS.turbineForward + 1.9]),
  'electrical-engine-room': hall('electrical-engine-room', deckZ('orlop', 55), [55, 0, FLOORS.turbineAft + 1.9]),
};

// Plain sheets for the bulkheads that the ship's general code draws.
function standIns(s) {
  for (const [n, from, to] of [[1, 10, 120], [2, 120, 246]]) s.part({id: `machinery-stand-in-${n}`, name: 'Stand-in bulkheads', parent: 'machinery', material: 'machPlate', evidence: 'The Shipbuilder 1911, Plate V, class of 1911', status: 'sister', ship: 'Olympic', note: 'Only when the module is built by itself'}, g => {
    for (const b of plan.bulkheads) {
      if (b.a[0] !== b.b[0] || b.a[0] < from || b.a[0] >= to) continue;
      const x = b.a[0], y0 = Math.min(b.a[1], b.b[1]), y1 = Math.max(b.a[1], b.b[1]); g.quad([x, y0, b.z0], [0, y1 - y0, 0], [0, 0, b.h0 - b.z0], {step: 1});
    }
    void side;
  });
}

export default function machinery(s) {
  s.part({id: 'machinery', name: 'Machinery', parent: 'ship', region: 'machinery', material: 'machPlate', evidence: 'The Shipbuilder 1911, Plates V to VIII', status: 'sister', ship: 'Olympic'});
  const round = s.round; s.round = roundBig;
  try {
    lampKinds(s);
    boilers(s);
    pumpKinds(s);
    engines(s);
    turbineRoom(s);
    electricRoom(s);
    switchboard(s);
    spaces(s);
  } finally { s.round = round; }
  if (alone) standIns(s);
}
