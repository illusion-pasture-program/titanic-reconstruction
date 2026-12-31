// The thirty-foot wooden lifeboat, fourteen of them. Sizes, sources and what is
// inferred: crew/props/lifeboat.md. How it is drawn: _lifeboat-build.mjs.
import {build} from './_lifeboat-build.mjs';

const {def, SEATS, RING} = build('lifeboat', {
  label: 'Lifeboat, 30 ft, wood, one of fourteen',
  evidence: 'British report 1912 (sizes, build, gear, 65 persons); Titanic’s own boats: at New York, 18 April 1912, side on; NARA 278331, one hoisted, seen into from above; NARA 278336, 278337; st0393, st0394, 11 April 1912. Covers and lifelines close: Rau, Olympic, June 1911. Plates: Christie’s 2000, lot 112',
  status: 'inferred',
  note: 'Length, breadth, depth, build and stuffs are the report’s. Profile, dark gunwale and strake, loops of the lifeline: Titanic’s boats at New York. Thwarts, benches, slats, planks at the ends: NARA 278331. The hull holds what the report says. Number of strakes, height of the seats, hooks’ form (patent of Wilson and Pirrie, not Murray’s), colour within, words of the round plate and form of the number are inferred.',
  budget: 18000,
  forms: {near: {with: {form: 'near'}, at: 2, budget: 31400}, far: {with: {form: 'far'}, at: 40, budget: 1420}},
  look: [2.9, 1.0, 1.25],
  photos: [
    {file: 'found/lifeboat/carpathia-boats-new-york.jpg', crop: [1320, 650, 2070, 880], note: 'Titanic’s boat, New York, 18 April 1912; the print is retouched', light: 'day',
      // Ten points fit within 2.1 pixels, 3 cm, from 41 m off. No room of the
      // bench is so long, so here we stand on the same line, 24 m off.
      eye: [.41, -24, .2], target: [0, 0, 1.03], fov: 7.5, up: [.031, 0, 1]},
    {file: 'found/lifeboat/nara-278331-hoisted.jpg', note: 'Titanic’s boat hoisted at Carpathia, 15 April 1912', light: 'day'},
    {file: 'found/stairs/rau-olympic-boat-deck.jpg', crop: [3060, 1850, 3925, 2680], note: 'Olympic, June 1911', light: 'day'}],
});
export {SEATS, RING};
export default def;
