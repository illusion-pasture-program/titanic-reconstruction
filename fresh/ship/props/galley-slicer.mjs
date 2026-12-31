// Hand-wheel slicer for ham and bread, on a table: a round knife, a sliding carriage, a spoked fly
// wheel, white enamelled with a red line. Origin on the table. crew/props/galley-plant.md.
import {thing, EMPRESS, STEEL, BRASS, WHITE, IRON, bx, across, bar, range} from './_galley.mjs';

const TAU = Math.PI * 2, ENAMEL = 'store/enamelled-iron';
export default thing({
  name: 'galley-slicer', label: 'Slicing machine', ...EMPRESS, mount: 'table', material: ENAMEL, budget: 1500, away: 5, solid: false,
  note: 'The machine on the table at the right of RMG 20455, with “Henry Wilson & Co.” on it. The Shipbuilder on Mauretania, 1907, names Berkel slicers.', options: {}, look: [0, 0, .2],
  photos: [{file: 'greenwich/RMG-20455.jpg', crop: [1060, 540, 1270, 700], note: 'Empress of Asia, 1913'}],
  body(g, _, n) {
    g.mat(ENAMEL); bx(g, -.20, -.34, 0, .20, .34, .05, .008); bx(g, -.10, -.30, .05, .14, .26, .13, .014); g.mat(IRON); bx(g, .141, -.18, .07, .143, .14, .11, 0, '-x'); g.mat(BRASS); bx(g, .143, -.14, .08, .145, .10, .10, 0, '-x');
    g.mat(STEEL); g.at({X: [0, 0, 1], Y: [0, 1, 0], Z: [-1, 0, 0], o: [-.05, .10, .30], flip: false}, () => g.turn([[.0005, 0], [.05, 0], [.055, .008], [.165, .012], [.17, .014], [.165, .016], [.0005, .018]], 14 * n)); g.mat(ENAMEL); bx(g, -.09, .06, .12, -.055, .14, .32, .006, '-z');
    // Carriage on its bars, with the clamp.
    g.mat(STEEL); for (const x of [-.02, .10]) bar(g, [[x, -.34, .15], [x, .30, .15]], .008, 5); bx(g, -.03, -.26, .16, .15, .0, .175, .004, ''); bx(g, -.03, -.27, .175, .15, -.255, .30, .003, ''); bar(g, [[.06, -.18, .17], [.06, -.18, .34]], .008, 5); bx(g, .02, -.21, .33, .10, -.15, .345, .004, '');
    // Fly wheel at the end.
    const R = .15, y = -.385, z = .16, N = 12 * n; g.mat(IRON); g.tube(range(0, TAU, N).map(a => [.02 + R * Math.cos(a), y, z + R * Math.sin(a)]), .012, 4 + n); for (const a of range(0, TAU, 5).slice(1)) bar(g, [[.02, y, z], [.02 + R * Math.cos(a), y, z + R * Math.sin(a)]], .008, 4); across(g, .02, y - .02, z, [[.0005, 0], [.025, 0], [.025, .07], [.0005, .07]], 7); g.mat(WHITE); across(g, .02 + R * .8, y - .10, z + R * .5, [[.0005, 0], [.012, .005], [.014, .05], [.008, .09]], 6);
  },
  far(g) { g.mat(ENAMEL); bx(g, -.2, -.34, 0, .2, .34, .12, 0); g.mat(STEEL); bx(g, -.06, -.06, .12, -.04, .26, .46, 0); g.mat(IRON); bx(g, -.12, -.39, .02, .16, -.37, .30, 0, '-z'); },
});
