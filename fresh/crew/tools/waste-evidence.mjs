// What vouches for the ends of the drains: the fixtures, traps, tanks and outlets among the
// `things` of runs/plumbing-waste.json. The pipes between them have it from their groups.
// plumbing-waste-runs.mjs asks this for every thing it writes.
//
// The list has been worked on since by other tools, so that making it anew would lose their work.
// Run by itself this file gives the evidence to entries that have none, and leaves all others:
//
//   FRESH_RUNS=<copy of crew/runs> node fresh/crew/tools/waste-evidence.mjs
//
// No source describes a drain of the ship. The Shipbuilder names the sanitary pumps in the wings
// of the engine room (p0235) and nothing more of soil or waste; so that is all it is cited for
// here, besides its plates. The status is that of the entry, the place where a drain begins or
// ends, and that is always inferred. How well the fixture itself is known stands in the words.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isLive, writeFileSync} from './runs-lock.mjs';

const NAME = {wash: 'basin', wc: 'closet', bath: 'bath', tank: 'tank', sink: 'sink', boilerPot: 'boiler', bubbler: 'drinking fountain', stall: 'stall', urinal: 'urinal', shower: 'shower', pool: 'swimming bath', ashEjector: 'ash ejector', ashOutlet: 'ash outlet', scupper: 'scupper'};
const NONE = 'The Shipbuilder 1911 describes no drain; of the sanitary system it names only the pumps in the wings of the engine room (p0235)';
const VALVE = 'British inquiry, day 21: the bulkhead committee asked for such valves on sanitary pipes below the bulkhead deck, a recommendation and no proof that she had them';

// What the source shows of a fixture, by `placed` of fixtures.json.
function shown(f) {
  const n = NAME[f.kind] ?? f.kind, p = f.placed ?? '';
  if (p === 'drawn') return `the ${n} is drawn in its place`;
  if (/^room and number drawn/.test(p)) return `the room and the number of its fixtures are drawn; the ${n}’s place in it is the model’s`;
  if (/^rule/.test(p)) return `the ${n} is set by a ${p}`;
  return p === 'room only' ? `only the room is drawn; no ${n}` : `the source gives the room; the ${n}’s place in it is the model’s`;
}

// `t`: an entry of `things`. `reg`: fixtures.json as a map by id.
export function evidenceOf(t, reg) {
  const say = evidence => ({status: 'inferred', evidence}), f = reg.get(t.id);
  if (f) return say(`${f.evidence}: ${shown(f)} (the fixture: ${f.status}). ${t.what === 'scupper' ? 'Its pipe' : t.what === 'tank' ? 'Its overflow' : 'Where its drain begins'} is inferred: no source shows it`);
  if (t.what === 'trap') return say(`By rule: a drain in the floor of every room with closets, urinals, showers or stalls. No plan shows one. ${NONE}`);
  if (t.what === 'outlet') return say(`Worked out: where the run that ends here meets the ship’s side. No source gives an outlet or its bore. ${/valve/.test(t.kind ?? '') ? `${t.kind[0].toUpperCase()}${t.kind.slice(1)} inferred. ${VALVE}` : NONE}`);
  if (t.what === 'tank' || t.what === 'pump') return say(`No source: worked out because the fixtures that drain here lie below the load line. ${NONE}`);
  if (t.what === 'valve') return say('Shipbuilder 1911, Plate V and Fig. 88: the swimming bath. That it is emptied through a valve in its floor is inferred, from its floor lying below the load line');
  throw Error(`waste-evidence: nothing is known for ${t.id} (${t.what})`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.env.FRESH_RUNS; if (!dir || isLive(join(dir, 'x.json'))) { console.error('Name a copy: FRESH_RUNS=<folder>'); process.exit(2); }
  const file = join(dir, 'plumbing-waste.json'), text = readFileSync(file, 'utf8'), reg = new Map(JSON.parse(readFileSync(join(dir, 'fixtures.json'), 'utf8')).fixtures.map(f => [f.id, f]));
  const L = text.split('\n'), a = L.findIndex(l => l.startsWith('"things": [')), b = L.findIndex((l, i) => i > a && /^\],?$/.test(l)), n = {}; if (a < 0 || b < 0) throw Error('waste-evidence: no table `things`');
  for (let i = a + 1; i < b; i++) {
    const m = /^(\{.*)\}(,?)$/.exec(L[i]), t = JSON.parse(m[1] + '}'); if (t.evidence && t.status) continue;
    if (t.evidence || t.status) throw Error(`waste-evidence: ${t.id} has one of the two only`);
    L[i] = `${m[1]},${JSON.stringify(evidenceOf(t, reg)).slice(1)}${m[2]}`; n[t.what] = (n[t.what] ?? 0) + 1;
  }
  const out = L.join('\n'); JSON.parse(out); if (out !== text) writeFileSync(file, out);
  console.log(`${Object.values(n).reduce((s, v) => s + v, 0)} entries given evidence`, n);
}
