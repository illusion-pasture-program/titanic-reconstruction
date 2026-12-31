// Lays the electrician's list of lamps over another build of the ship. The list
// names lamps by number, and numbers shift with every lamp somebody adds. So it
// also keeps the place of each, and this tool finds the lamps again by place.
//
//   node fresh/crew/tools/electrical-match.mjs <pack>            says what changed
//   node fresh/crew/tools/electrical-match.mjs <pack> --write    and numbers the list anew for that pack
//
// A lamp within a metre of an old one, on the same deck, takes over its way. One
// that nobody stood near goes to the nearest way with room for it (eight lamps
// at most), and is named: that is a proposal for the electrician. A way that has
// lost all its lamps is named too.
import fs from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {fileURLToPath} from 'node:url';

const FILE = new URL('../runs/electrical-lamps.json', import.meta.url), MOST = 8, FAR = 1, NEAR = 25;
const readPack = name => JSON.parse(fs.readFileSync(new URL(`../../../public/${name}/ship.json`, import.meta.url), 'utf8')).lamps;
// As in electrical-net.mjs, which asks the plan for the room; the lamps of G
// between the boiler rooms' ends that stand in no room are the bunkers' `way`s.
export const isFire = l => /-fronts$|(^|\/)fire$/.test(l.part) || !!l.fire, isBunker = l => /^cabins\/G\/way-/.test(l.part) && l.p[0] > 102.4 && l.p[0] < 200.3;
const gap = (a, b) => Math.abs(a[2] - b[2]) > 1.3 ? Infinity : Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// `list`: the file, with `at` [[x, y, z] ...] by old number. `lamps`: those of the
// new pack that hang on a box. Gives a list with new numbers, and what changed.
export function renumber(list, lamps) {
  const old = []; list.boxes.forEach((b, i) => b.ways.forEach((w, k) => w.lamps.forEach(n => old.push({n, b: i, k, em: w.em.includes(n), p: list.at[n]}))));
  // Nearest pairs first, so that a row of lamps moved a little keeps its order.
  const cell = p => `${Math.floor(p[0] / 2)},${Math.floor(p[1] / 2)}`, grid = new Map(); old.forEach(o => { const c = cell(o.p); grid.set(c, [...grid.get(c) ?? [], o]); });
  const pairs = []; for (const l of lamps) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of grid.get(cell([l.p[0] + i * 2, l.p[1] + j * 2])) ?? []) { const d = gap(l.p, o.p); if (d <= FAR) pairs.push([d, l, o]); }
  pairs.sort((a, b) => a[0] - b[0]);
  const boxes = list.boxes.map(b => ({...b, ways: b.ways.map(w => ({...w, lamps: [], em: []}))})), got = new Map(), used = new Set();
  for (const [, l, o] of pairs) { if (got.has(l) || used.has(o)) continue; got.set(l, o); used.add(o); const w = boxes[o.b].ways[o.k]; w.lamps.push(l.n); if (o.em) w.em.push(l.n); }
  const fresh = [], none = [], byN = new Map(old.map(o => [o.n, o]));
  for (const l of lamps) if (!got.has(l)) {
    const to = old.filter(o => boxes[o.b].ways[o.k].lamps.length < MOST).map(o => [gap(l.p, o.p), o]).filter(q => q[0] < NEAR).sort((a, b) => a[0] - b[0])[0];
    if (to) { boxes[to[1].b].ways[to[1].k].lamps.push(l.n); fresh.push({...l, box: boxes[to[1].b].box, way: to[1].k + 1}); continue; }
    // From here on only for the engine and boiler rooms, where one box feeds lamps at every
    // height of one room. On the decks a lamp of another deck is not guessed at.
    if (!old.some(o => /\/low-/.test(boxes[o.b].box) && Math.hypot(o.p[0] - l.p[0], o.p[1] - l.p[1], o.p[2] - l.p[2]) < NEAR)) { none.push(l); continue; }
    // No way with room on its level: a way that has lost all its lamps, of the box whose
    // other lamps hang nearest (the stokeholds, whose lamps stand on two levels).
    const spare = boxes.flatMap((b, i) => !/\/low-/.test(b.box) ? [] : b.ways.flatMap((w, k) => list.boxes[i].ways[k] && !list.boxes[i].ways[k].lamps.some(n => used.has(byN.get(n))) && w.lamps.length < MOST ? [[Math.min(...old.filter(o => o.b === i).map(o => Math.hypot(o.p[0] - l.p[0], o.p[1] - l.p[1], o.p[2] - l.p[2]))), b, k]] : [])).filter(q => q[0] < NEAR).sort((a, b) => a[0] - b[0])[0];
    if (spare) { spare[1].ways[spare[2]].lamps.push(l.n); fresh.push({...l, box: spare[1].box, way: spare[2] + 1}); continue; }
    // Every way is full: one more on the nearest box, which has 12 to 14 of them (Shipbuilder
    // 1911, Fig. 127). The lamps after it find it as a way with room.
    const next = old.map(o => [Math.hypot(o.p[0] - l.p[0], o.p[1] - l.p[1], o.p[2] - l.p[2]), o]).filter(q => q[0] < NEAR && /\/low-/.test(boxes[q[1].b].box) && boxes[q[1].b].ways.length < 12).sort((a, b) => a[0] - b[0])[0];
    if (next) { const b = boxes[next[1].b], w = b.ways.slice(list.boxes[next[1].b].ways.length).find(w => w.lamps.length < MOST) ?? b.ways[b.ways.push({use: b.ways[next[1].k].use, lamps: [], em: []}) - 1]; w.lamps.push(l.n); fresh.push({...l, box: b.box, way: b.ways.indexOf(w) + 1}); } else none.push(l);
  }
  const lost = old.filter(o => !used.has(o)), bare = boxes.flatMap(b => b.ways.map((w, k) => ({box: b.box, way: k + 1, n: w.lamps.length}))).filter(w => !w.n);
  return {boxes, kept: got.size, fresh, none, lost, bare};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [pack, flag] = process.argv.slice(2); if (!pack) { console.log('which pack?'); process.exit(1); }
  const list = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  // The first list had no places: its numbers are those of public/fresh.
  list.at ??= readPack('fresh').map(l => l.p.map(v => +v.toFixed(2)));
  const all = readPack(pack), R = renumber(list, all.map((l, n) => ({n, p: l.p, part: l.part, fire: l.fire})).filter(l => !isFire(l) && !isBunker(l)));
  const tell = (what, a) => { if (!a.length) return; const by = new Map(); for (const l of a) by.set(l.part, [...by.get(l.part) ?? [], l]); console.log(`${what}: ${a.length}`); for (const [k, v] of [...by].sort((p, q) => q[1].length - p[1].length).slice(0, 25)) console.log(`  ${String(v.length).padStart(3)} ${k}, first at ${v[0].p.map(x => x.toFixed(1))}${v[0].box ? `, to ${v[0].box} way ${v[0].way}` : ''}`); };
  console.log(`${R.kept} lamps found again`); tell('new, put on the nearest way with room', R.fresh); tell('new, no way near enough', R.none);
  console.log(`gone: ${R.lost.length}; ways without a lamp: ${R.bare.length}`); for (const w of R.bare.slice(0, 20)) console.log(`  ${w.box} way ${w.way}`);
  if (flag === '--write') {
    const note = `Box and way of every electric lamp, by its number in the lamps of public/${pack}/ship.json. \`at\`: the place of each lamp of that pack, so that electrical-match.mjs can number the list anew. \`em\`: lamps on the emergency side too. Fires and lamps in coal bunkers have none.`;
    writeFileSync(FILE, `{"who":"electrical","note":${JSON.stringify(note)},"boxes":[\n${R.boxes.map(b => JSON.stringify(b)).join(',\n')}\n],\n"at":${JSON.stringify(all.map(l => l.p.map(v => +v.toFixed(2))))}}\n`); console.log('list written');
  }
}
