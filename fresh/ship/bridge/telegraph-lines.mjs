// Who speaks to whom: the seven stands on the two bridges, the dials below, and every wire between
// them. One table for the drawing, for the runs (crew/tools/telegraph-runs.mjs) and for the test.
//
// A stand is two instruments back to back: the port handle and dial are the port engine, the
// starboard ones the starboard engine, each on its own shaft. An order goes down on an endless line
// (two sides), the answer comes up on another: four wires to a handle. Wherever a line meets a wheel
// it is chain, in the long runs it is wire. Both kinds are the trade's usual practice; that Ray's line
// is endless and goes round pulleys is in his patent US 526,259, Fig. VII. The number of wires is
// INFERRED from the separate reply hand on Oceanic's dial: a hand that moves by itself needs its own.
//
// Which stand is which: B. Read, after Sauder and Stephenson (`similar`); places from the NARA boat
// deck plan and st0402 (bridge-gear, board #3496). `z` is the deck they stand on.
export const STANDS = {
  '1': {id: 'signal/bridge-telegraph/main-port', at: [201.65, 3.38, 29.169], kind: 'engine', tell: true, label: 'main engine telegraph, port'},
  '2': {id: 'signal/bridge-telegraph/docking', at: [201.61, 2.27, 29.169], kind: 'docking', label: 'docking and steering telegraph'},
  '3': {id: 'signal/bridge-telegraph/emergency', at: [201.60, .92, 29.169], kind: 'engine', label: 'emergency engine telegraph'},
  '4': {id: 'signal/bridge-telegraph/advisory', at: [201.58, -2.44, 29.169], kind: 'advisory', red: true, label: 'manoeuvring telegraph'},
  '5': {id: 'signal/bridge-telegraph/main-starboard', at: [201.44, -3.48, 29.169], kind: 'engine', tell: true, label: 'main engine telegraph, starboard'},
  '6': {id: 'signal/after-telegraph/docking', at: [3.455, 1.563, 25.688], kind: 'docking', aft: true, label: 'docking and steering telegraph of the docking bridge'},
  '7': {id: 'signal/after-telegraph/advisory', at: [3.455, -1.77, 25.688], kind: 'advisory', aft: true, label: 'manoeuvring telegraph of the docking bridge'},
};
// The dials on the starting platform: Scott, British inquiry 5523-5535, four, two of them emergency.
export const BELOW = {
  'main-port': {id: 'signal/engine-telegraph/main-port', at: [99.15, 1.83, 3.365]}, 'main-starboard': {id: 'signal/engine-telegraph/main-starboard', at: [99.15, -1.83, 3.365]},
  'emergency-port': {id: 'signal/engine-telegraph/emergency-port', at: [99.15, 1.05, 3.365]}, 'emergency-starboard': {id: 'signal/engine-telegraph/emergency-starboard', at: [99.15, -1.05, 3.365]},
};
// Ray's indicator on the end of each engine's weigh shaft (US 526,259): it moves the small dials.
export const SOURCE = {port: {id: 'signal/engine-indicator/port', at: [97.85, 2.935, 8.81]}, starboard: {id: 'signal/engine-indicator/starboard', at: [97.85, -2.935, 8.81]}};
// [run, where it begins, what it ends at]. A handle is stand + side; `tP` the port hand of the small dial.
//   main: from the stand on its own side. The `cross` lines tie 1 and 5 together (the two main stands
//   were linked: similar), so that an order given at either stands on both and goes down once.
export const LINES = [
  ['signal/telegraph/main-port', '1P', 'main-port'], ['signal/telegraph/main-starboard', '5S', 'main-starboard'],
  ['signal/telegraph/cross-port', '1P', '5P'], ['signal/telegraph/cross-starboard', '5S', '1S'],
  ['signal/telegraph/emergency-port', '3P', 'emergency-port'], ['signal/telegraph/emergency-starboard', '3S', 'emergency-starboard'],
  ['signal/telegraph/docking', '2P', '6P'], ['signal/telegraph/steering', '2S', '6S'],
  ['signal/telegraph/advisory-port', '4P', '7P'], ['signal/telegraph/advisory-starboard', '4S', '7S'],
  ['signal/telegraph/tell-port', '1tP', 'port'], ['signal/telegraph/tell-starboard', '5tS', 'starboard'],
  ['signal/telegraph/tell-cross-port', '1tP', '5tP'], ['signal/telegraph/tell-cross-starboard', '5tS', '1tS'],
];
export const kindOf = key => STANDS[key[0]]?.kind ?? 'engine';
// The endless wire itself: the wheels it goes round, one after the other, and the runs it lies in between
// them. It comes to a wheel abaft its shaft and leaves before it, so all wheels on it turn one way. Where
// two stands are linked it goes round both and the dial below: no second chain wheel on any shaft.
const loop = (name, wheels, runs) => ({name, wheels, runs});
export const LOOPS = [
  ...[['port', '1P', '5P'], ['starboard', '5S', '1S']].flatMap(([s, a, b]) => [
    loop(`main ${s}`, [a, `main-${s}`, b], [[`signal/telegraph/main-${s}`], [`signal/telegraph/main-${s}`, `signal/telegraph/cross-${s}`], [`signal/telegraph/cross-${s}`, `signal/telegraph/main-${s}`]]),
    loop(`tell-tale ${s}`, [a[0] + 't' + a[1], s, b[0] + 't' + b[1]], [[`signal/telegraph/tell-${s}`], [`signal/telegraph/tell-${s}`, `signal/telegraph/tell-cross-${s}`], [`signal/telegraph/tell-cross-${s}`, `signal/telegraph/tell-${s}`]]),
    loop(`emergency ${s}`, [`3${a[1]}`, `emergency-${s}`], [[`signal/telegraph/emergency-${s}`], [`signal/telegraph/emergency-${s}`]]),
  ]),
  ...[['docking', '2P', '6P'], ['steering', '2S', '6S'], ['advisory-port', '4P', '7P'], ['advisory-starboard', '4S', '7S']].map(([n, a, b]) => loop(n, [a, b], [[`signal/telegraph/${n}`], [`signal/telegraph/${n}`]])),
];

// Radii of the chain wheels, metres to the middle of the chain. The same at both ends of a line, so a
// pointer goes as far as the handle that sent it: one to one. (`engine-telegraph` below has no wheels
// drawn: its case is shut.)
export const WHEEL = {order: .054, answer: .036};
// Where the four wires go into the head of a dial below: x towards the men at the levers, y to their right, z over
// its foot. Each hangs off the rim of its wheel, the answer's before the order's. An order ahead turns the hand to
// the right, so there the wire must come down: it is the one that leaves the fore side of the handle's wheel.
export const DIAL_WIRES = {'order-fore': [-.022, WHEEL.order, 1.66], 'order-aft': [-.022, -WHEEL.order, 1.66], 'answer-fore': [.022, WHEEL.answer, 1.66], 'answer-aft': [.022, -WHEEL.answer, 1.66]};
// From the pulleys over the dial to bulkhead K they lie closer, to go into one casing of 40 mm bore. Every wire keeps
// one place of its own in the world, 8 mm from every other fore and aft, athwart and up, so that none meets another
// at a corner, whichever way the line turns.
const CLOSE = {'order-fore': [.012, -.004, -.004], 'order-aft': [.004, .012, .012], 'answer-fore': [-.004, -.012, -.012], 'answer-aft': [-.012, .004, .004]};
// So they go through the hole of the lower gallery too, 80 mm across. From the guide plate under it they spread to the wheels.
export const SPREAD = 6.215;
// The place of its wheel in the ship. The dial looks aft: its x is -x of the ship, its right is -y.
export const wheelAt = (key, wire) => { const {at} = BELOW[key], [x, y, z] = DIAL_WIRES[wire]; return [at[0] - x, at[1] - y, at[2] + z]; };
// `line`: the middle of the run, from K to the guide plate.
export const wiresToDial = (key, line) => Object.keys(DIAL_WIRES).map(n => { const {at} = BELOW[key], c = CLOSE[n]; return [n, [...line.slice(0, -1).map(p => p.map((v, i) => v + c[i])), [at[0] + c[0], at[1] + c[1], SPREAD], wheelAt(key, n)]]; });
// Along the shaft of a stand, from its middle towards the dial.
export const SIT = {order: .018, answer: .046};
// The four wires where they go through the deck, from the middle of the stand. s: +1 port, -1 starboard.
export const wiresAt = s => ({'order-fore': [WHEEL.order, s * SIT.order], 'order-aft': [-WHEEL.order, s * SIT.order], 'answer-fore': [WHEEL.answer, s * SIT.answer], 'answer-aft': [-WHEEL.answer, s * SIT.answer]});
// The joint of a run at a stand: the middle of its four wires.
export const joint = key => { const {at} = STANDS[key[0]], s = key.at(-1) === 'P' ? 1 : -1; return [at[0], +(at[1] + s * (SIT.order + SIT.answer) / 2).toFixed(4), at[2]]; };
// Where the cable of the lamp comes up in a stand: before its shafts, on the middle line.
export const LIGHT = .055;
// Holes these lines need in the arched webs under the bridge, in the form of crew/tools/steel-holes.mjs, beside
// the two that stand there for the main lines. No source shows them: the stands are outboard of the webs.
export const HOLES = [['p', 1], ['s', -1]].flatMap(([k, s]) => [...['cross-port', 'tell-cross-port'].map(n => [n, 201.75, 28.875, .07]), ...['cross-starboard', 'tell-cross-starboard'].map(n => [n, 201.75, 28.945, .07]), ...(s > 0 ? [['tell-port', 201.35, 28.805, .07]] : [['tell-starboard', 201.05, 28.805, .07]]), [`lamps/${s > 0 ? 'port' : 'starboard'}`, 201.66, 28.842, .03]]
  .map(([n, x, z, d]) => ({steel: `arch/boat/${k}`, run: n.startsWith('lamps') ? `el/telegraph-${n}` : `signal/telegraph/${n}`, at: [x, 2.95 * s, z], d, made: 'a round hole with a brass bush', evidence: 'NARA boat deck: the main stands are outboard of the arched webs, the others inboard'})));
// How they lie in a casing of 40 mm bore, from its middle, across and up: room for eight wires of 4 mm.
// The line that owns the casing has the left four, a line laid `inside` it the right four. Order above answer.
export const LAY = guest => [['order-fore', -.0125, .006], ['order-aft', -.0045, .006], ['answer-fore', -.0125, -.006], ['answer-aft', -.0045, -.006]].map(([n, u, v]) => [n, guest ? u + .017 : u, v]);
// For the drawing of a run: every wire in it, [name, across, up]. The small dials have one pair only.
export const wiresIn = (run, guests = false) => { const four = LAY(false).map(([n, u, v]) => [n, u, v]); if (!guests) return /tell-/.test(run) ? LAY(true).slice(0, 2) : four; const g = LINES.map(l => l[0]).filter(id => INSIDE[id] === run); return [...four, ...g.flatMap(id => (/tell-/.test(id) ? LAY(true).slice(0, 2) : LAY(true)).map(([n, u, v]) => [`${id.slice(17)} ${n}`, u, v]))]; };
// Which line shares the casing of which: in the working passage there is no room for more casings.
export const INSIDE = {'signal/telegraph/advisory-port': 'signal/telegraph/docking', 'signal/telegraph/advisory-starboard': 'signal/telegraph/steering', 'signal/telegraph/tell-port': 'signal/telegraph/main-port', 'signal/telegraph/tell-starboard': 'signal/telegraph/main-starboard', 'signal/telegraph/tell-cross-port': 'signal/telegraph/cross-port', 'signal/telegraph/tell-cross-starboard': 'signal/telegraph/cross-starboard'};
