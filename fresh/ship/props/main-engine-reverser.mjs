// The weigh shaft of a main engine, that draws the links of all its valve gear to and fro, and
// Brown's steam and hydraulic engine that turns it. Motion and measurements:
// ship/main-engines.mjs; form: ship/engine/valves.mjs.
import {reverseWorks} from '../main-engines.mjs';
import {drawReverse} from '../engine/valves.mjs';

export default {
  name: 'main-engine-reverser', label: 'Weigh shaft and reversing engine', mount: 'floor', budget: 7400,
  evidence: 'The Shipbuilder 1911, p. 246: Brown’s reversing engine; Fig. 53 and Plate VII: weigh shaft, reversing engine at the high-pressure cylinder', status: 'sister', ship: 'Olympic',
  note: 'Outer sizes and places measured. Glands, brasses, valve lever and by-pass inferred after usual practice',
  material: 'store/steel-oiled', options: {side: 'port', form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 7, budget: 24500}, far: {with: {form: 'far'}, at: 26, budget: 2200}},
  works: reverseWorks, draw: drawReverse,
};
