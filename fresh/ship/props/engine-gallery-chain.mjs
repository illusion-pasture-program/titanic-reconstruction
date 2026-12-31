// Chain across the end of a stage in the engine room. Sizes and what is inferred: ship/engine/galleries.mjs.
import {chain} from '../engine/galleries.mjs';

export default {
  name: 'engine-gallery-chain', label: 'Chain across an opening of the galleries', mount: 'floor', budget: 120,
  evidence: 'No picture known; a chain where a man must reach through', status: 'inferred',
  material: 'store/steel-worn', wear: 1, options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 4, budget: 2300}, far: {with: {form: 'far'}, at: 10, budget: 60}}, look: [0, 0, .9],
  draw: (g, p) => chain(g, p.with),
};
