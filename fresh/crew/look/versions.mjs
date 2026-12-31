// Versions of a mood beside the film, for the lead to choose from. Each version
// is laid over the mood while the page runs; moods.ts is not changed.
//
//   node fresh/crew/look/versions.mjs [suite|smoking]
//
// Pictures: fresh/out/stage3/look-versions-<mood>.jpg
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {page} from './page.mjs';

const at = f => fileURLToPath(new URL(f, import.meta.url)), pairs = JSON.parse(readFileSync(at('pairs.json'), 'utf8')).pairs, pair = n => pairs.find(p => p.name === n);
// `film`: near the film as it was accepted in round two. `read`: more light and
// a steeper curve, so that what is near a lamp comes up and corners stay black.
// `soft`: more light and the same curve, so that corners come up as well.
const SETS = {
  suite: {frame: 'cabin', places: [['fresh', pair('cabin')], ['fresh-first', 'first-b58-photo'], ['fresh-first', 'first-b58']], film: {key: .076, slope: 1.9, pivot: .4, edge: .38, halo: 1.1}, mid: {key: .0986, slope: 2.1, pivot: .41, edge: .42, halo: 1.2}, read: {key: .128, slope: 2.3, pivot: .42, edge: .46, halo: 1.3}},
  smoking: {frame: 'smoking', places: [['fresh', pair('smoking')], ['fresh', 'fire'], ['fresh', 'bay']], film: {}, read: {key: .148, slope: 2.15, pivot: .42, edge: .42, halo: 1}, soft: {key: .17, slope: 1.75}},
};
const only = process.argv[2]; let b;
for (const [mood, s] of Object.entries(SETS)) {
  if (only && only !== mood) continue; const rows = [];
  for (const [i, [pack, v]] of s.places.entries()) {
    const url = `http://localhost:5229/fresh.html?pack=${pack}`; if (b) await b.go(url); else b = await page(url);
    const view = typeof v === 'string' ? `(({exposure, grey, contrast, lamp, haze, crop, size, ...q}) => q)(fresh.views[${JSON.stringify(v)}] ?? {})` : JSON.stringify({name: v.name, eye: v.eye, target: v.target, fov: v.fov});
    if (typeof v === 'string' && !await b.run(`!!fresh.views[${JSON.stringify(v)}]`)) { console.log('no view', v, 'in', pack); continue; }
    const row = [];
    for (const k of ['film', 'mid', 'read', 'soft'].filter(k => s[k])) {
      const as = `look-version-${mood}-${i}-${k}`; row.push(as + '.png');
      console.log(mood, i, k, (await b.run(`(async () => { const m = await import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('/fresh/app/moods.ts')) /* the very copy the page runs */), p = m.PLACES.${mood}.all, was = {...p}; Object.assign(p, ${JSON.stringify(s[k])}); try { return await fresh.shot(${view}, 1280, 720, 2, '${as}', {grade: 1, day: .004, mood: '${mood}'}); } finally { for (const q of Object.keys(p)) delete p[q]; Object.assign(p, was); } })()`)).replace(/saved \S+/, ''));
    }
    rows.push(row);
  }
  writeFileSync(at(`../../out/look/versions-${mood}.json`), JSON.stringify({mood, frame: s.frame, rows}));
  console.log(execFileSync('python', [at('versions.py'), mood], {encoding: 'utf8'}));
}
if (b?.logs.length) console.log([...new Set(b.logs)].slice(0, 3).join('\n'));
await b?.close();
