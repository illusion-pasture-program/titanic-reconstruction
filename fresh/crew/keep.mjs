// Save something found in research to the permanent library, with where it came from.
//
//   node fresh/crew/keep.mjs <file> --who <role> --title "<what it shows>" --source "<address, or book and page>" [--note "<doubts, what it is for>"]
//        [--ship "<ship>"] [--date "<date of the original>"] [--holder "<museum or owner>"] [--rights "<licence, or study only>"] [--status <word>]
//   node fresh/crew/keep.mjs find <words>       search what is there already
//   node fresh/crew/keep.mjs check [folder]     what is listed, what has no source, what changed, what is gone (--names, --json)
//   node fresh/crew/keep.mjs enter <list.json>  lines for files that lie in the library already: [{file, title, source, who, ...}]
//
// Copies to <library>/found/<role>/, checks the copy, and adds a line to <library>/found.jsonl. Never replaces a file.
// The list only grows. A later line about the same file adds to the earlier one; that is how a source is put right.
//   how    'worked out: ...' when nobody noted the source and it was found afterwards; 'unknown: ...' with what was tried
//   work   true: a maker's own working file (sheet, cut, printout), not evidence; source names its parents. For a whole folder, file ends in /**
import {appendFileSync, copyFileSync, createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, statSync, constants} from 'node:fs';
import {basename, dirname, extname, isAbsolute, join, relative, resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {parseArgs} from 'node:util';

const LIBRARY = process.env.TITANIC_LIBRARY ?? '../titanic-references';
const LIST = join(LIBRARY, 'found.jsonl');
const STATUS = ['measured', 'photograph', 'sister', 'maker', 'similar', 'film', 'inferred', 'unresolved'];
const MORE = ['ship', 'date', 'holder', 'rights', 'status'];
const text = f => readFileSync(f, 'utf8').replace(/^\uFEFF/, '');
const lines = f => existsSync(f) ? text(f).split(/\r?\n/).filter(Boolean) : [];
const stop = why => { console.error(why); process.exit(1); };
const slashes = f => f.replaceAll('\\', '/');
// In pieces, for some scans are too large to read at once.
const hash = async f => {
  const h = createHash('sha256');
  for await (const piece of createReadStream(f)) h.update(piece);
  return h.digest('hex');
};
// One write for each line, always at the end: makers save at the same time.
const add = r => appendFileSync(LIST, JSON.stringify(r) + '\n');

function csv(line) {
  const out = [];
  for (const m of line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)) out.push(m[1]?.replaceAll('""', '"') ?? m[2]);
  return out;
}

// Everything the library says about its files, from all its lists.
function register() {
  const files = new Map, work = [];
  const put = (file, r, list) => {
    const old = files.get(file) ?? {lists: []};
    files.set(file, {...old, ...Object.fromEntries(Object.entries(r).filter(([, x]) => x !== '' && x != null)), lists: [...old.lists, list]});
  };
  for (const l of lines(join(LIBRARY, 'index.csv')).slice(1)) { const [file, title, source] = csv(l); put(file, {title, source}, 'index.csv'); }
  for (const l of lines(join(LIBRARY, 'stage2-index.csv'))) { const [file, source] = csv(l); if (file.includes('/')) put(file, {source}, 'stage2-index.csv'); }
  for (const l of lines(LIST)) {
    let r;
    try { r = JSON.parse(l); } catch { console.error(`a line that cannot be read: ${l.slice(0, 80)}`); continue; }
    if (r.file.endsWith('/**')) work.push(r.file.slice(0, -2)); else put(r.file, r, 'found.jsonl');
  }
  return {files, work};
}

function walk(dir, work, out = []) {
  for (const e of readdirSync(join(LIBRARY, dir), {withFileTypes: true})) {
    const file = dir ? `${dir}/${e.name}` : e.name;
    if (e.isDirectory()) { if (!work.includes(file + '/')) walk(file, work, out); } else if (e.isFile()) out.push(file);
  }
  return out;
}

// A folder's SOURCES.md speaks for the files it names, also as `name-*.jpg` or `folder/`.
function notes(file, cache) {
  for (let dir = dirname(file); dir !== '.'; dir = dirname(dir)) {
    const f = `${dir}/SOURCES.md`;
    if (!cache.has(f)) cache.set(f, existsSync(join(LIBRARY, f)) ? text(join(LIBRARY, f)) : '');
    const said = cache.get(f), rest = file.slice(dir.length + 1);
    if (!said) continue;
    if (rest === 'SOURCES.md' || said.includes(basename(file)) || (rest.includes('/') && said.includes(rest.split('/')[0] + '/'))) return f;
    for (const [name] of said.matchAll(/[\w.-]*\*[\w.-]*/g))
      if (name.length > 4 && new RegExp('^' + name.replaceAll('.', '\\.').replaceAll('*', '.*') + '$').test(basename(file))) return f;
  }
  return '';
}

async function check(only, v) {
  const {files, work} = register(), cache = new Map, seen = new Map, folders = {};
  const names = {'no line': [], 'no source': [], unknown: [], changed: [], gone: [], double: []};
  let many = 0, bytes = 0;
  const all = walk('', work).filter(f => f.includes('/') && (!only || f.startsWith(only.replace(/\/*$/, '/'))));
  for (const file of all) {
    const r = files.get(file), said = notes(file, cache), path = join(LIBRARY, file);
    const kind = r?.work ? 'work' : r?.how?.startsWith('unknown') ? 'unknown' : r?.how?.startsWith('worked out') ? 'worked out' : r?.source || said ? 'source' : r ? 'no source' : 'no line';
    const top = file.split('/').slice(0, file.startsWith('harland') || file.startsWith('greenwich') ? 1 : 2);
    const row = folders[existsSync(join(LIBRARY, ...top)) && statSync(join(LIBRARY, ...top)).isDirectory() ? top.join('/') : top[0]] ??= {files: 0, source: 0, 'worked out': 0, unknown: 0, work: 0, 'no source': 0, 'no line': 0};
    row.files++; row[kind]++; many++; bytes += statSync(path).size;
    names[kind]?.push(file);
    const sha = await hash(path);
    if (r?.sha && r.sha !== sha) names.changed.push(file);
    if (seen.has(sha)) names.double.push(`${file} = ${seen.get(sha)}`); else seen.set(sha, file);
  }
  for (const file of files.keys()) if ((!only || file.startsWith(only)) && !existsSync(join(LIBRARY, file))) names.gone.push(file);
  if (v.json) return console.log(JSON.stringify({files: many, bytes, folders, names}, null, 1));
  console.table(folders);
  console.log(`${many} files, ${(bytes / 1e9).toFixed(1)} GB, without the working files in ${work.join(', ') || 'no folder'}`);
  for (const [what, list] of Object.entries(names)) {
    console.log(`${what}: ${list.length}`);
    if (v.names || what === 'changed' || what === 'gone') for (const f of list) console.log('  ' + f);
  }
  if (names.changed.length || names.gone.length) process.exitCode = 1;
}

async function enter(list) {
  let n = 0;
  for (const r of JSON.parse(text(list))) {
    if (!r.file || !r.who || !(r.source || r.how || r.work)) stop(`A line needs file, who, and source, how or work: ${JSON.stringify(r)}`);
    if (r.status && !STATUS.includes(r.status)) stop(`status is one of ${STATUS.join(', ')}`);
    const out = {...r, at: new Date().toISOString()};
    if (!r.file.endsWith('/**')) {
      const path = join(LIBRARY, r.file);
      if (!existsSync(path)) stop(`Not in the library: ${r.file}`);
      out.sha = await hash(path); out.size = statSync(path).size;
    }
    add(out); n++;
  }
  console.log(`${n} lines added`);
}

async function keep(first, v) {
  if (!first || !existsSync(first)) stop('Name a file that exists.');
  for (const k of ['who', 'title', 'source']) if (!v[k]?.trim()) stop(`--${k} is missing. A thing without its title and source is no evidence.`);
  if (!/^[a-z][a-z0-9-]*$/.test(v.who)) stop('--who is a role, such as `lights`.');
  if (v.status && !STATUS.includes(v.status)) stop(`--status is one of ${STATUS.join(', ')}`);
  const sha = await hash(first);
  const known = lines(LIST).map(l => JSON.parse(l)).find(r => r.sha === sha);
  if (known) return console.log(`already kept: ${known.file}`);
  const dir = join(LIBRARY, 'found', v.who);
  mkdirSync(dir, {recursive: true});
  const ext = extname(first), stem = basename(first, ext);
  let to;
  for (let n = 1; ; n++) {
    to = join(dir, stem + (n > 1 ? `-${n}` : '') + ext);
    try { copyFileSync(first, to, constants.COPYFILE_EXCL); break; } catch (e) { if (e.code !== 'EEXIST') throw e; }
  }
  if (await hash(to) !== sha) stop(`The copy is damaged: ${to}`);
  const file = slashes(relative(LIBRARY, to));
  const more = Object.fromEntries(MORE.filter(k => v[k]?.trim()).map(k => [k, v[k]]));
  add({file, title: v.title, source: v.source, note: v.note ?? '', who: v.who, at: new Date().toISOString(), sha, size: statSync(to).size, ...more});
  console.log(`kept: ${file}`);
}

const word = {type: 'string'};
const {values: v, positionals: [first, ...rest]} = parseArgs({
  allowPositionals: true,
  options: {who: word, title: word, source: word, note: word, ...Object.fromEntries(MORE.map(k => [k, word])), names: {type: 'boolean'}, json: {type: 'boolean'}},
});

if (first === 'find') {
  const words = rest.join(' ').toLowerCase().split(/\s+/).filter(Boolean);
  const hits = [...lines(LIST), ...lines(join(LIBRARY, 'index.csv')).slice(1)].filter(l => words.every(w => l.toLowerCase().includes(w)));
  console.log(hits.slice(0, 60).join('\n') + `\n${hits.length} found`);
} else if (first === 'check') {
  const at = rest[0] && isAbsolute(rest[0]) ? slashes(relative(resolve(LIBRARY), rest[0])) : rest[0];
  await check(at, v);
} else if (first === 'enter') await enter(rest[0]);
else await keep(first, v);
