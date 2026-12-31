// The bench for things that work: turns an object through the travel of its
// `works`, looks closely at where its teeth meet, and checks it all the way.
//
//   node fresh/bench-works.mjs <name>              checks, strip and film
//   node fresh/bench-works.mjs <name> --checks     checks only
//   --from front, left or right: the side it is seen from
//   --dir <folder>  --with form=near  --drive main,fall  --frames 48  --rays 128
//
// The strip is fresh/out/props/<name>/works-<drive>.jpg, the film beside it .mp4.
// Every picture shows the drawing at rest carried by the same matrices that the
// page sends to the card. How to write a `works`: crew/briefs/mechanisms.md.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join, resolve} from 'node:path';
import {place as slot, shots} from './shots.mjs';

const here = import.meta.dirname, args = process.argv.slice(2), began = Date.now();
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; }, flag = k => { const i = args.indexOf('--' + k); return i >= 0 && !!args.splice(i, 1); };
const only = flag('checks'), side = opt('from'), dir = opt('dir'), rays = opt('rays', '128'), frames = +opt('frames', 48), wanted = opt('drive')?.split(','), folder = opt('pack');
const given = Object.fromEntries((opt('with') ?? '').split(',').filter(Boolean).map(t => t.split('=')).map(([k, v]) => [k, v === 'true' ? true : v === 'false' ? false : v !== '' && Number.isFinite(+v) ? +v : v]));
const die = t => { console.error(t); process.exit(1); }, [name] = args, pack = folder ?? `fresh-${name}-works`; // two objects at once must not share a folder
if (!name || args.length > 1) die(readFileSync(new URL(import.meta.url), 'utf8').split('\nimport')[0].replace(/^\/\/ ?/gm, ''));

const {Ship, addMaterial, place, add, sub, mul, dot, cross, len, unit} = await import('./ship/core.mjs');
const {SETTINGS, loadProps, worksOf} = await import('./ship/props.mjs'), {MODULES} = await import('./ship/modules.mjs');
const {STILL, through, along} = await import('./ship/works.mjs'), {check} = await import('./ship/works-check.mjs');
if (dir) SETTINGS.dir = resolve(dir); SETTINGS.sheets = 'own'; SETTINGS.mesh = true;

const props = await loadProps({only: [name]}), e = props.found.get(name); if (!e) die(`There is no ${name}`); if (e.error) die(e.error.stack);
const {forms, ...def} = e.def, W = worksOf(def, {...forms?.near?.with, ...given}); if (!W) die(`${name} has no \`works\``);
if (forms?.near) Object.assign(given, {...forms.near.with, ...given}); // looked at closely
e.def = {...def, budget: 1e6}; const got = props.make(new Ship(), name, {with: given}); if (got.error) die(got.error.stack);
const mesh = got.mesh, out = join(here, 'out/props', name); mkdirSync(out, {recursive: true});

const facts = check(W, {mesh}), bad = facts.filter(f => !f.ok);
for (const f of facts) console.log(`${f.ok ? 'ok ' : 'NO '} ${f.what}: ${f.says}`);
console.log(`${facts.length - bad.length} of ${facts.length} checks pass`);
writeFileSync(join(out, 'works.json'), JSON.stringify(facts, null, 1));
if (only) process.exit(bad.length ? 1 : 0);

// --- where to look -------------------------------------------------------------
// Of several ways to look at a pair of teeth, the one with the least before it.
// It must be free at both ends of the travel too: a plate may come down before it.
const stood = v => { const P = W.pose(v), at = [STILL, ...W.names.map(k => P[k])]; return Array.from({length: mesh.idx.length / 3}, (_, i) => [0, 1, 2].map(k => { const n = mesh.idx[i * 3 + k]; return through(at[mesh.leaf[n]], mesh.pos.slice(n * 3, n * 3 + 3)); })); };
const main = W.drives.main, times = [main.rest, main.from, (main.from + main.to) / 2, main.to].map(x => W.at(x)).map(v => ({v, tri: stood(v)}));
const hit = (tri, o, p) => { const d = sub(p, o); for (const [a, b, c] of tri) { const u = sub(b, a), v = sub(c, a), h = cross(d, v), k = dot(u, h); if (Math.abs(k) < 1e-12) continue; const s = sub(o, a), x = dot(s, h) / k; if (x < 0 || x > 1) continue; const q = cross(s, u), y = dot(d, q) / k; if (y < 0 || x + y > 1) continue; const t = dot(v, q) / k; if (t > .001 && t < .97) return true; } return false; };
// The place where they meet goes with a wheel that is carried along.
const goes = (l, v) => l.kind === 'rack' ? sub(through(W.place(v, l.a), l.wheel[0].O), l.wheel[0].O) : [0, 0, 0];
const closes = W.links.filter(l => l.P).map(l => {
  const axis = (l.wheel[0] ?? l.wheel[1]).axis, full = Math.min(1.2, Math.max(.22, l.pitch * 9)), side = l.width / 2; let best = null;
  for (const by of [1, .5]) for (const s of [1, -1]) for (const tip of [.25, .7, 1.6]) for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    if (best?.seen > 4.5 - tip * .5) continue; // no other can be better
    const far = full * by, way = unit(add(mul(axis, s), mul(unit(add(mul(l.t, a), mul(l.d, b))), tip))), face = add(l.P, mul(axis, s * side)), eye = add(face, mul(way, far));
    const seen = Math.min(...times.map(({v, tri}) => { const go = goes(l, v); return [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].filter(([p, q]) => !hit(tri, add(eye, go), add(go, add(face, add(mul(l.t, p * l.pitch), mul(l.d, q * l.pitch * .6)))))).length; })) - tip * .5; if (!best || seen > best.seen) best = {seen, way, far, face};
  }
  return {l, ...best};
}).filter(c => c.seen > .5);
const blind = W.links.filter(l => l.P && !closes.some(c => c.l === l)).map(l => l.name);
console.log('Close views: ' + (closes.map(c => c.l.name).join(', ') || 'none') + (blind.length ? `. Hidden by other parts, so only checked and not shown: ${blind.join(', ')}` : ''));

// --- one small room for every position ---------------------------------------------
const drives = Object.values(W.drives).filter(d => !wanted || wanted.includes(d.name)), own = got.rec.sweep;
// Seen from the front, or from the side if it swings out toward the front.
const turn = {front: 0, left: Math.PI / 2, right: -Math.PI / 2}[side ?? (own.hi[0] - own.lo[0] > (own.hi[1] - own.lo[1]) * 1.2 ? 'right' : 'front')], spin = place(0, 0, 0, turn), ends = [through(spin, own.lo), through(spin, own.hi)];
const box = {lo: ends[0].map((v, i) => Math.min(v, ends[1][i])), hi: ends[0].map((v, i) => Math.max(v, ends[1][i]))}, size = sub(box.hi, box.lo), mid = mul(add(box.lo, box.hi), .5), back = len(size) * .5 / Math.tan(20 * Math.PI / 180) * .98 + size[0] / 2;
const cells = drives.flatMap(d => Array.from({length: frames}, (_, i) => { const k = i / (frames - 1), t = d.law ? d.secs * k : null, x = t === null ? d.from + (d.to - d.from) * k : d.from + Math.sign(d.to - d.from) * d.law.fall(t), v = W.at(x, {drive: d.name, ...(t !== null && {time: t})}); return {d, i, x, v, t: t ?? d.secs * k}; }));
const wide = Math.max(size[1] + .8, 2.2), deep = back + size[0] + 1, tall = size[2] + 1.2, views = {}, list = [], units = {turns: 'turns', degrees: 'degrees', metres: 'm'};
cells.forEach((c, n) => {
  c.at = place(30 + (n % 24) * (wide + .3), -40 + Math.floor(n / 24) * (deep + .4), 22.473, Math.PI / 2); // x of the cell lies across the ship
  const world = p => through(c.at, [p[0] - box.lo[0] + .3, p[1] - mid[1], p[2] - box.lo[2] + .4]), say = (key, eye, target, fov) => { const id = `w${n}-${key}`; views[id] = {name: id, group: 'Works', eye: world(eye), target: world(target), fov, day: 0, lamp: 1}; list.push({as: `works-${name}-${c.d.name}-${c.i}-${key}`.slice(0, 60), view: id, w: key === 'all' ? 640 : 480, h: key === 'all' ? 720 : 360, graded: 0, n, key}); };
  say('all', [box.hi[0] + back - size[0] / 2, mid[1] + (wide / 2 - .15) * .8, mid[2] + size[2] * .06], mid, 40);
  closes.slice(0, 4).forEach((q, k) => {
    const p = add(q.face, goes(q.l, c.v));
    say('c' + k, through(spin, add(p, mul(q.way, q.far))), through(spin, p), 40);
  });
});
MODULES.bench = async () => ({views, probes: {}, default: s => {
  for (const [k, v] of Object.entries({floor: .3, wall: .5})) addMaterial('bench/' + k, {tint: [v, v, v], tex: 'plain', size: 1, rough: .8, known: 'Neutral grey of the bench'});
  const base = {evidence: 'bench-works.mjs: the bench, not a place in the ship', status: 'inferred', region: 'bench'}; s.part({id: 'bench', name: 'Bench', parent: 'ship', material: 'bench/wall', ...base});
  cells.forEach((c, n) => {
    const P = W.pose(c.v), at = [STILL, ...W.names.map(k => P[k])];
    s.kind(`works/${n}`, {material: 'bench/wall', evidence: base.evidence, label: `${def.label}, ${c.d.name} at ${c.x.toFixed(2)}`}, g => {
      const to = mesh.pos.length / 3, ids = new Int32Array(to).fill(-1);
      for (const v of mesh.idx) { if (ids[v] < 0) { const m = at[mesh.leaf[v]]; g.mat(mesh.mat[v]); ids[v] = g.vertex(through(m, mesh.pos.slice(v * 3, v * 3 + 3)), unit(along(m, mesh.nrm.slice(v * 3, v * 3 + 3))), mesh.uv.slice(v * 2, v * 2 + 2)); } g.idx.push(ids[v]); }
    });
    s.part({id: `bench/w${n}`, name: 'Room of the bench', parent: 'bench', material: 'bench/wall', ...base}, g => g.at(c.at, () => {
      const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], a = -wide / 2, b = wide / 2, face = (o, u, v, lu, lv) => g.fill([[0, 0], [lu, 0], [lu, lv], [0, lv]], ([p, q]) => add(o, add(mul(u, p), mul(v, q))), {step: .4});
      g.mat('bench/wall'); face([0, a, 0], Y, Z, wide, tall); face([deep, b, 0], mul(Y, -1), Z, wide, tall); face([0, b, 0], X, Z, deep, tall); face([deep, a, 0], mul(X, -1), Z, deep, tall); face([0, a, tall], Y, X, wide, deep); g.mat('bench/floor'); face([0, a, 0], X, Y, deep, wide);
      for (const [p, w] of [[[deep * .8, a + .3, tall - .3], 9], [[deep * .55, b - .3, tall * .5], 5], [[.2, a + .25, tall - .3], 3]]) g.lamp(p, [.8, .8, .8], w, .08);
      g.put(`works/${n}`, -box.lo[0] + .3, -mid[1], -box.lo[2] + .4, turn);
    }));
  });
}});
const free = await slot('small', 3, console.log); process.argv = [...process.argv.slice(0, 2), '--only', 'bench', '--out', pack, '--rays', rays]; await import('./build.mjs'); free();

const r = await shots(pack, list, {say: console.log}).catch(e => die('No pictures: ' + e.message)); for (const m of r.errors) console.warn('The page: ' + m);
for (const d of drives) {
  const mine = cells.map((c, n) => ({c, n})).filter(q => q.c.d === d), job = {name: def.label, out: join(out, `works-${d.name}`), by: d.by ?? '', closes: closes.slice(0, 4).map(c => c.l.name), bad: bad.length, checks: facts.length,
    frames: mine.map(({c, n}) => ({all: join(here, 'out', list.find(q => q.n === n && q.key === 'all').as + '.png'), closes: list.filter(q => q.n === n && q.key !== 'all').map(q => join(here, 'out', q.as + '.png')), says: `${d.part} ${c.x.toFixed(2)} ${units[d.unit]}${d.secs ? `, ${c.t.toFixed(1)} s` : ''}`}))};
  const f = job.out + '.json'; writeFileSync(f, JSON.stringify(job)); const p = spawnSync('python', [join(here, 'bench-works.py'), f], {encoding: 'utf8'}); if (p.status) die(p.stderr); console.log(p.stdout.trim());
}
console.log(`${((Date.now() - began) / 1000).toFixed(0)} s`);
void existsSync; process.exit(bad.length ? 1 : 0);
