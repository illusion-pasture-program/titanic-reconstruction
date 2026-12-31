// The iron-flanged light with its storm cover, a cast disc on the same pin, let down over
// the shut light in heavy weather and held by the same bolt. Page: crew/props/side-light.md.
//
// NOT SEEN on the light raised from Titanic: its hinge has no knuckles to spare. Which
// lights carried covers is unresolved, so this one is put nowhere until a room can prove it.
import {sizes, opening, round} from './_side-light.mjs';
const c = sizes('iron', .343);
export default {
  name: 'side-light-storm', label: 'Side light with storm cover',
  evidence: 'Casting pattern of Utley, disc with hinge lug and forks (Merseyside Maritime Museum), read here as a cover; Holms, Practical Shipbuilding', status: 'inferred',
  note: 'The light is side-light-iron. Cover, its hinge on the common pin and the way it is held are inferred from the maker and the handbook.',
  mount: 'wall', up: 1.5, budget: 4000, wear: 3, material: 'store/bronze-dark', look: [.03, 0, 0],
  options: {form: 'plain', sea: false, paint: false},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 10000}, far: {with: {form: 'far'}, at: 7, budget: 760}},
  photos: [{file: 'side-lights/utley-casting-pattern.jpg', note: 'Casting pattern by the maker'}],
  works: opening(c, true), draw: (g, p) => round(g, p, c),
};
