// Carvings from height and normal maps: the tool fresh/ship/props/_relief.py and
// the first object made with it, newel-drop.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const at = p => fileURLToPath(new URL('../fresh/ship/props/' + p, import.meta.url));

test('the tool gives closed meshes within their number, to the depth asked, the same on every run', () => {
  const out = execFileSync('python', [at('_relief.py')], {encoding: 'utf8'});
  assert.match(out, /^good /);
});

for (const [name, most] of [['beam-leaf-band', 500], ['hall-frieze', 700]]) test(`pieces of ${name} join: both ends have the same outline, and no wall`, () => {
  const {size: [W, H, D], near, far} = JSON.parse(readFileSync(at(`_${name}.json`), 'utf8'));
  for (const [m, n] of [[near, most], [far, 140]]) {
    assert.ok(m.f.length / 3 <= n, `${m.f.length / 3} triangles`);
    const p = i => m.v.slice(i * 3, i * 3 + 3), used = [...new Set(m.f)].map(p), wide = W * 1000;
    for (let i = 0; i < m.f.length; i += 3) for (const x of [0, wide]) assert.ok(!m.f.slice(i, i + 3).every(k => Math.abs(p(k)[0] - x) < .01), 'a wall stands at the end');
    // The walls of foot and head go into the wood; the outline is what lies before it.
    const end = x => used.filter(q => Math.abs(q[0] - x) < .01 && q[2] >= 0).sort((a, b) => a[1] - b[1]).filter((q, i, l) => !i || q[1] - l[i - 1][1] > .01), at = (e, y) => { let i = 1; while (i < e.length - 1 && e[i][1] < y) i++; const [a, b] = [e[i - 1], e[i]], t = (y - a[1]) / (b[1] - a[1]); return a[2] + (b[2] - a[2]) * t; };
    const [a, b] = [end(0), end(wide)];
    for (const q of a) assert.ok(Math.abs(at(b, q[1]) - q[2]) < .3, `at ${q[1]} mm up: ${q[2]} and ${at(b, q[1])}`);
    assert.ok(Math.abs(a.at(-1)[1] - H * 1000) < .01 && a[0][1] < .01, 'an end does not go from foot to head');
  }
  const deep = Math.max(...near.v.filter((_, i) => i % 3 === 2)) / 1000;
  assert.ok(deep > D * .8 && deep < D + .004, `${deep} m deep, ${D} asked`);
});

test('pieces of rail-leaf-band join, level and raked, on both faces', async () => {
  const {default: band} = await import('../fresh/ship/props/rail-leaf-band.mjs'), form = JSON.parse(readFileSync(at('_rail-leaf-band.json'), 'utf8'));
  for (const way of ['level', 'raking']) for (const [f, most] of [['near', band.forms.near.budget], ['middle', band.budget], ['far', band.forms.far.budget]]) assert.ok(form[way][f].f.length / 3 * 2 <= most, `${way} ${f}: ${form[way][f].f.length / 3 * 2} triangles`);
  // Leaves point up both ways: one slope is the other in a mirror.
  const points = rake => { const V = []; band.draw({mat() {}, vertex: v => V.push(v) - 1, tri() {}}, {with: {...band.options, rake}, sheet: () => ({mat: '', uv: (a, b) => [a, b]})}); return V; };
  const [a, b] = [points(.6), points(-.6)]; a.forEach((v, i) => assert.ok(Math.abs(v[1] + b[i][1]) < 1e-9 && v[2] === b[i][2]));
  for (const rake of [0, .6, -.6]) for (const form of ['near', 'middle', 'far']) {
    const V = [], T = [], w = band.options.width, h = band.options.height;
    band.draw({mat() {}, vertex: v => V.push(v) - 1, tri: (...t) => T.push(t)}, {with: {...band.options, rake, form}, sheet: () => ({mat: '', uv: (a, b) => [a, b]})});
    assert.ok(V.flat().every(Number.isFinite));
    for (const [, y, z] of V) assert.ok(Math.abs(y) < w / 2 + 1e-5 && Math.abs(z) < h / 2 + 1e-5, `a point outside its piece: ${y}, ${z}`);
    for (const side of [1, -1]) {
      // What lies on top along each end: leaves lie over each other there.
      const mine = T.filter(t => V[t[0]][0] * side > 0), end = y => mine.flatMap(t => [0, 1, 2].map(k => [V[t[k]], V[t[(k + 1) % 3]]])).filter(e => e.every(v => Math.abs(v[1] - y) < 1e-5));
      const top = (E, z) => Math.max(...E.filter(([p, q]) => (p[2] - z) * (q[2] - z) <= 0 && Math.abs(p[2] - q[2]) > 1e-6).map(([p, q]) => (p[0] + (q[0] - p[0]) * (z - p[2]) / (q[2] - p[2])) * side));
      const [a, b] = [end(-w / 2), end(w / 2)];
      for (let z = -h / 2 + .0008; z < h / 2 - .0005; z += .0015) assert.ok(top(a, z) > .02 && Math.abs(top(a, z) - top(b, z)) < .0006, `rake ${rake} ${form}, ${z} m up: ${top(a, z)} and ${top(b, z)}`);
      if (form !== 'far') continue;
      for (const t of mine) { const [p, q, r] = t.map(i => V[i]), n = (q[1] - p[1]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[1] - p[1]); assert.ok(n * side > -1e-6, 'a triangle looks into the rail'); }
    }
  }
});

test('the hand rail leaves its carving in sight from where H1597 and H1576 were taken', async () => {
  const {default: band} = await import('../fresh/ship/props/rail-leaf-band.mjs'), {HEAD, BAND} = await import('../fresh/ship/rooms/stairs-iron.mjs');
  assert.ok(Math.abs(BAND[1] - BAND[0] - band.options.height) < 1e-9, 'the bed is as broad as the piece');
  // The lowest ray that passes the nosing, on the face of the carving .040 out. Hers shows .067
  // and .061 there, ours .060 and .058; it was .044 and .038.
  for (const deg of [32.1, 42.9]) {
    const hid = Math.max(...HEAD.filter(([o]) => o > .045).map(([o, z]) => -z + (o - .040) * Math.tan(deg * Math.PI / 180)));
    const seen = BAND[1] - Math.max(hid, BAND[0]); assert.ok(seen > .055, `${deg} degrees: ${seen.toFixed(3)} m of the band seen`);
  }
});

test('every size of newel-drop on the walk has a carving near to its own proportions', async () => {
  const {choice} = await import('../fresh/ship/props/newel-drop.mjs'), form = JSON.parse(readFileSync(at('_newel-drop.json'), 'utf8'));
  for (const [w, h] of [[.151, .725], [.176, .485], [.216, .545], [.086, .725], [.160, .470], [.112, .470], [.076, .543]]) for (const v of [0, 1, 2]) {
    const [W, H] = form[choice(w, h, v)].size, k = w / h / (W / H);
    assert.ok(k > .8 && k < 1.25, `${w} x ${h}, variant ${v}: breadth stretched ${k.toFixed(2)} times`);
  }
  for (const [name, f] of Object.entries(form)) {
    assert.ok(f.near.f.length / 3 <= 1600 && f.far.f.length / 3 <= 400, name);
    const deep = Math.max(...f.near.v.filter((_, i) => i % 3 === 2)) / 1000;
    assert.ok(Math.abs(deep - f.size[2]) < .003, `${name}: ${deep} m deep, ${f.size[2]} asked`);
  }
});
