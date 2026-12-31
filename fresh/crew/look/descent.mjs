// Down the grand staircase from the boat deck to D in even steps, one strip of
// pictures. A jump of mood on the way would be seen, and is measured.
//
//   node fresh/crew/look/descent.mjs [--pack fresh-stairs] [--steps 12] [--day .12]
//
// Strip: fresh/out/stage3/look-descent.jpg
import {execFileSync} from 'node:child_process';
import {pathToFileURL, fileURLToPath} from 'node:url';

// Height of the eye on each deck; between them half a flight to the landing by
// the clock, and a flight down the middle.
const EYES = [30, 27.1, 24.36, 21.6, 18.45];
export function way(n) {
  const pts = []; EYES.forEach((z, i) => { pts.push([156.8, -3.4, z]); if (i + 1 < EYES.length) { const half = (z + EYES[i + 1]) / 2 - .3; pts.push([162.2, -3.4, half], [162.2, 0, half], [157.2, 0, EYES[i + 1]]); } });
  const long = [0]; for (let i = 1; i < pts.length; i++) long.push(long[i - 1] + Math.hypot(...pts[i].map((v, k) => v - pts[i - 1][k])));
  return Array.from({length: n}, (_, j) => { const s = long.at(-1) * j / (n - 1); let i = 1; while (i < long.length - 1 && long[i] < s) i++; const k = (s - long[i - 1]) / (long[i] - long[i - 1]); return pts[i].map((v, a) => pts[i - 1][a] + (v - pts[i - 1][a]) * k); });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const {page} = await import('./page.mjs'), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
  const pack = arg('pack', 'fresh-stairs'), n = +arg('steps', 12), day = +arg('day', .12), b = await page(`http://localhost:5229/fresh.html?pack=${pack}`), names = [];
  try {
    for (const [i, e] of way(n).entries()) {
      // Eyes on what is ahead: up the hall to the clock, or aft once the wall is near.
      const aft = e[0] > 160, v = {name: 'descent ' + i, eye: e, target: [aft ? e[0] - 8 : e[0] + 8, e[1] * (aft ? .3 : .2), e[2] - (aft ? 1.6 : .4)], fov: 62, day}, as = `look-descent-${String(i).padStart(2, '0')}`;
      names.push(as + '.png'); console.log(i, e.map(v => v.toFixed(2)).join(), await b.run(`fresh.r.moods.place(${JSON.stringify(e)}) + ' ' + fresh.r.moods.well(${JSON.stringify(e)}).toFixed(2)`), (await b.run(`fresh.shot(${JSON.stringify(v)}, 960, 600, 2, '${as}', {grade: 1})`)).replace(/saved \S+/, ''));
    }
  } finally { if (b.logs.length) console.log([...new Set(b.logs)].slice(0, 3).join('\n')); await b.close(); }
  console.log(execFileSync('python', [fileURLToPath(new URL('descent.py', import.meta.url)), ...names], {encoding: 'utf8'}));
}
