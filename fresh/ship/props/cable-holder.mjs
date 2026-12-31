// Cable holder of the windlass on its box on the forecastle. `first`: the angle of a snug, so that it
// stands in a link of the cable that cargo.mjs lays. Outline read off Rau's plate; page: crew/props/ground-tackle.md.
import {RAU, SB, HOLDER, HOLD, RATIO, RPM} from '../ground-tackle/numbers.mjs';
import {works} from '../works.mjs';
import {drawHolder} from '../ground-tackle/deck.mjs';

// At sea the cable is held by the stopper and the brake: the spindle can turn in the holder, the
// holder with the cable stands. `heave` takes it in gear, for the bench: the cable itself is not drawn moving.
const both = {spindle: {turn: [0, 0, 1], at: [0, 0, 0]}, holder: {turn: [0, 0, 1], at: [0, 0, HOLDER.chain]}}, touch = [['spindle', 'holder', 'clutch of the head', {at: [0, 0, HOLD.rimZ[1]], r: .6}], ['holder', 'frame', 'foot in the ring of the brake', {at: [0, 0, HOLD.box], r: .62}]];
const secs = RATIO.holder / RPM * 60, train = {
  heave: works({driver: {part: 'spindle', unit: 'turns', from: 0, to: 1, rest: 0, secs, by: 'the windlass engine, clutch in'}, parts: both, links: [{clutch: ['spindle', 'holder'], name: 'clutch of the head'}], touch}),
  rest: works({driver: {part: 'spindle', unit: 'turns', from: 0, to: 1, rest: 0, secs, by: 'the windlass engine, clutch out, the brake on'}, parts: {...both, holder: {...both.holder, still: 'held by its brake: the cable stands'}}, touch}),
};
export default {
  name: 'cable-holder', label: 'Cable holder', mount: 'floor', budget: 9000,
  evidence: `${RAU}; wreck 1985 (WHOI) for the eight-sided rim; ${SB}`, status: 'photograph', ship: 'Olympic',
  note: 'Box, eight-sided rim, dome and wheel with eight holes read through the camera, to about .03; brake and treadle under the arch are seen only in part. Use of the wheel as a clutch and shape of the snugs inferred',
  material: 'store/black-paint-cast', options: {side: 'port', first: 0, heave: false, form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 4, budget: 20000}, far: {with: {form: 'far'}, at: 26, budget: 1400}},
  works: ({heave}) => train[heave ? 'heave' : 'rest'], draw: drawHolder,
};
