// Basin of a third-class cabin: a tank of white ware filled by hand, a pipe with a cock, a
// basin with its waste funnel, all on one dark board. crew/props/basin-third.md.
//
// Axes: x out of the wall, y to the right, z up; origin on the floor at the wall, under the middle.
import {place} from '../core.mjs';
import {range, both, box, turned, knob} from '../trades/lower-kit.mjs';
import {board} from './_lower.mjs';
import {napkin, napkinFar, towel, towelFar} from './_linen-third.mjs';

const WOOD = 'store/mahogany-dark-oiled',WARE = 'store/porcelain', BRASS = 'store/brass-polished';

export default {
  name: 'basin-third', label: 'Third-class basin with its water tank',
  evidence: 'Byron, third-class cabin of Olympic (Historic England BL24990/053 likewise); White Star booklet of Olympic and Titanic; H1359, Laurentic, 1909, sharp', status: 'sister', ship: 'Olympic',
  note: 'White ware on one dark board, the tank filled by hand: no pipe comes to it. Sizes from the camera fitted to Byron’s picture. The waste cock under the funnel is in H1359.',
  mount: 'floor', budget: 3600, wear: 1, solid: false, material: WARE, foot: [0, -.287, .40, .287],
  // linen: napkins in the tumblers and a towel on each side, as Byron found it; 'glasses': napkins
  // alone, where the wall beside the board has no room; false: neither.
  options: {form: 'plain', linen: true}, joints: {waste: [.13, 0, .39]},
  forms: {near: {with: {form: 'near'}, at: 1.0, budget: 9000}, far: {with: {form: 'far'}, at: 5, budget: 420}},
  look: [.2, 0, 1.0],
  photos: [
    {file: 'other/gaps-quarters/img/c3cabin.jpg', crop: [300, 320, 620, 1000], note: 'Byron, Olympic', light: 'day'},
    {file: 'other/gaps-quarters/img/sp2.jpg', note: 'White Star booklet', light: 'day'}],
  draw(g, p) { const {form, linen} = p.with; g.step = 9; if (form === 'far') far(g, linen); else basin(g, form === 'near', linen); },
};

// The board, by the camera refitted to BL24990/053: .574 at its broadest, .396 at the lip of the basin.
const w = .287, c = .13, OUT = n => [[-.18, .70], [.18, .70], [.198, .78], [.245, 1.04], [.276, 1.18], [w, 1.30], [w, 1.42], ...range(0, 1, n).map(t => [w - c + c * Math.cos(t * Math.PI / 2), 1.42 + c * Math.sin(t * Math.PI / 2)]), ...range(0, 1, n).map(t => [-w + c - c * Math.sin(t * Math.PI / 2), 1.42 + c * Math.cos(t * Math.PI / 2)]), [-w, 1.30], [-.276, 1.18], [-.245, 1.04], [-.198, .78]];
// Napkins and towels, traced from the same picture: _linen-third.mjs.

function basin(g, near, linen) {
  const R = v => near ? v * 2 : v;
  g.mat(WOOD); board(g, OUT(near ? 6 : 4), [0, 0, 0], [0, 1, 0], [0, 0, 1], [.02, 0, 0], {up: true});
  // Tank: its foot drawn in, its ends canted, moulded over.
  g.mat(WARE); const ring = (d, h, z) => [[.02, -h], [.02 + d * .55, -h], [.02 + d, -h + .055], [.02 + d, h - .055], [.02 + d * .55, h], [.02, h]].map(([x, y]) => [x, y, z]);
  g.loft([ring(.105, .175, 1.150), ring(.115, .185, 1.158), ring(.115, .188, 1.172), ring(.15, .222, 1.245), ring(.155, .228, 1.27), ring(.155, .226, 1.345), ring(.150, .222, 1.352), ring(.168, .240, 1.372), ring(.168, .242, 1.392), ring(.155, .228, 1.402)], {creaseCol: [1, 2, 3, 4], creaseRow: [1, 2, 3, 6, 7, 8, 9]});
  g.fill([[.02, -.228], [.105, -.228], [.175, -.173], [.175, .173], [.105, .228], [.02, .228]], ([x, y]) => [x, y, 1.402], {step: 9}); g.fill([[.02, -.175], [.078, -.175], [.125, -.12], [.125, .12], [.078, .175], [.02, .175]], ([x, y]) => [x, y, 1.150], {step: 9, flip: true});
  // Three sockets: the carafe in the middle, a glass on each side.
  for (const [y, r] of [[-.145, .043], [0, .055], [.145, .043]]) g.at(place(.092, y, 1.402), () => g.turn([[r, 0], [r + .003, .022], [r, .030], [r - .009, .030], [r - .011, .004], [.0005, .003]], R(10)));
  g.mat('store/glass-blown'); g.at(place(.092, 0, 1.408), () => g.turn([[.041, 0], [.048, .03], [.046, .085], [.02, .13], [.016, .165], [.022, .185]], R(8)));
  both(k => { g.mat('store/glass-blown'); g.at(place(.092, k * .145, 1.408), () => g.turn([[.027, 0], [.033, .092]], R(8))); if (!linen) return;
    napkin(g, k, .098, 1.420, near); if (linen !== 'glasses') towel(g, k, near); });
  // Pipe with its cock, down to the basin.
  g.mat(BRASS); g.tube([[.05, 0, 1.152], [.05, 0, .96], [.055, 0, .885], [.075, 0, .862]], .0065, R(5), {caps: true}); g.at(place(.05, 0, 1.035), () => { g.turn([[.007, -.022], [.013, -.012], [.013, .012], [.007, .022]], R(6)); g.tube([[0, 0, 0], [.028, 0, 0]], .006, 5, {caps: true}); g.tube([[.028, -.026, .004], [.028, 0, 0], [.028, .026, -.004]], .005, 5, {caps: true}); }); if (near) turned(g, .02, 0, .985, [[.016, 0], [.015, .003], [.007, .006], [.007, .03]], 8);
  // Basin: a bowed front, a shelf at the back, a hollow in the middle.
  g.mat(WARE); bowl(g, near ? 30 : 16, near);
  box(g, .021, -.215, .780, .034, .215, .80, .004);
  g.mat(BRASS); g.at(place(.225, 0, .662), () => g.turn([[.022, 0], [.018, .004], [.0005, .003]], R(6))); g.tube([[.06, .11, .795], [.065, .11, .787], [.11, .10, .780], [.16, .075, .735], [.20, .05, .685]], .003, near ? 6 : 3); g.mat('store/rubber-black'); g.at(place(.205, .045, .672), () => g.turn([[.012, 0], [.016, .016], [.0005, .018]], R(6)));
  // Waste: a funnel of ware and a cock under it. A bucket was set beneath.
  g.mat(WARE); g.at(place(.13, 0, 0), () => g.turn([[.032, .455], [.036, .47], [.075, .585], [.088, .60], [.088, .625]], R(9))); g.mat(BRASS); g.tube([[.13, 0, .462], [.13, 0, .39]], .017, R(5), {caps: true}); both(k => knob(g, .145, k * .018, .43, .010, BRASS));
}
function bowl(g, N, all) {
  const out = (k, z, x0 = 0) => Array.from({length: N}, (_, i) => { const t = i / N * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), y = .235 * Math.sign(s) * Math.abs(s) ** .72, x = c > 0 ? .19 + .20 * c ** .85 : .19 + .17 * Math.sign(c) * Math.abs(c) ** .35; return [Math.max(.021, .19 + (x - .19) * k + x0), y * k, z]; }), cup = (k, z) => Array.from({length: N}, (_, i) => { const t = i / N * 2 * Math.PI; return [.225 + .135 * k * Math.cos(t), .185 * k * Math.sin(t), z]; });
  g.loft(all ? [out(.42, .60, -.03), out(.56, .635, -.02), out(.86, .690), out(.965, .706), out(.97, .752), out(1, .760), out(1, .776), out(.975, .784), cup(1.0, .782), cup(.96, .768), cup(.80, .705), cup(.48, .668), cup(.02, .660)] : [out(.42, .60, -.03), out(.86, .690), out(.97, .706), out(.97, .752), out(1, .764), out(.975, .784), cup(1.0, .782), cup(.80, .705), cup(.02, .660)], {closeU: true, creaseRow: all ? [3, 4, 5, 8] : [2, 3, 4, 6]});
}
function far(g, linen) {
  g.mat(WOOD); g.fill(OUT(1), ([y, z]) => [.016, y, z], {step: 9, uv: v => v});
  g.mat(WARE); g.loft([[.11, .18, 1.15], [.155, .226, 1.26], [.165, .24, 1.40]].map(([d, h, z]) => [[.02, -h, z], [.02 + d, -h + .05, z], [.02 + d, h - .05, z], [.02, h, z]])); g.quad([.02, -.24, 1.402], [.165, 0, 0], [0, .48, 0], {step: 9});
  bowl(g, 8, false); g.at(place(.13, 0, 0), () => g.turn([[.034, .455], [.088, .61]], 6));
  g.mat(BRASS); g.tube([[.05, 0, 1.15], [.06, 0, .86]], .009, 3);
  if (linen) both(k => { napkinFar(g, k, .098); if (linen !== 'glasses') towelFar(g, k); });
}
