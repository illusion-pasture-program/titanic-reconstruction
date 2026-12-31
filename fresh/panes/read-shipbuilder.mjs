// Looks through the scanned volumes of The Shipbuilder for what is said of glass. Reads only.
//
//   node fresh/panes/read-shipbuilder.mjs "<words, a regular expression>" [letters shown round each find, 160] [only files whose path has this]
import {existsSync, readFileSync, readdirSync} from 'node:fs';

const ROOT = '../cleanTitanic2/evidence/', [words, round = 160, only = ''] = process.argv.slice(2), seek = new RegExp(words, 'gi');
const files = ['magazine', 'magazine-vol4', 'shipbuilder-volumes'].filter(d => existsSync(ROOT + d)).flatMap(d => readdirSync(ROOT + d, {recursive: true}).map(f => (d + '/' + f).replaceAll('\\', '/'))).filter(f => /\.(json|txt|md|jsonl)$/.test(f) && f.includes(only));
// All strings of a page in their order; broken words and lines joined.
const strings = v => typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []; let n = 0; const seen = new Set();
for (const f of files) {
  let t = readFileSync(ROOT + f, 'utf8').replace(/^\uFEFF/, ''); if (f.endsWith('.json')) try { t = strings(JSON.parse(t)).join('\n'); } catch { console.log('not read:', f); continue; }
  t = t.replace(/[-\u00AD]\s*\r?\n\s*(?=[a-z])/g, '').replace(/\s+/g, ' '); n++;
  for (const m of t.matchAll(seek)) { const s = t.slice(Math.max(0, m.index - round), m.index + m[0].length + +round), key = t.slice(m.index - 25, m.index + 45).toLowerCase().replace(/[^a-z0-9]/g, ''); if (seen.has(key)) continue; seen.add(key); console.log(`${f}: ...${s}...`); }
}
console.log(n + ' files');
