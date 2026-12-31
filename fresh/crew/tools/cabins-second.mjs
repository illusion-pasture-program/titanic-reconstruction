// Works out how the furniture of the second-class and convertible cabins stands, and keeps it
// in crew/runs/cabins-second.json. Rooms whose answer still holds are left alone.
//   node fresh/crew/tools/cabins-second.mjs [--all] [--for <seconds>]
import {writeFileSync} from './runs-lock.mjs';
import {CABINS, FILE, answers, pack, question, solve} from '../../ship/trades/cabin-second-rule.mjs';

const all = process.argv.includes('--all'), i = process.argv.indexOf('--for'), until = Date.now() + (i > 0 ? +process.argv[i + 1] : 1e6) * 1000, old = answers(), out = {}; let n = 0, left = 0;
for (const id of CABINS) {
  const of = question(id); if (!all && old[id]?.of === of) { out[id] = old[id]; continue; }
  if (Date.now() > until) { left++; continue; }
  out[id] = {of, set: pack(solve(id))}; n++;
}
writeFileSync(FILE, `{"note": "Written by crew/tools/cabins-second.mjs: wall, place along it and hand of each piece", "rooms": {\n${Object.entries(out).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(',\n')}\n}}\n`);
console.log(`${n} rooms worked out, ${Object.keys(out).length} of ${CABINS.length} kept${left ? `, ${left} left: run it again` : ''}`);
