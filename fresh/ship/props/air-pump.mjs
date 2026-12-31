// A dual air pump of a condenser: one steam cylinder over the first barrel, whose rod works the
// bucket of the second by a beam. The Shipbuilder 1911, Fig. 64 (Weir's dual air pumps).
//
// Along x, the barrels at -.55 and +.55; origin on the plates. Drawn with the first bucket down.
import {place} from '../core.mjs';
import {duty, strokes} from '../pump-gear.mjs';
import {works} from '../works.mjs';
import {bar, drum, limb, studs} from '../rooms/machinery-kit.mjs';

const ARM = .55, PIN = 1.80, HALF = .14, BEAM = .37, STAND = .445, VX = -.31, LAW = strokes(HALF, 0, {go: 170}), LOW = LAW[0][1], deg = d => Math.atan(d / ARM) * 180 / Math.PI, TILT = deg(LOW);
// The beam turns about y: what lifts the end at -x lowers the other.
const D = Array.from({length: 17}, (_, i) => -HALF + 2 * HALF * i / 16), beam = D.map(d => [d, deg(d)]), other = D.map(d => [deg(d), -d]), valve = D.map(d => [deg(d), d * -VX / ARM]);

export default {
  name: 'air-pump', label: 'Dual air pump', evidence: 'The Shipbuilder 1911, Fig. 64: dual air pumps', status: 'sister', ship: 'Olympic',
  note: 'Stroke and number of strokes inferred', mount: 'floor', budget: 9000, wear: 2, material: 'machGloss', as: ['machinery/air-pump'],
  works: ({rate, duty: what}) => works({
    driver: {part: 'beat', unit: 'turns', from: 0, to: 1, rest: 0, secs: 60 / rate, ...duty(what, rate), by: 'steam'},
    parts: {beat: {turn: [0, 1, 0], at: [0, 0, PIN], hidden: true}, first: {slide: [0, 0, 1], zero: LOW}, beam: {turn: [0, 1, 0], at: [0, 0, PIN], zero: TILT}, second: {slide: [0, 0, 1], zero: -LOW}, valve: {slide: [0, 0, 1], zero: LOW * -VX / ARM}},
    links: [{cam: ['beat', 'first'], law: LAW, round: true, name: 'steam on the piston'}, {cam: ['first', 'beam'], law: beam, name: 'pin of the first rod in the slot of the beam'}, {cam: ['beam', 'second'], law: other, name: 'pin of the second rod in the slot of the beam'}, {cam: ['beam', 'valve'], law: valve, name: 'the valve rod on the beam'}],
    touch: [['frame', 'first', 'the rod in its glands', {at: [-ARM, 0, 1.9], r: .8}], ['frame', 'second', 'the rod in its gland', {at: [ARM, 0, 1.45], r: .4}], ['frame', 'beam', 'the pin of the beam in its bearings', {at: [0, 0, PIN], r: .52}], ['first', 'beam', 'pins in the slots', {at: [-ARM, 0, PIN], r: .46}], ['second', 'beam', 'pins in the slots', {at: [ARM, 0, PIN], r: .46}], ['frame', 'valve', 'the valve rod in its glands', {at: [VX, 0, 2.32], r: .26}], ['beam', 'valve', 'eye of the valve rod on its pin', {at: [VX, 0, PIN], r: .12}]],
  }),
  options: {form: 'plain', rate: 20, duty: 'sea'}, forms: {far: {with: {form: 'far'}, at: 11, budget: 2400}}, look: [0, 0, 1.6], photos: [],
  draw(g, p) {
    const far = p.with.form === 'far', N = n => far ? Math.max(6, Math.round(n * .5)) : n, nuts = (...a) => { if (!far) studs(g, ...a); };
    g.step = .5; g.mat('machBed'); g.box([-1.1, -.55, 0], [1.1, .55, .14], {bevel: .02});
    for (const x of [-ARM, ARM]) { g.mat('machGloss'); g.at(place(x, 0, 0), () => { g.turn([[.5, .14], [.5, .22], [.43, .24], [.43, 1.18], [.5, 1.2], [.5, 1.28], [.36, 1.33], [.1, 1.38], [.1, 1.48], [.05, 1.48]], N(26)); nuts(.465, 14, .016, .026, 1.28); }); }
    g.mat('machGloss'); g.at(place(-ARM, 0, 0), () => { g.turn([[.05, 2.15], [.30, 2.2], [.30, 2.26], [.25, 2.28], [.25, 2.82], [.30, 2.84], [.30, 2.9], [0, 2.95]], N(22)); nuts(.275, 9, .014, .022, 2.9); });
    g.mat('machSteel'); for (const [x, y] of [[-.85, -.3], [-.85, .3], [-.25, -.3], [-.25, .3]]) bar(g, [x, y, 1.28], [x, y, 2.24], .032, N(8)); g.mat('machBed'); g.box([-.92, -.37, 2.155], [-.18, .37, 2.205], {bevel: .01}); // the plate on the four columns, under the steam cylinder
    for (const y of [-STAND, STAND]) { g.box([-.22, y - .055, 1.21], [.22, y + .055, 1.29], {bevel: .01}); /* a bridge across both barrels bears the beam */ limb(g, [[1.28, .12, .034], [1.70, .07, .030], [1.86, .062, .030]].map(([z, a, b]) => ({c: [0, y, z], a, b, e: .01}))); }
    g.mat('machGloss'); g.box([-.2, -.25, .4], [.2, .25, .95], {bevel: .03}); g.box([-1.02, -.2, .42], [-.9, .2, .88], {bevel: .02}); g.box([.9, -.2, .72], [1.0, .2, 1.18], {bevel: .02}); g.box([-.36, -.12, 2.38], [-.26, .12, 2.70], {bevel: .02}); // suction and delivery at the ends, steam chest inboard
    g.at(place(VX, 0, 0), () => g.turn([[.014, 2.32], [.030, 2.32], [.030, 2.35], [.042, 2.355], [.042, 2.39]], N(12)));
    // A rod: into its barrel or up into the steam cylinder, with the pin across that takes both beams.
    const rod = (x, d, top) => { const z = PIN + d; g.mat('machSteel'); bar(g, [x, 0, z - .52], [x, 0, top], .048, N(12)); bar(g, [x, -BEAM - .045, z], [x, BEAM + .045, z], .032, N(10)); g.mat('machBed'); g.box([x - .075, -.075, z - .065], [x + .075, .075, z + .065], {bevel: .012}); };
    p.move('first', () => rod(-ARM, LOW, PIN + LOW + .75)); p.move('second', () => rod(ARM, -LOW, PIN - LOW + .10));
    p.move('beam', () => { const t = TILT * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); g.at({X: [c, 0, -s], Y: [0, 1, 0], Z: [s, 0, c], o: [0, 0, PIN], flip: false}, () => {
      g.mat('machBed'); for (const y of [-BEAM, BEAM]) g.loft([[-.66, .035], [-.63, .062], [-.5, .066], [0, .125], [.5, .066], [.63, .062], [.66, .035]].map(([x, h]) => [[x, y - .026, -h], [x, y + .026, -h], [x, y + .026, h], [x, y - .026, h]]), {closeU: true, creaseCol: [0, 1, 2, 3, 4]}); for (const y of [-BEAM, BEAM]) for (const q of [-1, 1]) g.box([q > 0 ? .64 : -.662, y - .026, -.035], [q > 0 ? .662 : -.64, y + .026, .035], {});
      g.mat('machSteel'); bar(g, [0, -.51, 0], [0, .51, 0], .045, N(12)); bar(g, [VX / c, -BEAM - .03, 0], [VX / c, BEAM + .03, 0], .014, N(8)); });
    });
    p.move('valve', () => { const z = PIN + LOW * -VX / ARM; g.mat('machSteel'); g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [VX, 0, z], flip: false}, () => drum(g, .028, -.018, .018, N(12))); bar(g, [VX, 0, z + .02], [VX, 0, 2.41], .012, N(8)); });
  },
};
