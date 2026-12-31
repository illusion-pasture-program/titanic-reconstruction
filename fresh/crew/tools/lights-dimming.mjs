// How a filament of 1911 looks as the voltage falls: node fresh/crew/tools/lights-dimming.mjs
// Prints the table for `damage` and the colours of the model's lamps as temperatures.
// Rated colour temperatures: Holladay 1928, table 5 (tantalum 2 W per candle 2260 K, carbon 4 W per candle 2080 K).
// Candle power against voltage: 4th power for tantalum, 6th for carbon (Britannica 1911, incandescent lamps).
// Between them: a grey filament, so its light and its colour follow one temperature. That step is inferred.
import {pathToFileURL} from 'node:url';

const g = (x, m, a, b) => Math.exp(-.5 * ((x - m) / (x < m ? a : b)) ** 2);
// Wyman, Sloan and Shirley's fit to the CIE 1931 observer.
const cie = l => [1.056 * g(l, 599.8, 37.9, 31) + .362 * g(l, 442, 16, 26.7) - .065 * g(l, 501.1, 20.4, 26.2), .821 * g(l, 568.8, 46.9, 40.5) + .286 * g(l, 530.9, 16.3, 31.1), 1.217 * g(l, 437, 11.8, 36) + .681 * g(l, 459, 26, 13.8)];
const xyz = T => { const s = [0, 0, 0]; for (let l = 380; l <= 780; l += 5) { const p = 1e13 / l ** 5 / (Math.exp(1.4388e7 / (l * T)) - 1); cie(l).forEach((c, i) => { s[i] += c * p; }); } return s; };
const rgb = ([X, Y, Z]) => [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z];
const unit = c => { const m = Math.max(...c); return c.map(v => +Math.max(0, v / m).toFixed(3)); };
export const colour = T => unit(rgb(xyz(T)));
const Y = T => xyz(T)[1], solve = f => { let a = 700, b = 9000; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; f(m) ? b = m : a = m; } return a; };
export function dim(volts, {T, k}) { const light = volts ** k, t = solve(m => Y(m) >= light * Y(T)), full = rgb(xyz(T)); return {times: rgb(xyz(t)).map((v, i) => +Math.max(0, v / full[i]).toPrecision(2)),volts, light: +light.toPrecision(2), kelvin: Math.round(t / 10) * 10, rgb: colour(t)}; }
export const TANTALUM = {T: 2260, k: 4}, CARBON = {T: 2080, k: 6};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [name, l] of Object.entries({TANTALUM, CARBON})) { console.log(name); for (const v of [1, .95, .9, .85, .8, .7, .6, .5, .4, .3, .2]) { const d = dim(v, l); console.log(v.toFixed(2), String(d.light).padEnd(9), d.kelvin, d.rgb.join(' '), '  multiply the colour by', d.times.join(' ')); } }
  console.log('MODEL COLOURS, by green over red');
  for (const [n, c] of Object.entries({cabins: [1, .72, .42], dining: [1, .8, .56], stairs: [1, .8, .57], galley: [1, .8, .54], third: [1, .77, .49], lanterns: [1, .68, .38], machinery: [.14, .11, .07]})) console.log(n, Math.round(solve(T => { const q = colour(T); return q[1] / q[0] >= c[1] / c[0]; })), 'K');
}
