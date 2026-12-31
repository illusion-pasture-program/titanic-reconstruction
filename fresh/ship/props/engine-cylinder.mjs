// One cylinder of a main engine with its valve chests: cyl 0 after LP, 1 IP, 2 HP, 3 forward LP.
// Measures, sources and drawing: ship/engine/cylinders.mjs; page: crew/props/engine-cylinders.md.
// It stands on the lowest point of its stuffing box, z 9.44 of the ship, shaft along x.
import {drawCylinder} from '../engine/cylinders.mjs';

export default {
  name: 'engine-cylinder', label: 'Cylinder of a main engine with its valve chests', mount: 'floor', budget: 13500,
  evidence: 'The Shipbuilder 1911, Figs. 52 to 55 and Plates VII and VIII', status: 'sister', ship: 'Olympic',
  note: 'Outline, heights, covers and flanges measured on the plates. Bottom, glands, webs, straps of the sheet and small valves inferred or after similar engines',
  material: 'store/planished-sheet', options: {side: 'port', cyl: 0, form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 9, budget: 42000}, far: {with: {form: 'far'}, at: 30, budget: 2500}},
  photos: [
    {file: '../cleanTitanic2/evidence/magazine/figures/p0245_fig_54.jpg', note: 'After LP cylinder of Olympic, casing, belt, feet, indicator gear. Its camera stood under the floor of the bench'},
    {file: '../cleanTitanic2/evidence/magazine/figures/p0246_fig_55.jpg', note: 'Port IP cylinder of Olympic on the crane. Its camera holds for --with cyl=1',
      points: [[2.881, 1.48, 3.42, 1652, 525], [2.881, 1.48, 2.71, 1652, 1040], [1.221, 1.48, 3.42, 2154, 905], [1.221, 1.48, 2.71, 2154, 1303], [2.881, 1.48, 1.17, 1712, 2084], [2.881, 1.48, .37, 1712, 2643], [1.221, 1.48, 1.17, 2186, 2095], [1.221, 1.48, .37, 2186, 2541], [2.596, 1.27, 1.87, 1689, 1654]]},
  ],
  draw: drawCylinder,
};
