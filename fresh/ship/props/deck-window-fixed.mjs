// The second window of st0403, of the captain's bathroom: frame, flap and glass as the
// others beside it, but no knuckles at the side and neither ring nor lug under the foot.
// Whether its lower light opened is not known; it is drawn shut and without gear.
import {deckWindow, moving, officers} from './_deck-window.mjs';
import {about} from './deck-window-officers.mjs';
const c = {...officers(1), gear: false, tab: null};
export default {
  name: 'deck-window-fixed', ...about, label: 'Window of the officers’ quarters without gear', evidence: 'st0403 and st0404 (Titanic), second window from the left', budget: 2600, forms: {far: {with: {form: 'far'}, at: 9, budget: 700}},
  note: 'That it did not open below is inferred: nothing of hinge or ring is to be seen.',
  moving: moving(c), draw: (g, p) => deckWindow(g, p, c),
};
