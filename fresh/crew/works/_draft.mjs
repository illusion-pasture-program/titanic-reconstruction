// A room with a few machines in it, set down as in the ship, to try them in the
// page: by hand, by the clock of the night, and what they cost.
//
//   node fresh/crew/works/_draft.mjs door-drive 6      into public/fresh-mechanisms
//   node fresh/crew/works/_draft.mjs davit-welin 6 open      without walls, under the sun
//
// Then /fresh.html?pack=fresh-mechanisms, or _page.mjs beside this file. Not a place in the ship.
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {addMaterial, place} from '../../ship/core.mjs';
import {MODULES} from '../../ship/modules.mjs';
import {SETTINGS} from '../../ship/props.mjs';
import {place as slot} from '../../shots.mjs';

const [name = 'door-drive', many = '6', how] = process.argv.slice(2), open = how === 'open', here = import.meta.dirname, N = +many;
if (existsSync(join(here, name + '.mjs'))) SETTINGS.dir = here;
const at = place(100, 0, 22.473, 0), W = N * 2.6 + 1, D = 8, H = 6, night = name === 'door-drive' ? [{t: 0, drive: 'fall'}, {t: 1200, drive: 'raise'}] : [{t: 1500, to: 53.95}];
MODULES.bench = async () => ({views: {works: {name: 'works', group: 'Works', eye: [106.5, 1, 24.6], target: [100.4, 0, 24.6], fov: 70, day: 0, lamp: 1}}, probes: {}, default: s => {
  for (const [k, v] of Object.entries({floor: .3, wall: .5})) addMaterial('bench/' + k, {tint: [v, v, v], tex: 'plain', size: 1, rough: .8, known: 'Neutral grey of the bench'});
  s.part({id: 'bench', name: 'Room of the machines', parent: 'ship', material: 'bench/wall', evidence: 'crew/works/draft.mjs: not a place in the ship', status: 'inferred', region: 'bench'}, g => g.at(at, () => {
    const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], no = v => v.map(t => -t), face = (o, u, v, lu, lv) => g.fill([[0, 0], [lu, 0], [lu, lv], [0, lv]], ([p, q]) => o.map((t, i) => t + u[i] * p + v[i] * q), {step: .5});
    g.mat('bench/wall'); if (!open) { face([0, -W / 2, 0], Y, Z, W, H); face([D, W / 2, 0], no(Y), Z, W, H); face([0, W / 2, 0], X, Z, D, H); face([D, -W / 2, 0], no(X), Z, D, H); face([0, -W / 2, H], Y, X, W, D); } g.mat('bench/floor'); face([0, -W / 2, 0], X, Y, D, W);
    for (let i = 0; i < N; i++) { const y = (i - (N - 1) / 2) * 2.6; g.put('prop/' + name, 1, y, .02, 0, {night}); g.lamp([5, y, H - .4], [1, .9, .8], 6, .08); }
  }));
}});
const free = await slot('small', 3, console.log); process.argv = [...process.argv.slice(0, 2), '--only', 'bench', '--out', 'fresh-mechanisms', '--rays', '48']; await import('../../build.mjs'); free();
