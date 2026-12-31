// A capstan's own steam engine under the deck, worm and wheel, spindle; with `also` a second,
// lower drum on the same engine: 'fore' beside the after capstan to starboard forward, 'middle'
// on the middle line of the poop. Origin: the plate of C under the spindle.
// Measures and trains: ship/ground-tackle/numbers.mjs; page: crew/props/ground-tackle.md.
import {SB, NARA, M153, capstanWorks} from '../ground-tackle/numbers.mjs';
import {drawCapstanGear} from '../ground-tackle/gear.mjs';

export default {
  name: 'capstan-gear', label: 'Engine and worm gear of a capstan', mount: 'floor', budget: 43000,
  evidence: `${SB}; ${NARA}; form after ${M153}`, status: 'sister', ship: 'Mauretania',
  note: 'Printed for both ships: upright engines on C beneath the capstans, a drum at a lower level forward, five drums and four engines aft. Places from the plan of C. Bore, stroke, teeth and heights inferred',
  material: 'store/green-grey-paint', options: {h: 1, also: '', rise: 2.98, form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 5, budget: 58000}, far: {with: {form: 'far'}, at: 22, budget: 9000}},
  works: ({h, also}) => capstanWorks({h, also}), draw: drawCapstanGear,
};
