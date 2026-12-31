// Windlass engine of one side with all it works under the deck: worm and wheel of the cable
// holder, bevels, long shaft, worm and wheel of the fore capstan, two clutches, spindles.
// Origin: the plate of C at the worm shaft, on the middle line, under the axis of the holder.
// Measures and trains: ship/ground-tackle/numbers.mjs; page: crew/props/ground-tackle.md.
import {SB, NARA, M153, windlassWorks} from '../ground-tackle/numbers.mjs';
import {drawWindlass} from '../ground-tackle/gear.mjs';

export default {
  name: 'windlass-gear', label: 'Windlass engine with worm gear to cable holder and capstan', mount: 'floor', budget: 53000,
  evidence: `${SB}; ${NARA}; form after ${M153}`, status: 'sister', ship: 'Mauretania',
  note: 'Printed for both ships: upright engine, spindle down to C, large wheel driven by worm, worm and bevel gearing to the foremost capstan, clutches. Places from the plan of C. Bore, stroke, teeth, clutches in detail and heights inferred',
  material: 'store/green-grey-paint', options: {side: 'port', form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 4, budget: 70000}, far: {with: {form: 'far'}, at: 14, budget: 9500}},
  works: windlassWorks, draw: drawWindlass,
};
