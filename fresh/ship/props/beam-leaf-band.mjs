// Carved band of leaves on the edges of the wells, the beams and the rings of the
// domes. One whole repeat: ring of roses, fan of leaves, bell, fan, ring. Both
// ends lie in the middle of a ring and have no wall, so pieces join.
//
// Cut by beam-leaf-band.py from height and normal maps of a surviving length;
// the drawn sheet holds what 500 triangles leave out. What is seen and what is
// inferred: crew/props/beam-leaf-band.md.
import {fileURLToPath} from 'node:url';
import {PIECE, evidence, note, formOf, drawBand} from './_leafband.mjs';

const FORM = formOf('beam-leaf-band');

export default {
  name: 'beam-leaf-band', label: 'Carved oak band of acanthus, bell and roses',
  evidence, note, status: 'sister', ship: 'Olympic',
  mount: 'wall', budget: 500, wear: 1, material: 'store/oak-carved',
  options: {width: .35, height: .10, fine: true},
  look: [.01, 0, 0],
  photos: [
    // Straightened to one repeat, so ours is seen from straight in front. Black: not on the photograph.
    {file: fileURLToPath(new URL('beam-leaf-band/whole.jpg', import.meta.url)), note: 'The same, straightened', light: 'lamp', eye: [3, 0, 0], target: [0, 0, 0], fov: 1.91},
    {file: PIECE, crop: [0, 570, 1500, 995], note: 'A surviving length', light: 'lamp'},
    {file: 'found/survivors/stair_moulding_12in.jpg', crop: [70, 490, 1890, 1030], note: 'Another, before cleaning', light: 'day'},
    {file: 'found/survivors/stair_moulding_12in_section.jpg', note: 'Its sawn end: the hollow', light: 'day'}],
  forms: {far: {at: 4, with: {fine: false}, budget: 140}},
  draw: (g, p) => drawBand(g, p, FORM),
};
