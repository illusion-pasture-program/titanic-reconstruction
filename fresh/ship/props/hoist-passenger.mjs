// The passenger lifts by R. Waygood & Co.: drum machine overhead, ropes, weight, guides, and the frame that
// carries the car. The wooden car itself belongs to the staircases (rooms/stairs-lifts.mjs and second-stairs.mjs)
// and does not move with it. Measures and trains: ship/hoist/numbers.mjs; form: ship/hoist/machine.mjs and
// rest.mjs; page: crew/props/hoist.md. `lift`: first-0, first-1, first-2 or second.
import {AD, SB, lift, hoistWorks} from '../hoist/numbers.mjs';
import {drawHoist} from '../hoist/rest.mjs';
import {grain} from '../hoist/machine.mjs';

export default {
  name: 'hoist-passenger', label: 'Passenger lift: winding machine', mount: 'floor', budget: 34000,
  evidence: `${SB}: drum, two ropes to the car and two to the weight, worm and wheel in an oil bath, ball thrust, magnetic brake, round runners, 100 ft a minute, 6 h.p. at 500 turns; ${AD}`, status: 'maker',
  note: 'Arrangement printed; form after the advertisement, worm under its wheel. Drum of .90 and 46 teeth inferred: they fit the shaft and give 100.8 ft a minute at the printed 500 turns',
  material: 'store/green-grey-paint', options: {lift: 'first-0', form: 'plain', open: false}, forms: {near: {with: {form: 'near'}, at: 7, budget: 90000}, far: {with: {form: 'far'}, at: 20, budget: 2600}},
  works: o => hoistWorks({lift: o?.lift ?? 'first-0'}), draw: (g, p) => drawHoist(g, p, grain(p), lift(p.with.lift)),
};
