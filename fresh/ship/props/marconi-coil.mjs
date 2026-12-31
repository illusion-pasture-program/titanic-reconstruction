// The 10 inch induction coil of the emergency set, on the operator's desk.
//
// Sizes: base 625 x 305, 303 high (Museums Victoria 396262, the same pattern by the
// Australian company, 1918). Places along it from the straight view of the coil in the
// room of Olympic or Britannic (AWA Review 25, Fig. 3) at 2.87 mm to a dot: cheeks at
// -218 and +163, the two pillars of the discharger at -204 and +132, hammer at +298.
// The plate of Titanic's room bears them out: pillars and both stepped ends fall within
// 6 mm of these places once the distance is right. Turned forms after Fig. 26.
// Inside the base lies the condenser of the break, 2 microfarads (not drawn).
import {BRASS, EBONITE, INK, up, out, right, left, terminal, screw, flex} from './_marconi.mjs';

const AX = {x: -.028, z: .198}, WOOD = 'store/mahogany', PILLAR = {x: .098, y: [-.204, .132]};
export const SIZE = {w: .625, d: .305, h: .303, pillars: PILLAR};

export default {
  name: 'marconi-coil', label: 'Ten-inch induction coil with hammer break',
  evidence: 'st0378 and its uncropped print in AWA Review 25 (2012), Fig. 1; Figs 3 and 26 there; Museums Victoria 396262 for size', status: 'photograph',
  note: 'Outline and places along the coil from Titanic’s plate and the sister room; outer size from the Australian coil of 1918. Radii of the turned steps and the parts of the break are read from Fig. 26 within 5 mm. The condenser in the base is not drawn.',
  mount: 'table', budget: 9000, wear: 1, material: EBONITE,
  options: {gap: .025}, joints: {left: [PILLAR.x, PILLAR.y[0], .297], right: [PILLAR.x, PILLAR.y[1], .297], feed: [.02, .29, .125], earth: [.06, .29, .125]}, look: [0, 0, .16],
  // The armature is drawn to the core and let go: 25 breaks a second.
  moving: {hammer: {how: 'turn', at: [AX.x, .268, .112], axis: [1, 0, 0], from: 0, to: .05, rest: 0}},
  photos: [{file: 'evidence/video-every-picture/sources/st0378__commons.jpg', crop: [650, 620, 1090, 860], note: 'Titanic, st0378', light: 'day'}],
  draw(g, p) {
    g.step = .2; const cyl = (at, prof, n = 36) => g.at(at, () => g.turn(prof, n));
    // Base: plinth, body, moulded top.
    g.mat(WOOD); g.box([-.1525, -.3125, 0], [.1525, .3125, .014], {bevel: .004}); g.box([-.142, -.302, .013], [.142, .302, .094], {bevel: .0015, skip: '-z+z'}); g.box([-.146, -.306, .092], [.146, .306, .099], {bevel: .002}); g.box([-.142, -.302, .098], [.142, .302, .106], {bevel: .003});
    // Winding under its ebonite tube, cheeks, and the steps of the insulation at both ends.
    g.mat(EBONITE);
    cyl(right(AX.x, -.225, AX.z), [[0, 0], [.088, 0], [.0905, .002], [.0905, .013], [.088, .015], [.083, .015], [.083, .373], [.088, .373], [.0905, .375], [.0905, .386], [.088, .388], [0, .388]], 44);
    cyl(right(AX.x, .163, AX.z), [[.064, 0], [.064, .034], [.0625, .036], [.047, .036], [.047, .066], [.0455, .068], [0, .068]], 32);
    cyl(left(AX.x, -.225, AX.z), [[.064, 0], [.064, .030], [.0625, .032], [.047, .032], [.047, .053], [.0455, .055], [0, .055]], 32);
    // The core of iron wires shows at the hammer's end.
    g.mat('store/iron-scale'); cyl(right(AX.x, .231, AX.z), [[.021, 0], [.021, .008], [.019, .010], [0, .010]], 20);
    // Wooden cradles between base and cheeks.
    g.mat(WOOD); for (const y of [-.262, .186]) { const half = [[-.060, .106], [.060, .106], [.052, .172], [.034, .160], [0, .152], [-.034, .160], [-.052, .172]]; g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [AX.x, y + .012, 0], flip: false}, () => { g.fill(half, ([a, b]) => [a, b, 0], {flip: true, step: .2}); g.fill(half, ([a, b]) => [a, b, .024], {step: .2}); g.loft([0, .024].map(z => half.map(([a, b]) => [a, b, z])), {closeU: true, creaseCol: [0, 1, 2, 3, 4, 5, 6]}); }); }
    // The discharger: ebonite pillars with brass heads, a rod slid through each, balls at the gap.
    PILLAR.y.forEach((y, i) => {
      const s = i ? 1 : -1;
      g.mat(EBONITE); g.at(up(PILLAR.x, y, .106), () => g.turn([[.017, 0], [.017, .004], [.0125, .008], [.0115, .112], [.017, .115], [.017, .120], [.010, .122]], 16));
      g.mat(BRASS); g.at(up(PILLAR.x, y, .226), () => g.turn([[.0125, 0], [.0125, .004], [.010, .007], [.0098, .048], [.0065, .053], [.0050, .056], [.0072, .061], [.0072, .066], [.0045, .071], [0, .072]], 16));
      terminal(g, out(PILLAR.x + .009, y, .238), .55, 8);
      const mid = (PILLAR.y[0] + PILLAR.y[1]) / 2, tip = mid + s * p.with.gap / 2, z = .262, end = y + s * .050;
      g.mat(BRASS); g.tube([[PILLAR.x, tip, z], [PILLAR.x, end, z]], .0028, 8); g.at((s > 0 ? right : left)(PILLAR.x, tip, z), () => g.turn([[0, -.001], [.0055, .001], [.0072, .0065], [.0055, .012], [.0028, .014]], 12));
      g.mat(EBONITE); cyl((s > 0 ? right : left)(PILLAR.x, end - s * .004, z), [[.004, 0], [.0078, .002], [.0078, .025], [.0068, .027], [0, .027]], 14);
      // Fine wire from the winding to its pillar.
      flex(g, [[AX.x + .083, y + s * -.012, AX.z + .010], [PILLAR.x - .02, y - s * .004, .206], [PILLAR.x, y, .229]], .0007, {mat: 'store/copper-dull', sides: 4});
    });
    // The break: post with its contact screw, and the spring that carries the iron head.
    g.mat(BRASS); g.box([AX.x - .016, .272, .106], [AX.x + .016, .300, .112], {bevel: .001}); g.box([AX.x - .010, .290, .111], [AX.x + .010, .297, .214], {bevel: .0015});
    g.at(right(AX.x, .281, .203), () => g.turn([[0, -.0015], [.0032, 0], [.0032, .022], [.009, .023], [.009, .029], [.0035, .030], [.0035, .034], [.0075, .035], [.0075, .039], [0, .040]], 16));
    p.move('hammer', () => { g.mat('store/steel-turned'); g.box([AX.x - .008, .2662, .112], [AX.x + .008, .2678, .213], {bevel: .0004}); g.mat('store/iron-scale'); g.at(right(AX.x, .2475, AX.z), () => g.turn([[0, 0], [.019, 0], [.0195, .002], [.0195, .016], [.017, .0187], [0, .0187]], 20)); g.mat(BRASS); g.at(right(AX.x, .2676, .203), () => g.turn([[.0035, 0], [.0035, .0035], [0, .0036]], 10)); });
    // Reverser and terminals in front of the break.
    g.mat(EBONITE); g.box([.030, .196, .106], [.118, .286, .110], {bevel: .001}); for (const [x, y] of [[.044, .272], [.066, .272], [.044, .246], [.066, .246]]) terminal(g, up(x, y, .110), .9, 10);
    g.mat(BRASS); g.box([.084, .206, .110], [.112, .210, .136], {bevel: .0008}); g.box([.084, .252, .110], [.112, .256, .136], {bevel: .0008}); g.at(right(.098, .204, .127), () => g.turn([[.0035, 0], [.0035, .008], [.011, .009], [.011, .042], [.0035, .043], [.0035, .056]], 16));
    g.mat('store/porcelain'); g.at(right(.098, .260, .127), () => g.turn([[.0045, 0], [.0085, .004], [.0065, .015], [.0088, .024], [.006, .031], [0, .032]], 14));
    for (const [x, y] of [[.128, -.285], [.128, 0], [.128, .285], [-.128, -.285], [-.128, .285]]) screw(g, up(x, y, .106), .004, y * 9);
    // Makers' plate.
    g.mat(BRASS); g.box([.1418, -.045, .044], [.1428, .045, .066], {skip: '-x', bevel: .0004}); g.mat(INK); for (const z of [.059, .0535, .048]) g.quad([.14285, -.034, z], [0, .068, 0], [0, 0, .0022]);  },
};
