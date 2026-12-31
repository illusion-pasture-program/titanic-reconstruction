// Small tanks with one pane in the wall between them, run through the solver that knows panes.
//
//   node fresh/panes/cases.mjs
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {CASES, G, gone, joint} from './glass.mjs';
import {fit, write} from './make.mjs';

const exe = fileURLToPath(new URL('./target/water.exe', import.meta.url)); export const built = existsSync(exe);
// Two tanks of 5 x 5 m and 9 m high, a wall one cell thick between them, water `left` and `right` deep; the pane's
// middle stands 1 m over the floor. `flat`: instead one tank over another, the pane in the floor between them at 4 m.
let serial = 0;
export function tank({left = 0, right = 0, kind = 'hall', w = .72, h = 1.105, glass = .5, frame = .5, end = 60, flat, open = 0, facing = -1, c = CASES.middle}) {
  const nx = 41, ny = 20, dx = .25, dir = join(tmpdir(), `panes-case-${process.pid}-${serial++}`) + '/'; mkdirSync(dir, {recursive: true});
  const col = [], lo = [], hi = [], at = new Map(); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (!flat && i === 20) continue; for (const [a, b] of flat ? (i > 20 ? [[0, 3.9], [4, 9]] : [[4, 9]]) : [[0, 9]]) { at.set(`${i},${j},${a}`, col.length); col.push(j * nx + i); lo.push(a); hi.push(b); } }
  const L = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const d of [0, 1]) for (const a of [0, 4]) { const p = at.get(`${i},${j},${a}`), q = at.get(`${i + 1 - d},${j + d},${a}`); if (p !== undefined && q !== undefined) L.push([p, q, lo[p], hi[p], 1, d]); }
  const n = col.length, m = L.length, B = new ArrayBuffer(4 * (8 + 4 * n + 6 * m + nx * 340 + nx * ny)), u = new Uint32Array(B), f = new Float32Array(B); u.set([n, m, nx, ny]); f[4] = dx; let o = 8;
  const put = (v, A) => { A.set(v, o); o += v.length; }; put(col, u); put(lo, f); put(hi, f); put(new Array(n).fill(0), u); for (let k = 0; k < 6; k++) put(L.map(v => v[k]), k > 1 && k < 5 ? f : u); writeFileSync(dir + 'cells.bin', new Uint8Array(B));
  const s = {n, m, nx, ny, dx, x0: 0, y0: 0, col, lo, hi, sea: new Array(n).fill(0), a: L.map(v => v[0]), b: L.map(v => v[1]), sill: L.map(v => v[2]), head: L.map(v => v[3]), clear: L.map(v => v[4]), door: L.map(v => v[5])};
  const pane = flat ? {id: 'flat', kind, x: 7.5, y: 2.5, z: 3.95, w, h, axis: 'z', out: 1, thin: .1} : {id: 'pane', kind, x: 5.125, y: 2.5, z: 1, w, h, axis: 'x', out: facing, thin: .01}; const F = fit(s, [{...pane, glass, frame, open}], c); write(dir, F);
  /* `fill` reaches every deck, so it is let in where there is none below */ const fill = flat ? [0, 5, 0, 5, 4 + left] : [0, 5, 0, 5, left || -1, 5.25, 10.25, 0, 5, right || -1]; writeFileSync(dir + 'run.txt', Object.entries({mid: 0, level: -50, rough: .01, say: 1, bays: [0, 5, 5.25, 10.25], end, panes: 1, fill}).map(([k, v]) => `${k} ${[v].flat().join(' ')}`).join('\n') + '\n');
  execFileSync(exe, [dir.slice(0, -1)], {encoding: 'utf8'}); const text = readFileSync(dir + 'log.txt', 'utf8').split('\n'), b = readFileSync(dir + 'last.bin'); rmSync(dir, {recursive: true});
  const sum = [0, 0]; for (let i = 0; i < n; i++) sum[flat ? +(lo[i] < 1) : +(col[i] % nx > 20)] += b.readUInt16LE(16 + i * 4) / 2000 * dx * dx;
  return {F, sum, log: text.filter(l => l.startsWith('at')).map(l => l.split(' ').slice(1).map(Number)), events: text.filter(l => l.startsWith('pane')).map(l => { const v = l.split(' '); return {t: +v[2], what: v[3], out: +v[4], in: +v[5], q: +v[6]}; })};
}
export const TANKS = {
  // A strong pane under water: only the joint lets it by, .62 of the free speed.
  leak() { const r = tank({left: 3, kind: 'inner', c: CASES.strong, frame: .999999, glass: .999999, end: 120}), size = {w: .72, h: 1.105}, flow = .62 * joint('inner', size) * [...Array(200)].reduce((s, _, i) => s + Math.sqrt(2 * G * (2 + .5525 - (i + .5) / 200 * 1.105)) / 200, 0) * 120; return {ok: r.sum[1] > flow * .8 && r.sum[1] < flow * 3 && !r.events.some(e => e.what !== 'leaks'), says: `${(r.sum[1] * 1000).toFixed(0)} litres in two minutes; by hand ${(flow * 1000).toFixed(0)} through the joint unbent, up to three times that when bent`}; },
  // Nothing on either side, and the same on both: nothing breaks.
  dry() { const r = tank({end: 60}); return {ok: r.events.length === 0 && r.sum[1] === 0, says: `${r.events.length} events`}; },
  even() { const r = tank({left: 4, right: 4, end: 120}); return {ok: !r.events.some(e => e.what !== 'leaks'), says: `${r.events.map(e => e.what).join(' ') || 'nothing happens'}`}; },
  // Of the middle strength, just under and just over the head the table gives for a minute.
  breaks() { const head = gone(.5, 'hall', {w: .72, h: 1.105}), a = tank({left: 1 + head * 1.12, end: 60}), b = tank({left: 1 + head * .86, end: 60}), e = a.events.find(v => v.what === 'breaks'); return {ok: !!e && e.t > 3 && !b.events.some(v => v.what === 'breaks'), says: `table ${head.toFixed(2)} m for 60 s; at ${(head * 1.12).toFixed(2)} m over the middle it goes after ${e?.t.toFixed(0)} s, at ${(head * .86).toFixed(2)} not in 60 s`}; },
  // Pressed from the other side it is the same, and what comes through is all that left.
  other() { const a = tank({left: 3.5}), b = tank({right: 3.5}), c = tank({left: 3.5, facing: 1}), t = r => r.events.find(e => e.what === 'breaks')?.t; return {ok: t(a) !== undefined && t(a) === t(b) && t(a) === t(c) && Math.abs(a.sum[0] + a.sum[1] - 87.5) < .3 && Math.abs(a.sum[1] - b.sum[0]) < .5, says: `breaks at ${t(a)}, ${t(b)}, ${t(c)} s; ${a.sum[1].toFixed(1)} and ${b.sum[0].toFixed(1)} m3 through; ${(a.sum[0] + a.sum[1]).toFixed(1)} of 87.5 m3 left`}; },
  // Glass that lies flat, water on top.
  roof() { const r = tank({flat: true, kind: 'skylight', w: 1, h: 1, left: 4, end: 90}), e = r.events.find(v => v.what === 'breaks'); return {ok: !!e && r.sum[1] > 20 && Math.abs(r.sum[0] + r.sum[1] - 100) < .5, says: `breaks at ${e?.t} s under ${e?.q} m; ${r.sum[1].toFixed(1)} m3 below, ${(r.sum[0] + r.sum[1]).toFixed(1)} of 100 in all`}; },
  // Let down on purpose.
  down() { const r = tank({left: 1.3, open: 20, end: 40}); return {ok: r.events.some(e => e.what === 'down' && Math.abs(e.t - 20) < 1.2), says: r.events.map(e => `${e.what} ${e.t}`).join(', ')}; },
  again() { const a = tank({left: 3}), b = tank({left: 3}); const off = Math.max(...a.events.map((e, i) => Math.abs(e.t - b.events[i]?.t))), litres = Math.abs(a.sum[1] - b.sum[1]) * 1000; return {ok: a.events.map(e => e.what).join() === b.events.map(e => e.what).join() && off < 1.3 && litres < 100, says: `the same happens twice: times within ${off.toFixed(1)} s, water within ${litres.toFixed(1)} litres`}; },
};
if (import.meta.filename === process.argv[1]) for (const [k, f] of Object.entries(TANKS)) { const r = f(); console.log(r.ok ? 'ok  ' : 'BAD ', k.padEnd(7), r.says); }
