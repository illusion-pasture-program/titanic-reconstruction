// The white balance of each mood: which colour must its lamp (or day) light be
// multiplied by, so that a neutral card at L 72 comes out as the whites of the
// film? Of the film's green only a half is taken: walls in its rooms are painted,
// a card is not. Prints values for moods.ts; changes nothing by itself.
//
//   node fresh/crew/look/balance.mjs
import {readFileSync} from 'node:fs';
import {moodOf, moodFrom} from '../../app/moods.ts';
import {LAMP, SKY, SUN, agx, printed, cie, TARGETS} from './card.mjs';

const film = JSON.parse(readFileSync(new URL('film.json', import.meta.url), 'utf8')).scenes;
for (const [name, by, hour, scene] of TARGETS) {
  const m = moodFrom(moodOf(name, hour)), key = by === 'lamp' ? 'lamp' : 'day', w = Array.isArray(scene) ? scene : film[scene].all.whites.lab.slice(1), aim = Array.isArray(scene) ? w : [w[0] / 2, w[1]];
  const base = by === 'lamp' ? LAMP : SKY.map((v, i) => v * .75 + SUN[i] * .25 * m.sun * m.ray[i]), k = [1, 1, 1], lum = v => v[0] * .2126 + v[1] * .7152 + v[2] * .0722;
  const see = () => { let a = -14, b = 9, o; for (let i = 0; i < 36; i++) { const e = (a + b) / 2; o = cie(printed(agx(base.map((v, j) => v * k[j] * 2 ** e)), m)); if (o[0] < 72) a = e; else b = e; } return o; };
  let o; for (let i = 0; i < 400; i++) { o = see(); k[0] *= Math.exp((aim[0] - o[1]) * .012); k[2] *= Math.exp((o[2] - aim[1]) * .012); }
  const s = lum(base.map((v, i) => v * m[key][i])) / lum(base.map((v, i) => v * k[i]));
  console.log(name.padEnd(11), key, String(hour).padEnd(5), 'aim', aim.map(v => v.toFixed(1)).join(','), 'got', o.slice(1).map(v => v.toFixed(1)).join(','), '  ', key + ': [' + k.map(v => +(v * s).toFixed(3)).join(', ') + ']', ' was', m[key].join(', '));
}
