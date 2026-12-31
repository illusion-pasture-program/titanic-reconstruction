// Where every machine of the ground tackle stands: one list for the trade that draws it, the pipes
// that end on it (crew/tools/runs-ground-tackle.mjs), the holes in B and the tests.
// Capstans and cable holders: the plan of B (plan.moorings). Engines: the plan of C, NARA 5722336.
// `unit` brings a point of an object into the ship.
import {plan, deckZ, deckHalf} from '../plan.mjs';
import '../photo-places.mjs'; // the capstans of the poop, by st0402
import {WE, CE} from './numbers.mjs';
import {PORTS} from './engine.mjs';
import {HPORTS} from './winch.mjs';

const caps = plan.moorings.items.filter(i => i.kind === 'capstan'), holders = plan.moorings.items.filter(i => i.kind === 'windlass'), PI = Math.PI;
const cap = (x, s) => { const c = caps.find(i => Math.abs(i.x - x) < .5 && Math.sign(i.y) === s); return [c.x, c.y]; }, C = x => deckZ('C', x);
export const X0 = holders[0].drum, ZW = C(X0 + WE.x); // the windlass gear is set by its shaft
const own = (id, [x, y], turn, h, more = {}) => ({id, prop: 'capstan-gear', x, y, z: C(x + CE.x * Math.cos(turn)), turn, with: {h, ...more}, spindle: [x, y], ports: PORTS(CE), h, engine: [CE.x, 1.3 * h]});
export const MACHINES = [
  ...[['port', 1], ['stbd', -1]].map(([n, h]) => ({id: 'windlass-' + n, prop: 'windlass-gear', x: X0, y: 0, z: ZW, turn: 0, with: {side: h > 0 ? 'port' : 'starboard'}, h, ports: PORTS(WE), engine: [WE.x, 2.73 * h]})),
  own('fwd-port', cap(238.457, 1), 0, -1), own('fwd-stbd', cap(238.457, -1), 0, 1, {also: 'fore'}), // the shaft before the spindle: abaft it stand the walls of the messes
  own('aft-port', cap(-2.475, 1), PI, 1, {also: 'middle'}), own('aft-stbd', cap(-2.475, -1), PI, -1),
  own('poop-port', cap(5.745, 1), PI / 2, 1), own('poop-stbd', cap(5.745, -1), -PI / 2, -1), // shaft outboard: inboard stand the steering engines
  {id: 'winch', prop: 'hawser-winch', x: 250.25, y: 0, z: C(250.25), turn: 0, with: {}, h: 1, ports: HPORTS, engine: [0, 0]},
];
export const unit = (m, [x, y, z]) => { const c = Math.cos(m.turn), s = Math.sin(m.turn); return [m.x + x * c - y * s, m.y + x * s + y * c, m.z + z]; };
export const PART = m => 'ground-tackle/' + m.id;
export const flanges = () => Object.fromEntries(MACHINES.map(m => { const q = p => unit(m, [p[0], p[1] * m.h, p[2]]); return [m.id, {part: PART(m), at: unit(m, [...m.engine, .5]), steam: q(m.ports.steam), exhaust: q(m.ports.exhaust)}]; }));
// Drums on deck. `kind`: how fast it turns; the foremost pair hangs on the windlass engines.
export const DRUMS = caps.map(c => ({x: c.x, y: c.y, kind: c.x > 245 ? 'fore' : 'own', name: `${c.x > 245 ? 'foremost' : c.x > 200 ? 'forecastle, after' : c.x > 0 ? 'poop, forward' : 'poop, after'} ${c.y > 0 ? 'port' : 'starboard'}`}));
export const HOLDERS = holders.map(h => ({x: h.drum, y: h.y, side: h.y > 0 ? 'port' : 'starboard'}));
export const SPINDLES = [...HOLDERS, ...DRUMS].map(({x, y}) => ({x, y, r: .185})); // holes in B, under box and bed ring
// Fairleads with rollers at the edge of the forecastle: Rau, the foremost pair seen on both sides, the
// after one to starboard only. Along the ship to about .7; across, the edge of the deck decides.
export const FAIRLEADS = [250.75, 243.0].flatMap(x => [1, -1].map(s => { const y = u => s * (deckHalf('B', u) - .62); return {x, y: y(x), turn: Math.atan2(y(x + .5) - y(x - .5), 1), side: s}; }));
// Lamps under B that the engines need: midway between two beams, .24 under the plate, .29 or more clear of
// every run and spindle on the lists of 25 December. Laid by cabin-wires from the boxes named.
export const LAMPS = [
  ...[[239.270, 1.9, 24.402], [239.270, -1.9, 24.402], [242.014, 4.2, 24.498], [242.014, -4.2, 24.498], [243.385, 0, 24.547], [246.624, 1.2, 24.663], [246.624, -1.2, 24.663], [250.281, 0, 24.798]].map(at => ({at, box: 'el/box/C-forepeak-s'})),
  ...[[4.498, 5.2, 23.109], [4.498, -5.2, 23.109], [-.989, 2.8, 23.347], [-.989, -2.8, 23.347]].map(at => ({at, box: 'el/box/C-aftofP-p'})),
];
// Stands abaft the windlass, read off Rau's plate to about .15, moved less than that to miss a beam.
export const STANDS = [
  ...[1, -1].map(s => ({kind: 'tall', x: 238.35, y: s * 1.472, to: s > 0 ? 'fwd-port' : 'fwd-stbd'})),
  {kind: 'steam', x: 240.59, y: -3.20, handle: true, to: 'windlass-stbd'}, {kind: 'steam', x: 240.66, y: -1.53, to: 'windlass-port'},
  {kind: 'brake', x: 240.83, y: .34, to: 'holder-port'}, {kind: 'brake', x: 241.11, y: -2.56, to: 'holder-stbd'},
];
