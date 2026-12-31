// From the ram of the telemotor to the control valve of a steering engine, and the screw by which the
// engine shuts it again. How it works: ship/steering/numbers.mjs; form: ship/steering/control.mjs;
// page: crew/props/steering-gear.md.
import {SB, controlWorks} from '../steering/numbers.mjs';
import {drawControl} from '../steering/control.mjs';

export default {
  name: 'steering-engine-control', label: 'Control gear of a steering engine', mount: 'ceiling', budget: 15000,
  evidence: SB, status: 'sister', ship: 'Olympic',
  note: 'Places of shafts, pedestals, brackets, long rod, link and screw measured; that they are joined so follows from the drawing. Swing of the levers, 22 degrees, lead of the screw and teeth of its bevels inferred, so that the valve is shut when the rudder has done what the helm asks',
  material: 'store/steel-turned', options: {side: 'port', idle: false, form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 4, budget: 24000}, far: {with: {form: 'far'}, at: 18, budget: 3600}},
  works: controlWorks, draw: drawControl,
};
