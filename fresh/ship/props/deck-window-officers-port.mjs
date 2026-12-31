// Window of the officers' quarters, port: hinged at the forward side, which is the left as
// one looks at it (st0286). Mirror image of deck-window-officers.mjs.
import {deckWindow, moving, officers} from './_deck-window.mjs';
import {about} from './deck-window-officers.mjs';
const c = officers(-1);
export default {
  name: 'deck-window-officers-port', ...about, budget: 4200, forms: {far: {with: {form: 'far'}, at: 9, budget: 800}},
  moving: moving(c), draw: (g, p) => deckWindow(g, p, c),
};
