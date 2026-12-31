// Works out how the furniture of the third-class cabins and of the crew's rooms stands, and keeps
// it in crew/runs/cabins-third.json. Rooms whose answer still holds are left alone.
//   node fresh/crew/tools/cabins-third.mjs [--all] [--for <seconds>] [--dry <part of a name>]
import {writeFileSync} from './runs-lock.mjs';
import {CABINS, FILE, answers, lost, pack, question, solve} from '../../ship/trades/cabin-third-rule.mjs';

const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; }, dry = arg('--dry');
const all = process.argv.includes('--all'), until = Date.now() + (arg('--for') ?? 1e6) * 1000, old = answers(), out = {}; let n = 0, left = 0; const failed = [];
for (const id of CABINS) {
  if (dry) { if (!id.includes(dry)) continue; const t = Date.now(), set = solve(id); console.log(id, Date.now() - t, 'ms', set.map(c => `${c.name}${c.piece.cols ?? ''}`).join(' ')); continue; }
  const of = question(id); if (!all && old[id]?.of === of) { out[id] = old[id]; continue; }
  if (Date.now() > until) { left++; continue; }
  try { out[id] = {of, set: pack(solve(id))}; n++; } catch (e) { failed.push(e.message); }
}
if (!dry) writeFileSync(FILE, `{"note": "Written by crew/tools/cabins-third.mjs: wall and place along it, or place on the floor, of each piece", "rooms": {\n${Object.entries(out).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(',\n')}\n}}\n`);
if (!dry) console.log(`${n} rooms worked out, ${Object.keys(out).length} of ${CABINS.length} kept${left ? `, ${left} left: run it again` : ''}`);
if (lost.length) console.log('no place for\n  ' + lost.join('\n  ')); if (failed.length) console.log('failed\n  ' + failed.join('\n  '));
