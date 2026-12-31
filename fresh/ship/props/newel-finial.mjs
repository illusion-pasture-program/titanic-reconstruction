// The finial on the newels of the grand staircase: a pineapple in a leafy urn
// on a foot of four scrolls, carved of one block of oak, and the moulded square
// plinth it stands on. Evidence and sizes: crew/props/newel-finial.md.
//
// The carving is in _newel-finial.mjs. It is worked out once, into
// _newel-finial.json, by  node fresh/ship/props/_carve.mjs make newel-finial
import {readFileSync} from 'node:fs';
import {lay} from './_carve.mjs';

const FORMS = JSON.parse(readFileSync(new URL('./_newel-finial.json', import.meta.url), 'utf8'));
// Metres. The block is drawn 341 high; 345 lies between the two ways its size
// is known. PLINTH is the height of the board under it.
const K = 1.012e-3, PLINTH = .026;
const at = (x, y, z) => [x * K, y * K, z * K + PLINTH];

export default {
  name: 'newel-finial', label: 'Newel finial of the grand staircase: pineapple in a leafy urn',
  evidence: 'Rau, Olympic 1911: Library of Congress masters 13235 (forward stair, A deck) and 8468 (boat deck); originals of the Olympic at Alnwick, photographs by C. Sweetingham (titanicclock.com, Casting the pineapple); one cast from an original 14.75 in high with its plinth',
  status: 'sister', ship: 'Olympic',
  note: 'Form measured from the two plates of 1911 and seven pictures of the originals together. Eight scales round in rows that cross alike to both hands; four lower leaves on the faces, four upper on the corners. Backs and undersides that no picture shows are carried round from the sides that are seen.',
  mount: 'table', budget: 7000, wear: 1,
  material: 'store/oak-carved',
  options: {detail: 'full'},                    // full, near or far
  forms: {near: {at: 1, with: {detail: 'near'}, budget: 30000}, far: {at: 3.2, with: {detail: 'far'}, budget: 1500}},
  look: [0, 0, .19],
  as: ['stairs/finial'],
  photos: [
    {file: 'found/balustrade-bay/rau-grand-stairway-second-landing-loc-master-13235.tif', crop: [10770, 5560, 11680, 6640], note: 'Olympic 1911, Rau: foot of the forward stair, A deck', light: 'day', shift: true,
      points: [[[84, -58, 28.3], 433, 1285], [[84, 58, 28.3], 875, 1293], [[45, -31, 99], 533, 1038], [[45, 31, 99], 768, 1040], [[77, 0, 24], 655, 1312], [[78.5, -78.5, 0], 357, 1383], [[78.5, 78.5, 0], 967, 1385], [[0, 0, 341], 650, 185], [[0, -109, 198.5], 240, 690], [[0, 109, 198.5], 1070, 690], [[104.3, -104.3, -25.7], 253, 1472], [[104.3, 104.3, -25.7], 1078, 1480]].map(([p, x, y]) => [...at(...p), 10750 + x / 1.5, 5550 + y / 1.5])},
    {file: 'found/balustrade-bay/rau-main-stairway-loc-master-8468.tif', crop: [4210, 3920, 4800, 4720], note: 'Olympic 1911, Rau: boat deck, corner of the well', light: 'day'},
    {file: 'found/newel-finial/tc_compared.jpg', crop: [150, 80, 1450, 1900], note: 'Cast from an original', light: 'lamp'},
    {file: 'found/newel-finial/tc_removal7.jpg', crop: [2450, 1800, 3800, 3400], note: 'An original at Alnwick, worn and darkened', light: 'lamp'}],

  draw(g, p) {
    const f = p.with.detail; if (!FORMS[f]) throw Error(`no form ${f}`);
    lay(g, p, FORMS[f], {scale: K, up: PLINTH});
    // The plinth: a cove between two fillets, mitred at the corners, its grain
    // lying along each side.
    const H = 87, far = f === 'far', cove = far ? [[0, 5]] : Array.from({length: f === 'near' ? 9 : 5}, (_, i, n = f === 'near' ? 8 : 4) => { const a = i / n * Math.PI / 2; return [16.6 - 16.6 * Math.sin(a), 6.4 + 14.4 * (1 - Math.cos(a))]; });
    const side = [[18.6, 0], [18.6, 5.4], ...(far ? [] : [[18.0, 6.2], [16.6, 6.4]]), ...cove.slice(far ? 1 : 0), ...(far ? [[0, 21]] : []), [0, 25.2], ...(far ? [] : [[-.8, 26]]), [-26, 26]].map(v => v.map(x => x / 1000)), h = H / 1000;
    g.mat('store/oak'); g.mould(side, [[h, -h, 0], [h, h, 0], [-h, h, 0], [-h, -h, 0]], {closed: true, step: far ? 1 : .08});
  },
};
