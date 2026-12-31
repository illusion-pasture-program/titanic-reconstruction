// Keeps a draft still, and puts another bake of its light into the copy, so
// that two ways to bake can be seen in the page side by side.
//
//   node relight.mjs freeze <pack> <copy>            public/<pack> to public/<copy>
//   node relight.mjs light <copy> <light.bin> [<kinds light.bin>]
//   node relight.mjs dull <copy>                     no highlights: tells light of the page from baked light
import {copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {endsOf, layOutPack, mend} from '../../ends.mjs';

const pub = join(import.meta.dirname, '../../../public'), [what, a, b, c] = process.argv.slice(2);
const own = p => { if (!/^fresh-baker/.test(p)) throw Error(`${p} is not a folder of the baker`); return join(pub, p); };

if (what === 'freeze') {
  mkdirSync(join(own(b), 'bake'), {recursive: true});
  for (const f of ['geometry.bin', 'kinds.bin', 'kinds-light.bin', 'light.bin', 'spots.bin', 'ends.bin', 'ship.json', 'bake/geometry.bin', 'bake/bake.txt']) if (existsSync(join(pub, a, f))) copyFileSync(join(pub, a, f), join(own(b), f));
  const s = JSON.parse(readFileSync(join(own(b), 'ship.json'))), n = +readFileSync(join(own(b), 'bake/bake.txt'), 'utf8').split('\n')[0].split(' ')[3];
  if (n !== s.vertices + (s.ends ? layOutPack(s, readFileSync(join(own(b), 'spots.bin'))).points.length : s.placed * 6)) throw Error('The draft was being built. Try again when it is done.');
} else if (what === 'light') {
  // As build.mjs does it: the ship's points first, then those of the things set down (ends.mjs).
  const dir = own(a), s = JSON.parse(readFileSync(join(dir, 'ship.json'))), nv = s.vertices, light = readFileSync(b), spots = readFileSync(join(dir, 'spots.bin'));
  const {points, long, pairs} = s.ends ? layOutPack(s, spots) : {points: {length: s.placed * 6}, long: [], pairs: []};
  if (light.length !== (nv + points.length) * 8) throw Error('This light belongs to another draft');
  const round = light.subarray(nv * 8); mend(round, s.placed, long, pairs); if (s.ends) writeFileSync(join(dir, 'ends.bin'), endsOf(round, s.placed, long));
  for (let w = 0; w < s.placed; w++) light.copy(spots, w * 80 + 32, (nv + w * 6) * 8, (nv + w * 6 + 6) * 8);
  writeFileSync(join(dir, 'light.bin'), light.subarray(0, nv * 8)); writeFileSync(join(dir, 'spots.bin'), spots);
  if (c) writeFileSync(join(dir, 'kinds-light.bin'), readFileSync(c).subarray(0, s.kinds.vertices * 8));
} else if (what === 'dull') {
  const f = join(own(a), 'ship.json'), s = JSON.parse(readFileSync(f)); s.lamps = []; writeFileSync(f, JSON.stringify(s));
} else console.log('freeze, light or dull: see the top of this file');
