// One cast column of a main engine with the slide of its crosshead, its oil boxes, irons and
// bolts. Sizes, sources and what is inferred: ship/engine/columns.mjs.
import {drawColumn} from '../engine/columns.mjs';

export default {
  name: 'main-engine-column', label: 'Column of a main engine, with its slide', mount: 'floor', budget: 5000,
  evidence: 'The Shipbuilder 1911, elevation and section of the reciprocating engine room, Figs. 53 and 54', status: 'sister', ship: 'Olympic',
  note: 'Outline, rake, joints and slides measured. Core-hole covers, oil boxes, irons, seats and the size of the bolts inferred',
  material: 'store/engine-enamel', options: {type: 'LP', hand: 1, form: 'plain', seat: 0, inner: 0},
  forms: {near: {with: {form: 'near'}, at: 14, budget: 20500}, far: {with: {form: 'far'}, at: 30, budget: 750}},
  draw: drawColumn,
};
