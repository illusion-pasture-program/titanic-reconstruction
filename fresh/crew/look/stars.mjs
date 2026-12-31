// The sky over the ship on the night of 14 April 1912, written once to
// fresh/app/stars.json: every star down to magnitude 5.6 that rose there, and
// the planets, turned to the equinox of that night.
//
//   node fresh/crew/look/stars.mjs <starsoriginal.csv>
//
// The list is the Yale Bright Star Catalogue as RAh,RAm,RAs,DEg,DEm,DEs,Mag,Name
// (J2000), as shipped with the open planetarium of BangleApps.
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const D = Math.PI / 180, file = process.argv[2]; if (!file) { console.log('node fresh/crew/look/stars.mjs <starsoriginal.csv>'); process.exit(1); }
const jd = Date.UTC(1912, 3, 15, 2, 38) / 864e5 + 2440587.5, T = (jd - 2451545) / 36525;
// Precession from J2000, Lieske 1977.
const arc = v => v / 3600 * D, zeta = arc(2306.2181 * T + .30188 * T * T), z = arc(2306.2181 * T + 1.09468 * T * T), th = arc(2004.3109 * T - .42665 * T * T);
const turned = (ra, de) => { const A = Math.cos(de) * Math.sin(ra + zeta), B = Math.cos(th) * Math.cos(de) * Math.cos(ra + zeta) - Math.sin(th) * Math.sin(de), C = Math.sin(th) * Math.cos(de) * Math.cos(ra + zeta) + Math.cos(th) * Math.sin(de); return [Math.atan2(A, B) + z, Math.asin(C)]; };
// Colours of the brightest, warm 1 to blue 0; the rest are near white.
const HUE = {'AL BOO': .8, 'AL SCO': 1, 'AL ORI': 1, 'BE GEM': .75, 'AL TAU': .9, 'AL UMA': .75, 'BE UMI': .85, 'AL HYA': .85, 'GA DRA': .9, 'AL1 CEN': .6, 'GA LEO': .75, 'EP PEG': .85, 'AL LYR': .15, 'AL VIR': 0, 'AL LEO': .1, 'AL CMA': .15, 'BE ORI': 0, 'ET UMA': .05};
const out = [];
for (const line of readFileSync(file, 'utf8').split(/\r?\n/).slice(1)) {
  const c = line.split(','); if (c.length < 7 || !c[0].trim()) continue; const n = c.map(Number), mag = n[6]; if (!Number.isFinite(mag) || mag > 5.6) continue;
  const de = (Math.abs(n[3]) + n[4] / 60 + n[5] / 3600) * (c[3].trim().startsWith('-') ? -1 : 1), [ra, d] = turned((n[0] + n[1] / 60 + n[2] / 3600) * 15 * D, de * D);
  out.push([ra, d, mag, HUE[c[7]?.trim()] ?? .4]);
}
// Planets after Standish's elements for 1800 to 2050: a, e, I, L, long. of
// perihelion, node, and their changes in a century.
const EL = {earth: [1.00000261, .01671123, -.00001531, 100.46457166, 102.93768193, 0, .00000562, -.00004392, -.01294668, 35999.37244981, .32327364, 0], venus: [.72333566, .00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, .0000039, -.00004107, -.0007889, 58517.81538729, .00268329, -.27769418], mars: [1.52371034, .0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, .00001847, .00007882, -.00813131, 19140.30268499, .44441088, -.29257343], jupiter: [5.202887, .04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -.00011607, -.00013253, -.00183714, 3034.74612775, .21252668, .20469106], saturn: [9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -.0012506, -.00050991, .00193609, 1222.49362201, -.41897216, -.28867794]};
const at = n => { const e = EL[n], v = e.slice(0, 6).map((x, i) => x + e[6 + i] * T), [a, ec, I, L, w, O] = v, M = ((L - w) % 360) * D; let E = M; for (let i = 0; i < 20; i++) E -= (E - ec * Math.sin(E) - M) / (1 - ec * Math.cos(E));
  const x = a * (Math.cos(E) - ec), y = a * Math.sqrt(1 - ec * ec) * Math.sin(E), p = (w - O) * D, o = O * D, i = I * D, c = Math.cos, s = Math.sin;
  return [(c(p) * c(o) - s(p) * s(o) * c(i)) * x + (-s(p) * c(o) - c(p) * s(o) * c(i)) * y, (c(p) * s(o) + s(p) * c(o) * c(i)) * x + (-s(p) * s(o) + c(p) * c(o) * c(i)) * y, s(p) * s(i) * x + c(p) * s(i) * y]; };
const E = at('earth'), ob = 23.43928 * D, seen = {};
for (const [n, mag, hue] of [['venus', -3.9, .5], ['mars', 1.3, 1], ['jupiter', -2.4, .55], ['saturn', .3, .65]]) { const p = at(n).map((v, i) => v - E[i]), y = p[1] * Math.cos(ob) - p[2] * Math.sin(ob), q = p[1] * Math.sin(ob) + p[2] * Math.cos(ob); const [ra, d] = turned(Math.atan2(y, p[0]), Math.atan2(q, Math.hypot(p[0], y))); seen[n] = [ra, d]; out.push([ra, d, mag, hue]); }
// At 41.77 north nothing south of -48 ever rises.
const list = out.filter(s => s[1] > -49 * D).sort((a, b) => a[2] - b[2]);
const lst = (280.46061837 + 360.98564736629 * (jd - 2451545) - 50.23) * D, lat = 41.77 * D, high = ([ra, d]) => Math.asin(Math.sin(lat) * Math.sin(d) + Math.cos(lat) * Math.cos(d) * Math.cos(lst - ra)) / D;
for (const n in seen) console.log(n, 'stands', high(seen[n]).toFixed(1), 'degrees high at 11.40');
const file2 = fileURLToPath(new URL('../../app/stars.json', import.meta.url));
writeFileSync(file2, JSON.stringify({about: 'Stars to magnitude 5.6 and the planets, equinox of 15 April 1912: right ascension and declination in hundredths of a degree, magnitude in hundredths, warmth in tenths. Yale Bright Star Catalogue; written by crew/look/stars.mjs', stars: list.flatMap(([ra, d, m, h]) => [Math.round(((ra / D) % 360 + 360) % 360 * 100), Math.round(d / D * 100), Math.round(m * 100), Math.round(h * 10)])}));
console.log(list.length, 'stars,', list.filter(s => high(s) > 0).length, 'above the horizon');
