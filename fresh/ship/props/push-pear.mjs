// A push in a pear on a twisted cord, let down from the cornice to the pillow of a bed.
// crew/props/push-pear.md. Axes: x out of the wall, z up; the origin is on the wall where the
// cord leaves it, `drop` metres over the pear.
import {place} from '../core.mjs';
import {FIGS, block, sides} from './_cabin-electric.mjs';

export default {
  name: 'push-pear', label: 'Pear push on a cord',
  evidence: `${FIGS}: in Figs 109 and 111 a twisted cord comes down from the cornice by the bed and ends in a small white pear`, status: 'sister', ship: 'Olympic',
  note: 'Seen: cord, its twist, the white pear and where it hangs. That it rings the bell and not a lamp is inferred. Sizes by eye.',
  mount: 'wall', up: 2.3, budget: 420, wear: 0, solid: false, material: 'store/china',
  options: {drop: 1.2, form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: .9, budget: 2200}, far: {with: {form: 'far'}, at: 3, budget: 60}},
  look: [.03, 0, -1.2], photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0290_fig_111.jpg', crop: [0, 0, 3000, 2247], note: 'Olympic, Fig. 111', light: 'day'}],
  draw(g, p) {
    const {drop, form} = p.with, near = form === 'near', far = form === 'far', X = .034; g.step = 9;
    // The rose at the head, and the cord over its lip.
    block(g, 'store/china', 0, 0, 0, .020, .014, sides(form, 16, 8, 5)); g.mat('store/cord-white');
    const head = [[.012, 0, .002], [.026, 0, .001], [X, 0, -.012]];
    if (far) g.tube([[X, 0, -.01], [X, 0, -drop]], .0022, 3);
    else if (!near) g.tube([...head, [X, 0, -drop]], .0022, 4);
    else for (const s of [0, Math.PI]) { const n = Math.min(96, Math.round(drop / .012)); g.tube([head[0], head[1], ...Array.from({length: n + 1}, (_, i) => { const a = s + i * .9, z = -.012 - (drop - .012) * i / n; return [X + .0013 * Math.cos(a), .0013 * Math.sin(a), z]; })], .0014, 4); }
    // The pear: china, the button in its foot.
    g.mat('store/china'); const L = .058; g.at(place(X, 0, -drop - L), () => { g.turn(far ? [[.008, 0], [.014, .02], [.004, L]] : [[.0070, 0], [.0105, .0010], [.0135, .010], [.0142, .018], [.0125, .030], [.0085, .044], [.0055, .053], [.0040, L]], sides(form, 16, 9, 5)); if (!far) { g.mat('store/iron-japanned'); g.turn([[.0002, -.0036], [.0040, -.0030], [.0052, 0], [.0052, .001]], near ? 12 : 6); } });
  },
};
