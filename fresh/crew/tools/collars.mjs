// Which pipes that a visitor sees go through a bulkhead or a deck without a fitting there?
//
//   node fresh/crew/tools/collars.mjs            the count
//   node fresh/crew/tools/collars.mjs --list     each one with its place
//
// Draws the whole ship in memory, some minutes. A passage counts as seen where a round piece
// of the drawing that names the run comes within .3 m of the plate; the fitting is there if a
// gland, flange or joint lies within .25 m. What is not drawn has its flange in the list only
// (`through[].flange`, runs-finish.mjs).
import {pathToFileURL} from 'node:url';
import {entries} from '../../ship/networks.mjs';
import {drawn} from './networks.mjs';

const sub = (a, b) => a.map((v, k) => v - b[k]), len = v => Math.hypot(...v), dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
const off = (p, a, b) => { const d = sub(b, a), l = dot(d, d) || 1, t = Math.max(0, Math.min(1, dot(sub(p, a), d) / l)); return len(sub(p, a.map((v, k) => v + d[k] * t))); };

export async function bare() {
  const d = await drawn(undefined, {marks: true}), by = new Map(), out = [];
  for (const p of d.list) { let net = null; for (let q = p.part; q && !net; q = d.ship.byId.get(q.parent)) net = q.net; for (const n of net ?? []) (by.get(n) ?? by.set(n, []).get(n)).push(p); }
  for (const e of entries()) if (typeof e.size === 'number' && by.has(e.id)) for (const t of e.through ?? []) if (t.flange && t.at && /^(bulkhead|deck)/.test(t.what)) {
    const piece = by.get(e.id).find(p => p.pts?.some((q, i) => i && off(t.at, p.pts[i - 1], q) < .3 && Math.abs(p.r - e.size / 2) < .06)); if (!piece) continue;
    out.push({run: e.id, part: piece.part.id, from: piece.pts[0], to: piece.pts.at(-1), what: t.what, at: t.at, r: e.size / 2, by: t.by, fitted: d.marks.some(m => len(sub(m, t.at)) < .25 || len(sub(m, t.at)) < .35 && piece.pts.some((q, i) => i && off(m, piece.pts[i - 1], q) < .03) /* on a pipe that goes through at a slant */)});
  }
  return out;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const all = await bare(), without = all.filter(b => !b.fitted); console.log(`${all.length} passages seen, ${without.length} without a fitting`);
  if (process.argv.includes('--list')) for (const b of without) console.log(b.what, b.run, b.at.map(v => v.toFixed(2)).join(' '), b.r.toFixed(3), b.part, `${b.from.map(v => v.toFixed(2))} to ${b.to.map(v => v.toFixed(2))}`);
}
