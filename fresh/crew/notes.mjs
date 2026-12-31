// What the owner said about the ship, pointed at with F on the page or judged on
// the review tour. One file to a note, with its picture beside it, in
// fresh/crew/feedback. The page writes them by way of vite.fresh.config.ts.
//
//   node fresh/crew/notes.mjs                       open notes, oldest first
//   node fresh/crew/notes.mjs all | done | verdicts
//   node fresh/crew/notes.mjs show 12               everything about one, and its picture
//   node fresh/crew/notes.mjs done 12 "what was changed, and in which pack to see it"
//
// `done` is the crew's word. Only the owner accepts a note or opens it again,
// on the page. Nothing is ever deleted: a note taken back stays as `withdrawn`.
import {existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

export const STATES = ['open', 'done', 'accepted', 'withdrawn'];
const HOME = process.env.CREW_NOTES ?? join(import.meta.dirname, 'feedback');
const file = (dir, id, end = 'json') => join(dir, String(id).padStart(4, '0') + '.' + end);

export function all(dir = HOME) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter(f => /^\d+\.json$/.test(f)).sort().map(f => JSON.parse(readFileSync(join(dir, f), 'utf8')));
}
const text = (v, most) => String(v ?? '').slice(0, most);
// A new note. The number is taken by making the file, so two at once cannot share it.
export function add(said, picture, dir = HOME) {
  mkdirSync(dir, {recursive: true});
  const kind = said.kind === 'verdict' ? 'verdict' : 'note';
  if (kind === 'verdict' && !['good', 'work'].includes(said.verdict)) throw Error('a verdict is good or work');
  if (kind === 'note' && !text(said.text, 1).trim() && !said.about?.length) throw Error('the note is empty');
  for (let id = (all(dir).at(-1)?.id ?? 0) + 1; ; id++) {
    const note = {
      id, kind, at: new Date().toISOString(), state: 'open', text: text(said.text, 8000).trim(), about: (said.about ?? []).map(v => text(v, 40)).slice(0, 12),
      ...(kind === 'verdict' && {verdict: said.verdict}), stop: said.stop ? text(said.stop, 80) : undefined, pack: text(said.pack, 80), built: said.built ? text(said.built, 80) : undefined,
      thing: said.thing ?? null, room: said.room ?? null, camera: said.camera ?? null, look: said.look ?? null, picture: picture ? file('', id, 'jpg').replace(/^[\\/]/, '') : null, history: [],
    };
    try { writeFileSync(file(dir, id), JSON.stringify(note, null, 1), {flag: 'wx'}); } catch (e) { if (e.code === 'EEXIST') continue; throw e; }
    if (picture) writeFileSync(file(dir, id, 'jpg'), picture);
    return note;
  }
}
export function change(id, to, who, dir = HOME) {
  const path = file(dir, +id); if (!existsSync(path)) throw Error('there is no note ' + id);
  const note = JSON.parse(readFileSync(path, 'utf8'));
  if (to.state && !STATES.includes(to.state)) throw Error('no such state: ' + to.state);
  if (who !== 'owner' && to.state !== 'done') throw Error('only the owner accepts, reopens or takes back');
  note.history.push({at: new Date().toISOString(), who, from: note.state, to: to.state ?? note.state, ...(to.text && {text: text(to.text, 8000)})});
  if (to.state) note.state = to.state; if (to.state === 'done') note.answer = text(to.text, 8000);
  writeFileSync(path + '.new', JSON.stringify(note, null, 1)); renameSync(path + '.new', path);
  return note;
}

const line = n => `${String(n.id).padStart(3)}  ${n.state.padEnd(9)} ${n.kind === 'verdict' ? (n.verdict === 'good' ? 'GOOD ' : 'WORK ') + n.stop : n.thing?.name ?? 'sea or sky'}${n.room?.name ? ' @ ' + n.room.name : ''}${n.about.length ? ' [' + n.about.join(', ') + ']' : ''}${n.text ? ': ' + n.text.replace(/\s+/g, ' ') : ''}`;
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what = 'open', id, ...rest] = process.argv.slice(2);
  try {
    if (what === 'show') { const n = all().find(n => n.id === +id); if (!n) throw Error('there is no note ' + id); console.log(line(n) + '\n' + JSON.stringify(n, null, 1) + (n.picture ? '\npicture: ' + file(HOME, n.id, 'jpg') : '')); }
    else if (what === 'done') { if (!rest.join('').trim()) throw Error('say what was changed'); console.log(line(change(id, {state: 'done', text: rest.join(' ')}, 'crew'))); }
    else { const list = all().filter(n => what === 'all' || (what === 'verdicts' ? n.kind === 'verdict' : n.state === what)); console.log(list.map(line).join('\n') || 'none'); }
  } catch (e) { console.error(e.message); process.exit(1); }
}
