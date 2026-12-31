// Crankshaft of a steering engine with three connecting rods, crossheads, eccentrics and valve rods.
// Measures and trains: ship/steering/numbers.mjs; form: ship/steering/running.mjs; page:
// crew/props/steering-gear.md.
import {SB, motionWorks} from '../steering/numbers.mjs';
import {drawMotion} from '../steering/running.mjs';

export default {
  name: 'steering-engine-motion', label: 'Cranks, rods and valve gear of a steering engine', mount: 'ceiling', budget: 16000,
  evidence: SB, status: 'sister', ship: 'Olympic',
  note: 'Three cranks, 18 in stroke, valves worked by eccentrics straight from the shaft: printed. Rod of 36 in, places of cranks, bearings and chests measured. Cranks at 120 degrees, one eccentric to a cylinder and its throw inferred',
  material: 'store/steel-oiled', options: {side: 'port', idle: false, form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 5, budget: 34000}, far: {with: {form: 'far'}, at: 22, budget: 2600}},
  works: motionWorks, draw: drawMotion,
};
