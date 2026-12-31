// Spare tiller over the quadrant, for the case that the spring links fail.
// Measures: ship/steering/numbers.mjs; form: ship/steering/head.mjs; page: crew/props/steering-gear.md.
import {SB, headWorks} from '../steering/numbers.mjs';
import {drawSpare} from '../steering/head.mjs';

export default {
  name: 'steering-tiller-spare', label: 'Spare tiller', mount: 'ceiling', budget: 2600,
  evidence: SB, status: 'sister', ship: 'Olympic', note: 'Boss, slope and length measured in the side view; its breadth inferred',
  material: 'store/steel-forged', options: {idle: false, form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 5, budget: 4000}, far: {with: {form: 'far'}, at: 22, budget: 600}},
  works: headWorks, draw: drawSpare,
};
