// Ball stanchion of the engine-room galleries. Sizes and what is inferred: ship/engine/galleries.mjs.
import {stanchion} from '../engine/galleries.mjs';

export default {
  name: 'engine-gallery-stanchion', label: 'Rail stanchion of the engine-room galleries', mount: 'floor', budget: 180,
  evidence: 'No picture of these galleries known; ball stanchions as usual in engine rooms of the date', status: 'inferred',
  material: 'store/steel-worn', wear: 1, options: {form: 'plain', side: 0},
  forms: {near: {with: {form: 'near'}, at: 5, budget: 900}, far: {with: {form: 'far'}, at: 14, budget: 40}}, look: [0, 0, .6],
  draw: (g, p) => stanchion(g, p.with),
};
