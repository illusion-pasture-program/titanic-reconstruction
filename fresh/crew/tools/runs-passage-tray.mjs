// The tray of the feeders in the working passage on E, port, back to the height at which a man
// walks under it. On 23 December everything that hangs under a deck went down by .07 with the
// decks (hangLower in runs-steel.mjs). Here that brought the cables of the tray to 1.98 over
// the floor; tests/fresh-passage.test.js asks for 2.03. There is room for it over the tray.
//
//   FRESH_RUNS=<folder with a copy> node fresh/crew/tools/runs-passage-tray.mjs
//
// Writes only to a copy, once: the tray then says `raised`, and a second run changes nothing.
// The tray, what lies in it and the first level piece of what leaves it go up together, all by
// the same rule along the ship: .07 in the passage, fading out beyond each end of it.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs'; // refuses the live lists
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {RUNS_AT} from '../../ship/networks.mjs';

const TRAY = 'el/tray/cable/E-p-fore', UP = .07, AT = [142.65, 151.988, 205.2, 207.2]; // abaft: corners of the tray; forward: past the end of the passage, and before the cable and the duct that cross it at 207.4 and 208.9
const dir = fileURLToPath(RUNS_AT); if (resolve(dir) === resolve(fileURLToPath(new URL('../runs/', import.meta.url)))) { console.error('Prepare it on a copy: FRESH_RUNS=<folder>'); process.exit(1); }
const file = resolve(dir, 'electrical.json'), list = JSON.parse(readFileSync(file, 'utf8')), all = list.entries, tray = all.find(e => e.id === TRAY);
if (tray.raised) { console.log('raised already'); process.exit(0); }

const by = x => UP * Math.max(0, Math.min(1, (x - AT[0]) / (AT[1] - AT[0]), (AT[3] - x) / (AT[3] - AT[2]))), up = p => [p[0], p[1], +(p[2] + by(p[0])).toFixed(4)];
const inside = all.filter(e => e.inside === TRAY), ids = new Set(inside.map(e => e.id)), list1 = v => [v].flat().filter(Boolean); let on = 0;
// A new corner on the straight, next to no turn: no bend there.
const corner = (e, x) => { const P = e.path, i = P.findIndex((p, k) => k && P[k - 1][0] < x - .01 && p[0] > x + .01); if (i < 1) return; const a = P[i - 1], b = P[i], t = (x - a[0]) / (b[0] - a[0]); P.splice(i, 0, a.map((v, k) => +(v + (b[k] - v) * t).toFixed(4))); if (Array.isArray(e.bend)) e.bend.splice(i - 1, 0, 0); };
for (const e of [tray, ...inside]) { corner(e, AT[2]); corner(e, AT[3]); e.path = e.path.map(up); for (const t of e.through ?? []) if (by(t.at[0]) > 1e-4) t.at = up(t.at); }
for (const e of all) if (e.path && e.inside !== TRAY && list1(e.from).some(id => ids.has(id))) {
  const z = e.path[0][2]; if (by(e.path[0][0]) < 1e-4) continue; on++;
  for (let i = 0; i < e.path.length && Math.abs(e.path[i][2] - z) < .003; i++) e.path[i] = up(e.path[i]);
}
tray.raised = UP; tray.note += ' In the working passage raised by .07, to stand over a man\'s head.';
const row = a => '[\n' + a.map(e => JSON.stringify(e)).join(',\n') + '\n]';
writeFileSync(file, '{\n' + Object.entries(list).map(([k, v]) => JSON.stringify(k) + ': ' + (k === 'entries' ? row(v) : JSON.stringify(v))).join(',\n') + '\n}\n');
console.log(`tray and ${inside.length} cables in it raised, ${on} that leave it in that stretch`);
