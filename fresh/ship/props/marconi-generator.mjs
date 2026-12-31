// The motor-generator of the 5 kW set with the rotary disc discharger on its shaft. The
// ship's 100 volts drive the motor; the generator gives 300 volts alternating at 70 cycles;
// the disc at the motor's end carries 16 copper studs past two fixed electrodes, and stands
// in a teak box that muffles the spark. On the wreck the lid of that box stands open, and
// both machines still have their lifting eyes.
//
// Measured in words (AWA Review 25, p. 58): steel disc 10 inches across, 16 studs standing
// 1 inch out of both faces, insulating coupling of rubber, 2100 turns a minute: 16 x 2100 /
// 60 = 560 sparks a second. Every other size is scaled from Fig. 35 by that disc and by the
// box that holds it, within a tenth to a sixth. x forward: generator before, disc abaft.
import {works} from '../works.mjs';
import {mains} from '../engine-log.mjs';
import {place} from '../core.mjs';
import {BRASS, EBONITE, up, out, right, left, terminal, TAU} from './_marconi.mjs';

const Z = .335, IRON = 'store/black-paint', STEEL = 'store/steel-turned', BED = .075, RIM = .568; // rim of the box: over the top of the motor, so that the open lid lies clear of it
export const DISC = {x: -.560, r: .127, studs: 16, out: .0254, turns: 2100}, AFT = [-.68, -.44];
const aft = (x, y, z) => ({X: [0, -1, 0], Y: [0, 0, 1], Z: [-1, 0, 0], o: [x, y, z], flip: false});

export default {
  name: 'marconi-generator', label: 'Motor-generator with rotary disc discharger',
  evidence: 'AWA Review 25 (2012), Fig. 35 (the makers’ 5 kW set) and the text on it; Figs 46 to 48, the wreck in 2001 and 2005', status: 'maker', ship: 'Titanic',
  note: 'Disc, studs, coupling and speed as described by the makers; frames, bed and box scaled from their picture within a sixth. That the disc is at the after end and the lid stands open is from the wreck. Windings and brushes are drawn only where the openings show them.',
  mount: 'floor', budget: 16000, wear: 1, material: IRON,
  options: {lid: 0}, joints: {mains: [-.10, -.215, .146], power: [.24, -.235, .146], spark: [DISC.x, -.17, Z], ear: [DISC.x, .17, Z]}, look: [-.05, 0, .3],
  works: works({parts: {shaft: {turn: [1, 0, 0], at: [0, 0, Z]}, lid: {turn: [0, 1, 0], at: [AFT[1] + .006, 0, RIM]}}, links: [],
    touch: [['frame', 'shaft', 'its bearing in the motor’s end shield', {at: [-.45, 0, Z], r: .07}], ['frame', 'shaft', 'its bearing in the generator’s end shield', {at: [.40, 0, Z], r: .05}], ...[.11, -.11].map(y => ['frame', 'lid', 'its hinge', {at: [AFT[1] + .006, y, RIM], r: .045}])],
    driver: {part: 'shaft', unit: 'turns', from: 0, to: 1, rest: 0, secs: 60 / DISC.turns, runs: DISC.turns, log: mains(DISC.turns), by: 'the ship’s mains through the starter'},
    drives: {open: {part: 'lid', unit: 'degrees', from: 0, to: 88, rest: 0, secs: 3, by: 'the operator, to dress the studs'}}}),
  photos: [],
  draw(g, p) {
    g.step = .3; g.mat(IRON);
    // Bedplate with feet and holding-down bolts.
    g.box([-.42, -.200, 0], [.40, .200, BED], {bevel: .008}); g.box([-.40, -.180, BED - .002], [.38, .180, BED + .012], {bevel: .004}); for (const x of [-.36, .34]) for (const s of [1, -1]) { g.box([x - .035, s * .195, 0], [x + .035, s * .245, .022], {bevel: .004}); g.mat('store/steel-forged'); g.at(up(x, s * .222, .022), () => g.turn([[.013, 0], [.013, .010], [.008, .011], [.008, .018], [0, .019]], 6, {crease: 10})); g.mat(IRON); }
    // The two frames: rolled ring with a band at each end, bell shields with four openings.
    const ring = (a, b, R) => g.at(out(a, 0, Z), () => g.turn([[R - .03, 0], [R - .004, 0], [R, .004], [R, .030], [R - .008, .034], [R - .008, b - a - .034], [R, b - a - .030], [R, b - a - .004], [R - .004, b - a], [R - .03, b - a]], 48));
    ring(.02, .31, .235); ring(-.40, -.03, .215);
    const shield = (frame, R, bulge) => g.at(frame, () => {
      g.turn([[R, -.002], [R - .012, .020], [R - .040, bulge - .008], [.150, bulge]], 48); g.turn([[.060, bulge + .012], [.052, bulge + .040], [.046, bulge + .046], [0, bulge + .046]], 28); g.turn([[.085, bulge], [.062, bulge + .010], [.060, bulge + .012]], 32);
      for (let k = 0; k < 4; k++) { const a0 = k * TAU / 4 + .30, a1 = a0 + .36, at = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z], n = 4, rows = [[.150, bulge], [.118, bulge + .002], [.085, bulge]].map(([r, z]) => Array.from({length: n + 1}, (_, i) => at(r, a0 + (a1 - a0) * i / n, z))); g.loft(rows); }
      // What the openings show: the ends of the coils and the dark behind them.
      g.mat('store/copper-dull'); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.at(place(0, 0, 0, a), () => g.tube([[.092, 0, bulge - .05], [.110, .006, bulge - .024], [.140, .010, bulge - .03]], .007, 5)); } g.mat('store/void'); g.turn([[.152, bulge - .060], [0, bulge - .0601]], 24); g.mat(IRON);
    });
    shield(out(.31, 0, Z), .235, .055); shield(aft(-.40, 0, Z), .215, .030);
    // Joint between them, feet, lifting eyes, name plates, terminal boxes.
    g.at(out(-.03, 0, Z), () => g.turn([[.207, 0], [.150, .010], [.150, .040], [.227, .050]], 40));
    for (const [a, b, R] of [[.05, .28, .235], [-.37, -.06, .215]]) { for (const s of [1, -1]) g.box([a, s * .085, BED + .01], [b, s * .185, Z - Math.sqrt(R * R - .135 ** 2) + .02], {bevel: .004}); const x = (a + b) / 2; g.at(up(x, 0, Z + R - .003), () => g.turn([[.022, 0], [.022, .008], [.012, .012], [.010, .020]], 16)); g.tube(Array.from({length: 17}, (_, i) => { const t = i / 16 * TAU; return [x, .021 * Math.sin(t), Z + R + .036 - .021 * Math.cos(t)]; }), .0065, 8); }
    for (const x of [-.10, .24]) { const R = x > 0 ? .235 : .215; g.mat(IRON); g.box([x - .055, -R * .80, Z - .19], [x + .055, -R - .030, Z - .06], {bevel: .004}); g.mat(BRASS); g.box([x - .035, -R - .0295, Z - .11], [x + .035, -R - .0305, Z - .075], {bevel: .0003}); }
    // Greaser cups on the bearings.
    for (const [x, d] of [[.388, 1], [-.462, -1]]) { g.mat(BRASS); g.at(up(x - d * .012, 0, Z + .046), () => g.turn([[.006, -.004], [.006, .010], [.013, .012], [.013, .028], [.010, .031], [0, .032]], 14)); }
    // Box of the discharger: after bracket, floor, sides; its front board is slotted for the shaft.
    const [a, b] = AFT, T = .016, y = .185, foot = Z - .175, rim = RIM; g.mat(IRON); g.box([-.67, -.13, 0], [-.45, .13, .020], {bevel: .004}); for (const s of [1, -1]) g.box([-.60, s * .10, .018], [-.52, s * .12, foot + .002], {bevel: .003});
    g.mat('store/teak'); g.box([a, -y, foot], [b, y, foot + T], {bevel: .002}); for (const s of [1, -1]) g.box([a, s * y, foot + T], [b, s * (y - T), rim], {bevel: .002}); g.box([a, -y + T, foot + T], [a + T, y - T, rim], {bevel: .001}); g.box([b - T, -y + T, foot + T], [b, -.030, rim], {bevel: .001}); g.box([b - T, .030, foot + T], [b, y - T, rim], {bevel: .001}); g.box([b - T, -.031, foot + T], [b, .031, Z - .030]);
    // Fixed electrodes: copper bars in ebonite pillars, at both sides of the ring of studs.
    for (const s of [1, -1]) { g.mat(EBONITE); g.at((s > 0 ? left : right)(DISC.x, s * (y - T), Z), () => g.turn([[.028, 0], [.026, .010], [.016, .016], [.016, .026], [0, .026]], 18)); g.mat('store/copper-polished'); g.at((s > 0 ? right : left)(DISC.x, s * (y - .046), Z), () => g.turn([[0, -.002], [.009, 0], [.009, .064], [0, .066]], 14)); g.mat(BRASS); terminal(g, (s > 0 ? right : left)(DISC.x, s * (y + .012), Z), 1.4); }
    p.move('shaft', () => {
      g.mat(STEEL); g.at(out(-.625, 0, Z), () => g.turn([[0, 0], [.016, .002], [.016, .118], [0, .118]], 16)); g.at(out(-.480, 0, Z), () => g.turn([[.018, 0], [.018, .024]], 16)); g.at(out(.400, 0, Z), () => g.turn([[.018, 0], [.018, .010], [0, .012]], 16));
      g.mat('store/rubber-black'); g.at(out(-.512, 0, Z), () => g.turn([[.016, 0], [.045, .001], [.045, .013], [.016, .014]], 24)); g.mat(STEEL); for (const x of [-.520, -.498]) g.at(out(x, 0, Z), () => g.turn([[.016, 0], [.046, 0], [.046, .008], [.016, .008]], 24));
      g.at(out(DISC.x - .004, 0, Z), () => { g.mat(STEEL); g.turn([[.016, -.012], [.034, -.011], [.036, 0], [DISC.r - .001, 0], [DISC.r, .001], [DISC.r, .007], [DISC.r - .001, .008], [.036, .008], [.034, .019], [.016, .020]], 48); g.mat('store/copper-polished'); for (let i = 0; i < DISC.studs; i++) { const t = i / DISC.studs * TAU; for (const [z0, z1] of [[-DISC.out, .001], [.007, .008 + DISC.out]]) g.at(place((DISC.r - .016) * Math.cos(t), (DISC.r - .016) * Math.sin(t), 0), () => g.turn([[0, z0], [.0055, z0 + .001], [.0065, z0 + .002], [.0065, z1 - .002], [.0055, z1 - .001], [0, z1]], 10)); } });
    });
    // The lid, hinged at the motor's side: a deep box itself.
    p.move('lid', () => { g.mat('store/teak'); const z0 = rim + .001, z1 = rim + .090; g.box([a - .003, -y - .003, z1 - T], [b + .003, y + .003, z1], {bevel: .002}); for (const s of [1, -1]) g.box([a - .003, s * (y + .003), z0], [b + .003, s * (y - T), z1 - T], {bevel: .001}); g.box([a - .003, -y + T, z0], [a + T, y - T, z1 - T], {bevel: .001}); g.box([b - T, -y + T, z0], [b + .003, y - T, z1 - T], {bevel: .001}); });
    g.mat(BRASS); for (const s of [1, -1]) g.at(right(b + .006, s * .11 - .03, rim), () => g.turn([[.005, 0], [.005, .06], [0, .0605]], 10));
  },
};
