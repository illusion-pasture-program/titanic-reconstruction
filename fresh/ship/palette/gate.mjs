// The propmaster's gate: does an object belong to this ship? It looks at what
// can be measured: whether every stuff comes from the store, whether colours
// are neutral, whether figure and grain are in true size and run the right way.
// Taste is judged by eye: crew/props/STORE.md, "How I judge".
//
//   gate(object) -> [{weight: 1..3, text}]      3 keeps the object out
//
// The bench calls it for every object. From the command line: crew/gate.mjs.
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {MATERIALS} from '../materials.mjs';
import {ALIAS, CLASS, LAYERS, PREFIX, figured, meanOf, toLab} from './store.mjs';

const ROOT = join(import.meta.dirname, '../../..');
// Stuffs outside the store that I have looked at and allow: 'prop/<name>/<material>': 'why'.
export const ALLOWED = {};
// Layers whose figure shows its size, and classes whose figure has a direction.
const SIZED = new Set([...Object.keys(LAYERS).filter(l => !['storePaint', 'storeWear'].includes(l)), 'lino', 'loungeWeave', 'machineryCoal']);
const LONG = m => CLASS[bare(m)] === 'wood' || /rope/.test(m);
const bare = m => m.replace(PREFIX, '').split('~')[0];
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// A colour as it is under white light. Returns what is wrong with it, or nothing.
export function neutral({tint, tex, metal = 0, kind, glow}) {
  if (kind && kind !== 'solid') return; // glass and lamps are light, not colour
  if (glow && !kind) return 'it gives light by itself. Only lamps do';
  const c = tint.map((v, i) => v * meanOf(tex)[i]), [L, a, b] = toLab(c);
  if (metal > .5) return Math.max(...c) > 1.02 ? 'it gives back more light than falls on it' : Math.min(...c) < .02 ? 'a metal so dark is no metal; use a paint or a patina' : undefined;
  if (Math.max(...c) > .93) return `it gives back ${(Math.max(...c) * 100).toFixed(0)} per cent of the light. Fresh white paint gives 80`;
  if (Math.max(...c) < .005) return 'it is blacker than soot';
  if (L > 78 && (a > 3.5 || b > 17)) return `a white with the warmth of a lamp in it (L ${L.toFixed(0)}, a ${a.toFixed(0)}, b ${b.toFixed(0)}). The lamp brings that by itself`;
}

// Size and direction of the figure, from the triangles.
export function figure({pos, uv, idx, mat}) {
  const by = new Map(), P = i => pos.slice(i * 3, i * 3 + 3), U = i => [uv[i * 2], uv[i * 2 + 1]];
  for (let t = 0; t < idx.length; t += 3) {
    const [i, j, k] = [idx[t], idx[t + 1], idx[t + 2]], m = mat[i], e1 = sub(P(j), P(i)), e2 = sub(P(k), P(i)), a = U(i), b = U(j), c = U(k);
    const n = cross(e1, e2), area = Math.hypot(...n) / 2; if (area < 1e-9) continue;
    const u1 = b[0] - a[0], v1 = b[1] - a[1], u2 = c[0] - a[0], v2 = c[1] - a[1], d = u1 * v2 - u2 * v1;
    const r = by.get(m) ?? {area: 0, flat: 0, scale: [], tris: []}; by.set(m, r); r.area += area;
    if (Math.abs(d) / 2 < area * 1e-3) { r.flat += area; continue; }
    const along = e1.map((v, q) => (e2[q] * u1 - v * u2) / d), across = e1.map((v, q) => (v * v2 - e2[q] * v1) / d);
    r.scale.push([Math.hypot(...along), Math.hypot(...across), area]); r.tris.push({v: [i, j, k], along, area});
  }
  const mid = (list, q) => { const s = [...list].sort((a, b) => a[q] - b[q]), half = s.reduce((t, x) => t + x[2], 0) / 2; let t = 0; for (const x of s) if ((t += x[2]) >= half) return x[q]; };
  const out = {};
  for (const [m, r] of by) out[m] = {area: r.area, flat: r.flat / r.area, along: mid(r.scale, 0) ?? 0, across: mid(r.scale, 1) ?? 0, ...(LONG(m) && {astray: astray(r.tris, P)})};
  return out;
}
// Share of the long pieces whose figure lies across them. A piece is what hangs
// together by its points.
function astray(tris, P) {
  const root = new Map(), find = k => { while (root.get(k) !== k) { root.set(k, root.get(root.get(k))); k = root.get(k); } return k; }, key = i => P(i).map(v => Math.round(v * 5000)).join();
  for (const t of tris) { t.k = t.v.map(key); for (const k of t.k) if (!root.has(k)) root.set(k, k); root.set(find(t.k[1]), find(t.k[0])); root.set(find(t.k[2]), find(t.k[0])); }
  const pieces = new Map(); for (const t of tris) { const r = find(t.k[0]); (pieces.get(r) ?? pieces.set(r, []).get(r)).push(t); }
  let wrong = 0, all = 0;
  for (const list of pieces.values()) {
    // The longest way through the piece, by a few rounds of the power method.
    const pts = list.flatMap(t => t.v.map(P)), c = [0, 1, 2].map(q => pts.reduce((s, p) => s + p[q], 0) / pts.length), C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (const p of pts) { const d = sub(p, c); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) C[a * 3 + b] += d[a] * d[b]; }
    let x = [.61, .53, .59]; for (let n = 0; n < 60; n++) { const y = [0, 1, 2].map(a => dot(C.slice(a * 3, a * 3 + 3), x)), l = Math.hypot(...y) || 1; x = y.map(v => v / l); }
    const spread = d => { let lo = 1e9, hi = -1e9; for (const p of pts) { const s = dot(p, d); lo = Math.min(lo, s); hi = Math.max(hi, s); } return hi - lo; };
    const side = cross(x, Math.abs(x[2]) < .9 ? [0, 0, 1] : [1, 0, 0]), s1 = side.map(v => v / Math.hypot(...side)), s2 = cross(x, s1), long = spread(x);
    if (long < 3 * Math.max(spread(s1), spread(s2)) || long < .06) continue;
    // The ends of a post show no grain that could run along it.
    let area = 0, bad = 0; for (const t of list) { const l = Math.hypot(...t.along), n = cross(sub(P(t.v[1]), P(t.v[0])), sub(P(t.v[2]), P(t.v[0]))); if (Math.abs(dot(n, x)) > .7 * Math.hypot(...n)) continue; area += t.area; if (Math.abs(dot(t.along, x)) < .7 * l) bad += t.area; }
    all += area; if (bad > area * .4) wrong += area;
  }
  return all ? wrong / all : 0;
}

export function gate({name, def = {}, part, sheets = []}) {
  const out = [], say = (weight, text) => out.push({weight, text});
  for (const m of part.materials) {
    if (m.startsWith('prop/~/')) continue;
    if (m.startsWith(PREFIX)) { if (['store/wall', 'store/ground'].includes(m)) say(3, `${m} belongs to the room of the swatches`); continue; }
    if (ALLOWED[m]) continue;
    const own = m.startsWith('prop/'), short = m.split('/').at(-1);
    if (ALIAS[m] && !ALIAS[m].own) { say(1, `${m} is an older name. Write ${ALIAS[m].to}`); continue; }
    if (!figured(m, MATERIALS)) say(3, `${own ? `its own material ${short}` : m} is not from the store. Choose one from crew/props/STORE.md, or ask propmaster for what is missing`);
    const no = MATERIALS[m] && neutral(MATERIALS[m]); if (no) say(3, `${short}: ${no}`);
  }
  if (part.idx) for (const [m, f] of Object.entries(figure(part))) {
    const tex = MATERIALS[m]?.tex; if (!SIZED.has(tex)) continue;
    const mm = f.area < 1e-4 ? null : f; if (!mm) continue; // less than a square centimetre
    if (f.flat > .1) say(2, `${m}: ${(f.flat * 100).toFixed(0)} per cent of it has no figure, only one colour drawn out. Give those faces uv in metres`);
    const [lo, hi] = [Math.min(f.along, f.across), Math.max(f.along, f.across)], off = Math.max(hi, 1 / Math.max(lo, 1e-6));
    if (f.along && off > 1.45) say(off > 2 ? 3 : 2, `${m}: its figure is ${f.along.toFixed(2)} times true size along and ${f.across.toFixed(2)} across. uv must be in metres`);
    if (f.astray > .15) say(f.astray > .4 ? 3 : 2, `${m}: on ${(f.astray * 100).toFixed(0)} per cent of its long pieces the grain lies across. v runs along the piece`);
  }
  const kinds = new Set(part.materials.filter(m => m.startsWith(PREFIX)).map(bare)); if (kinds.size > 9) say(1, `${kinds.size} stuffs in one object. Real things have three or four`);
  for (const s of sheets) if (s.perPixel > .8) say(s.perPixel > 1.6 ? 2 : 1, `drawn piece ${s.piece}: a pixel is ${s.perPixel.toFixed(2)} mm. .5 is needed at arm's length`);
  if (sheets.length && existsSync(join(ROOT, 'public/fresh/tex', `prop-${name}.json`))) {
    const r = spawnSync('python', [join(ROOT, 'fresh/crew/gate.py'), name], {encoding: 'utf8'});
    if (r.status) say(1, `its drawn sheet could not be read: ${(r.stderr || String(r.error)).trim().split('\n').at(-1)}`); else for (const l of JSON.parse(r.stdout)) say(l.weight, l.text);
  }
  for (const [k, m] of Object.entries(def.materials ?? {})) if (!part.materials.includes(`prop/${name}/${k}`)) say(1, `material ${k} is written down but not used`);
  return out.sort((a, b) => b.weight - a.weight);
}
