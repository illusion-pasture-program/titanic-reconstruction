// Every sheet of glass that is drawn in a pack: where it is, how large, which way it looks, what part
// it belongs to. The stock of the glass (stock.mjs) is checked against this, and takes from here what no
// table of the plans knows: domes, skylights, glazed doors, leaded lights.
//
//   node fresh/panes/drawn.mjs <pack> [folder for drawn.json]
//
// Reads geometry.bin and kinds.bin whole: some 2 GB of memory for a quarter of a minute.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const pack = process.argv[2] ?? 'fresh-v6', out = process.argv[3] ?? fileURLToPath(new URL(`../out/panes/`, import.meta.url)), dir = fileURLToPath(new URL(`../../public/${pack}/`, import.meta.url));
mkdirSync(out, {recursive: true});
const p = JSON.parse(readFileSync(dir + 'ship.json', 'utf8'));
const GLASS = p.materials.map(m => ['glass', 'lead', 'view', 'portOutside'].includes(m.kind) && !/water|sea/i.test(m.name));
const partOf = w => w & 0x1fff | w >>> 14 & 0xe000, leafOf = w => w >>> 13 & 0x23fff;

// Sheets of one mesh: triangles of glass that share corners by place. `shift` moves a kind to where it stands.
function sheets(file, nv, from, count) {
  const u = file.u, f = file.f, at = new Map(), root = [], pts = [], tris = [];
  const find = a => { while (root[a] !== a) a = root[a] = root[root[a]]; return a; };
  for (let i = from; i < from + count; i += 3) {
    const v = [0, 1, 2].map(k => u[nv * 8 + i + k] * 8); if (!GLASS[u[v[0] + 6]]) continue;
    const id = v.map(o => { const k = `${Math.round(f[o] * 500)},${Math.round(f[o + 1] * 500)},${Math.round(f[o + 2] * 500)},${u[o + 6]}`; let n = at.get(k); if (n === undefined) { n = root.length; at.set(k, n); root.push(n); pts.push([f[o], f[o + 1], f[o + 2], u[o + 6], u[o + 7]]); } return n; });
    for (const b of [id[1], id[2]]) { const x = find(id[0]), y = find(b); if (x !== y) root[y] = x; } tris.push(id);
  }
  const list = new Map();
  for (const t of tris) {
    const r = find(t[0]); let s = list.get(r); if (!s) list.set(r, s = {mat: p.materials[pts[t[0]][3]].name, part: partOf(pts[t[0]][4]), leaf: leafOf(pts[t[0]][4]), lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], n: [0, 0, 0], area: 0, tris: 0});
    const [a, b, c] = t.map(k => pts[k]), e = [0, 1, 2].map(k => b[k] - a[k]), g = [0, 1, 2].map(k => c[k] - a[k]), n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], area = Math.hypot(...n) / 2;
    s.area += area; s.tris++; const sign = n[2] * s.n[2] + n[1] * s.n[1] + n[0] * s.n[0] < 0 ? -1 : 1; for (let k = 0; k < 3; k++) { s.n[k] += sign * n[k] / 2; for (const q of [a, b, c]) { s.lo[k] = Math.min(s.lo[k], q[k]); s.hi[k] = Math.max(s.hi[k], q[k]); } }
  }
  return [...list.values()];
}
const open = name => { const b = readFileSync(dir + name), a = b.buffer; return {u: new Uint32Array(a, b.byteOffset, b.length >> 2), f: new Float32Array(a, b.byteOffset, b.length >> 2)}; };
const R = v => Math.round(v * 1e3) / 1e3, all = [];
const keep = (s, more = {}) => { if (s.area < .004) return; const n = Math.hypot(...s.n) || 1; all.push({part: p.parts[s.part]?.id ?? s.part, mat: s.mat, leaf: s.leaf, lo: s.lo.map(R), hi: s.hi.map(R), n: s.n.map(v => R(v / n)), area: R(s.area), flat: R(n / s.area), tris: s.tris, ...more}); };
{ const g = open('geometry.bin'); for (const s of sheets(g, p.vertices, 0, p.indices)) keep(s); }
{
  const k = open('kinds.bin'), spots = open('spots.bin'), made = new Map();
  p.stands.forEach(s => {
    const kind = p.kinds.list[s.kind], r = kind.ranges[0]; if (!r) return; if (!made.has(s.kind)) made.set(s.kind, sheets(k, p.kinds.vertices, r.from, r.count)); const list = made.get(s.kind); if (!list.length) return;
    for (let i = s.first; i < s.first + s.count; i++) {
      const o = i * 20, q = [0, 1, 2, 3, 4, 5, 6].map(n => spots.f[o + n]), [c, d] = [Math.cos(q[3]), Math.sin(q[3])];
      for (const s of list) {
        const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let m = 0; m < 8; m++) { const x = (m & 1 ? s.hi : s.lo)[0] * q[4], y = (m & 2 ? s.hi : s.lo)[1] * q[5], z = (m & 4 ? s.hi : s.lo)[2] * q[6], P = [q[0] + x * c - y * d, q[1] + x * d + y * c, q[2] + z]; for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], P[a]); hi[a] = Math.max(hi[a], P[a]); } }
        const nx = s.n[0] * Math.sign(q[4]), ny = s.n[1] * Math.sign(q[5]); keep({...s, lo, hi, part: partOf(spots.u[o + 7]), n: [nx * c - ny * d, nx * d + ny * c, s.n[2]]}, {kind: kind.name ?? kind.id ?? s.kind});
      }
    }
  });
}
writeFileSync(out + 'drawn.json', '[' + all.map(s => JSON.stringify(s)).join(',\n') + ']\n');
console.log(`${all.length} sheets of glass in ${pack}`);
