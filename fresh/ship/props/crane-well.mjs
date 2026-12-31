// Electric crane of 2 1/2 tons at the fore end of the after well deck (hatch
// No. 5), jib down on its trestle. One object for both sides: st0402, st0257.
import {SIZES, draw, drive, common} from './_deck-crane.mjs';

const q = SIZES.well, works = drive(q);
export default {
  ...common, name: 'crane-well', label: 'Electric deck crane, 2½ tons', status: 'inferred', budget: 12000, works,
  photos: [{file: 'evidence/video-every-picture/sources/st0402__commons.jpg', crop: [260, 660, 1060, 1000], note: 'Titanic, 11 April 1912, starboard crane of the after well', light: 'day'}],
  draw: (g, p) => draw(g, p, q, works),
};
