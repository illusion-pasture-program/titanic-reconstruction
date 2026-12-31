// Daylight in rooms that have no window: worst first. By day such a room should
// live on its lamps, and on what little comes through an open door.
//   node fresh/bake/tools/windowless.mjs <pack> [deck or room] [--over 1e-4] [--light other.bin] [--show 40]
// For each room: its walls (m2) lit above `over`, the brightest place and the
// part it lies on, and the middle of all its walls. A bright place far above the
// middle is a leak; a room bright all over has a window the plan does not know.
// The leaves of doors are left out of the light, for they swing: a room beside
// one with a window is lit as through an open door. That is no leak. DOOR marks
// rooms with a doorway to a room that has daylight of its own.
// As a test: ends with 1 if any room has more than .05 m2 above `over` and ten
// times above its own middle.
import {readFileSync} from 'node:fs';
import {plan, rooms, roomOf, inside, headAt} from '../../ship/plan.mjs';
import {OPEN} from '../../within.mjs';
import {partOf} from '../../app/bits.ts';

const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a.splice(i, 2)[1]; };
const over = +opt('over', 1e-4), other = opt('light'), show = +opt('show', 40), [name, only] = a, dir = new URL(`../../../public/${name}/`, import.meta.url);
const GLASS = /skylight|dome|well|hatch|casing|uptake|trunk|staircase|stairs|entrance|promenade|deck space/i;

// Rooms with no window of their own.
const near = (p, q, x, y) => { const e = [q[0] - p[0], q[1] - p[1]], l = e[0] ** 2 + e[1] ** 2, t = Math.max(0, Math.min(1, ((x - p[0]) * e[0] + (y - p[1]) * e[1]) / (l || 1))); return Math.hypot(p[0] + e[0] * t - x, p[1] + e[1] * t - y); };
const sunny = m => m.walls.some(w => w.openings.some(o => o.type === 'window')) || plan.ports.some(p => p.d === m.d && m.walls.some(w => near(w.p, w.q, p.x, p.y) < 1.6)); // towards the ends the side leans out over the room
const byDeck = Object.groupBy(rooms.map(r => { const m = roomOf(r.id); m.d ??= r.d; return m; }), m => m.d);
const open = m => m.walls.some(w => w.openings.some(o => {
  if (o.type !== 'door') return false;
  const k = (o.a + o.b) / 2 / w.length, x = w.p[0] + (w.q[0] - w.p[0]) * k, y = w.p[1] + (w.q[1] - w.p[1]) * k, e = [(w.q[0] - w.p[0]) / w.length * .3, (w.q[1] - w.p[1]) / w.length * .3];
  return byDeck[m.d].some(q => q.id !== m.id && [-1, 1].some(s => inside(q.ring, x - e[1] * s, y + e[0] * s)) && sunny(q));
}));
const list = [], cells = new Map(), CELL = 6, key = (x, y) => Math.floor(x / CELL) * 4096 + Math.floor(y / CELL);
for (const r of rooms) {
  const words = `${r.purpose} ${r.name}`; if (OPEN.test(words) || GLASS.test(words)) continue;
  const m = roomOf(r.id); if (only && r.d !== only && r.id !== only || m.height > 4) continue;
  if (sunny(m)) continue;
  const one = {id: r.id, door: open(m), d: r.d, ring: m.ring, lo: m.z + .05, hi: m.z + m.height - .05, area: 0, all: [], most: 0}; list.push(one);
  const [x0, y0, x1, y1] = m.box;
  for (let x = Math.floor(x0 / CELL); x <= Math.floor(x1 / CELL); x++) for (let y = Math.floor(y0 / CELL); y <= Math.floor(y1 / CELL); y++) { const k = x * 4096 + y; cells.has(k) ? cells.get(k).push(one) : cells.set(k, [one]); }
}

const pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), geo = readFileSync(new URL('geometry.bin', dir)), light = readFileSync(other ?? new URL('light.bin', dir));
const nv = pack.vertices, F = new Float32Array(geo.buffer, geo.byteOffset, nv * 8), U = new Uint32Array(geo.buffer, geo.byteOffset, nv * 8), I = new Uint32Array(geo.buffer, geo.byteOffset + nv * 32, pack.indices);
const day = i => { const o = i * 8; return light[o + 3] ? Math.max(light[o], light[o + 1], light[o + 2]) * 2 ** (light[o + 3] - 136) : 0; };
for (let t = 0; t < I.length; t += 3) {
  const v = [I[t], I[t + 1], I[t + 2]], p = v.map(i => [F[i * 8], F[i * 8 + 1], F[i * 8 + 2]]), e = p[1].map((x, k) => x - p[0][k]), f = p[2].map((x, k) => x - p[0][k]);
  const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n); if (l < 1e-6 || Math.abs(n[2]) > .5 * l) continue;
  const q = Math.min(8, Math.max(1, Math.ceil(Math.sqrt(l) / .15))), c = v.map(day), each = l / 2 / (q * q);
  for (let i = 0; i < q; i++) for (let j = 0; j < 2 * (q - i) - 1; j++) {
    const s = j % 2, u = (i + (s ? 2 : 1) / 3) / q, w = ((j - s) / 2 + (s ? 2 : 1) / 3) / q, at = p[0].map((x, k) => x + e[k] * u + f[k] * w), x = at[0] + n[0] / l * .1, y = at[1] + n[1] / l * .1;
    const r = cells.get(key(x, y))?.find(r => at[2] > r.lo && at[2] < r.hi && inside(r.ring, x, y)); if (!r || !inside(r.ring, at[0], at[1])) continue;
    // Nor what lies over the head of the room where the deck above has sunk with the
    // sheer, nor a bulkhead behind the room's own lining, which stands .05 off the line.
    if (r.d !== 'boat' && at[2] > headAt(r.d, at[0]) - .02 || r.ring.some((g, k) => near(g, r.ring[(k + 1) % r.ring.length], ...at) < .045)) continue;
    // What lies in the hollow behind the lining of another wall is not the room.
    if (r.ring.some((g, k) => { const h = r.ring[(k + 1) % r.ring.length], d = near(g, h, ...at); return d < .06 && Math.abs((h[0] - g[0]) * n[0] + (h[1] - g[1]) * n[1]) > .5 * l * Math.hypot(h[0] - g[0], h[1] - g[1]); })) continue;
    const g = c[0] + (c[1] - c[0]) * u + (c[2] - c[0]) * w; r.all.push([g, each]); if (g > over) r.area += each;
    if (g > r.most) { r.most = g; r.at = at; r.part = pack.parts[partOf(U[v[0] * 8 + 7])].id; }
  }
}
const full = list.filter(r => r.all.length); let bad = 0;
for (const r of full) { r.all.sort((p, q) => p[0] - q[0]); let s = 0; const half = r.all.reduce((s, v) => s + v[1], 0) / 2; r.mid = r.all.find(v => (s += v[1]) >= half)[0]; r.leak = !r.door && r.area > .05 && r.most > 10 * r.mid; bad += r.leak; }
const lit = full.filter(r => r.area > .05).sort((p, q) => q.leak - p.leak || q.most - p.most);
console.log(`${name}: ${full.length} rooms without a window, ${lit.length} with walls above ${over}, of them ${bad} with a bright place ten times above their middle`);
for (const r of lit.slice(0, show)) console.log(`${r.leak ? 'LEAK' : r.door ? 'DOOR' : '    '} ${r.d.padEnd(5)} ${r.id.padEnd(44)} ${r.area.toFixed(2).padStart(6)} m2  most ${r.most.toExponential(1)} at ${r.at.map(v => v.toFixed(2)).join(' ')}  middle ${r.mid.toExponential(1)}  ${r.part}`);
if (bad) process.exitCode = 1;
