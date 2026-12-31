// Ground plate, sliding bed, bearings, columns and guard of a steering engine.
// Measures: ship/steering/numbers.mjs; form: ship/steering/fixed.mjs; page: crew/props/steering-gear.md.
import {SB} from '../steering/numbers.mjs';
import {drawBed} from '../steering/fixed.mjs';

export default {
  name: 'steering-engine-bed', label: 'Bed, columns and guard of a steering engine', mount: 'ceiling', budget: 24500,
  evidence: SB, status: 'sister', ship: 'Olympic',
  note: 'Three columns of wrought steel before, three of cast iron behind, two of these with the cross shaft, bed that slides by screws: printed; places and outlines measured. The hollows of the bed and the packing under it inferred. `idle`: slid forward, out of gear',
  material: 'store/green-grey-paint', options: {side: 'port', idle: false, form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 5, budget: 29000}, far: {with: {form: 'far'}, at: 22, budget: 5500}},
  draw: drawBed,
};
