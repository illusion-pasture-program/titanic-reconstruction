// The night of 14 April from the collision at 23:40, in seconds after it.
//
//   node fresh/flood/night.mjs [pack] [cell m] [key=value …]
//
// Slices the ship, writes flood/run.txt and runs the solver. `end` is in
// seconds, `save` the time between frames kept, 0 for none.
import {readFileSync, writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {BAYS} from './tight.mjs';

const given = process.argv.slice(2), sets = Object.fromEntries(given.filter(v => v.includes('=')).map(v => v.split('='))), [pack = 'fresh', dx = '.25'] = given.filter(v => !v.includes('='));
const at = p => fileURLToPath(new URL(p, import.meta.url)), dir = at(`../../public/${pack}`), go = (cmd, args) => { const r = spawnSync(cmd, args, {stdio: 'inherit'}); if (r.status !== 0) process.exit(1); };
go(process.execPath, [at('./prepare.mjs'), pack, dx]);
go(at('./target/release/fresh-flood.exe'), [dir]);
go(process.execPath, [at('./cargo.mjs'), pack]);
const plan = JSON.parse(readFileSync(dir + '/flood/plan.json', 'utf8'));
// Draught 32 ft 3 in when she struck (Halpern). Stability as in the game. She
// leaned a little to port before the collision, by Beesley's account from coal
// used on the other side; how much is a guess: a third of a degree. With .7 she never
// leaned to starboard after the blow, against every witness of the first hour, and with two she went on
// leaning to port. The coal door yields at 2.9 m of water, fitted: at 3.18 it went at 74 min, at 2.8 there
// was water in No. 4 at 75 min, too early. Tried on fresh-v8, 31 December. She broke at about
// 02:18. This ship stays whole and runs on until she is 18 degrees
// down by the head, which is as steep as the columns can bear. Left to herself she
// would roll over late on; the list is held to 10 degrees, about what was seen.
const o = {float: 1, level: 9.83, mid: 129.54, gm: .85, heel: .006, list: .176, steep: .32, end: 10800, close: 8700, say: 300, save: 0, leaves: plan.leaves, coal: 2.9, bays: [...BAYS].reverse().map(b => b[1]).concat(254.5).join(' '), ...sets};
writeFileSync(dir + '/flood/run.txt', [...Object.entries(o).map(([k, v]) => `${k} ${v}`), ...plan.gates.map(g => `gate ${g.from} ${g.takes}`)].join('\n') + '\n');
go(at('./target/water.exe'), [dir + '/flood']);
// With frames kept, make of them what the page plays.
if (+o.save) go(at('./target/release/bake.exe'), [dir]);
