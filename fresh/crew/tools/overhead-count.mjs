// Who sees the ship's steel overhead? Counts it in a finished package, room by room.
//
//   node fresh/crew/tools/overhead-count.mjs [pack] [--out <file.json>] [--only <deck or part of an id>]
//
// From 1.2 over the floor of every room it looks straight up, under each beam the list has over
// that room (steel.mjs) and midway to the next, on up to five lines fore and aft. What it meets:
//   beams    under the beam something hangs .06 or more lower than midway to the next one
//   flat     the ceiling is level and lies at the feet of the beams or under them: a lining
//   slab     level, and higher than the feet of the beams: the smooth under side of the deck
//   none     no beam of the list lies over it (a lobby between two frames, a trunk, its own roof)
// Whether a room with `beams` shows them bare or cased says ceilings.json, `type`.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {join} from 'node:path';
import {Solid} from '../../app/solid.ts';
import {roomOf, inside} from '../../ship/plan.mjs';
import {over, deckOver} from '../../ship/overhead.mjs';
import {facing} from '../../ship/steel.mjs';

const args = process.argv.slice(2), take = k => { const i = args.indexOf(k); return i < 0 ? null : args.splice(i, 2)[1]; };
const file = take('--out'), only = take('--only'), name = args[0] ?? 'fresh-draft';
const at = join(import.meta.dirname, '../../../public', name), raw = n => { const b = readFileSync(join(at, n)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const pack = JSON.parse(readFileSync(join(at, 'ship.json'), 'utf8')), S = new Solid(pack, raw('geometry.bin'), raw('kinds.bin'), raw('spots.bin'));
const rooms = JSON.parse(readFileSync(new URL('../runs/ceilings.json', import.meta.url), 'utf8')).rooms, median = L => [...L].sort((a, b) => a - b)[L.length >> 1];
// What hangs under a ceiling is not the ceiling.
const HANGS = /lamp|bulb|bowl|light|electrolier|fan|pipe|duct|cable|curtain|rod|stem|rail|belt|rack/i;

function look(r) {
  const up = (x, y) => { let z = r.floor(x) + 1.2; for (let k = 0; k < 14; k++) { const h = S.cast([x, y, z], [0, 0, 1], 4); if (!h) return null; const p = pack.parts[h.part]; if (z + h.t < r.floor(x) + 1.9 || HANGS.test(p.id) || h.kind && HANGS.test(h.kind)) { z += h.t + .004; continue; } return {z: z + h.t, part: p.id}; } return null; };
  const [x0, y0, x1, y1] = r.box, deck = deckOver(r.id), B = deck === 'roof' ? [] : over(r.d, x0 + .06, x1 - .06).beams, n = Math.max(1, Math.min(5, Math.round((y1 - y0) / 1.2)));
  const deep = [], gap = [], by = new Map(); let asked = 0;
  for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i + .5) / n; for (const [j, b] of B.entries()) {
    if (y < b.y0 + .05 || y > b.y1 - .05) continue; const x = b.x + facing(b.x, deck) * .045, side = [B[j + 1] ? (b.x + B[j + 1].x) / 2 : x1 - .12, B[j - 1] ? (b.x + B[j - 1].x) / 2 : x0 + .12].filter(v => Math.abs(v - b.x) > .16 && inside(r.ring, v, y));
    if (!inside(r.ring, x, y) || !side.length) continue; const low = up(x, y), high = side.map(v => up(v, y)).filter(Boolean); asked++;
    if (!low || !high.length) continue; deep.push(Math.max(...high.map(q => q.z)) - low.z); gap.push(b.foot - low.z); by.set(low.part, (by.get(low.part) ?? 0) + 1); } }
  const part = [...by].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
  const says = !asked ? 'none' : !deep.length ? 'open' : deep.filter(v => v > .06).length >= deep.length / 2 ? 'beams' : median(gap) > -.02 ? 'flat' : 'slab';
  return {says, beams: B.length, deep: deep.length ? +median(deep).toFixed(3) : null, foot: gap.length ? +median(gap).toFixed(3) : null, part};
}
const out = [];
for (const c of rooms) { if (only && c.d !== only && !c.id.includes(only)) continue; let r; try { r = roomOf(c.id); } catch { out.push({id: c.id, d: c.d, kind: c.kind, type: c.type, says: 'gone'}); continue; } out.push({id: c.id, d: c.d, kind: c.kind, type: c.type, drawn: c.drawn, area: +r.area.toFixed(1), ...look(r)}); }
if (file) writeFileSync(file, JSON.stringify({pack: name, rooms: out}, null, 0).replaceAll('{"id"', '\n{"id"') + '\n');
const W = ['beams', 'flat', 'slab', 'none', 'open', 'gone'], T = {}; for (const o of out) { const t = T[`${o.type.padEnd(6)} ${o.kind}`] ??= {}; t[o.says] = (t[o.says] ?? 0) + 1; }
console.log('owed   kind'.padEnd(62) + W.map(w => w.padStart(6)).join('')); const all = {};
for (const [k, t] of Object.entries(T).sort()) { console.log(k.padEnd(62) + W.map(w => String(t[w] ?? '').padStart(6)).join('')); for (const w of W) all[w] = (all[w] ?? 0) + (t[w] ?? 0); }
console.log('all'.padEnd(62) + W.map(w => String(all[w]).padStart(6)).join(''));
