// Electric potato peeler: an iron drum with a rough disc in it, a hopper lid, a chute at the side, on
// three legs with the motor under it. crew/props/galley-plant.md.
import {thing, guess, CAST, GREY, STEEL, IRON, BRASS, bx, lathe, bar, range} from './_galley.mjs';

export default thing({
  name: 'galley-peeler', label: 'Electric potato peeler', ...guess('Shipbuilder 1911, p. 101 and 103: potato peelers driven by electricity; Paul Lee’s plan of F and Plate V: potato washing places; no picture found'), material: GREY, budget: 1300, away: 7, solid: true,
  note: 'The drum type with an emery disc, as sold about 1910.', options: {}, joints: {fresh: [-.26, 0, 1.0], drain: [0, .1, 0], power: [-.2, .1, .3]}, look: [.1, 0, .7],
  body(g, _, n) {
    const N = 12 * n; g.mat(GREY); for (const a of [.5, 2.6, 4.7]) { const c = Math.cos(a), s = Math.sin(a); bar(g, [[.30 * c, .30 * s, 0], [.24 * c, .24 * s, .30], [.22 * c, .22 * s, .56]], .024, 5 + n); lathe(g, .30 * c, .30 * s, 0, [[.05, 0], [.05, .015], [.025, .03]], 7); }
    lathe(g, 0, 0, .50, [[.10, 0], [.24, .03], [.26, .06], [.26, .44], [.275, .45], [.275, .47], [.25, .475]], N); g.mat(STEEL); lathe(g, 0, 0, .975, [[.262, 0], [.262, .015], [.20, .05], [.12, .06]], N); g.mat('store/void'); lathe(g, 0, 0, 1.032, [[.12, 0], [.0005, -.04]], N); g.mat(STEEL); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [-.12, 0, 1.03], flip: false}, () => { bx(g, -.02, -.13, 0, .0, .13, .24, .004, ''); });
    // Chute with its door, the motor under the drum, the switch.
    g.mat(GREY); bx(g, .22, -.09, .66, .30, .09, .84, .006, '-x'); g.mat(STEEL); g.quad([.30, -.09, .66], [0, .18, 0], [.14, 0, -.09]); g.quad([.30, .09, .659], [0, -.18, 0], [.14, 0, -.09]); bar(g, [[.302, 0, .80], [.35, 0, .82], [.36, 0, .88]], .008, 5);
    g.mat(GREY); lathe(g, 0, 0, .20, [[.0005, 0], [.10, .005], [.13, .03], [.13, .24], [.09, .29], [.05, .31]], 9 * n); g.mat(BRASS); bx(g, .255, -.05, .90, .262, .05, .93, 0, '-x'); void CAST; void range;
  },
  far(g) { g.mat(GREY); lathe(g, 0, 0, .50, [[.10, 0], [.26, .05], [.27, .48], [.0005, .52]], 6); bx(g, -.1, -.1, .1, .1, .1, .5, 0, '-z+z'); },
});
