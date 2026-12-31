// Where a duct, pipe or cable goes through a deck and a person sees it do so (the owner's note 171: "I would think
// there would be something visible where it is poking through the floor").
//
//   node fresh/crew/tools/deck-openings.mjs <pack> [out.json]
//
// The openings come from the lists (`through`), what is in sight from a built pack, read only. Eight eyes stand 1.1 m
// off at standing height and look at the run just over the deck, and from the deck below just under it.
import {readFileSync, writeFileSync} from 'node:fs';
import {entries} from '../../ship/networks.mjs';
import {deckZ, headAt} from '../../ship/plan.mjs';
import {Solid} from '../../app/solid.ts';

export const BELOW = {boat: 'A', A: 'B', B: 'C', C: 'D', D: 'E', E: 'F', F: 'G'};
export const openings = (list = entries()) => list.filter(e => e.path && !e.inside && !['steel', 'rig', 'coal'].includes(e.sys)).flatMap(e => (e.through ?? []).filter(t => /^deck /.test(t.what) && t.at).map(t => ({id: e.id, sys: e.sys, deck: t.what.slice(5), at: t.at, by: t.by, d: t.d, size: [e.size?.d ?? e.size].flat(), side: e.side})));
export function sighted(name, list = openings()) {
  const dir = new URL(`../../../public/${name}/`, import.meta.url), raw = n => { const b = readFileSync(new URL(n, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), solid = new Solid(pack, raw('geometry.bin'), raw('kinds.bin'), raw('spots.bin'));
  const out = []; for (const o of list) {
    if (!(o.deck in BELOW)) continue; const [x, y] = o.at, z = deckZ(o.deck, x), r = Math.max(...o.size) / 2, look = (h, eyeZ) => { let n = 0, part = null; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, eye = [x + Math.cos(a) * (1.1 + r), y + Math.sin(a) * (1.1 + r), eyeZ], v = [x - eye[0], y - eye[1], h - eyeZ], m = Math.hypot(...v), hit = solid.cast(eye, v.map(q => q / m), m); if (!hit) continue; const p = eye.map((q, i) => q + v[i] / m * hit.t); if (Math.hypot(p[0] - x, p[1] - y) < r * 1.15 + .03) { n++; part ??= hit.kind ?? pack.parts[hit.part]?.id; } } return {n, part}; };
    const over = look(z + .06, z + 1.55), d = BELOW[o.deck], under = look(headAt(d, x) - .06, deckZ(d, x) + 1.55); if (over.n > 1 || under.n > 1) out.push({...o, over: over.n > 1 ? over.part : null, under: under.n > 1 ? under.part : null});
  }
  return out;
}
if (process.argv[1]?.replaceAll('\\', '/').endsWith('/deck-openings.mjs')) {
  const [name, file] = process.argv.slice(2); if (!name) { console.log('node fresh/crew/tools/deck-openings.mjs <pack> [out.json]'); process.exit(2); }
  const all = openings(), seen = sighted(name, all), T = {}; for (const o of seen) for (const k of ['over', 'under']) if (o[k]) { const t = `${o.sys} ${o.by}`; ((T[t] ??= {over: 0, under: 0})[k])++; }
  console.log(`${all.length} openings in decks, ${seen.length} in sight`); console.table(T); if (file) writeFileSync(file, JSON.stringify(seen));
}
