// Welin double-acting davit, single, its arm toward -y: the other hand of
// davit-welin. Its castings are a mirror image, its screw and gear are not, so
// it is an object of its own. Sizes and evidence: crew/props/davit-welin.md.
import {draw, drive, joints, common} from './_davit-welin.mjs';

const works = drive('left');
export default {
  ...common, name: 'davit-welin-left', label: 'Welin double-acting quadrant davit, left hand',
  budget: 9000, works, joints: joints('left'),
  photos: [{file: 'other/gaps-working/davit/welin_fig2.jpg', crop: [0, 0, 150, 364], note: 'The davits from inboard', light: 'day'}],
  draw: (g, p) => draw(g, p, 'left', works),
};
