// Lays out the things that repeat for a trial bake, as build.mjs does before
// it bakes them: each on a floor of its own, 60 m apart, under an even sky.
//
//   node kinds.mjs <copy> <folder>     from public/<copy>, a frozen draft
//
// Then: fresh-bake <folder> 128
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const [copy, to] = process.argv.slice(2), from = join(import.meta.dirname, '../../../public', copy);
const s = JSON.parse(readFileSync(join(from, 'ship.json'))), raw = readFileSync(join(from, 'kinds.bin')), S = s.stride;
const kv = s.kinds.vertices, ni = s.kinds.indices, idx = new Uint32Array(raw.buffer.slice(raw.byteOffset + kv * S, raw.byteOffset + kv * S + ni * 4));
const list = Object.values(s.kinds.list), text = readFileSync(join(from, 'bake/bake.txt'), 'utf8').split('\n');
const room = s.materials.findIndex(m => m.name === 'room');
const b = Buffer.alloc((kv + list.length * 4) * S + (ni + list.length * 6) * 4), floors = [], done = new Uint8Array(kv);
raw.copy(b, 0, 0, kv * S);
list.forEach((k, i) => {
  for (const r of k.ranges) for (let q = r.from; q < r.from + r.count; q++) { const v = idx[q]; if (!done[v]) { done[v] = 1; b.writeFloatLE(b.readFloatLE(v * S) + i * 60, v * S); } }
  const f = kv + i * 4, z = (Number.isFinite(k.lo[2]) ? k.lo[2] : 0) - .004;
  [[-3, -3], [3, -3], [3, 3], [-3, 3]].forEach(([x, y], q) => { const at = (f + q) * S; [i * 60 + x, y, z].forEach((v, c) => b.writeFloatLE(v, at + c * 4)); b.writeInt8(127, at + 14); b.writeUInt32LE(room, at + 24); });
  floors.push(f, f + 1, f + 2, f, f + 2, f + 3);
});
Buffer.from(Uint32Array.from([...idx, ...floors]).buffer).copy(b, (kv + list.length * 4) * S);
mkdirSync(to, {recursive: true});
writeFileSync(join(to, 'geometry.bin'), b);
writeFileSync(join(to, 'bake.txt'), [`count ${kv + list.length * 4} ${ni + floors.length} ${kv}`, 'even', ...text.filter(l => /^(sun|sky|horizon|sea|mat) /.test(l))].join('\n'));
