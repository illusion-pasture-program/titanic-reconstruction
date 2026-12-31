// Drop door of bulkhead N, from the dynamos to the shaft tunnel. Its sill is on
// the tank top and a deck lies 4.7 m over it. The bell hangs over the lever, for
// the middle propeller shaft passes on the other side (#1961). Pattern: _watertight-door.mjs.
import {door} from './_watertight-door.mjs';

export default door({name: 'watertight-door-n', w: .964, h: 2.026, tank: 0, rods: 'low', clean: true, bell: .77, where: 'Bulkhead N.'});
