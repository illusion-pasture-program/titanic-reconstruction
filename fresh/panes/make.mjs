// Finds for every pane of the stock the water on its two sides in the sliced ship, and writes what the solver
// needs to let it leak and break: flood/panes.bin, and flood/panes.json with the names for whoever draws it.
// cells.bin stays as the slicer made it.
//
//   node fresh/panes/make.mjs <pack> [weak|middle|strong] [folder of drawn.json]
//
// A pane is held as a door that opens at one stroke. Where the slice has a hole for the window, the links in it
// become the pane; where the glass closes the wall in the slice, new links are laid through it, one for each column
// of the ship's grid along its breadth. Glass that lies flat (domes, skylights) joins the air over it to the air
// under it.
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {load} from '../flood/tight.mjs';
import {CASES, KINDS, RHO, G, TIRE, flaws, frameHead, joint} from './glass.mjs';
import {stock} from './stock.mjs';

export const GRID = 32, FROM = .02, TO = 200; // heads at which the wear of the glass is written down, m

/** Links and panes for a sliced ship. */
export function fit(s, panes, c = CASES.middle) {
  const cols = new Map(), of = (i, j) => i < 0 || j < 0 || i >= s.nx || j >= s.ny ? [] : cols.get(j * s.nx + i) ?? [], links = new Map();
  const wanted = new Set(); for (const p of panes) { const r = Math.max(p.w, p.h) / 2 + 2.2; for (let i = Math.floor((p.x - r - s.x0) / s.dx); i <= (p.x + r - s.x0) / s.dx; i++) for (let j = Math.floor((p.y - r - s.y0) / s.dx); j <= (p.y + r - s.y0) / s.dx; j++) wanted.add(j * s.nx + i); }
  for (let q = 0; q < s.n; q++) if (wanted.has(s.col[q])) { const l = cols.get(s.col[q]); if (l) l.push(q); else cols.set(s.col[q], [q]); }
  for (const l of cols.values()) l.sort((a, b) => s.lo[a] - s.lo[b]);
  for (let l = 0; l < s.m; l++) if (wanted.has(s.col[s.a[l]])) links.set(s.a[l] + ',' + s.b[l], l);
  const between = (a, b) => links.get(a + ',' + b) ?? links.get(b + ',' + a), holds = (list, z) => list.find(q => s.lo[q] < z && s.hi[q] > z);
  const made = [], turned = new Map(), flat = [], out = [], lost = {open: [], nowhere: []};
  for (const p of panes) {
    const k = out.length, z0 = p.z - p.h / 2, z1 = p.z + p.h / 2, area = p.round ? Math.PI * p.w * p.w / 4 : p.w * p.h; let sides = [], sets = 0; const mine = [], over = [], change = [];
    if (p.axis === 'z') {
      for (let i = Math.floor((p.x - p.w / 2 - s.x0) / s.dx + .5); s.x0 + (i + .5) * s.dx < p.x + p.w / 2; i++) for (let j = Math.floor((p.y - p.h / 2 - s.y0) / s.dx + .5); s.y0 + (j + .5) * s.dx < p.y + p.h / 2; j++) {
        const deep = (p.thin ?? 0) / 2 + .35, list = of(i, j).filter(q => s.hi[q] - s.lo[q] > .25), up = list.find(q => s.lo[q] > p.z - deep), at = up === undefined ? -1 : list.indexOf(up), low = at > 0 ? list[at - 1] : undefined; if (up === undefined || low === undefined || s.lo[up] > p.z + deep || s.hi[low] < p.z - deep - .4) continue; over.push([up, low]);
      }
      if (!over.length) { lost.nowhere.push(p); continue; } for (const [up, low] of over) flat.push([up, low, p.z, area / over.length, k]); sides = over[over.length >> 1];
    } else {
      const X = p.axis === 'x', along = X ? p.y : p.x, o0 = X ? s.y0 : s.x0, plane = ((X ? p.x : p.y) - (X ? s.x0 : s.y0)) / s.dx - .5, list = []; for (let i = Math.ceil((along - p.w / 2 - o0) / s.dx - .5); o0 + (i + .5) * s.dx < along + p.w / 2; i++) list.push(i); if (!list.length) list.push(Math.round((along - o0) / s.dx - .5));
      const first = p.out > 0 ? Math.ceil(plane) : Math.floor(plane), cell = (i, n) => X ? of(n, i) : of(i, n), roomy = q => s.sea[q] || s.hi[q] - s.lo[q] > 1.2 || p.hull;
      for (const i of list) {
        // Out from the glass to the first open air, in from it to the first room.
        let A, B, na, nb; for (let d = 0; d < 4 && A === undefined; d++) { const q = holds(cell(i, first + d * p.out), p.z); if (q !== undefined && roomy(q) && (!p.hull || s.sea[q] || p.kind === 'side-b')) { A = q; na = first + d * p.out; } }
        for (let d = 1; d < 7 && B === undefined; d++) { const n = first - d * p.out, q = holds(cell(i, n), p.z), next = holds(cell(i, n - p.out), p.z); if (q === undefined || s.sea[q] || s.hi[q] - s.lo[q] < 1.2) continue; const l = next === undefined ? undefined : between(q, next); if (l === undefined || s.door[l] >> 1 || s.sill[l] > p.z || s.head[l] < p.z) continue; B = q; nb = n; }
        if (A === undefined || B === undefined) continue;
        // Is there a way through already, and is it no larger than the window?
        const way = []; let whole = true; for (let n = na; n !== nb && whole; n -= p.out) { const q = holds(cell(i, n), p.z), r = holds(cell(i, n - p.out), p.z), l = q === undefined || r === undefined ? undefined : between(q, r); if (l === undefined || s.sill[l] > p.z || s.head[l] < p.z) whole = false; else way.push(l); }
        if (whole) { const l = way.reduce((a, b) => s.head[b] - s.sill[b] < s.head[a] - s.sill[a] ? b : a); if (s.door[l] >> 1) continue; if (s.head[l] - s.sill[l] > p.h + .45 || s.sill[l] < z0 - .3) { mine.push(null); continue; } change.push(l); }
        else mine.push([...(p.out > 0 ? [B, A] : [A, B]), Math.max(z0, s.lo[A], s.lo[B]), Math.min(z1, s.hi[A], s.hi[B]), X ? 0 : 1]);
        sides = [A, B]; sets++;
      }
      if (!sets) { (mine.length ? lost.open : lost.nowhere).push(p); continue; }
      for (const l of change) turned.set(l, k); for (const m of mine) if (m && m[3] - m[2] > .05) made.push([m[0], m[1], m[2], m[3], area / (sets * s.dx * (m[3] - m[2])), m[4], k]);
    }
    // How fast the glass tires at each head: the share of its life that a second takes. Life ends at 1.
    const kind = KINDS[p.kind], t = kind.t[c.thick] / 1000, want = -Math.log(1 - p.glass), size = {w: p.w, h: p.h, round: p.round}, soft = kind.shape === 'leads' || kind.shape === 'dome';
    const wear = Array.from({length: GRID}, (_, i) => soft ? -99 : TIRE / c.m * Math.log(flaws(FROM * (TO / FROM) ** (i / (GRID - 1)) * RHO * G, size, t, c, kind.plate) / want) - Math.log(60));
    out.push({p, sides, area, z0: p.axis === 'z' ? p.z : z0, h: p.axis === 'z' ? 0 : p.h, leak: Math.min(.5, joint(p.kind, size) / area), frame: Math.min(1e6, frameHead(p.kind, p.frame)), open: p.open || 1e9, wear});
  }
  return {panes: out, made, turned: [...turned], flat, lost};
}

export function write(dir, f) {
  const np = f.panes.length, b = new ArrayBuffer(4 * (6 + np * (8 + GRID) + f.made.length * 7 + f.turned.length * 2 + f.flat.length * 5)), u = new Uint32Array(b), v = new Float32Array(b); u.set([np, f.made.length, f.turned.length, f.flat.length, GRID]); let o = 6;
  for (const q of f.panes) { u[o] = q.sides[0]; u[o + 1] = q.sides[1]; v.set([q.z0, q.h, q.leak, q.frame, q.open, q.area], o + 2); v.set(q.wear, o + 8); o += 8 + GRID; }
  for (const m of f.made) { u[o] = m[0]; u[o + 1] = m[1]; v[o + 2] = m[2]; v[o + 3] = m[3]; v[o + 4] = m[4]; u[o + 5] = m[5]; u[o + 6] = m[6]; o += 7; }
  for (const m of f.turned) { u.set(m, o); o += 2; } for (const m of f.flat) { u[o] = m[0]; u[o + 1] = m[1]; v[o + 2] = m[2]; v[o + 3] = m[3]; u[o + 4] = m[4]; o += 5; }
  writeFileSync(dir + 'panes.bin', new Uint8Array(b)); const R = n => Math.round(n * 1e3) / 1e3;
  writeFileSync(dir + 'panes.json', '[' + f.panes.map(({p, leak, frame}) => JSON.stringify({id: p.id, kind: p.kind, x: R(p.x), y: R(p.y), z: R(p.z), w: R(p.w), h: R(p.h), round: p.round, axis: p.axis, out: p.out, leak: +leak.toPrecision(3), frame: R(frame)})).join(',\n') + ']\n');
}

if (import.meta.filename === process.argv[1]) {
  const [pack, name = 'middle', from] = process.argv.slice(2), dir = fileURLToPath(new URL(`../../public/${pack}/flood/`, import.meta.url)), s = load(pack), all = stock(from ? JSON.parse(readFileSync(from + '/drawn.json', 'utf8')) : undefined), f = fit(s, all, CASES[name]); write(dir, f);
  const by = {}; for (const p of all) (by[p.kind] ??= [0, 0, 0, 0])[0]++; for (const q of f.panes) by[q.p.kind][1]++; for (const p of f.lost.open) by[p.kind][2]++; for (const p of f.lost.nowhere) by[p.kind][3]++;
  console.log(`${name}: ${f.panes.length} of ${all.length} panes; ${f.made.length} links laid, ${f.turned.length} holes of the slice glazed, ${f.flat.length} columns under flat glass`);
  for (const [k, v] of Object.entries(by)) console.log(`  ${k.padEnd(12)} ${v[0]}: ${v[1]} set, ${v[2]} stand in the open, ${v[3]} without two sides`);
  if (process.env.LOST) for (const w of ['open', 'nowhere']) for (const p of f.lost[w]) console.log(w, p.kind, p.id);
}
