// Electric crane of 2 1/2 tons at the after end of the fore well deck (hatch
// No. 3). In port on 10 April its jib stood topped up (st0343): pose main 1.
import {SIZES, draw, drive, common} from './_deck-crane.mjs';

const q = SIZES.fore, works = drive(q);
export default {
  ...common, name: 'crane-fore', label: 'Electric deck crane, 2½ tons', status: 'inferred', budget: 12000, works,
  photos: [{file: 'evidence/video-every-picture/sources/st0402__commons.jpg', crop: [260, 660, 1060, 1000], note: 'Titanic, 11 April 1912: the crane of the after well, of the same make', light: 'day'}],
  draw: (g, p) => draw(g, p, q, works),
};
