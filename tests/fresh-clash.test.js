// The clash finder on small made-up rooms: for each check one fault that must
// be found and one near miss that must not. No built ship needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship, MATERIALS} from '../fresh/ship/core.mjs';
import {run, gather, settle, setup, Region, CHECKS} from '../fresh/crew/clash.mjs';
import {finer} from '../fresh/ship/finer.mjs';
import {against, alone, between} from '../fresh/crew/clash-fit.mjs';
import {join, work} from '../fresh/crew/clash-runs.mjs';

const base = {parent: 'ship', material: 'white', evidence: 'Made up', status: 'inferred'};

// A room 4 m square and 2.4 m high, .3 m inside an iron box, with a doorway to
// a second room. `slit` leaves the floor that much short of one wall.
function rooms({slit = 0} = {}) {
  const s = new Ship(), part = (id, draw, material = 'white') => s.part({...base, id, material}, draw), H = 2.4;
  part('hull/inside', g => g.box([-.3, -.3, -.3], [8.4, 4.3, 2.7]), 'iron');
  part('hull/outer', g => { g.panel([-.29, -.29], [-.29, 4.29], -.29, 2.69); g.panel([8.39, 4.29], [8.39, -.29], -.29, 2.69); g.panel([8.39, -.29], [-.29, -.29], -.29, 2.69); g.panel([-.29, 4.29], [8.39, 4.29], -.29, 2.69); g.quad([-.29, -.29, -.29], [8.68, 0, 0], [0, 4.58, 0]); g.quad([-.29, -.29, 2.69], [0, 4.58, 0], [8.68, 0, 0]); }, 'iron');
  for (const [name, a, b, hole] of [['one', 0, 4, 1], ['two', 4.1, 8.1, -1]]) {
    const door = {a: 1.6, b: 2.4, lo: 0, hi: 2.02};
    part(name + '/walls', g => {
      g.panel([b, 0], [a, 0], 0, H); g.panel([a, 4], [b, 4], 0, H);
      g.panel([a, 0], [a, 4], 0, H, {openings: hole < 0 ? [door] : []}); g.panel([b, 4], [b, 0], 0, H, {openings: hole > 0 ? [door] : []});
    });
    part(name + '/floor', g => g.quad([a, hole > 0 ? slit : 0, 0], [b - a, 0, 0], [0, 4 - (hole > 0 ? slit : 0), 0]), 'dark');
    part(name + '/ceiling', g => g.quad([a, 0, H], [0, 4, 0], [b - a, 0, 0]));
  }
  // The lining of the doorway.
  part('one/jamb', g => { g.box([3.98, 1.58, 0], [4.12, 1.62, 2.04]); g.box([3.98, 2.38, 0], [4.12, 2.42, 2.04]); g.box([3.98, 1.62, 2], [4.12, 2.38, 2.04]); g.box([3.98, 1.6, -.03], [4.12, 2.4, .004]); });
  return {s, part};
}
const leaf = part => part('one/door', g => g.leaf([4.05, 1.62], [4.05, 2.38], 'a', () => g.box([4.03, 1.625, .01], [4.07, 2.375, 1.99])));

// The same files that fresh/build.mjs writes, kept in memory.
function packOf(s) {
  const list = Object.values(MATERIALS), glass = list.map(m => m.kind === 'glass'), mesh = (s, idx) => {
    const nv = s.pos.length / 3, b = new ArrayBuffer(nv * 32 + idx.length * 4), d = new DataView(b);
    for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) { d.setFloat32(i * 32 + k * 4, s.pos[i * 3 + k], true); d.setInt8(i * 32 + 12 + k, Math.round(s.nrm[i * 3 + k] * 127)); } d.setUint32(i * 32 + 24, s.vmat[i], true); d.setUint32(i * 32 + 28, (s.vpart[i] | s.vleaf[i] << 13) >>> 0, true); }
    new Uint32Array(b, nv * 32).set(idx); return b;
  }, K = s.kinds, kinds = {}, placed = s.placed, spots = new ArrayBuffer(placed.length * 80), f = new Float32Array(spots), u = new Uint32Array(spots);
  for (const p of K?.parts.slice(1) ?? []) kinds[p.kind] = {part: p.index, lo: p.lo, hi: p.hi, ranges: [{glass: false, from: p.from, count: p.to - p.from}]};
  placed.forEach((i, n) => { f.set([...i.p, i.turn, ...i.scale], n * 20); u[n * 20 + 7] = i.part; });
  const wide = {lo: [-9, -9, -9], hi: [19, 19, 19]}, room = (id, a, b) => ({id, name: id, d: 'E', purpose: '', ring: [[a, 0], [b, 0], [b, 4], [a, 4]], at: [(a + b) / 2, 2, 0], lo: [a, 0, 0], hi: [b, 4, 2.4]});
  void glass;
  return {name: 'made up', geometry: mesh(s, s.idx), kinds: K ? mesh(K, K.idx) : new ArrayBuffer(0), spots, pack: {vertices: s.pos.length / 3, indices: s.idx.length, materials: Object.entries(MATERIALS).map(([name, m]) => ({name, ...m})), parts: s.parts.map(p => ({...p})),
    groups: [{glass: false, from: 0, count: s.idx.length, ...wide}], stands: placed.map((i, n) => ({kind: i.kind, first: n, count: 1, ...wide})), placed: placed.length, kinds: {vertices: K ? K.pos.length / 3 : 0, indices: K?.idx.length ?? 0, list: kinds, parts: []}, leaves: [s.leaves, K?.leaves ?? []], rooms: [room('one', 0, 4), room('two', 4.1, 8.1)]}};
}
const find = (s, check) => run([packOf(s)], {checks: [check], box: [-1, -1, -1, 9, 5, 3]}).filter(f => f.weight > 1 || check === 'door');
const about = (list, name) => list.filter(f => (f.a + ' ' + f.b).includes(name));
const sofa = s => s.kind('shop/sofa', {evidence: 'Made up'}, g => { g.box([-.4, -.9, 0], [.4, .9, .45]); g.box([-.4, -.9, .4], [-.2, .9, .9]); });
const pipe = (g, pts, r = .05) => g.tube(pts, r, 10);

test('a sound pair of rooms has nothing wrong with it', () => {
  const {s, part} = rooms(); leaf(part); sofa(s); part('one/things', g => g.put('shop/sofa', .42, 2, .002));
  for (const c of CHECKS) assert.deepEqual(find(s, c).map(f => `${f.a} ${f.b} ${f.text} ${f.at}`), [], c);
});

test('cross: furniture through a wall, not furniture against it', () => {
  const put = x => { const {s, part} = rooms(); sofa(s); part('one/things', g => g.put('shop/sofa', x, 3.05, .002)); return about(find(s, 'cross'), 'sofa'); };
  // Turned at the partition, its end comes out in the next room.
  assert.equal(put(3.9).length > 0, true); assert.equal(put(3.9)[0].weight, 3);
  assert.deepEqual(put(3.59), []);
});

test('cross: a shelf through a partition, not one let 4 cm into the ceiling or sunk where no one sees it', () => {
  const lay = (a, b) => { const {s, part} = rooms(); part('shop/post', g => g.box(a, b)); return about(find(s, 'cross'), 'post'); };
  assert.equal(lay([3.7, 3, 1], [4.4, 3.2, 1.05]).length > 0, true);
  assert.deepEqual(lay([2, 2, .5], [2.1, 2.1, 2.44]), []);
  // Under the floor there is only the iron: the post's foot shows to nobody,
  // and seeing the post's own top does not count as seeing its foot.
  assert.deepEqual(lay([2, 2, -.2], [2.1, 2.1, 1]), []);
});

test('cross: a room for soiled linen is not a soil pipe', () => {
  const lay = id => { const {s, part} = rooms(); part(id, g => pipe(g, [[4, .3, 2.2], [4, 3.7, 2.2]])); return find(s, 'cross').filter(f => /runs/.test(f.text)); };
  assert.equal(lay('trade/soil').length > 0, true); assert.deepEqual(lay('cabins/C/c-soiled-linen'), []);
});

test('cross: a pipe through a stair and along inside a wall, not square through a wall or into a tank', () => {
  const lay = (pts, more) => { const {s, part} = rooms(); part('stair/steps', g => { for (let i = 0; i < 5; i++) g.box([1 + i * .25, 1, i * .2], [1.3 + i * .25, 2, i * .2 + .2]); }); part('tank/body', g => g.box([1, 3, .002], [2, 3.6, 1])); part('trade/pipe', g => pipe(g, pts)); return about(find(s, 'cross'), 'trade'); };
  assert.equal(about(lay([[.3, 1.5, .5], [3.2, 1.5, .5]]), 'stair').length, 1);
  assert.equal(about(lay([[4, .3, 2.2], [4, 3.7, 2.2]]), 'walls').length > 0, true);
  assert.deepEqual(lay([[3, .5, 2.2], [6, .5, 2.2]]), []);
  assert.deepEqual(lay([[3.5, 3.3, .6], [1.96, 3.3, .6]]), []);
});

test('float: a lamp below its ceiling, not one that touches', () => {
  const hang = gap => { const {s, part} = rooms(); s.kind('shop/lamp', {evidence: 'Made up'}, g => g.turn([[0, -.1], [.1, -.08], [.12, 0], [0, 0]], 12)); part('trade/lamps', g => g.put('shop/lamp', 2, 2, 2.4 - gap)); return find(s, 'float'); };
  assert.equal(hang(.1).length, 1); assert.match(hang(.1)[0].text, /10\.0 cm/); assert.deepEqual(hang(.005), []);
});

test('door: a leaf that meets furniture, not one that clears it', () => {
  const stand = y => { const {s, part} = rooms(); leaf(part); part('shop/chest', g => g.box([3.3, y, .002], [3.7, y + .5, 1])); return find(s, 'door'); };
  assert.equal(stand(1.6).length, 1); assert.match(stand(1.6)[0].b, /chest/); assert.deepEqual(stand(3), []);
});

test('way: a doorway with a post in it, not one with a post beside it', () => {
  const stand = y => { const {s, part} = rooms(); leaf(part); part('shop/post', g => g.box([3.7, y, .002], [3.8, y + .12, 2.398])); return find(s, 'way'); };
  assert.equal(stand(1.94).length, 1); assert.deepEqual(stand(1.4), []);
});

test('gap: a floor that stops a centimetre and a half short, not one that meets the wall', () => {
  const open = find(rooms({slit: .016}).s, 'gap'); assert.equal(about(open, 'one/floor').length > 3, true); assert.deepEqual(find(rooms().s, 'gap'), []);
});

test('gap: a hole in the side of the room, not a glazed window', () => {
  const side = glazed => { const {s, part} = rooms(), hole = {a: 1.5, b: 1.85, lo: 1.2, hi: 1.8}; for (const id of ['one/walls', 'hull/inside', 'hull/outer']) { const q = s.byId.get(id); s.idx.fill(0, q.from, q.to); }
    part('new/walls', g => { g.panel([4, 0], [0, 0], 0, 2.4, {openings: [hole]}); g.panel([0, 4], [4, 4], 0, 2.4); g.panel([0, 0], [0, 4], 0, 2.4); g.panel([4, 4], [4, 0], 0, 2.4, {openings: [{a: 1.6, b: 2.4, lo: 0, hi: 2.02}]}); });
    if (glazed) part('new/pane', g => g.panel([2.5, -.02], [2.15, -.02], 1.2, 1.8), 'glass'); return about(find(s, 'gap'), 'new/walls').filter(f => f.b === 'nothing' && f.at[1] < .1); };
  assert.equal(side(false).length > 0, true); assert.deepEqual(side(true), []);
});

test('gap: a room without a ceiling', () => {
  // What shows is the deck above from its back. A deck with a face below is a ceiling.
  const {s} = rooms(); for (const id of ['one/ceiling', 'hull/outer']) { const p = s.byId.get(id); s.idx.fill(0, p.from, p.to); }
  assert.equal(find(s, 'gap').some(f => f.hole === 'up' && f.room === 'one'), true);
});

test('flat: two materials in one plane, not one 4 mm in front of the other', () => {
  const hang = off => { const {s, part} = rooms(); part('trade/notice', g => g.panel([3, off], [2, off], 1, 1.5), 'brass'); return find(s, 'flat'); };
  assert.equal(hang(0).length, 1); assert.deepEqual(hang(.004), []); assert.deepEqual(hang(.0002), []);
});

test('flat: small triangles, one part over itself and inside one kind; not a sheet with both its faces', () => {
  const count = draw => { const {s, part} = rooms(); draw(s, part); return about(find(s, 'flat'), 'trade').length; };
  // The carved strip of the restaurant: narrow, cut small, in the plane of the panelling.
  const wall = off => count((s, part) => part('trade/strip', g => { g.mat('brass'); for (let i = 0; i < 12; i++) g.panel([3 - i * .1, off], [3 - (i + 1) * .1, off], 1, 1.06); }));
  assert.ok(wall(0) > 0); assert.equal(wall(.004), 0);
  // The border of the tiling at the head of the stairs: a band folded over itself, two materials.
  const band = up => count((s, part) => part('trade/band', g => { g.mat('brass'); g.quad([1, 1, .01], [1, 0, 0], [0, .1, 0]); g.mat('dark'); g.quad([1.3, .95, .01 + up], [.1, 0, 0], [0, .2, 0]); }));
  assert.ok(band(0) > 0); assert.equal(band(.003), 0);
  const kind = up => count((s, part) => { s.kind('trade/table', {evidence: 'Made up'}, g => { g.box([-.4, -.4, 0], [.4, .4, .7]); g.mat('brass'); g.quad([-.3, -.3, .7 + up], [.6, 0, 0], [0, .6, 0]); }); part('one/things', g => g.put('trade/table', 2, 2, .002)); });
  assert.ok(kind(0) > 0); assert.equal(kind(.002), 0);
  // On the same three corners the card always shows the one drawn last: tried, it never flickers.
  assert.equal(count((s, part) => part('trade/sheet', g => { g.mat('brass'); g.quad([1, 1, 1], [1, 0, 0], [0, 0, 1]); g.mat('dark'); g.quad([1, 1, 1], [1, 0, 0], [0, 0, 1], {back: true}); })), 0);
  assert.ok(count((s, part) => part('trade/sheet', g => { g.mat('brass'); g.quad([1, 1, 1], [1, 0, 0], [0, 0, 1], {step: 9}); g.mat('dark'); g.quad([1, 1, 1], [1, 0, 0], [0, 0, 1], {back: true, step: .3}); })) > 0, 'cut otherwise on one side');
});

test('short: a column below its beam, a post above its floor; not one that touches, runs into its capital or is riveted beside a web', () => {
  const stand = ({foot = 0, top = 2, more = () => {}}) => { const {s, part} = rooms(); part('one/beam', g => g.box([.5, 1.9, 2], [3.5, 2.1, 2.4])); part('one/column', g => g.box([1.9, 1.95, foot], [2, 2.05, top])); more(part); return about(find(s, 'short'), 'column'); };
  const gap = stand({top: 1.91}); assert.equal(gap.length, 1); assert.equal(gap[0].weight, 3); assert.equal(gap[0].end, 'top'); assert.ok(Math.abs(gap[0].size - .09) < .002);
  const hung = stand({foot: .03}); assert.equal(hung.length, 1); assert.equal(hung[0].end, 'foot'); assert.equal(hung[0].weight, 2);
  assert.equal(stand({}).length, 0); assert.equal(stand({foot: -.02, top: 2.05}).length, 0);
  assert.equal(stand({top: 1.9, more: part => part('one/collar', g => { for (const [a, b] of [[[1.85, 1.9], [1.899, 2.1]], [[2.001, 1.9], [2.05, 2.1]], [[1.899, 1.9], [2.001, 1.949]], [[1.899, 2.051], [2.001, 2.1]]]) g.box([...a, 1.8], [...b, 2]); })}).length, 0, 'its shaft ends inside the capital');
  assert.equal(stand({top: 1.98, more: part => part('one/web', g => g.box([1, 2.051, 1.85], [3, 2.06, 2.05]))}).length, 0, 'held by its side');
});

test('finer: both faces of a thin sheet are cut alike beside a lamp', () => {
  const s = new Ship(); s.part({...base, id: 'one/sheet'}, g => { for (const back of [false, true]) g.quad([0, 0, 2], [3, 0, 0], [0, 2, 0], {back, step: 1}); g.lamp([1.1, .7, 1.8], [1, .8, .5], 4, .08); });
  const before = s.idx.length / 3; finer(s); const n = s.idx.length / 3; assert.ok(n > before * 2, `${before} to ${n}`);
  const seen = new Map(); for (let t = 0; t < n; t++) { const k = [0, 1, 2].map(i => { const p = s.idx[t * 3 + i] * 3; return [0, 1, 2].map(j => s.pos[p + j].toFixed(5)).join(); }).sort().join(' '); seen.set(k, (seen.get(k) ?? 0) + 1); }
  assert.equal([...seen.values()].filter(v => v !== 2).length, 0);
});

test('end: a pipe that stops in the air,not one that ends on a wall or a flange of a pump', () => {
  const lay = (a, b, more) => { const {s, part} = rooms(); part('shop/pump', g => g.box([2, 2, .002], [2.5, 2.5, .8])); part('trade/pipe', g => { pipe(g, [a, b]); more?.(g); }); return find(s, 'end'); };
  assert.equal(lay([0, 1, 2], [2, 1, 2]).length, 1); assert.deepEqual(lay([0, 1, 2], [2, 1, 2])[0].at.map(v => +v.toFixed(1)), [2, 1, 2]);
  assert.deepEqual(lay([0, 1, 2], [4, 1, 2]), []); assert.deepEqual(lay([0, 2.2, .5], [1.99, 2.2, .5]), []);
  // A collar at the end holds nothing by itself.
  assert.equal(lay([0, 1, 2], [2, 1, 2], g => g.box([1.98, .92, 1.92], [2.02, 1.08, 2.08])).length, 1);
});

// --- hidden runs: the check `fit` --------------------------------------------------
const pipeOf = (id, path, more = {}) => ({id, sys: 'fresh', what: 'main', path, size: .1, bend: .15, seen: 'all', from: [], to: [], ...more});
const cable = (id, path, more = {}) => pipeOf(id, path, {sys: 'el', what: 'cable', size: .02, bend: .1, ...more});
const thingOf = (id, at, more = {}) => ({id, sys: 'plant', what: 'pump', at, from: [], to: [], ...more});
const made = list => list.map(e => work(e, e.by ?? 'made', () => {}));
const meets = (list, site) => { const e = made(list), l = join(e); return between(e, l.by, site); };
const kinds = found => found.map(f => f.kind).sort();
// A plan of one room 8 m by 6 and 2.8 high on deck A, with deck B over it and a bulkhead at x 8.
const flat = (more = {}) => { const room = {id: 'hall', kind: 'first-class public rooms', fine: true, walk: true, hollow: false, floor: () => 0, wall: p => Math.min(p[0], 8 - p[0], p[1], 6 - p[1]), hidden: p => p[2] > 2.5, holds: p => p[0] > 0 && p[0] < 8 && p[1] > 0 && p[1] < 6 && p[2] > 0 && p[2] < 2.8, ...more};
  return {spaces: [], lists: true, open: (d, p) => d === 'B' && p[1] > 5, room: p => room.holds(p) ? room : null, crossings: (a, b) => { const out = [], put = (k, v, what) => { const u = a[k] - v, w = b[k] - v; if (u * w < 0) out.push({what, p: a.map((q, i) => q + (b[i] - q) * u / (u - w)), fits: t => t === what}); }; put(2, 2.8, 'deck B'); put(0, 8, 'bulkhead K'); return out; }}; };
const lone = (e, more) => alone(made([e]), flat(more)).out;

test('fit: two pipes through each other, two that touch, and two that pass', () => {
  const over = gap => meets([pipeOf('a', [[0, 0, 0], [4, 0, 0]]), pipeOf('b', [[2, -2, .1 + gap], [2, 2, .1 + gap]])]);
  assert.deepEqual(kinds(over(-.04)), ['run']); assert.equal(over(-.04)[0].size, .04); assert.deepEqual(over(-.04)[0].at.map(v => +v.toFixed(1)), [2, 0, 0]);
  assert.deepEqual(kinds(over(.005)), ['touch']); assert.deepEqual(over(.02), []);
  // Side by side in each other along two metres is one clash, with its length.
  const by = meets([pipeOf('a', [[0, 0, 0], [4, 0, 0]]), pipeOf('b', [[1, .05, 0], [3, .05, 0]])]); assert.deepEqual(kinds(by), ['run']); assert.equal(by[0].long > 1.8, true);
  // Two that close in on each other meet at one end only, and there the finding stands.
  const near = meets([pipeOf('a', [[0, 0, 0], [10, 0, 0]]), pipeOf('b', [[0, 1, 0], [10, .05, 0]])]); assert.deepEqual(kinds(near), ['run']); assert.equal(near[0].long < 1, true); assert.equal(near[0].at[0] > 9, true);
});

test('fit: ducts are boxes and not round', () => {
  const duct = side => ({...pipeOf('d', [[0, 0, 0], [4, 0, 0]]), size: [.8, .2], side}), pipe1 = pipeOf('p', [[2, -2, .3], [2, 2, .3]]);
  assert.deepEqual(meets([duct([0, 1, 0]), pipe1]), []); assert.deepEqual(kinds(meets([duct([0, 0, 1]), pipe1])), ['run']);
});

test('fit: linked runs may meet at their joint and nowhere else', () => {
  const main = pipeOf('main', [[0, 0, 0], [4, 0, 0]]), out = [[2, 0, 0], [2, 0, 1]], back = [[2, 0, 0], [2, 0, .6], [3, 0, .6], [3, 0, -.6]];
  assert.deepEqual(meets([main, pipeOf('b', out, {from: 'main'})]), []); assert.deepEqual(kinds(meets([main, pipeOf('b', out)])), ['run']);
  assert.deepEqual(kinds(meets([main, pipeOf('b', back, {from: 'main'})])), ['run']);
  // Two branches of one thing leave it side by side.
  const pump = thingOf('pump', [0, 0, 0]), pair = from => [pump, pipeOf('b', [[0, 0, 0], [2, 0, 0]], {from}), pipeOf('c', [[0, 0, 0], [0, 2, 0]], {from})]; assert.deepEqual(meets(pair('pump')), []); assert.deepEqual(kinds(meets(pair([]))), ['run']);
});

test('fit: a branch at a corner that the bend cuts off is a fault of links and no clash', () => {
  const e = made([pipeOf('main', [[0, 0, 0], [2, 0, 0], [2, 2, 0]], {bend: .3}), pipeOf('b', [[2, 0, 0], [2, 0, 1]], {from: 'main'})]), l = join(e);
  assert.equal(l.lost.length, 1); assert.match(l.lost[0].why, /corner/); assert.equal(l.lost[0].gap > .1, true); assert.deepEqual(between(e, l.by), []);
});

test('fit: what lies in one tray is left out', () => {
  const tray = {...pipeOf('t', [[0, 0, 0], [4, 0, 0]], {sys: 'el', what: 'tray'}), size: [.2, .05], side: [0, 1, 0]}, two = inside => [tray, cable('a', [[0, 0, 0], [4, 0, 0]], {inside}), cable('b', [[0, .005, 0], [4, .005, 0]], {inside})];
  assert.deepEqual(meets(two('t')), []); assert.equal(meets(two(undefined)).length, 3);
});

test('fit: hot beside cable, not cold beside cable and not hot far from it', () => {
  const lay = (hot, gap) => kinds(meets([pipeOf('p', [[0, 0, 0], [4, 0, 0]], {hot}), cable('c', [[0, .06 + gap, 0], [4, .06 + gap, 0]])]));
  assert.deepEqual(lay(true, .1), ['hot']); assert.deepEqual(lay(false, .1), []); assert.deepEqual(lay(true, .16), []);
});

test('fit: a flange into the next pipe, not one that stands clear of it', () => {
  const lay = at => kinds(meets([pipeOf('a', [[0, 0, 0], [4, 0, 0]], {flange: {d: .26, thick: .04, at: [at]}}), pipeOf('b', [[2, .14, -2], [2, .14, 2]])])); assert.deepEqual(lay(2), ['flange']); assert.deepEqual(lay(2.6), []);
});

test('fit: through a beam, not through one with its hole declared; a row of beams is one line', () => {
  const beam = (n, x) => ({id: `steel/beam/B/${n}`, by: 'hull', sys: 'steel', what: 'beam', path: [[x, -3, 0], [x, 3, 0]], size: [.09, .25], side: [1, 0, 0]}), row = [1, 2, 3].map(n => beam(n, n));
  const one = meets([...row, pipeOf('p', [[0, 0, 0], [4, 0, 0]])]); assert.deepEqual(kinds(one), ['steel']); assert.equal(one[0].with, 'hull'); assert.equal(one[0].b, 'steel/beam/B');
  assert.deepEqual(meets([beam(1, 1), pipeOf('p', [[0, 0, 0], [4, 0, 0]], {through: [{what: 'beam', at: [1, 0, 0], by: 'made'}]})]), []);
  assert.deepEqual(meets([beam(1, 1), pipeOf('p', [[0, 0, .3], [4, 0, .3]])]), []);
  // In the opening of a casing the beam ought to be cut; a floor plate wants a hole.
  assert.deepEqual(kinds(meets([beam(1, 1), pipeOf('p', [[1, 0, -1], [1, 0, 1]])], {spaces: [], open: d => d === 'B'})), ['uncut']);
  assert.deepEqual(kinds(meets([{...beam(1, 1), what: 'floor'}, pipeOf('p', [[0, 0, 0], [4, 0, 0]])])), ['hole']);
});

test('fit: through a pump, not into the pump it serves', () => {
  const pump = (at, more) => ({...thingOf('pump', at), solid: {lo: at.map(v => v - .3), hi: at.map(v => v + .3)}, ...more});
  assert.deepEqual(kinds(meets([pump([2, 0, 0]), pipeOf('p', [[0, 0, 0], [4, 0, 0]])])), ['thing']); assert.deepEqual(meets([pump([4, 0, 0]), pipeOf('p', [[0, 0, 0], [4, 0, 0]], {to: ['pump']})]), []);
});

test('fit: spaces to keep clear', () => {
  const site = {spaces: ['door', 'stair', 'lift', 'hatch', 'window'].map((kind, i) => ({kind, name: kind + ' one', lo: [i * 3, 0, 0], hi: [i * 3 + 1, .3, 2]}))};
  for (let i = 0; i < 5; i++) { assert.deepEqual(kinds(meets([pipeOf('p', [[i * 3 + .5, -2, 1], [i * 3 + .5, 2, 1]])], site)), [site.spaces[i].kind]); assert.deepEqual(meets([pipeOf('p', [[i * 3 + .5, -2, 2.1], [i * 3 + .5, 2, 2.1]])], site), []); }
});

test('fit: openings: a deck or bulkhead crossed and not declared, and one declared and not crossed', () => {
  const up = (through, y = 3) => lone(pipeOf('p', [[.1, y, 2.3], [.1, y, 3.4]], {through})).map(f => f.kind);
  assert.deepEqual(up([]), ['opening']); assert.deepEqual(up([{what: 'deck B', at: [.1, 3, 2.8]}]), []); assert.deepEqual(up([{what: 'bulkhead K', at: [.1, 3, 2.8]}]), ['opening', 'listed']);
  assert.deepEqual(lone(pipeOf('p', [[7, .1, 2.6], [9, .1, 2.6]])).map(f => f.b), ['bulkhead K']);
  assert.deepEqual(lone(pipeOf('p', [[1, .1, 2.6], [5, .1, 2.6]], {through: [{what: 'deck B', at: [3, .1, 2.8]}]})).map(f => f.kind), ['listed']);
  // Where the deck is open there is nothing to cross, and saying so does no harm.
  assert.deepEqual(lone(pipeOf('p', [[1, 5.9, 2.6], [5, 5.9, 2.6]], {through: [{what: 'deck B', at: [3, 5.9, 2.8]}]})), []);
});

test('fit: rooms: heads, floors, risers in the open, and runs that nobody knows can be seen', () => {
  const k = (path, more) => lone(pipeOf('p', path, more)).map(f => f.kind);
  assert.deepEqual(k([[1, 3, 1.8], [7, 3, 1.8]]), ['head']); assert.deepEqual(k([[1, 3, 2.2], [7, 3, 2.2]]), []); assert.deepEqual(k([[1, .2, 1.8], [7, .2, 1.8]]), []);
  assert.deepEqual(k([[1, 3, .3], [7, 3, .3]]), ['floor']); assert.deepEqual(k([[4, 3, .1], [4, 3, 2.7]]), ['stand']);
  assert.deepEqual(k([[1, 3, 2.2], [7, 3, 2.2]], {seen: []}), ['open']); assert.deepEqual(k([[1, 3, 2.6], [7, 3, 2.6]], {seen: []}), []); assert.deepEqual(k([[4, .15, .1], [4, .15, 2.4]], {seen: []}), ['box']);
});

test('fit: against the ship as built', () => {
  const lay = (e, more) => { const {s, part} = rooms(); part('shop/chest', g => g.box([1.5, 1.5, .002], [2.5, 2.5, 1])); sofa(s); part('one/things', g => g.put('shop/sofa', .42, 3, .002)); more?.(part); const R = new Region(setup([packOf(s)]), [-1, -1, -1, 9, 5, 3], .7); return against(R, made([e])); }, k = (...a) => lay(...a).out.map(f => f.kind);
  assert.deepEqual(k(pipeOf('p', [[.5, 2, .5], [3.5, 2, .5]])), ['stands']); assert.deepEqual(k(pipeOf('p', [[.5, 1, 2], [3.5, 1, 2]])), []);
  // Square through a light wall it only takes a hole; along inside its face it lies in it.
  const wall = lay(pipeOf('p', [[2, 1, 2.2], [6, 1, 2.2]])); assert.deepEqual(wall.out, []); assert.equal(wall.pass.length > 0, true);
  assert.deepEqual(k(pipeOf('p', [[4, .4, 2.2], [4, 3.6, 2.2]])).includes('lies'), true); assert.deepEqual(k(pipeOf('p', [[3.94, .4, 2.2], [3.94, 3.6, 2.2]])), []);
  // The sofa is what a run serves when it ends there, and in the way when it goes on.
  assert.deepEqual(k(pipeOf('p', [[.4, 3, 2.2], [.4, 3, .3]])), []); assert.deepEqual(k(pipeOf('p', [[.4, 2.2, .3], [.4, 3.98, .3]])), []); assert.deepEqual(k(pipeOf('p', [[.3, .5, .3], [.3, 3.95, .3]], {to: []})).length < 2, true);
});

test('fit: a hanger that reaches the ceiling, and one that reaches nothing', () => {
  const lay = (z, reach) => { const {s} = rooms(), R = new Region(setup([packOf(s)]), [-1, -1, -1, 9, 5, 3], .7); return against(R, made([pipeOf('p', [[.5, 2, z], [3.5, 2, z]], {hold: {by: 'hanger', every: 1, dir: [0, 0, 1], reach}})])).out.map(f => f.kind); };
  assert.deepEqual(lay(2.1, .5), []); assert.deepEqual(lay(1.2, .5), ['support']);
});

test('fit: links: ends that do not meet, names of nothing, loose ends, what no source reaches', () => {
  const e = made([thingOf('tank-1', [0, 0, 0], {from: 'tank'}), pipeOf('a', [[0, 0, 0], [2, 0, 0]], {from: 'tank-1'}), pipeOf('b', [[2.4, 0, 0], [4, 0, 0]], {from: 'a'}), pipeOf('c', [[0, 0, 0], [0, 2, 0]], {from: 'nobody'}), pipeOf('d', [[0, 2, 0], [0, 4, 0]], {from: 'c'})]), l = join(e);
  assert.deepEqual(l.lost.map(x => [x.id, x.why]), [['b', 'does not meet'], ['c', 'no such entry']]); assert.equal(l.lost[0].gap, .4); assert.deepEqual(l.unfed.map(x => x.id), ['c', 'd']);
  assert.deepEqual(l.loose.filter(x => x.id === 'a').map(x => x.end), ['end']); assert.deepEqual(join(made([pipeOf('a', [[0, 0, 0], [1, 0, 0]]), pipeOf('a', [[0, 2, 0], [1, 2, 0]])])).twice, ['a']);
});

test('repeats come out as one line, and joints drawn again and again weigh little', () => {
  const f = (a, b, own, lie) => ({check: 'cross', a, b, own, lie, weight: 3, size: .1, at: [0, 0, 0], text: 'x'});
  assert.equal(gather([f('p', 'q'), f('p', 'q')])[0].n, 2);
  assert.equal(settle(Array.from({length: 7}, () => f('m/dial in m-a', 'm/door in m-a', true, '1'))).every(v => v.weight === 1), true);
  assert.equal(settle(Array.from({length: 7}, () => f('m/dial in m-a', 'n/door in m-a', false, '1'))).every(v => v.weight === 3), true);
});
