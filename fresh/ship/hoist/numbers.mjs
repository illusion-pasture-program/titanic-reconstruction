// The nine lifts by R. Waygood & Co.: every measure of their machines, and how they move.
// Page with parts, sources and doubts: crew/props/hoist.md.
//
// Axes of an installation: u from the car toward the balance weight, v across, z up from the deck
// the machine belongs to; origin in the middle of the shaft. `place` sets it down in the ship.
//
//   sheave   goods lifts. H1528 (Olympic, stores lift): two ropes over a grooved wheel, worm over
//            its wheel. Sizes of that one are read through the camera fitted to the plate.
//   drum     passenger lifts. The Shipbuilder 1911, p. 107: a winding drum overhead, two ropes to
//            the car and two of their own to the weight. Form: Waygood's advertisement in the same
//            number, worm under its wheel.
import {plan, deckZ} from '../plan.mjs';
import {LIFTS, liftAt} from '../ways-plan.mjs';
import {works} from '../works.mjs';

export const SB = 'The Shipbuilder 1911, pp. 107 and 114, Fig. 131', H1528 = 'Harland & Wolff H1528, Olympic, stores lift, read through the fitted camera', AD = 'Waygood’s advertisement, The Shipbuilder 1911: machine and car of a passenger lift';
const TAU = 2 * Math.PI, FT = .3048, HALF = .0145 / 2;
export const ROPE = {d: .0095, gap: .0145, off: [-HALF, HALF]}; // two ropes side by side, 3/8 in: read off H1528, about .008
// The camera of H1528 in the ship's axes, z over D: yaw from aft toward port. Focal length in pixels of the plate, 4865 broad.
export const CAMERA = {eye: [68.615, 8.56, 1.44], yaw: 32.2, focal: 3650, cx: 2440, cy: 1613, w: 4865, h: 3682};

// --- machines. u from the axis of the sheave; `dir` turns the motor toward the weight (1) or the car (-1) ---
const M = {
  stores:    {teeth: 32, module: .0125, rw: .040, starts: 1, rpm: 500, gv: .325, t: .075, pv: -.137, shaft: .040, barrel: [-.22, .305, .105], cap: -.360, brake: [.40, .13, .055], arm: .86, motor: [.62, 1.22, .31], over: true, dir: 1, k: 1},
  mail:      {teeth: 32, module: .0095, rw: .032, starts: 1, rpm: 650, gv: .235, t: .058, pv: -.105, shaft: .030, barrel: [-.180, .170, .072], cap: -.250, brake: [.226, .095, .028], arm: .62, motor: [.282, .582, .18], over: true, dir: -1, k: .74},
  service:   {teeth: 40, module: .0050, rw: .020, starts: 1, rpm: 750, gv: .165, t: .040, pv: -.080, shaft: .018, barrel: [-.115, .112, .046], cap: -.162, brake: [.148, .060, .018], arm: .40, motor: [.195, .385, .105], over: true, dir: -1, k: .46},
  passenger: {teeth: 46, module: .0125, rw: .040, starts: 1, rpm: 500, gv: .385, t: .075, pv: -.300, shaft: .045, barrel: [-.32, .30, .085], cap: -.46, brake: [.42, .13, .045], arm: .86, motor: [.56, 1.12, .28], over: false, dir: -1, k: 1},
};
const DRUM = {r: .45, lead: .032, dead: 1.5, z: .74}; // two grooves beside each other, so .032 to a turn; r: half the distance of car and weight ropes

const mid = (a, b) => (a + b) / 2, goods = id => {
  const L = LIFTS.find(l => l.id === id), [a, lo, b, hi] = L.box, mx = mid(a, b), my = mid(lo, hi), last = L.machine === 'beside' ? L.deck : L.decks.at(-1), z0 = deckZ(last, mx), rest = deckZ(L.rest, mx) + L.sill;
  const at = liftAt(L, deckZ, rest), o = at.k ? my : mx, U = u => at.s * (u - o), Z = z => z - z0, m = M[id] ?? M.service, W = at.wheels.map(w => ({u: U(w.u), z: Z(w.z), r: w.r})), D = W.at(-1), beside = L.machine === 'beside';
  const long = at.k ? L.car[1] : L.car[0], broad = at.k ? L.car[0] : L.car[1], [hu, hv] = at.k ? [(hi - lo) / 2, (b - a) / 2] : [(b - a) / 2, (hi - lo) / 2], turn = Math.atan2(at.k ? at.s : 0, at.k ? 0 : at.s);
  return {id, label: L.name, kind: 'sheave', cwt: L.cwt, place: [mx, my, z0, turn], beside, m, D: {...D, v: 0}, pulleys: beside ? [{n: 'over-car', ...W[0], v: -.03, winds: 1}, {n: 'outer', ...W[1], v: -.03, winds: 1}, {n: 'over-weight', ...W[2], v: .03, winds: -1}] : [],
    c: U(at.c), w: U(at.w), vc: beside ? -.03 : 0, vw: beside ? .03 : 0, rest: Z(rest), low: Z(at.low), high: Z(at.high), floor: Z(at.floor), hang: Z(at.hang), wTop: Z(at.wTop), shaft: [hu, hv],
    car: {long, broad, high: L.car[2], open: !!L.open, cu: U(at.c), cv: 0, faces: [...new Set(Object.values(L.stops))]}, weight: L.weight, path: at.path.map(([u, z]) => [U(u), Z(z)]), length: at.length,
    guides: {car: [-1, 1].map(s => [U(at.c), s * (broad / 2 + .042), beside ? .014 : .011]), weight: [-1, 1].map(s => [U(at.w), s * (L.weight[1] / 2 + .016), beside ? .010 : .008])}, evidence: L.evidence, wrap: at.sheave.wrap ?? Math.PI};
};
const passenger = (id, i, deck) => {
  const L = plan.lifts.find(l => l.id === id), first = id === 'first', Zs = Object.fromEntries(L.cars[i].landings.map(l => [l.d, l.z]));
  // First class: the gear room on the boat deck begins .33 forward of the back of the shafts, so the weight hangs beside
  // the car and not behind it. Second class: behind the car; the gear stands in the house on the roof (house-plan.mjs).
  const at = first ? [166.813, L.cars[i].y, deckZ('boat', 166.813)] : [60.60, 0, deckZ('boat', 60.6) + 2.90], z0 = at[2], levels = Object.values(Zs).map(z => z - z0), rest = Zs[deck] - z0;
  const m = M.passenger, D = {u: DRUM.r, z: DRUM.z, r: DRUM.r, v: 0}, high = Math.max(...levels), low = Math.min(...levels), hang = first ? 2.40 : 2.50, w = 2 * DRUM.r;
  return {id: first ? 'first-' + i : 'second', label: first ? `First-class lift ${i + 1}` : 'Second-class lift', kind: 'drum', cwt: 15, place: [...at, first ? Math.PI / 2 : 0], beside: false, m, D, drum: DRUM, pulleys: [], c: 0, w, vc: 0, vw: 0, rest, low, high, floor: low - (first ? .24 : .30), hang: rest + hang,
    wTop: low + hang - .25 + (high - rest), // the weight hangs highest when the car is down: .25 lower than the car's own rope end when it is up
    car: first ? {long: 1.63, broad: 1.83, high: 2.13, cu: 0, cv: 0} : {long: 1.75, broad: 1.64, high: 2.30, cu: -.065, cv: 0}, weight: [.075, first ? 1.0 : 1.1, 1.30], shaft: first ? [.9875, .92] : [1.10, .92],
    guides: first ? {car: [[-.905, .74, .020], [.905, -.74, .020]], weight: [[w, -.54, .012], [w, .54, .012]]} : {car: [[-.065, -.868, .018], [-.065, .868, .018]], weight: [[w, -.60, .012], [w, .60, .012]]}, evidence: `${SB}: 15 cwt, 37 ft 6 in, 100 ft a minute, motor of 6 h.p. at 500 turns`, wrap: Math.PI};
};
const made = new Map(), GOODS = ['stores', 'restaurant', 'engineers', 'officers', 'mail'];
export const IDS = [...GOODS, 'first-0', 'first-1', 'first-2', 'second'];
export function lift(id) {
  if (made.has(id)) return made.get(id); if (!IDS.includes(id)) throw Error('hoist: no lift ' + id);
  const q = GOODS.includes(id) ? goods(id) : id === 'second' ? passenger('second', 0, 'D') : passenger('first', +id.at(-1), {0: 'A', 1: 'D', 2: 'B'}[id.at(-1)]), {m, D} = q;
  q.gear = {wheel: m.teeth * m.module / 2, apart: m.teeth * m.module / 2 + m.rw}; q.zw = D.z + (m.over ? 1 : -1) * q.gear.apart;
  q.ratio = m.teeth / m.starts; q.speed = m.rpm / 60 / q.ratio * TAU * D.r; q.fpm = q.speed / FT * 60; q.travel = q.high - q.low;
  made.set(id, q); return q;
}

// --- one record of the trip: seconds since the button was pressed ---------------------------------
// Current on: the magnet lifts the brake, then the motor starts, runs, slows down on its resistance, stands, and
// the brake falls to. The car goes from where it stands to the far end of its way and back again.
export const TIME = {lift: .30, start: .45, ramp: 1.5, hold: .25, wait: 1.5}, OPEN = 1.0 /* degrees an arm goes back */;
export function trip(q, sense = 1) {
  const goal = q.rest - q.low >= q.high - q.rest ? q.low : q.high, way = goal - q.rest, turns = Math.abs(way) / (TAU * q.D.r) * q.ratio, n = q.m.rpm / 60, run = turns / n - TIME.ramp; if (run < 0) throw Error(q.id + ': too short a way for its motor');
  const go = 2 * TIME.ramp + run, T = TIME.start + go + TIME.hold + TIME.lift, S = T + TIME.wait, N = 16, law = [[0, 0]], back = [], half = [];
  for (let i = 0; i <= N; i++) { const t = i / N; half.push([t * TIME.ramp, n * TIME.ramp * t * t / 2]); }
  for (const [t, a] of half) law.push([TIME.start + t, a]); for (let i = 1; i < 12; i++) law.push([TIME.start + TIME.ramp + run * i / 12, n * (TIME.ramp / 2 + run * i / 12)]);
  for (const [t, a] of [...half].reverse()) law.push([TIME.start + go - t, turns - a]);
  for (const [t, a] of [...law].reverse()) back.push([S + T - t, a]);
  const pulse = (a, b, k) => [[a, 0], [a + TIME.lift, k], [b - TIME.lift, k], [b, 0]], two = (a, b, k) => [[-.01, 0], ...pulse(a + .01, a + T, k), ...pulse(b + .01, b + T, k)];
  const degrees = [...law, ...back].map(([t, a]) => [t, sense * 360 * a]), steps = [0, S].flatMap(o => [[o + TIME.start, 0], [o + TIME.start + TIME.ramp, 1], [o + TIME.start + TIME.ramp + run, 1], [o + TIME.start + go, 0]]);
  return {goal, way, turns, T, S, end: S + T, run, degrees, brake: two(0, S, 1), first: [[-.01, 0], [.01, 0], [.10, 1], [T - .5, 1], [T - .4, 0]], second: [[S - .01, 0], [S + .01, 0], [S + .10, 1], [S + T - .5, 1], [S + T - .4, 0]], steps: [[-1, 0], ...steps]};
}
// Where the brake arms stand and what lifts them. Each is a bent lever: shoe and spring above its pin, a toe
// inward over the plunger of the magnet.
export function brakeAt(q) {
  const {m, zw} = q, k = m.k, r = m.brake[1], pin = [r + .020 * k + .012, zw - .235 * k], toe = [.020 * k, pin[1]], arm = pin[0] - toe[0], top = zw + .175 * k; return {k, r, u: q.D.u + m.dir * m.brake[0], pin, toe, top, stroke: arm * OPEN * Math.PI / 180, spring: {from: -.24 * pin[0], to: .42 * pin[0], long: .66 * pin[0], z: top - .016 * k}};
}
// Ropes on a drum: how far along it they run off, and the angle that leaves to the end of the rope.
export function leads(q) {
  const {drum: d, travel} = q, per = d.lead / (TAU * d.r), shift = travel * per, wide = shift + (2 * d.dead + .5) * d.lead; // breadth of the grooves
  return {per, shift, wide, car: z => -wide / 2 + d.dead * d.lead + (z - q.low) * per, weight: z => -wide / 2 + (d.dead + .5) * d.lead + (z - q.low) * per};
}

export function hoistParts(q) {
  const {m, D, zw} = q, B = brakeAt(q), V = [0, 1, 0], parts = {
    current: {slide: [0, 0, 1], hidden: true}, motor: {turn: [1, 0, 0], at: [D.u, m.gv, zw]}, wheel: {turn: V, at: [D.u, 0, D.z]}, car: {slide: [0, 0, 1], zero: q.rest, limits: [q.low - .002, q.high + .002]}, weight: {slide: [0, 0, 1]},
    plunger: {slide: [0, 0, 1], limits: [0, B.stroke * 1.02]}, 'arm-a': {turn: [1, 0, 0], at: [B.u, m.gv - B.pin[0], B.pin[1]]}, 'arm-b': {turn: [1, 0, 0], at: [B.u, m.gv + B.pin[0], B.pin[1]]}, spring: {stretch: [0, 1, 0], on: 'arm-a', at: [B.u, m.gv + B.spring.from, B.spring.z], length: B.spring.long},
    'contact-1': {turn: [1, 0, 0], at: q.panel?.pin ?? [0, 0, 0]}, 'contact-2': {turn: [1, 0, 0], at: q.panel?.pin ?? [0, 0, 0]}, 'contact-3': {turn: [1, 0, 0], at: q.panel?.pin ?? [0, 0, 0]}};
  for (const p of q.pulleys) parts[p.n] = {turn: V, at: [p.u, p.v, p.z]};
  return {parts, B};
}
const once = f => { const had = new Map(); return o => { const id = o?.lift ?? 'stores'; if (!had.has(id)) had.set(id, f(lift(id))); return had.get(id); }; };
export const hoistWorks = once(q => { const w = build(q, 1), t = trip(q), far = w.at(t.T)['car']; return Math.sign(far) === Math.sign(t.way) ? w : build(q, -1); });
function build(q, sense) {
  const {m, D} = q, {parts, B} = hoistParts(q), t = trip(q, sense), K = panelAt(q), up = [0, 0, 1], links = [
    {name: 'controller to motor', cam: ['current', 'motor'], law: t.degrees},
    {name: 'magnet', cam: ['current', 'plunger'], law: t.brake.map(([s, v]) => [s, v * B.stroke])},
    {name: 'toe a', cam: ['plunger', 'arm-a'], law: [[0, 0], [B.stroke, OPEN]]}, {name: 'toe b', cam: ['plunger', 'arm-b'], law: [[0, 0], [B.stroke, -OPEN]]},
    {name: 'spring', cam: ['plunger', 'spring'], law: [[0, 0], [B.stroke, 2 * (B.spring.z - B.pin[1]) * OPEN * Math.PI / 180]]},
    {name: 'worm', worm: ['motor', 'wheel'], teeth: m.teeth, module: m.module, radius: m.rw, starts: m.starts, width: m.t * 1.0},
    {name: 'car rope', rope: ['wheel', 'car'], radius: D.r, winds: 1}, {name: 'weight rope', rope: ['wheel', 'weight'], radius: D.r, winds: -1}];
  ['first', 'second', 'steps'].forEach((n, i) => { const c = 'contact-' + (i + 1); parts[c] = {turn: [1, 0, 0], at: K.pins[i]}; links.push({name: 'contactor ' + (i + 1), cam: ['current', c], law: t[n].map(([s, v]) => [s, v * K.swing])}); });
  for (const p of q.pulleys) links.push({name: p.n, rope: [p.n, 'car'], radius: p.r, winds: p.winds});
  const top = q.pulleys.length ? {car: q.pulleys[0].z, weight: q.pulleys[2].z} : {car: D.z, weight: D.z}, away = [[-100, 100], [100, -100]];
  if (q.kind === 'sheave') {
    parts['rope-car'] = {stretch: [0, 0, -1], at: [q.c, q.vc, top.car], length: top.car - q.hang}; parts['rope-weight'] = {stretch: [0, 0, -1], at: [q.w, q.vw, top.weight], length: top.weight - q.wTop};
    links.push({name: 'car rope paid out', cam: ['car', 'rope-car'], law: [[q.rest - 100, 100], [q.rest + 100, -100]]}, {name: 'weight rope paid out', cam: ['weight', 'rope-weight'], law: away});
  } else {
    // The ropes run along the drum as they wind; each hangs from a point that goes with the groove, a little out of plumb.
    const l = leads(q), z = q.rest, N = 24, zs = Array.from({length: N + 1}, (_, i) => q.low + q.travel * i / N);
    for (const [n, u, v, end, hang, sg] of [['car', q.c, l.car, l.car(q.high), c => q.hang + (c - z), 1], ['weight', q.w, l.weight, l.weight(q.low), c => q.wTop - (c - z), -1]]) {
      const line = c => { const dv = end - v(c), dz = D.z - hang(c); return {a: Math.atan2(dv, dz), long: Math.hypot(dv, dz)}; }, at = [u, v(z), D.z], r0 = line(z), read = c => sg > 0 ? c : z - c, law = f => zs.map(c => [read(c), f(line(c))]).sort((a, b) => a[0] - b[0]);
      parts['lead-' + n] = {slide: [0, 1, 0], hidden: true}; parts['aim-' + n] = {turn: [1, 0, 0], at, on: 'lead-' + n, hidden: true}; parts['rope-' + n] = {stretch: [0, Math.sin(r0.a), -Math.cos(r0.a)], at, length: r0.long, on: 'aim-' + n};
      links.push({name: n + ' lead', cam: ['car', 'lead-' + n], law: [[q.low - 1, v(q.low - 1) - v(z)], [q.high + 1, v(q.high + 1) - v(z)]]}, {name: n + ' aim', cam: [n, 'aim-' + n], law: law(r => (r.a - r0.a) * 360 / TAU)}, {name: n + ' rope paid out', cam: [n, 'rope-' + n], law: law(r => r.long - r0.long)});
    }
  }
  void up;
  return works({driver: {part: 'current', unit: 'metres', from: 0, to: t.end, rest: 0, secs: t.end, mains: true, by: `the button: brake off, motor of ${m.rpm} turns, there and back`}, parts, links,
    turns: {}, touch: [['frame', 'plunger', 'plunger in the lid of its magnet', {at: [B.u, m.gv, B.toe[1] - .04 * B.k], r: .055 * B.k}], ['plunger', 'arm-a', 'toe on the plunger', {at: [B.u, m.gv - B.toe[0], B.toe[1]], r: .03}], ['plunger', 'arm-b', 'toe on the plunger', {at: [B.u, m.gv + B.toe[0], B.toe[1]], r: .03}]]});
}

// --- controller: where its panel stands, and the pins of its three contactors -----------------------------
// Stores: in the cage of H1528, read there. Passenger: on two bent tubes behind the brake, as in the
// advertisement. The small ones have it in a flat case on the wall of the shaft: inferred.
export function panelAt(q) {
  const k = q.m.k, P = q.id === 'stores' ? {u: 3.98, v: -.10, z: .95, w: .50, h: .62, cage: [3.66, 4.30, -.37, .055, .38, 1.37]} : q.kind === 'drum' ? {u: q.D.u - .42, v: -.52, z: 1.05, w: .56, h: .66} : {u: q.id === 'mail' ? .05 : 0, v: -q.shaft[1] + .035, z: q.D.z + .02, w: .42 * (q.id === 'mail' ? 1 : .8), h: .30};
  const s = P.w / .56, pins = [-1, 0, 1].map(i => [P.u + i * .16 * s, P.v + .030, P.z - .02]); void k; return {...P, s, pins, swing: Math.asin((.0150 + .012 * s) / (.15 * s)) * 180 / Math.PI - .3 /* until carbon meets copper */};
}
