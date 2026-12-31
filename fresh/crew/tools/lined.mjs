// A lined room is the bare room with one layer on it. Does the layer fit the steel under it?
// Lays the drawn lining of a finished package against the steel list and the networks. It
// changes nothing and judges nothing: it lists where the two disagree.
//
//   node fresh/crew/tools/lined.mjs <room id> [pack] [--ignore <part id begins with>]
//   node fresh/crew/tools/lined.mjs --all [pack] [--out <file.json>]
//
// --all takes every room that crew/runs/ceilings.json calls lined, worst first. The package
// must hold what draws them, and be drawn from the present decks.
//
//   steel out     a beam's foot hangs lower than the ceiling drawn under it
//   false beam    a rib of the ceiling more than .15 from any frame (allowed where evidence shows it)
//   space         how far the ceiling lies under the feet of the beams: what is left for runs
//   column        a pillar of the list that no drawn column stands round
//   side          the lining of the ship's side against the inner edge of the frames
//   run           a pipe, duct or cable inside the lined space, in front of the panels
// Heights: where a room draws its deck lower than the list has it (board #2472), that difference
// is taken out first and printed.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {join} from 'node:path';
import {Solid} from '../../app/solid.ts';
import {steelUnder} from '../../ship/lay.mjs';
import {items, toe} from '../../ship/structure/list.mjs';
import {above, roomOf, inside, RAISED} from '../../ship/plan.mjs';
import {deckOver} from '../../ship/overhead.mjs';
import {nearest, pillarsOn} from '../../ship/steel.mjs';
import {entries, lineOf} from '../../ship/networks.mjs';

const args = process.argv.slice(2), take = k => { const i = args.indexOf(k); return i < 0 ? null : args.splice(i, 2)[1]; };
const ignore = take('--ignore'), file = take('--out'), all = args.includes('--all'); if (all) args.splice(args.indexOf('--all'), 1);
const only = all ? null : args.shift(), name = args[0] ?? 'fresh';
if (!all && !only) { console.log(readFileSync(import.meta.filename, 'utf8').split('\nimport')[0]); process.exit(1); }
const at = join(import.meta.dirname, '../../../public', name), raw = n => { const b = readFileSync(join(at, n)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const pack = JSON.parse(readFileSync(join(at, 'ship.json'), 'utf8')), S = new Solid(pack, raw('geometry.bin'), raw('kinds.bin'), raw('spots.bin'));
const f = v => v.toFixed(2), median = L => [...L].sort((a, b) => a - b)[L.length >> 1];
const frames = items().filter(m => m.what === 'frame');
const lines = entries().filter(e => e.path && !['steel', 'rig'].includes(e.sys)).map(e => { const L = lineOf(e.id).line; return {id: e.id, sys: e.sys, L, lo: [0, 1, 2].map(k => Math.min(...L.map(p => p[k]))), hi: [0, 1, 2].map(k => Math.max(...L.map(p => p[k])))}; });

function look(id) {
  const r = roomOf(id), deck = deckOver(id), steel = steelUnder(deck), [x0, y0, x1, y1] = r.box, said = [], say = (k, t) => said.push(`${k.padEnd(11)} ${t}`), sum = {id, d: r.d, said};
  const B = steel.beams.filter(b => b.x > x0 && b.x < x1 && b.y0 < y1 && b.y1 > y0), mid = B[B.length >> 1], drop = mid && deck !== 'roof' ? mid.head - (r.floor(mid.x) + r.height) : 0; // a raised roof has its own height
  say('room', `${id}: deck ${deck} overhead, ${B.length} beams, steel list taken ${drop.toFixed(3)} lower to the room's own height`); sum.drop = drop;

  // --- overhead ---------------------------------------------------------------------
  const up = (x, y) => { let z = r.floor(x) + 1.9; for (let k = 0; k < 8; k++) { const h = S.cast([x, y, z], [0, 0, 1], 2.5); if (!h) return null; const p = pack.parts[h.part]; if (ignore && p.id.startsWith(ignore) || h.kind && /lamp|bowl|light|electrolier|fan/i.test(h.kind)) { z += h.t + .01; continue; } return {z: z + h.t, part: p.id}; } return null; };
  const ys = []; for (let y = y0 + Math.min(.4, (y1 - y0) / 3); y < y1 - .3 || !ys.length; y += Math.max(.6, (y1 - y0) / 14)) ys.push(y);
  const out = new Map(), room = [], ribs = new Map(), parts = new Map(); let asked = 0, met = 0, tested = 0;
  for (const y of ys) {
    const row = []; for (let x = x0 + .15; x < x1 - .1; x += .04) { if (!inside(r.ring, x, y)) { row.push(null); continue; } const h = up(x, y); asked++; if (h) { met++; parts.set(h.part, (parts.get(h.part) ?? 0) + 1); } row.push(h && {x, ...h}); }
    for (const b of B) { const h = row.filter(q => q && Math.abs(q.x - b.x) < .05); if (!h.length || y < b.y0 || y > b.y1) continue; const low = Math.min(...h.map(q => q.z)), gap = b.foot - drop - low; tested++; room.push(gap); if (gap < -.012) { const o = out.get(b.id) ?? {by: 0, n: 0, part: h[0].part}; o.by = Math.max(o.by, -gap); o.n++; out.set(b.id, o); } }
    // A rib: lower than what lies .3 to either side of it.
    for (let i = 8; i < row.length - 8; i++) { const q = row[i]; if (!q || !row[i - 8] || !row[i + 8]) continue; const d = Math.min(row[i - 8].z, row[i + 8].z) - q.z; if (d > .05 && (!row[i - 1] || row[i - 1].z - q.z > .02 || row[i + 1] && row[i + 1].z - q.z > .02)) { const n = nearest(q.x), k = Math.round(q.x * 5) / 5; if (Math.abs(n.off) > .15) ribs.set(k, (ribs.get(k) ?? 0) + 1); } }
  }
  sum.drawn = asked ? met / asked : 0; sum.by = [...parts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  for (const [b, o] of out) say('steel out', `${b} by ${o.by.toFixed(3)} at ${o.n} of ${ys.length} places, through ${o.part}`);
  if (!out.size) say('steel out', 'none');
  const wrong = [...ribs].filter(([, n]) => n > ys.length * .3); for (const [x] of wrong) say('false beam', `x ${f(x)}, ${f(nearest(x).off)} from ${nearest(x).name}`);
  if (room.length) say('space', `under the feet of the beams: least ${Math.min(...room).toFixed(3)}, middle ${median(room).toFixed(3)}, most ${Math.max(...room).toFixed(3)}`);
  Object.assign(sum, {beams: B.length, out: out.size, share: tested ? room.filter(g => g < -.012).length / tested : 0, most: Math.max(0, ...[...out.values()].map(o => o.by)), space: room.length ? median(room) : null, ribs: wrong.length, deep: mid ? mid.head - mid.foot : 0});

  // --- columns -------------------------------------------------------------------------
  // Asked of what is drawn, not of the items of the plan: rooms no longer draw those. From .6
  // off on four sides, 1.9 over the floor, above the furniture, something must be met near it.
  const P = pillarsOn(r.d, x0, x1).filter(p => inside(r.ring, p.x, p.y)); let cased = 0;
  for (const p of P) { const z = r.floor(p.x) + 1.9, n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => { const h = S.cast([p.x + a * .6, p.y + b * .6, z], [-a, -b, 0], .6); return h && h.t > .3; }).length; if (n >= 3) cased++; else say('column', `${p.id} at ${f(p.x)}, ${f(p.y)}: nothing drawn round it (${n} of 4 sides)`); }
  say('column', `${cased} of ${P.length} pillars of the list have a column drawn round them; columns without a pillar are not looked for`); Object.assign(sum, {pillars: P.length, loose: P.length - cased});

  // --- the ship's side -------------------------------------------------------------------
  const sides = [];
  for (const m of frames) { if (m.x <= x0 || m.x >= x1) continue; const z = r.floor(m.x) + 1.2, deep = Math.max(...m.section.map(s => s[3])), inner = toe(m.x, z) - deep, y = m.port * (inner - .9); if (!inside(r.ring, m.x, y)) continue; const h = S.cast([m.x + .02, y, z], [0, m.port, 0], 1.5); if (h) sides.push({id: m.id, gap: h.t - .9, part: pack.parts[h.part].id}); }
  const bad = sides.filter(s => s.gap > .005); for (const s of bad.slice(0, 6)) say('side', `${s.id} stands ${s.gap.toFixed(3)} inside the room, through ${s.part}`);
  say('side', sides.length ? `${sides.length} frames behind the lining, ${bad.length} come through it; middle distance ${(-median(sides.map(s => s.gap))).toFixed(3)}` : 'no ship\'s side in this room');
  Object.assign(sum, {frames: sides.length, through: bad.length, deepest: Math.max(0, ...bad.map(s => s.gap))});

  // --- runs --------------------------------------------------------------------------------
  const seen = [];
  for (const {id: e, L, lo, hi} of lines) {
    if (hi[0] < x0 || lo[0] > x1 || hi[1] < y0 || lo[1] > y1 || hi[2] < r.floor(x0) - .5 || lo[2] > r.floor(x0) + r.height + .5) continue;
    let len = 0, p0 = null;
    for (let i = 1; i < L.length; i++) { const l = Math.hypot(...L[i].map((v, k) => v - L[i - 1][k])), m = Math.ceil(l / .1); for (let k = 0; k < m; k++) { const p = L[i - 1].map((v, j) => v + (L[i][j] - v) * (k + .5) / m); if (p[0] < x0 || p[0] > x1 || p[2] < r.floor(p[0]) + .1 || p[2] > r.floor(p[0]) + r.height || !inside(r.ring, p[0], p[1])) continue; const h = up(p[0], p[1]); if (h && p[2] < h.z - .01) { len += l / m; p0 ??= p; } } }
    if (len > .3) seen.push([len, e, p0]);
  }
  seen.sort((a, b) => b[0] - a[0]);
  for (const [len, e, p] of seen.slice(0, 12)) say('run', `${e}: ${f(len)} m under the ceiling, from ${p.map(f).join(', ')}`);
  say('run', `${seen.length} runs in the lined space`);
  const kinds = {}; for (const [len, e] of seen) { const k = e.split('/')[0]; kinds[k] = (kinds[k] ?? 0) + len; }
  return Object.assign(sum, {runs: seen.length, metres: seen.reduce((s, q) => s + q[0], 0), kinds});
}

if (only) console.log(look(only).said.join('\n'));
else {
  const list = JSON.parse(readFileSync(new URL('../runs/ceilings.json', import.meta.url), 'utf8')).rooms.filter(r => r.lined), done = [], lost = [];
  for (const r of list) { try { const s = look(r.id); done.push({...s, type: r.type, drawnBy: r.drawn, below: r.below, clear: r.clear}); } catch (e) { lost.push(`${r.id}: ${e.message}`); } }
  // Worst first: the share of the beams that show, then pillars, frames and runs, each from 0 to 1.
  // A room whose ceiling is the bare deck plate has no lining yet: it comes after those that have one.
  for (const s of done) {
    s.bad = s.share + (s.pillars ? s.loose / s.pillars : 0) + (s.frames ? s.through / s.frames : 0) + Math.min(1, s.metres / 20); s.lining = !!s.by && !s.by.startsWith('deck/');
    const r = roomOf(s.id), high = s.clear ? r.height + (deckOver(s.id) === 'roof' ? RAISED : 0) - s.clear : 0;
    s.cause = !s.lining ? 'no lining drawn' : s.share > .5 && s.space < -.012 ? (high > .06 && s.space < .03 - s.deep ? 'ceiling drawn at the plate, above the clear height in ceilings.json' : 'lining hangs lower than the plate, but too shallow for the steel') : s.out ? 'in part of the room the ceiling is above the beams' : s.through ? 'only the ship\'s side' : s.loose ? 'only pillars' : s.runs ? 'only runs' : 'agrees';
  }
  done.sort((a, b) => b.lining - a.lining || b.bad - a.bad || a.id.localeCompare(b.id));
  if (file) writeFileSync(file, JSON.stringify({pack: name, lost, rooms: done.map(({said, ...s}) => s)}, (k, v) => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v, 1));
  console.log(`${done.length} lined rooms, ${lost.length} could not be asked${lost.length ? ': ' + lost.slice(0, 5).join('; ') : ''}`);
  console.log('  bad  room                             deck beams out  most  space  pillars bare  frames through  runs  metres  ceiling drawn by; likely cause');
  for (const s of done) console.log(`${s.bad.toFixed(2).padStart(5)}  ${s.id.padEnd(32)} ${s.d.padEnd(4)} ${String(s.beams).padStart(5)} ${String(s.out).padStart(3)} ${s.most.toFixed(3)} ${s.space === null ? '   -  ' : s.space.toFixed(3).padStart(6)} ${String(s.pillars).padStart(7)} ${String(s.loose).padStart(4)} ${String(s.frames).padStart(7)} ${String(s.through).padStart(7)} ${String(s.runs).padStart(5)} ${s.metres.toFixed(1).padStart(7)}  ${s.drawn < .5 ? `NOTHING OVER ${Math.round(100 - s.drawn * 100)} per cent; ` : ''}${s.by ?? ''}; ${s.cause}`);
  const G = {}; for (const s of done) { const g = G[s.cause] ??= {rooms: 0, beams: 0, out: 0, pillars: 0, bare: 0, frames: 0, through: 0, runs: 0, metres: 0}; g.rooms++; g.beams += s.beams; g.out += s.out; g.pillars += s.pillars; g.bare += s.loose; g.frames += s.frames; g.through += s.through; g.runs += s.runs; g.metres += s.metres; }
  console.log(); for (const [k, g] of Object.entries(G)) console.log(`${k}: ${g.rooms} rooms; beams out ${g.out} of ${g.beams}; pillars bare ${g.bare} of ${g.pillars}; frames through ${g.through} of ${g.frames}; ${g.runs} runs, ${g.metres.toFixed(0)} m`);
}
