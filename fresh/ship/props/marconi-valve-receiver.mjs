// The valve receiver, by which Titanic's operators read on waves of 250 to 750 metres: two
// Fleming valves in sleeves of copper gauze, two disc condensers and a sliding "billi"
// condenser on an ebonite lid. The two dark cylinders at the left of the plate are the valves.
//
// No museum gives its size. It is scaled in Fig. 18 of AWA Review 25 by the drums of its
// condensers, 100 mm across on the tuner, and by the inside view (Fig. 19, 1.28 to 1):
// 360 x 280, 140 high, within a tenth. In Titanic's plate it fills u 62 to 280: 355 mm.
import {BRASS, EBONITE, up, out, right, left, terminal, screw, knob, condenser, flex} from './_marconi.mjs';

const W = .360, D = .280, H = .140, WOOD = 'store/mahogany', F = D / 2 - .006;

export default {
  name: 'marconi-valve-receiver', label: 'Valve receiver with two Fleming valves',
  evidence: 'st0378 and AWA Review 25 (2012), Figs 1 and 18 to 21', status: 'photograph',
  note: 'Valves, condensers and lid from the plate and one surviving receiver. Outer size scaled within a tenth. Gauze sleeves are drawn whole, not woven. The two filament rheostats at the left end are simplified.',
  mount: 'table', budget: 14000, wear: 1, material: EBONITE,
  options: {}, joints: {aerial: [-.115, -.160, H + .02], earth: [-.115, .02, H + .02], battery: [0, -W / 2 - .03, .05]}, look: [0, 0, .12],
  moving: {slide: {how: 'slide', axis: [1, 0, 0], from: -.05, to: .02, rest: 0}},
  photos: [{file: 'evidence/video-every-picture/sources/st0378__commons.jpg', crop: [30, 580, 350, 800], note: 'Titanic, st0378', light: 'day'}],
  draw(g, p) {
    g.step = .25; g.mat(WOOD); g.box([-D / 2, -W / 2, 0], [D / 2, W / 2, .012], {bevel: .004}); g.box([-F, -W / 2 + .006, .011], [F - .004, W / 2 - .006, H - .011], {skip: '-z+z'});
    g.mat(EBONITE); g.box([F - .005, -W / 2 + .006, .011], [F, W / 2 - .006, H - .011], {bevel: .001}); g.box([-D / 2, -W / 2, H - .012], [D / 2, W / 2, H], {bevel: .004});
    condenser(g, -.020, -.105, H, 45); condenser(g, -.070, .095, H, 110);
    // The valves in their brass bayonet sockets, plugged and wired at the head.
    for (const [x, y] of [[-.098, -.040], [-.098, .022]]) {
      g.mat(BRASS); g.at(up(x, y, H), () => g.turn([[.021, 0], [.021, .004], [.0145, .005], [.0145, .034], [.0155, .035], [.0155, .038], [.013, .038], [.013, .030]], 22));
      g.mat('store/copper-dull'); g.at(up(x, y, H), () => g.turn([[.0122, .032], [.0122, .105], [.0108, .113], [.006, .119], [0, .120]], 20)); g.mat(EBONITE); g.at(up(x, y, H), () => g.turn([[.0126, .100], [.0126, .108], [.0118, .109]], 20));
      flex(g, [[x + .012, y, H + .104], [x + .030, y + .010, H + .080], [x + .034, y + .012, H + .030], [x + .030, y + .014, H + .004]], .0012, {mat: 'store/cotton-white', n: 4, sides: 5});
    }
    // Change-over switch, micrometer gap, blade switch.
    g.mat(EBONITE); g.at(up(-.050, .000, H), () => g.turn([[.017, 0], [.017, .006], [.0085, .010], [.0075, .046], [.0060, .056], [0, .058]], 16));
    g.mat(BRASS); g.at(up(.070, -.135, H), () => g.turn([[.017, 0], [.017, .004], [.0135, .005], [.0135, .030], [.015, .031], [.015, .035], [.0085, .036], [.0085, .040], [.0145, .041], [.0145, .049], [.012, .051], [0, .051]], 22)); g.mat('store/void'); g.at(out(.0837, -.135, H + .017), () => g.turn([[.006, 0], [0, .0002]], 14));
    for (const [x, y] of [[.104, -.106], [.104, -.056], [.088, -.020], [.108, -.012]]) { g.mat(BRASS); g.box([x - .010, y - .009, H], [x + .010, y + .009, H + .003], {bevel: .0006}); for (const s of [1, -1]) g.box([x + s * .004 - .001, y - .007, H + .002], [x + s * .004 + .001, y + .007, H + .017], {bevel: .0004}); }
    g.mat(BRASS); g.box([.1022, -.116, H + .011], [.1058, -.048, H + .020], {bevel: .0005}); g.mat(EBONITE); g.at(left(.104, -.116, H + .0155), () => g.turn([[.004, 0], [.0055, .004], [.0045, .020], [0, .022]], 10));
    // The sliding condenser: two ebonite-sleeved tubes over fixed rods, in brass cheeks, moved by a screw.
    const cy = .122, cx = .056, z = H + .036, plate = [[-.030, 0], [.030, 0], [.030, .034], [.022, .052], [0, .060], [-.022, .052], [-.030, .034]];
    g.at({X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [cx, cy, H], flip: false}, () => { g.mat(BRASS); for (const a of [-.052, .048]) { const q = plate.map(([u, v]) => [v, u]); g.fill(q, ([u, v]) => [u, v, a], {step: .2}); g.fill(q, ([u, v]) => [u, v, a + .003], {step: .2, flip: true}); g.loft([a, a + .003].map(h => q.map(([u, v]) => [u, v, h])), {closeU: true, flip: true, creaseCol: [0, 1, 2, 3, 4, 5, 6]}); } });
    g.mat(EBONITE); for (const s of [1, -1]) g.at(right(cx + s * .015, cy - .050, z), () => g.turn([[.0105, 0], [.0105, .098]], 16)); g.mat(BRASS); g.at(right(cx, cy - .054, z + .012), () => g.turn([[.0025, 0], [.0025, .106]], 8)); g.box([cx - .034, cy - .062, H], [cx + .034, cy - .050, H + .002], {bevel: .0005}); g.box([cx - .034, cy + .046, H], [cx + .034, cy + .060, H + .002], {bevel: .0005});
    g.mat(BRASS); for (const s of [1, -1]) g.at(right(cx + s * .015, cy + .000, z), () => g.turn([[.0108, 0], [.0125, .001], [.0125, .045], [.0108, .046]], 16)); g.box([cx - .028, cy - .003, H + .018], [cx + .028, cy + .001, H + .054], {bevel: .0008}); knob(g, left(cx, cy - .052, z + .012), .016, .009, {stem: .005, n: 20});
    p.move('slide', () => { g.mat(BRASS); g.box([cx - .002, cy + .004, H + .056], [cx + .002, cy + .012, H + .062], {bevel: .0005}); });
    // Tapped inductance on the front.
    for (let i = 0; i < 13; i++) { const a = (i / 12 * 200 - 130) * Math.PI / 180; g.mat(BRASS); g.at(out(F, -.075 + .036 * Math.sin(a), .068 + .036 * Math.cos(a)), () => g.turn([[.0042, 0], [.0042, .005], [.0036, .006], [0, .006]], 9)); }
    knob(g, out(F, -.075, .068), .029, .012, {stem: .014});
    // Rheostats of the filaments at the left end.
    for (const x of [-.055, .045]) { g.mat(EBONITE); g.box([x - .036, -W / 2 + .007, .030], [x + .036, -W / 2 - .004, .112], {bevel: .002}); g.mat('store/copper-dull'); g.at(up(x, -W / 2 - .014, .040), () => g.turn([[.010, 0], [.0115, .001], [.0115, .063], [.010, .064]], 14)); g.mat(BRASS); g.box([x - .030, -W / 2 - .032, .068], [x + .030, -W / 2 - .028, .074], {bevel: .001}); for (const s of [1, -1]) g.at(left(x + s * .028, -W / 2 - .003, .071), () => g.turn([[.0045, 0], [.0045, .034], [0, .035]], 9)); knob(g, left(x, -W / 2 - .030, .071), .010, .008, {stem: .004, n: 14}); }
    for (const y of [-.160, .160]) terminal(g, up(-.118, y, H)); terminal(g, up(-.118, .052, H), .9);
    for (const [x, y] of [[.126, -.168], [.126, .168], [-.126, -.168], [-.126, .168], [.126, 0]]) screw(g, up(x, y, H), .0034, y * 13 + x); for (const y of [-.160, .160]) for (const h of [.030, .114]) screw(g, out(F, y, h), .0034, y + h * 40);  },
};
