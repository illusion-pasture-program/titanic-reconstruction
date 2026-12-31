// One number says how far the under side of a deck lies below its walking surface: UNDER in
// fresh/ship/plan.mjs. The rooms and the steel list once had one each, .10 and .03, and every
// beam a room drew hung .07 under the same beam in the list (#2472, #2497).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdtempSync, rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {plan, UNDER, RAISED, deckZ, headAt, above, roomOf} from '../fresh/ship/plan.mjs';
import {steelUnder} from '../fresh/ship/lay.mjs';
import {ROOF_UNDER} from '../fresh/ship/steel.mjs';

// The rooms whose ceiling is the ship's own steel.
// NOT YET RIGHT, two of them: a room has one height, that of its middle, and there the deck
// above does not rise with the floor. Their ceilings leave the beams toward the ends by this
// much. To be mended in the rooms; the limit is here so that it is not forgotten or grows.
const LEFT = {'d3-saloon': .037, 'd3-promenade': .102};
const BARE = ['f-third-dining-aft', 'f-third-dining-forward', 'c-3lobby', 'd3-saloon', 'd3-promenade', 'c-3general', 'c-3smoke'];

test('the ceiling of every room with bare steel lies at the heads of the beams in the list', () => {
  for (const id of BARE) {
    const r = roomOf(id), B = steelUnder(above(r.d)).beams.filter(b => b.x > r.box[0] && b.x < r.box[2]); assert.ok(B.length > 3, `${id} has beams`);
    for (const b of B) { const off = r.floor(b.x) + r.height - b.head; assert.ok(Math.abs(off) <= (LEFT[id] ?? .005), `${id}: ceiling ${off.toFixed(3)} from the head of ${b.id}`); }
  }
});
test('girders and pillars follow the beams down', () => {
  const runs = JSON.parse(readFileSync(new URL('../fresh/crew/runs/hull.json', import.meta.url), 'utf8')).runs; let n = 0, roofs = 0;
  // Two roofs of the boat deck are raised, and the lounge has a crown over that: crew/tools/hull-upper.mjs.
  const crown = plan.houses.boat.platforms.find(p => p.id === 'lounge-crown').rise;
  for (const r of runs) if (['beam', 'girder'].includes(r.what)) { const d = r.id.split('/')[2], [x, , z] = r.path[0]; if (d === 'roof') { if (r.what === 'girder') continue; /* two, under the beams of the smoking room */ const up = z + r.size[1] / 2 + ROOF_UNDER - deckZ('boat', x); assert.ok([RAISED, crown].some(v => Math.abs(v - up) < .002), `${r.id} hangs ${up.toFixed(3)} over the boat deck`); roofs++; } else if (r.what === 'beam') { assert.ok(Math.abs(deckZ(d, x) - UNDER - r.size[1] / 2 - z) < .002, r.id); n++; } else assert.ok(deckZ(d, x) - UNDER - z > r.size[1] / 2 + .15, `${r.id} hangs under the beams`); }
  assert.ok(n > 1000 && roofs > 60, `${n} beams, ${roofs} of raised roofs`);
});
test('a changed number moves rooms and steel alike', () => {
  const at = mkdtempSync(join(tmpdir(), 'under-')), out = join(at, 'hull.json');
  try {
    const hook = `import {registerHooks} from 'node:module'; registerHooks({load(url, c, next) { const r = next(url, c); if (!url.endsWith('/ship/plan.mjs')) return r; const s = String(r.source), t = s.replace('export const UNDER = .10;', 'export const UNDER = .16;'); if (s === t) throw Error('the number is not where it was'); return {...r, source: t}; }});`;
    const go = args => { const p = spawnSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(hook), ...args], {encoding: 'utf8'}); assert.equal(p.status, 0, p.stderr); return p.stdout; };
    go([fileURLToPath(new URL('../fresh/crew/tools/hull-runs.mjs', import.meta.url)), out]);
    const plan = new URL('../fresh/ship/plan.mjs', import.meta.url).href, head = Number(go(['--input-type=module', '-e', `import {headAt} from ${JSON.stringify(plan)}; console.log(headAt('F', 135.332))`]));
    const beam = JSON.parse(readFileSync(out, 'utf8')).runs.find(r => r.id === 'steel/beam/E/7F');
    assert.ok(Math.abs(headAt('F', 135.332) - head - .06) < 1e-6, 'the room comes down by .06'); assert.ok(Math.abs(beam.path[0][2] + beam.size[1] / 2 - head) < .002, 'and the beam with it');
  } finally { rmSync(at, {recursive: true, force: true}); }
});
