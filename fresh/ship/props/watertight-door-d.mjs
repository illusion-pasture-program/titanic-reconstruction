// The forward one of the two drop doors at bulkhead D, on the bulkhead itself.
// The head of the firemen's passage lies close over it, too low for cylinders
// above the door. Pattern: _watertight-door.mjs.
import {door} from './_watertight-door.mjs';

export default door({name: 'watertight-door-d', w: 1.2, h: 2.03, rods: 'low', bare: true, clean: true /* it hangs in the white vestibule, not in a stokehold (note 138) */, where: 'Bulkhead D.'});
