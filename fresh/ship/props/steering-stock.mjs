// Rudder stock, 23 1/2 in, from the rudder outside up to its head over the tillers.
// Measures: ship/steering/numbers.mjs; form: ship/steering/head.mjs; page: crew/props/steering-gear.md.
import {SB, headWorks} from '../steering/numbers.mjs';
import {drawStock} from '../steering/head.mjs';

export default {
  name: 'steering-stock', label: 'Head of the rudder stock', mount: 'ceiling', budget: 1200,
  evidence: SB, status: 'measured', note: 'Diameter printed, height of the head measured. Keys inferred',
  material: 'store/steel-oiled', options: {idle: false, form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 5, budget: 2000}, far: {with: {form: 'far'}, at: 22, budget: 240}},
  works: headWorks, draw: drawStock,
};
