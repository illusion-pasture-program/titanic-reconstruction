// How far each leaf of the ship turns the way it is hung before it meets something: every door
// of the pack, by the page's own rule (app/leaf.ts). clash.mjs --check door asks whether a leaf
// could turn to either side; this asks about the side it does turn to.
//
//   node fresh/crew/door-swing.mjs <pack> [--box x0,y0,z0,x1,y1,z1] [--all]
//
// Lists the leaves that open less than 36 degrees either way or have to go against their
// hanging; with --all also those that only stop a little early, as at a berth.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {Solid} from '../app/solid.ts';
import {Doors} from '../app/doors.ts';
import {met, swing, ENOUGH, OPEN} from '../app/leaf.ts';
import {works} from '../ship/works.mjs';

const DEG = 180 / Math.PI;
export function openPack(name) {
  const dir = new URL(`../../public/${name}/`, import.meta.url), read = n => { const b = readFileSync(new URL(n, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), spots = read('spots.bin'), solid = new Solid(pack, read('geometry.bin'), read('kinds.bin'), spots); solid.warm();
  return {pack, solid, spots, doors: new Doors(pack, spots)};
}
// The doors of a pack that the page works as machines (app/works.ts, `ways`): their two edges at
// rest, the foot, the edge that is the hinge, and to which side the works turn the other. They have
// no second side to give way to.
export function machines(pack, spots) {
  const s = new Float32Array(spots), out = [];
  for (const g of pack.stands) {
    const part = pack.kinds.parts[pack.kinds.list[g.kind].part], p = part?.opens; if (!p) continue;
    const W = works(part.works), poses = Object.values(W.pose(W.at(W.drives.main.to))), to = ({X, Y, Z, o}, q) => [0, 1, 2].map(i => X[i] * q[0] + Y[i] * q[1] + Z[i] * q[2] + o[i]), far = (P, q) => Math.hypot(...to(P, q).map((v, i) => v - q[i]));
    // The part that carries the leaf holds one edge and takes the other round.
    const leaf = poses.map(P => ({P, d: p.map(q => far(P, q))})).filter(({d}) => Math.min(...d) < .15 && Math.max(...d) > .3)[0]; if (!leaf) throw Error(`${g.kind} opens, and nothing in it turns`);
    const h = leaf.d[0] < leaf.d[1] ? 0 : 1, e = [0, 1].map(i => p[1 - h][i] - p[h][i]), t = to(leaf.P, p[1 - h]).map((v, i) => v - p[h][i]), way = Math.sign(e[0] * t[1] - e[1] * t[0]);
    for (let n = g.first; n < g.first + g.count; n++) {
      const o = n * 20, c = Math.cos(s[o + 3]), k = Math.sin(s[o + 3]), [a, b] = p.map(q => [s[o] + q[0] * s[o + 4] * c - q[1] * s[o + 5] * k, s[o + 1] + q[0] * s[o + 4] * k + q[1] * s[o + 5] * c, s[o + 2] + q[2] * s[o + 6]]);
      out.push({kind: g.kind, a, b, hinge: (h ? b : a).slice(0, 2), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], long: Math.hypot(b[0] - a[0], b[1] - a[1]), way, works: true});
    }
  }
  return out;
}
// What was met, looked for by rays round the spot.
function named({pack, solid}, d, m) {
  if (!m) return null; const z = d.a[2] + m.h; let best = null;
  for (let k = 0; k < 16; k++) for (const e of [0, .02, -.02]) { const c = Math.cos(k * Math.PI / 8), s = Math.sin(k * Math.PI / 8), q = solid.cast([m.x - c * .04, m.y - s * .04, z + e], [c, s, 0], .08); if (q && (!best || q.t < best.t)) best = q; }
  return {...m, by: best ? best.kind ?? pack.parts[best.part].id : '?'};
}
export function swings(P, box = null) {
  const out = [];
  for (const d of [...P.doors.list, ...machines(P.pack, P.spots)]) {
    if (d.turning || d.long < .35 || box && [0, 1, 2].some(k => [...d.mid, d.a[2]][k] < box[k] || [...d.mid, d.a[2]][k] > box[k + 3])) continue;
    // One of which nobody knows the way opens away from the walker: to both sides.
    for (const way of d.way ? [d.way] : [1, -1]) { const own = met(d, P.solid, way); if (!own) { out.push({d, way, most: OPEN, own: null}); continue; } const s = d.works ? {way, most: own.angle} : swing(d, P.solid, way), other = met(d, P.solid, -way); out.push({d, way, ...s, own: named(P, d, own), turned: s.way !== way, stuck: s.way === way && own.angle < ENOUGH, other: named(P, d, other), way}); }
  }
  return out;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const name = process.argv[2] ?? 'fresh', at = process.argv.indexOf('--box'), P = openPack(name), all = swings(P, at > 0 ? process.argv[at + 1].split(',').map(Number) : null), f = v => v.toFixed(2);
  const show = all.filter(s => s.own && (s.stuck || s.turned || process.argv.includes('--all'))).sort((a, b) => a.own.angle - b.own.angle);
  for (const s of show) { const {d, own, other} = s, r = P.pack.rooms.find(r => d.mid[0] > r.lo[0] - .2 && d.mid[0] < r.hi[0] + .2 && d.mid[1] > r.lo[1] - .2 && d.mid[1] < r.hi[1] + .2 && Math.abs(r.lo[2] - d.a[2]) < .8), m = o => o ? `${Math.round(o.angle * DEG)} deg, ${o.by} ${f(o.t)} from the hinge, ${o.h} up` : 'free'; console.log(`${s.stuck ? 'STUCK ' : s.turned ? 'turned' : 'early '} ${d.mid.map(f)},${f(d.a[2])} ${f(d.long)} wide${d.way ? '' : ' (either way)'} | ${m(own)} | other way ${m(other)} | ${r?.name ?? ''}`); }
  const n = k => all.filter(s => s[k]).length; console.log(`${all.length} swings: ${n('stuck')} stuck both ways, ${n('turned')} against their hanging, ${all.filter(s => s.own && !s.stuck && !s.turned).length} stop early`);
}
