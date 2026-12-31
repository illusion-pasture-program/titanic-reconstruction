// A vertical direct-acting steam pump of the feed: one steam cylinder over one pump on a
// common rod. An arm of the crosshead rocks a lever, and the lever works the valve in the
// chest at the steam cylinder. Weir's pumps, The Shipbuilder 1911, Fig. 67: the lever stands
// before the columns and is worked from the crosshead.
//
// Origin on the plates under the rod; its face to +x. Drawn at the lower end of the stroke.
import {place} from '../core.mjs';
import {duty, slid, strokes, swung} from '../pump-gear.mjs';
import {works} from '../works.mjs';
import {aim, bar, drum, studs} from '../rooms/machinery-kit.mjs';
import {fork, tilted} from './_pump-parts.mjs';

const MID = 1.41, HALF = .18, ARM = .24, SHORT = .06, OUT = ARM + SHORT, SWING = Math.atan(HALF / ARM) * 180 / Math.PI, LAW = strokes(HALF, 0, {go: 168});
const ROD = LAW[0][1], TURN = Math.atan(ROD / ARM) * 180 / Math.PI, VALVE = -SHORT * Math.tan(TURN * Math.PI / 180);

export default {
  name: 'feed-pump', label: 'Vertical steam pump', evidence: 'The Shipbuilder 1911, Fig. 67: Weir feed pumps', status: 'sister', ship: 'Olympic',
  note: 'Number of strokes a minute inferred; the stroke is as long as the columns of the figure allow', mount: 'floor', budget: 7000, wear: 2, material: 'machGloss', as: ['machinery/pump'],
  works: ({rate, duty: what}) => works({
    driver: {part: 'beat', unit: 'turns', from: 0, to: 1, rest: 0, secs: 60 / rate, ...duty(what, rate), by: 'steam'},
    parts: {beat: {turn: [1, 0, 0], at: [0, 0, MID], hidden: true}, rod: {slide: [0, 0, 1], zero: ROD}, lever: {turn: [0, 1, 0], at: [ARM, 0, MID], zero: TURN}, valve: {slide: [0, 0, 1], zero: VALVE}},
    links: [{cam: ['beat', 'rod'], law: LAW, round: true, name: 'steam on the piston'}, {cam: ['rod', 'lever'], law: swung(ARM, HALF), name: 'pin of the crosshead in the fork of the lever'}, {cam: ['lever', 'valve'], law: slid(SHORT, SWING, -1), name: 'short arm on the valve rod'}],
    touch: [['frame', 'rod', 'the rod in its two glands', {at: [0, 0, MID], r: .8}], ['frame', 'lever', 'the shaft in its bearings', {at: [ARM, 0, MID], r: .2}], ['frame', 'valve', 'the valve rod in its gland', {at: [OUT, 0, 1.93], r: .12}], ['rod', 'lever', 'the pin in the fork', {at: [0, .09, MID], r: .26}], ['lever', 'valve', 'the pin in the fork', {at: [OUT, 0, MID], r: .09}]],
  }),
  options: {form: 'plain', rate: 14, duty: 'feed'}, forms: {far: {with: {form: 'far'}, at: 11, budget: 1900}}, look: [0, 0, 1.3], photos: [],
  draw(g, p) {
    const far = p.with.form === 'far', N = n => far ? Math.max(6, Math.round(n * .5)) : n, nuts = (...a) => { if (!far) studs(g, ...a); };
    g.mat('machBed'); g.box([-.30, -.40, 0], [.30, .40, .08], {bevel: .015}); g.step = .4;
    g.turn([[.24, .08], [.24, .14], [.19, .16], [.19, .90], [.25, .92], [.25, .98], [.06, 1.0], [.06, 1.08], [.034, 1.08]], N(18)); nuts(.215, 8, .014, .02, .98);
    g.box([.10, -.17, .22], [.36, .17, .82], {bevel: .04}); for (const y of [-1, 1]) g.at(aim([.36, y * .08, .52], [1, 0, 0]), () => drum(g, .065, 0, .03, N(12)));
    g.mat('machSteel'); for (const [x, y] of [[-.15, -.15], [-.15, .15], [.15, -.15], [.15, .15]]) bar(g, [x, y, .96], [x, y, 1.78], .026, N(8));
    g.mat('machGloss'); g.turn([[.034, 1.72], [.05, 1.72], [.06, 1.74], [.24, 1.76], [.24, 1.83], [.205, 1.85], [.205, 2.42], [.24, 2.44], [.24, 2.5], [.12, 2.55], [0, 2.56]], N(20));
    g.mat('brass'); if (!far) for (const z of [1.93, 2.36]) g.turn([[.206, z], [.212, z + .005], [.212, z + .03], [.206, z + .035]], 20); g.mat('machBed'); nuts(.218, 10, .013, .02, 2.5);
    g.box([.16, -.13, 1.97], [.34, .13, 2.34], {bevel: .03}); g.at(place(OUT, 0, 0), () => g.turn([[.013, 1.90], [.028, 1.90], [.028, 1.93], [.040, 1.935], [.040, 1.975]], N(12)));
    g.mat('brass'); g.at(place(.25, 0, 2.34), () => g.turn([[.05, 0], [.05, .1], [.02, .12], [0, .12]], N(10))); g.at(place(-.1, .1, 2.54), () => g.turn([[.02, 0], [.02, .05], [.035, .06], [.035, .12], [0, .14]], N(10)));
    g.mat('machBed'); for (const y of [-.15, .15]) g.box([.13, y - .014, MID - .034], [ARM + .032, y + .014, MID + .034], {bevel: .006}); // bearings of the lever, on the two columns before it
    p.move('rod', () => { const Z = MID + ROD; g.mat('machSteel'); bar(g, [0, 0, Z - .60], [0, 0, Z + .60], .033, N(12)); g.mat('machBed'); g.box([-.07, -.07, Z - .08], [.07, .07, Z + .08], {bevel: .012}); g.mat('machSteel'); bar(g, [0, .06, Z], [0, .108, Z], .015, N(9)); });
    p.move('lever', () => g.at(tilted(ARM, MID, TURN), () => { g.mat('machSteel'); bar(g, [0, -.175, 0], [0, .175, 0], .016, N(10)); g.mat('machBed'); fork(g, .092, -.018, -ARM / Math.cos(SWING * Math.PI / 180) - .022, .0165, .014, {solid: .5, wide: .010}); fork(g, 0, .018, SHORT / Math.cos(SWING * Math.PI / 180) + .022, .0105, .010, {solid: 0}); }));
    p.move('valve', () => { const v = MID + VALVE; g.mat('machSteel'); bar(g, [OUT, -.026, v], [OUT, .012, v], .0095, N(8)); bar(g, [OUT, -.026, v - .015], [OUT, -.026, 1.835], .011, N(8)); g.box([OUT - .011, -.036, 1.82], [OUT + .011, .011, 1.842], {bevel: .003}); bar(g, [OUT, 0, 1.831], [OUT, 0, 2.04], .012, N(8)); });
  },
};
