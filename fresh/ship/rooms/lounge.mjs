// First-class lounge, reading and writing room, and the two verandah cafés and
// palm courts, all on A deck. Each room has its own file beside this one.
import {roomOf} from '../plan.mjs';
import {kinds} from './lounge-furniture.mjs';
import {lounge, HIGH, LOW} from './lounge-saloon.mjs';
import {reading} from './lounge-reading.mjs';
import {palms} from './lounge-palm.mjs';

export const rooms = ['a-lounge', 'a-reading', 'a-palm-starboard', 'a-palm-port'];
const fz = (id, x) => roomOf(id).floor(x), group = 'Boat and A decks';
const look = (id, name, eye, target, fov) => ({name, group, eye: [eye[0], eye[1], fz(id, eye[0]) + (eye[2] ?? 1.6)], target: [target[0], target[1], fz(id, target[0]) + target[2]], fov});

export const views = {
  // Yaw and lens height were recovered from the plate. Its fitted place lies
  // 1.2 m further to port, where a post would now stand in the way.
  lounge: look('a-lounge', 'Lounge (Fig. 79)', [130.15, 2.62], [130.15 - 10 * Math.cos(1.162), 2.62 - 10 * Math.sin(1.162), 1.66], 54),
  'lounge-fire': look('a-lounge', 'Lounge, towards the fire', [123.2, 1.5], [132.5, -.6, 1.55], 58),
  'lounge-bay': look('a-lounge', 'Lounge bay', [120.2, 4.6], [121.6, 9.5, 1.5], 66),
  'lounge-reading': look('a-reading', 'Reading and writing room (Fig. 81)', [133.52, -2.27], [133.52 + 10 * Math.cos(1.005), -2.27 + 10 * Math.sin(1.005), 1.6], 62),
  'lounge-reading-fire': look('a-reading', 'Reading room, towards the fire', [140.4, 5.0], [133.2, 2.6, 1.4], 60),
  'lounge-palm': look('a-palm-port', 'Port verandah café (Fig. 85)', [57.6, 3.9, 1.35], [63.2, 10.0, 1.25], 52),
  'lounge-palm-starboard': look('a-palm-starboard', 'Starboard verandah café (st0284)', [59.6, -8.6, 1.5], [65.0, -4.2, 1.25], 52),
};
const box = (id, top, probe) => { const r = roomOf(id), b = r.box; return {lo: [b[0], b[1], r.z], hi: [b[2], b[3], r.z + top], probe: [...probe, r.z + 1.5]}; };
export const probes = {
  'lounge-saloon': box('a-lounge', HIGH, [125.4, 1.9]),
  'lounge-reading': box('a-reading', LOW, [136.2, 1.4]),
  'lounge-palm-starboard': box('a-palm-starboard', 2.796, [60.2, -6.4]),
  'lounge-palm-port': box('a-palm-port', 2.796, [60.2, 6.2]),
};

export default function build(s) {
  kinds(s);
  lounge(s);
  reading(s);
  palms(s);
}
