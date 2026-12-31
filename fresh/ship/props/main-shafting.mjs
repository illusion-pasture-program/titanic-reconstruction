// A length of the shafting from an engine to its screw, with its couplings and, in the thrust
// block, its two banks of seven collars. It turns with the engine and the screw, by the same
// log. Set down by shafting() of ship/main-engines.mjs, which says how.
import {shaftingWorks, drawShafting} from '../main-engines.mjs';

export default {
  name: 'main-shafting', label: 'Shafting', mount: 'floor', budget: 14000,
  evidence: 'The Shipbuilder 1911, p. 247, Fig. 60 (thrust shaft) and Plates V, VII and VIII', status: 'sister', ship: 'Olympic',
  note: 'Lines and size measured; places of the couplings inferred',
  material: 'machSteel', options: {line: 'port', long: 10, joints: '', collars: 0, radius: 0, form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 30, budget: 1700}},
  works: shaftingWorks, draw: drawShafting,
};
