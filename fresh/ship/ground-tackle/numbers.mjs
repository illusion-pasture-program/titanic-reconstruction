// Windlass and capstan gear by Napier Brothers: every measure, and how it moves.
// Page with sources and doubts: crew/props/ground-tackle.md.
//
// What is known. The Shipbuilder 1911, p0330 (both ships): cable holders on upright spindles
// carried down to C, there a large wheel driven by worm from one of two vertical engines; the
// two foremost capstans by worm and bevel gearing from the same engines, with clutches; the
// after pair by engines of their own; five drums aft with four engines, one of which works two.
// NARA 5722336, plan of C: where each stands. Form over the deck: Rau's plate of Olympic's
// forecastle through the fitted camera (out/ground-tackle/camera2.py), and Fig. 33.
// Form under the deck: the same maker's gear of Mauretania, Shipbuilder 1907, Fig. 153.
// Teeth, bores and all sizes of the engines are inferred: no drawing of Olympic's is known.
//
// Axes of a machine: x forward (windlass) or across the shaft (capstan gear), y along the
// crankshaft, z up from the plate of C. `h` is -1 for the machine in a mirror.
import {place} from '../core.mjs';
import {works} from '../works.mjs';

export const SB = 'The Shipbuilder 1911, p0330 (Napier Brothers; both ships)', NARA = 'NARA 5722336, plan of C', RAU = 'W. H. Rau 1911, forecastle of Olympic (Library of Congress), through the fitted camera; Shipbuilder 1911, Fig. 33', M153 = 'the same maker’s gear of Mauretania, The Shipbuilder 1907, Fig. 153';
export const RAD = Math.PI / 180, TAU = 2 * Math.PI, IN = .0254;
export const mirrored = h => place(0, 0, 0, 0, {mirror: h < 0}), at = (h, [x, y, z]) => [x, h * y, z];
const once = f => { const had = new Map(); return o => { const k = JSON.stringify(o ?? {}); if (!had.has(k)) had.set(k, f(o ?? {})); return had.get(k); }; };

// --- cable and its holder ---------------------------------------------------------------
export const CABLE = {d: 3.375 * IN, links: 10, snugs: 5};          // cargo.mjs: pitch 4 d, ten links round
export const HOLDER = {y: 1.472, chain: .50, r: CABLE.links * 4 * CABLE.d / TAU}; // axis on the plan; height and circle of the chain as laid
export const SPEED = {cable: 50 * .3048 / 60, rope: 200 * .3048 / 60}; // Mauretania's, printed: 50 and 200 ft a minute

// --- a two-cylinder engine on its shaft ---------------------------------------------------
// Mauretania: 20 in by 14 for the windlass, 15 by 12 for a capstan (printed). Olympic's cable is
// 3 3/8 in against 3 3/4, so the pull goes down by .81 and the bore to 18: inferred.
export const WE = {x: .91, z: .50, bore: 18 * IN, throw: 7 * IN, rod: .64, shaft: .070, cyl: [2.43, 3.03], ecc: [2.035, 3.425], bearings: [2.20, 2.73, 3.26], ends: [.86, 3.50], from: 1.97, phase: [0, 90], eccThrow: .045, eccRod: .80, k: 1};
export const CE = {x: .61, z: .46, bore: 15 * IN, throw: 6 * IN, rod: .56, shaft: .058, cyl: [1.04, 1.56], ecc: [.70, 1.90], bearings: [.845, 1.30, 1.755], ends: [-.34, 1.98], from: .62, phase: [0, 90], eccThrow: .040, eccRod: .70, k: .857};
export const pinAt = (E, i) => { const a = E.phase[i] * RAD; return [E.x + E.throw * Math.sin(a), E.cyl[i], E.z + E.throw * Math.cos(a)]; };
export const headAt = (E, i) => { const [x, y, z] = pinAt(E, i); return [E.x, y, z + Math.sqrt(E.rod ** 2 - (x - E.x) ** 2)]; };
// One valve reverses the engine by changing steam and exhaust (M153: a central valve with a
// hand wheel): so one eccentric to a cylinder, square to its crank, and valves without lap.
export const eccAt = (E, i) => { const a = (E.phase[i] + 90) * RAD; return [E.x + E.eccThrow * Math.sin(a), E.ecc[i], E.z + E.eccThrow * Math.cos(a)]; };
export const eyeAt = (E, i) => { const [x, y, z] = eccAt(E, i); return [E.x, y, z + Math.sqrt(E.eccRod ** 2 - (x - E.x) ** 2)]; };
export const heights = E => { const top = E.z + E.rod, k = E.k; return {head: top, foot: top + E.throw + .205 * k, cyl0: top + E.throw + .24 * k, cyl1: top + 3 * E.throw + .42 * k, R: E.bore / 2 + .045 * k}; };

// --- the train ------------------------------------------------------------------------------
export const RPM = 185;
// The ratio asks for a certain lead of the thread; how many threads share it is free. More of them
// make the teeth shorter. Those of the cable holder carry the anchor and stay the strongest.
export const W1 = {teeth: 84, module: 2 * .78 / 84, radius: .13, starts: 2, width: .15};   // worm and wheel of the cable holder
export const BV = {teeth: [31, 25], module: .0107, width: .05};                              // bevels to the fore capstan
// Worm and wheel of the fore capstan. The plan of C has its circle at 1.04; the shaft must pass between
// chain pipe and holder wheel, and that asks for 1.15. One turn in ten gives the rope 200 ft a minute.
export const W2 = {teeth: 80, module: 2 * 1.146 / 80, radius: .15, starts: 8, width: .17};
export const W3 = {teeth: 45, module: 1 / 45, radius: .11, starts: 5, width: .13};          // a capstan with an engine of its own
export const pr = w => w.teeth * w.module / 2;
export const FORE = {x: 246.629 - 242.019, y: 2.496};                                        // both midway between two beams: plan.mjs
export const LAY = FORE.y - pr(W2) - W2.radius;                                              // the shaft to the fore capstan: 1.20 from the middle line, clear of the chain pipe
export const bevelR = BV.teeth.map(t => t * BV.module / 2);
export const CLAW = .035, GAP = .067;                                                        // travel of a clutch; how far its faces stand apart when it is out
export const K1 = {y: 1.79}, K2 = {x: WE.x + .76};                                           // where the claws meet
export const WBEAR = [HOLDER.y + .235], WORM1 = [-.105, .165];                               // bearing of the sleeve of the worm of the cable holder; length of its thread
export const RATIO = {holder: W1.teeth / W1.starts, fore: W2.teeth / W2.starts * BV.teeth[1] / BV.teeth[0], own: W3.teeth / W3.starts};
export const BARREL = .415;                                                                  // where the rope lies, out of Rau's plate

const motion = (E, h, crank = 'crank') => {
  const parts = {}, links = [], touch = [];
  for (const i of [0, 1]) {
    const n = i + 1, p = at(h, pinAt(E, i)), q = at(h, headAt(E, i)), e = at(h, eccAt(E, i)), y = at(h, eyeAt(E, i));
    Object.assign(parts, {['head' + n]: {slide: [0, 0, 1]}, ['rod' + n]: {rod: [[crank, p], ['head' + n, q]]}, ['valve' + n]: {slide: [0, 0, 1]}, ['strap' + n]: {rod: [[crank, e], ['valve' + n, y]]}});
    links.push({rod: [crank, 'head' + n], pins: [p, q], name: `connecting rod ${n}`}, {rod: [crank, 'valve' + n], pins: [e, y], name: `eccentric rod ${n}`});
    touch.push([crank, 'rod' + n, 'crank pin in its brasses', {at: p, on: crank, r: .13}], ['head' + n, 'rod' + n, 'pin of the crosshead', {at: q, on: 'head' + n, r: .10}], [crank, 'strap' + n, 'strap on its eccentric', {at: e, on: crank, r: .17}], ['valve' + n, 'strap' + n, 'pin of the valve rod', {at: y, on: 'valve' + n, r: .06}]);
    const H = heights(E); touch.push(['head' + n, 'frame', 'piston rod in its gland', {at: at(h, [E.x, E.cyl[i], H.foot + .03]), r: .12}], ['valve' + n, 'frame', 'valve rod in its gland', {at: at(h, [E.x, E.ecc[i], H.foot + .03]), r: .10}]);
  }
  return {parts, links, touch};
};
const journals = (E, h, more = []) => [...E.bearings, ...more].map(y => ['crank', 'frame', 'journal in its brasses', {at: at(h, [E.x, y, E.z]), r: .14}]);

// The windlass engine of one side: it works the cable holder or the fore capstan, or both.
// `warp`: the capstan, the cable holder out of gear. `heave`: the other way about.
export const windlassWorks = once(({side = 'port'}) => {
  const h = side === 'port' ? 1 : -1, m = motion(WE, h), P = p => at(h, p), z = WE.z, x = WE.x;
  const gear = {
    crank: {turn: [0, 1, 0], at: P([x, bevelR[1] + .5, z])},
    worm: {turn: [0, 1, 0], at: P([x, HOLDER.y, z])}, wheel: {turn: [0, 0, 1], at: P([0, HOLDER.y, z])},
    claw: {slide: [0, h, 0], on: 'crank', limits: [-CLAW, 0]}, yoke: {slide: [0, h, 0], limits: [-CLAW, 0]},
    stub: {turn: [1, 0, 0], at: P([x + .6, LAY, z])}, fore: {turn: [1, 0, 0], at: P([FORE.x, LAY, z])},
    claw2: {slide: [1, 0, 0], on: 'stub', limits: [0, CLAW]}, yoke2: {slide: [1, 0, 0], limits: [0, CLAW]},
    drum: {turn: [0, 0, 1], at: P([FORE.x, FORE.y, z])}};
  // A bevel wheel stands on that side of the apex where its `at` lies: the pinion before it, the wheel inboard of it.
  gear.crank.at = P([x, .6, z]);
  return works({
    driver: {part: 'crank', unit: 'turns', from: 0, to: 40, rest: 0, secs: 40 / RPM * 60, without: ['clutch of the cable holder'], set: {claw2: CLAW, yoke2: CLAW}, by: 'steam: the fore capstan, the cable holder out of gear'},
    drives: {heave: {part: 'crank', unit: 'turns', from: 0, to: 42, rest: 0, secs: 42 / RPM * 60, without: ['clutch of the capstan'], set: {claw: -CLAW, yoke: -CLAW}, by: 'steam: the cable holder, the capstan out of gear'}},
    parts: {...gear, ...m.parts},
    links: [
      {clutch: ['crank', 'worm'], name: 'clutch of the cable holder'}, {worm: ['worm', 'wheel'], teeth: W1.teeth, module: W1.module, radius: W1.radius, starts: W1.starts, width: W1.width, name: 'worm and wheel of the cable holder'},
      {gear: ['crank', 'stub'], teeth: BV.teeth, module: BV.module, width: BV.width, type: 'bevel', name: 'bevels to the capstan'},
      {clutch: ['stub', 'fore'], name: 'clutch of the capstan'}, {worm: ['fore', 'drum'], teeth: W2.teeth, module: W2.module, radius: W2.radius, starts: W2.starts, width: W2.width, name: 'worm and wheel of the capstan'}, ...m.links],
    touch: [...m.touch, ...journals(WE, h, [.93]), ...WBEAR.flatMap(y => [['worm', 'frame', 'sleeve in its bearing', {at: P([x, y, z]), r: .15}], ['crank', 'frame', 'shaft in the sleeve, that in its bearing', {at: P([x, y, z]), r: .14}]]), ['crank', 'worm', 'the worm runs loose on the shaft', {at: P([x, 1.5, z]), r: .34}], ['crank', 'claw', 'feather under the claw', {at: P([x, 1.88, z]), r: .12}], ['claw', 'yoke', 'yoke in its groove', {at: P([x, 1.90, z]), r: .16}], ['claw', 'worm', 'claws in one another', {at: P([x, K1.y, z]), r: .15}],
      ['stub', 'frame', 'journal in its brasses', {at: P([x + .42, LAY, z]), r: .14}], ['stub', 'claw2', 'feather under the claw', {at: P([x + .65, LAY, z]), r: .13}], ['claw2', 'yoke2', 'yoke in its groove', {at: P([x + .63, LAY, z]), r: .16}], ['claw2', 'fore', 'claws in one another', {at: P([K2.x, LAY, z]), r: .15}], ['stub', 'fore', 'spigot in the claw', {at: P([K2.x, LAY, z]), r: .10}],
      ...FBEAR.map(u => ['fore', 'frame', 'journal in its brasses', {at: P([u, LAY, z]), r: .15}]), ...[['wheel', [0, HOLDER.y]], ['drum', [FORE.x, FORE.y]]].flatMap(([n, [u, w]]) => [['foot', .06], ['neck', NECK]].map(([, q]) => [n, 'frame', 'spindle in its bearing', {at: P([u, w, q]), r: .32}])),
      ['yoke', 'frame', 'eye on its guide bar', {at: P([x + .20, K1.y + GAP + .052, z]), r: .06}], ['yoke2', 'frame', 'eye on its guide bar', {at: P([K2.x - GAP - .052, LAY - .20, z]), r: .06}]],
    turns: {crank: [40, .001], fore: [40 * 31 / 25, .01], drum: [40 * 31 / 25 / 10, .001]},
  });
});
export const FBEAR = [WE.x + .905, 2.95, FORE.x - .42, FORE.x + .42], NECK = 2.52; // bearings of the shaft to the fore capstan; the neck bearing under the beams of B

// A capstan with an engine of its own. `also`: 'fore', the lower drum beside it, by bevels and a
// second worm; 'middle', the drum on the middle line of the poop, on the same shaft.
export const LOW = {y0: -.63, x: 2.30, middle: 4.28}, SIDEB = [CE.x + .30, LOW.x - .32, LOW.x + .32]; // and the bearings of its side shaft
export const lowAt = also => also === 'fore' ? [LOW.x, LOW.y0 + pr(W3) + W3.radius] : [2 * CE.x, LOW.middle]; // where the lower drum stands
export const BV2 = {teeth: [20, 20], module: .012, width: .05};
export const capstanWorks = once(({h = 1, also = ''}) => {
  const m = motion(CE, h), P = p => at(h, p), z = CE.z, x = CE.x, w3 = {teeth: W3.teeth, module: W3.module, radius: W3.radius, starts: W3.starts, width: W3.width};
  const parts = {crank: {turn: [0, 1, 0], at: P([x, also === 'fore' ? -.3 : 0, z])}, drum: {turn: [0, 0, 1], at: [0, 0, z]}}, links = [{worm: ['crank', 'drum'], ...w3, name: 'worm and wheel'}], touch = [];
  if (also === 'fore') {
    const [lx, ly] = lowAt(also); Object.assign(parts, {side: {turn: [1, 0, 0], at: P([lx, LOW.y0, z])}, low: {turn: [0, 0, 1], at: P([lx, ly, z])}});
    links.push({gear: ['crank', 'side'], teeth: BV2.teeth, module: BV2.module, width: BV2.width, type: 'bevel', name: 'bevels to the lower drum'}, {worm: ['side', 'low'], ...w3, name: 'worm and wheel of the lower drum'});
    for (const u of SIDEB) touch.push(['side', 'frame', 'journal in its brasses', {at: P([u, LOW.y0, z]), r: .13}]);
    touch.push(['low', 'frame', 'spindle in its bearing', {at: P([lx, ly, .06]), r: .3}], ['low', 'frame', 'spindle in the deck of the frame', {at: P([lx, ly, .80]), r: .3}]);
  }
  if (also === 'middle') {
    const [lx, ly] = lowAt(also); parts.low = {turn: [0, 0, 1], at: P([lx, ly, z])}; parts.long = {turn: [0, 1, 0], at: P([x, ly, z])}; parts.claw = {slide: [0, h, 0], on: 'crank', limits: [0, CLAW]};
    links.push({clutch: ['crank', 'long'], name: 'clutch of the lower drum'}, {worm: ['long', 'low'], ...w3, name: 'worm and wheel of the lower drum'});
    for (const y of [2.62, ly - .32, ly + .32]) touch.push(['long', 'frame', 'journal in its brasses', {at: P([x, y, z]), r: .13}]);
    touch.push(['crank', 'claw', 'feather under the claw', {at: P([x, 2.20, z]), r: .13}], ['claw', 'long', 'claws in one another', {at: P([x, 2.33, z]), r: .14}], ['crank', 'long', 'spigot in the claw', {at: P([x, 2.33, z]), r: .1}], ['low', 'frame', 'spindle in its bearing', {at: P([lx, ly, .06]), r: .3}], ['low', 'frame', 'spindle in the deck of the frame', {at: P([lx, ly, .80]), r: .3}]);
  }
  return works({
    driver: {part: 'crank', unit: 'turns', from: 0, to: 36, rest: 0, secs: 36 / RPM * 60, ...(also === 'middle' ? {set: {claw: CLAW}} : {}), by: 'steam'},
    parts: {...parts, ...m.parts}, links: [...links, ...m.links],
    touch: [...m.touch, ...touch, ...journals(CE, h, [-.29, .29]), ['drum', 'frame', 'spindle in its bearing', {at: [0, 0, .06], r: .3}], ['drum', 'frame', 'spindle in its bearing', {at: [0, 0, NECK - .05], r: .32}]],
    turns: {crank: [36, .001], drum: [4, .001], ...(also ? {low: [4, .001]} : {})},
  });
});

// --- what shows on deck -----------------------------------------------------------------------
// The drum by itself: the engine under it is another object, so its turns are told here again.
export const drumWorks = once(({kind = 'own'}) => works({driver: {part: 'drum', unit: 'turns', from: 0, to: kind === 'fore' ? 4.96 : 4, rest: 0, secs: (kind === 'fore' ? 40 : 36) / RPM * 60, by: 'the engine under the deck'}, parts: {drum: {turn: [0, 0, 1], at: [0, 0, 0]}}}));

// Capstan, radii and heights out of Rau's plate at 310 dots to the metre: disc 345 dots across,
// drum 277 under it and 245 at the waist, skirt 380 and 40 high, base rings 445 and 462.
export const CAP = {disc: .556, neck: .447, waist: .395, skirt: .613, ring: [.746, .718], top: .925, rim: [.105, .235]};
// Cable holder, at 276 dots to the metre: wheel 236 across with eight holes, dome 265, eight-sided
// rim 351 over the corners and 40 high; box 77 high under a rounded edge.
export const HOLD = {box: .285, wheel: .428, dome: .48, rim: .636, rimZ: [.80, .945], top: 1.095, a: [-.69, .93], b: [.93, .93]};

// --- winch of the centre anchor's hawser ----------------------------------------------------------
// NARA C: grooved drum 1.78 long and 1.54 across, a cylinder and rod on either side of it.
// 175 fathoms of 9 1/2 in steel hawser (p0330): four layers of 22 turns on a core of .90 fill just that drum.
export const ROPE = {d: 9.5 * IN / Math.PI, fathoms: 175};
export const HW = {core: .45, half: .89, layers: 4, turns: 22, drum: [0, 1.10], second: [1.09, .92], crank: [1.75, .62], throw: .14, rod: .56, bore: 9 * IN, cylY: 1.52, wheelY: 1.09, flange: .82};
export const G1 = {teeth: [18, 66], width: .15}, G2 = {teeth: [16, 50], width: .11};
G1.module = 2 * Math.hypot(HW.second[0] - HW.drum[0], HW.second[1] - HW.drum[1]) / (G1.teeth[0] + G1.teeth[1]);
G2.module = 2 * Math.hypot(HW.crank[0] - HW.second[0], HW.crank[1] - HW.second[1]) / (G2.teeth[0] + G2.teeth[1]);
export const layerR = k => HW.core + ROPE.d * (.5 + .866 * k), WOUND = Array.from({length: HW.layers}, (_, k) => HW.turns * TAU * layerR(k)).reduce((a, b) => a + b, 0);
export const hwPin = s => { const a = (s > 0 ? 0 : 90) * RAD; return [HW.crank[0] + HW.throw * Math.sin(a), s * HW.cylY, HW.crank[1] + HW.throw * Math.cos(a)]; };
export const hwHead = s => { const [x, y, z] = hwPin(s); return [x - Math.sqrt(HW.rod ** 2 - (z - HW.crank[1]) ** 2), y, HW.crank[1]]; };
export const winchWorks = once(() => {
  // The first pair stands to starboard, the second to port; teeth are cut about `at` of the first wheel of a pair.
  const parts = {crank: {turn: [0, 1, 0], at: [HW.crank[0], -HW.wheelY, HW.crank[1]]}, second: {turn: [0, 1, 0], at: [HW.second[0], HW.wheelY, HW.second[1]]}, barrel: {turn: [0, 1, 0], at: [HW.drum[0], HW.wheelY, HW.drum[1]]}}, links = [
    {gear: ['crank', 'second'], teeth: G2.teeth, module: G2.module, width: G2.width, name: 'first pair'}, {gear: ['second', 'barrel'], teeth: G1.teeth, module: G1.module, width: G1.width, name: 'second pair'}], touch = [];
  for (const s of [1, -1]) {
    const n = s > 0 ? 1 : 2, p = hwPin(s), q = hwHead(s); parts['head' + n] = {slide: [1, 0, 0]}; parts['rod' + n] = {rod: [['crank', p], ['head' + n, q]]};
    links.push({rod: ['crank', 'head' + n], pins: [p, q], name: `connecting rod ${n}`}); touch.push(['crank', 'rod' + n, 'crank pin in its brasses', {at: p, on: 'crank', r: .11}], ['head' + n, 'rod' + n, 'pin of the crosshead', {at: q, on: 'head' + n, r: .09}], ['head' + n, 'frame', 'piston rod in its gland', {at: [q[0] - .36, q[1], q[2]], r: .16}]);
    for (const [k, c] of [['crank', HW.crank], ['second', HW.second], ['barrel', HW.drum]]) touch.push([k, 'frame', 'journal in its brasses', {at: [c[0], s * 1.26, c[1]], r: .19}]);
  }
  return works({driver: {part: 'crank', unit: 'turns', from: 0, to: 2 * G2.teeth[1] / G2.teeth[0] * G1.teeth[1] / G1.teeth[0], rest: 0, secs: 24, by: 'steam in its own two cylinders'}, parts, links, touch, turns: {barrel: [2, .001]}});
});
export {place};
