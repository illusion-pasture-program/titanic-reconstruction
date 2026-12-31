// Tread of the engine-room stairs. Sizes and what is inferred: ship/engine/galleries.mjs.
import {tread} from '../engine/galleries.mjs';

export default {
  name: 'engine-gallery-tread', label: 'Tread of an engine-room stair', mount: 'floor', budget: 160,
  evidence: 'The Shipbuilder 1911, Plate VII: flights with their treads. Chequered plate inferred', status: 'inferred',
  material: 'store/tread-bright', wear: 1, options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 5, budget: 320}, far: {with: {form: 'far'}, at: 14, budget: 60}}, look: [.12, 0, 0],
  draw: (g, p) => tread(g, p.with),
};
