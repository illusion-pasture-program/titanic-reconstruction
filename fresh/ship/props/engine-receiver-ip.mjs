// Receiver between the high-pressure and the intermediate cylinder: two half elbows, a joint with
// a gland, a relief valve. Drawing and sources: ship/engine/steam.mjs; page: crew/props/engine-steam.md.
import {drawReceiverIp} from '../engine/steam.mjs';

export default {
  name: 'engine-receiver-ip', label: 'Receiver from the high-pressure to the intermediate cylinder', mount: 'ceiling', budget: 2500,
  evidence: 'The Shipbuilder 1911, Plates VII and VIII and Fig. 53', status: 'sister', ship: 'Olympic',
  note: 'Course, breadth and the joint measured. Relief valve inferred: usual practice',
  material: 'store/engine-enamel', options: {side: 'port', form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 6, budget: 7500}, far: {with: {form: 'far'}, at: 24, budget: 650}},
  draw: drawReceiverIp,
};
