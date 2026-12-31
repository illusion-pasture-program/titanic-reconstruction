// How far the light leaps where two like pieces of a row touch (#1610, #1699).
//
//   node fresh/bake/tools/joints.mjs <pack> [<pack> ...]
//
// For every joint, on each of the four long sides: the light the page shows at
// the end of one piece against that at the beginning of the next, as a share
// of the greater. Reads what the page reads, spots.bin and ends.bin; a pack
// without ends.bin is lit evenly along each piece.
import {existsSync, readFileSync} from 'node:fs';
import {layOutPack} from '../../ends.mjs';

const lum = (b, o) => b[o + 3] ? (b[o] * .2126 + b[o + 1] * .7152 + b[o + 2] * .0722) * 2 ** (b[o + 3] - 136) : 0;
const share = (a, q) => a[Math.min(a.length - 1, Math.floor(a.length * q))];

for (const pack of process.argv.slice(2)) {
  const ship = JSON.parse(readFileSync(pack + '/ship.json')), b = readFileSync(pack + '/spots.bin');
  const ends = ship.ends && existsSync(pack + '/ends.bin') ? readFileSync(pack + '/ends.bin') : null;
  const {placed, long, points} = layOutPack(ship, b), n = placed.length;
  // Two ends that were given one point are a joint.
  const at = new Map(), joints = [];
  long.forEach((l, k) => [0, 1, 2, 3].forEach(j => {
    const face = [0, 1, 2, 3, 4, 5].filter(f => f >> 1 !== l.axis)[j];
    for (const [end, p] of [[0, l.w * 6 + face], [1, n * 6 + k * 4 + j]]) {
      const key = points[p][0].map(v => v.toFixed(5)).join() + points[p][1].map(v => v.toFixed(3)).join(), me = {w: l.w, face, j, end};
      if (at.has(key)) joints.push([at.get(key), me]); else at.set(key, me);
    }
  }));
  console.log(`${pack}: ${n} things, ${long.length} long, ${joints.length} sides that meet at a joint${ends ? '' : ', no ends.bin'}`);
  for (const [name, o] of [['day', 0], ['lamp', 4]]) {
    const shown = e => e.end && ends ? lum(ends, e.w * 40 + e.j * 8 + o) : lum(b, e.w * 80 + 32 + e.face * 8 + o);
    const v = joints.map(([a, c]) => [shown(a), shown(c)]).filter(([a, c]) => Math.max(a, c) > 1e-6), leap = v.map(([a, c]) => Math.abs(a - c) / Math.max(a, c)).sort((a, c) => a - c);
    // Where to look: joints whose sides are well lit and leap most.
    if (process.env.WHERE) console.table(joints.map(([a, c]) => ({leap: +(1 - Math.min(shown(a), shown(c)) / Math.max(shown(a), shown(c), 1e-9)).toFixed(2), light: +((shown(a) + shown(c)) / 2).toFixed(3), kind: placed[a.w].kind.slice(0, 30), at: placed[a.w].p.map(v => v.toFixed(2)).join(' '), side: ['+x', '-x', '+y', '-y', 'top', 'foot'][a.face], turn: placed[a.w].turn.toFixed(2)})).filter(r => r.light > share(v.map(x => (x[0] + x[1]) / 2).sort((x, y) => x - y), .5)).sort((x, y) => y.leap - x.leap).slice(0, 24));
    if (leap.length) console.log(`  ${name.padEnd(4)} half under ${share(leap, .5).toFixed(3)}, nine in ten under ${share(leap, .9).toFixed(3)}, greatest ${leap.at(-1).toFixed(3)}; over .3: ${(leap.filter(x => x > .3).length / leap.length * 100).toFixed(1)} %`);
  }
}
