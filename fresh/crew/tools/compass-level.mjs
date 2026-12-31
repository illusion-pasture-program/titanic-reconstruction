// How the gimbals of the compasses have to stand in the night so that the bowl keeps level: worked out from
// the one record of how she lay (public/fresh/flood, the same the sea and the page read).
//
//   node fresh/crew/tools/compass-level.mjs          print
//   node fresh/crew/tools/compass-level.mjs write    write ship/bridge/level-log.mjs
//
// The page keeps the ship still and tilts the sea. Upright in her own axes is (-trim, -list, 1), as in
// ship/launch.mjs. The ring turns about the fore and aft line, the bowl in it about the athwart one.
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const at = p => fileURLToPath(new URL(p, import.meta.url)), DEG = 180 / Math.PI;
export function record() {
  const dir = '../../../public/fresh/flood/', H = JSON.parse(readFileSync(at(dir + 'flood.json'), 'utf8')), raw = readFileSync(at(dir + 'flood.bin')), [from, bytes] = H.at.pose;
  const p = new Float32Array(raw.buffer.slice(raw.byteOffset + from, raw.byteOffset + from + bytes)), out = [];
  for (let i = 0; i < p.length; i += 4) out.push([p[i], ...gimbals(p[i + 2], p[i + 3])]);
  return out;
}
// Degrees of ring and bowl for the slopes of the night.
export function gimbals(trim, list) { const l = Math.hypot(trim, list, 1); return [Math.atan2(list / l, 1 / l) * DEG, Math.asin(-trim / l) * DEG]; }
// The fewest moments from which straight lines give the rest to within `off` degrees.
export function thin(rows, k, off = .04) {
  const keep = new Set([0, rows.length - 1]), cut = (a, b) => { let most = off, at = -1; for (let i = a + 1; i < b; i++) { const q = rows[a][k] + (rows[b][k] - rows[a][k]) * (rows[i][0] - rows[a][0]) / (rows[b][0] - rows[a][0]), d = Math.abs(q - rows[i][k]); if (d > most) { most = d; at = i; } } if (at > 0) { keep.add(at); cut(a, at); cut(at, b); } };
  cut(0, rows.length - 1); return [...keep].sort((a, b) => a - b).map(i => [+rows[i][0].toFixed(1), +rows[i][k].toFixed(3)]);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rows = record().filter((r, i, a) => !i || r[0] > a[i - 1][0]), ring = thin(rows, 1), bowl = thin(rows, 2), most = k => [Math.min, Math.max].map(f => f(...rows.map(r => r[k])).toFixed(1));
  console.log(`${rows.length} moments to ${rows.at(-1)[0]} s. Ring ${most(1).join(' to ')} degrees, ${ring.length} kept; bowl ${most(2).join(' to ')}, ${bowl.length} kept`);
  for (const m of [5, 30, 60, 90, 120, 140, 150, 155, 158]) { const r = rows.findLast(q => q[0] <= m * 60); console.log(String(m).padStart(4), 'min', r.slice(1).map(v => v.toFixed(2)).join('  ')); }
  if (process.argv[2] === 'write') { writeFileSync(at('../../ship/bridge/level-log.mjs'), `// Written by crew/tools/compass-level.mjs from the record of how she lay that night. Do not edit.\n// [second after 23:40, degrees]: the ring about the fore and aft line, the bowl in it about the athwart one.\nexport const RING = ${JSON.stringify(ring)};\nexport const BOWL = ${JSON.stringify(bowl)};\n`); console.log('written'); }
}
