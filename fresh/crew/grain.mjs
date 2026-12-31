// Which way the grain runs on every piece of wood in the ship.
//
//   node fresh/crew/grain.mjs [module ...] [--all]     the parts where it is wrong
//
// Wood is cut with its grain along the piece. A piece here is what hangs
// together by its vertices: one face of a box, one strip of a moulding, one
// board. It is judged when it is at least three times as long as wide and
// under .45 m wide. Wider faces stand for joined work of many boards, whose
// uprights are most of what one sees: `walls` tells how much of the upright
// ones have their grain lying down. Round seats and tops whose grain runs in
// a ring are found by grain-rings.mjs.
import {pathToFileURL} from 'node:url';
import {Ship} from '../ship/core.mjs';
import {assemble, MODULES} from '../ship/modules.mjs';
import {MATERIALS} from '../ship/materials.mjs';

const GRAINED = new Set(['storeOak', 'storeOakPlain', 'storeMahogany', 'storeWalnut', 'storeFineWood', 'storeTeak', 'storePine', 'storeBeech','mahogany', 'oakGrain', 'restaurantWalnut']);
// By number, as core.mjs counts: those a module brings along (addMaterial) stand after all others, in the order
// they came. materialIndex() knows only the ones of the start, and stopped at the first of a module ('sailcloth').
export const names = () => Object.keys(MATERIALS).map(m => m.startsWith('prop/') ? undefined : m);
export const grained = m => GRAINED.has(MATERIALS[m]?.tex);

// ship -> [{part, material, long, wrong, wall, lying}], areas in square metres.
export function grain(ship, {kinds = true} = {}) {
  const out = [], NAMES = names();
  const {pos, uv, idx, vmat, vpart, parts} = ship, n = vmat.length, root = new Int32Array(n).map((_, i) => i);
  const find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  const wood = Array.from(NAMES, m => !!m && grained(m)), pieces = new Map();
  for (let t = 0; t < idx.length; t += 3) if (wood[vmat[idx[t]]]) { const a = find(idx[t]); root[find(idx[t + 1])] = a; root[find(idx[t + 2])] = a; }
  for (let t = 0; t < idx.length; t += 3) if (wood[vmat[idx[t]]]) { const r = find(idx[t]); (pieces.get(r) ?? pieces.set(r, []).get(r)).push(t); }
  const P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const rows = new Map();
  for (const [r, list] of pieces) {
    const pts = [...new Set(list.flatMap(t => [idx[t], idx[t + 1], idx[t + 2]]))].map(P);
    const c = [0, 1, 2].map(q => pts.reduce((s, p) => s + p[q], 0) / pts.length), C = new Float64Array(9);
    for (const p of pts) { const d = sub(p, c); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) C[a * 3 + b] += d[a] * d[b]; }
    let x = [.61, .53, .59]; for (let k = 0; k < 40; k++) { const y = [0, 1, 2].map(a => C[a * 3] * x[0] + C[a * 3 + 1] * x[1] + C[a * 3 + 2] * x[2]), l = Math.hypot(...y) || 1; x = y.map(v => v / l); }
    const spread = d => { let lo = 1e9, hi = -1e9; for (const p of pts) { const s = dot(p, d); if (s < lo) lo = s; if (s > hi) hi = s; } return hi - lo; };
    const s0 = cross(x, Math.abs(x[2]) < .9 ? [0, 0, 1] : [1, 0, 0]), l0 = Math.hypot(...s0), s1 = s0.map(v => v / l0), s2 = cross(x, s1), long = spread(x), wide = Math.max(spread(s1), spread(s2));
    let area = 0, across = 0, down = 0, up = 0;
    for (const t of list) {
      const [i, j, k] = [idx[t], idx[t + 1], idx[t + 2]], e1 = sub(P(j), P(i)), e2 = sub(P(k), P(i)), m = cross(e1, e2), l = Math.hypot(...m), a = l / 2; if (a < 1e-9) continue;
      const u1 = uv[j * 2] - uv[i * 2], v1 = uv[j * 2 + 1] - uv[i * 2 + 1], u2 = uv[k * 2] - uv[i * 2], v2 = uv[k * 2 + 1] - uv[i * 2 + 1], d = u1 * v2 - u2 * v1; if (Math.abs(d) < a * 1e-3) continue;
      const g = e1.map((v, q) => (e2[q] * u1 - v * u2) / d), gl = Math.hypot(...g); if (Math.abs(dot(m, x)) > .7 * l) continue;   // the end of a post
      area += a; if (Math.abs(dot(g, x)) < .7 * gl) across += a;
      if (Math.abs(m[2]) < .3 * l) { up += a; if (Math.abs(g[2]) < .7 * gl) down += a; }
    }
    const key = `${vpart[r]}/${vmat[r]}`, row = rows.get(key) ?? {part: parts[vpart[r]].id, material: NAMES[vmat[r]], long: 0, wrong: 0, wall: 0, lying: 0}; rows.set(key, row);
    if (long >= 3 * wide && long > .06 && wide < .45) { row.long += area; if (across > area * .5) row.wrong += area; }
    // A cornice or a deep beam is wide too, and its grain runs along it. A
    // moulding that goes round a frame fills little of its height and width.
    else if (wide >= .45 && area > .5 * long * wide && !(long >= 3 * wide && across < area * .5)) { row.wall += up; row.lying += down; }
  }
  out.push(...rows.values());
  if (kinds && ship.kinds) out.push(...grain(ship.kinds, {kinds: false}));
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2), all = args.includes('--all'), only = args.filter(a => !a.startsWith('--')), ship = new Ship();
  await assemble(ship, {only: only.length ? only : Object.keys(MODULES)});
  const rows = grain(ship), sum = k => rows.reduce((s, r) => s + r[k], 0), f = v => v.toFixed(1).padStart(7);
  console.log(`long pieces ${f(sum('long'))} m2, grain across on ${f(sum('wrong'))}; walls ${f(sum('wall'))} m2, grain lying on ${f(sum('lying'))}`);
  for (const r of rows.filter(r => all || r.wrong > .02 && r.wrong > r.long * .05 || r.lying > .3).sort((a, b) => b.wrong + b.lying - a.wrong - a.lying).slice(0, all ? 1e9 : 90)) console.log(`${f(r.wrong)} of ${f(r.long)}  walls ${f(r.lying)} of ${f(r.wall)}  ${r.part}  ${r.material}`);
}
