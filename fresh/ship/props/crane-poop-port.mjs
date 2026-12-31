// Electric crane of 2 1/2 tons, port side of the poop. The same machine as
// crane-poop-starboard, not a mirror of it; its jib lies a little lower at sea.
import {place} from '../core.mjs';
import {SIZES, draw, drive, common, pedestal} from './_deck-crane.mjs';

const q = SIZES.poopPort, works = drive(q), D = 1.958;
export default {
  ...common, name: 'crane-poop-port', label: 'Electric deck crane, 2½ tons', budget: 12000, works,
  photos: [{file: 'evidence/video-every-picture/sources/st0402__commons.jpg', crop: [1230, 120, 1560, 560], note: 'Titanic, 11 April 1912, port poop crane', light: 'day'}],
  draw(g, p) { draw(g, p, q, works); if (p.with.pedestal) g.at(place(0, 0, -D), () => pedestal(g, {r: 1.76, high: D, ladder: 16, door: -95, port: 72, small: -36 + 22, laps: 51})); },
};
