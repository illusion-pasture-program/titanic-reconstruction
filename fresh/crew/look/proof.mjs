// The ship beside the film: takes every pair of pairs.json with the page as it
// is, measures film and ship alike, and lays them side by side.
//
//   node fresh/crew/look/proof.mjs                     before and after, all pairs
//   node fresh/crew/look/proof.mjs --only stairs,cabin
//   node fresh/crew/look/proof.mjs --pack fresh-first  every pair in that draft
//   node fresh/crew/look/proof.mjs --ship fresh-architect   another build of the whole ship
//   node fresh/crew/look/proof.mjs --keep-before      only the graded pictures anew
//   node fresh/crew/look/proof.mjs --round 3           keeps the numbers as round 3
//
// Pictures: fresh/out/look-<pair>-<before|after>.png, sheets in fresh/out/look/,
// numbers in fresh/crew/look/proof.json. "Before" is the plain picture, grade
// neutral; "after" has the light and grade of the film.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {page} from './page.mjs';

const at = f => fileURLToPath(new URL(f, import.meta.url)), arg = k => { const i = process.argv.indexOf('--' + k); return i < 0 ? undefined : process.argv[i + 1]; };
const only = arg('only')?.split(','), all = JSON.parse(readFileSync(at('pairs.json'), 'utf8')).pairs.filter(p => !only || only.includes(p.name));
const packs = new Map(); for (const p of all) { const k = arg('pack') ?? p.pack ?? arg('ship') ?? 'fresh'; packs.set(k, [...packs.get(k) ?? [], p]); }
let b;
for (const [pack, list] of packs) {
  const url = `http://localhost:5229/fresh.html?pack=${pack}`;
  // A draft that is being built just now is left out, and its pictures stay as they were.
  try { if (b) await b.go(url); else b = await page(url); } catch (e) { console.log(`LEFT OUT ${pack} (${list.map(p => p.name).join(', ')}): ${e.message.split('\n')[0]}`); continue; }
  for (const p of list) for (const stage of process.argv.includes('--keep-before') ? ['after'] : ['before', 'after']) {
    const v = {name: p.name, eye: p.eye, target: p.target, fov: p.fov, day: p.day};
    console.log(p.name, stage, await b.run(`fresh.shot(${JSON.stringify(v)}, 1920, 816, 2, 'look-${p.name}-${stage}', {grade: ${stage === 'after' ? 1 : 0}})`));
  }
}
if (!b) process.exit(1);
if (b.logs.length) console.log([...new Set(b.logs)].slice(0, 5).join('\n'));
await b.close();
execFileSync('python', [at('compare.py'), ...(only ? ['--only', only.join(',')] : []), ...(arg('round') ? ['--round', arg('round')] : [])], {stdio: 'inherit'});
