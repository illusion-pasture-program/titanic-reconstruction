// The pictures of the walk for the owner, in the order one walks it, by day and by
// night with the look of the film, and a sheet to each stretch:
//
//   node fresh/crew/look/tour.mjs <pack> [prefix-] [stretch,stretch]
//
// Pictures: fresh/out/<prefix>…png; sheets: fresh/out/stage3/<prefix><stretch>.jpg.
// A view that the pack does not have is named and left out, never replaced.
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {shots} from '../../shots.mjs';

const DAY = 1, EVENING = .12, NIGHT = .004, root = join(import.meta.dirname, '../../..');
// name of the view, what stands under it, at which hours
const TOUR = {
  outside: ['The ship from outside', [['broadside', 'Broadside', [DAY]], ['quarter', 'Off the bow', [DAY]], ['astern', 'From astern', [DAY]], ['above', 'From above', [DAY]], ['stuart', 'From Stuart’s place', [DAY]], ['broadside', 'Broadside', [NIGHT]]]],
  deck: ['1 Boat deck', [['boatdeck', 'Boat deck', [DAY, NIGHT]], ['funnels', 'Funnels', [DAY]], ['promenade', 'Promenade', [DAY, NIGHT]], ['forecastle', 'Forecastle', [DAY]], ['aftwell', 'After well deck', [DAY]], ['poop', 'Poop', [DAY]]]],
  stairs: ['2 Forward grand staircase', [['stairsBoat', 'From the boat deck', [EVENING, DAY]], ['stairs', 'A deck', [EVENING, DAY]], ['stairsB', 'B deck', [EVENING]], ['stairsLifts', 'Lifts', [EVENING]], ['stairsAft', 'After staircase', [EVENING, DAY]]]],
  cabin: ['3 First-class cabins', [['first-b58', 'B 58, the sample', [DAY, NIGHT]], ['room-cabin-b-58', 'B 58 the other way', [DAY, NIGHT]], ['room-cabin-a-23', 'A 23', [DAY, NIGHT]], ['room-cabin-c-86', 'C 86', [NIGHT]]]],
  below: ['4 Below: passage, crew, second and third class', [['passage-aft', 'Working passage, E deck', [NIGHT]], ['passage-way-down', 'The way down', [NIGHT]], ['lower-second', 'Second-class cabin, the sample', [NIGHT]], ['lower-third', 'Third-class cabin, the sample', [NIGHT]], ['lower-crew', 'Crew’s room, the sample', [NIGHT]], ['room-e-2s16', 'A second-class cabin not yet worked on', [NIGHT]]]],
  boilers: ['5 Boiler room and engines', [['boiler-room-6', 'Boiler room 6', [NIGHT]], ['stokehold', 'Along the stokehold', [NIGHT]], ['engines', 'Engine room', [NIGHT]], ['galleries', 'Galleries', [NIGHT]], ['dynamos', 'Dynamos', [NIGHT]]]],
};
const [pack, pre = 'tour-', only] = process.argv.slice(2);
if (!pack) { console.log('node fresh/crew/look/tour.mjs <pack> [prefix-] [' + Object.keys(TOUR).join(',') + ']'); process.exit(2); }
const known = {...JSON.parse(readFileSync(join(root, 'public', pack, 'ship.json'), 'utf8')).views, broadside: 1, quarter: 1, astern: 1, above: 1, stuart: 1, boatdeck: 1};
const list = [], sheets = [], hour = h => ({[DAY]: 'day', [EVENING]: 'evening', [NIGHT]: 'night'})[h];
for (const [k, [title, views]] of Object.entries(TOUR)) {
  if (only && !only.split(',').includes(k)) continue; const cells = [];
  for (const [v, label, hours] of views) {
    if (!known[v]) { console.log(`not in ${pack}: ${v} (${label})`); continue; }
    for (const h of hours) { const as = `${pre}${v}-${hour(h)}`.toLowerCase(); if (!list.some(e => e.as === as)) list.push({as, view: v, w: 1600, h: 900, graded: 1, change: {day: h}}); cells.push([as + '.png', `${label}, ${hour(h)}`]); }
  }
  sheets.push({name: pre + k, title, cells});
}
const o = await shots(pack, list, {say: console.log}), missed = [...new Set(o.errors)];
for (const e of missed) console.log('page:', e);
writeFileSync(join(root, 'fresh/out', pre + 'sheets.json'), JSON.stringify(sheets));
console.log(execFileSync('python', [join(import.meta.dirname, 'tour.py'), pre], {encoding: 'utf8'})); process.exit(0);
