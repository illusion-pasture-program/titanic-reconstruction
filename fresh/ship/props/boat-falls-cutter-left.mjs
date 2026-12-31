// Falls of a cutter, boats 1 and 2, on a single davit whose arm stands toward
// local -y. Set down with the place and turn of that davit.
import {object} from './_boat-falls.mjs';
export default object('boat-falls-cutter-left', 'Falls of an emergency cutter: two double blocks', {set: 'single', hand: -1, boat: 'cutter'});
