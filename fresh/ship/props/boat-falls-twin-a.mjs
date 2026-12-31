// Falls of a 30 ft lifeboat on arm a of a twin davit (davit-welin-twin, local
// +y). Set down with the place and turn of that davit.
import {object} from './_boat-falls.mjs';
const RAU = 'found/stairs/rau-olympic-boat-deck.jpg';
export default {
  ...object('boat-falls-twin-a', 'Boat falls: two treble blocks and 4 inch manila', {set: 'twin', hand: 1}),
  photos: [
    {file: RAU, crop: [3480, 1300, 3800, 1960], note: 'Olympic, June 1911: blocks and hauling parts', light: 'day',
      // Not picked by hand: seen through the camera fitted to the davits of this
      // plate, moved with the block, for his arm leans 9 degrees in and ours 9 out.
      points: [[-.7275, .957, 4.2206, 3690.7, 1365.8], [-.7275, 1.057, 3.8356, 3699.9, 1460.1], [-.7275, 1.057, 4.0136, 3699.6, 1414], [-.7275, 1.057, 3.6576, 3700.3, 1506.3], [-.5845, 1.057, 3.8356, 3659.9, 1458.7], [-.8705, 1.057, 3.8356, 3740.1, 1461.5], [-.7275, .857, 3.8356, 3682.9, 1468.6], [-.5475, .897, 2.6206, 3638, 1779.7], [-.9075, 1.017, 2.6206, 3749.9, 1782.3], [1.08, .455, 1.22, 3166.6, 2120.8]]},
    {file: RAU, crop: [3380, 2050, 3680, 2480], note: 'The same: two ropes over each lead sheave', light: 'day'},
    {file: 'evidence/video-every-picture/sources/st0393__commons.jpg', crop: [1050, 220, 1280, 480], note: 'Titanic, 11 April 1912: the spare rope', light: 'day'}],
};
