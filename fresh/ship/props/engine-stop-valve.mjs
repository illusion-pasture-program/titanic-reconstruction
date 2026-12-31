// Main stop valve of one engine on its separator, with the joint that lets the steam pipe grow
// and the shafts to its wheel. Drawing and sources: ship/engine/steam.mjs; page: crew/props/engine-steam.md.
import {drawStopValve} from '../engine/steam.mjs';

export default {
  name: 'engine-stop-valve', label: 'Main stop valve and separator of an engine', mount: 'floor', budget: 7200,
  evidence: 'The Shipbuilder 1911, Plates VI, VII and VIII; p. 240: stop valves 21 1/2 in, each with a separator, worked from the starting platform', status: 'sister', ship: 'Olympic',
  note: 'Outline, heights, mouths and the joint with a gland measured. Yoke, bevel wheels, shafts, wheel and its place on the platform inferred',
  material: 'store/engine-enamel', options: {side: 'port', form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 6, budget: 19000}, far: {with: {form: 'far'}, at: 24, budget: 3100}},
  draw: drawStopValve,
};
