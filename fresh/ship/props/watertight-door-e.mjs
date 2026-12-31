// Drop doors of bulkheads E, F, G and H, at the after ends of the bunker
// passages. Deck G lies 6.2 to 6.7 m over their sills, and the ceiling of the
// boiler room at H 5.98: too low for the cylinder that fits door J.
// Pattern: _watertight-door.mjs.
import {door} from './_watertight-door.mjs';

export default door({name: 'watertight-door-e', w: .992, h: 2.038, hand: 1, rods: 'two', room: 5.95, where: 'Bulkheads E, F, G and H.'});
