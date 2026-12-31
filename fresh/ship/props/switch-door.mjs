// The light switch by the door of a cabin: a round block with a domed tumbler switch on it.
// First class nickel on mahogany (style `nickel`), second class white china (`china`).
// crew/props/switch-door.md. Axes: x out of the wall, y to the right, z up; origin on the wall.
import {E89, FIGS, block, leverWay, screw, sides, tumbler} from './_cabin-electric.mjs';

const T = .012, S = {x: T, y: 0, z: 0};
export default {
  name: 'switch-door', label: 'Light switch by the cabin door',
  evidence: `${FIGS}: a round domed metal switch with a lever on the wall by the door. China: ${E89}`, status: 'sister', ship: 'Olympic',
  note: 'Seen: round, domed, about 6 cm across, a lever. By eye: every size. Inferred: nickel, the block of mahogany under it, that the second-class switch by the door was of the same china as those by its washstand.',
  mount: 'wall', up: 1.35, budget: 420, wear: 0, solid: false, material: 'store/nickel-plate',
  options: {style: 'nickel', form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: .7, budget: 1300}, far: {with: {form: 'far'}, at: 3, budget: 60}},
  moving: {lever: leverWay(S)}, look: [.02, 0, 0],
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0289_fig_108.jpg', crop: [0, 0, 3000, 1951], note: 'Olympic, Fig. 108', light: 'day'}],
  draw(g, p) {
    const {style, form} = p.with, china = style === 'china'; g.step = 9;
    block(g, china ? 'store/china' : 'store/mahogany', 0, 0, 0, .036, T, sides(form, 24, 12, 6));
    if (form === 'near') for (const k of [-1, 1]) screw(g, 'store/brass-polished', T * .98, 0, k * .0312, .0026, 8, k);
    tumbler(g, {...S, cover: china ? 'store/china' : 'store/nickel-plate', lever: china ? 'store/brass-polished' : 'store/nickel-plate', form, move: (n, f) => p.move(n, f)});
  },
};
