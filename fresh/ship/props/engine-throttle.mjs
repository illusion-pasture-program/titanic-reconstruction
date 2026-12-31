// Throttle valve on the high-pressure cylinder, with the elbow under it and its Brown engine.
// Drawing and sources: ship/engine/steam.mjs; page: crew/props/engine-steam.md.
import {drawThrottle} from '../engine/steam.mjs';

export default {
  name: 'engine-throttle', label: 'Throttle valve of an engine', mount: 'ceiling', budget: 3500,
  evidence: 'The Shipbuilder 1911, Plates VII and VIII; p. 241: a Brown engine works the throttle', status: 'sister', ship: 'Olympic',
  note: 'Body, flanges, elbow and neck measured. Spindle, lever and the form of the Brown engine inferred',
  material: 'store/engine-enamel', options: {side: 'port', form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 6, budget: 11000}, far: {with: {form: 'far'}, at: 24, budget: 1250}},
  draw: drawThrottle,
};
