// Electric crane of 2 1/2 tons, starboard side of the poop (hatch No. 6), as it
// lay at sea. Sizes and evidence: crew/props/crane-poop-starboard.md. With
// `pedestal` its drum is drawn as well, for the bench.
import {place} from '../core.mjs';
import {SIZES, draw, drive, common, pedestal} from './_deck-crane.mjs';

const q = SIZES.poopStarboard, works = drive(q), D = 1.958;
export default {
  ...common, name: 'crane-poop-starboard', label: 'Electric deck crane, 2½ tons',
  note: 'Outside from photographs. Motors, wheels and barrel in the drum are inferred so that they give the speeds of the text.',
  budget: 12000, works,
  photos: [
    // Points about the turning plate: silhouette of the drum, column, pins.
    {file: 'evidence/magazine/figures/p0307_fig_129.jpg', note: 'Olympic, poop: Shipbuilder 1911, Fig. 129', light: 'day', eye: [15.38, -9.29, 1.70], target: [5, -.75, 2.1], fov: 34},
    {file: 'evidence/video-every-picture/sources/st0402__commons.jpg', crop: [330, 120, 620, 560], note: 'Titanic, 11 April 1912, starboard poop crane', light: 'day'},
    {file: 'evidence/video-every-picture/sources/st0402__commons.jpg', crop: [1230, 120, 1560, 560], note: 'Titanic, port poop crane: the driver\'s side', light: 'day'}],
  draw(g, p) {
    draw(g, p, q, works);
    if (p.with.pedestal) g.at(place(0, 0, -D), () => pedestal(g, {r: 1.76, high: D, ladder: -40, door: 95, port: -99, laps: -118}));
  },
};
