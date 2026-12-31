// Telemotor cylinder aft, by Brown Brothers of Edinburgh: it answers the one at the wheel.
// Form: ship/steering/control.mjs; page: crew/props/steering-gear.md.
import {SB} from '../steering/numbers.mjs';
import {drawTelemotor} from '../steering/control.mjs';

export default {
  name: 'steering-telemotor', label: 'Telemotor cylinder', mount: 'ceiling', budget: 4500,
  evidence: SB, status: 'sister', ship: 'Olympic',
  note: 'Place, length and outline measured. Rods round the casing and the cock inferred',
  material: 'store/green-grey-paint', options: {side: 'port', form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 3, budget: 8000}, far: {with: {form: 'far'}, at: 12, budget: 1100}},
  draw: drawTelemotor,
};
