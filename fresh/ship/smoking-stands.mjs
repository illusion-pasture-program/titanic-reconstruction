// Stand-ins for the smaller furniture of the first-class smoking room, until each has its maker.
// Sizes from the sale of Olympic in 1935 where a lot gives them, else read on H1548. Foot at z = 0.
import {place, mix} from './core.mjs';

const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const SALE = 'sale of Olympic, 1935', OLY = {status: 'sister', ship: 'Olympic'};

// The furniture that stands by the screens: lots 438 to 440. A table on each face, a chair at each end of it.
export const WRITING = {w: .914, d: .686, h: .74}, STAND = {l: 1.5, d: .44, h: .88}, CHAIR = {r: .25, seat: .46, back: .80};

export function stands(s) {
  s.kind('smoke/captains-chair', {material: 'mahogany', evidence: `H1548 and H1549; lot 440 of the ${SALE}: eight mahogany revolving chairs on iron pillars with triple feet`, ...OLY, solid: true, label: 'Revolving chair (stand-in)', note: 'Stand-in, for a maker. Turned spindles, bowed back rail, iron pillar and three paws are seen in H1548. Sizes read there, good to .04.'}, g => {
    const {r, seat, back} = CHAIR;
    g.mat('mahogany');
    g.turn([[0, seat - .045], [r * .8, seat - .045], [r * .98, seat - .03], [r, seat - .012], [r * .92, seat], [r * .5, seat - .008], [0, seat - .012]], 20);
    // Back: a bow of three quarters of a half round, open to the front, which is +x.
    const at = (a, k) => [-Math.cos(a) * r * k, Math.sin(a) * r * k], bow = z => range(-1.75, 1.75, 16).map(a => [...at(a, 1.06), z(Math.abs(a))]);
    g.tube(bow(a => mix(back - .10, back - .15, a / 1.75)), .017, 6, {caps: true});
    g.tube(range(-.95, .95, 8).map(a => [...at(a, 1.12), back - .02]), .024, 6, {caps: true});
    for (const a of range(-1.6, 1.6, 8)) { const [x, y] = at(a, .88), [u, v] = at(a, 1.06), top = Math.abs(a) < .9 ? back - .03 : back - .14; g.tube([[x, y, seat - .02], [mix(x, u, .5), mix(y, v, .5), mix(seat, top, .5)], [u, v, top]], t => .008 + .006 * Math.sin(t * Math.PI), 5); }
    g.mat('grate');
    g.turn([[.07, seat - .05], [.07, seat - .065], [.028, seat - .09], [.026, .20], [.045, .17], [.040, .10], [0, .10]].reverse(), 10);
    for (const a of [0, 2.0944, 4.1888]) g.tube([[.02, 0, .15], [.11, 0, .15], [.19, 0, .07], [.235, 0, .03]].map(([o, , z]) => [o * Math.cos(a), o * Math.sin(a), z]), t => mix(.026, .030, t), 7, {caps: true});
  });
  s.kind('smoke/writing-table', {material: 'mahogany', evidence: `H1549; lots 438 and 439 of the ${SALE}: four double writing tables on cabriole legs, 3 ft by 2 ft 3 in, with stationery cabinets and electric standards`, ...OLY, solid: true, label: 'Double writing table (stand-in)', note: 'Stand-in, for a maker. Size from the sale. The cabinet is a plain case.'}, g => {
    const {w, d, h} = WRITING, a = w / 2, b = d / 2;
    g.mat('mahogany');
    g.box([-b, -a, h - .028], [b, a, h], {bevel: .008}); g.box([-b + .03, -a + .03, h - .13], [b - .03, a - .03, h - .028], {bevel: .004});
    for (const x of [-1, 1]) for (const y of [-1, 1]) g.tube([[b - .055, a - .055, h - .09], [b - .035, a - .035, h - .20], [b - .06, a - .06, .20], [b - .05, a - .05, .07], [b - .03, a - .03, .018]].map(p => [x * p[0], y * p[1], p[2]]), t => t < .4 ? .032 : t < .85 ? .019 : .026, 7, {caps: true});
    g.mat('leather'); for (const e of [-1, 1]) g.quad([-b + .04, e > 0 ? .12 : -a + .04, h + .001], [d - .08, 0, 0], [0, a - .16, 0]);
    // Stationery cabinet across the middle, two faces.
    g.mat('mahogany'); g.box([-.17, -.10, h], [.17, .10, h + .17], {bevel: .006}); g.box([-.185, -.115, h + .17], [.185, .115, h + .185], {bevel: .005});
  });
  s.kind('smoke/writing-lamp', {material: 'bronze', evidence: `H1549, before the mirror of the screen; lots 438 and 439 of the ${SALE}`, ...OLY, label: 'Electric standard of the writing table (stand-in)', note: 'Stand-in, for a maker: a square shade like a roof on a slim stem.'}, g => {
    g.mat('bronze');
    g.box([-.06, -.06, 0], [.06, .06, .02], {bevel: .006}); g.turn([[.045, .02], [.02, .05], [.012, .09], [.018, .15], [.010, .19], [.010, .33]], 10);
    g.mat('store/lamp-shade'); g.turn([[.135, .27], [.128, .285], [.045, .385]], 4, {square: true});
    g.mat('bronze'); g.turn([[.05, .383], [.05, .39], [.012, .40], [0, .425]], 4, {square: true});
  });
  s.kind('smoke/service-stand', {material: 'mahogany', evidence: 'H1548, before the block', ...OLY, solid: true, label: 'Service stand of three tiers (stand-in)', note: `Stand-in, for a maker. Read on the floor of H1548: 1.5 by .44 and .88 high. The ${SALE} has a stand of two tiers, 8 ft by 26 in (lot 437), which is another one.`}, g => {
    const {l, d, h} = STAND, a = l / 2, b = d / 2;
    g.mat('mahogany');
    for (const [z, k] of [[h - .03, 0], [.585, .03], [.25, .03]]) g.box([-a + k, -b + k, z], [a - k, b - k, z + .026], {bevel: .006});
    g.box([-a + .03, -b + .03, h - .10], [a - .03, b - .03, h - .03], {bevel: .004});
    // Low rail round the top on its four sides.
    for (const e of [-1, 1]) { g.box([-a, e * b - .006, h], [a, e * b + .006, h + .03], {}); g.box([e * a - .006, -b, h], [e * a + .006, b, h + .03], {}); }
    for (const x of [-1, 1]) for (const y of [-1, 1]) g.at(place(x * (a - .045), y * (b - .045), 0), () => {
      g.box([-.032, -.032, h - .13], [.032, .032, h - .03], {bevel: .004}); g.box([-.03, -.03, .235], [.03, .03, .29], {bevel: .004});
      g.turn([[.010, 0], [.016, .04], [.026, .215], [.020, .235]], 8); g.turn([[.022, .29], [.028, .32], [.021, .35], [.026, .56], [.026, .62], [.021, .66], [.030, h - .15], [.030, h - .13]], 8);
    });
  });
  s.kind('smoke/window-lamp', {material: 'store/porcelain', evidence: 'H1548 and H1549: the painted glass is bright from behind', status: 'inferred', ship: 'Olympic', label: 'Lamp behind a painted window', note: 'The lamp is seen only by its light.', joints: {feed: [0, 0, 0]}}, g => {
    // Holder on the board, lamp straight out toward the glass (+y).
    const ring = (r, y) => range(0, 9, 9).map(i => [r * Math.cos(-i / 10 * 6.28319), y, r * Math.sin(-i / 10 * 6.28319)]);
    g.mat('store/porcelain'); g.loft([ring(.038, 0), ring(.038, .012), ring(.022, .018), ring(.020, .045), ring(.001, .046)], {closeU: true, flip: true});
    g.mat('store/lamp-glass'); g.loft([ring(.014, .045), ring(.028, .075), ring(.030, .095), ring(.018, .118), ring(.001, .124)], {closeU: true, flip: true});
  });
}
