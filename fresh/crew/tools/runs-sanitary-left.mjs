// The baths, basins, closets and sinks whose water or waste does not reach them yet: counted by deck, and with
// --all by name. runs-sanitary-lead.mjs found no way there among beams, ducts and other pipes, or none that
// keeps clear of a doorway. Reads the lists only (FRESH_RUNS=<copy> for those of a copy).
//
//   node fresh/crew/tools/runs-sanitary-left.mjs [--all]
import {all, jointsAt, site, wet} from '../../ship/sanitary.mjs';
import {listOf} from '../../ship/networks.mjs';

const KEY = {'fresh/cold': 'fc', 'fresh/hot': 'fh', 'salt/cold': 'sc', 'salt/hot': 'sh'}, NEAR = .012;
const F = listOf('plumbing-fresh'), W = listOf('plumbing-waste'), off = (p, q) => Math.hypot(...q.map((v, k) => v - p[k])), water = [], waste = [], decks = {};
for (const i of all()) {
  const t = wet(i) && site(i, i.d), J = t && jointsAt(t, i); if (!J) continue; const d = decks[i.id.split('/')[0]] ??= {water: 0, waste: 0};
  const short = Object.entries(KEY).filter(([s, k]) => { const e = F.get(`${s}/to/${i.id}`); return J[k] && e?.path && off(e.path.at(-1), J[k]) > NEAR; }).map(([s]) => s);
  if (short.length) { d.water += short.length; water.push(`${i.id}: ${short.join(', ')}`); }
  const e = W.get(`waste/${i.id.replaceAll('/', '.')}`) ?? W.get('waste/tap/' + i.id); if (!e?.path || off(e.path[0], J.waste.slice(0, 2)) > NEAR) { d.waste++; waste.push(i.id); }
}
console.table(decks); console.log(`${Object.values(decks).reduce((n, d) => n + d.water, 0)} water pipes at ${water.length} fittings, ${waste.length} wastes`);
if (process.argv.includes('--all')) console.log(['water:', ...water, 'waste:', ...waste].join('\n'));
