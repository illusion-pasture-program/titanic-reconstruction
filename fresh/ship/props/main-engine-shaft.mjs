// The crankshaft of a main engine between its cranks: journals, couplings and the toothed
// wheel of the turning gear. The cranks are main-engine-crank. Form: ship/engine/crank.mjs.
import {shaftWorks, drawShaft} from '../main-engines.mjs';

export default {
  name: 'main-engine-shaft', label: 'Crankshaft of a main engine', mount: 'floor', budget: 17000,
  evidence: 'The Shipbuilder 1911, Fig. 59 and p. 247: built crankshaft, 27 in; Figs. 53, 54 and Plate VII: couplings; turning wheel in four segments, 3.03 m across', status: 'sister', ship: 'Olympic',
  note: 'Couplings measured, then moved by up to .12 m and shortened by .04 to leave their bolts room beside bearings and eccentrics; openings of the wheel and its 92 teeth (give or take two) read from Fig. 54, form of the teeth inferred',
  material: 'store/steel-oiled', options: {side: 'port', form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 8, budget: 39000}, far: {with: {form: 'far'}, at: 30, budget: 3500}},
  works: shaftWorks, draw: drawShaft,
};
