// The large round light with a hinge and three ring-nut bolts: E amidships, F amidships,
// the upper light of each pair on D, C at the forward stair. After the large round
// holder recovered from Titanic and shown with the Big Piece. Page: crew/props/side-light.md.
// Drawn at .444; ports() in underwater.mjs draws .432 and .470 with the same code.
import {sizes, opening, round} from './_side-light.mjs';
const c = sizes('three', .444);
export default {
  name: 'side-light-three', label: 'Side light with three bolts',
  evidence: 'A large round holder recovered from Titanic: hinge at one side, three forks, deep ring', status: 'photograph',
  note: 'Hole .444 from H1501 and st0406. That the lights of E had this holder is inferred from its size; glass one inch, inferred.',
  mount: 'wall', up: 1.5, budget: 4200, wear: 2, material: 'store/bronze-dark', look: [.03, 0, 0],
  options: {form: 'plain', sea: false, paint: false, room: false, lean: 0},
  forms: {near: {with: {form: 'near'}, at: 1.4, budget: 12000}, far: {with: {form: 'far'}, at: 8, budget: 1100}},
  photos: [{file: 'side-lights/large-round-holder.jpg', note: 'Large round holder from Titanic'}],
  works: opening(c), draw: (g, p) => round(g, p, c),
};
