// The board of the two emergency sets on D: for each set its fuses, a switch of two poles, an
// ammeter and a voltmeter, and for each of the two risers a change-over switch.
//
// No picture and no drawing of it is known; it is made like the feeder board by the same makers
// (H1535). The British report: "a separate and distinct installation", which took its current
// from the two sets alone. So no lead from the main dynamos comes here. What could be changed
// over from the main supply (bridge, wireless, arc lamps, signal lights, winches) had its
// switches elsewhere, on its own circuits. The way of the current, two poles side by side: lead
// of the set, fuse, switch, ammeter, upper clip of the change-over switch, its hinge, lead of the
// riser. The lower clips come from the other set, so that one can feed both risers: inferred.
import {works} from '../works.mjs';
import {M, FORM, DEG, outX, stud, pin, eye, grip, instrument, needle, reads} from './_switch-kit.mjs';

export const W = 1.44, TOP = 1.86, LEAD = -.15, SET = .35, RISER = [-.06, .14], HIGH = .60, AMPS = 400, VOLTS = 130; // leads: x, y of the sets either way, y of the risers, z
const POLE = .045, SIDES = {s: -.36, p: .36}, DIAL = {z: 1.63, R: .075, deep: .12, out: .15}, MAIN = {z: 1.26, clip: 1.40, x: .05}, FUSE = [1.02, 1.16], TURN = {z: .87, throw: .09, x: .05};
const parts = {}, drives = {}, touch = [];
for (const [k, v] of Object.entries(SIDES)) {
  Object.assign(parts, {[`main-${k}`]: {turn: [0, 1, 0], at: [MAIN.x, v, MAIN.z]}, [`turn-${k}`]: {turn: [0, 1, 0], at: [TURN.x, v, TURN.z]}, [`amps-${k}`]: {turn: [-1, 0, 0], at: [DIAL.deep - .012, v - DIAL.out, DIAL.z - DIAL.R * .32], zero: -45}, [`volts-${k}`]: {turn: [-1, 0, 0], at: [DIAL.deep - .012, v + DIAL.out, DIAL.z - DIAL.R * .32], zero: -45}});
  drives[`main-${k}`] = {part: `main-${k}`, unit: 'degrees', from: 0, to: 75, rest: 0, secs: .5, by: 'by hand'};
  drives[`turn-${k}`] = {part: `turn-${k}`, unit: 'degrees', from: 0, to: 180, rest: 0, secs: 1, by: 'by hand: from its own set, above, to the other set, below'};
  drives[`amps-${k}`] = {part: `amps-${k}`, unit: 'degrees', from: -45, to: 45, rest: -45, secs: 1, by: 'the current of its set'}; drives[`volts-${k}`] = {part: `volts-${k}`, unit: 'degrees', from: -45, to: 45, rest: -45, secs: 1, by: 'the pressure of its set'};
  touch.push([`main-${k}`, 'frame', 'its pin in the hinges', {at: [MAIN.x, v, MAIN.z], r: .08}], [`main-${k}`, 'frame', 'the blades in their clips', {at: [MAIN.x, v, MAIN.clip], r: .08}], [`turn-${k}`, 'frame', 'its pin in the hinges', {at: [TURN.x, v, TURN.z], r: .07}]);
  for (const s of [-1, 1]) touch.push([`turn-${k}`, 'frame', 'the blades in their clips', {at: [TURN.x, v, TURN.z + s * TURN.throw], r: .07}]);
}
const {'main-s': driver, ...rest} = drives;

export default {
  name: 'emergency-switchboard', label: 'Switchboard of the two emergency dynamos',
  evidence: 'The Shipbuilder 1911, p0301, two sets of 30 kW on D; British report, electrical installation: a separate and distinct circuit fed by these two. Pieces after H1535, the feeder board of the same installation', status: 'inferred',
  note: 'No picture of this board is known. That it stood here, its size and its order are inferred. That either set can be thrown on either riser is inferred too. No lead from the main dynamos ends here: the British report calls the circuit separate and distinct.',
  mount: 'floor', budget: 9000, wear: 1, material: M.slate,
  options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 3}, far: {with: {form: 'far'}, at: 10}},
  joints: {'set-s': [LEAD, -SET, HIGH], 'set-p': [LEAD, SET, HIGH], 'riser-s': [LEAD, RISER[0], HIGH], 'riser-p': [LEAD, RISER[1], HIGH]},
  look: [.05, 0, 1.25], works: works({parts, links: [], driver, drives: rest, touch}),
  draw(g, p) {
    const F = FORM[p.with.form] ?? FORM.plain, H = W / 2, b = o => F.bevel && {bevel: o ?? F.bevel}, box = (x0, y0, z0, x1, y1, z1, o = {}) => g.box([x0, Math.min(y0, y1), z0], [x1, Math.max(y0, y1), z1], o || {});
    // Frame of angle iron with a stay each side to the floor, black plate below, two slabs.
    g.mat(M.iron); for (const s of [-1, 1]) { box(-.09, s * H, 0, -.082, s * (H - .05), TOP); box(-.09, s * H, 0, -.03, s * (H - .006), TOP); box(-.34, s * (H - .05), 0, -.03, s * (H - .042), .05); g.tube([[-.32, s * (H - .046), .03], [-.09, s * (H - .046), 1.1]], .009, F.wire); }
    for (const z of [.02, .70, 1.80]) box(-.09, -H, z, -.03, H, z + .006); box(-.05, -H, 0, .012, H, .09); box(-.012, -H, .09, 0, H, .72);
    g.mat(M.slate); for (const s of [-1, 1]) box(-.03, s * .001, .725, 0, s * H, TOP, b());
    g.mat(M.brass); box(-.006, -H, .712, .010, H, .725, b(.003)); if (!F.far) for (const s of [-1, 1]) for (const y of [.03, H - .03]) for (const z of [.76, 1.82]) stud(g, [0, s * y, z], .010, .020, F.small);

    for (const [k, v] of Object.entries(SIDES)) {
      const riser = RISER[k === 's' ? 0 : 1], lead = Math.sign(v) * SET;
      instrument(g, F, v - DIAL.out, DIAL.z, DIAL.R, DIAL.deep); instrument(g, F, v + DIAL.out, DIAL.z, DIAL.R, DIAL.deep);
      for (const s of [-1, 1]) {
        const y = v + s * POLE; if (F.far) { g.mat(M.china); box(.030, y - .013, FUSE[0], .056, y + .013, FUSE[1]); continue; }
        // Hinges and clips: two leaves to each blade.
        g.mat(M.copper); const post = (z, x = MAIN.x) => { box(0, y - .014, z - .014, .010, y + .014, z + .014); for (const q of [-1, 1]) box(.010, y + q * .0035, z - .011, x + .008, y + q * .0065, z + .011); };
        for (const z of [MAIN.z, MAIN.clip, TURN.z, TURN.z + TURN.throw, TURN.z - TURN.throw]) post(z);
        // The fuse: china between two caps.
        for (const z of FUSE) box(0, y - .013, z - .012, .030, y + .013, z + .012, b(.001)); g.mat(M.china); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [.030, y, FUSE[0] - .012], flip: false}, () => g.turn([[.0003, 0], [.012, .001], [.014, .030], [.014, .134], [.012, .163], [.0003, .164]], F.round / 2 | 0));
        // Behind the slab, from lead to fuse, switch, instrument, change-over and riser.
        g.mat(M.copper); const run = (list, r = .0075) => g.tube(list, r, F.wire), back = (z, x = -.05) => [[0, y, z], [x, y, z]], e = s * .016;
        run([[LEAD, lead + e, HIGH + .05], [LEAD, lead + e, .70], [-.075, y + s * .030, .72], [-.075, y + s * .030, FUSE[0]], [-.040, y, FUSE[0]], [-.001, y, FUSE[0]]]);
        // From the other set: off its down lead, across, and to the lower clips.
        { const n = (k === 's' ? 0 : 2) + (s < 0 ? 0 : 1), X = -.215 - .02 * n, Z = 1.10 + .035 * n, from = -v + (s < 0 ? -.11 : .12); run([[s < 0 ? -.11 : -.13, from, Z], [X, from, Z], [X, y, Z], [X, y, TURN.z - TURN.throw], [-.001, y, TURN.z - TURN.throw]]); } run([...back(FUSE[1]), [-.05, y, MAIN.z], [-.001, y, MAIN.z]]);
        if (s < 0) { run([...back(MAIN.clip), [-.05, v - DIAL.out - .024, 1.49], [-.001, v - DIAL.out - .024, 1.50]]); run([[-.001, v - DIAL.out + .024, 1.50], [-.11, v - DIAL.out + .024, 1.50], [-.11, v - .11, TURN.z + TURN.throw], [-.11, y, TURN.z + TURN.throw], [-.001, y, TURN.z + TURN.throw]]); } else run([...back(MAIN.clip, -.13), [-.13, v + .12, 1.36], [-.13, v + .12, TURN.z + TURN.throw], [-.13, y, TURN.z + TURN.throw], [-.001, y, TURN.z + TURN.throw]]);
        run([[0, y, TURN.z], [-.17 - .02 * s, y, TURN.z], [-.17 - .02 * s, riser + e, TURN.z - .03], [LEAD, riser + e, HIGH + .09], [LEAD, riser + e, HIGH + .05]]); void 0;
        for (const y0 of [lead, riser]) { g.mat(M.copper); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [LEAD, y0 + e, HIGH], flip: false}, () => g.turn([[.0145, 0], [.0145, .035], [.009, .042], [.009, .060], [.0003, .060]], F.round / 2 | 0)); }
        // The voltmeter lies across both poles.
        run([[-.002, v + DIAL.out + s * .024, 1.50], [-.03, v + DIAL.out + s * .024, 1.50], [-.03, v + s * .02, MAIN.z + .03], [-.05, y, MAIN.z]], .003);
      }
      // Where the leads hang from: a wooden cleat across the irons.
      if (!F.far) { g.mat(M.bright); for (const D of [-1, 1]) for (const s of [-1, 1]) stud(g, [0, v + D * DIAL.out + s * .024, 1.50], .008, .022, F.small); }
      // Labels under each switch.
      if (!F.far) g.mat(M.china); for (const z of F.far ? [] : [1.215, .735]) box(.001, v - .045, z, .004, v + .045, z + .022);
      for (const [name, y] of [[`amps-${k}`, v - DIAL.out], [`volts-${k}`, v + DIAL.out]]) p.move(name, () => needle(g, F, DIAL.deep - .012, y, DIAL.z, DIAL.R, -45));
      // Two blades on one pin, tied by a bar of ebonite that carries the handle.
      for (const [name, z, x, l] of [[`main-${k}`, MAIN.z, MAIN.x, MAIN.clip - MAIN.z], [`turn-${k}`, TURN.z, TURN.x, TURN.throw]]) p.move(name, () => {
        g.mat(M.copper); for (const s of [-1, 1]) { const y = v + s * POLE; box(x - .008, y - .0033, z - .008, x + .008, y + .0033, z + l + .012); }
        g.mat(M.bright); if (!F.far) for (const s of [-1, 1]) pin(g, x, v + s * POLE - .009, v + s * POLE + .009, z, .0045, F.small);
        // What is thrown over has its handle in line with the blades, or it would strike the slab.
        if (l === TURN.throw) { const e = z + l + .012; g.mat(M.copper); for (const s of [-1, 1]) box(x - .008, v + s * POLE - .0033, e, x + .008, v + s * POLE + .0033, e + .026); g.mat(M.rubber); box(x - .009, v - POLE - .012, e + .012, x + .009, v + POLE + .012, e + .030, b(.002)); g.mat('store/ebonised'); grip(g, [x, v, e + .030], [x, v, e + .115], .012, F.near ? 12 : 7); return; }
        const at = z + l * .58; g.mat(M.rubber); box(x + .008, v - POLE - .012, at - .009, x + .024, v + POLE + .012, at + .009, b(.002)); g.mat('store/ebonised'); grip(g, [x + .024, v, at], [x + .115, v, at], .013, F.near ? 12 : F.far ? 4 : 7);
      });
    }
    // Bar on the head of the irons, by which the board is held to the bulkhead behind.
    g.mat(M.iron); for (const s of [-1, 1]) box(-.53, s * (H - .10), 1.70, -.082, s * (H - .106), 1.74); void DEG; void eye; void outX;
  },
};
export {reads};
