// Is a strip of drawn rivets as light as the plate it lies on? From far off a band of
// rivets is hardly darker than the plate beside it (H1501, H1502, st0406); a strip whose
// ground is darker stands out as a bar. This looks square and aslant at the doubled band,
// from 5, 20 and 80 m, in the sun and in the shade, and says for each view the mean
// light of the strips over that of the plate within .4 m of them, and how far single
// dots of a strip stray from its mean: heads that can be seen.
//
//   PACK=fresh-look-2 node fresh/crew/look/strips.mjs [--paint '{"rivetsBlack": {"rough": 0.448}}'] [--as name]
//
// `--paint` tries another paint without a build. Pictures: fresh/out/look-2/strips-<name>-*.png
// (the logarithm of the light).
import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {bare, painted, LOG} from '../plate.mjs';

const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const paint = JSON.parse(opt('paint', '{}')), as = opt('as', 'now'), pack = process.env.PACK ?? 'fresh-photos', dir = join(import.meta.dirname, '../../out/look-2'), W = 1200, H = 600;
mkdirSync(dir, {recursive: true});
const b = await bare(pack, console.log, painted(paint)), seen = [];
try {
  // X of the middle, on a length without straps; the band lies between 17 and 19.5.
  for (const [side, light] of [[1, 'port'], [-1, 'starboard']]) for (const far of [5, 20, 80]) for (const aslant of [0, 55]) {
    const x = 160, t = aslant * Math.PI / 180, to = [x, side * 14, 18.4], eye = [x + far * Math.sin(t), side * (14 + far * Math.cos(t)), 18.4], d = to.map((v, i) => v - eye[i]), l = Math.hypot(...d);
    const c = {eye, forward: d.map(v => v / l), up: [0, 0, 1], focal: far > 40 ? 2400 : 1200, size: [W, H], crop: [0, 0, W, H]}, name = `${light}-${far}-${aslant}`;
    const r = await b.draw({name, ...c}, W, H), dots = []; for (let j = 60; j < H - 60; j += 2) for (let i = 100; i < W - 100; i += 10) dots.push([i, j]);
    const what = await b.what(c, W, H, dots); writeFileSync(join(dir, `strips-${as}-${name}.png`), Buffer.from(r.png, 'base64'));
    seen.push({name, file: join(dir, `strips-${as}-${name}.png`), reach: Math.max(3, Math.round(.4 * c.focal / far / 2)), across: (W - 200) / 10, stuff: what.map(q => q[0] === 'rivetsBlack' ? 1 : q[0] === 'black' && /^hull\/(black|plates)/.test(q[1]) ? 2 : 0)});
  }
} finally { for (const t of [...new Set(b.logs)].filter(t => /GPU|rror/.test(t)).slice(0, 3)) console.log('page:', t.slice(0, 300)); await b.close(); }
writeFileSync(join(dir, `strips-${as}.json`), JSON.stringify({log: LOG, seen}));
process.stdout.write(execFileSync('python', [join(import.meta.dirname, 'strips.py'), join(dir, `strips-${as}.json`)], {encoding: 'utf8'})); process.exit(0);
