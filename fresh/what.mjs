// What is that in the picture? Names what a view shows at given places of the
// picture: the part, its material, where it is and the light baked there.
//   node fresh/what.mjs <pack> <view> <u,v> [<u,v> ...] [--size 1280x720] [--through]
//   node fresh/what.mjs <pack> x,y,z:x,y,z <u,v> ...        from an eye to a target
// u,v: 0 to 1 from the upper left corner, or pixels of --size when above 1.
// --through also names the next four surfaces behind it: a wall in front of a wall.
// Reads the package only: no page, a few seconds. Doors stand as they were built.
import {readFileSync} from 'node:fs';
import {Solid} from './app/solid.ts';

const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a.splice(i, 2)[1]; }, flag = k => { const i = a.indexOf('--' + k); return i >= 0 && !!a.splice(i, 1); };
const size = opt('size', '1280x720').split('x').map(Number), through = flag('through'), [name, from, ...at] = a;
if (!at.length) { console.log('node fresh/what.mjs <pack> <view | x,y,z:x,y,z> <u,v> [<u,v> ...] [--size 1280x720] [--through]'); process.exit(1); }
const dir = new URL(`../public/${name}/`, import.meta.url), raw = n => { const b = readFileSync(new URL(n, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), geo = raw('geometry.bin'), kinds = raw('kinds.bin'), solid = new Solid(pack, geo, kinds, raw('spots.bin')), light = new Uint8Array(raw('light.bin'));
const sub = (p, q) => p.map((v, i) => v - q[i]), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], norm = p => { const l = Math.hypot(...p); return p.map(v => v / l); };

const [e, t] = from.split(':'), view = t ? {eye: e.split(',').map(Number), target: t.split(',').map(Number)} : pack.views[from];
if (!view) { console.error(`${name} has no view ${from}. It has: ${Object.keys(pack.views).join(', ')}`); process.exit(1); }
if (view.crop || view.focal) { console.error('This view is a photograph\'s own camera: give an eye and a target instead.'); process.exit(1); }
const ahead = norm(view.forward ?? sub(view.target, view.eye)), right = norm(cross(ahead, view.up ?? [0, 0, 1])), up = cross(right, ahead), tan = Math.tan((view.fov ?? 62) * Math.PI / 360);

const f = p => p.map(v => v.toFixed(2)).join(', '), lit = (v, o) => { const w = 2 ** (light[v * 8 + o + 3] - 136); return [0, 1, 2].map(i => light[v * 8 + o + i] * w); };
function tell(hit, eye, way) {
  const p = eye.map((v, i) => v + way[i] * hit.t), part = pack.parts[hit.part], mesh = hit.kind ? {b: kinds, nv: pack.kinds.vertices, ni: pack.kinds.indices} : {b: geo, nv: pack.vertices, ni: pack.indices};
  const I = new Uint32Array(mesh.b, mesh.nv * 32, mesh.ni).subarray(solid.corner, solid.corner + 3), F = new Float32Array(mesh.b, 0, mesh.nv * 8), U = new Uint32Array(mesh.b, 0, mesh.nv * 8), mat = pack.materials[U[I[0] * 8 + 6]];
  const lines = [`${part.id}  "${part.name}"${hit.kind ? `  object ${hit.kind}` : ''}  ${part.status}${part.region ? `, region ${part.region}` : ''}`, `  at ${f(p)}, ${hit.t.toFixed(2)} m away; material ${mat.name}${mat.store ? ` (store/${mat.store})` : ''}`];
  if (!hit.kind) { // light lies at the corners; an object's is its own and that of its place together
    const c = [...I].map(v => [F[v * 8], F[v * 8 + 1], F[v * 8 + 2]]), n = cross(sub(c[1], c[0]), sub(c[2], c[0])), n2 = dot(n, n), w = [0, 1, 2].map(i => dot(cross(sub(c[(i + 2) % 3], c[(i + 1) % 3]), sub(p, c[(i + 1) % 3])), n) / n2);
    const sum = o => [0, 1, 2].map(k => w.reduce((s, x, i) => s + x * lit(I[i], o)[k], 0)), far = Math.max(...[0, 1, 2].map(i => Math.hypot(...sub(c[i], c[(i + 1) % 3]))));
    lines.push(`  light by day ${sum(0).map(v => v.toPrecision(2)).join(' ')}, of lamps ${sum(4).map(v => v.toPrecision(2)).join(' ')}; triangle up to ${far.toFixed(2)} m, facing ${f(norm(n))}${dot(n, way) > 0 ? ' (seen from BEHIND)' : ''}`);
  }
  return {p, text: lines.join('\n')};
}
for (const q of at) {
  let [u, v] = q.split(',').map(Number); if (u > 1 || v > 1) { u /= size[0]; v /= size[1]; }
  const x = (2 * u - 1) * tan * size[0] / size[1], y = (1 - 2 * v) * tan, way = norm(ahead.map((d, i) => d + right[i] * x + up[i] * y)); let eye = view.eye;
  console.log(`\n${q}`);
  for (let n = through ? 5 : 1; n; n--) { const hit = solid.cast(eye, way, 2000); if (!hit) { console.log('  nothing: sky or sea'); break; } const r = tell(hit, eye, way); console.log(r.text); eye = r.p; }
}
