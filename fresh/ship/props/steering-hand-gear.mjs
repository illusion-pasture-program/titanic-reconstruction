// Worm and sector on the middle line, by which the wheel of the after bridge moves the control shafts.
// Works: ship/steering/numbers.mjs; form: ship/steering/control.mjs; page: crew/props/steering-gear.md.
import {SB, handWorks} from '../steering/numbers.mjs';
import {drawHand} from '../steering/control.mjs';

export default {
  name: 'steering-hand-gear', label: 'Hand gear of the after bridge', mount: 'ceiling', budget: 7500,
  evidence: SB, status: 'sister', ship: 'Olympic',
  note: 'Worm, sector, hand wheel, table and couplings are in the drawing; teeth of the sector inferred. A sector cannot drive its worm, so the couplings stand open while the telemotor steers',
  material: 'store/green-grey-paint', options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 3, budget: 12000}, far: {with: {form: 'far'}, at: 12, budget: 1800}},
  works: handWorks, draw: drawHand,
};
