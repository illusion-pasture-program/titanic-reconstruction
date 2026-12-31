// Working tiller: two forged arms keyed to the rudder stock, tied together, with four springs to the quadrant.
// Measures: ship/steering/numbers.mjs; form: ship/steering/head.mjs; page: crew/props/steering-gear.md.
import {SB, headWorks} from '../steering/numbers.mjs';
import {drawTiller} from '../steering/head.mjs';

export default {
  name: 'steering-tiller', label: 'Working tiller with its springs', mount: 'ceiling', budget: 15000,
  evidence: SB, status: 'sister', ship: 'Olympic',
  note: 'Two arms, tie-bar and spring links are printed; place of arms, pins and springs measured. How far the springs give is not known, so they are drawn at rest',
  material: 'store/steel-forged', options: {idle: false, form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 5, budget: 24000}, far: {with: {form: 'far'}, at: 22, budget: 1500}},
  works: headWorks, draw: drawTiller,
};
