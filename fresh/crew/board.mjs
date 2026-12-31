// The crew's shared board: what each agent found, plans, claims and asks.
//
// Nothing is ever changed or removed. A correction, an answer or a change of
// state is a new entry that points at the old one, so no one can overwrite
// anyone. Readers never wait; two writers at once are put in line for a few
// milliseconds by SQLite (write-ahead log). Claims warn, they do not lock.
//
//   node fresh/crew/board.mjs post <entry.json>      one entry or a list
//   node fresh/crew/board.mjs read [filters]         newest last
//   node fresh/crew/board.mjs inbox <who>            open questions to <who>
//   node fresh/crew/board.mjs show <id>              an entry and its thread
//   node fresh/crew/board.mjs near x0,y0,z0,x1,y1,z1 what is reserved or wrong there
//   node fresh/crew/board.mjs clashes                reserved boxes that overlap
//   node fresh/crew/board.mjs export [file.md]       the open board, to read
//
// Filters: --who --to --kind --topic --state --text --since <id> --limit <n>
//          --full (do not shorten) --json
//
// An entry:
//   who    your role, such as "plumbing-fresh"                     (required)
//   kind   finding issue decision question answer claim reserve
//          source status state                                     (required)
//   text   what you have to say                                    (required)
//   topic  short subject; place  room, deck or part id
//   to     role it is for; re  id of the entry it answers or changes
//   state  open done accepted disputed withdrawn (of `re` if given)
//   status measured photograph sister maker similar film inferred unresolved
//   evidence  file, page and figure actually looked at, or address
//   files  list of files, for a claim
//   box    [x0,y0,z0,x1,y1,z1] metres, for reserve or issue
//   weight 1 trifle, 2 plain to see, 3 wrong or in the way
import {DatabaseSync} from 'node:sqlite';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const KINDS = ['finding', 'issue', 'decision', 'question', 'answer', 'claim', 'reserve', 'source', 'status', 'state'];
const STATES = ['open', 'done', 'accepted', 'disputed', 'withdrawn'], STATUS = ['measured', 'photograph', 'sister', 'maker', 'similar', 'film', 'inferred', 'unresolved'];
const FIELDS = ['who', 'kind', 'topic', 'place', 'to', 're', 'state', 'status', 'evidence', 'files', 'box', 'weight', 'text'];
const NEAR = {for: 'to', body: 'text', title: 'topic', about: 'topic', author: 'who', type: 'kind', file: 'files', where: 'place', reply: 're'};
// `to` holds one name, or several as a list, or as words between commas.
const TO = `(' ' || replace(replace(replace(replace("to", '[', ' '), ']', ' '), '"', ' '), ',', ' ') || ' ') LIKE '% ' || ? || ' %'`;

export function open(path = process.env.CREW_BOARD ?? fileURLToPath(new URL('./board.db', import.meta.url))) {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA busy_timeout = 10000');
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL');
  db.exec(`CREATE TABLE IF NOT EXISTS entry (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, who TEXT NOT NULL, kind TEXT NOT NULL,
    topic TEXT, place TEXT, "to" TEXT, re INTEGER REFERENCES entry(id), state TEXT, status TEXT, evidence TEXT, files TEXT, box TEXT, weight INTEGER, text TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS entry_re ON entry(re);
    CREATE TRIGGER IF NOT EXISTS entry_kept BEFORE UPDATE ON entry BEGIN SELECT RAISE(ABORT, 'entries are never changed: post a new one with "re"'); END;
    CREATE TRIGGER IF NOT EXISTS entry_stays BEFORE DELETE ON entry BEGIN SELECT RAISE(ABORT, 'entries are never removed: post state "withdrawn"'); END;
    CREATE VIEW IF NOT EXISTS board AS SELECT e.id, e.at, e.who, e.kind, e.topic, e.place, e."to", e.re, e.status, e.evidence, e.files, e.box, e.weight, e.text,
      COALESCE((SELECT s.state FROM entry s WHERE s.re = e.id AND s.state IS NOT NULL ORDER BY s.id DESC LIMIT 1), CASE WHEN e.re IS NULL THEN e.state END, 'open') AS state FROM entry e;`);
  return db;
}

const plain = r => ({...r, files: r.files ? JSON.parse(r.files) : null, box: r.box ? JSON.parse(r.box) : null});
export const all = (db, where = '1', ...args) => db.prepare(`SELECT * FROM board WHERE ${where} ORDER BY id`).all(...args).map(plain);
const live = r => r.state !== 'withdrawn' && r.state !== 'done';
// What waits for somebody: open questions and issues, and the findings and decisions of the last twelve hours.
export const inbox = (db, name) => all(db, `${TO} AND (kind IN ('question', 'issue') OR kind IN ('finding', 'decision') AND at > ?)`, name, new Date(Date.now() - 12 * 3600e3).toISOString()).filter(live);
const meet = (a, b) => [0, 1, 2].every(i => a[i] < b[i + 3] && b[i] < a[i + 3]);

function check(e, db) {
  // Everything that is wrong is said at once, so that nobody mends one word per try.
  const wrong = [], bad = m => { wrong.push(m); };
  for (const k of Object.keys(e)) if (!FIELDS.includes(k)) bad(`unknown field "${k}"${NEAR[k] ? `, use "${NEAR[k]}"` : `, there are: ${FIELDS.join(' ')}`}`);
  for (const k of ['who', 'kind', 'text']) if (typeof e[k] !== 'string' || !e[k].trim()) bad(`"${k}" is missing`);
  if (!KINDS.includes(e.kind)) bad(`kind must be one of ${KINDS.join(' ')}`);
  if (e.state && !STATES.includes(e.state)) bad(`state must be one of ${STATES.join(' ')}`);
  if (e.status && !STATUS.includes(e.status)) bad(`status must be one of ${STATUS.join(' ')}`);
  if (e.kind === 'state' && !(e.state && e.re)) bad('a change of state needs "re" and "state"');
  if (e.re && !db.prepare('SELECT 1 FROM entry WHERE id = ?').get(e.re)) bad(`there is no entry ${e.re}`);
  if (e.kind === 'claim' && !e.files?.length) bad('a claim needs "files"');
  if (e.kind === 'reserve' && !e.box) bad('a reserve needs "box"');
  if (e.box && !(Array.isArray(e.box) && e.box.length === 6 && e.box.every(Number.isFinite) && [0, 1, 2].every(i => e.box[i] < e.box[i + 3]))) bad('box must be [x0,y0,z0,x1,y1,z1], low before high');
  return wrong;
}

// All of a list goes in, or none of it.
export function post(db, entries) {
  const put = db.prepare(`INSERT INTO entry (at, ${FIELDS.map(f => `"${f}"`).join(', ')}) VALUES (?${', ?'.repeat(FIELDS.length)})`), ids = [], warn = [];
  db.exec('BEGIN IMMEDIATE');
  try {
    const wrong = entries.flatMap((e, i) => check(e, db).map(m => `${m}, in post ${i + 1}: ${String(e.text ?? '').slice(0, 60)}`));
    if (wrong.length) throw new Error(`nothing was posted.\n  ${wrong.join('\n  ')}`);
    for (const e of entries) {
      if (e.kind === 'claim') for (const c of all(db, `kind = 'claim' AND who <> ?`, e.who).filter(live)) { const both = c.files.filter(f => e.files.includes(f)); if (both.length) warn.push(`${c.who} already claims ${both.join(', ')} (#${c.id}): agree with them first`); }
      if (e.kind === 'reserve') for (const c of all(db, `kind = 'reserve' AND who <> ?`, e.who).filter(live)) if (meet(c.box, e.box)) warn.push(`crosses #${c.id} of ${c.who}: ${c.topic ?? c.text.slice(0, 60)}`);
      ids.push(Number(put.run(new Date().toISOString(), ...FIELDS.map(f => e[f] == null ? null : typeof e[f] === 'object' ? JSON.stringify(e[f]) : e[f])).lastInsertRowid));
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  return {ids, warn};
}

const line = (r, full) => `#${r.id} ${r.at.slice(5, 16)} ${r.who}${r.to ? ' > ' + r.to : ''} [${r.kind}${r.re ? ` re #${r.re}` : ''}${['issue', 'question', 'decision', 'claim', 'reserve'].includes(r.kind) ? ', ' + r.state : ''}${r.weight ? ', weight ' + r.weight : ''}${r.status ? ', ' + r.status : ''}]${r.topic ? ' ' + r.topic : ''}${r.place ? ` @ ${r.place}` : ''}\n   ${full || r.text.length < 300 ? r.text : r.text.slice(0, 300) + ' ... (show ' + r.id + ')'}${r.evidence ? `\n   evidence: ${full ? r.evidence : r.evidence.slice(0, 160)}` : ''}${r.files ? `\n   files: ${r.files.join(', ')}` : ''}${r.box ? `\n   box: ${r.box.join(', ')}` : ''}`;

function main([command, ...rest]) {
  const o = {}, free = [];
  for (let i = 0; i < rest.length; i++) if (rest[i] === '--full' || rest[i] === '--json') o[rest[i].slice(2)] = true; else if (rest[i].startsWith('--')) o[rest[i].slice(2)] = rest[++i]; else free.push(rest[i]);
  const db = open(), show = l => console.log(o.json ? JSON.stringify(l, null, 1) : l.map(r => line(r, o.full)).join('\n') || 'nothing');
  if (command === 'post') {
    const e = JSON.parse(readFileSync(free[0], 'utf8').replace(/^\uFEFF/, '')), {ids, warn} = post(db, Array.isArray(e) ? e : [e]);
    console.log(`posted ${ids.length > 3 ? `#${ids[0]} to #${ids.at(-1)}` : ids.map(i => '#' + i).join(' ')}`); warn.forEach(w => console.log('WARNING ' + w));
  } else if (command === 'read') {
    const w = ['1'], a = []; for (const k of ['who', 'to', 'kind', 'state']) if (o[k]) { w.push(k === 'to' ? TO : `"${k}" = ?`); a.push(o[k]); }
    if (o.topic) { w.push('topic LIKE ?'); a.push(`%${o.topic}%`); } if (o.text) { w.push('(text LIKE ? OR topic LIKE ? OR place LIKE ?)'); a.push(...Array(3).fill(`%${o.text}%`)); } if (o.since) { w.push('id > ?'); a.push(+o.since); }
    const l = all(db, w.join(' AND '), ...a), n = +(o.limit ?? 60); if (l.length > n) console.log(`${l.length} entries, the last ${n}:`); show(l.slice(-n));
  } else if (command === 'inbox') show(inbox(db, free[0]));
  else if (command === 'show') { o.full = true; const seen = new Set(), go = i => { if (seen.has(i)) return; seen.add(i); for (const r of all(db, 're = ?', i)) go(r.id); }; go(+free[0]); show([...seen].flatMap(i => all(db, 'id = ?', i))); }
  else if (command === 'near') { const b = free[0].split(',').map(Number); show(all(db, 'box IS NOT NULL').filter(r => live(r) && meet(r.box, b))); }
  else if (command === 'clashes') { const l = all(db, `kind = 'reserve'`).filter(live); let n = 0; l.forEach((a, i) => l.slice(i + 1).forEach(b => { if (a.who !== b.who && meet(a.box, b.box)) { n++; console.log(`#${a.id} ${a.who} (${a.topic}) x #${b.id} ${b.who} (${b.topic})`); } })); console.log(`${n} clashes`); }
  else if (command === 'export') {
    const l = all(db), part = (t, f) => { const m = l.filter(f); return m.length ? `\n## ${t} (${m.length})\n\n` + m.map(r => `- **#${r.id} ${r.who}**${r.topic ? ' · ' + r.topic : ''}${r.place ? ` (${r.place})` : ''}: ${r.text.replace(/\s+/g, ' ')}${r.evidence ? ` *${r.evidence.replace(/\s+/g, ' ')}*` : ''}`).join('\n') + '\n' : ''; };
    const md = `# The board\n` + part('Decisions', r => r.kind === 'decision' && live(r)) + part('Open questions', r => r.kind === 'question' && live(r)) + [3, 2, 1].map(w => part(`Issues, weight ${w}`, r => r.kind === 'issue' && live(r) && (r.weight ?? 1) === w)).join('') + part('Reserved routes', r => r.kind === 'reserve' && live(r)) + part('Findings', r => r.kind === 'finding' && live(r)) + part('Sources', r => r.kind === 'source');
    if (free[0]) { writeFileSync(free[0], md); console.log('wrote ' + free[0]); } else console.log(md);
  } else { console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\nimport')[0].replace(/^\/\/ ?/gm, '')); if (command) process.exitCode = 1; }
  db.close();
}
if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].replaceAll('/', '\\').toLowerCase()) try { main(process.argv.slice(2)); } catch (e) { console.error('ERROR ' + e.message); process.exitCode = 1; }
