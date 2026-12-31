// Loud-speaking telephone of Alfred Graham & Co. in a brass case on a pillar: forecastle and docking bridge.
//
// The Shipbuilder 1911, p. 311: these two stood in a polished brass casing on a pillar, and could be
// carried to a second place. The Electrician, 4 August 1911, Figs. 15 and 16, shows both on Olympic: a
// tapered pillar with a flange and six bolts, two rings to carry it by, a case with a round-edged lid and
// two doors, and a flexible cord to a plug in the wall. Scale .0017 m to a pixel of Fig. 16: then the
// arms have the span of the wheelhouse instruments, one speaks at 1.52 m, and the bridge rail beside it is
// 1.14 m high. Depth of the case and the works are inferred. Our copy was sharpened by a program.
// `cord`: where the plug is, from the foot of the pillar. Page: crew/props/bridge-instruments.md.
import {BRASS, DIAL, GUN, INK, IRON, PI, SATIN, curve, lathe, nut, ringOf} from '../bridge/shapes.mjs';
import {DULL, EAR, arms, phone, round, screw} from '../bridge/instruments.mjs';
import {place} from '../core.mjs';
import {plate} from './_engine-letters.mjs';

const OUT = [1, 0, 0], UP = [0, 0, 1], W = .178, Z0 = 1.295, Z1 = 1.640, BACK = -.105, FRONT = .110, PANEL = -.012, FACE = [PANEL + .064, 0, 1.512], HINGE = .1795;
export default {
  name: 'bridge-telephone-pillar', label: 'Loud-speaking telephone on a pillar, Graham', evidence: 'The Shipbuilder 1911, Fig. 135 and p. 311; The Electrician, 4 August 1911, Figs. 15 and 16 (Olympic, forecastle and docking bridge)', status: 'sister', ship: 'Olympic', note: 'Depth of the case and its inside inferred', mount: 'floor', budget: 21000, wear: 2, material: BRASS,
  options: {form: 'plain', says: 'POOP', cord: true}, forms: {far: {with: {form: 'far'}, at: 6, budget: 2200}}, joints: {cable: [-.42, .10, .012]}, look: [.1, 0, 1.45],
  photos: [{file: 'found/bridge-instruments/el-660c-PoopTelephoneInstrument.jpg', crop: [240, 170, 740, 1200], note: 'Olympic, The Electrician 1911, Fig. 16', light: 'day', eye: [3.6, .10, 1.50], target: [0, .0, .86], fov: 28}],
  moving: {...arms(FACE), 'door-left': {how: 'turn', at: [FRONT, -HINGE, 1.4], axis: UP, from: 0, to: -165, rest: -165}, 'door-right': {how: 'turn', at: [FRONT, HINGE, 1.4], axis: UP, from: 0, to: 165, rest: 165}},
  draw(g, p) {
    const {form, says, cord} = p.with, far = form === 'far', n = v => far ? Math.max(6, Math.round(v * .28)) : v; g.step = .3;
    // Pillar: flange, flare, taper, neck, and the bracket under the case.
    g.mat(GUN); g.turn(far ? [[.150, 0], [.150, .032], [.092, .040], [.060, .13], [.047, 1.10], [.092, 1.17], [.092, 1.25]] : [[.150, 0], [.152, .003], [.152, .028], [.149, .032], [.108, .033], [.100, .037], [.088, .052], [.074, .085], [.064, .130], [.0595, .190], [.0570, .280], [.0530, .640], [.0490, 1.000], [.0480, 1.095], [.0550, 1.098], [.0565, 1.104], [.0565, 1.150], [.0600, 1.156], [.0600, 1.166], [.0880, 1.170], [.0920, 1.176], [.0920, 1.236], [.0880, 1.242], [.0800, 1.243]], n(48)); g.box([-.070, -.095, 1.225], [.080, .095, 1.262], {bevel: far ? 0 : .004});
    if (!far) { for (const [x, y] of ringOf(6, .126, PI / 6)) nut(g, [x, y, .032], UP, .0145, .018, SATIN);
      // Rings to carry it by, each hanging in an eye on a clip round the pillar.
      for (const [z, r] of [[1.075, .0485], [.345, .0560]]) { g.mat(BRASS); g.turn([[r, z - .016], [r + .005, z - .015], [r + .005, z + .015], [r, z + .016]], 40); lathe(g, [r + .003, 0, z + .004], [0, 1, 0], [[0, -.016], [.0095, -.016], [.0095, .016], [0, .016]], 18); g.box([r, -.012, z - .006], [r + .010, .012, z + .014], {bevel: .002}); const c = [r + .016, 0, z - .032]; g.tube(Array.from({length: 33}, (_, i) => { const t = i / 32 * 2 * PI; return [c[0] + .012 * (1 - Math.cos(t)) * .5, .052 * Math.sin(t), c[2] + .036 * Math.cos(t)]; }), .0052, 10); } }
    // Case: foot with a moulded edge, back, sides, lid with a round edge, and inside it the panel.
    g.mat(BRASS); g.box([BACK - .012, -W - .012, Z0 - .034], [FRONT + .012, W + .012, Z0 - .010], {bevel: far ? 0 : .008}); g.box([BACK - .004, -W - .004, Z0 - .012], [FRONT + .003, W + .004, Z0], {bevel: far ? 0 : .002});
    g.box([BACK, -W, Z0], [BACK + .003, W, Z1], {step: .5}); for (const e of [-1, 1]) g.box([BACK + .003, e > 0 ? W - .003 : -W, Z0], [FRONT, e > 0 ? W : -W + .003, Z1], {step: .5}); g.box([BACK - .010, -W - .010, Z1 - .004], [FRONT + .014, W + .010, Z1 + .010], {bevel: far ? 0 : .004});
    { const m = far ? 2 : 8, rows = Array.from({length: m + 1}, (_, i) => { const t = i / m * PI / 2, k = .036 * (1 - Math.cos(t)), z = Z1 + .010 + .030 * Math.sin(t), x0 = BACK - .006 + k, x1 = FRONT + .010 - k, w = W + .006 - k, q = far ? 2 : 6, R = .020; return [[x1, w, 0], [x0, w, 90], [x0, -w, 180], [x1, -w, 270]].flatMap(([x, y, a]) => Array.from({length: q + 1}, (_, j) => { const s = (a + 90 * j / q) * PI / 180, sx = x > 0 ? 1 : -1, sy = y > 0 ? 1 : -1; return [x - sx * R + R * Math.cos(s), y - sy * R + R * Math.sin(s), z]; })); }); g.loft(rows, {closeU: true}); g.fill(rows.at(-1).map(q => [q[0], q[1]]), ([x, y]) => [x, y, Z1 + .040], {step: .3}); }
    g.mat('store/ebonised'); g.box([PANEL - .008, -W + .003, Z0], [PANEL, W - .003, Z1 - .004], {step: .4});
    phone(g, p, FACE, {far, long: false, drum: false});
    if (!far) { // bell pushes over the mouthpiece, screws of the panel, name
      for (const y of [-.034, .034]) { g.mat(BRASS); lathe(g, [PANEL, y, 1.612], OUT, [[.0145, 0], [.0145, .006], [.0120, .009], [.0085, .009]], 24); g.mat(y < 0 ? DIAL : 'store/ebonised'); lathe(g, [PANEL, y, 1.612], OUT, [[.0080, .006], [.0080, .0115], [.0060, .013], [0, .0135]], 20); } plate(g, says, -.118, 1.612, .0085, PANEL); for (const y of [-.160, .160]) for (const z of [1.312, 1.470, 1.622]) screw(g, PANEL, y, z, .0052, 2000 * y + 700 * z);
      for (const e of [-1, 1]) for (const z of [1.350, 1.585]) { g.mat(SATIN); g.at(place(FRONT, e * HINGE, z), () => g.turn([[0, -.0205], [.0045, -.020], [.0045, .020], [0, .0205]], 12)); } }
    // Doors of brass sheet with a frame; they stand open as in both pictures.
    for (const [k, e] of [['door-left', -1], ['door-right', 1]]) p.move(k, () => { g.mat(BRASS); const y0 = e * (HINGE - .003), y1 = e * .002, a = Math.min(y0, y1), b = Math.max(y0, y1); g.box([FRONT + .0015, a, Z0 + .004], [FRONT + .0035, b, Z1 - .007], {step: .5}); if (far) return; for (const [u, v] of [[[a, Z0 + .004], [b, Z0 + .012]], [[a, Z1 - .015], [b, Z1 - .007]], [[a, Z0 + .012], [a + .008, Z1 - .015]], [[b - .008, Z0 + .012], [b, Z1 - .015]]]) g.box([FRONT + .0005, ...u], [FRONT + .0060, ...v], {bevel: .0008}); lathe(g, [FRONT + .006, e * .012, 1.46], OUT, [[.0085, 0], [.0085, .003], [.0045, .006], [.0045, .011], [.0095, .015], [.0100, .020], [.0070, .024], [0, .025]], 20); });
    // Cord from the pillar's foot over the deck to its plug.
    if (cord) { g.mat('store/rubber-black'); g.tube(curve([[-.050, .015, .150], [-.095, .030, .140], [-.150, .050, .070], [-.200, .10, .012], [-.265, .175, .0085], [-.330, .190, .0085], [-.390, .150, .0085], [-.42, .10, .012]], far ? 1 : 5), .0085, far ? 4 : 10); if (!far) { g.mat(BRASS); lathe(g, [-.042, .012, .152], [-1, .28, -.15], [[.020, 0], [.020, .010], [.015, .014], [.015, .022], [.009, .028]], 6); } }
    void [IRON, INK, DULL, EAR, round];
  },
};
