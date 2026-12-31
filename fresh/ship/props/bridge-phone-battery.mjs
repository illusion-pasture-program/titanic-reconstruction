// What gives the bridge telephones their current: a small motor generator on the ship's mains, and beside
// it the standby battery in its teak locker. It stands on the floor of the chart room, its back to the wall.
//
// Told: the telephones took their current from the ship's lighting circuit through a motor generator or
// resistances, with a standby battery (British report, electrical page; The Shipbuilder 1911, p. 311).
// Which of the two it was, its place, size and form are not told: all of it is inferred, after small
// machines of the time (a cast yoke with its bipolar field, two end brackets with bearings, a commutator
// at either end). The cells stand shut in the locker and are not drawn.
// x from the wall into the room, y to the right of one who faces the wall, z up from the floor.
import {works} from '../works.mjs';
import {BRASS, COPPER, GUN, IRON, STEEL, bush, lathe, nut, ringOf, rod} from '../bridge/shapes.mjs';
import {place} from '../core.mjs';

const WOOD = 'store/teak', AX = [.150, 0, .172], Y0 = .265, Y1 = .515, YM = (Y0 + Y1) / 2, SIDE = [0, 1, 0], OUT = [1, 0, 0], UP = [0, 0, 1];
export const SUPPLY = [.038, .360, .302], PHONES = [.150, 0, -.020];
export default {
  name: 'bridge-phone-battery', label: 'Motor generator and standby battery of the telephones', evidence: 'British report, electrical page; The Shipbuilder 1911, p. 311: a motor generator or resistances, with a standby battery', status: 'inferred', ship: 'Titanic',
  note: 'That there was a battery is told; that a motor generator charged it is one of the two ways the source names. Place, size and form inferred. The cells are not drawn.',
  mount: 'floor', budget: 14000, wear: 1, material: WOOD, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 5, budget: 1400}}, joints: {supply: SUPPLY, phones: PHONES}, look: [.2, .12, .2],
  works: works({
    driver: {part: 'armature', unit: 'degrees', from: 0, to: 360, rest: 0, secs: .04, by: 'current of the ship, 1,500 turns a minute: inferred'},
    parts: {armature: {turn: SIDE, at: AX}}, links: [],
    touch: [['armature', 'frame', 'its two bearings', {at: [AX[0], Y0 + .008, AX[2]], r: .03}], ['armature', 'frame', 'its two bearings', {at: [AX[0], Y1 - .008, AX[2]], r: .03}], ['armature', 'frame', 'the brushes', {at: [AX[0], Y0 + .048, AX[2]], r: .04}], ['armature', 'frame', 'the brushes', {at: [AX[0], Y1 - .048, AX[2]], r: .04}]],
  }),
  draw(g, p) {
    const far = p.with.form === 'far', n = v => far ? Math.max(8, Math.round(v * .35)) : v, b = far ? 0 : .002; g.step = .3;
    // Locker: boards on a plinth, a lid with a lip hinged at the wall, two lifting rings, holes for the gas of the cells.
    g.mat(WOOD); g.box([.006, -.255, 0], [.296, .195, .030], {bevel: b, skip: '-z'}); g.box([0, -.262, .030], [.304, .202, .350], {bevel: b, grain: 1}); g.box([0, -.270, .352], [.312, .210, .376], {bevel: far ? 0 : .003, grain: 1});
    if (!far) {
      g.mat('store/ebonised'); for (const y of [-.17, -.13, .07, .11]) for (const z of [.285, .310]) lathe(g, [.304, y, z], OUT, [[.0065, .0003], [0, .0004]], 12);
      g.mat(BRASS); for (const y of [-.18, .12]) { g.box([.002, y - .030, .3755], [.044, y + .030, .3778], {bevel: .0004}); lathe(g, [.004, y - .030, .3775], SIDE, [[0, 0], [.0034, 0], [.0034, .060], [0, .060]], 10); }
      g.box([.304, -.052, .330], [.3065, -.008, .349], {bevel: .0004}); g.box([.312, -.046, .340], [.3145, -.014, .372], {bevel: .0004}); lathe(g, [.3145, -.030, .352], OUT, [[.0085, 0], [.0085, .0015], [.0060, .003], [0, .0032]], 16);
      for (const y of [-.262, .202]) { const s = Math.sign(y); g.box([.120, Math.min(y, y + s * .003), .235], [.180, Math.max(y, y + s * .003), .262], {bevel: .0005}); g.tube([[.128, y + s * .006, .247], [.128, y + s * .009, .212], [.134, y + s * .010, .206], [.166, y + s * .010, .206], [.172, y + s * .009, .212], [.172, y + s * .006, .247]], .0032, 8, {caps: true}); }
    }
    // Bed of the machine, its feet bolted through it.
    g.mat(WOOD); g.box([.020, .235, 0], [.280, .545, .048], {bevel: far ? 0 : .003, grain: 1, skip: '-z'});
    g.mat(IRON); for (const s of [-1, 1]) { g.box([AX[0] + s * .072 - .026, YM - .070, .048], [AX[0] + s * .072 + .026, YM + .070, .060], {bevel: far ? 0 : .0015}); g.box([AX[0] + s * .062 - .010, YM - .060, .058], [AX[0] + s * .062 + .010, YM + .060, .125], {bevel: far ? 0 : .002}); if (!far) for (const y of [-.052, .052]) nut(g, [AX[0] + s * .086, YM + y, .060], UP, .0065, .007); }
    // Yoke: a ring of cast iron, two field coils on their poles, open at the ends.
    g.mat(IRON); g.at(place(0, 0, 0), () => bush(g, [AX[0], 0, AX[2]], SIDE, .073, .094, YM - .062, YM + .062, n(48), .004));
    for (const s of [-1, 1]) { g.mat(IRON); g.box([AX[0] - .026, YM - .040, AX[2] + (s > 0 ? .0415 : -.075)], [AX[0] + .026, YM + .040, AX[2] + (s > 0 ? .075 : -.0415)], {bevel: far ? 0 : .002}); if (!far) { g.mat('store/ebonised'); g.box([AX[0] - .040, YM - .054, AX[2] + (s > 0 ? .049 : -.069)], [AX[0] + .040, YM + .054, AX[2] + (s > 0 ? .069 : -.049)], {bevel: .004}); } }
    // Two end brackets: three arms, a bearing with its oiler.
    for (const [y, s] of [[Y0, 1], [Y1, -1]]) {
      const e = s > 0 ? [y, YM - .062] : [YM + .062, y]; g.mat(IRON); for (const a of [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]) { const c = Math.cos(a), k = Math.sin(a), q = r => [AX[0] + r * c, AX[2] + r * k], [x1, z1] = q(.084), [x2, z2] = q(.016), at = s > 0 ? e[1] : e[0]; g.tube([[x1, at, z1], [x1, y + s * .010, z1], [x2, y + s * .008, z2]], far ? .006 : .0065, far ? 4 : 8, {caps: true}); }
      g.mat(BRASS); bush(g, [AX[0], y, AX[2]], SIDE, .0083, .0185, s > 0 ? -.006 : -.022, s > 0 ? .022 : .006, n(24)); if (!far) lathe(g, [AX[0], y + s * .008, AX[2] + .017], UP, [[.0050, -.002], [.0050, .006], [.0085, .008], [.0085, .018], [.0070, .020], [0, .0205]], 14);
      // Brushes in their holders, one at either side of the commutator.
      if (!far) for (const d of [-1, 1]) { const yc = y + s * .048; g.mat(BRASS); g.box([AX[0] + (d > 0 ? .0290 : -.0470), yc - .008, AX[2] - .007], [AX[0] + (d > 0 ? .0470 : -.0290), yc + .008, AX[2] + .007], {bevel: .0008}); g.mat('store/ebonised'); g.box([AX[0] + (d > 0 ? .0262 : -.0300), yc - .006, AX[2] - .005], [AX[0] + (d > 0 ? .0300 : -.0262), yc + .006, AX[2] + .005], {step: 1}); g.mat(BRASS); g.tube([[AX[0] + d * .044, yc, AX[2] + .004], [AX[0] + d * .058, yc + s * .004, AX[2] + .012], [AX[0] + d * .080, YM - s * .060, AX[2] + .016]], .0030, 7, {caps: true}); }
    }
    p.move('armature', () => {
      g.mat(STEEL); rod(g, [AX[0], 0, AX[2]], SIDE, .0080, Y0 - .012, Y1 + .012, n(16)); g.mat(GUN); lathe(g, [AX[0], YM, AX[2]], SIDE, [[.0080, -.046], [.030, -.046], [.0385, -.040], [.0385, .040], [.030, .046], [.0080, .046]], n(36));
      if (!far) { g.mat('store/ebonised'); for (const [x, z] of ringOf(18, .0386)) g.box([AX[0] + x - .0012, YM - .038, AX[2] + z - .0012], [AX[0] + x + .0012, YM + .038, AX[2] + z + .0012], {step: 1}); }
      for (const s of [-1, 1]) { const y = s < 0 ? Y0 + .048 : Y1 - .048; g.mat('store/copper-polished'); lathe(g, [AX[0], y, AX[2]], SIDE, [[.0080, -.013], [.0240, -.013], [.0255, -.011], [.0255, .011], [.0240, .013], [.0080, .013]], n(28)); }
    });
    // Terminal block on the wall over it: the supply comes down into it, leads go on to the machine and from its other end to the cells.
    g.mat(WOOD); g.box([0, .305, .232], [.012, .415, .300], {bevel: b}); g.mat('store/slate-black'); g.box([.012, .312, .238], [.024, .408, .294], {bevel: far ? 0 : .001});
    if (!far) { for (const y of [.330, .390]) for (const z of [.250, .282]) { g.mat(BRASS); lathe(g, [.024, y, z], OUT, [[.0070, 0], [.0070, .002], [.0036, .003], [.0036, .010], [0, .0105]], 14); } g.mat(COPPER); for (const y of [.330, .390]) g.box([.0245, y - .003, .250], [.0265, y + .003, .282], {step: 1}); }
    g.mat(BRASS); bush(g, [SUPPLY[0], SUPPLY[1], .294], UP, .0108, .0165, 0, .012, n(16)); g.mat('store/slate-black'); g.box([.022, .342, .272], [.054, .378, .295], {bevel: b});
    g.mat('store/rubber-black'); for (const [y, x] of [[.330, .060], [.390, .076]]) g.tube([[.030, y, .246], [.040, y, .236], [x, y + .01, .238], [AX[0] - .062, y + .012, AX[2] + .066]], .0030, far ? 4 : 7);
    g.tube([[AX[0] - .030, YM - .058, AX[2] + .090], [AX[0] - .034, .240, .278], [AX[0] - .034, .222, .270], [AX[0] - .034, .200, .270]], .0042, far ? 4 : 8); g.mat(BRASS); if (!far) bush(g, [AX[0] - .034, .202, .270], SIDE, .0043, .0090, -.002, .008, 14);
  },
};
