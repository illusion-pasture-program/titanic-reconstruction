// What polished things mirror: the room they stand in, the room a ray runs into
// through an open doorway, and what stood on the last frame.
//
// The shader gets a short list of rooms, each with its picture, and the open
// doorways between them. It reads them in `around()` and `lastSeen()` of
// scene.wgsl. Only rooms of `pack.probes` have a picture.
import type {Vec3} from '../../src/engine/math';
import {SIZE as WASH} from './wash.ts';

export interface Probe { lo: Vec3; hi: Vec3; probe: Vec3; plain?: boolean } // plain: from everyRoom()
// A cabin behind its shut door is nobody's business until one stands before it:
// walking a passage would otherwise have a picture drawn in every single frame.
// The picture of a room takes in what stands within 40 m. A passage is longer:
// where the picture broke off, noon sky stood in its ends and lay as a blue
// shine on every door (#2111). So what lies in line with a long room counts too.
export const inLine = (p: {lo: number[]; hi: number[]}, b: {lo: number[]; hi: number[]}) => {
  const size = p.hi.map((v, i) => v - p.lo[i]), k = size.indexOf(Math.max(...size));
  return size[k] > 40 && [0, 1, 2].every(i => i === k || b.lo[i] < p.hi[i] + 1 && b.hi[i] > p.lo[i] - 1);
};
export const reachOf = (p: Probe, reach: number) => p.plain ? Math.min(reach, 2.5) : reach;
interface Leaf { a: Vec3; b: Vec3; angle: number }
export interface Doorway { a: Vec3; b: Vec3; rooms: [number, number] }

export const HANDS = 2, ROOMS = 4, DOORWAYS = 8, HIGH = 2.03; // height of a doorway: leaves of the plan are 6 ft 8 in
// Where the list lies in the frame's numbers, after the ship's directions.
export const AT = {last: 148, size: 164, rooms: 168, doorways: 168 + ROOMS * 12, wash: 168 + ROOMS * 12 + DOORWAYS * 8, hands: 168 + ROOMS * 12 + DOORWAYS * 8 + WASH, end: 168 + ROOMS * 12 + DOORWAYS * 8 + WASH + HANDS * 8}; // `wash`: wash.ts; `hands`: lamps a visitor has switched on

const within = (p: Probe, q: Vec3, pad = 0) => q.every((v, i) => v > p.lo[i] - pad && v < p.hi[i] + pad);
const away = (p: Probe, q: Vec3) => Math.hypot(...q.map((v, i) => Math.max(p.lo[i] - v, 0, v - p.hi[i])));
const ajar = (l: Leaf) => Math.abs(l.angle) > .15;

const inRing = (ring: number[][], x: number, y: number) => { let q = false; ring.forEach((p, i) => { const n = ring[(i + 1) % ring.length]; if ((p[1] > y) !== (n[1] > y) && x < p[0] + (n[0] - p[0]) * (y - p[1]) / (n[1] - p[1])) q = !q; }); return q; };
const toWall = (ring: number[][], x: number, y: number) => Math.min(...ring.map((p, i) => { const q = ring[(i + 1) % ring.length], ex = q[0] - p[0], ey = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * ex + (y - p[1]) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(x - p[0] - ex * t, y - p[1] - ey * t); }));
// The middle of the box of an L-shaped cabin may lie in the cabin next door. So
// it was with e-2s18, which has no window: it mirrored its neighbour's daylight,
// thousands of times brighter than its own lamp, and the mahogany turned white
// (#2182). A picture is taken from inside its room: from the place farthest from
// the walls, and of such places from the one nearest to where it was asked for.
export function inside(p: Probe, rooms: {ring: number[][]; lo: number[]; hi: number[]}[]): Probe {
  const same = (r: {lo: number[]; hi: number[]}) => { const o = [0, 1].map(k => Math.max(0, Math.min(p.hi[k], r.hi[k]) - Math.max(p.lo[k], r.lo[k]))), both = o[0] * o[1], size = (b: {lo: number[]; hi: number[]}) => (b.hi[0] - b.lo[0]) * (b.hi[1] - b.lo[1]); return Math.abs(p.lo[2] - r.lo[2]) < 1 ? both / (size(p) + size(r) - both) : 0; };
  let own: {ring: number[][]} | undefined, best = .7; for (const r of rooms) { const s = same(r); if (s > best) { best = s; own = r; } }
  if (!own || inRing(own.ring, p.probe[0], p.probe[1])) return p;
  let at: Vec3 = p.probe, most = 0;
  for (let x = p.lo[0] + .05; x < p.hi[0]; x += .1) for (let y = p.lo[1] + .05; y < p.hi[1]; y += .1) {
    if (!inRing(own.ring, x, y)) continue;
    const worth = Math.min(toWall(own.ring, x, y), 1.5) - .05 * Math.hypot(x - p.probe[0], y - p.probe[1]); if (worth > most) { most = worth; at = [x, y, p.probe[2]]; }
  }
  return {...p, probe: at};
}

// Trades name the rooms they furnish; every other room of the plan with a plain
// outline gets its picture here. Until 23 December an ordinary cabin had none,
// and each looking-glass in it was a blank grey pane. Left out are rooms a trade
// has named, long passages, and outlines a box does not fit.
export function everyRoom(named: Record<string, Probe>, rooms: {id: string; purpose?: string; ring: number[][]; lo: number[]; hi: number[]}[] = []): Record<string, Probe> {
  const out: Record<string, Probe> = Object.fromEntries(Object.entries(named).map(([n, p]) => [n, inside(p, rooms)])), own = Object.values(named);
  for (const r of rooms) {
    const [x0, y0, z0] = r.lo, [x1, y1, z1] = r.hi, long = Math.max(x1 - x0, y1 - y0), wide = Math.min(x1 - x0, y1 - y0), box = long * wide;
    let area = 0; r.ring.forEach((p, i) => { const q = r.ring[(i + 1) % r.ring.length]; area += (p[0] * q[1] - q[0] * p[1]) / 2; });
    if (/promenade(?! access)|open deck|well deck|weather/.test(r.purpose ?? '') || wide < 1.1 || box > 120 || long > wide * 5 || Math.abs(area) < box * .72 || !(z1 - z0 > 1.8)) continue;
    const mid: Vec3 = [(x0 + x1) / 2, (y0 + y1) / 2, z0 + 1.6]; if (own.some(p => within(p, mid))) continue;
    out[r.id] ??= {lo: [x0, y0, z0], hi: [x1, y1, z1], probe: mid, plain: true};
  }
  return out;
}
// The room an eye stands in. Rooms share walls and one may lie within another:
// the smallest that holds it, else one whose wall it stands against.
export function roomAt(probes: Record<string, Probe>, eye: Vec3): string | undefined {
  let best: string | undefined, least = Infinity;
  for (const pad of [0, .3]) { for (const n in probes) { const p = probes[n], size = (p.hi[0] - p.lo[0]) * (p.hi[1] - p.lo[1]); if (size < least && within(p, eye, pad)) { best = n; least = size; } } if (best) return best; }
  return undefined;
}

// The rooms on both sides of a leaf, by a step to each side of the wall.
export function sides(l: Leaf, probes: Record<string, Probe>, names = Object.keys(probes)): [string | undefined, string | undefined] {
  const ex = l.b[0] - l.a[0], ey = l.b[1] - l.a[1], long = Math.hypot(ex, ey) || 1, z = (l.a[2] + l.b[2]) / 2 + 1;
  const at = (s: number): Vec3 => [(l.a[0] + l.b[0]) / 2 - ey / long * s, (l.a[1] + l.b[1]) / 2 + ex / long * s, z];
  return [names.find(n => within(probes[n], at(.3))), names.find(n => within(probes[n], at(-.3)))];
}

// Rooms worth a picture for an eye at this place: its own, then what lies behind
// open doors of a room already chosen, then the nearest.
export function choose(probes: Record<string, Probe>, leaves: Leaf[], eye: Vec3, own: string | undefined, reach: number): string[] {
  const near = Object.keys(probes).filter(n => away(probes[n], eye) < reachOf(probes[n], reach) && probes[n].lo[2] < eye[2] + .5 && probes[n].hi[2] > eye[2] - 1.2), out = own ? [own] : [];
  const pairs = leaves.filter(l => ajar(l) && Math.hypot(l.a[0] - eye[0], l.a[1] - eye[1]) < reach * 2).map(l => sides(l, probes, near));
  for (const n of out) for (const [a, b] of pairs) { const o = a === n ? b : b === n ? a : undefined; if (o && !out.includes(o)) out.push(o); }
  for (const n of near.sort((a, b) => away(probes[a], eye) - away(probes[b], eye))) if (!out.includes(n)) out.push(n);
  return out.slice(0, ROOMS);
}

export function doorways(names: string[], probes: Record<string, Probe>, leaves: Leaf[], eye: Vec3): Doorway[] {
  const out: (Doorway & {far: number})[] = [];
  for (const l of leaves) {
    if (!ajar(l)) continue;
    const [a, b] = sides(l, probes, names); if (!a || !b || a === b) continue;
    out.push({a: l.a, b: l.b, rooms: [names.indexOf(a), names.indexOf(b)], far: Math.hypot(l.a[0] - eye[0], l.a[1] - eye[1])});
  }
  return out.sort((a, b) => a.far - b.far).slice(0, DOORWAYS);
}

// Keeps the depth of a frame for the next one: half as large, one sample, half
// the bits. A search through the real one, four samples each, cost ten times as much.
export const SMALL: GPUTextureFormat = 'r16float';
export function keeper(d: GPUDevice): (enc: GPUCommandEncoder, from: GPUTexture, to: GPUTexture) => void {
  const module = d.createShaderModule({code: `
    @group(0) @binding(0) var t: texture_depth_multisampled_2d;
    @vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.0, 1.0); }
    @fragment fn fs(@builtin(position) p: vec4f) -> @location(0) vec4f { return vec4f(textureLoad(t, vec2i(p.xy) * 2, 0), 0.0, 0.0, 1.0); }`});
  const pipe = d.createRenderPipeline({layout: 'auto', vertex: {module}, fragment: {module, targets: [{format: SMALL}]}});
  return (enc, from, to) => {
    const p = enc.beginRenderPass({colorAttachments: [{view: to.createView(), loadOp: 'clear', storeOp: 'store'}]});
    p.setPipeline(pipe); p.setBindGroup(0, d.createBindGroup({layout: pipe.getBindGroupLayout(0), entries: [{binding: 0, resource: from.createView()}]})); p.draw(3); p.end();
  };
}

// Writes the list into the numbers of the frame. `picture` says where in the
// array a room lies and in which unit of light it was drawn; a room without a
// picture yet is left out. `unit` is that of this frame.
export function write(f: Float32Array, names: string[], probes: Record<string, Probe>, picture: (n: string) => {layer: number; unit: number} | undefined, leaves: Leaf[], eye: Vec3, unit = 1) {
  const have = names.filter(n => picture(n));
  for (let i = 0; i < ROOMS; i++) {
    const n = have[i], o = AT.rooms + i * 12; if (!n) { f.set([1, 1, 1, -1, 0, 0, 0, 0, 0, 0, 0, 0], o); continue; }
    const p = probes[n], c = picture(n)!; f.set([...p.lo, c.layer, ...p.hi, unit / c.unit, ...p.probe, 0], o);
  }
  const ways = doorways(have, probes, leaves, eye);
  for (let i = 0; i < DOORWAYS; i++) {
    const w = ways[i], o = AT.doorways + i * 8;
    f.set(w ? [w.a[0], w.a[1], Math.min(w.a[2], w.b[2]), w.rooms[0], w.b[0], w.b[1], Math.max(w.a[2], w.b[2]) + HIGH, w.rooms[1]] : [0, 0, 0, -9, 0, 0, 0, -9], o);
  }
  f[AT.size + 3] = ways.length;
}
