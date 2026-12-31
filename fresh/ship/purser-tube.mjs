// The pneumatic tube between the wireless room and the enquiry office on C: its two message tubes
// and its air pipe, every corner once. The list crew/runs, the brass, the casings, the carriers and
// the tests all read it from here. Dossier: crew/briefs/purser.md, chapter 8.
//
// Known: two mouths in the wireless room (st0378). Reported from film of the wreck (P. Stephenson,
// Encyclopedia Titanica, thread 17039, 2004): through the bedroom one above the other, a wide bend
// aft into the starboard passage, side by side there, outboard along the forward wall of the
// staircase entrance, then down behind the panelling to C, and one pipe more to the air pump.
//
// Departed from, by decision: the stretch in the entrance. Between its panelling and the steel are
// .05, too little for a tube of .076, and nothing may lie open in the first-class hall. So they leave
// the passage for the lift gear house and go down behind the panelling in the shaft of the lift
// next to it. Outboard of that no shaft goes through: A has a passage there, B-47 a wall full of
// furniture, the boat deck open deck.
// Inferred: this way, every measure, and the whole way below the boat deck.
import {add, dot, mul, sub, unit} from './core.mjs';
import {deckZ, headAt} from './plan.mjs';
import {BLOWER} from './props/purser-tube-blower.mjs';
import {FRONT, X0, Y, floor} from './purser-plan.mjs';

// The upper ends as read by the maker of the wireless room (crew/props/marconi.md): foot x, y, z,
// first bend, height under the ceiling. Measured again in st0378, unit the swept tube of .076: the bell
// is 1.57 tubes broad, the tubes .105 to .114 apart (board #3383). Not drawn: the swept one leans
// .034 at its foot. The bends are about one middle, y .52 and z 30.14.
export const BELL = .060, TUBES = [{x: 170.300, y: 1.155, mouth: 29.669, R: .635, h: 30.775, bell: true}, {x: 170.300, y: 1.267, mouth: 29.499, R: .747, h: 30.887, bell: false}];

export const BORE = .070, SIZE = .076, R = .60, GAP = .112; // apart as the mouths of st0378: closer, their couplings touch
// Lanes. PASSAGE: y in the officers' starboard passage. ASIDE: x where they leave it, over the
// door heads, for the lift gear house. HOUSE: x down its after wall, behind the bed of the winding
// machine. SHAFT: x below the boat deck, between the after wall of the lift shaft and the car.
// DOWN: y of the upright stretch. HIGH: z of the upper tube over the passage of C, between two
// beams. LOW: the same under the beam cases, once in the bathroom. ALONG: y over the clerks' side.
// On C they go outboard first and then aft, behind the ducts in the short passage before the
// purser's office. Of each pair tube 1 is the outboard one, and on C the upper.
export const PASSAGE = -3.45, ASIDE = 167.95, HOUSE = 166.06, SHAFT = 165.79, DOWN = -2.50, HIGH = 22.60, LOW = 22.20, ALONG = Y - .66;
// Where they step aft from HOUSE to SHAFT under the boat deck, over the car at its highest, and
// where they step down in the bathroom, past its lamp and the swing of its door.
const STEP = [28.24, 27.907], DROP = -8.72, SIDE = GAP * Math.tan(Math.PI / 8); // SIDE: so that a pair keeps its distance through a turn of 45 degrees
// Out of the lift shaft they pass under the carling along its side, a 10 in channel (hull.json, carling/B/ways-bow-elevator-s,
// foot at z 22.449), over the foul air ducts of the passage, and rise at 30 degrees to HIGH before the fresh air main at y -4.75.
// UNDER: z of the upper tube there; RISE: y where the rise begins and ends. Inferred, as the rest of the way below the boat deck.
const UNDER = 22.36, RISE = [-3.39, -3.39 - (HIGH - UNDER) * Math.sqrt(3)], LEAN = GAP * Math.tan(Math.PI / 12);
// They come down behind the pier between the wide arch and the forward narrow one.
export const FOOT = {x: X0 + FRONT.a1 - FRONT.narrow, y: ALONG, z: 21.40};

// What the ends are fixed to and stand over: the wall behind the counter, the floor and the shelf
// there, the desk of the wireless room (DESK.top in trades/marconi.mjs; the test compares them).
const DECK = floor(FOOT.x);
export const OUT = {wall: ALONG + .11, floor: DECK, shelf: DECK + 1.02, desk: 29.285};

// How fast a carrier goes, metres a second. Half a horsepower at the shaft, a fan and leaks that
// leave 35 parts in a hundred to the air. The one pump draws through both tubes and its own pipe:
// friction .02 a bore of length, each quarter turn .15 and each end .5 of the pressure of the moving
// air. The carrier weighs .2 kg, slips a fifth behind the air past its felts, and rises or sinks 8 m.
export const speed = i => {
  const watts = 373 * .35, area = Math.PI / 4 * BORE ** 2, line = downward(i), leg = line.slice(1).map((p, k) => sub(p, line[k])), way = leg.reduce((s, v) => s + Math.hypot(...v), 0), rise = (i ? 1 : -1) * 8 / way;
  const quarters = leg.slice(1).reduce((s, v, k) => s + Math.acos(Math.min(1, dot(unit(v), unit(leg[k])))), 0) / (Math.PI / 2), drag = .6 * (2 * (.02 * way / BORE + quarters * .15 + .5) + 3), weight = .2 * 9.81 / area * rise; let lo = 0, hi = 60;
  for (let n = 0; n < 40; n++) { const v = (lo + hi) / 2; if (area * v * (drag * v * v + weight) < watts) lo = v; else hi = v; } return .8 * lo;
};

const EVIDENCE = 'st0378 (Father Browne, Titanic, 11 April 1912): both mouths; British inquiry, questions 16644 to 16647: to the enquiry office; P. Stephenson from film of the wreck, 2001, Encyclopedia Titanica thread 17039: the way on the boat deck';
const NOTE = 'Reported on the wreck: outboard along the forward wall of the entrance, then down behind the panelling. Here instead through the lift gear house and down the shaft of the starboard lift, for behind that panelling is no room and open in the hall it may not lie. That way and all measures are inferred. On C cased under the ceiling to the pier of the front. Bends .60 so that a carrier .15 long passes.';

// Tube 1 has the bell and goes down to C; tube 2 has the plain lip and comes up from it.
export function tubes() {
  const [one, two] = TUBES, flat = one.h, way = (t, i) => {
    const o = 1 - i, y = PASSAGE - GAP * o, down = DOWN - GAP * o, a = ASIDE - SIDE * o, over = down - y, z = LOW - GAP * i, high = HIGH - GAP * i, drop = DROP - SIDE * o, end = FOOT.x + GAP * (i ? .5 : -.5);
    const passage = i ? [[t.x, y, t.h], [169.60, y, t.h], [168.30, y, flat]] : [[t.x, y, flat]];
    return [[t.x, t.y, t.mouth], [t.x, t.y, t.h], ...passage, [a, y, flat], [a - over, down, flat], [HOUSE, down, flat], [HOUSE, down, STEP[0]], [SHAFT, down, STEP[1]], [SHAFT, down, UNDER - GAP * i], ...RISE.map((v, k) => [SHAFT, v - LEAN * i, k ? high : UNDER - GAP * i]), [SHAFT, drop, high], [SHAFT, drop - (HIGH - LOW), z], [SHAFT, ALONG, z], [end, ALONG, z], [end, ALONG, FOOT.z]];
  };
  // Each path runs the way its carriers go.
  return [one, two].map((t, i) => { const path = way(t, i), bend = path.slice(1, -1).map((_, k) => k === 0 ? t.R : i && (k === 2 || k === 3) ? 1.5 : R); if (i) { path.reverse(); bend.reverse(); } return {
    id: `signal/message-tube/${i + 1}`, sys: 'signal', what: 'tube', path, size: SIZE, bore: BORE,
    bend,
    hold: {by: 'clip', every: 1.5, dir: [0, 0, 1], reach: .3}, from: i ? ['signal/message-tube/office'] : ['hand'], to: i ? ['hand'] : ['signal/message-tube/office'], ...i && {needs: ['signal/message-tube/air']}, fails: ['cut'], status: 'inferred', evidence: EVIDENCE, note: `${i ? 'Up' : 'Down'}, one way only. ${NOTE}`, laid: 'purser'}; });
}

// Where passengers come the tubes lie in casings under the ceiling, all on C: [lo, hi], and what is
// round them. The drawing and the test read them from here. Couplings stand out .0455.
const HEAD = headAt('C', SHAFT) - .015, DEEP = LOW - GAP - .053, SHALLOW = HIGH - GAP - .053, NEAR = SHAFT - .058, FAR = SHAFT + .047 /* the lamp of the bathroom begins .05 off */, IN = -9.612;
// The lowest brass of the pair over the offices, a coupling. What hangs on the wall under them keeps clear of it.
export const UNDERSIDE = LOW - GAP - .0455;
export const CASES = [
  {id: 'way-C', name: 'Casing of the pneumatic tubes over the passages of C', material: 'firstCeiling', where: 'the passage beside the lifts and the short passage before the purser’s office', boxes: [[[NEAR, -7.03, SHALLOW], [FAR, -4.02, HEAD]], [[163.585, ALONG - .085, DEEP], [164.35, ALONG + .085, HEAD]], [[NEAR, -4.02, UNDER - GAP - .053], [FAR, -3.022, HEAD]]]},
  {id: 'C', name: 'Casing of the pneumatic tubes in the bathroom and cabin C 39', material: 'store/enamel-white', where: 'the bathroom beside cabin C 39 and the after inboard corner of that cabin', boxes: [[[NEAR, -8.46, SHALLOW], [FAR, -7.03, HEAD]], [[NEAR, IN, DEEP], [FAR, -8.46, HEAD]], [[165.02, ALONG - .085, DEEP], [SHAFT + .058, IN, HEAD]], [[164.35, ALONG - .085, DEEP], [165.02, ALONG + .085, HEAD]]]},
];

// The middle line of a run with its bends in fine steps, for the eye: the list has steps of 15 degrees.
export function curve({path: P, bend}, step = Math.PI / 24) {
  const out = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const p = P[i], u = unit(sub(p, P[i - 1])), v = unit(sub(P[i + 1], p)), a = Math.acos(Math.max(-1, Math.min(1, dot(u, v)))), r = Array.isArray(bend) ? bend[i - 1] : bend; if (!(r > 0) || a < .01) { out.push(p); continue; }
    const t = r * Math.tan(a / 2), from = sub(p, mul(u, t)), w = unit(sub(v, mul(u, dot(u, v)))), n = Math.ceil(a / step);
    for (let k = 0; k <= n; k++) { const q = a * k / n; out.push(add(from, add(mul(u, r * Math.sin(q)), mul(w, r * (1 - Math.cos(q)))))); }
  }
  return [...out, P.at(-1)];
}
// Tube 0 or 1 from its mouth in the wireless room to the office, whichever way its carriers go.
export const downward = i => { const l = curve(tubes()[i]); return i ? l.reverse() : l; };
// The stretch of a line between two places where one of its measures passes a value: [axis, value].
export function between(line, a, b) {
  const cut = (m, from) => { if (!m) return null; const [k, v] = m; for (let i = Math.max(1, from); i < line.length; i++) { const p = line[i - 1], q = line[i]; if ((p[k] - v) * (q[k] - v) <= 0 && p[k] !== q[k]) return {i, p: add(p, mul(sub(q, p), (v - p[k]) / (q[k] - p[k])))}; } throw Error(`the tube never passes ${'xyz'[k]} ${v}`); };
  const s = cut(a, 1), e = cut(b, s?.i ?? 1); return [...s ? [s.p] : [], ...line.slice(s?.i ?? 0, e?.i), ...e ? [e.p] : []];
}
export const PARTITION = -3.032;                      // between the operators' bedroom and the passage

// The cable of the pump goes aft within the silent room and comes out in the lift gear house, whose port wall is
// at y 3.033. It turned at y 3.5, in the plane of the end wall of the officers' passage, and half its thickness
// stood out of the white panelling there as a black line (note 184).
const AFT_AT = 2.85;
// The pump in the lift gear house stands behind the after wall of the wireless room, the pipe
// straight through that wall to the foot of the tube that brings carriers up.
export const PUMP = {x: 169.45, y: TUBES[1].y, z: deckZ('boat', 169.45)}, TEE = 30.017;
const MAKER = '1935 sale of Olympic, lot 3650: Reid system, motor and blower of ½ h.p. in the lift gear house; P. Stephenson, Encyclopedia Titanica thread 17039: suction, the third pipe goes on to the pump';
// Everything for the list crew/runs/purser.json (crew/tools/purser-tube.mjs --write).
export function runs() {
  const [one, two] = tubes(), {inlet, wall, switch: [sy, sz]} = BLOWER, P = PUMP, a = one.path.at(-1), b = two.path[0], top = [P.x, P.y, P.z + inlet], feed = [P.x + wall - .05, P.y + sy, P.z + sz + .13], over = 30.985;
  return [one, two,
    {id: 'signal/message-tube/office', sys: 'signal', what: 'tube ends', at: [FOOT.x, FOOT.y, FOOT.z], joints: {down: a, up: b}, from: ['signal/message-tube/1'], fails: [], status: 'inferred', evidence: 'British inquiry, questions 16644 to 16647', note: 'One pump draws both ways: the air of the first tube goes over to the second here. Inferred.', laid: 'purser'},
    {id: 'signal/message-tube/air', sys: 'signal', what: 'suction pipe', path: [[TUBES[1].x, P.y, TEE], [P.x, P.y, TEE], top], size: .052, bore: .046, bend: .12, hold: {by: 'clip', every: 1.2, dir: [0, 0, 1], reach: .3}, from: ['signal/message-tube/pump'], to: ['signal/message-tube/2'], fails: ['cut'], status: 'inferred', evidence: MAKER, note: 'Way and bore inferred; that it goes through the after wall is reported.', laid: 'purser'},
    {id: 'signal/message-tube/pump', sys: 'signal', what: 'air pump', at: [P.x, P.y, P.z], joints: {inlet: top, feed}, from: ['el/signal/message-tube'], fails: ['wet', 'cut'], status: 'sister', ship: 'Olympic', evidence: MAKER, note: 'The exact place in the house is inferred.', laid: 'purser'},
    {id: 'el/signal/message-tube', sys: 'el', what: 'cable', path: [[171.6, 6.06, 30.44], [171.6, 5.86, 30.44], [171.6, 5.86, over], [171.6, AFT_AT, over], [feed[0], AFT_AT, over], [feed[0], feed[1], over], feed], size: .018, bend: .11, amps: 5, serves: 'signal/message-tube/pump', from: ['el/box/wireless'], to: ['signal/message-tube/pump'], hold: {by: 'cleat', every: .6, dir: [0, 0, 1], reach: .4}, fails: ['wet', 'cut'], status: 'inferred', evidence: MAKER, note: 'Half a horsepower at 100 volts: about 5 amperes. From the fuse box of the wireless circuit, the nearest of power. Inferred.', laid: 'purser'}];
}
