// The air pump of the pneumatic tube: an electric motor of half a horsepower and a fan in a cast
// casing on one bed plate, the suction pipe coming down into the eye of the fan, the outlet
// upward with a wire guard, and the motor's switch on the wall in front of it.
//
// Known: lot 3650 of the 1935 sale of Olympic, a Reid system with a motor and blower of half a
// horsepower in the lift gear house; suction, by the builder's specification (P. Stephenson).
// Form after small fan sets of the time.
// Axes: x forward to the wall of the wireless room, y along the shaft from the fan to the motor,
// z up from the deck. The pipe stands over 0, 0.
import {place} from '../core.mjs';

export const BLOWER = {inlet: .62, wall: .50, switch: [-.42, 1.42]};
const IRON = 'store/green-grey-paint', B = 'store/brass-lacquered', C = .30, F = .165, along = (o, x = [1, 0, 0]) => ({X: x, Y: [x[2], 0, -x[0]], Z: [0, 1, 0], o, flip: false});

export default {
  name: 'purser-tube-blower', label: 'Air pump of the pneumatic tube',
  evidence: '1935 sale of Olympic, lot 3650: Reid system, ½ h.p. motor and blower in the lift gear house; suction: P. Stephenson, Encyclopedia Titanica thread 17039', status: 'sister', ship: 'Olympic',
  note: 'That it stood here and its power are the catalogue’s. The form is inferred from small fan sets of the time; the exact place in the house is not known.',
  mount: 'floor', budget: 6500, wear: 1, material: IRON, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 6, budget: 1000}},
  joints: {inlet: [0, 0, BLOWER.inlet], feed: [BLOWER.wall - .05, BLOWER.switch[0], BLOWER.switch[1] + .13]}, look: [0, .25, .3], photos: [],
  moving: {shaft: {how: 'turn', at: [0, .25, C], axis: [0, 1, 0], from: 0, to: 360, rest: 0}, lever: {how: 'turn', at: [BLOWER.wall - .075, BLOWER.switch[0], BLOWER.switch[1] - .02], axis: [0, 1, 0], from: 0, to: 70, rest: 0}},
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 12 : 32, b = far ? 0 : .004; g.step = .5; g.mat(IRON);
    const bolt = (x, y, z) => far || g.at(place(x, y, z), () => g.turn([[.011, 0], [.011, .007], [.006, .008], [.006, .013], [0, .014]], 6));
    g.box([-.20, .02, 0], [.20, .64, .035], {bevel: b, skip: '-z'}); for (const x of [-.175, .175]) for (const y of [.05, .61]) bolt(x, y, .035);
    // Casing of the fan: a spiral, wider toward its outlet, which goes up on the after side.
    const S = far ? 14 : 40, spiral = Array.from({length: S + 1}, (_, i) => { const t = i / S, a = Math.PI - t * 1.75 * Math.PI, r = F * (.86 + .34 * t); return [r * Math.cos(a), C + r * Math.sin(a)]; }).map(([x, z]) => [x, Math.max(z, .06)]);
    const y0 = .075, y1 = .175; g.loft(spiral.map(([x, z]) => [[x, y0, z], [x, y1, z]]), {both: true, uv: (i, j) => [i * .025, j * .1]});
    for (const [y, flip] of [[y0, true], [y1, false]]) { g.fill([...spiral].map(([x, z]) => [x, z]), ([x, z]) => [x, y, z], {flip}); g.fill([...spiral].map(([x, z]) => [x, z]), ([x, z]) => [x, y, z], {flip: !flip}); }
    g.box([-.045, y0 + .01, .034], [.045, y1 - .01, .15], {bevel: 0});
    // Outlet: a short square neck with a flange and a guard of wire.
    const [ox] = spiral.at(-1), oz = C + .20; void ox; g.box([-.200, y0, C], [-.128, y1, oz], {bevel: 0}); g.box([-.214, y0 - .014, oz], [-.114, y1 + .014, oz + .012], {bevel: b / 2}); if (!far) { g.mat('store/iron-japanned'); for (let i = 1; i < 7; i++) g.tube([[-.200 + .072 * i / 7, y0, oz + .014], [-.200 + .072 * i / 7, y1, oz + .014]], .0012, 4); for (let i = 1; i < 8; i++) g.tube([[-.200, y0 + .1 * i / 8, oz + .015], [-.128, y0 + .1 * i / 8, oz + .015]], .0012, 4); g.mat(IRON); }
    // Suction: elbow from the eye of the fan up to the pipe.
    const el = [[0, y0, C], [0, y0 - .012, C]]; for (let i = 0; i <= (far ? 3 : 8); i++) { const t = i / (far ? 3 : 8) * Math.PI / 2; el.push([0, .055 - .055 * Math.sin(t), C + .055 - .055 * Math.cos(t)]); } el.push([0, 0, BLOWER.inlet]); g.mat(B); g.tube(el, .026, far ? 8 : 18); g.mat(IRON); g.at(along([0, y0, C]), () => g.turn([[.055, -.010], [.056, -.009], [.056, 0]], n)); g.at(along([0, y0 - .010, C]), () => g.turn([[.026, -.001], [.056, 0]], n)); g.mat(B); g.at(place(0, 0, BLOWER.inlet - .035), () => g.turn([[.026, 0], [.038, .001], [.038, .024], [.023, .025]], far ? 8 : 18)); // its face down to the bore: the pipe sits on it
    // The motor: ring frame, two end shields, feet, a terminal box, an oiler on each bearing.
    g.mat(IRON); g.at(along([0, .45, C]), () => { g.turn([[.060, -.150], [.095, -.146], [.108, -.128], [.128, -.120], [.130, -.114], [.130, .114], [.128, .120], [.108, .128], [.095, .146], [.060, .150], [0, .152]], n); });
    if (!far) for (const y of [.318, .582]) for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI; g.mat('store/void'); g.at(along([.078 * Math.cos(a), y < .4 ? .3045 : .5955, C + .078 * Math.sin(a)]), () => g.turn(y < .4 ? [[0, 0], [.013, .001]] : [[.013, -.001], [0, 0]], 10)); }
    g.mat(IRON); for (const s of [-1, 1]) { g.box([s > 0 ? .06 : -.13, .36, .034], [s > 0 ? .13 : -.06, .54, .22], {bevel: b}); for (const y of [.375, .525]) bolt(s * .142, y, .035); g.box([s > 0 ? .12 : -.165, .36, .034], [s > 0 ? .165 : -.12, .54, .052], {bevel: b / 2}); }
    g.box([.095, .40, C + .055], [.165, .50, C + .125], {bevel: b}); if (!far) { g.mat(B); for (const y of [.330, .570]) g.at(place(0, y, C + .098), () => g.turn([[.006, 0], [.006, .012], [.014, .016], [.014, .034], [.010, .038], [0, .039]], 12)); g.box([-.1325, .40, C - .025], [-.1295, .50, C + .025], {bevel: .0008}); }
    // Shaft with its coupling, between fan and motor.
    p.move('shaft', () => { g.mat('store/steel-turned'); g.at(along([0, .25, C]), () => g.turn([[0, -.072], [.011, -.072], [.011, -.022], [.042, -.021], [.042, -.002], [.036, -.001], [.036, .001], [.042, .002], [.042, .021], [.011, .022], [.011, .054], [0, .054]], far ? 8 : 20)); if (!far) for (let i = 0; i < 4; i++) { const a = i / 4 * 2 * Math.PI; g.at(along([.030 * Math.cos(a), .25, C + .030 * Math.sin(a)]), () => g.turn([[0, -.026], [.005, -.026], [.005, .026], [0, .026]], 6)); } });
    // Switch on the wall, conduit from it to the motor.
    const [sy, sz] = BLOWER.switch, w = BLOWER.wall; g.mat('store/black-paint-cast'); g.box([w - .070, sy - .075, sz - .13], [w, sy + .075, sz + .13], {bevel: b}); g.mat('store/iron-japanned'); g.tube([[w - .045, sy, sz - .13], [w - .045, sy, .12], [w - .045, sy + .04, .06], [w - .045, sy + .10, .045], [w - .045, .40, .045], [w - .06, .445, .05], [.26, .45, .06], [.22, .45, .12], [.21, .45, C + .06], [.19, .45, C + .09], [.165, .45, C + .09]], .010, far ? 5 : 10);
    p.move('lever', () => { g.mat(B); g.box([w - .082, sy - .006, sz - .10], [w - .074, sy + .006, sz - .010], {bevel: far ? 0 : .002}); if (!far) { g.at(along([w - .075, sy, sz - .02]), () => g.turn([[0, -.012], [.012, -.012], [.012, .012], [0, .012]], 14)); g.mat('store/porcelain'); g.at(place(w - .083, sy, sz - .118), () => g.turn([[0, 0], [.009, .003], [.011, .012], [.007, .022], [.004, .026]], 12)); } });
  },
};
