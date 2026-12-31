// The place of a note, or any piece of a matched photograph, from its original file
// and from ours at the same scale: photograph | ours | difference, all in grey.
//
//   node fresh/crew/tools/note-sheets.mjs <pack> <folder> 1,2,5-9 [--as before-]
//   node fresh/crew/tools/note-sheets.mjs <pack> <folder> stuart:3635,2032,313,230 [...] [--as before-]
//
// A piece is [left, top, wide, high] in the dots of compare.json. Nothing is bent.
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pairs} from '../compare.mjs';
import {shots} from '../../shots.mjs';

const args = process.argv.slice(2), k = args.indexOf('--as'), as = k < 0 ? '' : args.splice(k, 2)[1], [pack, folder, ...what] = args;
const here = import.meta.dirname, all = new Map(pairs().map(p => [p.id, p])), list = [];
for (const w of what) if (w.includes(':')) { const [id, ...r] = w.split(':'), piece = r[0].split(',').map(Number); list.push({name: `${id}-${piece.slice(0, 2).join('-')}`, id, piece}); }
else for (const t of w.split(',')) { const [a, b = a] = t.split('-').map(Number); for (let n = a; n <= b; n++) { const name = String(n).padStart(4, '0'), j = JSON.parse(readFileSync(join(here, '../feedback', name + '.json'), 'utf8')), c = j.camera; if (!all.has(c.photo?.id)) { console.log('!', name, 'has no photograph of the list'); continue; } list.push({name, id: c.photo.id, piece: c.photo.piece, aim: c.aim, text: j.text}); } }
mkdirSync(folder, {recursive: true});
const jobs = list.map(e => { const c = all.get(e.id).camera, [, , w, h] = e.piece, s = 1000 / Math.max(w, h); return {as: `sheet-${as}${e.name}`, view: {name: e.name, eye: c.eye, forward: c.forward, up: c.up, focal: c.focal, past: c.past, size: c.size, crop: e.piece, sun: all.get(e.id).sun}, w: Math.round(w * s), h: Math.round(h * s), graded: 0, day: all.get(e.id).day ?? 1}; });
const o = await shots(pack, jobs, {say: () => {}}); for (const e of o.errors) console.log('page:', e);
const job = join(folder, `.${as}job.json`); writeFileSync(job, JSON.stringify(list.map(e => ({...e, as, file: all.get(e.id).file, crop: all.get(e.id).camera.crop, ours: join(here, `../../out/sheet-${as}${e.name}.png`)}))));
process.stdout.write(execFileSync('python', [join(here, 'note-sheets.py'), job, folder], {encoding: 'utf8'})); process.exit(0);
