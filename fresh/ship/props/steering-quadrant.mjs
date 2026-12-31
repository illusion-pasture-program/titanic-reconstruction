// Toothed quadrant, loose on the rudder stock and joined to the tiller by springs.
// Measures: ship/steering/numbers.mjs; form: ship/steering/head.mjs; page: crew/props/steering-gear.md.
import {SB, quadrantWorks} from '../steering/numbers.mjs';
import {drawQuadrant} from '../steering/head.mjs';

export default {
  name: 'steering-quadrant', label: 'Quadrant of the steering gear', mount: 'ceiling', budget: 9000,
  evidence: SB, status: 'sister', ship: 'Olympic',
  note: 'Pitch of the teeth counted: 171 to the whole circle, 62 cut. Rim, bosses and arms measured. Sections of the arms inferred',
  material: 'store/green-grey-paint', options: {idle: false, form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 5, budget: 14000}, far: {with: {form: 'far'}, at: 22, budget: 1800}},
  works: quadrantWorks, draw: drawQuadrant,
};
