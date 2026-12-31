// Carved frieze at the head of the walls of the boat-deck hall: the design of
// beam-leaf-band, larger. One whole repeat, both ends in the middle of a ring of
// roses and without a wall, so pieces join.
//
// Cut by hall-frieze.py from the same maps. What is seen and what is inferred:
// crew/props/hall-frieze.md.
import {PIECE, evidence, note, formOf, drawBand} from './_leafband.mjs';

const FORM = formOf('hall-frieze');

export default {
  name: 'hall-frieze', label: 'Carved oak frieze of acanthus, bell and roses',
  evidence, note: note + ' That the frieze is this design, larger, is read from Rau, where its leaves and bells can be told but not counted cut by cut.', status: 'sister', ship: 'Olympic',
  mount: 'wall', budget: 700, wear: 1, material: 'store/oak-carved',
  options: {width: .45, height: .13, fine: true},
  look: [.012, 0, 0],
  photos: [
    {file: 'found/stairs/rau-grand-staircase-olympic-1911.jpg', crop: [760, 420, 1570, 690], note: 'In its place, Olympic 1911', light: 'day'},
    {file: 'found/survivors/stair_frieze_stripped.jpg', note: 'A surviving length, stripped and varnished', light: 'lamp'},
    {file: PIECE, crop: [0, 570, 1500, 995], note: 'The length the maps were made of', light: 'lamp'}],
  forms: {far: {at: 4, with: {fine: false}, budget: 140}},
  draw: (g, p) => drawBand(g, p, FORM),
};
