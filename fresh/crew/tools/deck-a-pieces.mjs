// Before | photograph | after, dot for dot, through a solved camera.
//   node fresh/crew/tools/deck-a-pieces.mjs <old pack> <new pack> <pair | cam:shot> name:x,y,w,h[:scale] ...
// The part is given in dots of the photograph. No old pack: '-'. Sheets go to
// fresh/out/deck-a/<name>.jpg; nothing is warped or fitted.
import {execFileSync} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {shots} from '../../shots.mjs';

const here = import.meta.dirname, [old, now, cam, ...parts] = process.argv.slice(2), out = join(here, '../../out/deck-a'); mkdirSync(out, {recursive: true});
const say = (...a) => execFileSync('python', [join(here, 'deck-a-read.py'), cam, ...a], {encoding: 'utf8'}), c = JSON.parse(say('pair')), list = parts.map(p => { const [name, box, k] = p.split(':'); return {name, box: box.split(',').map(Number), k: +(k ?? 1)}; });
const packs = [old, now].filter(p => p !== '-');
for (const pack of packs) {
  const o = await shots(pack, list.map(({name, box, k}) => ({as: `deck-a-piece-${pack}-${name}`, view: {name, ...c, crop: box}, w: Math.round(box[2] * k), h: Math.round(box[3] * k), graded: 0, day: 1})), {say: () => {}}); for (const e of o.errors) console.log('page:', e);
}
for (const {name, box, k} of list) { say('crop', box.join(','), '--as', name + '-photo', '--to', String(Math.round(Math.max(box[2], box[3]) * k))); }
const plan = join(out, 'pieces.json'); writeFileSync(plan, JSON.stringify({packs, list: list.map(l => l.name)}));
console.log(execFileSync('python', [join(here, 'deck-a-pieces.py'), plan], {encoding: 'utf8'})); process.exit(0);
