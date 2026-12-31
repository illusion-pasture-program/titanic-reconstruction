// The crane of the poop as Fig. 129 shows it on OLYMPIC, for the comparison
// with that picture only. It is not set down anywhere in Titanic.
import {place} from '../core.mjs';
import {SIZES, draw, drive, common, pedestal} from './_deck-crane.mjs';

const q = SIZES.olympic, works = drive(q), D = 1.958;
export default {
  ...common, name: 'crane-olympic', label: 'Electric deck crane, 2½ tons (Olympic)', status: 'sister', ship: 'Olympic', budget: 12000, works,
  note: 'For the bench. Differs from Titanic: a box on the front of the column, the door toward the picture.',
  photos: [{file: 'evidence/magazine/figures/p0307_fig_129.jpg', note: 'Olympic, poop: Shipbuilder 1911, Fig. 129', light: 'day'}],
  draw(g, p) { draw(g, p, q, works); if (p.with.pedestal) g.at(place(0, 0, -D), () => pedestal(g, {r: 1.76, high: D, door: -56, laps: 0})); },
};
