// Drop door of bulkhead M, between the turbine room and the dynamos. Shafts
// stand on its left, so the gear is to the right. The casing of the turbine
// room lies 6.25 m over the sill, too low for one long cylinder.
// Pattern: _watertight-door.mjs.
import {door} from './_watertight-door.mjs';

export default door({name: 'watertight-door-m', w: 1.035, h: 2.026, hand: 1, rods: 'two', room: 6.22, clean: true, where: 'Bulkhead M.'});
