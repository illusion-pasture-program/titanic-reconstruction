// The wheel on the docking bridge: a small wheel on a bronze standard, a pair of bevel wheels in its
// head, and a spindle down through the standard and the platform into the gear box that hangs under
// it (trades/steering.mjs, steering/after-wheel-gear). From there shafts go to the hand gear.
//
// st0402, Titanic from the boat deck: a pale wheel about .65 across close behind the compass; the
// dark box below. The Shipbuilder 1911, p. 124: worked from the docking bridge by hand. The form of
// the standard, the equal bevels and the brake on the shaft are inferred. While the bridge steers
// the couplings below are out and this wheel stands still. Page: crew/props/bridge-dock-wheel.md.
// Origin on the planks, on the middle of the spindle; x towards the man at the wheel.
import {works} from '../works.mjs';
import {handWheel} from '../bridge/hand-wheel.mjs';
import {BRASS, GUN, PI, bush, handwheel, lathe, nut, ringOf, rod} from '../bridge/shapes.mjs';

export const H = .87, REACH = .185, R = .325, THROUGH = .090 /* where the spindle of the box begins, under the planks */, SHAFT = .0135, SPINDLE = .025;
const MITRE = {teeth: [24, 24], module: .004, width: .018}, r = 24 * MITRE.module / 2, OUT = [1, 0, 0], UP = [0, 0, 1], DOWN = [0, 0, -1], TURNS = 22 / 360 * 38; // the hand gear's worm and its swing: steering/numbers.mjs
let made; const train = () => made ??= works({
  driver: {part: 'wheel', unit: 'turns', from: -TURNS, to: TURNS, rest: 0, secs: 12, by: 'two men at the wheel, when the bridge no longer steers'},
  parts: {wheel: {turn: [-1, 0, 0], at: [r, 0, H]}, spindle: {turn: DOWN, at: [0, 0, H - r]}},
  links: [{gear: ['wheel', 'spindle'], type: 'bevel', ...MITRE, name: 'bevels in the head'}],
  touch: [['wheel', 'frame', 'shaft in its long bearing', {at: [.105, 0, H], r: .055}], ['spindle', 'frame', 'spindle in the neck of the standard', {at: [0, 0, H - .125], r: .05}], ['spindle', 'frame', 'spindle in the foot', {at: [0, 0, .01], r: .06}]],
});
export default {
  name: 'bridge-dock-wheel', label: 'Steering wheel on the docking bridge', evidence: 'st0402; The Shipbuilder 1911, p. 124', status: 'inferred', ship: 'Titanic', note: 'Place and size of the wheel from the photograph and the plan; standard, bevels and brake inferred',
  mount: 'floor', budget: 24000, wear: 3, material: GUN, options: {form: 'plain', open: false}, forms: {far: {with: {form: 'far'}, at: 6, budget: 2600}}, joints: {spindle: [0, 0, -THROUGH]}, look: [REACH, 0, H], photos: [],
  works: train,
  draw(g, p) {
    const far = p.with.form === 'far', n = v => far ? Math.max(6, Math.round(v * .26)) : v, z0 = H - .100, z1 = H + .062; g.step = .5;
    // Standard: hollow, its foot bolted through the planks.
    g.mat(GUN); g.turn([[.032, 0], [.150, 0], [.150, .016], [.142, .021], [.085, .030], [.062, .052], [.050, .100], [.044, .30], [.041, .55], [.043, z0 - .055], [.052, z0 - .044], [.052, z0 - .030], [.046, z0 - .022], [.060, z0 - .006], [.090, z0], [.094, z0 + .004], [.094, z0 + .014], [.088, z0 + .018], [.088, z1 - .010], [.096, z1 - .006], [.096, z1], ...p.with.open ? [[.080, z1], [.080, z0 + .010], [.026, z0 + .010], [.026, z0 - .050], [.032, z0 - .055], [.032, 0]] : [[.080, z1], [.080, z0 + .010], [.026, z0 + .010], [.026, z0 - .050], [.032, z0 - .055], [.032, 0]]], n(40));
    if (!far) for (const [x, y] of ringOf(6, .122, PI / 6)) nut(g, [x, y, .0245], UP, .010, .011);
    // Lid, held by six screws, with an oil cup.
    if (!p.with.open) { g.mat(GUN); g.turn([[.096, z1 + .0004], [.096, z1 + .008], [.090, z1 + .012], [.060, z1 + .028], [.028, z1 + .036], [.012, z1 + .037], [0, z1 + .037]], n(36)); if (!far) { for (const [x, y] of ringOf(6, .087)) nut(g, [x, y, z1 + .0125], UP, .0045, .005); g.mat(BRASS); lathe(g, [0, 0, z1 + .037], UP, [[.006, 0], [.006, .005], [.011, .007], [.011, .020], [.0125, .021], [.0125, .025], [0, .027]], 14); } }
    // The long bearing of the shaft, and a clamp round it: a block of wood drawn on by a small wheel, so that the sea does not turn her.
    g.mat(GUN); bush(g, [0, 0, H], OUT, SHAFT + .0003, .034, .082, .132, n(28)); bush(g, [0, 0, H], OUT, .033, .050, .084, .092, n(28)); if (!far) for (const [y, z] of ringOf(4, .042, PI / 4)) nut(g, [.092, y, H + z], OUT, .0045, .005);
    g.mat(BRASS); bush(g, [0, 0, H], OUT, SHAFT + .0002, .024, .1322, .137, n(22));
    if (!far) { g.mat(BRASS); lathe(g, [.112, 0, H - .033], DOWN, [[.012, -.002], [.012, .020], [.009, .023], [.006, .023], [.006, .050], [0, .050]], 14); handwheel(g, [.112, 0, H - .083], DOWN, .032, {n: 18}); }
    p.move('wheel', () => { g.mat(BRASS); rod(g, [0, 0, H], OUT, SHAFT, r - .016, REACH + .03, n(18)); bush(g, [0, 0, H], OUT, SHAFT, .023, r + .0002, r + .014, n(18)); p.works.teeth(g, 'wheel', {link: 'bevels in the head', far, rim: .014}); handWheel(g, [REACH, 0, H], R, {far, lined: true, wood: 'store/teak-weathered'}); });
    p.move('spindle', () => {
      g.mat('store/steel-turned'); rod(g, [0, 0, 0], UP, .017, -THROUGH + .03, H - r + .004, n(18)); g.mat(BRASS); bush(g, [0, 0, 0], UP, .0168, .028, H - r - .014, H - r - .0002, n(20)); p.works.teeth(g, 'spindle', {link: 'bevels in the head', far, rim: .014});
      g.mat('store/steel-oiled'); rod(g, [0, 0, 0], UP, SPINDLE, -THROUGH, .018, n(18)); if (!far) nut(g, [SPINDLE - .001, 0, -.075], OUT, .005, .005); // the sleeve in which the spindle of the box ends, with its key screw
    });
  },
};
