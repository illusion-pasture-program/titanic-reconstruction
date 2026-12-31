// The pictures that hang in the ship: where each lies on the sheets of textures/art.py, and how to hang one.
// What hung where, by which evidence, and what is only inferred: crew/art.json. None of them is a genuine work.
import {readFileSync} from 'node:fs';

export const AT = JSON.parse(readFileSync(new URL('../textures/art-sheets.json', import.meta.url), 'utf8'));
const MAT = {tapestry: 'artTapestry', plymouth: 'artHallOil', steamer: 'artPrintSmall', sail: 'artPrintSmall', night: 'artPrintSmall', medalB51: 'artHallOil', medalAdam: 'artHallOil'};
export const matOf = name => MAT[name] ?? {artOils: 'artOil', artPrints: 'artPrint', artGlass: 'artGlass'}[AT[name].sheet];
// Place on the sheet of a point of the picture, 0 to 1 from the left and from the foot.
export const onSheet = (name, s, t) => { const {u, v} = AT[name]; return [u[0] + s * (u[1] - u[0]), v[0] + t * (v[1] - v[0])]; };
const len = v => Math.hypot(...v);

// One picture. `o` is its lower corner at the left of who looks at it, `along` runs to his right, `up` upward.
export function hang(g, name, o, along, up, {step = .5, mat = matOf(name)} = {}) {
  const w = len(along), h = len(up), {w: W, h: H} = AT[name];
  if (Math.abs(w / h / (W / H) - 1) > .02) throw Error(`Picture ${name} would be pulled out of shape: ${(w / h).toFixed(3)} for ${(W / H).toFixed(3)}`);
  g.mat(mat); g.quad(o, along, up, {step, uv: (s, t) => onSheet(name, s / w, t / h)});
}
// A round or oval picture on a wall whose x runs to the left of who looks at it, y out of the wall. `ring` in x
// and z. What the oval leaves of the square is hidden; nothing is stretched.
export function roundel(g, name, ring, y, {flip = true, mat = matOf(name), step = .1} = {}) {
  const mid = k => { const q = ring.map(p => p[k]); return [(Math.min(...q) + Math.max(...q)) / 2, (Math.max(...q) - Math.min(...q)) / 2]; }, [cx, rx] = mid(0), [cz, rz] = mid(1), r = Math.max(rx, rz) * 2, uv = (x, z) => onSheet(name, .5 - (x - cx) / r, .5 + (z - cz) / r);
  g.mat(mat);
  if (flip) g.fill(ring, ([x, z]) => [x, y, z], {flip: true, step, uv: ([x, z]) => uv(x, z)});
  else g.fill(ring.map(([x, z]) => [-x, z]), ([x, z]) => [-x, y, z], {step, uv: ([x, z]) => uv(-x, z)});
}
