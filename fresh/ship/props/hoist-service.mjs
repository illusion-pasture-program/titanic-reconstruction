// The small goods lifts by R. Waygood & Co. (restaurant, engineers, officers: 3 cwt; mail: 8 cwt), with the
// machine over the shaft. Measures and trains: ship/hoist/numbers.mjs; form: ship/hoist/machine.mjs and
// rest.mjs; page: crew/props/hoist.md. `lift` says which; each has its own sizes, shaft and travel.
import {SB, lift, hoistWorks} from '../hoist/numbers.mjs';
import {drawHoist} from '../hoist/rest.mjs';
import {grain} from '../hoist/machine.mjs';

export default {
  name: 'hoist-service', label: 'Goods lift: winding machine and car', mount: 'ceiling', budget: 26000,
  evidence: `${SB}: 3 cwt and 8 cwt, by Waygood, electric, push buttons; form after H1528`, status: 'inferred',
  note: 'Load, travel and the cage of the restaurant lift are printed. No picture of these machines is known: form after the stores lift (H1528), sizes to the load and the shaft, place over the shaft, teeth and speed inferred',
  material: 'store/gloss-white', options: {lift: 'restaurant', form: 'plain', open: false}, forms: {near: {with: {form: 'near'}, at: 5, budget: 80000}, far: {with: {form: 'far'}, at: 14, budget: 2200}},
  works: o => hoistWorks({lift: o?.lift ?? 'restaurant'}), draw: (g, p) => drawHoist(g, p, grain(p), lift(p.with.lift)),
};
