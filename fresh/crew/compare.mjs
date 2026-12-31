// Period photographs beside our ship, seen from the photographer's own place.
//
//   node fresh/crew/compare.mjs photos                    cut the photographs to size for the page
//   node fresh/crew/compare.mjs <pack> [id,id] [--as x-]  draw ours, for sheets: photograph, ours, both
//
// The list is fresh/crew/compare.json; the review tour (fresh/app/tour.ts) shows
// the same pairs live. `size` and `crop` of a camera are in dots of the picture
// at the size it was fitted (`crop`: [0, 0, wide, high] for the whole picture);
// where the middle of the lens is not the middle of the picture, `size` is twice
// the place of that middle. `part` cuts a piece out: [left, top, wide, high] in
// the same dots. Sheets: fresh/out/compare/<as><id>.jpg.
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

const here = import.meta.dirname;
export const pairs = () => JSON.parse(readFileSync(join(here, 'compare.json'), 'utf8')).pairs;
// The camera of a pair as the page wants it, of the whole picture or its part.
// `sun` of a pair: where the sun stood for that photograph, found by its shades; else ours of every day.
export const viewOf = ({camera: c, part, sun}) => ({name: 'From the photographer’s place', eye: c.eye, forward: c.forward, up: c.up, focal: c.focal, past: c.past, size: c.size, crop: part ?? c.crop, sun});

if (process.argv[1] && import.meta.url.endsWith('/' + process.argv[1].replaceAll('\\', '/').split('/').at(-1))) {
  const args = process.argv.slice(2), k = args.indexOf('--as'), as = k < 0 ? '' : args.splice(k, 2)[1], [pack, only] = args;
  if (!pack) { console.error('node fresh/crew/compare.mjs photos | <pack> [id,id] [--as x-]'); process.exit(1); }
  const py = (...a) => process.stdout.write(execFileSync('python', [join(here, 'compare.py'), ...a], {encoding: 'utf8'}));
  if (pack === 'photos') py('photos');
  else {
    const {shots} = await import('../shots.mjs'), list = pairs().filter(p => !only || only.split(',').includes(p.id));
    mkdirSync(join(here, '../out/compare'), {recursive: true});
    const jobs = list.map(p => { const v = viewOf(p), [, , w, h] = v.crop, s = 1300 / Math.max(w, h); return {as: `compare-${as}${p.id}`, view: v, w: Math.round(w * s), h: Math.round(h * s), graded: 0, day: p.day ?? 1}; });
    const o = await shots(pack, jobs, {say: () => {}}); for (const e of o.errors) console.log('page:', e);
    py('sheets', as, ...list.map(p => p.id)); process.exit(0);
  }
}
