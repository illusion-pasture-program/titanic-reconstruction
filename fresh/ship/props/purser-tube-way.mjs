// A carrier on its way through the pneumatic tube, from the hand that sends it to where it falls
// out: down from the wireless room to the enquiry office (`way: 0`) or up from there (`way: 1`).
// A hand takes it up, turns it over, for it travels lid last, and holds it in the mouth; the air
// draws it off. It follows every bend of the tube, drops out at the other end by its own weight
// and falls over. Down in the office it pushes the flap open; there too the lid of the bell opens
// for the one that goes up.
//
// The way is that of ship/purser-tube.mjs, to the tenth of a millimetre; the speed follows from the
// half horsepower of the pump (`speed` there). What nobody recorded, the time the hand takes and how
// the carrier falls, is inferred. Origin: the desk under the mouth, and in the office the floor
// under it. x, y, z as in the ship: set it down without a turn.
import {place, add, sub, mul, unit, len} from '../core.mjs';
import {works} from '../works.mjs';
import {FOOT, OUT, TUBES, downward, speed} from '../purser-tube.mjs';
import carrier, {CARRIER} from './purser-tube-carrier.mjs';
import {TERMINAL, flap, lid} from './purser-tube-terminal.mjs';

const DEG = 180 / Math.PI, G = 9.81, L = CARRIER.long, F = CARRIER.felt, UP = [0, 0, 1];
// The board of the office end stands across the ship; a place of its own drawing, in the ship.
const END = [FOOT.x, OUT.wall, FOOT.z], ship = ([x, y, z]) => [END[0] + y, END[1] - x, END[2] + z], END_TURN = -Math.PI / 2;
export const ORIGIN = [[TUBES[0].x, TUBES[0].y, OUT.desk], [FOOT.x, OUT.wall, OUT.floor]];

// What each end is like. rest: where the next carrier stands. lift: height of its middle over that
// while it is turned over. mouth: where the tube takes it. fall: way of the floor it falls on, and
// to which side it then lies down.
const ENDS = [
  {rest: [TUBES[0].x, TUBES[0].y, OUT.desk], lift: .100, mouth: [TUBES[0].x, TUBES[0].y, TUBES[0].mouth - .055], out: ship([TERMINAL.out, -TERMINAL.apart / 2, TERMINAL.down]), floor: OUT.shelf + .006, side: [0, -1, 0]},
  {rest: [FOOT.x + .160, OUT.wall - .100, OUT.shelf], lift: .115, mouth: ship([TERMINAL.out, TERMINAL.apart / 2, TERMINAL.up]), out: [TUBES[1].x, TUBES[1].y, TUBES[1].mouth - .006], floor: OUT.desk, side: [1, 0, 0]},
];
export const BY_HAND = 2.4; // seconds until it is in the mouth; the time is a guess

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// Every place on the way: [u, foot of the carrier, its axis from foot to lid as tilt and bearing].
// u is the metres it would have gone since the start at the speed of the tube, so u / speed is the time.
export function path(i) {
  const e = ENDS[i], v = speed(i), HAND = BY_HAND * v, tube = i ? downward(1).reverse() : downward(0);
  // The line from a little before the mouth to the end where it falls out.
  const line = [sub(e.mouth, mul(UP, .4)), e.mouth, ...tube.slice(1, -1), e.out, sub(e.out, mul(UP, .4))], along = [0]; for (let k = 1; k < line.length; k++) along.push(along[k - 1] + len(sub(line[k], line[k - 1])));
  const at = s => { let k = 1; while (k < line.length - 1 && along[k] < s) k++; const t = (s - along[k - 1]) / (along[k] - along[k - 1]); return add(line[k - 1], mul(sub(line[k], line[k - 1]), t)); };
  const IN = .4 + .060, END_ = along.at(-2), rows = [], put = (u, foot, d) => rows.push({u, foot, tilt: Math.acos(Math.max(-1, Math.min(1, d[2]))) * DEG, flat: Math.hypot(d[0], d[1]) > .02 ? Math.atan2(d[1], d[0]) * DEG : null});
  // In the tube: at each corner of the line, when the foot is there and when the lid is.
  const marks = new Set([IN, END_]); for (const s of along) for (const q of [s, s + L]) if (q > IN && q < END_) marks.add(q); for (let s = IN; s < END_; s += .5) marks.add(s);
  const travel = [...marks].sort((a, b) => a - b).map(s => { const p = at(s); return [HAND + s - IN, p, unit(sub(at(s - L), p))]; }), first = travel.find(([, , d]) => Math.hypot(d[0], d[1]) > .5)[2], b0 = Math.atan2(first[1], first[0]);
  // In the hand: up, over, under the mouth and in.
  const start = add(e.rest, mul(UP, L / 2)), high = add(e.rest, mul(UP, e.lift)), goal = add(at(IN), mul(UP, -L / 2)), below = [goal[0], goal[1], high[2]];
  for (let k = 0; k <= 40; k++) {
    const t = k / 40, a = Math.PI * smooth(.16, .56, t), d = [Math.sin(a) * Math.cos(b0), Math.sin(a) * Math.sin(b0), Math.cos(a)];
    const c = [0, 1, 2].map(j => start[j] + (high[j] - start[j]) * smooth(0, .15, t) + (below[j] - high[j]) * smooth(.56, .76, t) + (goal[j] - below[j]) * smooth(.76, 1, t));
    put(t * HAND, sub(c, mul(d, L / 2)), d); if (k === 0 || a < 1e-6 || Math.PI - a < 1e-6) rows.at(-1).flat = k < 7 ? null : b0 * DEG;
  }
  for (const [u, p, d] of travel.slice(1)) put(u, p, d);
  // Out: the air lets go of it at walking pace, it falls, and lies down on its side.
  const u1 = rows.at(-1).u, v0 = .8, drop = e.out[2] - e.floor, land = (Math.sqrt(v0 * v0 + 2 * G * drop) - v0) / G, OVER = .38, b1 = Math.atan2(e.side[1], e.side[0]) * DEG;
  for (let k = 1; k <= 8; k++) { const t = land * k / 8; put(u1 + v * t, sub(e.out, mul(UP, v0 * t + G * t * t / 2)), UP); if (k > 1) rows.at(-1).flat = b1; }
  // Its foot slips, so its middle comes straight down.
  for (let k = 1; k <= 10; k++) { const a = Math.PI / 2 * (k / 10) ** 2, s = Math.sin(a), c = Math.cos(a), d = add(mul(UP, c), mul(e.side, s)); put(u1 + v * (land + OVER * k / 10), sub([e.out[0], e.out[1], e.floor + c * L / 2 + s * F], mul(d, L / 2)), d); rows.at(-1).flat = b1; }
  // Bearings: where it stands upright any will do, so it keeps that of its neighbour, and turns the short way.
  let last = 0; for (const r of rows) { if (r.flat === null) { r.flat = last; continue; } last = r.flat += 360 * Math.round((last - r.flat) / 360); }
  return {rows, hand: HAND, out: u1, end: rows.at(-1).u, speed: v};
}

const made = [];
const worksOf = i => made[i] ??= (() => {
  const P = path(i), O = ORIGIN[i], from = sub(ENDS[i].rest, O), law = f => { const T = P.rows.map(r => [+r.u.toFixed(4), +f(r).toFixed(5)]); return [[-1, T[0][1]], ...T, [P.end + 1, T.at(-1)[1]]]; };
  const cam = (name, f) => ({name: `way to ${name}`, cam: ['way', name], law: law(f)}), q = k => r => r.foot[k] - ENDS[i].rest[k], h = ship(i ? lid.at : flap.at);
  // The flap goes with the foot of the carrier and shuts behind it; the lid is opened for it and let go.
  const part = i ? 'lid' : 'flap', open = i ? [[0, 0], [P.hand * .04, 0], [P.hand * .20, lid.to], [P.hand + 1, lid.to], [P.hand + 5, 0]] : [[0, 0], [P.out - .60, 0], [P.out - .03, flap.to] /* the air it drives before it throws the flap open */, [P.end - P.speed * .14, flap.to], [P.end, 0]];
  return works({
    parts: {
      way: {slide: [1, 0, 0], hidden: true}, fore: {slide: [1, 0, 0], hidden: true}, port: {slide: [0, 1, 0], on: 'fore', hidden: true}, high: {slide: [0, 0, 1], on: 'port', hidden: true},
      bearing: {turn: [0, 0, 1], at: from, on: 'high', hidden: true}, carrier: {turn: [0, 1, 0], at: from, on: 'bearing'}, [part]: {turn: [1, 0, 0], at: sub(h, O)},
    },
    links: [cam('fore', q(0)), cam('port', q(1)), cam('high', q(2)), cam('bearing', r => r.flat), cam('carrier', r => r.tilt), {name: `way to ${part}`, cam: ['way', part], law: [[-1, 0], ...open, [P.end + 1, 0]]}],
    // Thrown over from one to the other: a carrier goes; then the next one is set ready, at once.
    driver: {part: 'way', unit: 'metres', from: P.end, to: 0, rest: 0, law: {travel: P.end, secs: .2, loss: -4000}, by: 'the next carrier stands ready'},
    drives: {send: {part: 'way', unit: 'metres', mains: true, from: 0, to: P.end, rest: 0, law: {travel: P.end, secs: P.end / P.speed + .1, loss: -10}, by: `taken up by hand, then drawn by the pump at about ${P.speed.toFixed(0)} m a second`}},
  });
})();

export default {
  name: 'purser-tube-way', label: 'Pneumatic tube',
  evidence: 'st0378 (Titanic): both mouths in the wireless room; British inquiry, questions 16644 to 16647; 1935 Olympic sale, lot 3650: pump of half a horsepower', status: 'similar', ship: 'shop tubes ashore',
  note: 'The way below the boat deck, the carrier and the office end are inferred; the speed is worked out from the pump.',
  mount: 'table', budget: 2600, wear: 1, material: 'store/brass-lacquered', options: {form: 'plain', way: 0}, forms: {far: {with: {form: 'far'}, at: 20 /* it stands at one end and its flap works at the other, 17 m off */, budget: 420}},
  joints: {}, look: [0, 0, .1], photos: [],
  works: o => worksOf(o.way),
  draw(g, p) {
    const i = p.with.way, O = ORIGIN[i], far = p.with.form === 'far', still = {with: {form: p.with.form, paper: true}, move: (_, f) => f()};
    p.move('carrier', () => g.at(place(...sub(ENDS[i].rest, O)), () => carrier.draw(g, still)));
    p.move(i ? 'lid' : 'flap', () => g.at(place(...sub(END, O), END_TURN), () => (i ? lid : flap).draw(g, far)));
  },
};
