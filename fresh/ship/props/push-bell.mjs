// The bell push within reach of a berth. First class white with a dark button (style `white`),
// second class dark with a white button (`dark`). crew/props/push-bell.md.
// Axes: x out of the wall, y to the right, z up; origin on the wall behind it.
import {E89, FIGS, buttonWay, press, screw} from './_cabin-electric.mjs';

export default {
  name: 'push-bell', label: 'Bell push',
  evidence: `Fig. 111, C 15 of Olympic: a round white push with a dark middle. Dark with a white middle: ${E89}. H1728 (B-58) and st0375 (A-37), Titanic: a round push over the bed`, status: 'sister', ship: 'Olympic',
  note: 'Seen: round, about 5 to 6 cm, the two tones. By eye: sizes. Inferred: china and turned ebony; the travel of the button, 3.5 mm.',
  mount: 'wall', up: 1.2, budget: 360, wear: 0, solid: false, material: 'store/china',
  options: {style: 'white', form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: .7, budget: 1100}, far: {with: {form: 'far'}, at: 2.5, budget: 60}},
  moving: {button: buttonWay}, look: [.01, 0, 0],
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0290_fig_111.jpg', crop: [0, 0, 3000, 2247], note: 'Olympic, Fig. 111', light: 'day'}],
  draw(g, p) {
    const {style, form} = p.with, dark = style === 'dark'; g.step = 9;
    press(g, {ring: dark ? 'store/iron-japanned' : 'store/china', button: dark ? 'store/china' : 'store/iron-japanned', x: 0, y: 0, z: 0, r: .028, form, move: (n, f) => p.move(n, f)});
    if (form === 'far') p.move('button', () => {});
    if (form === 'near') for (const k of [-1, 1]) screw(g, 'store/brass-polished', .0096, k * .0195, 0, .0021, 8, k * .7);
  },
};
