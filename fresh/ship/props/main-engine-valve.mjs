// Stephenson's link motion of one valve chest of a main engine: two eccentrics with straps and
// rods, the double-bar link, its block, the valve rod with guide and yoke, the arm of the
// weigh shaft with its drag rods and its bearing. The valves are in the chest and not drawn.
// Motion, sizes and sources: ship/main-engines.mjs; form: ship/engine/valves.mjs.
import {valveWorks} from '../main-engines.mjs';
import {drawValve} from '../engine/valves.mjs';

export default {
  name: 'main-engine-valve', label: 'Link motion of a main engine', mount: 'floor', budget: 8400,
  evidence: 'The Shipbuilder 1911, p. 246: Stephenson’s link motion of the double-bar kind, one set to each chest, each with its own adjustment; Fig. 53 and Plate VII: weigh shaft, bearings, arms with their slots and pins', status: 'sister', ship: 'Olympic',
  note: 'Weigh shaft, bearings and arms measured. Eccentrics, straps, rods, link and guide are not in the drawings: inferred after usual practice',
  material: 'store/steel-oiled', options: {side: 'port', chest: 0, form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 7, budget: 27500}, far: {with: {form: 'far'}, at: 26, budget: 2200}},
  works: valveWorks, draw: drawValve,
};
