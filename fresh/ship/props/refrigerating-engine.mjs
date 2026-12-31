// Duplex carbonic-acid refrigerating machine of J. and E. Hall at work: two steam cylinders at
// one end, each with its compressor on the same rod, connecting rods to a crank shaft at the
// other, and one flywheel between. The Shipbuilder 1911, Fig. 72 (photograph).
//
// Along x, the shaft at +1.45; origin on the plates. Drawn with the crank of the side at -y
// forward, the other a quarter turn on.
import {place} from '../core.mjs';
import {duty} from '../pump-gear.mjs';
import {works} from '../works.mjs';
import {TAU, aim, alongX, bar, drum} from '../rooms/machinery-kit.mjs';

const S = 1.45, Z = .88, THROW = .15, LONG = .62, SIDES = [['1', -.55, 0], ['2', .55, Math.PI / 2]];
const pinOf = ([, y, a]) => [S + THROW * Math.cos(a), y, Z + THROW * Math.sin(a)], headOf = c => { const [x, y, z] = pinOf(c); return [x - Math.sqrt(LONG ** 2 - (z - Z) ** 2), y, Z]; };

export default {
  name: 'refrigerating-engine', label: 'Refrigerating engine', evidence: 'The Shipbuilder 1911, Fig. 72: J. and E. Hall refrigerating machine', status: 'photograph', ship: 'Olympic and Titanic',
  note: 'Simplified. Stroke and turns a minute inferred', mount: 'floor', budget: 9000, wear: 2, material: 'machGloss', as: ['machinery/refrigerator'],
  works: ({rate, duty: what}) => {
    const parts = {shaft: {turn: [0, 1, 0], at: [S, 0, Z]}}, links = [], touch = [['frame', 'shaft', 'the shaft in its bearings', {at: [S, 0, Z], r: 1.05}]];
    for (const c of SIDES) { const [n, y] = c, a = pinOf(c), b = headOf(c); parts[`head-${n}`] = {slide: [1, 0, 0]}; parts[`con-${n}`] = {rod: [['shaft', a], [`head-${n}`, b]]}; links.push({rod: ['shaft', `head-${n}`], pins: [a, b], name: `connecting rod ${n}`}); touch.push(['shaft', `con-${n}`, 'big end on its pin', {at: [S, y, Z], r: .3}], [`head-${n}`, `con-${n}`, 'small end on its pin', {at: [S - LONG, y, Z], r: .3}], ['frame', `head-${n}`, 'the rod through the glands, the shoe on its guide', {at: [-.3, y, Z], r: 1.4}]); }
    return works({driver: {part: 'shaft', unit: 'turns', from: 0, to: 1, rest: 0, secs: 60 / rate, ...duty(what, rate), by: 'its two steam cylinders'}, parts, links, touch});
  },
  options: {form: 'plain', rate: 70, duty: 'sea'}, forms: {far: {with: {form: 'far'}, at: 13, budget: 3200}}, joints: {evaporator: [-.2, -.18, 1.36], condenser: [-.2, .18, 1.36]}, look: [0, 0, .9], photos: [],
  draw(g, p) {
    const far = p.with.form === 'far', N = n => far ? Math.max(6, Math.round(n * .5)) : n;
    // The bed, open in its middle for the wheel.
    g.step = .6; g.mat('machBed'); g.box([-2.25, -1.02, 0], [.62, 1.02, .42], {bevel: .03}); for (const q of [-1, 1]) g.box([.60, q > 0 ? .13 : -1.02, 0], [2.25, q > 0 ? 1.02 : -.13, .42], {bevel: .03}); g.box([-2.3, -1.08, 0], [2.3, 1.08, .06], {});
    for (const [, y] of SIDES) {
      g.mat('machGloss'); g.at(alongX(0, y, Z), () => { g.turn([[0, -2.2], [.30, -2.2], [.30, -2.13], [.25, -2.12], [.25, -1.42], [.30, -1.41], [.30, -1.34], [.08, -1.33], [.08, -1.2], [.04, -1.2]], N(20)); g.turn([[.04, -.61], [.08, -.61], [.08, -.55], [.22, -.55], [.22, -.48], [.15, -.47], [.15, .1], [.22, .11], [.22, .18], [.07, .18], [.07, .24], [.04, .24]], N(18)); });
      g.box([-2.0, y + (y > 0 ? .2 : -.42), .65], [-1.5, y + (y > 0 ? .42 : -.2), 1.12], {bevel: .03}); g.box([-2.1, y - .22, .4], [-1.45, y + .22, .68], {bevel: .02}); g.box([-.5, y - .2, .4], [.1, y + .2, .75], {bevel: .02});
      g.box([-1.05, y - .1, .40], [-.88, y + .1, 1.0], {bevel: .02}); // a steady between the two cylinders
      g.box([.48, y - .16, .4], [1.06, y + .16, .74], {bevel: .02}); g.mat('machSteel'); g.box([.48, y - .11, .735], [1.06, y + .11, .755], {}); // guide of the crosshead
      g.mat('machGloss'); for (const q of [-1, 1]) { g.box([1.25, y + q * .27 - .06, .4], [1.65, y + q * .27 + .06, Z], {bevel: .02}); g.at(aim([S, y + q * .27, Z], [0, 1, 0]), () => drum(g, .125, -.06, .06, N(18))); }
    }
    g.mat('machBed'); bar(g, [-.24, 0, .42], [-.24, 0, 1.25], .03); g.box([-.25, -.36, 1.2], [-.2, .36, 1.52], {bevel: .01}); // board of the two gauges, which are set on it as objects of their own
    p.move('shaft', () => {
      g.mat('machSteel'); for (const [a, b] of [[-1.0, -.67], [-.43, .43], [.67, 1.0]]) g.at(aim([S, 0, Z], [0, 1, 0]), () => drum(g, .072, a, b, N(12)));
      for (const c of SIDES) { const [x, y, z] = pinOf(c), u = [(x - S) / THROW, 0, (z - Z) / THROW], v = [-u[2], 0, u[0]]; bar(g, [x, y - .12, z], [x, y + .12, z], .05, N(12)); g.at({X: u, Y: [0, 1, 0], Z: [-v[0], 0, -v[2]], o: [S, 0, Z], flip: false}, () => { for (const q of [-1, 1]) g.box([-.15, y + q * .125 - .032, -.09], [THROW + .085, y + q * .125 + .032, .09], {bevel: .02}); }); }
      g.mat('machRed'); g.at(aim([S, 0, Z], [0, 1, 0]), () => { g.turn([[.66, -.09], [.76, -.09], [.76, .09], [.66, .09], [.66, -.09]], N(36)); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; bar(g, [.07 * Math.cos(t), .07 * Math.sin(t), 0], [.68 * Math.cos(t), .68 * Math.sin(t), 0], .035, 8); } drum(g, .13, -.1, .1, N(16)); });
    });
    for (const c of SIDES) { const [n, y] = c, a = pinOf(c), b = headOf(c);
      p.move(`con-${n}`, () => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), u = [(b[0] - a[0]) / L, 0, (b[2] - a[2]) / L], P = (q, t) => [q[0] + u[0] * t, q[1], q[2] + u[2] * t]; g.mat('machSteel'); bar(g, P(a, .07), P(b, -.04), .032, N(10)); g.at(aim(a, [0, 1, 0]), () => g.turn([[.049, -.05], [.092, -.05], [.092, .05], [.049, .05], [.049, -.05]], N(20))); g.at(aim(b, [0, 1, 0]), () => drum(g, .055, -.04, .04, N(14))); });
      p.move(`head-${n}`, () => { const [x] = b; g.mat('machBed'); for (const q of [-1, 1]) g.box([x - .07, y + q * .068 - .02, Z - .06], [x + .07, y + q * .068 + .02, Z + .06], {bevel: .008}); g.box([x - .09, y - .09, Z - .06], [x - .06, y + .09, Z + .06], {bevel: .006}); g.box([x - .09, y - .09, .756], [x + .09, y + .09, .80], {bevel: .005}); for (const q of [-1, 1]) g.box([x - .06, y + q * .068 - .018, .79], [x + .06, y + q * .068 + .018, .83], {}); g.mat('machSteel'); bar(g, [x, y - .10, Z], [x, y + .10, Z], .026, N(10)); bar(g, [x - .07, y, Z], [-1.45, y, Z], .040, N(12)); }); }
    void place;
  },
};
