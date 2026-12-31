// The round side light with a hinge and two ring-nut bolts: baths and small rooms of C,
// the ends of C and D. Built after the small light still in the Big Piece of Titanic's
// side. Page: crew/props/side-light.md. Shared parts: _side-light.mjs.
import {sizes, opening, round} from './_side-light.mjs';
const c = sizes('two', .318);
export default {
  name: 'side-light', label: 'Side light',
  evidence: 'The light itself, still in the Big Piece of Titanic (C deck, starboard, frames 38A to 29A): hinge at one side, two bolts at 120 degrees, eight screws', status: 'photograph',
  note: 'Hole .318, glass .267. The thickness of the glass, the pitch of the thread and the depth of the ring are inferred.',
  mount: 'wall', up: 1.5, budget: 3600, wear: 2, material: 'store/bronze-dark', look: [.03, 0, 0],
  options: {form: 'plain', sea: false, paint: false, room: false, lean: 0},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 10000}, far: {with: {form: 'far'}, at: 7, budget: 1100}},
  photos: [{file: 'side-lights/big-piece-two-lights-inside.jpg', crop: [840, 320, 1180, 650], note: 'In the Big Piece, which lies upside down here'}],
  works: opening(c), draw: (g, p) => round(g, p, c),
};
