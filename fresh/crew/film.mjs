// The 1997 film, the owner's source of last resort where the record is silent.
//
//   node fresh/crew/film.mjs index               once: contact sheets and subtitles
//   node fresh/crew/film.mjs say <words>         where the words are spoken
//   node fresh/crew/film.mjs at 1:23:45 [name]   one full-size picture
//   node fresh/crew/film.mjs run 1:23:45 12 [name]   a sheet: 12 seconds, two a second
//
// Everything goes to fresh/out/film1997/, which git leaves out. A sheet holds
// 48 pictures ten seconds apart, eight minutes, the time written on each.
import {execFileSync, spawn} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const FILM = process.env.FILM1997 ?? 'D:/movies/!movies/Titanic (1997)/Titanic (1997) h264-1080p DTS-6ch.mkv', LENGTH = 11689, SHEET = 480;
const out = fileURLToPath(new URL('../out/film1997/', import.meta.url)).replaceAll('\\', '/'), srt = out + 'subtitles.srt';
const seconds = t => String(t).split(':').reduce((s, v) => s * 60 + Number(v), 0), clock = s => [s / 3600, s / 60 % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');
const stamp = "drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='%{pts\\:hms}':x=6:y=h-24:fontsize=18:fontcolor=white:box=1:boxcolor=black@.6";
const ff = a => new Promise((done, fail) => spawn('ffmpeg', ['-v', 'error', '-y', ...a], {stdio: ['ignore', 'inherit', 'inherit']}).on('close', c => c ? fail(Error('ffmpeg ' + c)) : done()));
const [command, ...a] = process.argv.slice(2);
mkdirSync(out, {recursive: true});

if (command === 'index') {
  const todo = []; for (let s = 0; s < LENGTH; s += SHEET) { const f = `${out}sheet-${clock(s).replaceAll(':', '')}.jpg`; if (!existsSync(f)) todo.push([s, f]); }
  // Four at a time, key frames only, so other work goes on.
  const worker = async () => { for (let j; (j = todo.shift());) await ff(['-threads', '2', '-skip_frame', 'nokey', '-ss', String(j[0]), '-t', String(SHEET), '-copyts', '-i', FILM, '-an', '-sn', '-vf', `select='isnan(prev_selected_t)+gte(t-prev_selected_t,9.5)',scale=400:-2,${stamp},tile=6x8`, '-fps_mode', 'vfr', '-frames:v', '1', '-q:v', '4', j[1]]); };
  await Promise.all(Array.from({length: 4}, worker));
  if (!existsSync(srt)) await ff(['-i', FILM, '-map', '0:s:0', '-c:s', 'srt', srt]);
  console.log('sheets and subtitles in ' + out);
} else if (command === 'say') {
  const want = a.join(' ').toLowerCase();
  for (const b of readFileSync(srt, 'utf8').replaceAll('\r', '').split('\n\n')) { const [, when, ...t] = b.split('\n'); if (t.join(' ').toLowerCase().includes(want)) console.log(when.slice(0, 8), t.join(' ').replace(/<[^>]+>/g, '')); }
} else if (command === 'at' || command === 'run') {
  const s = seconds(a[0]); if (!(s >= 0 && s < LENGTH)) throw Error('time must be h:mm:ss within the film');
  const n = command === 'run' ? Math.min(60, Number(a[1]) || 12) : 0, name = (a[command === 'run' ? 2 : 1] ?? 'at').replace(/[^\w-]/g, ''), f = `${out}${name}-${clock(s).replaceAll(':', '')}.${n ? 'jpg' : 'png'}`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(s), ...(n ? ['-t', String(n)] : []), '-i', FILM, '-an', '-sn', ...(n ? ['-vf', `fps=2,scale=480:-2,tile=6x${Math.ceil(n * 2 / 6)}`] : []), '-frames:v', '1', f], {stdio: 'inherit'});
  console.log(f);
} else console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\nimport')[0].replace(/^\/\/ ?/gm, ''));
