// Cylinders, valve chests, control valve and the pipes between them, of a steering engine.
// Measures: ship/steering/numbers.mjs; form: ship/steering/fixed.mjs; page: crew/props/steering-gear.md.
import {SB} from '../steering/numbers.mjs';
import {drawCylinders} from '../steering/fixed.mjs';

export default {
  name: 'steering-engine-cylinders', label: 'Cylinders and control valve of a steering engine', mount: 'ceiling', budget: 26500,
  evidence: SB, status: 'sister', ship: 'Olympic',
  note: 'Three cylinders of 17 in, piston valves, one control valve with a flange for Brown’s economic valve: printed; places, heights and the two pairs of pipes measured. Where the exhaust leaves, and the drain cocks, inferred',
  material: 'store/green-grey-paint', options: {side: 'port', idle: false, form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 5, budget: 32000}, far: {with: {form: 'far'}, at: 22, budget: 5000}},
  draw: drawCylinders,
};
