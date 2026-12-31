// The steering gear on C aft: every measure, and how it moves. Drawing sheet with sources
// and doubts: crew/props/steering-gear.md.
//
// Read off The Shipbuilder 1911, Fig. 139 (cleanTitanic2/evidence/magazine/figures/
// p0315_fig_139.jpg, 2248 x 3000), at 213 px to the metre. Three printed sizes agree with
// that scale: the stock of 23 1/2 in, the spur wheel of 69 3/4 in, the bevel wheel of 70 1/2.
//
// Axes: u forward and z up from the axis of the crankshaft, w outboard from the middle line.
// The starboard engine is the port one in a mirror: `h` is 1 to port, -1 to starboard.
import {place} from '../core.mjs';
import {deckZ} from '../plan.mjs';
import {works} from '../works.mjs';
import {ORDER, RUDDER, HARD_OVER, SECS, MOST} from '../helm-log.mjs';

export const SB = 'The Shipbuilder 1911, Fig. 139 (measured), Fig. 140 (Olympic’s in the shop), pp. 121 to 124';
const TAU = 2 * Math.PI, RAD = Math.PI / 180, IN = .0254;
export const hand = side => side === 'port' ? 1 : -1, mirrored = h => place(0, 0, 0, 0, {mirror: h < 0});
export const at = (h, [u, w, z]) => [u, h * w, z];

// --- place in the ship ---------------------------------------------------------------
export const STOCK_X = -.30, CRANK = {x: STOCK_X + 4.93, deck: .76}; // side view: px 1661 and 606; 2650 over the deck line at 2812
export const DECK = deckZ('C', CRANK.x), ZC = DECK + CRANK.deck, deckAt = u => deckZ('C', CRANK.x + u) - ZC;
export const STOCK = -4.93, STOCK_R = 23.5 * IN / 2;
// The engine that stands by is slid forward on its bed until pinion and quadrant are clear
// of one another: more than the depth of the teeth, .097.
export const OUT = .115;

// --- wheels ----------------------------------------------------------------------------
// Quadrant and pinion: 31 gaps counted in 63.2 degrees of Fig. 139, so 171 teeth to the whole
// circle; the pinion has 14; the depth of the teeth, .099, gives the same module.
export const Q = {teeth: [171, 14], module: .0448, width: .385, z: .6285, half: 66.3}; // rim from px 2475 to 2557
export const B = {teeth: [55, 19], module: 70.5 * IN / 55, width: 11 * IN, over: 14.5 * IN};      // printed
export const S = {teeth: [87, 18], module: 84 * IN / 105, width: 9.5 * IN, w: 2.918};            // printed: circles of 69 3/4 and 14 1/4, together 84 in
const pr = (g, i) => g.teeth[i] * g.module / 2;
export const HALF_W = .972, SHAFT_U = STOCK + Math.sqrt((pr(Q, 0) + pr(Q, 1)) ** 2 - HALF_W ** 2);
export const CROSS_Z = Math.sqrt((pr(S, 0) + pr(S, 1)) ** 2 - SHAFT_U ** 2);
export const R = {quadrant: pr(Q, 0), pinion: pr(Q, 1), bevelWheel: pr(B, 0), bevelPinion: pr(B, 1), spurWheel: pr(S, 0), spurPinion: pr(S, 1)};
export const WHEEL_Z = CROSS_Z - R.bevelPinion; // pitch line of the bevel wheel at its outer edge

// --- the engine: 17 in bore, 18 in stroke, three cranks at 120 degrees (printed; angle: usual) ------
export const THROW = 9 * IN, ROD = 36 * IN; // the rod is drawn .92 between its pins: four times the crank
export const CYL = [2.20, 3.56, 4.50], CHEST = CYL.map(w => w - .447), PHASE = [0, 240, 120];
export const ECC = .045, VALVE_EYE = 1.02; // throw of the eccentrics and height of the pin of the valve rod: inferred
export const BEARINGS = [1.90, 2.50, 3.258, 3.86, 4.20, 4.79], ENDS = [1.72, 4.98];

// --- how the valve is shut again: bevels from the cross shaft, a shaft forward, bevels, a screw ---------
export const V = {u: .585, w: 3.172}, H1 = {teeth: [36, 18], module: .0094, width: .030}, H2 = {teeth: [14, 28], module: .0094, width: .03};
export const TURNS = {pinion: 2 * HARD_OVER / 360 * 171 / 14, cross: 2 * HARD_OVER / 360 * 171 / 14 * 55 / 19, crank: 2 * HARD_OVER / 360 * 171 / 14 * 55 / 19 * 87 / 18}; // from hard over to hard over
export const SWING = 22;               // degrees the control shaft turns each way: inferred
export const LEVER = {u: .80, z: .103, valve: .215, down: .32, w: .50}; // control shaft; its two arms
export const LIFT = 2 * LEVER.valve * Math.sin(SWING * RAD), LEAD = LIFT / (TURNS.cross * H1.teeth[0] / H1.teeth[1] * H2.teeth[0] / H2.teeth[1]);

// --- telemotor and its shafts --------------------------------------------------------------
export const T = {w: 3.05, z: -.42, arm: .28, cross: [-2.52, -.14], ram: -2.76, body: [-2.84, -3.66], small: [-3.72, -4.16], r: .095};
export const BRACKETS = [.74, 1.90, 2.90], PEDESTALS = [.70, 3.42]; // of the control shaft; of the cross shaft aft
export const TURN = Math.asin(LEVER.down * Math.sin(SWING * RAD) / T.arm) / RAD, STROKE = 2 * T.arm * Math.sin(TURN * RAD);

// --- trains ----------------------------------------------------------------------------------
const drive = {part: 'rudder', unit: 'degrees', from: -HARD_OVER, to: HARD_OVER, rest: 0, secs: SECS, log: RUDDER, by: 'steam in the engine to port'};
const once = f => { const had = new Map(); return o => { const k = JSON.stringify(o ?? {}); if (!had.has(k)) had.set(k, f(o ?? {})); return had.get(k); }; };
export const pinAt = i => [THROW * Math.sin(PHASE[i] * RAD), CYL[i], THROW * Math.cos(PHASE[i] * RAD)];
export const crossAt = i => { const [u, w, z] = pinAt(i); return [0, w, z + Math.sqrt(ROD ** 2 - u ** 2)]; };
// Steam goes in at either end of the valve, as the helm asks: so one eccentric to a cylinder, square to its crank.
export const eccAt = i => { const a = (PHASE[i] + 90) * RAD; return [ECC * Math.sin(a), CHEST[i], ECC * Math.cos(a)]; };
export const eyeAt = i => { const [u, w, z] = eccAt(i); return [0, w, z + Math.sqrt((VALVE_EYE) ** 2 - u ** 2)]; };

// All wheels from the quadrant to the screw of the valve, in the one order every machine uses, so that
// their teeth agree. `only`: the parts a machine draws; those between them and the rudder are hidden.
function chain(h, only, also = []) { // `also`: wheels of another machine that mesh with these, hidden
  const all = {
    // works.mjs cuts spur teeth about the point `at` of the first wheel of a pair (rudder, crank), and sets a
    // bevel wheel on that side of the apex where its `at` lies (upright below, across outboard).
    rudder: {turn: [0, 0, 1], at: [STOCK, 0, Q.z]}, upright: {turn: [0, 0, 1], at: [SHAFT_U, h * HALF_W, 0]}, across: {turn: [0, 1, 0], at: [SHAFT_U, h * 4, CROSS_Z]},
    crank: {turn: [0, 1, 0], at: [0, h * S.w, 0]}, fore: {turn: [1, 0, 0], at: [-.1, h * V.w, CROSS_Z]}, collar: {turn: [0, 0, 1], at: [V.u, h * V.w, 0]}};
  const links = [
    {gear: ['rudder', 'upright'], teeth: Q.teeth, module: Q.module, width: Q.width, name: 'quadrant and pinion'},
    {gear: ['upright', 'across'], teeth: B.teeth, module: B.module, width: B.width, type: 'bevel', name: 'bevel wheels'},
    {gear: ['crank', 'across'], teeth: [S.teeth[1], S.teeth[0]], module: S.module, width: S.width, name: 'spur wheels'},
    {gear: ['across', 'fore'], teeth: H1.teeth, module: H1.module, width: H1.width, type: 'bevel', name: 'bevels to the valve, after pair'},
    {gear: ['fore', 'collar'], teeth: H2.teeth, module: H2.module, width: H2.width, type: 'bevel', name: 'bevels to the valve, forward pair'}];
  const upto = {crank: ['rudder', 'upright', 'across', 'crank'], collar: ['rudder', 'upright', 'across', 'fore', 'collar'], fore: ['rudder', 'upright', 'across', 'fore'], across: ['rudder', 'upright', 'across'], upright: ['rudder', 'upright'], rudder: ['rudder']};
  const keep = new Set([...only, ...also].flatMap(n => upto[n]));
  return {parts: Object.fromEntries(Object.entries(all).filter(([k]) => keep.has(k)).map(([k, p]) => [k, only.includes(k) ? p : {...p, hidden: true}])), links: links.filter(l => l.gear.every(n => keep.has(n)))};
}
const lie = {idle: (o, d) => o.idle ? {...d, log: undefined, by: 'nothing: it stands by, out of gear'} : d};
const touchTeeth = [['upright', 'across', 'shrouds that roll on one another at the pitch line']];

export const gearWorks = once(({side = 'port', idle = false}) => {
  const h = hand(side), c = chain(h, ['upright', 'across', 'fore'], ['crank', 'collar']);
  return works({driver: lie.idle({idle}, drive), ...c, touch: touchTeeth});
});
export const motionWorks = once(({side = 'port', idle = false}) => {
  const h = hand(side), c = chain(h, ['crank']), parts = {...c.parts}, links = [...c.links], touch = [];
  for (const i of [0, 1, 2]) {
    const p = at(h, pinAt(i)), q = at(h, crossAt(i)), e = at(h, eccAt(i)), y = at(h, eyeAt(i)), n = i + 1;
    parts['head' + n] = {slide: [0, 0, 1]}; parts['rod' + n] = {rod: [['crank', p], ['head' + n, q]]}; parts['valve' + n] = {slide: [0, 0, 1]}; parts['strap' + n] = {rod: [['crank', e], ['valve' + n, y]]};
    links.push({rod: ['crank', 'head' + n], pins: [p, q], name: `connecting rod ${n}`}, {rod: ['crank', 'valve' + n], pins: [e, y], name: `eccentric rod ${n}`});
    touch.push(['crank', 'rod' + n, 'crank pin in its brasses', {at: p, on: 'crank', r: .17}], ['head' + n, 'rod' + n, 'pin of the crosshead', {at: q, on: 'head' + n, r: .14}], ['crank', 'strap' + n, 'strap on its eccentric', {at: e, on: 'crank', r: .19}], ['valve' + n, 'strap' + n, 'pin of the valve rod', {at: y, on: 'valve' + n, r: .07}]);
  }
  return works({driver: lie.idle({idle}, drive), parts, links, touch, turns: {crank: [TURNS.crank, .01]}});
});
export const headWorks = once(({idle = false}) => works({driver: lie.idle({idle}, drive), parts: {rudder: {turn: [0, 0, 1], at: [STOCK, 0, 0], limits: [-HARD_OVER, HARD_OVER]}}}));

// The quadrant with its teeth where the pinion to port, at work, finds them.
export const quadrantWorks = once(({idle = false}) => works({driver: lie.idle({idle}, drive), ...chain(1, ['rudder'], ['upright'])}));

// Ram, cross shaft, rod, control shaft, link and nut follow the wheel on the bridge; collar and
// screw follow the engine. The valve gets the difference.
const ramAt = d => Math.sin(d * RAD) * T.arm, orderOfRam = o => STROKE / 2 * -o / HARD_OVER;
export const RAM_LOG = ORDER.map(([t, o]) => [t, +orderOfRam(o).toFixed(6)]);
export const controlWorks = once(({side = 'port', idle = false}) => {
  const h = hand(side), P = p => at(h, p), c = chain(h, ['collar']), [cu, cz] = T.cross;
  const armPin = P([cu, T.w, cz - T.arm]), ramPin = P([T.ram, T.w, T.z]), low = P([cu, LEVER.w, cz - T.arm]), leverLow = P([LEVER.u, LEVER.w, LEVER.z - LEVER.down]), leverPin = P([LEVER.u - LEVER.valve, V.w, LEVER.z]), nutPin = P([V.u, V.w, .80]);
  // Which way the screw goes: the collar at both ends, against the lift of the nut.
  const parts = {
    ...c.parts, ram: {slide: [1, 0, 0], limits: [-.2, .2]}, link: {rod: [['ram', ramPin], ['cross', armPin]]}, cross: {turn: [0, 1, 0], at: P([cu, 0, cz])},
    reach: {rod: [['cross', low], ['control', leverLow]]}, control: {turn: [0, 1, 0], at: P([LEVER.u, 0, LEVER.z])},
    drop: {rod: [['control', leverPin], ['nut', nutPin]]}, nut: {slide: [0, 0, 1]}, valve: {slide: [0, 0, 1], on: 'nut'}, screw: {turn: [0, 0, 1], at: P([V.u, V.w, 0]), on: 'valve'}};
  const make = law => works({
    driver: lie.idle({idle}, drive), drives: {order: {part: 'ram', unit: 'metres', from: -STROKE / 2, to: STROKE / 2, rest: 0, secs: 14, log: idle ? undefined : RAM_LOG, by: 'the telemotor on the bridge, through its two pipes'}},
    parts, links: [...c.links,
      {rod: ['ram', 'cross'], pins: [ramPin, armPin], name: 'link of the ram'}, {rod: ['cross', 'control'], pins: [low, leverLow], name: 'long rod under the engine'},
      {rod: ['control', 'nut'], pins: [leverPin, nutPin], name: 'drop link'}, {cam: ['collar', 'valve'], law, name: 'screw in the nut'}, {clutch: ['collar', 'screw'], name: 'feather in the collar'}],
    touch: [...BRACKETS.map(w => ['control', 'frame', 'shaft in its brass', {at: P([LEVER.u, w, LEVER.z]), r: .085}]), ...PEDESTALS.map(w => ['cross', 'frame', 'shaft in its brass', {at: P([cu, w, cz]), r: .085}]), ['ram', 'link', 'pin'], ['cross', 'link', 'pin'], ['cross', 'reach', 'pin'], ['control', 'reach', 'pin'], ['control', 'drop', 'pin'], ['nut', 'drop', 'pin'], ['nut', 'screw', 'thread in its nut'], ['collar', 'screw', 'feather in the collar'], ['valve', 'screw', 'screw hangs in the swivel of the valve rod']]});
  const flat = make([[-1e6, 0], [1e6, 0]]), end = [-HARD_OVER, HARD_OVER].map(r => { const v = flat.at(r); return flat.reading(v, 'collar'); });
  // The nut stands so high when the order is carried out; the valve must then stand in its middle.
  const nut = [-1, 1].map(s => { const v = flat.at(-s * STROKE / 2, {drive: 'order'}); return flat.reading(v, 'nut'); });
  const lead = -(nut[1] - nut[0]) / (end[1] - end[0]) * 360; if (Math.abs(Math.abs(lead) - LEAD) > 2e-4) throw Error(`steering: the screw has a lead of ${lead}, not ${LEAD}`);
  return make(Array.from({length: 41}, (_, i) => { const c = -1600 + 80 * i; return [c, lead * c / 360]; })); // a right-handed screw: straight
});
export {MOST, TAU, RAD, ramAt};

// The gear of the after bridge: a worm on the shaft of its wheel, a sector on a short shaft in the
// middle, a coupling to either control shaft. A worm cannot be driven by its wheel, so while the
// telemotor steers the couplings are open and this stands still.
export const WORM = {teeth: 38, module: .0105, radius: .034, u: .80, v: 1.034};
export const sectorR = WORM.teeth * WORM.module / 2;
export const handWorks = once(() => works({
  driver: {part: 'wheel', unit: 'turns', from: -SWING / 360 * WORM.teeth, to: SWING / 360 * WORM.teeth, rest: 0, secs: 12, by: 'the wheel on the docking bridge, its couplings thrown in'},
  parts: {wheel: {turn: [0, 0, 1], at: [LEVER.u + sectorR + WORM.radius, 0, LEVER.z]}, sector: {turn: [0, 1, 0], at: [LEVER.u, 0, LEVER.z], limits: [-SWING - .5, SWING + .5]}},
  links: [{worm: ['wheel', 'sector'], teeth: WORM.teeth, module: WORM.module, radius: WORM.radius, width: .04, name: 'worm and sector'}],
  touch: [...[1, -1].map(s => ['sector', 'frame', 'shaft in its brass', {at: [LEVER.u, s * .235, LEVER.z], r: .085}]), ...[-.19, .142].map(z => ['wheel', 'frame', 'shaft in its bearing', {at: [LEVER.u + sectorR + WORM.radius, 0, LEVER.z + z], r: .07}])],
}));
