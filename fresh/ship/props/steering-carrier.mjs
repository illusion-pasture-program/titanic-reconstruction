// Bearing of the rudder head on C deck.
// Measures: ship/steering/numbers.mjs; form: ship/steering/head.mjs; page: crew/props/steering-gear.md.
import {SB} from '../steering/numbers.mjs';
import {drawCarrier} from '../steering/head.mjs';

export default {
  name: 'steering-carrier', label: 'Bearing of the rudder head', mount: 'ceiling', budget: 6000,
  evidence: SB, status: 'sister', ship: 'Olympic', note: 'Outline, height and three bolts to a side measured. Gussets, gland and the bolts to the deck inferred',
  material: 'store/green-grey-paint', options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 5, budget: 9000}, far: {with: {form: 'far'}, at: 22, budget: 1200}},
  draw: drawCarrier,
};
