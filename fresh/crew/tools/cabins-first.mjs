// Sets the furniture of the ordinary first-class cabins down where the White Star plan has it, and
// keeps the answer in crew/runs/cabins-first.json. Rooms whose answer still holds are left alone.
//   node fresh/crew/tools/cabins-first.mjs [--all | --again <id,id>] [--for <seconds>] [--say]
// All of it takes about an hour, so it can go in parts side by side, laid together at the end:
//   node fresh/crew/tools/cabins-first.mjs --part 1/4     ... and 2/4, 3/4, 4/4, then --join 4
import {existsSync, mkdirSync, readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {CABINS, FILE, answers, pack, question, reading, settle} from '../../ship/trades/cabin-first-rule.mjs';

const has = k => process.argv.includes(k), arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; }, until = Date.now() + (+arg('--for') || 1e6) * 1000;
const dir = new URL('../../out/cabin-first/', import.meta.url), piece = i => new URL(`answers-${i}.json`, dir), [part, parts] = (arg('--part') ?? '0/1').split('/').map(Number);
const again = (arg('--again') ?? '').split(','), old = {...answers()}, out = {}; let n = 0, left = 0;
for (let i = 1; i <= (+arg('--join') || 0); i++) if (existsSync(piece(i))) Object.assign(old, JSON.parse(readFileSync(piece(i), 'utf8')).rooms);
for (const [i, id] of CABINS.entries()) {
  if (part && i % parts !== part - 1) continue;
  const of = question(id); if (!has('--all') && !again.includes(id) && old[id]?.of === of) { out[id] = old[id]; continue; }
  if (Date.now() > until) { left++; continue; }
  try { out[id] = {of, read: reading(id), ...pack(settle(id))}; n++; } catch (e) { console.log(e.message); }
}
if (part) mkdirSync(dir, {recursive: true});
writeFileSync(part ? piece(part) : FILE, `{"note": "Written by crew/tools/cabins-first.mjs. true: the place on the White Star plan, as in cabins-first-plan.json; off: metres from there to ours; left: drawn on the plan, no room for it in ours", "rooms": {\n${Object.entries(out).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(',\n')}\n}}\n`);
console.log(`${n} rooms worked out, ${Object.keys(out).length} of ${CABINS.length} kept${left ? `, ${left} left: run it again` : ''}`);
if (has('--say')) {
  const by = {}, gone = {}, far = [0, 0, 0, 0];
  for (const [id, a] of Object.entries(out)) { for (const q of a.set) { (by[q.piece.name] ??= []).push(q.off); far[q.off < .25 ? 0 : q.off < .6 ? 1 : q.off < 1.2 ? 2 : 3]++; } for (const c of a.left ?? []) (gone[c] ??= []).push(id.replace('cabin-', '')); }
  for (const [k, l] of Object.entries(by)) { l.sort((a, b) => a - b); console.log(k, l.length, 'middle', l[l.length >> 1], 'nine tenths', l[Math.floor(l.length * .9)], 'most', l.at(-1)); }
  console.log('off under .25, .6, 1.2, more:', far.join(' ')); console.log('left out:', Object.entries(gone).map(([k, l]) => `${k} ${l.length}: ${l.join(' ')}`).join('\n  '));
}
