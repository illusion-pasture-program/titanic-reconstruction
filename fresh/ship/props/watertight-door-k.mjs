// Drop door of bulkhead K, from the engine room to boiler room 1. The plates
// lie 1.83 over the tank top there, so the rod of the float is longer.
// The starboard main steam pipe (Plate VI, measured) crosses 5.75 m over the sill,
// so two lower cylinders, inferred (lead, on board #1960).
// Pattern: _watertight-door.mjs.
import {door} from './_watertight-door.mjs';

export default door({name: 'watertight-door-k', w: .978, h: 2.026, tank: 1.829, clean: true, rods: 'two', room: 5.67, why: 'the main steam pipe of Plate VI crosses too low', where: 'Bulkhead K.'});
