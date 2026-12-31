// The two inquiries of 1912 and other texts, on this computer. No need to go online.
//
//   node fresh/crew/inquiry.mjs <regex> [--in <regex>] [--limit 25]
//        paragraphs that match; --in narrows by file or title: BOTInq, USInq,
//        BOTReport, Barrett, Wilding, beesley, gracie
//   node fresh/crew/inquiry.mjs q 1868 [1900]     British questions by number
//   node fresh/crew/inquiry.mjs list [regex]      files and their titles
//   node fresh/crew/inquiry.mjs text <file>       one whole file as plain text
//
// Cite a question as "British inquiry q1868, Barrett"; a report by its page file.
import {readdirSync, readFileSync} from 'node:fs';
import {join, relative} from 'node:path';

const ROOT = '../titanicGame/_data/sources/', SKIP = /__pycache__|\.py$|\.pdf$|\.zip$|tinq_|^night_to_remember/;
const files = readdirSync(ROOT, {recursive: true, withFileTypes: true}).filter(d => d.isFile()).map(d => relative(ROOT, join(d.parentPath, d.name)).replaceAll('\\', '/')).filter(f => !SKIP.test(f)).sort();
const NAMED = {amp: '&', nbsp: ' ', quot: '"', lt: '<', gt: '>', frac12: '½', frac14: '¼', frac34: '¾', deg: '°', pound: '£', mdash: '-', ndash: '-', rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', hellip: '...'};
function load(f) {
  const b = readFileSync(ROOT + f), raw = /charset=("|')?utf-8/i.test(b.subarray(0, 2000).toString('latin1')) || f.endsWith('.txt') ? b.toString('utf8') : new TextDecoder('windows-1252').decode(b), plain = f.endsWith('.txt');
  const title = plain ? f : (raw.match(/<title>([^<]*)/i)?.[1] ?? f).replace(/^TIP \| /, '').trim(), from = raw.search(/<div id="inner"/i);
  const text = plain ? raw : (from < 0 ? raw : raw.slice(from)).replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/\s+/g, ' ').replace(/<(\/?(p|div|tr|li|h\d|table)|br)\b[^>]*>/gi, '\n').replace(/<\/t[dh]>/gi, ' | ').replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&(\w+);/g, (m, n) => NAMED[n] ?? m);
  return {f, title, lines: (plain ? text.split(/\r?\n\s*\r?\n/) : text.split('\n')).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean)};
}
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a.splice(i, 2)[1]; };
const limit = +opt('limit', 25), within = opt('in'), some = within ? files.filter(f => new RegExp(within, 'i').test(f)) : files;
const pool = () => { if (some.length || !within) return some.map(load); return files.map(load).filter(d => new RegExp(within, 'i').test(d.title)); };

if (a[0] === 'list') for (const d of files.map(load)) { if (!a[1] || new RegExp(a[1], 'i').test(d.f + d.title)) console.log(`${d.f}  ${d.title}`); }
else if (a[0] === 'text') { const d = load(a[1]); console.log(`${d.title}\n\n${d.lines.join('\n')}`); }
else if (a[0] === 'q') {
  const lo = +a[1], hi = +(a[2] ?? lo); let n = 0;
  for (const d of files.filter(f => /BOTInq\/BOTInq\d/.test(f)).map(load)) { let on = false, said = false; for (const l of d.lines) { const m = l.match(/^(\d{1,5})\.\s/); if (m) on = +m[1] >= lo && +m[1] <= hi; if (on && n < 200) { if (!said) { console.log(`== ${d.title} [${d.f}]`); said = true; } console.log(l); n++; } } }
  if (!n) console.log('no such question');
} else if (a[0]) {
  const re = new RegExp(a.join(' '), 'i'); let n = 0, more = 0;
  for (const d of pool()) { let said = false; d.lines.forEach((l, i) => { if (!re.test(l)) return; if (n >= limit) { more++; return; } n++; if (!said) { console.log(`\n== ${d.title} [${d.f}]`); said = true; } const at = Math.max(0, l.search(re) - 350); console.log(`- ${at ? '...' : ''}${l.slice(at, at + 800)}`); if (/^\d+\..*\?$/.test(l) && d.lines[i + 1]) console.log(`  ${d.lines[i + 1].slice(0, 400)}`); }); }
  console.log(`\n${n} shown${more ? `, ${more} more: narrow with --in or raise --limit` : ''}`);
} else console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\nimport')[0].replace(/^\/\/ ?/gm, ''));
