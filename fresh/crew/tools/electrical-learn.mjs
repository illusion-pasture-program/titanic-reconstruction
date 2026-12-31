// Takes from a clash check what only the built ship can tell, for the next
// round of electrical-runs.mjs: spots to keep clear of (`avoid`) and casing
// plates that a cable passes and that must be drilled (`cut`).
//
//   node fresh/crew/clash.mjs --systems drafts --json out.json
//   node fresh/crew/tools/electrical-learn.mjs out.json [--fresh]
//
// It adds to fresh/out/electrical-learnt.json; --fresh begins again. Uptakes are
// never drilled. What another trade may still move (plumbing-fresh, lamps,
// furniture) is not learnt.
import fs from 'node:fs';
const OUT = new URL('../../out/electrical-learnt.json', import.meta.url), file = process.argv[2], fresh = process.argv.includes('--fresh');
const old = !fresh && fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {avoid: [], cut: []}, found = JSON.parse(fs.readFileSync(file, 'utf8')).found.filter(f => f.by === 'electrical' && !/cable-in-tray|\/(dynamo|pillar)\/cable|feeder\/cable\/[^/]+\/\d/.test(f.a)), count = {};
const CUT = [[/er-casing/, 'engine casing'], [/tr-casing/, 'turbine casing'], [/boiler-casings/, 'boiler casing'], [/^hull\/ends/, 'end plating of the superstructure']], KEEP = new Set(['stands', 'thing', 'steel', 'door', 'stair', 'hatch', 'window', 'lift']), SOFT = /^(furnish|cabins\/[A-G]\/|cabins\/lamp)|\/(bowl|lamps?|settee)\b/;
// The router knows the plates of the uptakes from the ship's own picture, closer than a learnt box could say.
old.avoid = old.avoid.filter(a => !SOFT.test(a.why.replace(/^\S+ /, '')) && !/uptake/.test(a.why)); // what was learnt before these rules
for (const f of found) {
  if (f.kind === 'opening') { const c = CUT.find(c => c[0].test(f.b)); if (c && !old.cut.some(q => Math.hypot(...q.at.map((v, k) => v - f.at[k])) < .05)) { old.cut.push({what: c[1], at: f.at, for: f.a}); count.cut = (count.cut ?? 0) + 1; } continue; }
  if (!KEEP.has(f.kind) || f.with === 'electrical' || SOFT.test(f.b) || /^el\//.test(f.b) || /uptake/.test(f.text + f.b) || f.size < .012) continue;
  const r = /el-shafts|room-beams/.test(f.b) ? .12 : .06; /* long things: a small box would only shift the cable along them */ old.avoid.push({lo: f.at.map(v => +(v - r).toFixed(3)), hi: f.at.map(v => +(v + r).toFixed(3)), why: `${f.kind} ${f.b}`, for: f.a}); count[f.kind] = (count[f.kind] ?? 0) + 1;
}
fs.writeFileSync(OUT, JSON.stringify(old)); console.log('learnt', JSON.stringify(count), 'in all', old.avoid.length, 'to avoid,', old.cut.length, 'to drill');
