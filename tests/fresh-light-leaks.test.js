// Light that comes where none can: walk-2, notes 66 to 184 on glowing strips, pale bars and wedges.
//
//   node --test tests/fresh-light-leaks.test.js              the modules, about half a minute
//   PACK=fresh-v8 node --test tests/fresh-light-leaks.test.js   and a built pack with its light
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {write} from '../fresh/write.mjs';
import {APART, Ship} from '../fresh/ship/core.mjs';
import {MODULES, assemble} from '../fresh/ship/modules.mjs';
import {claimed} from '../fresh/ship/claims.mjs';
import {at, crossings as wallsCross} from '../fresh/ship/cabins.mjs';
import {above, deckZ, headAt, plan, roomOf} from '../fresh/ship/plan.mjs';
import {lightOf} from '../fresh/ship/structure/lights.mjs';
import {MATERIALS} from '../fresh/ship/materials.mjs';
import {finer} from '../fresh/ship/finer.mjs';
import {foreEnd, half, topAt} from '../fresh/ship/sheets.mjs';
import {bare, boxed, hole, seat, shown, skin, wallFrame} from '../fresh/ship/lights-inside.mjs';
import {seen} from '../fresh/ship/looks-out.mjs';
import {KNEE} from '../fresh/ship/structure/side.mjs';
import {sectionUnder} from '../fresh/ship/steel.mjs';
import {beamsOver} from '../fresh/ship/bare-steel.mjs';
import {bareBeam} from '../fresh/ship/trades/ceilings.mjs';
import {netHalf} from '../fresh/ship/hull.mjs';
import {opening} from '../fresh/ship/funnels.mjs';
import {door} from '../fresh/ship/fittings.mjs';
import {shows, spots} from '../fresh/app/lanterns.ts';
import {funnelOf} from '../fresh/ship/props/_funnel.mjs';
import {BELOW, atSkin, closed, untraced} from '../fresh/closed.mjs';
import {crossings, cut, whole} from '../fresh/cut.mjs';
import {partOf} from '../fresh/app/bits.ts';
import {present} from '../fresh/app/forms.ts';

let ship; const built = async () => { if (!ship) { ship = new Ship(); await assemble(ship, {only: ['hull', 'front', 'upper']}); } return ship; };
/** All meetings of an upright or level line with triangles of some parts: how far along it. */
const kept = new Map(), few = (s, ids) => { if (!kept.has(ids.source)) { const own = new Set(s.parts.flatMap((p, i) => ids.test(p.id) ? [i] : [])), l = []; for (let i = 0; i < s.idx.length; i += 3) if (own.has(s.vpart[s.idx[i]])) l.push(i); kept.set(ids.source, l); } return kept.get(ids.source); };
function meets(s, ids, o, d) {
  const out = [], x0 = o[0];
  for (const i of few(s, ids)) {
    const [a, b, c] = [0, 1, 2].map(k => s.idx[i + k] * 3), p0 = s.pos[a], p1 = s.pos[b], p2 = s.pos[c]; if (p0 < x0 - 1e-6 && p1 < x0 - 1e-6 && p2 < x0 - 1e-6 || p0 > x0 + 1e-6 && p1 > x0 + 1e-6 && p2 > x0 + 1e-6) continue; // no line runs fore and aft
    const P = q => [s.pos[q], s.pos[q + 1], s.pos[q + 2]], A = P(a), u = P(b).map((v, k) => v - A[k]), v = P(c).map((w, k) => w - A[k]), p = [d[1] * v[2] - d[2] * v[1], d[2] * v[0] - d[0] * v[2], d[0] * v[1] - d[1] * v[0]], det = u[0] * p[0] + u[1] * p[1] + u[2] * p[2]; if (Math.abs(det) < 1e-12) continue;
    const t = o.map((w, k) => w - A[k]), x = (t[0] * p[0] + t[1] * p[1] + t[2] * p[2]) / det; if (x < -1e-6 || x > 1 + 1e-6) continue; const q = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], y = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (y < -1e-6 || x + y > 1 + 1e-6) continue;
    const r = (v[0] * q[0] + v[1] * q[1] + v[2] * q[2]) / det; if (r > 0) out.push(r);
  }
  return out.sort((a, b) => a - b);
}

test('her bottom is closed on both sides of the keel, from the stern frame to the bow', async () => {
  // Abaft x 11 a slot up to .30 wide stood open: the day came in by it as far as the bulkheads of the tunnels.
  const s = await built(), open = [];
  for (let x = 5.6; x < 236; x += x < 14 ? .5 : 6) for (const y of [.03, .08, .14, .2, .3, .45]) for (const k of [-1, 1]) if (!meets(s, /^hull\//, [x, k * y, -4], [0, 0, 1]).length) open.push(`x ${x.toFixed(1)} y ${(k * y).toFixed(2)}`);
  assert.deepEqual(open.slice(0, 12), [], `${open.length} places open to the sea`);
});

test('the inner skin of the hull goes on to the stem', async () => {
  // Beyond x 258 one stood behind the bare plates, which have the light of the sky.
  const s = await built(), bare = [];
  for (const z of [18, 21, 23, 24.2]) for (const x of [258.3, 258.7, 259, 259.3]) for (const k of [-1, 1]) { if (x > foreEnd(z) - .25) continue; /* the two skins meet .2 abaft the stem */ const m = meets(s, /^hull\/(inside|white|black)$/, [x, 0, z], [0, k, 0]), i = meets(s, /^hull\/inside$/, [x, 0, z], [0, k, 0]); if (m.length && (!i.length || i[0] > m[0] + 1e-6)) bare.push(`x ${x} z ${z} ${k < 0 ? 'starboard' : 'port'}`); }
  assert.deepEqual(bare, []);
});

test('from no place at her ends does a ray get out: the stem at every deck, the peak store aft', async () => {
  // Note 173: day stood in at the tip of the bow, down the stem, along deck B and round the foot of the anchor's
  // well. Rays all round from the middle line; before x 253.2 the forecastle has side lights, and those are no leaks.
  const s = await built(), open = [], ask = (e, counts) => { for (const p of seen(s, e, 30000).at) if (counts(+p.split(' ')[0])) open.push(`from ${e} at ${p}`); };
  for (const x of [258.4, 257.6, 256, 254]) ask([x, .02, 24.2], x => x > 253.2);
  for (const x of [257.6, 254, 250]) for (const z of [18.7, 15.9, 13.2, 10.6]) ask([x, .02, z], x => x > 250);
  for (const x of [256, 254, 251]) ask([x, .02, 5.5], () => true);
  for (const x of [1.5, 3.5]) ask([x, .02, 11.1], x => x < 5.1);
  assert.deepEqual(open.slice(0, 8), [], `${open.length} rays get out`);
});

test('deck B closes against the shell from below, under forecastle and poop', async () => {
  // Under the forecastle it ended 4 to 6 cm inside the shell and .7 m before the stem: note 173.
  const s = await built(), open = [];
  for (const x of [4, 8, 14, 20, 22, 224, 232, 240, 248, 254, 257, 258.5]) for (const k of [-1, 1]) for (const inn of [.02, .05]) { const z = deckZ('B', x) - .15, h = z + .05, y = Math.min(half(x, h), x < 30 ? netHalf(x, h) : 99) - inn; if (!meets(s, /^deck\/B$/, [x, k * y, z], [0, 0, 1]).some(t => t < .1)) open.push(`x ${x} y ${(k * y).toFixed(2)}`); }
  assert.deepEqual(open, []);
});

test('a bulkhead has corners in its plate at every stiffener', async () => {
  // They stood every 1.5 m wherever they fell, and the light of a lamp before one bay was drawn
  // past the stiffener into the next: the slivers of note 105.
  const s = await built(), ids = new Set(s.parts.flatMap((p, i) => /^hull\/bulkheads/.test(p.id) ? [i] : [])), webs = [], plates = [], span = (T, k) => [Math.min(...T.map(p => p[k])), Math.max(...T.map(p => p[k]))];
  for (let i = 0; i < s.idx.length; i += 3) { if (!ids.has(s.vpart[s.idx[i]])) continue;
    const T = [0, 1, 2].map(k => [...s.pos.slice(s.idx[i + k] * 3, s.idx[i + k] * 3 + 3)]), [x, y, z] = [0, 1, 2].map(k => span(T, k));
    if (y[1] - y[0] < .001 && x[1] - x[0] > .1 && x[1] - x[0] < .4 && z[1] - z[0] > 1) webs.push({x, y: y[0], z}); else if (x[1] - x[0] < .001 && y[1] - y[0] > .2 && z[1] - z[0] > .5) plates.push({x: x[0], y, z}); }
  const over = webs.filter(w => plates.some(p => Math.min(Math.abs(p.x - w.x[0]), Math.abs(p.x - w.x[1])) < .02 && p.y[0] < w.y - .03 && p.y[1] > w.y + .03 && p.y[1] - p.y[0] > .3 /* round holes for pipes the columns are .24 wide: that little cannot be seen */ && Math.min(p.z[1], w.z[1]) - Math.max(p.z[0], w.z[0]) > .5)).map(w => `x ${w.x[0].toFixed(2)} y ${w.y.toFixed(2)} z ${w.z[0].toFixed(1)}`);
  assert.ok(webs.length > 200, `${webs.length} webs found`); assert.deepEqual([...new Set(over)].slice(0, 12), [], `${over.length} of ${webs.length} webs before a plate that runs on behind them`);
});

test('the ceiling of a casing is parted where a funnel goes through it', async () => {
  // As one sheet its patches ran from the lit casing into the dark uptake, and the light with them: note 66.
  const s = new Ship(); await assemble(s, {only: ['machinery']}); const astray = []; let round = 0;
  const rings = [1, 2, 3, 4].map(opening), within = (r, p) => { let n = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > p[1] !== r[j][1] > p[1] && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) n = !n; return n; };
  for (let i = 0; i < s.idx.length; i += 3) {
    const v = [0, 1, 2].map(k => s.idx[i + k]); if (!/^machinery-casing-/.test(s.parts[s.vpart[v[0]]].id) || v.some(q => s.nrm[q * 3 + 2] > -.9)) continue;
    const p = v.map(q => [s.pos[q * 3], s.pos[q * 3 + 1]]), m = [0, 1].map(k => (p[0][k] + p[1][k] + p[2][k]) / 3), wide = Math.max(...p.map((a, k) => Math.hypot(a[0] - p[(k + 1) % 3][0], a[1] - p[(k + 1) % 3][1]))); if (wide < .15) continue; // a flange
    for (const r of rings) { const sides = p.map(q => within(r, m.map((c, k) => c + (q[k] - c) * .8))); if (sides.some(Boolean)) round++; if (new Set(sides).size > 1) astray.push(`${m.map(c => c.toFixed(2)).join(' ')} z ${s.pos[v[0] * 3 + 2].toFixed(3)} ${s.parts[s.vpart[v[0]]].id} ${p.map(q => q.map(c => c.toFixed(3)).join(',')).join(' ')}`); }
  }
  assert.ok(round > 20, `only ${round} pieces within a funnel looked at`); assert.deepEqual(astray.slice(0, 8), [], `${astray.length} pieces run across a funnel's wall`);
});

test('a sheet drawn from both sides has each side by itself, a small one one plane', () => {
  const lies = (wide, long = 1) => { const s = new Ship(); s.part({id: 't', name: 't', parent: null, material: 'white', evidence: 'none', status: 'inferred'}, g => g.loft([[[0, 0, 0], [wide, 0, 0]], [[0, long, 0], [wide, long, 0]]], {both: true})); return Array.from({length: s.pos.length / 3}, (_, i) => +(s.pos[i * 3 + 2] * s.nrm[i * 3 + 2]).toFixed(5)); };
  assert.deepEqual([...new Set(lies(1))].sort(), [0, APART]); assert.ok(lies(.05, .08).every(v => Math.abs(v) < 1e-9)); // out of the first, never into it
  assert.deepEqual([...new Set(lies(.02))].sort(), [0, APART / 2]); // the moulding of a door: note 83
});

test('each of the ship\'s lanterns is seen from afar in its own sector only, and fades with the distance', () => {
  const [mast, port, star] = ['el/masthead-light', 'el/side-light/port', 'el/side-light/starboard'], seen = a => [mast, port, star, 'el/stern-light'].map(f => Math.round(shows(f, a)));
  assert.deepEqual([[10], [-10], [100], [-100], [120], [-120], [180]].map(([a]) => seen(a).join('')), ['1100', '1010', '1100', '1010', '0001', '0001', '0001']);
  const at = d => spots([{p: [0, 0, 0], color: [1, .5, .1], power: 2, feed: mast}], [d, 0, 0], 1158, [1920, 1080]), [near, km, two] = [30, 1000, 2000].map(at);
  assert.equal(near.length, 0); /* there the lens itself is drawn */ assert.ok(Math.abs(km[4] / two[4] - 4) < 1e-3); assert.ok(km[3] * 1920 / 2 / 2.4 * 2 >= 1.5 - 1e-6, 'narrower than a dot and a half');
  assert.ok(km[4] > .5, 'too weak to see by night');
});

test('only walls and floors far over the exposure are held back, never glass, sky or a deck', () => {
  // The first easing made the dome and the panes of the great stairs flat and grey. The sums are those of the shader.
  const text = readFileSync(new URL('../fresh/app/post.wgsl', import.meta.url), 'utf8'), one = name => { const m = text.match(new RegExp(`let ${name} = ((?:mean|pow).+?);`)); assert.ok(m, name); return m[1]; };
  const sum = name => new Function('mean', 'U', 'far', 'pow', `return ${one(name)}`), eased = (a, near) => { const U = {look: {x: 1}, near: {z: near}}, far = sum('far')({a}, U); return sum('eased')(0, U, far, Math.pow); };
  for (const a of [0, .2, .5]) assert.ok(eased(a, 1) > .99, `${a} of the exposure: ${eased(a, 1)}`);
  assert.ok(eased(30, 1) < .1); assert.equal(eased(30, 0), 1); assert.ok(30 * eased(30, 1) > 1.05 * 3 * eased(3, 1), 'brighter stays brighter');
  assert.match(text, /mix\(1\.0, eased, solidAt\(px\)\)/); assert.match(text, /solidAt\(px: vec2i\) -> f32 \{ return clamp\(textureLoad\(hdr, px, 0\)\.a/); // by the alpha of the picture, from which glass takes away
  const page = readFileSync(new URL('../fresh/app/renderer.ts', import.meta.url), 'utf8'); assert.match(page, /fsDownFirst/);
});

test('no funnel comes out under its roof', async () => {
  // Its sunlit foot stood .01 below the plate over the boiler casing, a bright ring in the dark.
  const s = await built(), names = Object.keys(MATERIALS), low = [];
  for (const n of [1, 2, 3, 4]) {
    const F = funnelOf(n), p = s.parts.findIndex(q => q.id === (n === 1 ? 'front/funnel-1' : 'upper/funnel-' + n)); assert.ok(p >= 0, `no funnel ${n}`); let feet = 0;
    for (let i = 0; i < s.vpart.length; i++) if (s.vpart[i] === p && /buff/.test(names[s.vmat[i]])) { const q = [0, 1, 2].map(k => s.pos[i * 3 + k]), r = F.roof(q[0], q[1]); if (q[2] < r + .02) feet++; if (q[2] < r - .06) low.push(`funnel ${n} at ${q.map(v => v.toFixed(2))}, ${(r - q[2]).toFixed(3)} under the top of the roof`); }
    assert.ok(feet > 40, `the foot of funnel ${n} does not reach the roof`);
  }
  assert.deepEqual(low.slice(0, 8), [], `${low.length} points`);
});

// A floor 4 m long under a wall across its middle; lit on one side. `leg`: a table leg in place of the wall.
function floor({leg = false, dark = 0} = {}) {
  const P = [], I = [], L = [], quad = (ps, n, part, lit) => { const o = P.length; ps.forEach((p, i) => { P.push([p, n, part]); L.push(lit[i]); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  quad([[0, 0, 0], [4, 0, 0], [4, 3, 0], [0, 3, 0]], [0, 0, 127], 1, [100, dark, dark, 100]);
  const y0 = leg ? 1.4 : -.1, y1 = leg ? 1.5 : 3.1; for (const [x, n] of [[1.97, -127], [2.03, 127]]) quad([[x, y0, -.05], [x, y1, -.05], [x, y1, 2], [x, y0, 2]], [n, 0, 0], 2, [50, 50, 50, 50]);
  const b = Buffer.alloc(P.length * 32), light = Buffer.alloc(P.length * 8);
  P.forEach(([p, n, part], i) => { p.forEach((v, k) => b.writeFloatLE(v, i * 32 + k * 4)); n.forEach((v, k) => b.writeInt8(v, i * 32 + 12 + k)); b.writeFloatLE(p[0], i * 32 + 16); b.writeFloatLE(p[1], i * 32 + 20); b.writeUInt32LE(part, i * 32 + 28); if (L[i]) { light.fill(L[i], i * 8, i * 8 + 3); light[i * 8 + 3] = 128; } });
  return {points: b, light, I: Uint32Array.from(I), F: new Float32Array(b.buffer, b.byteOffset, P.length * 8), U: new Uint32Array(b.buffer, b.byteOffset, P.length * 8)};
}

test('a floor that runs through under a wall is parted there, each side in its own light', () => {
  const q = floor(), cuts = crossings({...q, clear: []}); assert.equal(cuts.length, 2);
  const area = (P, I) => { let a = 0; for (let t = 0; t < I.length; t += 3) { const [x, y, z] = [0, 1, 2].map(k => [0, 1].map(c => P.readFloatLE(I[t + k] * 32 + c * 4))); const s = (y[0] - x[0]) * (z[1] - x[1]) - (y[1] - x[1]) * (z[0] - x[0]); if (t < 6 || Math.abs(s) > 1e-9) a += s / 2; } return a; };
  const r = cut({...q, groups: [{from: 0, count: 6, a: 1}, {from: 6, count: q.I.length - 6}]}, cuts);
  assert.equal(r.groups[0].count, 18); assert.equal(r.groups[0].a, 1); assert.equal(r.groups[1].from, 18); assert.equal(r.vertices, q.light.length / 8 + 8);
  assert.ok(Math.abs(area(r.points, r.I.subarray(0, 18)) - 12) < 1e-4, 'the floor is as large as before, and faces the same way');
  for (let t = 0; t < 18; t += 3) { const at = [0, 1, 2].map(k => r.I[t + k]), X = at.map(i => r.points.readFloatLE(i * 32)), l = at.map(i => whole(r.light, i)); assert.ok(Math.max(...X) <= 2.001 || Math.min(...X) >= 1.999, 'no triangle on both sides'); assert.ok(Math.max(...l) - Math.min(...l) < 1e-9, 'one light in each'); assert.equal(partOf(r.points.readUInt32LE(at[0] * 32 + 28)), 1); }
});

test('a table leg parts nothing, nor a floor in one light', () => {
  assert.equal(crossings({...floor({leg: true}), clear: []}).length, 0); assert.equal(crossings({...floor({dark: 80}), clear: []}).length, 0);
});

test('below the side lights and in closed holds a trace of day is taken away, and only a trace', () => {
  assert.ok(closed([60, 0, 2])); assert.ok(!closed([60, 0, BELOW + .1])); assert.ok(closed([240, 0, 15], [{lo: [230, -5, 12], hi: [250, 5, 18]}]));
  const l = Buffer.from([90, 90, 90, 115, 7, 7, 7, 120, 90, 90, 90, 122, 7, 7, 7, 120]); assert.ok(untraced(l, 0)); assert.ok(!untraced(l, 8)); assert.deepEqual([...l], [0, 0, 0, 0, 7, 7, 7, 120, 90, 90, 90, 122, 7, 7, 7, 120]);
  // Against her plates all of it goes; half a metre further in a real leak is still left to be found, and so is one over that height.
  const y = half(231, 4); assert.ok(atSkin([231, -y + .1, 4], half)); assert.ok(!atSkin([231, y - .5, 4], half)); assert.ok(!atSkin([231, half(231, BELOW + .5) - .1, BELOW + .5], half)); assert.ok(untraced(l, 8, true)); assert.equal(l[11], 0);
});

test('what is not there now throws no shadow', () => {
  const s = {first: 10, count: 6}, but = (...gone) => present(s, n => gone.includes(n) ? false : n === 12 ? [1, 2, 3] : null);
  assert.deepEqual(but(), [[10, 6]]); assert.deepEqual(but(10, 13), [[11, 2], [14, 2]]); assert.deepEqual(but(15), [[10, 5]]); assert.deepEqual(but(10, 11, 12, 13, 14, 15), []);
});

test('a side whose ends face opposite ways can be halved beside a lamp', () => {
  // The middle had no direction at all, and the build stopped at the air shafts to the stokeholds.
  const s = new Ship(); s.part({id: 'a', name: 'a', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, g => { const v = [[[0, 0, 0], [1, 0, 0]], [[1, 0, 0], [-1, 0, 0]], [[0, 1, 0], [0, 0, 1]]].map(([p, n]) => g.vertex(p, n, [0, 0])); g.tri(...v); g.lamp([.5, .3, .5], [1, 1, 1], 1); g.lamp([.5, .3, -.5], [1, 1, 1], 1); g.lamp([.9, .1, .1], [1, 1, 1], 1); });
  assert.ok(finer(s).more > 3); for (let i = 0; i < s.nrm.length; i += 3) assert.ok(Math.abs(Math.hypot(s.nrm[i], s.nrm[i + 1], s.nrm[i + 2]) - 1) < .02, `point ${i / 3} faces nowhere`);
});

test('no bare beam runs out through the inside of the plating into the daylight', () => {
  // 1,539 of 11,076 ends did, and shone at the ship's side (note 160): their last points stood in the sun behind the skin.
  let ends = 0, short = 0; const out = [];
  for (const d of ['lowerOrlop', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A']) for (const b of beamsOver(d)) {
    if (b.shows !== 'bare') continue; const P = [], g = {mat() {}, tri() {}, vertex: p => P.push(p) - 1}; bareBeam(g, b); if (!P.length) continue; ends += 2;
    for (const [x, y, z] of P) { if (z > topAt(x)) continue; const net = netHalf(x, z), side = Math.min(half(x, z), Number.isFinite(net) ? net : Infinity) - skin(x, z); if (Math.abs(y) > side - .001 && side > .01) out.push(`${d} x ${x.toFixed(2)} y ${y.toFixed(2)}`); }
    // Drawn in, but to the plating and no further. Its flange lies slantwise to the side, so its nearest point counts.
    for (const [y, k] of [[b.y0, -1], [b.y1, 1]]) if (Math.abs(y) - Math.max(...P.map(p => p[1] * k)) * Math.sign(y * k) > .6) short++;
  }
  assert.ok(ends > 5000, `${ends} ends`); assert.deepEqual(out.slice(0, 8), [], `${out.length} points behind the plating`); assert.equal(short, 0, 'beams that end far from the side');
});

test('beside a lamp a cable stays whole, a ceiling and the edge of a plate are cut', () => {
  const make = quads => { const s = new Ship(); s.part({id: 'a', name: 'a', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, g => { for (const [o, u, v] of quads) g.quad(o, u, v, {step: 9}); }); s.lamps.push({p: [1, -.2, 1]}); return finer(s, {FOOT: 9}).more; };
  const cable = [0, .02].flatMap(y => [[[0, y, .8], [2, 0, 0], [0, 0, .02]]]), face = [[0, 0, .8], [2, 0, 0], [0, 1, 0]], edge = [[0, 0, .8], [2, 0, 0], [0, 0, -.01]];
  const lit = q => make([q]) || make([[q[0].map((v, k) => v + q[1][k]), q[1].map(v => -v), q[2]]]); // from whichever side the lamp stands
  assert.equal(cable.reduce((n, q) => n + lit(q), 0), 0); assert.ok(lit(face) > 10, `${lit(face)} on a ceiling`);
  const own = lit(face), both = [face, edge], turned = both.map(q => [q[0].map((v, k) => v + q[1][k]), q[1].map(v => -v), q[2]]), all = [[both[0], both[1]], [turned[0], both[1]], [both[0], turned[1]], [turned[0], turned[1]]].map(make);
  assert.ok(Math.max(...all) > own + 4, `the edge of a plate is cut with its face: ${all} for ${own}`);
});

test('a wall that runs on behind another has points on both sides of that one\'s face', async () => {
  // It ran .245 on into the hollow of the house, in the sun, and that lay on the last .67 m in sight (note 83).
  const wall = (base, e, right, a, b) => ({base, e, right, k: 1, runs: [{a, b}]}), side = wall([0, 0], [0, 1], [1, 0], 0, 4), end = wall([0, 3.8], [1, 0], [0, -1], -.1, 3);
  const v = wallsCross([side, end], side, 0, 4); assert.equal(v.length, 2, v.join()); assert.ok(v[0] > 3.7 && v[1] > 3.74 && v[1] < 3.751, v.join());
  assert.equal(wallsCross([side, {...end, base: [0, 4.02]}], side, 0, 4).length, 0, 'a plain corner has its point already'); assert.equal(wallsCross([side, wall([0, 3.8], [1, 0], [0, -1], 2, 3)], side, 0, 4).length, 0, 'it ends before it gets here');
  const s = new Ship(); await assemble(s, {only: ['hull', 'cabins']}); const wanted = new Set(); let n = 0;
  for (let i = 0; i < s.pos.length / 3; i++) { if (Math.abs(s.nrm[i * 3]) < .9) continue; const x = s.pos[i * 3], y = s.pos[i * 3 + 1], z = s.pos[i * 3 + 2]; if ((Math.abs(x - 178.444) < .01 || Math.abs(x - 179.495) < .01) && y > 6.6 && z > 28 && z < 31.5) { assert.ok(y < 6.8, `it stands out on the open deck: y ${y.toFixed(3)}`); if (y > 6.7) continue; n++; wanted.add(x.toFixed(1)); } }
  assert.equal(wanted.size, 2, `both walls of the passage to the officers' door: ${n} points`);
});

test('no ray goes by a deck door that is drawn shut', async () => {
  // A slot of 10 mm stood open down its hinge side: white lines round the leaf in the passage (note 83).
  const s = new Ship(); await assemble(s, {only: ['hull', 'front', 'upper', 'deck-windows']}); const M = Object.values(MATERIALS), doors = new Map();
  for (let i = 0; i < s.idx.length; i += 3) { const l = s.vleaf[s.idx[i]]; if (!l || s.parts[s.vpart[s.idx[i]]].id !== 'deck-windows/doors') continue; const e = doors.get(l) ?? doors.set(l, {lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9]}).get(l); for (let q = 0; q < 3; q++) for (let k = 0; k < 3; k++) { const v = s.pos[s.idx[i + q] * 3 + k]; e.lo[k] = Math.min(e.lo[k], v); e.hi[k] = Math.max(e.hi[k], v); } }
  assert.ok(doors.size > 0, 'a leaf drawn in place');
  for (const {lo, hi} of doors.values()) {
    const a = hi[0] - lo[0] < hi[1] - lo[1] ? 0 : 1, b = 1 - a, T = []; // a: the way through
    for (let i = 0; i < s.idx.length; i += 3) { if (s.parts[s.vpart[s.idx[i]]].id !== 'deck-windows/doors') continue; const p = [0, 1, 2].map(q => [0, 1, 2].map(k => s.pos[s.idx[i + q] * 3 + k])); if (M[s.vmat[s.idx[i]]].kind !== 'glass' && [0, 1, 2].every(k => Math.max(...p.map(v => v[k])) > lo[k] - .1 && Math.min(...p.map(v => v[k])) < hi[k] + .1)) T.push(p.map(v => [v[b], v[2]])); }
    const covered = q => T.some(([u, v, w]) => { const s = (m, n) => (n[0] - m[0]) * (q[1] - m[1]) - (n[1] - m[1]) * (q[0] - m[0]), k = [s(u, v), s(v, w), s(w, u)]; return k.every(x => x >= 0) || k.every(x => x <= 0); }), open = [];
    for (const z of [.2, .4, 1.1].map(t => lo[2] + t + .0137)) for (let u = lo[b] - .02; u < hi[b] + .02; u += .002) if (!covered([u, z])) open.push(`${u.toFixed(3)} at ${z.toFixed(2)}`);
    assert.deepEqual(open.slice(0, 6), [], `${open.length} rays by the leaf at ${lo.map(v => v.toFixed(2))}`);
  }
});

test('a frame has points of its own light right under the foot of its knee', () => {
  // The next point up lay behind the knee and took the light of the one below: white to the edge of a grey knee (note 160).
  for (const [d, a, b] of [['D', 226, 232], ['E', 20, 28], ['C', 224, 230], ['F', 148, 158]]) {
    const s = new Ship(); s.part({id: 'a', name: 'a', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, g => bare(g, {d, side: 1, a, b, foot: x => deckZ(d, x) + .02, head: x => headAt(d, x)}));
    const heads = s.placed.filter(o => o.kind === 'steel/knee-head'), at = [...new Set(heads.map(o => o.p[0].toFixed(1)))]; assert.ok(at.length > 3, `${at.length} knees on ${d}`);
    let seen = 0; for (const X of at) {
      const Z = []; for (let i = 0; i < s.pos.length; i += 3) if (Math.abs(s.pos[i] - X) < .09 && Math.abs(s.nrm[i]) > .9) Z.push(s.pos[i + 2]);
      const toe = headAt(d, +X) - .004 - sectionUnder(above(d), +X).deep - KNEE.down; if (!Z.some(z => Math.abs(z - toe) < .03 && z > toe - .006)) continue; seen++;
      assert.ok(Z.some(z => z < toe - .006 && z > toe - .03), `frame at x ${X} on ${d}, knee down to ${toe.toFixed(2)}`);
    }
    assert.ok(seen > 2, `${seen} knees looked at on ${d}`);
  }
});

test('no stretch of the officers\' passages is without a lamp', async () => {
  // Those had none at all (note 184), and elsewhere a lamp behind two walls was taken for one near by.
  for (const load of Object.values(MODULES)) for (const id of (await load()).rooms ?? []) claimed.add(id);
  const s = new Ship(); await assemble(s, {only: ['hull', 'cabins'], mesh: false}); const O = roomOf('officers'), dark = []; let asked = 0;
  const lamps = s.lamps.filter(l => l.radius === .06 && l.p[2] > O.z + 1.5 && l.p[2] < O.z + 3.2 && at('boat', l.p[0], l.p[1]) === O);
  assert.ok(lamps.length >= 10, `${lamps.length} lamps in the officers' passages`);
  // Every place with room to stand sees a lamp, straight or round one corner.
  const own = (x, y) => at('boat', x, y) === O, clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .2) || 1; for (let i = 0; i <= n; i++) { const r = at('boat', a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); if (r && r !== O) return false; } return true; };
  for (let x = O.box[0] + .5; x < O.box[2] - .5; x += .5) for (let y = O.box[1] + .5; y < O.box[3] - .5; y += .25) {
    if (![[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]].every(([a, b]) => own(x + a, y + b))) continue; asked++; const p = [x, y];
    if (!lamps.some(({p: l}) => Math.hypot(l[0] - x, l[1] - y) < 5.5 && (clear(p, l) || clear(p, [l[0], y]) && clear([l[0], y], l) || clear(p, [x, l[1]]) && clear([x, l[1]], l)))) dark.push(`x ${x.toFixed(1)} y ${y.toFixed(1)}`);
  }
  assert.ok(asked > 40, `${asked} places asked`); assert.deepEqual(dark.slice(0, 10), [], `${dark.length} of ${asked} places without a lamp`);
});

const dir = new URL(`../public/${process.env.PACK ?? 'fresh'}/`, import.meta.url), skip = existsSync(new URL('cuts.json', dir)) ? false : 'no pack built since surfaces are parted at walls';
test('the plate at the back of a lined side light belongs to the room and fills its box up to the flange', () => {
  // The object brought it, and took one light for all of itself: 1,270 squares as white as their panes (walk-2, 157).
  let n = 0; const seen = new Set();
  for (const p of plan.ports) { if (p.x < 5.5) continue; const {pattern} = lightOf(p), s = seat(p), deep = .3, side = Math.sign(p.y), y = s.at[1] - side * deep, narrow = n % 5 === 0;
    const t = new Ship(), put = []; t.put = (kind, x, yy, z, turn, o) => put.push(o.with); t.port = () => {};
    const l = narrow ? s.clear[0] * .8 : 2, ends = [[s.at[0] - l, y], [s.at[0] + l, y]], [P, Q] = side < 0 ? ends : [...ends].reverse(), W = wallFrame(P, Q, [0, -side]), h = hole(p, W, narrow ? {from: 0, to: W.L, hardFrom: true, hardTo: true} : {});
    t.part({id: 'x', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, g => boxed(g, p, W, h, {mat: 'black', trim: null}));
    assert.deepEqual(put.map(w => w.room), ['bare'], p.id);
    const steel = Object.keys(MATERIALS).indexOf('steelWhite'), A = [Math.cos(s.turn) * Math.cos(s.lean * Math.PI / 180), Math.sin(s.turn) * Math.cos(s.lean * Math.PI / 180), -Math.sin(s.lean * Math.PI / 180)]; let area = 0, wrong = 0, tris = 0;
    for (let i = 0; i < t.idx.length; i += 3) { const v = [0, 1, 2].map(k => t.idx[i + k]); if (t.vmat[v[0]] !== steel) continue; const [a, b, c] = v.map(q => [0, 1, 2].map(k => t.pos[q * 3 + k])), u = b.map((x, k) => x - a[k]), w = c.map((x, k) => x - a[k]), N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      tris++; area += Math.hypot(...N) / 2; if (N[0] * A[0] + N[1] * A[1] + N[2] * A[2] < 0) wrong++; }
    const back = shown(t).get(p.id + (p.y > 0 ? '+' : '-')).box.back, side2 = (i, j) => Math.hypot(...back[i].map((v, k) => v - back[j][k])), square = side2(0, 1) * side2(1, 2), f = lightOf(p), hole2 = f.d ? Math.PI * (f.d / 2) ** 2 : f.w * f.h;
    assert.equal(wrong, 0, `${p.id} ${pattern}: ${wrong} of ${tris} look out to sea`); assert.ok(area < square - hole2 * .8 || narrow, `${p.id} ${pattern}: plate ${area.toFixed(3)} over the light, box ${square.toFixed(3)}`);
    assert.ok(area > square - hole2 * 2.6 - .02 && area > .02, `${p.id} ${pattern}: plate ${area.toFixed(3)} of ${square.toFixed(3)}, hole ${hole2.toFixed(3)}`); seen.add(pattern); n++; }
  assert.ok(n > 1000 && seen.size >= 6, `${n} lights, ${[...seen]}`);
});

test('the back of her shell has no light, at the flat of her bottom too', async () => {
  // Through the slot at a watertight door's sill one saw the back of the bottom plates, with the light of the sea on it:
  // pink dashes in a dark engine room (notes 120, 121, 127, 129). .2 m under a flat bottom the table of her breadths still says "inside".
  const page = readFileSync(new URL('../fresh/app/scene.wgsl', import.meta.url), 'utf8'), rule = /let n = ([\d.]+) \* normalize\(f\.n\); if \(\(\(shellHolds\(f\.p - n\) && !shellHolds\(f\.p \+ ([\d.]+) \* n\)\)[^|]*\|\| onSkin\(f\.p, ([\d.]+) \* n\)\)/.exec(page); assert.ok(rule, 'the rule in backOfShell() of scene.wgsl');
  const skin = /fn onSkin.*abs\(abs\(p\.y\) - waterline\(p\.x, p\.z\) - 0\.05\) < ([\d.]+) && n\.y \* sign\(p\.y\) > (-[\d.]+);/.exec(page); assert.ok(skin, 'the rule in onSkin() of scene.wgsl');
  const [reach, times, unit] = rule.slice(1).map(Number), [thick, inward] = skin.slice(1).map(Number), kept = new Map(), node = (i, j) => { const k = i * 100 + j; if (!kept.has(k)) kept.set(k, half(i - 10, j / 2)); return kept.get(k); };
  const broad = (x, z) => { const v = x + 10, i = Math.floor(v), t = v - i, k = Math.min(67.99, Math.max(0, z * 2)), j = Math.floor(k), row = j => node(i, j) * (1 - t) + node(i + 1, j) * t; return row(j) * (1 - k + j) + row(j + 1) * (k - j); };
  const holds = ([x, y, z]) => z > 0 && z < 21.5 && Math.abs(y) < broad(x, z), dark = (p, n, out) => holds(p.map((v, k) => v - reach * n[k])) && !holds(p.map((v, k) => v + out * n[k]));
  assert.ok(Math.abs(unit * reach - 1) < 1e-9, 'onSkin() gets a normal of length 1');
  // The edges of the laps, 18 mm along every landing, and the tip of the bow, which is narrower than a step (note 173).
  const onSkin = (p, n) => p[2] > 0 && Math.abs(Math.abs(p[1]) - broad(p[0], p[2])) < thick && n[1] * Math.sign(p[1]) > inward;
  const s = await built(), shell = {'hull/bottom': [], 'hull/black': [], 'hull/white': [], 'hull/stem': []}, bow = {all: 0, now: 0}; let all = 0, now = 0, before = 0; const left = [];
  for (let i = 0; i < s.idx.length; i += 3) {
    const v = [0, 1, 2].map(k => s.idx[i + k]), own = shell[s.parts[s.vpart[v[0]]].id]; if (!own) continue;
    const P = v.map(q => [0, 1, 2].map(k => s.pos[q * 3 + k])), p = [0, 1, 2].map(k => (P[0][k] + P[1][k] + P[2][k]) / 3), m = [0, 1, 2].map(k => v.reduce((a, q) => a + s.nrm[q * 3 + k], 0)), l = Math.hypot(...m), n = m.map(q => q / l);
    if (p[2] >= 21.3 || p[0] < 20) continue; // above, bulwarks; abaft, the bossings and the counter
    const e = P[1].map((q, k) => q - P[0][k]), f = P[2].map((q, k) => q - P[0][k]), area = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2;
    const ok = dark(p, n, reach * times) || onSkin(p, n); all += area; own[0] = (own[0] ?? 0) + area; if (dark(p, n, reach * times)) before += area; if (ok) now += area; else left.push([area, p.map(q => q.toFixed(2)).join()]);
    if (p[0] > 250) { bow.all += area; if (ok) bow.now += area; }
  }
  const worst = left.sort((a, b) => b[0] - a[0]).slice(0, 6).map(l => l[1]).join(' | '), say = `${(all - now).toFixed(1)} of ${all.toFixed(0)} m2 shine from behind (${(all - before).toFixed(0)} without onSkin), at the bow ${(bow.all - bow.now).toFixed(2)} of ${bow.all.toFixed(0)}: ${worst}`; console.log(say);
  for (const [id, [m2]] of Object.entries(shell)) assert.ok(m2 > 1, `${id}: ${m2} m2`);
  assert.ok(all > 10000, `${all} m2 of shell`); assert.ok(now > .9995 * all, say); assert.ok(bow.all > 100 && bow.now > .999 * bow.all, say);
});

test('a shut door stands on a sill, and its frame takes no light of the other side', () => {
  // Notes 74 and 179: a white line under the leaf, a pink one beside it.
  const s = new Ship(); s.part({id: 'd', name: 'd', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, g => door(g, .8, 2));
  const own = l => [...s.vleaf.keys()].filter(v => !!s.vleaf[v] === l).map(v => [0, 1, 2].map(k => s.pos[v * 3 + k])), leaf = own(true), frame = own(false), lo = k => Math.min(...leaf.map(p => p[k])), hi = k => Math.max(...leaf.map(p => p[k]));
  const sill = frame.filter(p => Math.abs(p[0]) < .39 || p[2] < .009 && Math.abs(p[0]) <= .4).filter(p => p[2] < .01), top = Math.max(...sill.map(p => p[2])); assert.ok(lo(2) - top < .0015 && top < lo(2), `sill to ${top}, leaf from ${lo(2)}`);
  assert.ok(lo(0) + .4 < .0025 && .4 - hi(0) < .0025, 'the slot beside the leaf');
  const jamb = [...new Set(frame.filter(p => Math.abs(p[0] - .4) < 1e-6 && p[2] > 1).map(p => +p[1].toFixed(4)))]; for (const face of [.012, .05]) assert.ok(jamb.includes(face), `points at ${jamb}`); assert.ok(!jamb.some(y => y > .012 && y < .05), 'none in the slot');
});

test('a file for the light baker is written whole however long it is', () => {
  const f = join(mkdtempSync(join(tmpdir(), 'write-')), 'b'), b = Buffer.from([...Array(23).keys()]); write(f, b, 5); assert.deepEqual(readFileSync(f), b); rmSync(dirname(f), {recursive: true});
});

test('asked for, the wall of a passage some metres from a lamp gets finer; unasked it does not', () => {
  const make = (p, id = 'cabins/C/way-1', WALL = .45) => { const s = new Ship(); s.part({id, name: 'a', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, g => g.quad([0, 0, 0], [1.8, 0, 0], [0, 0, 2.4], {step: .9, back: true})); s.lamps.push({p}); finer(s, {FOOT: 9, WALL}); let far = 0; for (let i = 0; i < s.idx.length; i += 3) for (let k = 0; k < 3; k++) { const [a, b] = [s.idx[i + k] * 3, s.idx[i + (k + 1) % 3] * 3]; far = Math.max(far, Math.hypot(...[0, 1, 2].map(q => s.pos[a + q] - s.pos[b + q]))); } return far; };
  assert.ok(make([.9, 2.5, 2.2]) <= .4501, 'a lamp 2.5 m off'); assert.ok(make([.9, 9, 2.2]) > .8, 'and none far away'); assert.ok(make([.9, 2.5, 2.2], 'cabins/C/rooms') > .8, 'nor in the rooms, where it would take millions of triangles'); assert.ok(make([.9, 2.5, 2.2], 'cabins/C/way-1', 0) > .8, 'off as built');
});

test('in the built ship no daylight stands below her side lights', {skip}, () => {
  const p = JSON.parse(readFileSync(new URL('ship.json', dir))), g = readFileSync(new URL('geometry.bin', dir)), light = readFileSync(new URL('light.bin', dir)), out = p.parts.map(q => /^(front|out)/.test(q.region)), by = {}; let n = 0;
  for (let i = 0; i < p.vertices; i++) { const o = i * 32, z = g.readFloatLE(o + 8); if (z >= BELOW || !light[i * 8 + 3]) continue; const k = partOf(g.readUInt32LE(o + 28)); if (out[k]) continue; n++; const e = by[p.parts[k].id] ??= {n: 0, at: ''}; e.n++; e.at ||= [0, 4, 8].map(a => g.readFloatLE(o + a).toFixed(1)).join(' '); }
  assert.equal(n, 0, `an opening to the sky: ${Object.entries(by).sort((a, b) => b[1].n - a[1].n).slice(0, 12).map(([id, e]) => `${id} ${e.n} points, one at ${e.at}`).join('; ')}`);
});
