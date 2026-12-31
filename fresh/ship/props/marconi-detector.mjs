// The magnetic detector ("Maggie") on the wall over the tuner, hung by its base with the
// glass of its cover to the room. A band of iron wires runs round two ebonite discs past
// two horseshoe magnets and through the coils; clockwork in the base drives one disc.
//
// Outer size: 206 x 475 x 265 (Science Museum 12739), 210 x 485 x 280 (Museums Victoria
// ST 15464). In Titanic's plate the front corner, the wall corner and the winding handle
// give its place; its height there comes out at 227 mm, 19 more than the museum's piece.
// Inside after AWA Review 25, Figs 12 and 13. Hung as in Figs 1 and 3, handle to the right,
// which brings the board with the terminals E T T A to the upper edge.
import {BRASS, EBONITE, out, right, terminal, screw, flex, TAU} from './_marconi.mjs';

const W = .480, H = .208, D = .265, BASE = .100, WOOD = 'store/mahogany', DISC = {r: .055, y: .125, z: -.012, x: .121};
export const SPEED = 1.6 / 60 / DISC.r;      // radians a second: the band goes 1.6 m a minute

export default {
  name: 'marconi-detector', label: 'Magnetic detector',
  evidence: 'st0378 and AWA Review 25 (2012), Figs 1, 3, 12 and 13; Science Museum 12739 and Museums Victoria ST 15464 for size', status: 'photograph',
  note: 'Case, handle and place from Titanic’s plate; inside from surviving pieces. Discs 110 across and 250 apart are scaled from the makers’ diagram within 5 mm. The clockwork in the base is not drawn. Both discs have one radius and one band, so they turn alike, 4.6 turns a minute.',
  mount: 'wall', up: 1.2, budget: 9000, wear: 1, material: WOOD,
  options: {}, joints: {aerial: [BASE + .02, .03, H / 2], earth: [BASE + .02, -.03, H / 2], phones: [BASE + .02, .01, H / 2]}, look: [D, 0, 0],
  moving: {
    driver: {how: 'turn', at: [DISC.x, DISC.y, DISC.z], axis: [1, 0, 0], from: 0, to: TAU, rest: 0},
    idler: {how: 'turn', at: [DISC.x, -DISC.y, DISC.z], axis: [1, 0, 0], from: 0, to: TAU, rest: 0},
  },
  photos: [{file: 'evidence/video-every-picture/sources/st0378__commons.jpg', crop: [340, 470, 700, 690], note: 'Titanic, st0378', light: 'day'}],
  draw(g, p) {
    g.step = .25; const Y = W / 2, Z = H / 2;
    // Base with its moulding toward the wall, and a sunk top.
    g.mat(WOOD); g.box([0, -Y - .004, -Z - .004], [.012, Y + .004, Z + .004], {bevel: .003}); g.box([.011, -Y + .002, -Z + .002], [BASE, Y - .002, Z - .002], {bevel: .003, skip: '-x'});
    // Cover: four boards and a frame that holds the glass.
    const t = .010; for (const s of [1, -1]) { g.box([BASE, s * Y, -Z], [D - .012, s * (Y - t), Z], {bevel: .001, skip: '-x'}); g.box([BASE, -Y + t, s * Z], [D - .012, Y - t, s * (Z - t)], {bevel: .001, skip: '-x-y+y'}); }
    const f = .020; for (const s of [1, -1]) { g.box([D - .013, s * (Y + .002), -Z - .002], [D, s * (Y - f), Z + .002], {bevel: .002}); g.box([D - .013, -Y + f, s * (Z + .002)], [D, Y - f, s * (Z - f)], {bevel: .002, skip: '-y+y'}); }
    g.mat('store/glass-clear'); g.quad([D - .006, -Y + f - .003, -Z + f - .003], [0, W - 2 * f + .006, 0], [0, 0, H - 2 * f + .006], {step: 9}); g.quad([D - .008, -Y + f - .003, -Z + f - .003], [0, W - 2 * f + .006, 0], [0, 0, H - 2 * f + .006], {step: 9, back: true});
    // The two discs, grooved, on brass studs. The right one is driven.
    const disc = (name, y) => p.move(name, () => g.at(out(DISC.x - .010, y, DISC.z), () => {
      g.mat(EBONITE); g.turn([[.012, -.010], [.012, 0], [DISC.r + .003, 0], [DISC.r + .003, .003], [DISC.r, .005], [DISC.r + .003, .008], [DISC.r + .003, .011], [DISC.r - .001, .012], [.010, .0122]], 40);
      g.mat(BRASS); g.turn([[.011, .012], [.011, .015], [.005, .0155], [.005, .019], [0, .0195]], 14); g.box([-.0035, .018, .0121], [.0035, .024, .0136], {bevel: .0005});
    }));
    disc('driver', DISC.y); disc('idler', -DISC.y);
    // The band: seventy silk-covered iron wires, laid once round both.
    const bx = DISC.x - .005, top = DISC.z + DISC.r, half = (y, from) => Array.from({length: 13}, (_, i) => { const a = from - i / 12 * Math.PI; return [bx, y + DISC.r * Math.cos(a), DISC.z + DISC.r * Math.sin(a)]; });
    g.mat('store/copper-dull'); g.tube([...half(DISC.y, Math.PI / 2), ...half(-DISC.y, -Math.PI / 2), [bx, DISC.y, top]], .0019, 6);
    // Bridge with the two horseshoe magnets, like poles together, over the coils.
    g.mat(WOOD); g.box([BASE - .001, -.050, DISC.z - .040], [BASE + .070, .050, DISC.z - .018], {bevel: .002}); g.box([BASE + .045, -.052, DISC.z - .020], [BASE + .058, .052, DISC.z - .002], {bevel: .0015});
    g.mat('store/steel-forged'); for (const s of [1, -1]) { const m = Array.from({length: 11}, (_, i) => { const a = Math.PI * i / 10; return [BASE + .040, s * .024 + .015 * Math.cos(a), DISC.z - .012 - .020 - .015 * Math.sin(a)]; }); g.tube([[BASE + .040, s * .024 + .015, DISC.z + .036], ...m, [BASE + .040, s * .024 - .015, DISC.z + .036]], .0048, 7, {caps: true}); }
    for (const s of [1, -1]) screw(g, out(BASE + .058, s * .024, DISC.z - .011), .0045, s);
    // Primary on a glass tube, secondary bobbin on it, both threaded by the band.
    g.mat('store/glass-blown'); g.at(right(bx, -.036, top), () => g.turn([[.0032, 0], [.0032, .072]], 10));
    g.mat('store/cotton-white'); g.at(right(bx, -.027, top), () => g.turn([[.0034, 0], [.0044, .001], [.0044, .053], [.0034, .054]], 12));
    g.mat(EBONITE); for (const s of [-.012, .009]) g.at(right(bx, s, top), () => g.turn([[.004, 0], [.018, 0], [.018, .003], [.004, .003]], 20)); g.mat('store/copper-dull'); g.at(right(bx, -.009, top), () => g.turn([[.014, 0], [.014, .018]], 20));
    // Terminal board at the upper edge: E T T A.
    g.mat(EBONITE); g.box([BASE - .001, -.085, Z - .032], [BASE + .012, .085, Z - .014], {bevel: .001}); for (const [i, y] of [-.066, -.022, .022, .066].entries()) { terminal(g, out(BASE + .012, y, Z - .023), .9); flex(g, [[BASE + .016, y, Z - .030], [BASE + .012, y * .7, Z - .040], [bx, y * .35, top + .003]], .0007, {mat: 'store/copper-dull', sides: 4, n: 3}); void i; }
    // Guides of the band, and the stop lever at the driven end.
    g.mat(BRASS); for (const s of [1, -1]) g.at(out(BASE, s * .056, top), () => g.turn([[.006, 0], [.006, .008], [.003, .009], [.003, .018], [.0055, .019], [.0055, .021], [0, .0215]], 12));
    g.at(right(.040, Y - .002, -.052), () => g.turn([[.009, 0], [.009, .003], [.004, .004], [.004, .012], [.009, .013], [.009, .022], [.007, .024], [0, .024]], 16));
    // The winding handle: a rod with a cross bar, one end of it toward the room.
    g.mat('store/nickel-plate'); g.at(right(.060, Y - .002, 0), () => { g.turn([[.012, 0], [.012, .003], [.0075, .004], [.0075, .042], [.0055, .043], [.0050, .096]], 14); }); g.at(right(.060, Y + .100, 0), () => g.turn([[.004, -.012], [.0095, -.006], [.0105, 0], [.0095, .006], [0, .011]], 14));
    g.tube([[.024, Y + .100, 0], [.096, Y + .100, 0]], .0043, 9, {caps: true});
    for (const y of [-Y + .02, Y - .02]) for (const z of [-Z + .014, Z - .014]) screw(g, out(D, y, z), .003, y * z * 400);
    // Lugs that hold it to the wall.
    g.mat(BRASS); for (const y of [-.17, .17]) for (const s of [1, -1]) { g.box([0, y - .011, s * Z], [.0025, y + .011, s * (Z + .024)], {bevel: .0006}); screw(g, out(.0026, y, s * (Z + .015)), .0036, y * s * 9); }  },
};
