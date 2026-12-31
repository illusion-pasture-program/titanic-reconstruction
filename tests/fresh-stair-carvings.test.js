// The carved pieces of the first-class stairs against what the photographs give:
// sizes, counts, depth. Each test stands for a fault that a print had shown.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {Ship} from '../fresh/ship/core.mjs';

const props = new URL('../fresh/ship/props/', import.meta.url), json = p => JSON.parse(readFileSync(new URL(p, props), 'utf8'));
const base = {parent: 'ship', evidence: 'test', status: 'inferred', material: 'white'};
// An object drawn by itself: points, triangles as numbers of points, material of each point.
async function drawn(name, more = {}) {
  const {default: def} = await import(new URL(name + '.mjs', props)), s = new Ship();
  s.part({id: 'test/' + name, name, ...base}, g => def.draw(g, {with: {...def.options, ...more}, move: (_, draw) => draw(), sheet: () => ({mat: 'white', uv: (a, b) => [a, b]})}));
  const V = []; for (let i = 0; i < s.pos.length; i += 3) V.push(s.pos.slice(i, i + 3));
  const range = k => V.reduce(([a, b], v) => [Math.min(a, v[k]), Math.max(b, v[k])], [1e9, -1e9]);
  return {def, V, N: s.nrm, idx: s.idx, mat: s.vmat, triangles: s.idx.length / 3, x: range(0), y: range(1), z: range(2)};
}
const close = (a, b, e, what) => assert.ok(Math.abs(a - b) <= e, `${what}: ${a.toFixed(4)}, ${b} is right`);
async function fits(name) {
  const d = await drawn(name); assert.ok(d.triangles <= d.def.budget, `${name}: ${d.triangles} triangles, ${d.def.budget} allowed`);
  for (const f of ['near', 'far']) if (d.def.forms[f]) { const q = await drawn(name, d.def.forms[f].with), most = d.def.forms[f].budget ?? 1e9; assert.ok(q.triangles <= most, `${name}, ${f}: ${q.triangles} triangles, ${most} allowed`); for (const k of ['x', 'y', 'z']) for (const e of [0, 1]) close(q[k][e], d[k][e], .02, `${name}, ${f} form, end ${e} along ${k}`); }
  return d;
}

test('the clock fills the opening of its surround at one scale', async () => {
  const {default: s} = await import(new URL('clock-surround.mjs', props));
  assert.equal(s.options.height, 2.825, 'the surviving piece is 112 inches high');
  // Sight edge of the survivor .790 x 1.058 m; the clock is drawn .684 x .916.
  const d = await drawn('clock-honour-glory'), k = s.options.height / 2.445;
  for (const [axis, open] of [['y', .790], ['z', 1.058]]) { const w = (d[axis][1] - d[axis][0]) * k; assert.ok(w >= open - .004 && w < open + .05, `${w.toFixed(3)} m for an opening of ${open}`); }
});

test('the relief of the clock stands off its ground, and the ground reaches under it', () => {
  for (const file of ['mesh.json', 'mesh-plain.json', 'mesh-far.json']) {
    const m = json('clock-honour-glory/' + file), z = p => p.v.filter((_, i) => i % 3 === 2);
    assert.ok(m.ground && Math.max(...z(m.ground)) < 1, `${file}: the ground is a flat piece by itself`);
    for (const k of ['honour', 'glory', 'pedestal', 'wreath', 'tablet', 'ball']) {
      const p = m[k]; assert.ok(p, `${file}: no ${k}`); assert.ok(Math.max(...z(p)) > 20, `${file}: ${k} lies flat`);
      // An edge that belongs to one triangle only is the outline of a hole or of the piece.
      const e = new Map(), at = i => p.v.slice(i * 3, i * 3 + 3).join(); for (let i = 0; i < p.f.length; i += 3) for (let j = 0; j < 3; j++) { const q = [at(p.f[i + j]), at(p.f[i + (j + 1) % 3])].sort().join('|'); e.set(q, (e.get(q) ?? 0) + 1); }
      const open = [...e].filter(([, n]) => n === 1).map(([q]) => q.split('|').map(t => t.split(',').map(Number)));
      const proud = open.filter(([a, b]) => Math.max(a[2], b[2]) > 5 && Math.hypot(a[0] - b[0], a[1] - b[1]) > .5).length;
      assert.ok(proud <= open.length * .02 + 2, `${file}: ${k} has ${proud} open edges over its ground, of ${open.length}`);
    }
  }
});

test('the surround keeps to its size and triangles, and its carving is no thicker than the piece', async () => {
  const d = await fits('clock-surround'); close(d.z[1] - d.z[0], 2.825, .002, 'height');
  assert.ok(d.x[0] > -.001 && d.x[1] < .26, `from ${d.x[0]} to ${d.x[1]} m off the wall`);
});

// White slivers stood along every outline: a side wall had the slopes of the front drawn on it.
test('the side walls of the clock’s cuts wear a sheet without slopes', async () => {
  const {default: def} = await import(new URL('clock-honour-glory.mjs', props));
  for (const form of ['near', 'plain', 'far']) {
    const s = new Ship(), used = new Map(), sheet = n => ({mat: n === 'wall' ? 'white' : 'glass', uv: (a, b) => { if (n === 'wall') for (const v of [a / 40, b / 820]) assert.ok(v >= 0 && v <= 1, `${form}: off the sheet at ${a}, ${b}`); used.set(n, (used.get(n) ?? 0) + 1); return [a, b]; }});
    s.part({id: 'test/clock', name: 'clock', ...base}, g => def.draw(g, {with: {...def.options, form}, move: (_, draw) => draw(), sheet}));
    assert.ok(used.get('wall') > 300, `${form}: ${used.get('wall')} points of walls`);
  }
});

// Splinters: crumbs of one piece inside another. Each piece is a few bodies, not dozens.
test('no piece of the clock is broken into crumbs', () => {
  const m = json('clock-honour-glory/mesh-plain.json');
  for (const k of ['wing-left', 'wing-right', 'honour', 'glory']) {
    const p = m[k], up = [...Array(p.v.length / 3).keys()], root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, f = p.f.slice(0, p.front * 3);
    for (let i = 0; i < f.length; i += 3) { up[root(f[i])] = root(f[i + 1]); up[root(f[i + 1])] = root(f[i + 2]); }
    const n = new Map(); for (let i = 0; i < f.length; i += 3) { const r = root(f[i]); n.set(r, (n.get(r) ?? 0) + 1); }
    const small = [...n.values()].filter(v => v < 12).length; assert.ok(small <= 2, `${k}: ${small} crumbs among ${n.size} bodies`);
  }
});

test('the scripts of the surround read from the references and not from a scratchpad', () => {
  const dir = new URL('../fresh/crew/props/clock-surround/scripts/', import.meta.url), list = readdirSync(dir).filter(n => n.endsWith('.py'));
  assert.ok(list.length > 10); for (const n of list) assert.ok(!/scratchpad|AppData/.test(readFileSync(new URL(n, dir), 'utf8')), n);
});

// The pale patches with hard rims on every carving came from here: the softest pictures
// of a room were made face by face and did not agree over the edges of the cube.
test('the soft pictures of a room are made over the whole sphere after its sharp ones', () => {
  const t = readFileSync(new URL('../fresh/app/renderer.ts', import.meta.url), 'utf8');
  assert.match(t, /this\.mips\(j\.cube, HDR\);\s*this\.soften\(j\.cube\)/); assert.match(t, /for \(const level of \[7, 6, 5\]\)/);
});

test('garlands of the balustrade are four buds and a tassel, parted by the cord', async () => {
  const text = readFileSync(new URL('balustrade-bay.mjs', props), 'utf8'), links = text.match(/LINKS = \[([^\]]+)\]/)[1].split(',').map(Number);
  // Thickest bud a third to two fifths of the medallion beside it (.147 over its ring), in Rau's two plates.
  assert.ok(Math.max(...links) * 2 > .044 && Math.max(...links) * 2 < .058, `${Math.max(...links) * 2} m broad`); assert.ok(links.every((v, i) => !i || v > links[i - 1]), 'they grow towards the tassel');
  assert.equal(links.length, 5, 'four buds and a tassel on a string (both plates of Rau)');
  const bud = text.match(/: \[\[0, (\.\d+)\],/); assert.ok(bud && +bud[1] < .4, 'drawn in to the cord between two buds');
});

test('a raking bay beside the clock has a medallion at both ends, as every length in the prints', async () => {
  const {plan} = await import(new URL('balustrade-bay.mjs', props));
  // 1.34 on the level at .87 of the full height (h1577#18): the piece is asked for 1.54.
  assert.equal(plan(1.34 / .87).ends, 'single'); assert.equal(plan(1.3).ends, 'key'); assert.ok(plan(1.54).R > .40, 'room for the scrolls');
});

test('a carved drop leaves its panel a bare margin and keeps to its size', async () => {
  const {margin, SLIM, TALL} = await import(new URL('newel-drop.mjs', props));
  assert.ok(SLIM > .7 && SLIM < .9 && TALL < .95);
  for (const k of [SLIM, TALL]) { let last = -1; for (let t = 0; t <= 1.0001; t += .01) { const v = margin(Math.min(1, t), k); assert.ok(v > last); last = v; } close(margin(0, k), -.5, 1e-9, 'edge'); close(margin(1, k), .5, 1e-9, 'edge'); }
});

test('the great candelabrum has nineteen lights, twelve low and seven high, and no candle in the middle', async () => {
  const d = await fits('candelabrum-grand'), {LOW, HIGH} = await import(new URL('candelabrum-grand.mjs', props));
  close(d.z[1], 1.40, .005, 'height'); for (const k of ['x', 'y']) close(d[k][1] - d[k][0], .69, .03, 'spread');
  const glass = d.mat[d.V.findIndex(v => v[2] > 1.399)], tips = [];
  d.V.forEach((v, i) => { if (d.mat[i] === glass && d.V.every((w, j) => d.mat[j] !== glass || Math.hypot(w[0] - v[0], w[1] - v[1]) > .03 || w[2] <= v[2] + 1e-9) && !tips.some(t => Math.hypot(t[0] - v[0], t[1] - v[1]) < .01)) tips.push(v); });
  assert.equal(tips.length, 19); assert.equal(LOW + HIGH, 19);
  assert.ok(tips.every(t => Math.hypot(t[0], t[1]) > .15), 'a candle in the middle');
  assert.equal(tips.filter(t => Math.hypot(t[0], t[1]) > .25).length, 12);
});

test('the clock case of the after stair has the size of the prints, and its hands go twelve to one', async () => {
  const d = await fits('clock-after'); close(d.z[1] - d.z[0], .79, .003, 'height'); close(d.y[1] - d.y[0], .79 * 192 / 240, .006, 'cornice, 192 dots of the 240 of the height on the picture of the case itself'); assert.ok(d.x[0] > -.001, 'it runs into the wall');
  const {SIZE} = await import(new URL('clock-after.mjs', props)); assert.equal(SIZE.dial, .22); assert.ok(d.def.works);
});

// Light asked for inside a closed body is black: the cherub stood pitch black in the
// ship because its normals and its triangles both looked inwards.
test('the outermost points of every carved piece look outwards, in every form', async () => {
  for (const name of ['cherub-torch', 'candelabrum-grand', 'clock-after', 'newel-finial', 'column-capital', 'clock-honour-glory', 'clock-surround']) {
    const {default: def} = await import(new URL(name + '.mjs', props));
    for (const more of [{}, ...Object.values(def.forms ?? {}).map(f => f.with), ...(def.options.hand ? [{hand: 'right'}] : [])]) {
      const d = await drawn(name, more), n = d.V.length;
      for (const k of ['x', 'y', 'z'].entries()) for (const e of [0, 1]) {
        const [q, axis] = k, edge = d[axis][e]; let best = -2;
        for (let i = 0; i < n; i++) if (Math.abs(d.V[i][q] - edge) < 1e-4) best = Math.max(best, d.N[i * 3 + q] * (e ? 1 : -1));
        assert.ok(best > -.3, `${name} ${JSON.stringify(more)}: at its end ${e} along ${axis} it looks inwards (${best.toFixed(2)})`);
      }
    }
  }
  // The arms of the candelabrum: a point under an arm looks down.
  const d = await drawn('candelabrum-grand'), low = d.V.map((v, i) => [v, d.N[i * 3 + 2]]).filter(([v]) => Math.hypot(v[0], v[1]) > .16 && Math.hypot(v[0], v[1]) < .19 && v[2] > .80 && v[2] < .8165);
  assert.ok(low.length && low.filter(([, z]) => z < 0).length > low.length * .7, 'the arms are turned inside out');
});

test('the cherub of the after stair is a casting of his own, no mirror of the forward one', async () => {
  const a = await drawn('cherub-torch', {hand: 'left'}), b = await drawn('cherub-torch', {hand: 'right'});
  // Tips of the flames over the pedestal, #2739: 1.3985 by two plates, 1.426 by H1576.
  close(a.z[1], 1.3985, .003, 'forward height'); close(b.z[1], 1.426, .003, 'after height');
  assert.ok(Math.abs(a.y[0] + b.y[1]) + Math.abs(a.y[1] + b.y[0]) > .002, 'the after boy is the forward one turned over');
  // The surface of both looks outwards.
  const agree = d => { let good = 0; for (let i = 0; i < d.idx.length; i += 3) { const t = [0, 1, 2].map(k => d.idx[i + k]), [p, q, r] = t.map(k => d.V[k]), u = q.map((v, k) => v - p[k]), w = r.map((v, k) => v - p[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (n.reduce((s, v, k) => s + v * t.reduce((m, j) => m + d.N[j * 3 + k], 0), 0) > 0) good++; } return good / d.triangles; };
  assert.ok(agree(a) > .97 && agree(b) > .97, `${agree(a)} and ${agree(b)} of the triangles look outwards`);
});
