// The propmaster's gate from the command line. Seconds, no build.
//
//   node fresh/crew/gate.mjs                 every object there is
//   node fresh/crew/gate.mjs <name> ...      these
//   --dir <folder>                           objects somewhere else
//
// Ends with 1 when any object has a fault of weight 3. What it asks and why:
// props/STORE.md. The gate itself: ../ship/palette/gate.mjs.
import {existsSync, readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join, resolve} from 'node:path';
import {Ship} from '../ship/core.mjs';
import {SETTINGS, loadProps} from '../ship/props.mjs';
import {gate} from '../ship/palette/gate.mjs';

const args = process.argv.slice(2), here = import.meta.dirname, i = args.indexOf('--dir');
if (i >= 0) SETTINGS.dir = resolve(args.splice(i, 2)[1]);
SETTINGS.mesh = true; SETTINGS.sheets = 'own';
const props = await loadProps(), names = args.length ? args : [...props.found.keys()];
let red = 0;
if (!names.length) console.log(`No objects in ${SETTINGS.dir} yet`);
for (const name of names) {
  const e = props.found.get(name); if (!e) { console.log(`${name}: there is no such object`); red++; continue; }
  if (existsSync(join(SETTINGS.dir, name + '.py'))) { const r = spawnSync('python', [join(here, '../props.py'), 'own', name], {encoding: 'utf8', env: {...process.env, FRESH_PROPS: SETTINGS.dir}}); if (r.status) { console.log(`${name}: its sheet cannot be drawn. ${r.stderr.trim().split('\n').at(-1)}`); red++; continue; } }
  const m = e.error ? {error: e.error} : props.make(new Ship(), name);
  if (m.error) { console.log(`${name}: broken. ${m.error.message}`); red++; continue; }
  const places = m.sheets.length ? JSON.parse(readFileSync(join(here, `../../public/fresh/tex/prop-${name}.json`), 'utf8')).places[name] : {};
  const list = gate({name, def: e.def, part: {triangles: m.tris, materials: m.materials, size: m.size, status: e.def.status, ...m.mesh}, sheets: m.sheets.map(piece => { const p = places[piece]; return {piece, pixels: p.pixels, mm: [p.w, p.h], perPixel: p.w / p.pixels[0]}; })});
  const worst = Math.max(0, ...list.map(l => l.weight)); if (worst === 3) red++;
  console.log(`${name}: ${worst === 3 ? 'does not pass' : list.length ? 'passes, with notes' : 'passes'}`); for (const l of list) console.log(`  ${l.weight}  ${l.text}`);
}
process.exit(red ? 1 : 0);
