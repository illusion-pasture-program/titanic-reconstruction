// Sets finished objects side by side in one room, under one light: do they look
// like one ship? One picture under a lamp, one in daylight, one in white light,
// laid one below the other.
//
//   node fresh/crew/lineup.mjs <name> <name> ... [--rays 256] [--dir <folder>] [--as wash]
//
// The sheet is fresh/out/props/lineup-<as>.jpg. Objects for the floor stand on
// it, those for a table on a grey block, those for the wall hang behind and
// those for the ceiling from it. Pack: public/fresh-lineup-<as>.
import {spawnSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {place as slot, shots} from '../shots.mjs';
import {Ship, addMaterial, place, add, mul} from '../ship/core.mjs';
import {SETTINGS, loadProps} from '../ship/props.mjs';
import {MODULES} from '../ship/modules.mjs';
import {shell} from '../ship/trades/store.mjs';

const args = process.argv.slice(2), here = import.meta.dirname, opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; };
const rays = opt('rays', '256'), dir = opt('dir'), names = args, die = t => { console.error(t); process.exit(1); };
const as = opt('as', names.join('-')).toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 30);
if (names.length < 2) die('node fresh/crew/lineup.mjs <name> <name> ... [--rays 256] [--dir <folder>] [--as wash]');
if (dir) SETTINGS.dir = resolve(dir);
SETTINGS.sheets = 'own';
const props = await loadProps(), GAP = .18, TABLE = .75, TALL = 2.75;
const row = names.map(n => { const e = props.found.get(n); if (!e) die(`There is no object ${n}`); const m = e.error ? e : props.make(new Ship(), n); if (m.error) die(`${n} is broken: ${m.error.message}`); return {n, def: e.def, lo: m.lo, hi: m.hi, lamps: m.lamps.length}; });
// Each stands in its own width; the row is centred.
let W = 0; for (const r of row) { r.y0 = W; W += r.hi[1] - r.lo[1] + GAP; } W -= GAP;
const up = r => ({floor: 0, table: TABLE, wall: (r.def.up ?? 1.4), ceiling: TALL})[r.def.mount], out = r => ({floor: .25 - r.lo[0], table: .3 - r.lo[0], wall: 0, ceiling: .5 - r.lo[0]})[r.def.mount];
const lo = Math.min(...row.map(r => up(r) + r.lo[2])), hi = Math.max(...row.map(r => up(r) + r.hi[2])), front = Math.max(...row.map(r => out(r) + r.hi[0]));
// The picture is as wide as the row, or as high as the tallest asks.
const wide = Math.max(W, .3) * 1.12, high = Math.max(hi - lo, .2) * 1.12, ratio = Math.min(2.6, Math.max(1, wide / high)), span = Math.max(wide, high * ratio), fov = 34, far = span / 2 / Math.tan(fov * Math.PI / 360);
const ROOM = Math.max(3, W + 1.6), DEEP = Math.max(3.4, front + far + .4), HIGH = Math.max(TALL, hi + .2), px = [1800, Math.round(1800 / ratio)];
if (Math.max(ROOM, DEEP) > 24) die(`The row is ${W.toFixed(1)} m wide, too much for one room`);
const frames = {lamps: place(138.7, -3.5, 22.473, Math.PI / 2), white: place(138.7, -3.5 - DEEP - 1, 22.473, Math.PI / 2)}, world = (f, p) => add(f.o, add(mul(f.X, p[0]), add(mul(f.Y, p[1]), mul(f.Z, p[2])))), views = {}, probes = {};
for (const [room, f] of Object.entries(frames)) {
  const mid = (lo + hi) / 2, eye = Math.min(HIGH - .15, Math.max(.2, mid + span * .06));
  for (const [l, day, lamp] of room === 'lamps' ? [['lamp', 0, 1], ['day', 1, 0]] : [['white', 0, 1]]) views[l] = {name: l, group: 'Line-up', eye: world(f, [front + far, 0, eye]), target: world(f, [front, 0, mid]), fov, day, lamp};
  const a = world(f, [0, ROOM / 2, 0]), b = world(f, [DEEP, -ROOM / 2, HIGH]); probes['lineup-' + room] = {lo: a.map((v, i) => Math.min(v, b[i]) - .06), hi: a.map((v, i) => Math.max(v, b[i]) + .06), probe: world(f, [DEEP * .55, 0, HIGH * .55])};
}
for (const [k, v] of [['wall', .42], ['ground', .30]]) addMaterial('store/' + k, {tint: [v, v, v], tex: 'plain', size: 1, rough: .8, known: 'Neutral grey of the swatches'});
MODULES.lineup = async () => ({views, probes, default: s => {
  const base = {evidence: 'crew/props/STORE.md: a line-up, not a place in the ship', status: 'inferred', region: 'lineup', material: 'store/wall'};
  s.part({id: 'lineup', name: 'Line-up', parent: 'ship', ...base});
  for (const [room, f] of Object.entries(frames)) s.part({id: `lineup/${room}`, name: 'Line-up', parent: 'lineup', ...base}, g => g.at(f, () => {
    const n = Math.max(1, Math.round(ROOM / 1.6));
    shell(g, {W: ROOM, d: DEEP, h: HIGH, sky: room === 'lamps', lamps: Array.from({length: n}, (_, i) => [Math.min(DEEP - .3, front + .9), ((i + .5) / n - .5) * ROOM + .3, HIGH - .22]), power: 5});
    for (const r of row) {
      const y = r.y0 - r.lo[1] - W / 2;
      if (r.def.mount === 'table') { g.mat('store/ground'); g.box([.1, y + r.lo[1] - .04, 0], [out(r) + r.hi[0] + .1, y + r.hi[1] + .04, TABLE], {bevel: .003}); }
      g.put('prop/' + r.n, out(r), y, r.def.mount === 'ceiling' ? HIGH : up(r), 0, {lamp: false});
    }
  }));
}});
const free = await slot('small', 3, console.log), pack = 'fresh-lineup-' + as;
process.argv = [...process.argv.slice(0, 2), '--only', 'lineup', '--out', pack, '--rays', rays];
await import('../build.mjs'); free();
const r = await shots(pack, ['lamp', 'day', 'white'].map(l => ({as: `lineup-${as}-${l}`, view: l, w: px[0], h: px[1], graded: 0})), {say: console.log}); for (const e of r.errors) console.warn('The page: ' + e.split('\n')[0]);
mkdirSync(join(here, '../out/props'), {recursive: true});
const p = spawnSync('python', [join(here, 'lineup.py'), as, ...names], {encoding: 'utf8'}); console.log(p.stdout.trim()); if (p.status) die(p.stderr);
process.exit(0);
