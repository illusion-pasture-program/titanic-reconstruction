// Exhaust of an engine as far as bulkhead L: elbow, flanges, the joints with discs, the casting
// that takes the after cylinder, brackets. Drawing and sources: ship/engine/steam.mjs; page: crew/props/engine-steam.md.
import {drawExhaust} from '../engine/steam.mjs';

export default {
  name: 'engine-exhaust', label: 'Exhaust pipe of an engine', mount: 'ceiling', budget: 10300,
  evidence: 'The Shipbuilder 1911, Plates VII and VIII; p. 242: steel pipes, joints of two conical discs riveted to a ring', status: 'sister', ship: 'Olympic',
  note: 'Course, breadth, flanges and joints measured. Brackets, lagging and bands inferred. Discs smaller than their source, for the beam of the gallery above: 1.76 across, by the text about 1.9, on the elevation 2.1',
  material: 'store/canvas-painted', options: {side: 'port', form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 6.5, budget: 30500}, far: {with: {form: 'far'}, at: 26, budget: 2800}},
  draw: drawExhaust,
};
