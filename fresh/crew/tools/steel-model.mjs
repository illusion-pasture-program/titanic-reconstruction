// What steel-cam.py needs of the ship, in one file: frames, deck heights and half breadths at every frame.
//   node fresh/crew/tools/steel-model.mjs      writes fresh/out/steel/model.json
import {mkdirSync, writeFileSync} from 'node:fs';
import {deckZ, deckHalf, stripsAt, plan} from '../../ship/plan.mjs';
import {FRAMES} from '../../ship/steel.mjs';
import {half} from '../../ship/sheets.mjs';
const r = v => Math.round(v * 1e4) / 1e4, D = ['tankTop', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'];
const out = {frames: FRAMES, z: {}, half: {}, side: {}, cuts: plan.cuts.map(({deck, name, kind, outline}) => ({deck, name, kind, outline}))};
for (const d of D) {
  out.z[d] = FRAMES.map(f => stripsAt(d, f.x).length ? r(deckZ(d, f.x)) : null);
  out.half[d] = FRAMES.map(f => stripsAt(d, f.x).length ? r(deckHalf(d, f.x)) : null);
  out.side[d] = FRAMES.map((f, i) => out.z[d][i] === null ? null : r(half(f.x, out.z[d][i])));
}
mkdirSync(new URL('../../out/steel/', import.meta.url), {recursive: true});
writeFileSync(new URL('../../out/steel/model.json', import.meta.url), JSON.stringify(out));
console.log(FRAMES.length, 'frames', D.map(d => d + ' ' + out.z[d].filter(v => v !== null).length).join(', '));
