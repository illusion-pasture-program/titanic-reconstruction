// The two rails between two stanchions of the engine-room galleries, 1 m long; set down at the
// length of the gap. Sizes and what is inferred: ship/engine/galleries.mjs.
import {rails} from '../engine/galleries.mjs';

export default {
  name: 'engine-gallery-rail', label: 'Rails of the engine-room galleries', mount: 'floor', budget: 40,
  evidence: 'No picture of these galleries known; two round bars through ball stanchions, as usual in engine rooms of the date', status: 'inferred',
  material: 'store/steel-worn', wear: 1, options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 5, budget: 80}, far: {with: {form: 'far'}, at: 14, budget: 20}}, look: [0, 0, .7],
  draw: (g, p) => rails(g, p.with),
};
