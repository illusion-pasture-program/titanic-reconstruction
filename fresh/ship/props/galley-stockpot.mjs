// Steam stock pot and boiling copper: a jacketed drum of planished steel or copper on a cast
// pedestal, domed lid with a hinge, a bright belt, steam valves and a draw-off cock in front.
// `size` is its diameter. crew/props/galley-plant.md.
import {thing, EMPRESS, COPPER, PLANISHED, STEEL, IRON, GUN, BRASS, bx, lathe, bar, cock, valve, range} from './_galley.mjs';

export default thing({
  name: 'galley-stockpot', label: 'Steam stock pot', ...EMPRESS, material: PLANISHED, budget: 2300, solid: true,
  note: 'After the two boilers before the range in RMG 20455 and those of RMG 20651. Those of 80 gallons are for the third class and the crew; the size of a stock pot is inferred.',
  options: {size: .7, tall: 1.0, copper: false}, joints: {steam: [-.42, .10, .12], exhaust: [-.42, -.10, .12], drain: [.3, 0, .12]}, look: [.2, 0, .6],
  photos: [{file: 'greenwich/RMG-20455.jpg', crop: [590, 580, 1000, 860], note: 'Empress of Asia, 1913'}],
  body(g, {size: S, tall: T, copper}, n) {
    const r = S / 2 - .03, b = T * .22, z1 = T - .13, N = n > 1 ? 32 : 16, skin = copper ? COPPER : PLANISHED;
    g.mat(IRON); lathe(g, 0, 0, 0, [[r * .52, 0], [r * .52, .025], [r * .30, .05], [r * .24, b * .7], [r * .5, b]], n > 1 ? 16 : 8);
    g.mat(skin); g.turn([[r * .5, b - .01], [r * .85, b + .012], [r, b + .05], [r, z1 - .06]], N); g.mat(STEEL); g.turn([[r, z1 - .06], [r + .012, z1 - .055], [r + .012, z1 - .01], [r + .028, z1], [r + .028, z1 + .022], [r + .01, z1 + .03], [r * .9, z1 + .03]], N); if (n > 1) g.turn([[r, b + .05], [r + .006, b + .053], [r + .006, b + .083], [r, b + .086]], N);
    g.mat(skin); g.turn([[r + .012, z1 + .03], [r + .012, z1 + .05], [r * .93, z1 + .066], [r * .6, z1 + .11], [r * .25, z1 + .126], [.0005, z1 + .13]], N);
    g.mat(STEEL); bx(g, -r - .05, -.05, z1 - .02, -r + .06, .05, z1 + .06, .006, ''); bar(g, [[r * .72, -.07, z1 + .085], [r * .74, -.06, z1 + .14], [r * .74, .06, z1 + .14], [r * .72, .07, z1 + .085]], .009, 4 + n); if (n > 1) for (const a of [1.1, 3.1, 5.1]) lathe(g, r * 1.01 * Math.cos(a), r * 1.01 * Math.sin(a), z1 + .05, [[.012, 0], [.012, .02], [.0005, .026]], 7);
    cock(g, r - .01, 0, b + .10, Math.min(1.1, S), n);
    // Steam and water come up behind, exhaust goes down beside it.
    for (const y of [-.10, .10]) { g.mat(GUN); bar(g, [[-r * .7, y, b + .02], [-r - .06, y, b + .02], [-r - .06, y, .0]], .015, 5 + n); valve(g, -r - .06, y, b * .55, .7, n); }
    g.mat(BRASS); if (n > 1) { bx(g, r + .001, -.05, T * .62, r + .006, .05, T * .62 + .035, .002, ''); for (const a of range(0, Math.PI * 2, 14)) lathe(g, (r + .018) * Math.cos(a), (r + .018) * Math.sin(a), z1 + .02, [[.007, 0], [.007, .008], [.0005, .010]], 6); }
  },
  far(g, {size: S, tall: T, copper}) { const r = S / 2 - .03, z1 = T - .13; g.mat(copper ? COPPER : PLANISHED); g.turn([[r * .3, 0], [r, T * .24], [r + .02, z1], [.0005, z1 + .13]], 8); },
});
