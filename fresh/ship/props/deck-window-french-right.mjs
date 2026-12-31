// The French window of A hinged at the right as one looks at it: for the starboard side of
// the house, so that both sides are hinged forward. Mirror image of deck-window-french.mjs.
import {deckWindow, french, moving} from './_deck-window.mjs';
import {about} from './deck-window-french.mjs';
const c = french(1);
export default {
  name: 'deck-window-french-right', ...about, budget: 3200, forms: {far: {with: {form: 'far'}, at: 9, budget: 700}},
  note: about.note + ' That the windows of the side were hinged forward is inferred from the officers’.',
  moving: moving(c), draw: (g, p) => deckWindow(g, p, c),
};
