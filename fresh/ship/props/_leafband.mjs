// What beam-leaf-band and hall-frieze share: the same design at two sizes, cut
// by _leafband.py. x out of the wall, y to the right, z up, origin in the middle
// of the back.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

export const PIECE = 'found/survivors/stair_moulding_close.jpg';
export const evidence = 'Surviving lengths of the moulding: stair_moulding_close.jpg, stair_moulding_12in.jpg with its sawn end; Rau 1911, Olympic, for its place';
export const note = 'Form and place of every leaf from the photograph of a surviving length, one half mirrored. The hollow under it from the sawn end of another. How far single leaves stand out of the hollow is inferred.';

export const formOf = name => JSON.parse(readFileSync(fileURLToPath(new URL(`_${name}.json`, import.meta.url)), 'utf8'));

export function drawBand(g, p, {size: [W, H], near, far}) {
  const {width: w, height: h, fine} = p.with, m = fine ? near : far, sx = w / W, sy = h / H, s = p.sheet('band'), ids = [];
  g.mat(s.mat);
  for (let i = 0; i < m.v.length / 3; i++) {
    const n = [m.n[i * 3 + 2], m.n[i * 3] / sx, m.n[i * 3 + 1] / sy], l = Math.hypot(...n);
    ids.push(g.vertex([Math.max(0, m.v[i * 3 + 2]) / 1000, m.v[i * 3] * sx / 1000 - w / 2, m.v[i * 3 + 1] * sy / 1000 - h / 2], n.map(v => v / l), s.uv(m.uv[i * 2], m.uv[i * 2 + 1])));
  }
  for (let i = 0; i < m.f.length; i += 3) g.tri(ids[m.f[i]], ids[m.f[i + 1]], ids[m.f[i + 2]]);
}
