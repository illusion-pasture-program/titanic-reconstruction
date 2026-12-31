// Coal box beside a range: black iron with a sloping lid, a shovel leaning in it.
// crew/props/galley-plant.md.
import {thing, guess, JAPAN, STEEL, WOOD, bx, pull, bar} from './_galley.mjs';
import {place} from '../core.mjs';

const SHOVEL = .20; // of `long`: the shovel stands beside the box, within the room that is kept for it

export default thing({
  name: 'galley-coal-box', label: 'Coal box', ...guess('Paul Lee, annotated plans of decks B, C, D and F (modern): coal boxes beside the ranges; form usual, no picture found'), material: JAPAN, budget: 260, away: 6, solid: true,
  note: 'The back stands to the wall.', options: {long: 1.0, deep: .55}, look: [.2, 0, .5],
  body: (g, {long, deep: D}, n) => g.at(place(0, -SHOVEL / 2, 0), () => {
    const L = long - SHOVEL, l = L / 2, a = -D / 2, b = D / 2, S = [[a, 0], [b, 0], [b, .42], [a + .14, .70], [a, .70]]; g.mat(JAPAN); for (const y of [-l, l]) g.fill(S, ([x, z]) => [x, y, z], {step: 9, flip: y > 0}); g.quad([b, -l, 0], [0, L, 0], [0, 0, .42]); g.quad([a, -l, .70], [.14, 0, 0], [0, L, 0]); bx(g, b, -l, .03, b + .006, l, .07, 0, '-x');
    const u = [a + .14 - b, 0, .28], f = Math.hypot(u[0], u[2]), N = [.28 / f, (b - a - .14) / f]; g.quad([b + N[0] * .012 + .02, -l - .012, .42 + N[1] * .012 - .02], [0, L + .024, 0], u); g.quad([b + .02, -l - .012, .40], [0, L + .024, 0], [N[0] * .012, 0, N[1] * .012]);
    pull(g, b + .012, 0, .455, .16, n, {flat: true}); g.mat(STEEL); for (const y of [-l + .12, l - .12]) bx(g, a + .10, y - .025, .698, a + .19, y + .025, .706, 0); g.mat(WOOD); bar(g, [[a + .03, l + .05, .02], [a + .02, l + .05, .95]], .014, 5); g.mat(JAPAN); bx(g, a + .015, l + .02, 0, a + .03, l + .19, .28, 0, '');
  }),
  far: (g, {long, deep: D}) => g.at(place(0, -SHOVEL / 2, 0), () => { const L = long - SHOVEL, l = L / 2, a = -D / 2, b = D / 2; g.mat(JAPAN); for (const y of [-l, l]) g.fill([[a, 0], [b, 0], [b, .42], [a + .14, .70], [a, .70]], ([x, z]) => [x, y, z], {step: 9, flip: y > 0}); g.quad([b, -l, 0], [0, L, 0], [0, 0, .42]); g.quad([b, -l, .42], [0, L, 0], [a + .14 - b, 0, .28]); g.quad([a, -l, .70], [.14, 0, 0], [0, L, 0]); }),
});
