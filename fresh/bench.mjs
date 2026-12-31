// The bench: one object by itself, looked at from every side.
//
//   node fresh/bench.mjs <name>          build it, light it, take all pictures, lay them on one sheet
//   node fresh/bench.mjs <name> --quick  shape only: no baked light, five pictures, a few seconds
//   node fresh/bench.mjs dining/chair    an older kind of the ship, to see what is there now
//
//   --with words=HOIST,hand=left   options of the object       --move lid   only this part at its two ends
//   --mount wall --from cabins     for an older kind: how it is fixed, and the module that draws it
//   --dir <folder>                 objects somewhere else      --rays 512
//   --build                        no pictures                 --pictures   no building
//
// The package is public/fresh-prop-<name>; the sheet is fresh/out/props/<name>/sheet.jpg
// and every round is kept beside it. How to use it: crew/PROPS.md.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {place as slot, shots} from './shots.mjs';
import {fit} from './photocam.mjs';

const here = import.meta.dirname, args = process.argv.slice(2), REFS = ['../titanic-references', join(here, '../../cleanTitanic2')];
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; }, flag = k => { const i = args.indexOf('--' + k); return i >= 0 && !!args.splice(i, 1); };
const quick = flag('quick'), onlyBuild = flag('build'), onlyPictures = flag('pictures'), rays = opt('rays', '512'), dir = opt('dir'), from = opt('from'), mountAs = opt('mount'), moveOnly = opt('move')?.split(',');
const options = Object.fromEntries((opt('with') ?? '').split(',').filter(Boolean).map(t => t.split('=')).map(([k, v]) => [k, v === 'true' ? true : v === 'false' ? false : v !== '' && Number.isFinite(+v) ? +v : v]));
const name = args[0], began = Date.now(), old = name?.includes('/'), took = {};
const die = t => { console.error(t); process.exit(1); };
if (!name || args.length > 1) die(readFileSync(new URL(import.meta.url), 'utf8').split('\nimport')[0].replace(/^\/\/ ?/gm, ''));
const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), pack = 'fresh-prop-' + id, book = join(here, 'out/props', id); mkdirSync(book, {recursive: true});
const python = (...a) => { const r = spawnSync('python', a, {encoding: 'utf8', env: {...process.env, ...(dir && {FRESH_PROPS: resolve(dir)})}}); if (r.stdout.trim()) console.log(r.stdout.trim()); if (r.status) die(r.stderr || String(r.error)); return r.stdout; };
const lap = (k, t) => { took[k] = +((Date.now() - t) / 1000).toFixed(1); };

const {Ship, addMaterial, place, add, sub, mul, len} = await import('./ship/core.mjs');
const {SETTINGS, loadProps, append} = await import('./ship/props.mjs');
const {MODULES, assemble} = await import('./ship/modules.mjs');
if (dir) SETTINGS.dir = resolve(dir);
SETTINGS.sheets = 'own'; SETTINGS.mesh = true;

// --- what stands on the bench ------------------------------------------------
let t0 = Date.now(), older = null;
if (old) {
  const own = {furnish: 'hull,cabins', cabins: 'hull,cabins', first: 'hull,cabins,first', lower: 'hull,cabins,lower', passage: 'hull,cabins,passage'}, module = from ?? own[name.split('/')[0]] ?? name.split('/')[0], s = new Ship();
  if (!module.split(',').every(m => MODULES[m])) die(`Which module draws ${name}? Say --from <module>: ${Object.keys(MODULES).join(', ')}`);
  await assemble(s, {only: module.split(',')});
  const p = s.kinds?.byId.get('kind/' + name); if (!p) die(`${module} draws no ${name}. It has:\n${s.kinds?.parts.slice(1).map(q => '  ' + q.kind).join('\n')}`);
  // Its lamp, as the room calls it beside the first one set down.
  const at = s.placed.find(q => q.kind === name), c = at && Math.cos(at.turn), n = at && Math.sin(at.turn), lamps = at ? s.lamps.map(l => { const d = sub(l.p, at.p); return {...l, p: [d[0] * c + d[1] * n, -d[0] * n + d[1] * c, d[2]]}; }).filter(l => l.p.every((v, i) => v > p.lo[i] - .2 && v < p.hi[i] + .2)) : [];
  older = {name, label: p.name, evidence: p.evidence, status: p.status, ship: p.ship, note: p.note, material: p.material, budget: 60000, mount: mountAs ?? (p.lo[2] < -.02 && p.hi[2] < .05 ? 'ceiling' : p.lo[0] > -.03 && p.lo[2] < -.02 ? 'wall' : 'floor'), draw: g => { append(g, s.kinds, p.from, p.to); for (const l of lamps) g.lamp(l.p, l.color, l.power, l.radius); }};
  (await import('./ship/claims.mjs')).forgetTakes();
}
const props = await loadProps(); if (older) props.found.set(name, {name, def: older});
const entry = props.found.get(name), wanted = props.wanted.get(name);
if (!entry) die(`There is no ${join(SETTINGS.dir, name + '.mjs')}${wanted ? '. It is in the list: ' + JSON.stringify(wanted, null, 1) : ', and nothing of that name in the list'}`);
if (entry.error) die(`${name} is broken:\n${entry.error.stack}`);
const def = entry.def, held = new Set();
(function hold(n) { if (held.has(n)) return; held.add(n); for (const h of props.found.get(n)?.def?.holds ?? []) hold(h.prop); })(name);
if (!onlyPictures) for (const n of held) if (existsSync(join(SETTINGS.dir, n + '.py'))) python(join(here, 'props.py'), 'own', n);
const probe = new Ship(), got = props.make(probe, name, {with: options}); if (got.error) die(`${name} is broken:\n${got.error.stack}`);
lap('drawing', t0);

// --- the photographer's camera -------------------------------------------------
// From points of the object found in the picture (photocam.mjs), or as given.
// A picture may say for which kinds of the object it is evidence; for the others it is not shown.
const kindOf = options?.kind ?? def.options?.kind;
const pictures = (def.photos ?? []).filter(p => !p.kinds || p.kinds.includes(kindOf)).map(p => ({...p, path: [p.file, ...REFS.map(r => join(r, p.file))].find(existsSync)}));
for (const p of pictures) if (!p.path) die(`The picture ${p.file} is not there, nor under ${REFS.join(' or ')}`);
if (pictures.length) {
  const f = join(book, 'photos.json'); writeFileSync(f, JSON.stringify(pictures)); python(join(here, 'bench.py'), 'photos', f, book);
  Object.assign(pictures, JSON.parse(readFileSync(f, 'utf8')));
}
const shotFrom = pictures.find(p => p.points || p.eye);
let photo = null;
if (shotFrom) {
  const [W, H] = shotFrom.pixels, crop = shotFrom.crop ?? [0, 0, W, H];
  if (shotFrom.points) {
    const enough = shotFrom.shift ? 6 : 5; if (shotFrom.points.length < enough) die(`A camera needs ${enough} points found in the picture, better eight, not all on one plane`);
    const f = fit(shotFrom.points, W, H, shotFrom.shift); console.log(`Photographer: eye ${f.eye.map(v => v.toFixed(2)).join(', ')}, points off by ${f.off.toFixed(1)} pixels of ${W}`);
    photo = {...f, crop: [crop[0], crop[1],crop[2] - crop[0], crop[3] - crop[1]]};
  } else photo = {eye: shotFrom.eye, target: shotFrom.target, fov: shotFrom.fov ?? 45, up: shotFrom.up};
}

// --- the rooms ---------------------------------------------------------------------
// Everything in the axes of a room: x out of the back wall, y to the right of
// whoever faces the front of the object, z up. The window is on the right.
const {lo, hi} = got, size = sub(hi, lo), mid = lo.map((v, i) => (v + hi[i]) / 2), mount = def.mount, FOV = 45, whole = len(size) / 2 / Math.sin(FOV * Math.PI / 360) * 1.06;
const look = def.look ?? [hi[0], mid[1], mid[2]], D2 = Math.PI / 180, dirOf = (az, el) => [Math.cos(el * D2) * Math.cos(az * D2), Math.cos(el * D2) * Math.sin(az * D2), Math.sin(el * D2)];
const tall = mount === 'ceiling' ? 2.6 : 2.64, up = def.up ?? wanted?.up ?? 1.5, table = .75;
const stand = mount === 'wall' ? [0, 0, up] : mount === 'ceiling' ? [Math.max(1.3, .4 - lo[0]), 0, tall] : [.35 - lo[0], 0, mount === 'table' ? table : 0];
const lift = mount === 'ceiling' ? -25 : 14, views = {}, cells = [], order = [];
// Eyes and targets about the object; `set` views at its place, others in the free room.
const V = (key, label, az, el, r, at, light, more = {}) => ({key, label, eye: add(at, mul(dirOf(az, el), r)), target: at, light, fov: FOV, ...more});
const set = [
  V('near-lamp', '.3 m, lamp', 22, lift, .3, look, 'lamp', {main: true}), V('near-day', '.3 m, day', -22, lift, .3, look, 'day'),
  V('metre-lamp', '1 m, lamp', 35, lift, 1, look, 'lamp', {main: true}), V('metre-day', '1 m, day', -12, lift, 1, look, 'day', {main: true}),
  V('whole-lamp', 'whole, lamp', 35, lift, whole, mid, 'lamp', {main: true}), V('whole-day', 'whole, day', -35, lift, whole, mid, 'day', {main: true}),
  ...['lamp', 'day'].map(l => { const y = Math.sin(20 * D2) * 3, x = Math.cos(20 * D2) * 3; return {key: 'room-' + l, label: `3 m, ${l}`, eye: [look[0] + x, look[1] + y, 1.6 - stand[2]], target: [look[0], look[1] + .15, look[2] * .6 + (1.1 - stand[2]) * .4], light: l, fov: 52}; }),
];
const free = [V('white', 'front, white light: true colours', 12, 6, whole * 1.02, mid, 'lamp'), V('side', 'from the side, white light', 90, 4, whole * 1.02, mid, 'lamp'), V('behind', 'from behind, white light', 152, 16, whole * 1.02, mid, 'lamp'), V('below', 'from below, white light', 30, -48, whole * 1.02, mid, 'lamp')];
const parts = Object.keys(def.moving ?? {}).filter(k => !moveOnly || moveOnly.includes(k));

function cell(key, at, list, {pose, open = false, shot} = {}) {
  const eyes = [...list.map(v => add(at, v.eye)), ...(shot ? [add(at, shot.eye)] : [])], top = at[2] + hi[2], c = {key, at, pose, open, list, shot};
  c.d = Math.max(3.2, at[0] + hi[0] + .6, ...eyes.map(e => e[0] + .35)); c.yl = Math.max(1.8, hi[1] + 1.3, ...eyes.map(e => e[1] + .35)); c.yr = Math.min(-1.7, lo[1] - .9, ...eyes.map(e => e[1] - .35));
  c.h = mount === 'ceiling' && !open ? tall : Math.max(2.64, top + .45, ...eyes.map(e => Math.min(e[2] + .3, 9)));
  if (Math.max(c.d, c.yl, -c.yr) > 45) die(`The camera of ${key} stands ${Math.max(c.d, c.yl, -c.yr).toFixed(1)} m off, more than a room can be. Check the points`);
  cells.push(c);
}
if (quick) cell('set', stand, set.filter(v => /metre|whole/.test(v.key)), {shot: photo});
else {
  cell('set', stand, set, {shot: photo});
  const h = whole + .5; cell('free', [h - mid[0], -mid[1], Math.max(h - mid[2], .5 - lo[2])], free, {open: true});
  if (parts.length) for (const pose of ['from', 'to']) cell(pose, stand, [V(pose, `${parts.join(', ')}: ${parts.map(k => `${def.moving[k][pose]}${def.moving[k].how === 'turn' ? '°' : ' m'}`).join(', ')}`, 35, lift, whole * 1.12, mid, 'lamp')], {pose: Object.fromEntries(parts.map(k => [k, pose === 'from' ? 0 : 1]))});
}
let y0 = -12.5; const probes = {};
for (const c of cells) {
  c.frame = place(138.7, y0, 22.473, Math.PI / 2); y0 += c.d + 1;
  const world = p => add(c.frame.o, add(mul(c.frame.X, p[0]), add(mul(c.frame.Y, p[1]), mul(c.frame.Z, p[2])))), way = p => sub(world(p), c.frame.o);
  const inside = p => [Math.min(c.d - .12, Math.max(.05, p[0])), Math.min(c.yl - .12, Math.max(c.yr + .12, p[1])), Math.min(c.h - .1, Math.max(.06, p[2]))];
  const lights = l => l === 'lamp' ? {day: 0, lamp: 1} : {day: 1, lamp: 0};
  for (const v of c.list) { views[v.key] = {name: v.label, group: 'Bench', eye: world(inside(add(c.at, v.eye))), target: world(add(c.at, v.target)), fov: v.fov, ...lights(v.light), ...(wanted?.place && {mood: wanted.place}) /* with the grade: in the film's light of the room it is for (moods.ts) */}; order.push(v); }
  if (c.shot) {
    const s = c.shot; views.photo = {name: 'From the photographer’s place', group: 'Bench', eye: world(add(c.at, s.eye)), ...(s.forward ? {forward: way(s.forward), up: way(s.up), focal: s.focal, size: s.size, crop: s.crop} : {target: world(add(c.at, s.target)), fov: s.fov, ...(s.up && {up: way(s.up)})}), ...lights(shotFrom.light ?? 'day'), grey: true};
    order.push({key: 'photo', label: 'photographer’s place, grey, neutral', grey: true});
  }
  const a = world([0, c.yl, 0]), b = world([c.d, c.yr, c.h]);
  probes['bench-' + c.key] = {lo: a.map((v, i) => Math.min(v, b[i]) - .06), hi: a.map((v, i) => Math.max(v, b[i]) + .06), probe: world([c.d * .6, (c.yl + c.yr) / 2, c.h * .55])};
}

function room(g, c) {
  const {d, yl, yr, h} = c, step = d > 9 ? .6 : .3;
  const face = (o, du, dv, lu, lv, holes = [], s = step) => g.fill([[0, 0], [lu, 0], [lu, lv], [0, lv]], ([a, b]) => add(o, add(mul(du, a), mul(dv, b))), {holes, step: s});
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], N = v => mul(v, -1), w = yl - yr, pane = c.open ? null : [Math.max(.3, d - 3.1), .5, d - .3, h - .25];
  g.mat('bench/wall'); face([0, yr, 0], Y, Z, w, h); face([d, yl, 0], N(Y), Z, w, h); face([0, yl, 0], X, Z, d, h); face([d, yr, 0], N(X), Z, d, h, pane ? [pane] : []); face([0, yr, h], Y, X, w, d);
  g.mat('bench/floor'); face([0, yr, 0], X, Y, d, w);
  // A dark skin outside, so that daylight comes in by the window only.
  const e = .1; g.mat('dark'); for (const q of [[[-e, yr - e, -e], Y, Z, w + 2 * e, h + 2 * e], [[d + e, yr - e, -e], Y, Z, w + 2 * e, h + 2 * e], [[-e, yl + e, -e], X, Z, d + 2 * e, h + 2 * e], [[-e, yr - e, -e], X, Y, d + 2 * e, w + 2 * e], [[-e, yr - e, h + e], X, Y, d + 2 * e, w + 2 * e]]) face(...q, [], 1);
  face([d + e, yr - e, -e], N(X), Z, d + 2 * e, h + 2 * e, pane ? [pane.map(v => v + e)] : [], 1);
  if (pane) { const [a, b, s, t] = pane, u = d - s, v = d - a; g.quad([u, yr, b], [v - u, 0, 0], [0, -e, 0]); g.quad([u, yr, t], [v - u, 0, 0], [0, -e, 0]); g.quad([u, yr, b], [0, -e, 0], [0, 0, t - b]); g.quad([v, yr, b], [0, -e, 0], [0, 0, t - b]); }
  const lamp = (p, power) => { g.mat('bulkhead'); g.at(place(...p), () => g.turn([[.001, -.035], [.025, -.025], [.035, 0], [.025, .025], [.001, .035]], 12)); g.lamp(p, c.open ? [.78, .78, .78] : [1, .72, .42], power, .05); };
  const L = add(c.at, mid);
  if (c.open) { lamp([Math.min(d - .3, L[0] + whole * .7), yl * .5, h - .25], 6); lamp([.3, yr * .5, h - .25], 4); lamp([Math.min(d - .3, L[0] + whole * .4), yr * .4, .15], 4); lamp([.3, yl * .4, .15], 3); }
  else lamp([Math.min(d - .4, c.at[0] + hi[0] + 1.1), .45, h - .2], 6);
}
function measures(g, c) {
  const bar = (p, n, l, t) => { for (let i = 0; i < n; i++) { g.mat(i % 2 ? 'bench/black' : 'bench/white'); g.box(add(p, mul(t, i * l)), add(add(p, mul(t, (i + 1) * l)), t[2] ? [.02, .02, 0] : [.012, 0, .003])); } };
  // A metre of ten parts, standing; and ten centimetres lying close by, for small things.
  const left = lo[1] - .16, x = mount === 'wall' ? .002 : c.at[0] + mid[0], foot = mount === 'wall' ? Math.max(.02, c.at[2] + mid[2] - .5) : mount === 'ceiling' ? c.h - 1 : c.at[2];
  bar([x, left, foot], 10, .1, [0, 0, 1]);
  if (Math.max(...size) < .9) { if (mount === 'wall') for (let i = 0; i < 10; i++) { g.mat(i % 2 ? 'bench/black' : 'bench/white'); g.box([.001, -.05 + i * .01, c.at[2] + lo[2] - .03], [.004, -.04 + i * .01, c.at[2] + lo[2] - .018]); } else if (mount !== 'ceiling') bar([c.at[0] + hi[0] + .02, -.05, c.at[2] + .0005], 10, .01, [0, 1, 0]); }
  if (mount === 'table') { g.mat('bench/wall'); g.box([.1, Math.min(-.45, lo[1] - .25), 0], [c.at[0] + hi[0] + .22, Math.max(.45, hi[1] + .2), table], {bevel: .004}); }
}
// A grey man of 1.75 m, for size.
function person(g) {
  g.mat('bench/person'); const ring = (z, a, b, x = 0) => Array.from({length: 14}, (_, i) => { const q = i / 14 * 2 * Math.PI; return [x + a * Math.cos(q), b * Math.sin(q), z]; });
  g.loft([[.84, .10, .16], [.95, .115, .175], [1.10, .10, .15], [1.30, .12, .185], [1.42, .10, .20], [1.48, .06, .11], [1.52, .05, .055]].map(r => ring(...r)), {closeU: true});
  g.loft([[1.505, .02, .02], [1.53, .07, .055], [1.60, .098, .076], [1.67, .098, .08], [1.72, .07, .06], [1.75, .004, .004]].map(r => ring(...r, .012)), {closeU: true});
  for (const s of [-1, 1]) {
    g.tube([[0, s * .09, .88], [.01, s * .095, .5], [-.01, s * .10, .06]], t => .085 - .038 * t, 10, {caps: true}); g.box([-.08, s * .10 - .045, 0], [.18, s * .10 + .045, .08], {bevel: .02});
    g.tube([[0, s * .20, 1.42], [-.01, s * .255, 1.12], [.05, s * .27, .84], [.07, s * .268, .75]], t => .048 - .02 * t, 8, {caps: true});
  }
}
// Where he stands: on the left of the object, or on its right if he would come
// between the photographer and the object, or nowhere if he would there too.
function manAt(c) {
  const x = Math.max(.35, c.at[0] + (mount === 'wall' ? .35 : mid[0])), places = [[x, Math.max(hi[1] + .55, .6)], [x, Math.min(lo[1] - .55, -.6)]];
  if (!c.shot) return places[0];
  const e = add(c.at, c.shot.eye), seen = [];
  for (const px of [lo[0], hi[0]]) for (const k of [0, .25, .5, .75, 1]) seen.push(add(c.at, [px, lo[1] + (hi[1] - lo[1]) * k, 0]));
  const clear = ([mx, my]) => seen.every(p => { const u = p[0] - e[0], v = p[1] - e[1], t = Math.min(1, Math.max(0, ((mx - e[0]) * u + (my - e[1]) * v) / (u * u + v * v || 1))); return Math.hypot(e[0] + u * t - mx, e[1] + v * t - my) > .36; });
  return places.find(clear) ?? null;
}

let made = null;
MODULES.bench = async () => ({views, probes, default: s => {
  if (older) s.props.found.set(name, {name, def: older});
  for (const [k, v] of Object.entries({floor: .30, wall: .46, person: .36, white: .80, black: .025})) addMaterial('bench/' + k, {tint: [v, v, v], tex: 'plain', size: 1, rough: k === 'floor' ? .6 : .8, known: 'Neutral grey of the bench'});
  const base = {evidence: 'crew/PROPS.md: the bench, not a place in the ship', status: 'inferred', region: 'bench'};
  s.part({id: 'bench', name: 'Bench', parent: 'ship', material: 'bench/wall', ...base});
  s.kind('bench/person', {material: 'bench/person', evidence: base.evidence, label: 'A man of 1.75 m', solid: true}, person);
  for (const c of cells) {
    s.part({id: `bench/${c.key}`, name: 'Room of the bench', parent: 'bench', material: 'bench/wall', ...base}, g => g.at(c.frame, () => { room(g, c); if (!c.open) measures(g, c); const at = c.key === 'set' && manAt(c); if (at) g.put('bench/person', ...at, 0); }));
    s.part({id: `bench/${c.key}/object`, name: def.label, parent: `bench/${c.key}`, material: def.material && !(def.materials ?? {})[def.material] ? def.material : 'white', evidence: def.evidence, status: def.status, ship: def.ship ?? 'Titanic', region: 'bench'}, g => g.at(c.frame, () => g.put('prop/' + name, ...c.at, 0, {with: options, pose: c.pose})));
  }
  made = s.props.make(s, name, {with: options}); made.warnings = s.props.warnings;
}});

// --- build, look, lay out -------------------------------------------------------------
if (!onlyPictures) {
  const free = await slot('small', 3, console.log), t = Date.now();
  process.argv = [...process.argv.slice(0, 2), '--only', 'bench', '--out', pack, '--rays', rays, ...quick ? ['--no-light'] : []];
  await import('./build.mjs'); free(); lap('build', t);
}
made ??= got; made.warnings ??= props.warnings;
const notes = [...made.warnings];
if (wanted?.size) { const o = size.map((v, i) => v / wanted.size[i]); if (o.some(v => v < .8 || v > 1.25)) notes.push(`size ${size.map(v => v.toFixed(3)).join(' x ')}, the list has ${wanted.size.join(' x ')}`); }
if (wanted?.budget && wanted.budget !== def.budget) notes.push(`budget ${def.budget}, the list has ${wanted.budget}`);
let gate = null; const gateFile = join(here, 'ship/palette/gate.mjs');
if (existsSync(gateFile) && !old) try { gate = await (await import(pathToFileURL(gateFile).href)).gate({name, def, part: {triangles: made.tris, materials: made.materials, size, status: def.status, ...made.mesh}, sheets: made.sheets.map(piece => { const p = JSON.parse(readFileSync(join(here, `../public/fresh/tex/prop-${name}.json`), 'utf8')).places[name][piece]; return {piece, pixels: p.pixels, mm: [p.w, p.h], perPixel: p.w / p.pixels[0]}; })}); } catch (e) { notes.push(`the propmaster's gate failed: ${e.message}`); }
// Pieces that hang in the air: shades without a carrier, tops without a leg.
// The ship had 2100 of them before anyone looked (crew/clash.mjs, `float`).
{
  const run = spawnSync(process.execPath, [join(here, 'crew/clash.mjs'), pack, '--check', 'float', '--min', '2', '--all', '--limit', '400'], {encoding: 'utf8'}), seen = new Set();
  const loose = [];
  // With --all each finding has a line of its own; the same piece shows up in every cell.
  for (const l of run.stdout.split('\n')) { const t = l.includes('[prop/' + name) && l.includes('a loose piece of it') && /[\d.]+ cm from the nearest thing, .*/.exec(l)?.[0].trim(); if (t && !seen.has(t)) { seen.add(t); loose.push(t); } }
  if (run.status) notes.push('the check for loose pieces failed: ' + run.stderr.split('\n')[0]);
  else if (loose.length) notes.push(`${loose.length} loose piece${loose.length > 1 ? 's' : ''} that touch${loose.length > 1 ? '' : 'es'} nothing: ${loose.slice(0, 4).join('; ')}. Where: node fresh/crew/clash.mjs ${pack} --check float`);
}
if (onlyBuild) { console.log(`${pack}: ${made.tris} triangles. ${((Date.now() - began) / 1000).toFixed(1)} s`); for (const n of notes) console.warn('Note: ' + n); process.exit(0); }

t0 = Date.now();
// `photo` has the shape of the picture it is held against.
const c = shotFrom?.crop, shape = v => v !== 'photo' ? [960, 720] : (([w, h]) => { const k = Math.min(1200 / w, 900 / h); return [Math.round(w * k), Math.round(h * k)]; })(c ? [c[2] - c[0], c[3] - c[1]] : shotFrom.pixels);
const tag = (k, g) => `prop-${id.slice(0, 38)}-${k}${g ? '-graded' : ''}`, list = order.flatMap(v => [{...v, graded: 0}, ...(v.main && !quick ? [{...v, graded: 1}] : [])]).map(v => ({as: tag(v.key, v.graded), view: v.key, w: shape(v.key)[0], h: shape(v.key)[1], graded: v.graded, label: v.label}));
const r = await shots(pack, list, {say: console.log}).catch(e => die('No pictures: ' + e.message)); lap('pictures', t0);
if (!r.graded) notes.push('the page has no grade yet, so every picture is neutral');
for (const e of r.errors) notes.push('the page: ' + e.split('\n')[0]);
t0 = Date.now();
const sheet = {name, label: def.label, id, book, pictures, tiles: r.done.map(d => ({file: join(here, 'out', d.as + '.png'), label: d.label + (d.graded ? ', graded' : ''), key: d.view, graded: d.graded})),
  facts: [`${made.tris} triangles, budget ${def.budget}`, `${size.map(v => (v * 1000).toFixed(0)).join(' x ')} mm, ${mount}`, def.statusOf?.[kindOf] ?? `${def.status}${def.ship && def.ship !== 'Titanic' ? ' (' + def.ship + ')' : ''}`, `materials: ${made.materials.join(', ')}`, ...(made.lamps.length ? [`${made.lamps.length} lamps, ${made.lamps.map(l => l.power).join(' + ')}`] : []), ...(pictures.length ? [] : [def.photos?.length ? `NO PICTURE of this kind (${kindOf}) is known` :'NO EVIDENCE PICTURE is named in `photos`'])], notes, gate};
const file = join(book, 'sheet.json'); writeFileSync(file, JSON.stringify(sheet, null, 1)); python(join(here, 'bench.py'), 'sheet', file); lap('sheet', t0);
for (const n of notes) console.warn('Note: ' + n);
for (const g of gate ?? []) console.warn(`Gate, weight ${g.weight}: ${g.text}`);
console.log(`${((Date.now() - began) / 1000).toFixed(1)} s: ${Object.entries(took).map(([k, v]) => `${k} ${v}`).join(', ')}. Look round it: http://localhost:5229/fresh.html?pack=${pack}`);
process.exit(0);
