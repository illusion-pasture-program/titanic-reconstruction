// Lights only some rooms of a draft anew, in a copy of its bake folder, on the
// graphics card and in the same line as the builds. For windowless.mjs --light.
//   node fresh/bake/tools/roomlight.mjs <program> <copy of a bake folder> <list> <out.bin> [rays 384]
// <list>: a file in which every line names a room somewhere, such as the output
// of windowless.mjs. Rooms that touch are lit as one box each; that costs little.
import {copyFileSync, readFileSync} from 'node:fs';
import {rooms, roomOf} from '../../ship/plan.mjs';
import {place, watched} from '../../shots.mjs';

const [exe, folder, list, out, rays = '384'] = process.argv.slice(2), ids = new Set(rooms.map(r => r.id));
const named = [...new Set(readFileSync(list, 'utf8').split(/\s+/).filter(w => ids.has(w)))];
const boxes = named.map(id => { const m = roomOf(id); return [m.box[0] - .3, m.box[1] - .3, m.z - .2, m.box[2] + .3, m.box[3] + .3, m.z + m.height + .2].map(v => v.toFixed(2)); });
console.log(`${named.length} rooms`);
const mine = () => place('card', 2, console.log); let done = await mine(); const r = await watched(exe, [folder, rays], {env: {...process.env, BAKE_BOX: boxes.flat().join(' ')}, again: async () => { done(); done = await mine(); }});
done(); if (r.status === 0) copyFileSync(`${folder}/light.bin`, out);
process.exit(r.status ?? 1);
