// Every module of the ship, in the order it is built. A module exports a
// default function that draws it, and may export:
//   views   named places to look from
//   room    {lo, hi, probe}: the box a polished room mirrors, and its middle
//   probes  the same for several rooms, by name
//   rooms   ids of plan rooms it draws itself, so the cabins leave them alone
//   clearViews  moves any module's views out of what this one put in their way
//   before  a function that runs before anything is drawn: takes, and kinds
//           that replace those of a room module
import {existsSync} from 'node:fs';
import {OUTSIDE, claimed, untaken} from './claims.mjs';
import {finer} from './finer.mjs';
import {pierce} from './pierce.mjs';
import {roomOf} from './plan.mjs';
import {loadProps} from './props.mjs';
import {fetch, usable} from '../drawn/store.mjs';
import {PARALLEL_SET, runParallelModules, mergeModule} from './parallel.mjs';

const file = path => existsSync(new URL(path, import.meta.url)) ? () => import(path) : null;

// The trades work over the rooms, each in a file of its own that need not
// exist yet. A later trade may hang things on the parts of an earlier one.
export const TRADES = ['openings', 'hand-doors', 'ways', 'panelling', 'flooring', 'ceilings', 'furniture', 'first', 'lower', 'passage', 'galleys', 'crewspaces', 'fittings', 'bridge', 'bridge-gear' /* draws nothing with FRESH_BRIDGE=old */, 'steering', 'ground-tackle', 'deckgear', 'ventilation',
  'plumbing', 'plumbing-waste', 'plumbing-pumps', 'plumbing-fresh', 'lights', 'electrical', 'damage', 'deck-wood', 'deck-a', 'deck-walls', 'deck-windows', 'coal-shoots', 'marconi', 'fire-gear', 'lifebelts', 'cabin-doors', 'purser', 'port-linings' /* after all who show side lights: it draws those left over */, 'signs', 'stowage', 'hold-lamps', 'quarters-curtains' /* after the beds and windows it hangs them at */, 'cabin-wires'];

const all = {
  front: async () => { const m = await import('./front.mjs'); return {default: s => m.front(s, {whole: true})}; },
  smoking: async () => { const m = await import('./smoking.mjs'); return {...m, rooms: ['a-smoke'], default: s => m.smoking(s, {whole: true})}; },
  hull: file('./hull.mjs'),
  upper: file('./upper.mjs'),
  cabins: file('./cabins.mjs'),
  stairs: file('./rooms/stairs.mjs'),
  lounge: file('./rooms/lounge.mjs'),
  dining: file('./rooms/dining.mjs'),
  restaurant: file('./rooms/restaurant.mjs'),
  baths: file('./rooms/baths.mjs'),
  machinery: file('./rooms/machinery.mjs'),
  second: file('./rooms/second.mjs'),
  ...Object.fromEntries(TRADES.map(t => [t, file(`./trades/${t}.mjs`)])),
};
export const MODULES = Object.fromEntries(Object.entries(all).filter(([, load]) => load));

// Draws the ship, or the modules named in `only`, less those in `without`.
// `modules` may stand in for the list above, in a test.
export async function assemble(ship, how = {}) {
  // Drawn already from the very same files, by anybody? fresh/drawn/store.mjs.
  if (usable(ship, how) && [...how.only ?? [], ...how.without ?? []].every(n => MODULES[n])) { const kept = await fetch(ship, how, MODULES, await loadProps(), async (...a) => (await import('../shots.mjs')).place(...a)); if (kept) return kept; }
  // Tests and tools draw the ship too. Four at a time: more only slow each other
  // down. The place is given back when the ship is drawn, not at the end of the
  // test. A build or a bench holds a place of its own already.
  let free; if (!how.modules && !globalThis.freshPlaced) { const {place} = await import('../shots.mjs'); free = await place('draw', 4, t => console.error(`${t}. Four others are drawing the ship; this one starts by itself.`)); }
  OUTSIDE.inside++; try { return await draw(ship, how); } finally { OUTSIDE.inside--; free?.(); }
}
// `mesh: false`: whoever asks only for parts, places and lines, not for triangles. The points
// and triangles of a module are thrown away as soon as it is drawn: of the whole ship they
// take 3.5 GB, and they are all that grows.
const GEOMETRY = ['pos', 'nrm', 'uv', 'vmat', 'vpart', 'vleaf', 'idx'];
const forget = s => { if (s) for (const k of GEOMETRY) s[k] = []; };
async function draw(ship, {only, without = [], modules = MODULES, each, mesh = true}) {
  for (const n of [...only ?? [], ...without]) if (!modules[n]) throw Error(`No module called ${n}. ${TRADES.includes(n) ? `ship/trades/${n}.mjs has not been written` : 'There are ' + Object.keys(modules).join(', ')}`);
  const views = {}, probes = {}, loaded = [];
  for (const [name, load] of Object.entries(modules)) if ((!only || only.includes(name)) && !without.includes(name)) loaded.push([name, await load()]);
  for (const [, m] of loaded) for (const id of m.rooms ?? []) { roomOf(id); claimed.add(id); }
  // The objects, each in a file of its own under props/. Without one, nothing
  // here changes the ship.
  ship.props ??= await loadProps();
  for (const [name, m] of loaded) { ship.by = name; m.before?.(ship); }
  // Run the 13 independent heavy modules in parallel across worker_threads on full mesh builds.
  const canParallel = mesh && modules === MODULES && !only && !without.length && !each && !process.env.FRESH_SERIAL;
  const par = canParallel ? await runParallelModules(loaded.map(([n]) => n)) : null;
  for (const [name, m] of loaded) {
    ship.by = name;
    if (par?.byMod.has(name)) mergeModule(ship, par.byMod.get(name));
    else m.default(ship);
    each?.(name);
    if (!mesh) { for (const [, q] of loaded) q.keep?.(ship); /* what a later module needs of these triangles */ forget(ship); forget(ship.kinds); }
    Object.assign(views, m.views);
    if (m.room) probes[name] = m.room;
    Object.assign(probes, m.probes);
  }
  for (const [, m] of loaded) m.clearViews?.(views);
  ship.by = ''; ship.props.finish(ship); if (mesh) { ship.pierced = pierce(ship); ship.cut = finer(ship); } // how many triangles that added
  // In a whole ship a take that meets nothing is a wrong name.
  const lost = untaken().map(t => `${t.by} takes ${t.what}, and there is no such surface`);
  if (lost.length && !only) throw Error(lost.join('\n'));
  return {views, probes, loaded: loaded.map(([n]) => n), warnings: lost};
}
