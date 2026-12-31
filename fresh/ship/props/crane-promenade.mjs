// Electric crane of 1 1/2 tons, after end of A deck (hatches No. 4). The head of
// its jib is the foreground of st0402.
import {SIZES, draw, drive, common} from './_deck-crane.mjs';

const q = SIZES.promenade, works = drive(q);
export default {
  ...common, name: 'crane-promenade', label: 'Electric deck crane, 1½ tons', status: 'inferred', budget: 12000, works,
  note: 'Column and works as on the larger cranes: no picture shows them near. The flat bar on a pin near the head is in the photograph; its use is not known.',
  photos: [{file: 'evidence/video-every-picture/sources/st0402__commons.jpg', crop: [0, 780, 960, 1348], note: 'Titanic, 11 April 1912, head of the starboard jib', light: 'day'}],
  draw: (g, p) => draw(g, p, q, works),
};
