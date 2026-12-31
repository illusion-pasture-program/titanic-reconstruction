// The emergency cutter, boats 1 and 2: the 30 ft boat's pattern on her own
// lines, uncovered, for she hung swung out and ready. Sizes, sources and what is
// inferred: crew/props/lifeboat.md. How it is drawn: _lifeboat-build.mjs.
import {build} from './_lifeboat-build.mjs';

const {def, SEATS, RING} = build('lifeboat-cutter', {
  label: 'Emergency cutter, 25 ft 2 in, wood, boats 1 and 2',
  evidence: 'British report 1912 (25 ft 2 in by 7 ft 2 in by 3 ft, 322.1 cubic feet, 40 persons); Titanic: Stuart, boat 1 in her davits; st0386, boat 1 swung out, 11 April 1912; st0391, seen from below, 11 April 1912. Build as the 30 ft boat, from her pictures',
  status: 'inferred',
  note: 'Sizes are the report’s. Uncovered, her sheer and her fall close to the end of the gunwale: Stuart and st0386. What stands within, strakes, thwarts, benches and gear are carried over from the 30 ft boat to her own lines; no picture shows them.',
  budget: 18000,
  forms: {near: {with: {form: 'near'}, at: 2, budget: 31400}, far: {with: {form: 'far'}, at: 40, budget: 1420}},
  look: [2.4, 1.0, 1.0],
  photos: [
    {file: 'evidence/video-every-picture/sources/st0391__commons.jpg', crop: [0, 440, 330, 1019], note: 'Titanic, 11 April 1912: an emergency cutter swung out, from below', light: 'day'}],
});
def.options = {...def.options, cover: false};
export {SEATS, RING};
export default def;
