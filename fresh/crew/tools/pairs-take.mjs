// Takes the cameras that `decks` and `shell` solved into crew/compare.json.
//   node fresh/crew/tools/pairs-take.mjs
// A pair already in the list is left as it is. The shell's cameras are nine numbers
// (tools/shell-cam.py: eye, turn, tilt, roll, log of the focal length and the middle
// of the lens as shares of the width); here they become the form of compare.json.
import {readFileSync, writeFileSync} from 'node:fs';

const at = p => new URL('../' + p, import.meta.url), read = p => JSON.parse(readFileSync(at(p), 'utf8')), list = read('compare.json'), {cameras} = read('runs/shell.json');
const TITLE = {
  H1560: ['shell-bow', 'Port bow on the slip', 'Titanic', 1], H1559: ['shell-quarter', 'Port quarter', 'Titanic', 0], H1569: ['shell-port', 'Port side, whole', 'Titanic', 1],
  st0406: ['shell-side', 'Starboard side by the gangway doors', 'Titanic', 0], H1501: ['shell-olympic-star', 'Doubled band in dock, starboard', 'Olympic', 0], H1502: ['shell-olympic-port', 'Doubled band in dock, port', 'Olympic', 0],
};
export function camera([ex, ey, ez, a, b, r, f, u, v], [W, H]) {
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], F = [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
  let x = cross(F, [0, 0, 1]); const l = Math.hypot(...x); x = x.map(c => c / l); const y = cross(x, F), up = y.map((c, i) => c * Math.cos(r) - x[i] * Math.sin(r));
  return {eye: [ex, ey, ez], forward: F, up, focal: Math.exp(f) * W, size: [W * (1 + 2 * u), H + 2 * v * W], crop: [0, 0, W, H]};
}
const more = [...read('runs/decks-pairs.json').pairs, ...Object.entries(TITLE).map(([k, [id, title, ship, dry]]) => ({id, title, ship, credit: `${k}, 1911 to 1912`, differs: ['read for the plates; our ship is finished and painted, hers may not be'], file: cameras[k].file, ...(dry ? {dry: true} : {}), camera: camera(cameras[k].camera, cameras[k].size)}))];
for (const p of more) if (!list.pairs.some(q => q.id === p.id)) { list.pairs.push(p); console.log('added', p.id); }
writeFileSync(at('compare.json'), JSON.stringify(list, null, 1) + '\n');
