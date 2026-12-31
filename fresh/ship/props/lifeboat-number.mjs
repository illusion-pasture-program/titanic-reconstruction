// The number of a boat, painted at both ends of both sides. Set it down with
// exactly the place, turn and trim of its boat, so that all boats share one hull.
// Evidence: crew/props/lifeboat.md.
import {build} from './_lifeboat-build.mjs';
import {BOATS, RAD} from './_lifeboat.mjs';
import {place} from '../core.mjs';
import {works} from '../works.mjs';

const made = Object.fromEntries(Object.keys(BOATS).map(k => [k, build(k, {})]));
export default {
  name: 'lifeboat-number', label: 'Number of a lifeboat, painted on her planks',
  evidence: 'Inquiries: the boats were known by their numbers. New York, 18 April 1912: small dark marks at both ends of her side',
  status: 'inferred',
  note: 'That the boats were numbered is testimony. Height of the figures, their form and their place under the lifelines are inferred. It lies on the planks and has nothing of its own behind it.',
  mount: 'floor', budget: 24, wear: 2, material: 'store/gloss-white~1',
  options: {form: 'plain', boat: 'lifeboat', number: 3, trim: 0},
  forms: {},
  look: [2.9, 1.0, 1.25],
  photos: [{file: 'found/lifeboat/carpathia-boats-new-york.jpg', crop: [1320, 650, 2070, 880], note: 'Titanic’s boat, New York, 18 April 1912', light: 'day'}],
  works: works({parts: {hull: {slide: [0, 0, 1]}}, driver: {part: 'hull', unit: 'metres', from: 0, to: .1, rest: 0, secs: 2, by: 'with its boat: launch.mjs'}}),
  draw(g, p) { const {number, FORM} = made[p.with.boat]; g.at(place(0, 0, 0, 0, {tilt: -p.with.trim * RAD}), () => p.move('hull', () => number(g, p, FORM.plain, p.with.number))); },
};
