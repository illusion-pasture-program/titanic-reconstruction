// Electric kitchen machine on a table: a motor with a gear head that drives a mincer, a whisk in its
// copper bowl or a rubbing sieve. `does`: 'mince', 'whisk', 'rub'. Origin on the table.
// crew/props/galley-plant.md.
import {thing, guess, GREY, STEEL, COPPER, TIN, WOOD, BRASS, bx, lathe, lying, bar, range} from './_galley.mjs';

export default thing({
  name: 'galley-mincer', label: 'Electric mincing, whisking and rubbing machine', ...guess('Shipbuilder 1911, p. 101: electrically driven triturating, slicing, potato-peeling, mincing and whisking machines; no picture found'), mount: 'table', material: GREY, budget: 900, away: 5, solid: false,
  note: 'One motor head for all three; that they looked alike is a guess.', options: {does: 'mince'}, joints: {power: [-.2, 0, .1]}, look: [.1, 0, .2],
  body(g, {does}, n) {
    const N = 9 * n; g.mat(GREY); bx(g, -.22, -.12, 0, .06, .12, .03, .006); bx(g, -.16, -.06, .03, .0, .06, .14, 0, '-z+z'); lying(g, -.22, 0, .22, [[.0005, 0], [.08, .01], [.10, .03], [.10, .19], [.07, .23], [.05, .26], [.0005, .262]], N); g.mat(BRASS); bx(g, -.12, -.03, .318, -.05, .03, .325, 0);
    if (does === 'mince') { g.mat(TIN); lying(g, .03, 0, .22, [[.045, 0], [.05, .01], [.05, .13], [.062, .135], [.062, .16], [.0005, .162]], N); lathe(g, .10, 0, .26, [[.028, 0], [.030, .07], [.075, .12], [.12, .125], [.12, .14], [.07, .135], [.024, .08]], N); g.mat(WOOD); lathe(g, .10, 0, .36, [[.02, 0], [.022, .10], [.030, .12], [.0005, .15]], 7); return; }
    g.mat(GREY); bx(g, .03, -.045, .17, .20, .045, .27, .012, '-x'); bx(g, .0, -.10, 0, .30, .10, .02, .004);
    g.mat(COPPER); if (does === 'whisk') { lathe(g, .15, 0, .02, [[.05, 0], [.10, .03], [.135, .10], [.14, .15], [.146, .153], [.134, .15], [.09, .03], [.0005, .015]], N); g.mat(TIN); for (const a of range(0, Math.PI, 3 + n).slice(1)) g.tube([[.15, 0, .17], [.15 + .05 * Math.cos(a), .05 * Math.sin(a), .10], [.15, 0, .055], [.15 - .05 * Math.cos(a), -.05 * Math.sin(a), .10], [.15, 0, .17]], .003, 3); } else { lathe(g, .15, 0, .02, [[.13, 0], [.135, .06], [.14, .063], [.13, .06], [.13, .03], [.0005, .028]], N); g.mat(STEEL); bar(g, [[.15, 0, .17], [.15, 0, .06]], .012, 6); g.mat(WOOD); bx(g, .06, -.02, .05, .24, .02, .08, .006, ''); }
  },
  far(g) { g.mat(GREY); bx(g, -.22, -.1, 0, .04, .1, .32, 0); g.mat(TIN); bx(g, .04, -.09, .02, .24, .09, .30, 0); },
});
