// The after one of the two drop doors at bulkhead D, where the firemen's
// passage comes into boiler room 6. The widest pattern, with two cylinders:
// The Shipbuilder 1911, Fig. 21, "Double Cylinder Watertight Door".
// The figure has its gear to the left; here a telegraph hangs there, so it stands
// to the right (lead, board #1876). Pattern: _watertight-door.mjs.
import {door} from './_watertight-door.mjs';

export default door({name: 'watertight-door-d-aft', w: 1.2, h: 2.0, hand: 1, rods: 'two', where: 'After end of the bunker passage at bulkhead D.', more: {
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0217_fig_21.jpg', crop: [240, 30, 1960, 2760], note: 'Olympic or Titanic, let down, hoods off', light: 'day'}],
}});
