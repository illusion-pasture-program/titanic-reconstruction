// Checks runs/decks-close.json: every thing named by a picture exists, every thing is named, every pair exists.
//   node fresh/crew/tools/decks-check.mjs
import {readFileSync} from 'node:fs';
const read = f => JSON.parse(readFileSync(new URL('../runs/' + f, import.meta.url), 'utf8'));
const run = read('decks-close.json'), pairs = read('decks-pairs.json');
const list = Array.isArray(pairs) ? pairs : pairs.pairs;
const ids = new Set(run.things.map(t => t.id)), used = new Set(run.pictures.flatMap(p => p.things));
const named = run.pictures.filter(p => p.camera).map(p => p.camera.pair);
const say = (what, a) => console.log(what, a.length ? a.join(', ') : 'none');
say('unknown things:', [...used].filter(i => !ids.has(i)));
say('things in no picture:', [...ids].filter(i => !used.has(i)));
say('doubled things:', run.things.map(t => t.id).filter((id, i, a) => a.indexOf(id) !== i));
say('cameras without a pair:', named.filter(n => !list.some(p => p.id === n)));
say('pairs without a picture:', list.map(p => p.id).filter(n => !named.includes(n)));
say('pairs without differs:', list.filter(p => !p.differs?.length).map(p => p.id));
const count = {};
for (const t of run.things) count[t.ours] = (count[t.ours] || 0) + 1;
console.log(run.pictures.length, 'pictures,', run.things.length, 'things', count);
for (const p of list) console.log(p.id, p.camera.eye.map(v => +v.toFixed(2)).join(' '), p.rough ? 'rough' : '');
