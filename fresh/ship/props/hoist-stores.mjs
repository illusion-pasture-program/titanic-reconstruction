// The stores lift by R. Waygood & Co.: winding machine, ropes, car, weight, guides and controller, one machine
// that works. Measures and trains: ship/hoist/numbers.mjs; form: ship/hoist/machine.mjs and rest.mjs; page:
// crew/props/hoist.md. The car runs from D to orlop and back when the button is pressed.
import {H1528, SB, lift, hoistWorks} from '../hoist/numbers.mjs';
import {drawHoist} from '../hoist/rest.mjs';
import {grain} from '../hoist/machine.mjs';

export default {
  name: 'hoist-stores', label: 'Stores lift: winding machine and car', mount: 'floor', budget: 30000,
  evidence: `${H1528}; ${SB}`, status: 'sister', ship: 'Olympic',
  note: 'Machine, ropes, pulley, platform, cage and rail after H1528, sizes read through its fitted camera. 32 teeth, one start and 500 turns: they give 99.8 ft a minute, but no source prints them for this lift. Inside of the case, brake magnet, contactors, safety gear and weight inferred',
  material: 'store/gloss-white', options: {lift: 'stores', form: 'plain', open: false}, forms: {near: {with: {form: 'near'}, at: 7, budget: 90000}, far: {with: {form: 'far'}, at: 24, budget: 2600}},
  works: o => hoistWorks(o), draw: (g, p) => drawHoist(g, p, grain(p), lift(p.with.lift)),
};
