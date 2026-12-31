// The charging panel of the emergency accumulators, on the port wall at the end of the desk:
// a slate with coiled resistances above, two lamps in bayonet holders that limit the
// current, a voltmeter, and the double-pole switch that turns the cells from charging to
// sending. In the plate its edge fills the right border and one of its lamps burns.
//
// Order of parts after the makers' panel (AWA Review 25, Fig. 28) and the sister room
// (Fig. 3). Outer size .46 x .74 inferred from the plate: upper edge 1.77 over the floor,
// lower edge about 1.03, the breadth out of the picture.
import {BRASS, EBONITE, INK, out, up, terminal, screw} from './_marconi.mjs';
import {face, line, tick, hand} from './_engine-letters.mjs';
import {works} from '../works.mjs';

const W = .46, H = .74, S = .050, SLATE = 'store/slate-black';
export default {
  name: 'marconi-charging-panel', label: 'Charging panel of the emergency accumulators',
  evidence: 'st0378 uncropped and AWA Review 25 (2012), Figs 1, 28 and 29; Fig. 3 for a like panel', status: 'photograph',
  note: 'That it hangs there, its upper edge and a burning lamp are in the plate. Breadth, spacing of the parts and form of the switch are inferred from the makers’ picture and the sister room.',
  mount: 'wall', up: 1.4, budget: 16000, wear: 1, material: SLATE,
  options: {volts: 100}, joints: {mains: [S, -.17, -H / 2 + .03], cells: [S, .02, -H / 2 + .03], coil: [S, .17, -H / 2 + .03]}, look: [S, 0, 0],
  // At rest the switch stands open. `glow` is the glowing wire of the one lamp that burnt in Browne's
  // plate, a hair thicker than the cold one it lies round: the page leaves it out while the cells are
  // not on charge (CHARGING in ship/ships-time.mjs, with the evidence).
  works: works({
    driver: {part: 'switch', unit: 'degrees', from: -51.6, to: 51.6, rest: 0, secs: .5, by: 'the operator: thrown up or down as the poles of the mains lie, open when the cells are full'},
    parts: {switch: {turn: [0, 1, 0], at: [S + .012, 0, -.150]}, glow: {slide: [1, 0, 0]}},
    touch: [['frame', 'switch', 'the blades stand in their clips', {at: [S + .012, 0, -.150], r: .11}]],
  }),
  photos: [],
  draw(g, p) {
    g.step = .25; g.mat(SLATE); g.box([S - .022, -W / 2, -H / 2], [S, W / 2, H / 2], {bevel: .004}); g.mat('store/iron-japanned'); for (const s of [1, -1]) { g.box([.000, s * (W / 2 - .05) - .016, -H / 2 - .035], [.008, s * (W / 2 - .05) + .016, H / 2 + .035], {bevel: .002}); for (const z of [-H / 2 + .03, H / 2 - .03]) g.box([.007, s * (W / 2 - .05) - .012, z - .012], [S - .021, s * (W / 2 - .05) + .012, z + .012]); }
    // Resistances: spirals of iron wire between two rails of porcelain buttons.
    g.mat(BRASS); for (const z of [.345, .165]) g.box([S, -.205, z - .004], [S + .003, .205, z + .004], {bevel: .0006});
    for (let i = 0; i < 12; i++) { const y = -.19 + i * .0345; g.mat('store/porcelain'); for (const z of [.336, .174]) g.at(out(S, y, z), () => g.turn([[.0075, 0], [.0075, .012], [.0055, .015], [0, .0155]], 10)); g.mat('store/iron-scale'); g.at(up(S + .012, y, .180), () => g.turn(Array.from({length: 42}, (_, k) => [k % 2 ? .0066 : .0050, k * .0036]), 8, {crease: 90})); }
    // Voltmeter, 0 to 120 volts.
    const VY = .12, VZ = .070; g.at(out(S, VY, VZ), () => { g.mat(EBONITE); g.turn([[.076, 0], [.076, .004], [.070, .006], [.070, .044], [.072, .046], [.072, .054], [.064, .056], [.064, .050]], 36); });
    g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [S + .048, VY, VZ], flip: false}, () => { g.mat('store/enamelled-iron'); face(g, .0645, 0, {n: 36, rings: 3}); g.mat(INK); for (let i = 0; i <= 24; i++) tick(g, -60 + i * 5, i % 4 ? .049 : .046, .055, .0008, .0006); for (let i = 0; i <= 6; i += 2) { const a = (-60 + i * 20) * Math.PI / 180; line(g, String(i * 20), .038 * Math.sin(a), .038 * Math.cos(a) - .004, .008, .0006, {weight: .14}); } line(g, 'VOLTS', 0, -.024, .007, .0006, {weight: .14}); const a = -(p.with.volts - 60) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); g.at({X: [1, 0, 0], Y: [0, c, s], Z: [0, -s, c], o: [0, 0, 0], flip: false}, () => hand(g, [[.0022, -.014], [.0022, 0], [0, .052]], .003, .0008)); });
    // Two bayonet holders, with carbon lamps; the upper one burns while the cells are charged. It gives
    // no light to the bake: by day it would not show, and in the evening and the night it is dark.
    const wire = (mat, r) => { g.mat(mat); g.tube(Array.from({length: 25}, (_, i) => { const t = i / 24, a = t * Math.PI * 5; return [.008 * Math.cos(a), .008 * Math.sin(a), .056 + .056 * Math.sin(t * Math.PI)]; }), r, 4); };
    p.move('glow', () => g.at(out(S, -.145, .100), () => wire('store/lamp-filament', .0010)));
    for (const [y, z] of [[-.145, .100], [-.055, .040]]) g.at(out(S, y, z), () => { g.mat('store/porcelain'); g.turn([[.028, 0], [.028, .010], [.022, .014]], 22); g.mat(BRASS); g.turn([[.020, .012], [.0135, .016], [.0135, .044], [.0145, .045], [.0145, .048], [.0115, .048]], 18); g.mat('store/glass-blown'); g.turn([[.0115, .046], [.013, .056], [.024, .078], [.030, .100], [.027, .122], [.014, .137], [.003, .142], [0, .145]], 22); wire(INK, .0008); });
    // Change-over switch: two blades joined by an ebonite bar.
    for (const y of [-.040, .040]) for (const z of [-.225, -.150, -.075]) { g.mat(BRASS); g.box([S, y - .014, z - .011], [S + .005, y + .014, z + .011], {bevel: .001}); for (const s of [1, -1]) g.box([S + .004, y + s * .0045 - .0012, z - .009], [S + .022, y + s * .0045 + .0012, z + .009], {bevel: .0004}); }
    p.move('switch', () => { g.mat(BRASS); for (const y of [-.040, .040]) g.box([S + .010, y - .0030, -.156], [S + .100, y + .0030, -.144], {bevel: .0006}); g.mat(EBONITE); g.box([S + .092, -.052, -.159], [S + .104, .052, -.141], {bevel: .002}); g.at(out(S + .103, 0, -.150), () => g.turn([[.006, 0], [.009, .006], [.0075, .030], [.0095, .046], [.006, .054], [0, .055]], 14)); });
    // Porcelain fuses at the left, terminals along the foot.
    for (const z of [-.110, -.190]) for (const y of [-.185, -.130]) { g.mat(BRASS); for (const s of [1, -1]) g.box([S, y - .008, z + s * .028 - .006], [S + .016, y + .008, z + s * .028 + .006], {bevel: .001}); g.mat('store/porcelain'); g.at(up(S + .012, y, z - .022), () => g.turn([[.0065, 0], [.0085, .003], [.0085, .041], [.0065, .044]], 12)); }
    for (let i = 0; i < 6; i++) terminal(g, out(S, -.19 + i * .076, -.325), 1.1);
    for (const y of [-.2, .2]) for (const z of [-.35, .355]) screw(g, out(S, y, z), .006, y + z);
  },
};
