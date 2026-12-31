// The lamp bracket over the operator: a dark pointed boss on the wall with two brass arms,
// one bell of clear glass opening upward and one turned out over the desk. From the boss a
// twisted cord hangs to the fittings on the port wall.
//
// Places and diameters from the plate (rim of the upright glass .145, the turned one .12);
// height of the bells and the arms inferred. Drawn once for both exposures.
import {out, up, TAU} from './_marconi.mjs';

const BRONZE = 'store/bronze-dark', LAMP = 'store/lamp-filament', GLASS = 'store/glass-blown';
const bell = R => { const o = [[.021, 0], [.024, .012], [.026, .040], [.033, .070], [.047, .092], [R, .106]], i = o.map(([r, z]) => [r - .0022, z - (z ? .0006 : 0)]).reverse(); return [...o, ...i]; };
const tilted = (at, a) => ({X: [Math.cos(a), 0, -Math.sin(a)], Y: [0, 1, 0], Z: [Math.sin(a), 0, Math.cos(a)], o: at, flip: false});

export default {
  name: 'marconi-lamp', label: 'Lamp bracket of the operator’s desk',
  evidence: 'st0378 and its uncropped print, AWA Review 25 (2012), Fig. 1', status: 'photograph',
  note: 'Two clear bell glasses on one dark boss, by the plate. Length of the arms, form of the bulbs and the switch are inferred.',
  mount: 'wall', up: 1.5, budget: 5000, wear: 1, material: BRONZE,
  options: {}, joints: {wire: [0, 0, 0], cord: [.030, .030, -.012]}, look: [.09, .02, .05], moving: {},
  photos: [{file: 'evidence/video-every-picture/sources/st0378__commons.jpg', crop: [480, 230, 720, 440], note: 'Titanic, st0378', light: 'day'}],
  draw(g) {
    g.step = .1; g.mat(BRONZE); g.at(out(0, 0, 0), () => g.turn([[.046, 0], [.046, .004], [.041, .008], [.034, .014], [.026, .030], [.015, .046], [.006, .053], [0, .054]], 28));
    const arm = pts => { g.mat('store/brass-lacquered'); g.tube(pts, .0052, 9); };
    const light = (frame, R) => g.at(frame, () => {
      g.mat('store/brass-lacquered'); g.turn([[.006, -.004], [.014, 0], [.0165, .006], [.0165, .026], [.023, .028], [.024, .036], [.022, .038], [.012, .038]], 20);
      g.mat(GLASS); g.at(up(0, 0, .030), () => g.turn(bell(R), 36)); g.mat(GLASS); g.turn([[.010, .040], [.012, .050], [.022, .066], [.026, .082], [.022, .097], [.010, .107], [0, .109]], 20);
      g.mat(LAMP); const loop = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU * 1.5; loop.push([.007 * Math.cos(a), .010 * Math.sin(a) * .5, .052 + .038 * Math.sin(i / 28 * Math.PI)]); } g.tube(loop, .0007, 4);
      g.lamp([0, 0, .080], [1, .72, .42], .8, .02);
    });
    arm([[.030, 0, .004], [.055, 0, .010], [.072, 0, .024], [.076, 0, .048]]); light(up(.076, 0, .050), .0725);
    arm([[.034, .010, 0], [.054, .036, .010], [.072, .072, .032], [.092, .082, .044]]); light(tilted([.096, .082, .045], 1.45), .060);
    g.mat('store/ebonised'); g.at(out(.040, .024, -.012), () => g.turn([[.008, 0], [.008, .006], [.004, .010], [0, .011]], 12));
  },
};
