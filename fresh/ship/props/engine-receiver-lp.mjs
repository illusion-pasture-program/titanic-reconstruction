// One of the two receivers of a side, from the intermediate cylinder to both low-pressure ones; low 1
// is the lower, with the relief valves and the pots. Drawing and sources: ship/engine/steam.mjs; page: crew/props/engine-steam.md.
import {drawReceiverLp} from '../engine/steam.mjs';

export default {
  name: 'engine-receiver-lp', label: 'Receiver from the intermediate to the low-pressure cylinders', mount: 'ceiling', budget: 10200,
  evidence: 'The Shipbuilder 1911, Plates VII and VIII, Figs. 53, 54 and 55', status: 'sister', ship: 'Olympic',
  note: 'Course, breadth, flanges, joints with glands and the ribbed casting measured; fat elbows, the mouth between them and the pot by Fig. 54. Relief valve on the mouth, use of the pot and bands inferred',
  material: 'store/engine-enamel', options: {side: 'port', low: 0, form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 6.5, budget: 28500}, far: {with: {form: 'far'}, at: 26, budget: 2900}},
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0245_fig_54.jpg', note: 'Elbows on the after LP cylinder, the mouth between them and the pot below'}],
  draw: drawReceiverLp,
};
