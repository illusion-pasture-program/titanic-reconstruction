// Window of the officers' quarters, boat deck, starboard: hinged at the forward side, which
// is the right as one looks at it. The port side is deck-window-officers-port.mjs, its
// mirror image. How it is made: _deck-window.mjs.
import {deckWindow, moving, officers, PAINT} from './_deck-window.mjs';
export const about = {
  label: 'Window of the officers’ quarters', evidence: 'st0403, st0404 (starboard) and st0286 (port), Titanic, for size, ring, hinges and flap; the window raised in 2000 (EverGreene, titanic-references/side-lights/officers-window-1 to 5.jpg) for how it is made', status: 'photograph',
  note: 'Colour of the paint inferred: dark in every picture. What the bolt, thumb piece and barrel on the free side do is inferred from their shapes, and so is the casing in the cabin. The letters on the rail between the lights cannot be read and are left out.',
  mount: 'wall', up: 1.3, wear: 1, material: PAINT, look: [.03, 0, .55],
  options: {form: 'plain', pane: 'clear'},
};
const c = officers(1);
export default {
  name: 'deck-window-officers', ...about, budget: 4200, forms: {far: {with: {form: 'far'}, at: 9, budget: 800}},
  photos: [{file: 'side-lights/officers-window-2.jpg', note: 'Raised from the wreck, 2000'}],
  moving: moving(c), draw: (g, p) => deckWindow(g, p, c),
};
