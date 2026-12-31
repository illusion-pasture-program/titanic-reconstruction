// "French window" of the staterooms at the fore end of A, hinged at the left as one looks at
// it: an upper light over a sash, both opening outward from the same side. Broader than the officers' and without the lug.
// deck-window-french-right.mjs is its mirror image. How it is made: _deck-window.mjs.
import {deckWindow, french, moving, PAINT} from './_deck-window.mjs';
export const about = {
  label: 'French window of A deck', evidence: 'st0339 (Titanic), six windows, by its solved camera: size, flap, sash and the three hinges. Olympic’s specification for the maker: "Utley’s French windows", brass frames, on the staterooms before the main entrance on A (trmaarchive.com/oly_vhl.shtml)', status: 'photograph',
  note: 'Section of the frame after the officers’ window raised in 2000. Colour inferred: dark in the picture. The two dogs of the sash are seen against the sky; the one of the upper light is inferred. What held them open is not to be seen and is not drawn.',
  mount: 'wall', up: 1.2, wear: 1, material: PAINT, look: [.03, 0, .57],
  options: {form: 'plain'},
};
const c = french(-1);
export default {
  name: 'deck-window-french', ...about, budget: 3200, forms: {far: {with: {form: 'far'}, at: 9, budget: 700}},
  moving: moving(c), draw: (g, p) => deckWindow(g, p, c),
};
