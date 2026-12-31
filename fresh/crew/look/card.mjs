// A neutral card in the light of every mood: what colour does it come out? The
// last pass of post.wgsl is worked out here on the processor (tone curve and
// print), so that a test can hold it without a graphics card.
//
//   node fresh/crew/look/card.mjs            the table, beside the whites of the film
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {moodNames, moodOf, moodFrom} from '../../app/moods.ts';

export const LAMP = [1, .72, .42], SKY = [.36, .43, .52], SUN = [1.02, .93, .8]; // a common lamp of the ship; soft and hard light of its day
// Each mood, its light, the hour and the scene of the film whose whites it is
// held to (or a, b where no such white is in the film: these are ours).
export const TARGETS = [
  ['outside', 'day', 1, 'boat-day'], ['outside', 'day', .12, 'dusk'], ['outside', 'lamp', .004, 'boat-night'],
  ['stairs', 'lamp', .004, [1, 10]], ['stairs', 'lamp', 1, [1, 10]], ['stairs', 'day', 1, [2, 2]], /* no green on white here, by the lead's word; by day the dome's glass and the oak bring yellow and green themselves, so the bare card is pinker than the ceiling */ ['suite', 'lamp', .004, [.5, 20]], ['suite', 'day', 1, 'suite-day'],
  ['second', 'lamp', .004, 'first-passage'], ['second', 'day', 1, [-2, 8]], ['passage', 'lamp', .004, [-5, 10]] /* its walls get red from the carpet */,
  ['saloon', 'lamp', .004, 'saloon'], ['saloon', 'day', 1, 'saloon-day'], ['verandah', 'lamp', .004, [-2, 12]], ['verandah', 'day', 1, 'verandah'],
  ['gym', 'lamp', .004, 'gym'], ['gym', 'day', 1, [-.5, 8]] /* its walls and floor of wood add the rest */, ['smoking', 'lamp', .004, 'smoking'], ['third', 'lamp', .004, [1, 24]],
  ['thirdCabin', 'lamp', .004, [-2, 6]], ['crew', 'lamp', .004, [-1.5, 3]], ['engines', 'lamp', .004, [-1, 8]], /* painted walls add their own yellow */ ['bridge', 'day', 1, [-3, 6]], ['hold', 'lamp', .004, 'hold'], ['boilers', 'lamp', .004, [5, 42]], /* one colour, the fire's; no white in the film */
];
const mul = (rows, v) => rows.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]), clamp = v => Math.max(0, Math.min(1, v)), smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export function agx(c) {
  let v = mul([[.842479062253094, .0784335999999992, .0792237451477643], [.0423282422610123, .878468636469772, .0791661274605434], [.0423756549057051, .0784336, .879142973793104]], c).map(x => clamp((Math.log2(Math.max(x, 1e-10)) + 12.47393) / 16.5));
  v = v.map(x => 15.5 * x ** 6 - 40.14 * x ** 5 + 31.96 * x ** 4 - 6.868 * x ** 3 + .4298 * x * x + .1191 * x - .00232);
  const l = v[0] * .2126 + v[1] * .7152 + v[2] * .0722; v = v.map(x => l + (Math.max(x, 0) ** 1.12 - l) * 1.28);
  return mul([[1.19687900512017, -.0980208811401368, -.0990297440797205], [-.0528968517574562, 1.15190312990417, -.0989611768448433], [-.0529716355144438, -.0980434501171241, 1.15107367264116]], v).map(clamp);
}
export function printed(c, m) {
  const p = m.pivot, s = m.slope, bent = x => m.black + (x < p ? p * (Math.max(x, 0) / p) ** s : 1 - (1 - p) * (Math.max(1 - x, 0) / (1 - p)) ** s) * (m.white - m.black), from = c;
  const y0 = Math.max(c[0] * .2126 + c[1] * .7152 + c[2] * .0722, 1e-4), warm = .75 * smooth(1.3, 2, c[0] / Math.max(c[2], 1e-4)) * smooth(2.2, 2.35, s); // brown wood on deck, #2038
  c = c.map(x => bent(x) * (1 - warm) + clamp(x * bent(y0) / y0) * warm).map(x => Math.max(x, 0) ** 2.2);
  const q = mul([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]], c).map(Math.cbrt);
  const lab = mul([[.2104542553, .793617785, -.0040720468], [1.9779984951, -2.428592205, .4505937099], [.0259040371, .7827717662, -.808675766]], q);
  const hi = smooth(.48, .8, lab[0]), lo = 1 - smooth(.16, .42, lab[0]), t = m.dark.map((v, i) => v * lo + m.light[i] * hi + m.mid[i] * (1 - lo - hi));
  // Colours turn, whites stay: see `turn` in moods.ts.
  const chroma = Math.hypot(lab[1], lab[2]), pure = lab[1] < 0 ? 0 : smooth(.13, .19, chroma) * (1 - smooth(.62, .95, lab[2] / Math.max(lab[1], 1e-4)));
  const w = m.turn * Math.PI / 180, strong = smooth(.03, .09, chroma) * (1 - pure) * w; let a = lab[1] * Math.cos(strong) - lab[2] * Math.sin(strong), b = lab[1] * Math.sin(strong) + lab[2] * Math.cos(strong);
  // Lit mahogany is held to the strength of the film's, #2146: see post.wgsl.
  const now = Math.hypot(a, b) * t[2], over = Math.max(now - .08, 0) * smooth(.0558, .0681, w) * (a < 1e-5 ? 0 : 1) * Math.max(1 - smooth(.85, 1.3, b / Math.max(a, 1e-4)), smooth(1.85, 2, from[0] / Math.max(from[1], 1e-3))) *(1 - smooth(3.2, 4.4, from[0] / Math.max(from[1], 1e-3)));
  const less = (over - .02 * (1 - Math.exp(-over / .02))) / Math.max(now, 1e-5), much = smooth(0, .3, less), h = .22 * much;
  [a, b] = [(a * Math.cos(h) - b * Math.sin(h)) * (1 - less), (a * Math.sin(h) + b * Math.cos(h)) * (1 - less)]; lab[0] *= 1 - .16 * much; const k = smooth(0, .22, lab[0]) / 300;
  const y = a * t[2] + t[0] * k, z = b * t[2] + t[1] * k, L = [lab[0] + .3963377774 * y + .2158037573 * z, lab[0] - .1055613458 * y - .0638541728 * z, lab[0] - .0894841775 * y - 1.291485548 * z].map(v => v ** 3);
  return mul([[4.0767416621, -3.3077115913, .2309699292], [-1.2684380046, 2.6097574011, -.3413193965], [-.0041960863, -.7034186147, 1.707614701]], L).map(v => clamp(v) ** (1 / 2.2));
}
export function cie(rgb) {
  const l = rgb.map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4), f = mul([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]], l).map((v, i) => v / [.95047, 1, 1.08883][i]).map(v => v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  return [116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])];
}
// The card where it comes out as light as asked for. `by`: lamp or day.
export function card(name, hour, by, want = 72) {
  const m = moodFrom(moodOf(name, hour)), light = by === 'lamp' ? LAMP.map((v, i) => v * m.lamp[i]) : SKY.map((v, i) => (v * .75 + SUN[i] * .25 * m.sun * m.ray[i]) * m.day[i]);
  let a = -14, b = 8, out; for (let i = 0; i < 40; i++) { const e = (a + b) / 2; out = cie(printed(agx(light.map(v => v * 2 ** e)), m)); if (out[0] < want) a = e; else b = e; }
  return out;
}
// Which of a mood's lights one meets, and at which hour.
export const LIGHTS = n => n === 'outside' ? [['day', 1], ['lamp', .004], ['day', .12]] : ['stairs', 'suite', 'second', 'saloon', 'verandah', 'gym', 'bridge'].includes(n) ? [['lamp', .004], ['day', 1]] : [['lamp', .004]];
// Scenes of the film to hold a mood's whites against.
export const SCENES = {outside: ['ship-day', 'boat-day', 'boat-night', 'dusk', 'ship-night'], stairs: ['stairs'], suite: ['suite-night', 'suite-day'], second: ['first-passage', 'third-cabin'], passage: ['first-passage'], saloon: ['saloon', 'saloon-day'], verandah: ['verandah'], gym: ['gym'], smoking: ['smoking'], third: ['third'], thirdCabin: ['third-cabin'], crew: ['crew'], boilers: ['boilers'], engines: ['engines'], bridge: ['bridge-night'], hold: ['hold']};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const film = JSON.parse(readFileSync(new URL('film.json', import.meta.url), 'utf8')).scenes, s = v => v.map(x => x.toFixed(0).padStart(3)).join(',');
  for (const n of moodNames) for (const [by, hour] of LIGHTS(n)) console.log(n.padEnd(11), by.padEnd(5), String(hour).padEnd(5), 'card at L 40', s(card(n, hour, by, 40).slice(1)), ' 60', s(card(n, hour, by, 60).slice(1)), ' 80', s(card(n, hour, by, 80).slice(1)), '  film whites', SCENES[n].map(k => k + ' ' + (film[k].all.whites ? s(film[k].all.whites.lab.slice(1)) : '-')).join('; '));
}
