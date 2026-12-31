// Every doorway of the plan looked at from both sides: does a shut leaf show its face there? The page
// draws no face from behind, so a leaf made from one side only is a hole for whoever stands on the
// other (C-55 and C-57 from the passage, board #3719).
//   node fresh/crew/tools/door-faces.mjs <pack>      lists the sides where no leaf looks back
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {Solid} from '../../app/solid.ts';
import {deckZ, plan, roomAt} from '../../ship/plan.mjs';

const THICK = .17; // how far beside the line of the wall a leaf may stand
// The plan calls it a door, and it is none: the arch over the counter of the enquiry office, in a front .54 deep. The
// looks begin within that woodwork. From the office it is boarded and whole: seen in fresh-v6.
const NONE = [['C', 159.90, -9.54]];
// -> [{d, at, to, room, seen, of, by}]: `to` is the side one looks from, `seen` how many of the looks met a face within the wall.
export function sides(pack, read) {
  const S = new Solid(pack, read('geometry.bin'), read('kinds.bin'), read('spots.bin')), out = []; S.warm?.();
  for (const [d, h] of Object.entries(plan.houses)) for (const w of h.walls) {
    const o = w.opening; if (o?.type !== 'door' || (o.sill ?? 0) > .5) continue;
    const m = [(w.p[0] + w.q[0]) / 2, (w.p[1] + w.q[1]) / 2], l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]), e = [(w.q[0] - w.p[0]) / l, (w.q[1] - w.p[1]) / l], z = deckZ(d, m[0]); if (l < .4 || NONE.some(q => q[0] === d && Math.hypot(q[1] - m[0], q[2] - m[1]) < .1)) continue;
    for (const s of [1, -1]) {
      const n = [-e[1] * s, e[0] * s]; let seen = 0, of = 0; const by = {};
      for (const u of [-.3, -.12, .12, .3]) for (const v of [.35, .7, 1.2, 1.6]) {
        const p = [m[0] + e[0] * u * l + n[0] * .32, m[1] + e[1] * u * l + n[1] * .32, z + v]; of++;
        const a = S.cast(p, [-n[0], -n[1], 0], .32 + THICK); if (!a) { by.nothing = (by.nothing ?? 0) + 1; continue; }
        const f = S.front; if (a.t > .32 - THICK && f) seen++; const k = `${a.kind ?? pack.parts[a.part].id}${f ? '' : ' from behind'}${a.t <= .32 - THICK ? ' before it' : ''}`; by[k] = (by[k] ?? 0) + 1;
      }
      out.push({d, at: [...m, z], long: l, to: n, room: roomAt(d, m[0] + n[0] * .4, m[1] + n[1] * .4)?.id ?? 'way', over: roomAt(d, m[0] - n[0] * .4, m[1] - n[1] * .4)?.id ?? 'way', seen, of, by});
    }
  }
  return out;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const dir = new URL(`../../../public/${process.argv[2] ?? 'fresh'}/`, import.meta.url), read = n => { const b = readFileSync(new URL(n, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const L = sides(JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), read), bad = L.filter(v => v.seen < v.of / 2);
  console.log(`${L.length} sides of ${L.length / 2} doorways; ${bad.length} where no leaf looks back`);
  for (const v of bad) console.log(`${v.d} ${v.at.map(c => c.toFixed(2)).join(', ')}  from ${v.room} into ${v.over}: ${v.seen} of ${v.of}; ${Object.entries(v.by).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} ${n}`).join('; ')}`);
}
