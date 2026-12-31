// Electric Sirocco fan with its motor: Davidson & Co., Belfast, driven by a motor of
// W. H. Allen (Shipbuilder 1911, p0299). After H1526, two of Olympic's on the boat deck.
//
// x along the shaft, motor at +x; x 0 in the middle of the scroll, wheel centre .68 high.
// It blows upward at y +.32, mouth at 1.27: there topside.mjs and ventilation.mjs set
// their trunks. It is drawn as the size of 30 in; the others are scaled by those who set it down.
import {place, mix, unit, cross} from '../core.mjs';
import {sheet} from '../sheets.mjs';

const TAU = Math.PI * 2, C = .68, HALF = .22, T = .006, MOUTH = 1.255, MOTOR = [.33, .86];
const PAINT = 'store/gloss-white', DARK = 'store/black-paint', STEEL = 'store/steel-forged', OIL = 'store/iron-oily', BRASS = 'store/brass-polished';
const FORM = {
  near: {arc: 60, round: 44, small: 12, rivets: 6, blades: 64, bend: 4, bevel: .004},
  plain: {arc: 28, round: 20, small: 7, rivets: 0, blades: 32, bend: 2, bevel: 0},
  far: {arc: 10, round: 8, small: 5, rivets: 0, blades: 0, bend: 1, bevel: 0},
};
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => mix(a, b, i / n));
// The scroll: from the tongue under the mouth round by the foot to the back of the mouth.
const spiral = n => range(Math.PI / 2, TAU, n).map(a => { const r = mix(.46, .62, (a - Math.PI / 2) / (1.5 * Math.PI)); return [r * Math.cos(a), C + r * Math.sin(a)]; });
const lie = (x, y, z) => place(x, y, z, 0, {tilt: Math.PI / 2}); // what is turned upright lies along +x

export default {
  name: 'sirocco-fan', label: 'Electric Sirocco fan with its motor',
  evidence: 'H1526, boat deck of Olympic: the fan at the right for casing, motor and pedestal, the one at the left for the starter box; Shipbuilder 1911, p0299: fans by Davidson & Co. of Belfast, motors by Allen',
  status: 'sister', ship: 'Olympic',
  note: 'Sizes by eye from the photograph. Wheel, inlet and the inside of the pedestal are not seen: 64 shallow blades curved forward are the usual pattern of the maker. The name plate cannot be read and is left blank.',
  mount: 'floor', budget: 9000, wear: 1, material: PAINT,
  // scale: the one it is set down with, so that bolts keep their size. hand -1: the casing and the curve of the
  // blades the other way round, mouth at y -.32; the motor with its starter and elbow stays as it is.
  options: {form: 'plain', scale: 1, hand: 1},
  forms: {near: {with: {form: 'near'}, at: 3.5}, far: {with: {form: 'far'}, at: 16}},
  joints: {out: [0, .32, 1.27], in: [-HALF - .05, 0, C], el: [.52, .33, .58]},
  look: [.25, 0, .68],
  // The wheel sits on the shaft of the motor: one turn of the one is one of the other.
  moving: {rotor: {how: 'turn', at: [0, 0, C], axis: [1, 0, 0], from: 0, to: 360, rest: 0}},
  photos: [{file: 'harland-wolff/H1526.jpg', crop: [640, 200, 1140, 870], note: 'Olympic, boat deck, 1911', light: 'day'}],

  draw(g, p) {
    const F = FORM[p.with.form] ?? FORM.plain, near = F === FORM.near, far = F === FORM.far;
    const curl = spiral(F.arc), back = [.62, MOUTH], lip = [.02, MOUTH];
    // Bolts and rivets have one size, however large the fan: `scale` says by how much it is set down larger.
    const q0 = p.with.scale || 1, rivet = (at, out, size = .008) => { if (!F.rivets) return; const r = size / q0, Z = unit(out), X = unit(cross(Math.abs(Z[2]) > .9 ? [1, 0, 0] : [0, 0, 1], Z)); g.at({X, Y: cross(Z, X), Z, o: at, flip: false}, () => g.turn([[r, 0], [r * .7, r * .5], [0, r * .7]], F.rivets)); };
    const handed = draw => p.with.hand < 0 ? g.at(place(0, 0, 0, 0, {mirror: true}), draw) : draw();
    g.mat(PAINT);

    handed(() => {
    // Side plates: round above, straight down to the bed below the shaft, as in the photograph.
    const upper = curl.filter(([, z], i) => z >= C - .001 && i <= F.arc / 2), side = [...upper, [upper.at(-1)[0], .05], [.62, .05], back, lip];
    const eye = range(0, TAU, F.round).slice(0, -1).map(a => [.30 * Math.cos(a), C + .30 * Math.sin(a)]);
    for (const s of [1, -1]) {
      const holes = s < 0 && !far ? [eye] : [], x = s * (HALF + T), plate = (at, n) => holes.length ? sheet(g, side, {holes, lift: ([y, z]) => [at, y, z], normal: () => [n, 0, 0], flip: n < 0, uv: q => q, step: 1}) : g.fill(side, ([y, z]) => [at, y, z], {step: 1, flip: n < 0});
      plate(x, s);
      if (!far) { plate(s * HALF, -s); g.loft([[s * HALF, 0], [x, 0]].map(([q]) => side.map(([y, z]) => [q, y, z])), {closeU: true, flip: s < 0, creaseCol: side.map((_, i) => i)}); }
    }
    // The wrapper between them.
    const wrap = [lip, ...curl, back]; g.loft([-HALF, HALF].map(x => wrap.map(([y, z]) => [x, y, z]))); if (!far) g.loft([-HALF + .001, HALF - .001].map(x => wrap.map(([y, z], i) => { const m = i && i < wrap.length - 1 ? 1 - .004 / Math.hypot(y, z - C) : 1; return [x, i ? y * m : y + .004, C + (z - C) * m]; })), {flip: true});
    // From afar the eye by which it draws is a dark round in a pale ring.
    if (far) g.at(place(-HALF - T, 0, C, Math.PI, {tilt: Math.PI / 2}), () => { g.turn([[.375, 0], [.32, .03]], F.round); g.mat(DARK); g.turn([[.32, .03], [.0004, .028]], F.round); g.mat(PAINT); });
    if (!far) {
      // Flange round the mouth, on which the trunk is bolted.
      for (const [a, b] of [[[-HALF - .035, -.015, MOUTH - .02], [HALF + .035, .02, MOUTH + .012]], [[-HALF - .035, .62, MOUTH - .02], [HALF + .035, .655, MOUTH + .012]], [[-HALF - .035, .02, MOUTH - .02], [-HALF, .62, MOUTH + .012]], [[HALF, .02, MOUTH - .02], [HALF + .035, .62, MOUTH + .012]]]) g.box(a, b);
      // Angle bars up the two outer edges, from the bed to the cover plate of the outlet.
      for (const s of [1, -1]) g.box([s > 0 ? HALF - .035 : -HALF - .008, .62, .05], [s > 0 ? HALF + .008 : -HALF + .035, .628, .78]);
      // The cover plate over the throat, with its name plate.
      g.box([-HALF, .62, .78], [HALF, .627, 1.13], {bevel: F.bevel && .001});
      g.box([-.07, .627, 1.0], [.09, .631, 1.08]);
      // Round cover on the motor's side, in two halves with a strap over the joint: by it the wheel comes out.
      g.at(lie(HALF + T, 0, C), () => g.turn([[.375, 0], [.375, .007], [.05, .007]], F.round));
      g.box([HALF + T + .007, -.35, C - .022], [HALF + T + .012, .35, C + .022]);
      // The mouth by which it draws: a bell on the other side.
      g.at(place(-HALF - T, 0, C, Math.PI, {tilt: Math.PI / 2}), () => g.turn([[.375, 0], [.375, .03], [.355, .045], [.33, .04], [.305, .015], [.30, -.03]], F.round));
      const holes = near ? 16 : 0; for (let i = 0; i < holes; i++) { const a = (i + .5) / holes * TAU; rivet([HALF + T + .007, .352 * Math.cos(a), C + .352 * Math.sin(a)], [1, 0, 0], .013); }
      if (near) {
        for (const y of [-.30, -.26, -.22, .22, .26, .30]) rivet([HALF + T + .012, y, C], [1, 0, 0], .010);
        // The wrapper is riveted to the angle inside each edge of the scroll.
        { let left = .03; for (let i = 1; i < curl.length; i++) { const a = curl[i - 1], b = curl[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), out = [0, b[1] - a[1], a[0] - b[0]]; for (; left < l; left += .07 / q0) { const y = mix(a[0], b[0], left / l), z = mix(a[1], b[1], left / l); for (const s of [1, -1]) rivet([s * (HALF - .022), y, z], out); } left -= l; } }
        // Rivets round the plates, .025 from the edge.
        const seam = [...upper.map(([y, z]) => { const l = Math.hypot(y, z - C); return [y * (1 - .025 / l), C + (z - C) * (1 - .025 / l)]; }), [upper.at(-1)[0] + .025, .08], [.595, .08], [.595, MOUTH - .05]];
        let left = .04; for (let i = 1; i < seam.length; i++) { const a = seam[i - 1], b = seam[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; left < l; left += .055 / q0) { const y = mix(a[0], b[0], left / l), z = mix(a[1], b[1], left / l); for (const s of [1, -1]) rivet([s * (HALF + T), y, z], [s, 0, 0], .008); } left -= l; }
        for (const x of [-.19, -.065, .065, .19]) for (const z of [.80, 1.11]) rivet([x, .627, z], [0, 1, 0], .008); for (const x of [-.19, .19]) for (const z of [.88, .955, 1.03]) rivet([x, .627, z], [0, 1, 0], .008);
      }
    }

    // Bed: a cast frame under the casing, on two feet, and the pedestal of the motor beside it.
    g.box([-.33, -.56, .02], [.33, .70, .05], {bevel: F.bevel}); for (const y of [-.53, .60]) g.box([-.36, y - .05, 0], [.36, y + .05, .02], {skip: '-z'});
    if (near) for (const x of [-.29, .29]) for (const y of [-.53, .67]) rivet([x, y, .05], [0, 0, 1], .016);
    });
    g.box([.33, -.30, 0], [.96, .30, .035], {bevel: F.bevel, skip: '-z'});
    // The pedestal draws in upward. Its end is open: one sees into it.
    const foot = [.37, .92, .245], top = [.42, .84, .19], z0 = .035, z1 = .415, end = (y, z) => [mix(foot[1], top[1], (z - z0) / (z1 - z0)), y, z], wide = z => mix(foot[2], top[2], (z - z0) / (z1 - z0));
    const ring = z => { const t = (z - z0) / (z1 - z0), a = mix(foot[0], top[0], t), b = mix(foot[1], top[1], t), w = wide(z); return [[a, -w], [b, -w], [b, w], [a, w]].map(([x, y]) => [x, y, z]); };
    { const lo = ring(z0), hi = ring(z1); for (const [i, j] of [[0, 1], [2, 3], [3, 0]]) g.loft([[lo[i], lo[j]], [hi[i], hi[j]]]);
      const face = [[-wide(z0), z0], [wide(z0), z0], [wide(z1), z1], [-wide(z1), z1]], hole = [[-.13, .12], [.13, .12], [.105, .33], [-.105, .33]];
      if (far) g.fill(face, ([y, z]) => end(y, z), {step: 1}); else sheet(g, face, {holes: [hole], lift: ([y, z]) => end(y, z), normal: () => unit([z1 - z0, 0, foot[1] - top[1]]), uv: q => q, step: 1});
      if (!far) { const inn = hole.map(([y, z]) => end(y, z)); g.loft([inn.map(([x, y, z]) => [x - .02, y, z]), inn], {closeU: true, flip: true, creaseCol: [0, 1, 2, 3]}); g.mat(DARK); g.fill(hole.map(([y, z]) => [y * 1.05, z]), ([y, z]) => [.55, y, z], {step: 1}); g.mat(PAINT); }
      g.box([.40, -.215, z1 - .005], [.86, .215, z1 + .025], {bevel: F.bevel}); }
    // The saddle between pedestal and barrel.
    if (!far) { // cast in one with the barrel, spreading to a flange on the pedestal
      const row = ([z, x0, x1, w]) => [[x0, -w], [x1, -w], [x1, w], [x0, w]].map(([x, y]) => [x, y, z]);
      g.loft([[.44, .40, .66, .200], [.455, .40, .66, .200], [.462, .415, .645, .180], [.485, .43, .63, .163], [.52, .44, .62, .168], [.57, .44, .62, .205]].map(row), {closeU: true, creaseCol: [0, 1, 2, 3]});
      for (const x of [.425, .635]) for (const y of [-.188, .188]) rivet([x, y, .455], [0, 0, 1], .013);
    }

    // The motor: a round barrel, a band, and the boxed end with the covers over the brushes.
    const barrel = far ? [[.12, .0], [.25, .06], [.25, .32], [.2, .5], [.0004, .52]] : [[.023, -.055], [.055, -.055], [.055, 0], [.12, .002], [.175, .02], [.222, .055], [.248, .105], [.255, .17], [.255, .270], [.263, .273], [.263, .288], [.272, .291], [.272, .318], [.262, .322], [.15, .322]];
    g.at(lie(MOTOR[0], 0, C), () => g.turn(barrel, F.round));
    if (!far) {
      const box = (x, w, h) => range(0, TAU, F.round).slice(0, -1).map(a => { const c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** -.2; return [x, w * k * c, C + h * k * s]; }), x0 = MOTOR[0] + .318;
      g.loft([box(x0, .205, .200), box(x0 + .165, .205, .200), box(x0 + .19, .185, .180), box(x0 + .198, .150, .145)], {closeU: true});
      g.fill(box(0, .150, .145).map(([, y, z]) => [y, z]), ([y, z]) => [x0 + .198, y, z], {step: 1});
      // The joint of upper and lower cover runs round it; each side has a grip above it.
      // A raised rim frames them at the outer end, as the ring of the barrel does at the inner.
      g.loft([box(x0 + .148, .206, .201), box(x0 + .150, .217, .212), box(x0 + .170, .217, .212), box(x0 + .180, .200, .195)], {closeU: true});
      for (const s of [1, -1]) { g.box([x0 + .002, s > 0 ? .200 : -.222, C - .040], [x0 + .172, s > 0 ? .222 : -.200, C - .005], {bevel: F.bevel && .003});
        for (const [x, z] of [[.02, .15], [.02, .03], [.02, -.10], [.13, -.12]]) rivet([x0 + x, s * .2045, C + z], [0, s, 0], .006); g.tube([[x0 + .055, s * .205, C + .045], [x0 + .055, s * .228, C + .045], [x0 + .125, s * .228, C + .045], [x0 + .125, s * .205, C + .045]], .006, F.small > 7 ? 7 : 5); g.at(place(x0 + .09, s * .204, C + .115, s > 0 ? Math.PI / 2 : -Math.PI / 2, {tilt: Math.PI / 2}), () => g.turn([[.024, 0], [.024, .004], [.018, .004]], F.small)); }
      g.mat(DARK); for (const s of [1, -1]) g.at(place(x0 + .09, s * .205, C + .115, s > 0 ? Math.PI / 2 : -Math.PI / 2, {tilt: Math.PI / 2}), () => g.turn([[.018, .002], [.0004, .002]], F.small)); g.mat(PAINT);
      // Cap of the outer bearing, with its grease cup.
      g.at(lie(x0 + .196, 0, C), () => g.turn([[.075, 0], [.075, .02], [.055, .03], [.05, .045], [.0004, .05]], F.small * 2));
      g.mat(BRASS); g.at(place(x0 + .22, 0, C + .07), () => g.turn([[.008, 0], [.008, .02], [.017, .022], [.017, .045], [.0004, .05]], F.small)); g.mat(PAINT);
      // Eye bolt by which it is lifted, the elbow by which the cable comes in.
      g.at(place(.52, 0, C + .25), () => g.turn([[.026, 0], [.026, .012], [.012, .018], [.012, .03]], F.small));
      g.tube(range(0, TAU, F.small).map(a => [.52, .032 * Math.sin(a), C + .305 - .032 * Math.cos(a)]), .009, 6);
      g.tube([[.52, .235, C - .03], [.52, .285, C - .03], [.52, .318, C - .045], [.52, .33, C - .075], [.52, .33, C - .11]], .021, F.small);
      // Starter box on the other side of the pedestal, with its handle.
      g.box([.50, -.345, .13], [.66, -.215, .40], {bevel: F.bevel}); g.box([.515, -.353, .15], [.645, -.345, .38], {bevel: F.bevel && .002});
      g.tube([[.58, -.28, .13], [.58, -.28, .035]], .017, F.small);
      g.mat(DARK); g.tube([[.675, -.29, .16], [.675, -.29, .37]], .008, 6, {caps: true}); g.at(place(.675, -.29, .37), () => g.turn([[.008, 0], [.015, .02], [.013, .06], [.0004, .07]], F.small)); g.mat(PAINT);
      if (near) for (const [x, y] of [[.36, -.27], [.93, -.27], [.36, .27], [.93, .27]]) rivet([x, y, .035], [0, 0, 1], .016);
    }

    // Shaft and wheel. The wheel is broad and shallow, its blades curved forward, open to the inlet.
    p.move('rotor', () => handed(() => {
      g.mat(OIL); g.tube([[-.16, 0, C], [MOTOR[0] - .05, 0, C]], .024, F.small, {caps: true}); if (far) return;
      g.mat(STEEL); g.at(lie(.13, 0, C), () => g.turn([[.0004, -.02], [.06, -.018], [.06, -.004], [.345, -.003], [.345, .003], [.0004, .003]], F.round));
      const rim = place(-.17, 0, C, 0, {tilt: Math.PI / 2}); g.at(rim, () => g.turn([[.300, 0], [.345, 0], [.345, .006], [.300, .006], [.300, 0]], F.round));
      for (let i = 0; i < F.blades; i++) { const a = i / F.blades * TAU, row = x => range(0, 1, F.bend).map(t => { const r = mix(.302, .343, t), q = a + .10 * t * t; return [x, r * Math.cos(q), C + r * Math.sin(q)]; }); g.loft([row(-.168), row(.127)], {both: true}); }
    }));
  },
};
