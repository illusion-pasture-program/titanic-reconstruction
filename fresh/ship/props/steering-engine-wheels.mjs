// The wheels of a steering engine: shaft athwart with spur wheel and bevel pinion, upright shaft
// with bevel wheel and the bronze pinion of the quadrant, and the small shaft that shuts the valve.
// Measures and trains: ship/steering/numbers.mjs; form: ship/steering/running.mjs; page:
// crew/props/steering-gear.md.
import {SB, gearWorks} from '../steering/numbers.mjs';
import {drawWheels} from '../steering/running.mjs';

export default {
  name: 'steering-engine-wheels', label: 'Wheels of a steering engine', mount: 'ceiling', budget: 24000,
  evidence: SB, status: 'sister', ship: 'Olympic',
  note: 'Teeth 87 to 18 and 55 to 19, circles, faces and shrouds as printed; 14 teeth of the pinion counted. Slant of the double helical teeth after Fig. 140. Teeth of the small bevels and shape of the dished wheel under its teeth inferred',
  material: 'store/steel-dressed', options: {side: 'port', idle: false, form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 5, budget: 46000}, far: {with: {form: 'far'}, at: 22, budget: 3000}},
  works: gearWorks, draw: drawWheels,
};
