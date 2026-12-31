// Thermotank: a drum in which steam pipes warm the air (or it goes past them), with its electric fan in the foot.
// H1527, boat deck of Olympic, at the right beside the house: foot with two bolted joints, drum with a flanged
// joint and a round shoulder, flat lid, motor on the side away from the house, two pipes round the foot, a
// flanged duct into the wall of the house.
//
// x toward the motor, -x into the house; +y is the side the photograph shows; z 0 on the deck.
// Size: the lid is seen edge on, so it is as high as the lens; 1.42 by st0394. All else from it in H1527.
import {place, mix} from '../core.mjs';
import {works} from '../works.mjs';

const TAU = Math.PI * 2, WHITE = 'store/gloss-white', LAG = 'store/linen-white', STEEL = 'store/steel-forged', DARK = 'store/black-paint', BRASS = 'store/brass-polished';
export const TANK = {high: 1.42, foot: .515, step: .605, drum: .468, lid: .35, motor: {from: .47, to: .735, r: .195, z: .61}, duct: {half: .17, lo: .15, hi: .56}, pipes: [.40, .225]};
const TURNS = 600, STOP = 1560; // turns a minute, and seconds after 23:40: inferred; Ranger stopped the fans of the boat deck after those of the stokeholds
const FORM = {
  near: {round: 48, small: 12, nut: 6, bevel: .006},
  plain: {round: 24, small: 7, nut: 0, bevel: 0},
  far: {round: 10, small: 0, nut: 0, bevel: 0},
};

export default {
  name: 'thermotank', label: 'Thermotank',
  evidence: 'H1527, Olympic, boat deck 1911, for the form; st0394 for the height; the roof plans of the book for the places', status: 'sister', ship: 'Olympic',
  note: 'Not seen, so inferred: the side away from the camera, the wheel in the foot (not drawn), which of the two pipes brings the steam, where they go in the house',
  mount: 'floor', budget: 5000, wear: 3, material: WHITE,
  options: {form: 'plain', wall: .85 /* from the middle to the wall of the house */, motor: true /* false: a fan of its own stands beside it */},
  forms: {near: {with: {form: 'near'}, at: 4, budget: 15000}, far: {with: {form: 'far'}, at: 14, budget: 500}},
  look: [0, 0, .75],
  joints: {el: [.60, -.25, .30], steam: [-.80, .30, .06], drain: [-.80, .22, .06], out: [-.85, 0, .415]},
  works: () => works({parts: {shaft: {turn: [1, 0, 0], at: [0, 0, TANK.motor.z]}}, driver: {part: 'shaft', unit: 'turns', from: 0, to: 1, rest: 0, secs: 60 / TURNS, runs: TURNS, log: [[0, TURNS], [STOP, TURNS], [STOP + 20, 0], [STOP + 21, 0]], by: 'its electric motor'}}),
  photos: [{file: 'harland-wolff/H1527.jpg', crop: [860, 330, 1200, 670], note: 'Olympic, boat deck, 1911', light: 'day',
    // Where the seams of the deck and the rail of the house meet, far aft; nearest points of foot, step and shoulder; outlines
    // of drum and foot, left and right; flange of the duct at the wall; end of the motor.
    points: [[1.08, -400, 1.42, 865, 381], [.073, .515, 0, 1021, 619], [.078, .546, .605, 1020, 519], [.067, .464, 1.31, 1019, 401], [.049, .347, 1.42, 1019, 382], [.464, -.066, .94, 945.5, 455], [-.464, .066, .94, 1092.5, 456], [.510, -.073, .30, 940.5, 560], [-.510, .073, .30, 1100.5, 560], [-.80, .215, .605, 1149, 518], [-.80, .215, .105, 1149, 596], [.735, .06, .800, 907, 477]]}],

  draw(g, p) {
    const F = FORM[p.with.form] ?? FORM.plain, near = F === FORM.near, far = F === FORM.far, {high, foot, step, drum, lid, motor: M, duct: D, pipes} = TANK, {wall, motor} = p.with;
    const lie = (x, y, z) => place(x, y, z, 0, {tilt: Math.PI / 2}); // what is turned upright lies along +x
    const out = (a, r, z, draw) => g.at(place(r * Math.cos(a), r * Math.sin(a), z, a, {tilt: Math.PI / 2}), draw); // up is away from the middle
    const head = (r = .009) => g.turn([[r, 0], [r, r * .7], [.0004, r]], F.nut || 5);
    // What turns: the shaft in the boss of the end cover, with its key.
    p.move('shaft', () => { if (far || !motor) return; g.mat(STEEL); g.tube([[M.to - .02, 0, M.z], [M.to + .052, 0, M.z]], .015, F.small + 3, {caps: true}); if (near) g.box([M.to + .036, .013, M.z - .004], [M.to + .050, .019, M.z + .004]); });
    g.mat(WHITE);
    if (far) {
      g.turn([[foot, 0], [foot, step], [drum, step + .02], [drum, high - .11], [lid, high]], F.round); g.turn([[lid, high], [.0004, high + .001]], F.round);
      if (motor) g.at(lie(M.from - .04, 0, M.z), () => g.turn([[M.r, 0], [M.r, M.to - M.from + .04], [.0004, M.to - M.from + .04]], 8)); g.box([-wall, -D.half, D.lo], [-foot + .08, D.half, D.hi], {}); return;
    }
    // The foot: plate with a rolled angle on the deck, and the rim on which the drum is bolted.
    g.turn([[foot + .035, 0], [foot + .035, .010], [foot + .004, .012], [foot, .02], [foot, step * .5], [foot, step - .012], [foot + .036, step - .010], [foot + .036, step + .008], [drum + .008, step + .010]], F.round);
    // The drum: up to the round shoulder, whose plate laps over it, and the flat lid with its thin edge.
    g.turn([[drum, step + .008], [drum, step + .06], [drum, .94], [drum, high - .110], [drum + .005, high - .108], [drum + .004, high - .088], [drum - .022, high - .044], [drum - .062, high - .018], [lid + .02, high - .006], [lid + .012, high - .004]], F.round);
    g.turn([[lid + .012, high - .006], [lid + .012, high + .002], [lid - .01, high + .004], [.0004, high + .006]], F.round);
    if (near) for (let i = 0; i < 40; i++) { const a = (i + .5) / 40 * TAU; out(a, drum + .005, high - .099, () => head(.006)); g.at(place((foot + .018) * Math.cos(a), (foot + .018) * Math.sin(a), step + .008), () => head(.009)); if (i % 2) g.at(place((foot + .022) * Math.cos(a), (foot + .022) * Math.sin(a), .010), () => head(.009)); }
    // The joints: two angle bars back to back with bolts between; one up the drum on each side, two on each side of the foot.
    const joint = (a, r, z0, z1, wide, n) => g.at(place(r * Math.cos(a), r * Math.sin(a), 0, a), () => {
      for (const s of [1, -1]) { g.box([-.004, s > 0 ? .0015 : -.0065, z0], [wide, s > 0 ? .0065 : -.0015, z1]); g.box([-.012, s > 0 ? .0065 : -.045, z0], [.005, s > 0 ? .045 : -.0065, z1]); }
      if (near) for (let i = 0; i < n; i++) { const z = mix(z0 + .03, z1 - .03, i / (n - 1)); for (const s of [1, -1]) g.at(place(wide * .6, s * .0065, z, s * Math.PI / 2, {tilt: Math.PI / 2}), () => head(.009)); if (n > 4) for (const s of [1, -1]) for (const q of [-.045, .045]) g.at(place(.005, s * .032, z + q, 0, {tilt: Math.PI / 2}), () => head(.005)); }
    });
    for (const a of [Math.PI * .5, Math.PI * 1.5]) joint(a, drum, step + .012, high - .06, .036, 8);
    for (const a of [Math.PI * .28, Math.PI * .76, Math.PI * 1.24, Math.PI * 1.72]) joint(a, foot, .03, step - .02, .028, 4);
    // The motor on the side: flange on the drum, barrel parted at the middle, two oval holes above, end cover with its boss.
    const L = M.to - M.from; if (motor) { g.at(lie(M.from - .03, 0, M.z), () => g.turn([[M.r + .035, -.03], [M.r + .035, .030], [M.r + .002, .032]], F.round));
    g.at(lie(M.from, 0, M.z), () => { g.turn([[M.r, 0], [M.r, L * .5], [M.r, L - .035], [M.r - .010, L - .012], [M.r - .035, L], [.07, L + .002]], F.round); g.turn([[.07, L], [.066, L + .025], [.05, L + .034], [.0004, L + .036]], Math.max(10, F.round / 2)); });
    for (const s of [1, -1]) { g.box([M.from + .01, s > 0 ? M.r - .012 : -M.r - .026, M.z - .012], [M.to - .02, s > 0 ? M.r + .026 : -M.r + .012, M.z + .012], {bevel: F.bevel}); if (near) for (const x of [.06, L - .08]) g.at(place(M.from + x, s * (M.r + .012), M.z + .012), () => head(.010)); }
    g.mat(DARK); for (const s of [1, -1]) g.at({X: [1, 0, 0], Y: [0, Math.cos(s * .62), -Math.sin(s * .62)], Z: [0, Math.sin(s * .62), Math.cos(s * .62)], o: [M.from + L * .48, M.r * Math.sin(s * .62), M.z + M.r * Math.cos(s * .62)], flip: false}, () => g.turn([[.034, -.003], [.034, .0015], [.0004, .002]], near ? 14 : 8)); g.mat(WHITE);
    // A bracket under it carries it from the foot.
    g.box([foot - .02, -.02, M.z - M.r - .10], [M.to - .06, .02, M.z - M.r + .02], {bevel: F.bevel}); g.box([foot - .005, -.09, M.z - M.r - .14], [foot + .012, .09, M.z - M.r - .02], {bevel: F.bevel});
    if (near) { g.mat(BRASS); g.at(place(M.to - .02, 0, M.z + M.r - .02), () => g.turn([[.012, 0], [.012, .02], [.019, .022], [.019, .042], [.0004, .046]], 10)); g.mat(WHITE); } }
    // The duct into the house: neck on the foot, flanges bolted together half way, a frame of angle on the wall.
    const x0 = -Math.sqrt(foot ** 2 - D.half ** 2) + .02, mid = mix(x0, -wall, .36); g.box([-wall, -D.half, D.lo], [x0, D.half, D.hi], {skip: '+x-x'});
    for (const [x, w, t] of [[mid, .034, .014], [-wall + .012, .045, .012], [x0 - .03, .022, .008]]) { const [a, b] = [x - t, x + t]; g.box([a, -D.half - w, D.hi], [b, D.half + w, D.hi + w]); g.box([a, -D.half - w, D.lo - w], [b, D.half + w, D.lo]); for (const s of [1, -1]) g.box([a, s > 0 ? D.half : -D.half - w, D.lo], [b, s > 0 ? D.half + w : -D.half, D.hi]); if (near && w > .03) for (const s of [1, -1]) { for (let i = 0; i < 5; i++) g.at(lie(b, s * (D.half + w / 2), mix(D.lo + .03, D.hi - .03, i / 4)), () => head(.008)); for (let i = 0; i < 4; i++) g.at(lie(b, mix(-D.half + .04, D.half - .04, i / 3), s > 0 ? D.hi + w / 2 : D.lo - w / 2), () => head(.008)); } }
    // Steam and drain, wound with cord and painted: round the foot from the back, off at the duct and down into the house.
    g.mat(LAG); pipes.forEach((z, k) => {
      const r = foot + .045, arc = Array.from({length: near ? 19 : 11}, (_, i, n = near ? 18 : 10) => { const a = mix(-.18 * Math.PI, .70 * Math.PI, i / n); return [r * Math.cos(a), r * Math.sin(a), z]; }), y = .30 - k * .08, last = arc.at(-1);
      const go = [[mix(last[0], -.46, .8), mix(last[1], .40, .6), z - .015], [-.50, .37, z - .07 - k * .01], [-.60, y + .03, mix(z, .06, .75)], [-.70, y, .062], [-wall, y, .06]];
      g.tube([[foot - .02, r * Math.sin(-.20 * Math.PI) * .72, z], ...arc, ...go], .019, F.small, {caps: true}); g.tube([[-wall + .006, y, .06], [-wall - .004, y, .06]], .036, F.small + 3, {caps: true});
    });
    g.mat(STEEL); for (const a of [.02, .33, .55]) for (const z of pipes) out(a * Math.PI, foot, z, () => g.box([-.028, -.011, -.001], [.028, .011, .068], {bevel: F.bevel})); // clips
    // Switch box of the motor on the foot, on the side that the photograph does not show; its cable comes up by the bracket.
    if (!motor) return; g.mat(WHITE); { const a = -.16 * Math.PI; out(a, foot - .01, .43, () => { g.box([-.085, -.06, 0], [.085, .06, .085], {bevel: F.bevel || .004}); if (near) for (const s of [1, -1]) for (const q of [1, -1]) g.at(place(s * .068, q * .044, .085), () => head(.007)); }); }
    g.mat(DARK); g.tube([[.60, -.25, 0], [.60, -.25, .30], [.585, -.255, .37]], .011, F.small, {caps: true});
  },
};
