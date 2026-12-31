// Pieces of a photograph at full resolution, ours beside it through the same camera.
//
//   node fresh/crew/tools/bow-piece.mjs <pack> <as> <pair>:x,y,w,h[:name] ... [--before <as of an earlier run>] [--to <folder of fresh/out>]
//
// x, y, w, h in dots of the picture as its camera in compare.json has them. The
// sheet is fresh/out/<folder>/<as><name>.jpg: photograph, ours; with --before
// ours of then, photograph, ours of now.
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {pairs, viewOf} from '../compare.mjs';
import {shots} from '../../shots.mjs';

const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a.splice(i, 2)[1]; };
const before = opt('before', ''), to = opt('to', 'bow'), [pack, as, ...list] = a, all = pairs();
const jobs = list.map((t, i) => {
  const [id, box, name = String(i)] = t.split(':'), part = box.split(',').map(Number), p = all.find(p => p.id === id), k = 1100 / Math.max(part[2], part[3]);
  return {id, part, name, as: `bow-${as}${name}`, view: viewOf({...p, part}), w: Math.round(part[2] * k), h: Math.round(part[3] * k), graded: 0, day: 1};
});
const o = await shots(pack, jobs, {say: console.log}); for (const e of o.errors) console.log('page:', e);
process.stdout.write(execFileSync('python', [join(import.meta.dirname, 'bow-piece.py'), to, as, before, JSON.stringify(jobs.map(({id, part, name, w, h}) => ({id, part, name, w, h})))], {encoding: 'utf8'}));
process.exit(0);
