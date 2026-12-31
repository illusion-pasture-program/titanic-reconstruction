// Welin double-acting davit, single, its arm toward +y: one end of a group of
// boats. The other end has davit-welin-left; between two boats stands
// davit-welin-twin. Sizes and evidence: crew/props/davit-welin.md.
import {draw, drive, joints, common} from './_davit-welin.mjs';

const works = drive('single');
export default {
  ...common, name: 'davit-welin', label: 'Welin double-acting quadrant davit',
  budget: 9000, works, joints: joints('single'),
  photos: [
    {file: 'other/gaps-working/davit/welin_fig1.jpg', crop: [310, 70, 580, 445], note: 'The maker\'s drawing, 1910', light: 'day'},
    {file: 'other/gaps-working/davit/welin_fig2.jpg', crop: [0, 0, 150, 364], note: 'The davits from inboard', light: 'day'}],
  draw: (g, p) => draw(g, p, 'single', works),
};
