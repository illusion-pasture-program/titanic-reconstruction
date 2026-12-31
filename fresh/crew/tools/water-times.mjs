// Holds a baked night against what the witnesses said, line by line of
// fresh/crew/runs/water-times.json. No solver is run.
//
//   node fresh/crew/tools/water-times.mjs [pack]
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const pack = process.argv[2] ?? 'fresh', at = p => fileURLToPath(new URL(p, import.meta.url)), dir = `../../../public/${pack}/flood/`;
const H = JSON.parse(readFileSync(at(dir + 'flood.json'), 'utf8')), raw = readFileSync(at(dir + 'flood.bin')), all = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), U = k => new Uint32Array(all, H.at[k][0], H.at[k][1] / 4), F = k => new Float32Array(all, H.at[k][0], H.at[k][1] / 4);
const cells = U('cells'), cf = F('cells'), knots = U('knots'), pose = F('pose'), n = H.count, rows = JSON.parse(readFileSync(at('../runs/water-times.json'), 'utf8')).filter(r => r.id);
const poseAt = t => { let a = 0, b = pose.length / 4 - 1; while (b - a > 1) { const m = (a + b) >> 1; if (pose[m * 4] <= t) a = m; else b = m; } const k = Math.max(0, Math.min(1, (t - pose[a * 4]) / Math.max(1e-6, pose[b * 4] - pose[a * 4]))); return [1, 2, 3].map(i => pose[a * 4 + i] + (pose[b * 4 + i] - pose[a * 4 + i]) * k); };
const sea = (x, y, t) => { const [l, a, b] = poseAt(t); return l + a * (x - H.mid) + b * y; }, deg = v => Math.atan(v) * 57.2958, min = t => t === null ? 'never' : (t / 60).toFixed(0) + ' min';
// The open cell at a place that holds height z, looking up to 3 m around: a
// boiler or a berth may stand on the very spot.
const cellAt = ([x, y, z]) => { let best = -1, far = 3; for (let c = 0; c < n; c++) { if (z < cf[c * 8] - .15 || z > cf[c * 8 + 1]) continue; const ij = cells[c * 8 + 2], d = Math.hypot(H.x0 + ((ij & 65535) + .5) * H.dx - x, H.y0 + ((ij >>> 16) + .5) * H.dx - y) + (cf[c * 8 + 1] - cf[c * 8] < .5 ? .5 : 0); if (d < far) { far = d; best = c; } } return best; };
const reaches = (c, z) => { const need = Math.max(.015, z - cf[c * 8]) * 1000, a = cells[c * 8 + 3], b = c + 1 < n ? cells[c * 8 + 11] : knots.length / 2; for (let k = a; k < b; k++) if ((knots[k * 2] >>> 16) >= need) { const v = knots[k * 2] >>> 16, w = k > a ? knots[k * 2 - 2] >>> 16 : 0, p = k > a ? knots[k * 2 - 2] & 65535 : knots[k * 2] & 65535, q = knots[k * 2] & 65535; return (p + (q - p) * (v > w ? (need - w) / (v - w) : 0)) / 4; } return null; };
let good = 0, sum = 0, weight = 0; const out = [];
for (const r of rows) {
  const [a, b] = r.t.map(v => v * 60); let had, off = 0, ok;
  if (r.kind === 'list' || r.kind === 'trim') { const v = [a, (a + b) / 2, b].map(t => deg(poseAt(t)[r.kind === 'list' ? 2 : 1])); had = v.map(q => q.toFixed(1)).join(' '); ok = v[1] >= r.want[0] && v[1] <= r.want[1]; had += ` for ${r.want.join(' to ')}`; }
  else { let t = null; if (r.kind === 'sea') { for (let q = 0; q <= H.end; q += 5) if (sea(r.at[0], r.at[1], q) >= r.at[2]) { t = q; break; } } else { const c = cellAt(r.at); if (c < 0) { out.push(`?    ${r.id.padEnd(14)} no cell there`); continue; } t = reaches(c, r.at[2]); }
    if (r.kind === 'dry') { off = t !== null && t < b ? t - b : 0; } else off = t === null ? H.end - b : t < a ? t - a : t > b ? t - b : 0; ok = off === 0; had = min(t); sum += r.weight * Math.abs(off); weight += r.weight; }
  if (ok) good++; out.push(`${ok ? 'ok  ' : off < 0 ? 'soon' : off > 0 ? 'LATE' : 'off '} ${r.id.padEnd(14)} ${r.kind.padEnd(5)} said ${r.t.join(' to ').padEnd(11)} had ${had.padEnd(22)} ${off ? (off / 60).toFixed(0).padStart(4) + ' min' : '        '}  ${r.place}`);
}
console.log(out.join('\n')); console.log(`\n${good} of ${rows.length} lines hold; weighted mean miss ${(sum / weight / 60).toFixed(1)} min`);
