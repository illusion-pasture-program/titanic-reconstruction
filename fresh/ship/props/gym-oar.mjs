// An oar of the rowing machines, on its iron stand.
//
// How the force goes: hands -> loom -> scarfed iron sleeve and socket -> level pin -> boss, which
// turns on an upright pin in the lid of the bowl -> friction ring under the lid, pressed by the nut
// with the two ears on top of the pin -> bowl, column, three-lobed foot, bolts. So the oar can swing
// fore and aft and dip, and is harder to pull the tighter the nut.
//
// Axes: the oar lies towards +x; z up from the deck; the origin under the bowl.
import {works} from '../works.mjs';
import {FINE, TAU, BLACK, BRIGHT, STEEL, ASH, range, mix, sides, onX, turnY, bar, nut, slab, place} from './_gym.mjs';

const PIN = {x: .034, z: .418}, RIM = .362, LID = .350, LONG = 1.06;
// Stand, and grip of its oar as it rests: H1730, on the floor and on the line where the grips meet.
export const OARS = [[9.32, 1.48, 9.06, 2.445], [8.32, 1.49, 8.27, 2.445], [9.11, 3.47, 9.13, 2.535], [8.17, 3.45, 8.33, 2.535]], GRIP = .80;
export const lie = ([x, y, a, b]) => [x, y, Math.atan2(b - y, a - x)];
const UP = Math.asin((GRIP - PIN.z) / LONG), SWEEP = 42, DIP = 14;

export const drive = works({
  parts: {boss: {turn: [0, 0, 1], at: [0, 0, 0]}, oar: {turn: [0, -1, 0], at: [PIN.x, 0, PIN.z], on: 'boss', limits: [-DIP, DIP]}, ears: {turn: [0, 0, 1], at: [0, 0, 0], on: 'boss'}},
  links: [],
  touch: [['boss', 'frame', 'the boss stands on the lid and turns on its pin', {at: [0, 0, LID], r: .06}], ['oar', 'boss', 'the level pin through the fork of the boss', {at: [PIN.x, 0, PIN.z], r: .030, on: 'boss'}], ['ears', 'boss', 'the nut on the thread of the pin', {at: [0, 0, .442], r: .030, on: 'boss'}]],
  driver: {part: 'boss', unit: 'degrees', from: -SWEEP, to: SWEEP, rest: 0, secs: 1.6, by: 'the rower, who swings the oar'},
  drives: {dip: {part: 'oar', unit: 'degrees', from: -DIP, to: DIP, rest: 0, secs: .8, by: 'the rower, who lifts and dips it'}, brake: {part: 'ears', unit: 'turns', from: 0, to: 1, rest: 0, secs: 2, by: 'the nut that presses the friction ring'}},
});

export default {
  name: 'gym-oar', label: 'Oar of the rowing machine, on its stand', evidence: 'H1730 (Titanic, 1912), print st0217; st0231, Titanic', status: 'photograph',
  note: 'All that stands above the lid of the bowl is seen, and the foot with its bolts. What makes the oar hard to pull is hidden in the bowl: a friction ring is inferred from the nut with ears on the pin; it could also have been oil. The white label on the column is seen, its words are not legible.',
  mount: 'floor', budget: 5200, wear: 1, material: BLACK, options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 2, budget: 12000}, far: {with: {form: 'far'}, at: 10, budget: 950}}, look: [.4, 0, .4], works: drive,
  photos: [{file: 'harland-wolff/H1730.jpg', crop: [240, 690, 350, 860], note: 'Titanic, 1912', light: 'day'}],
  draw(g, p) {
    const F = FINE[p.with.form] ?? FINE.plain, n = v => sides(F, v), box = (a, b, bevel = .001) => g.box(a, b, {bevel: F.far ? 0 : bevel}); g.step = .4; g.mat(BLACK);
    // Foot: a plate with three lobes and hollow edges, three ribs, column, bowl with a rolled rim.
    const M = F.far ? 2 : F.near ? 12 : 6, edge = r => range(0, 1, M * 3).slice(0, -1).map(t => { const a = t * TAU + .35, w = (1 + Math.cos(3 * (a - .35))) / 2, k = mix(.066, .158, w ** 1.7) - r; return [k * Math.cos(a), k * Math.sin(a)]; }), A = edge(0), B = edge(.006); g.loft([[A, 0], [A, .013], [B, .018]].map(([E, z]) => E.map(([x, y]) => [x, y, z])), {closeU: true}); g.fill(B, ([x, y]) => [x, y, .018], {step: 9, flip: true});
    g.turn(F.far ? [[.080, .017], [.042, .09], [.032, .20], [.036, .238]] : [[.086, .017], [.070, .026], [.054, .045], [.045, .072], [.039, .11], [.034, .16], [.032, .205], [.033, .226], [.036, .240]], n(28));
    for (let i = 0; i < 3; i++) { const a = .35 + i / 3 * TAU, c = Math.cos(a), s = Math.sin(a); if (!F.far) g.at(place(0, 0, 0, a), () => { slab(g, [[.036, .150], [.050, .082], [.082, .044], [.128, .024], [.132, .016], [.030, .016]], -.0065, .0065); }); nut(g, F, [.139 * c, .139 * s, .017], [0, 0, 1], .0125, BLACK); }
    g.turn(F.far ? [[.036, .238], [.085, .275], [.108, RIM - .01], [.108, RIM], [.096, RIM], [.096, LID - .004]] : [[.036, .239], [.050, .243], [.070, .256], [.088, .278], [.100, .306], [.106, .334], [.108, .350], [.112, .353], [.113, RIM - .004], [.110, RIM], [.103, RIM], [.099, RIM - .004], [.098, LID - .004]], n(44));
    if (!F.far) { nut(g, F, [.062, -.012, .252], [.45, -.10, -.89], .008, BLACK); g.mat(BRIGHT); g.at(place(0, 0, 0), () => g.tube(range(0, 1, F.near ? 44 : 24).map(t => [.1085 * Math.cos(t * TAU), .1085 * Math.sin(t * TAU), RIM - .0005]), .0032, 5)); }
    // Lid, held by three screws; at one side its hinge with a bolt and the clasp.
    g.mat(BRIGHT); g.turn([[.098, LID - .003], [.096, LID], [0, LID]], n(40)); for (let i = 0; i < 3; i++) nut(g, F, [.076 * Math.cos(i * 2.1 + 1.2), .076 * Math.sin(i * 2.1 + 1.2), LID], [0, 0, 1], .0065); g.at(place(0, 0, 0, -.62), () => { g.mat(BLACK); for (const s of [1, -1]) if (!F.far) slab(g, [[.100, .330], [.122, .322], [.140, .332], [.144, .348], [.136, .364], [.104, .364]], s > 0 ? .014 : -.022, s > 0 ? .022 : -.014); g.mat(STEEL); turnY(g, .130, .346, [[0, -.028], [.008, -.027], [.008, -.0225], [.0055, -.022], [.0055, .022], [.008, .0225], [.008, .027], [0, .028]], n(12)); g.mat(BRIGHT); if (!F.far) box([.094, -.0125, .354], [.137, .0125, .374], .002); });
    if (!F.far) { g.mat('store/enamel-white'); g.at(place(0, 0, 0, 2.6), () => box([.0325, -.013, .150], [.0365, .013, .184], .0004)); }
    p.move('boss', () => {
      g.mat(BRIGHT); g.turn(F.far ? [[.034, LID], [.034, .366], [.022, .372], [.022, .428], [0, .428]] : [[.035, LID], [.036, .353], [.036, .364], [.033, .367], [.026, .369], [.023, .374], [.023, .424], [.020, .428], [0, .428]], n(28)); for (const s of [1, -1]) slab(g, [[.010, .392], [.030, .392], ...range(-Math.PI / 2, Math.PI / 2, F.far ? 2 : 8).map(q => [PIN.x + .014 * Math.cos(q), PIN.z + .014 * Math.sin(q)]), [.010, .432]], s > 0 ? .0135 : -.0205, s > 0 ? .0205 : -.0135);
      g.mat(STEEL); g.turn([[0, .425], [.0065, .426], [.0065, .474], [.005, .478], [0, .479]], n(12)); turnY(g, PIN.x, PIN.z, [[0, -.026], [.009, -.025], [.009, -.021], [.0060, -.0205], [.0060, .0205], [0, .021]], n(14)); nut(g, F, [PIN.x, .0205, PIN.z], [0, 1, 0], .008, STEEL);
    });
    p.move('ears', () => { g.mat(BRIGHT); g.turn([[.0068, .4295], [.017, .430], [.017, .434], [.013, .437], [.012, .452], [.0068, .453]], n(18)); for (const s of [1, -1]) g.tube([[s * .010, 0, .444], [s * .020, 0, .449], [s * .027, 0, .458]], t => mix(.0050, .0065, t), F.far ? 3 : 7, {caps: true}); });
    p.move('oar', () => {
      // Socket with its eye, sleeve in two halves cut to a scarf, wing screw through both, loom of ash.
      const c = Math.cos(UP), s = Math.sin(UP), T = {X: [0, 1, 0], Y: [-s, 0, c], Z: [c, 0, s], o: [PIN.x, 0, PIN.z], flip: false};
      g.mat(BRIGHT); turnY(g, PIN.x, PIN.z, [[.0063, -.0128], [.0125, -.0125], [.0125, .0125], [.0063, .0128]], n(20)); g.at(T, () => {
        g.turn([[0, .0110], [.0118, .0115], [.0118, .024], [.0165, .030], [.0165, .098], [.014, .101]], n(20)); g.mat(BLACK); g.turn([[.014, .096], [.0225, .097], [.0245, .101], [.0245, .170], [.0258, .176]], n(24));
        for (const e of [1, -1]) g.loft(range(0, 1, F.far ? 2 : F.near ? 12 : 6).map(t => { const z = .175 + t * (e > 0 ? .150 : .110), w = Math.PI / 2 * (t < .45 ? 1 : 1 - .80 * ((t - .45) / .55) ** 1.4), r = .0262 + .0010 * t; return range(-1, 1, F.far ? 2 : 8).map(k => [r * Math.sin(w * k), e * r * Math.cos(w * k), z]); }), {both: true});
        for (const z of [.128, .205, .265]) if (!F.far) { g.mat(STEEL); for (const e of [1, -1]) g.at({X: [1, 0, 0], Y: [0, 0, -e], Z: [0, e, 0], o: [0, e * .0244, z], flip: false}, () => g.turn([[.005, 0], [.004, .0026], [0, .0032]], 8)); }
        // Wing screw: two broad ears, across the sleeve.
        g.mat(BLACK); g.at(onX(.0235, 0, .150), () => g.turn([[.010, 0], [.010, .008], [0, .010]], n(12))); for (const e of [1, -1]) { const P = range(0, TAU, F.far ? 5 : 14).slice(0, -1).map(q => [.038 + e * 0 + .0045 * 0 + .013 * Math.cos(q) - .006, e * .021 + .015 * Math.sin(q)]); g.loft([-1, 1].map(k => P.map(([x, y]) => [x + .004, y, .150 + k * .0022])), {closeU: true, both: true}); for (const k of [-1, 1]) g.fill(P, ([x, y]) => [x + .004, y, .150 + k * .0022], {step: 9, flip: k < 0}); }
        g.mat(ASH); g.turn(F.far ? [[.0245, .17], [.027, .45], [.021, LONG - .03], [0, LONG]] : [[.0250, .172], [.0262, .26], [.0275, .40], [.0275, .55], [.0255, .75], [.0225, .90], [.0205, .97], [.0205, LONG - .022], [.0170, LONG - .007], [.009, LONG - .001], [0, LONG]], n(24));
      });
    });
  },
};
