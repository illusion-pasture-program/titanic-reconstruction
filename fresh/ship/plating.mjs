// The plates of the hull: where one ends and the next begins.
//
// Every line comes from crew/runs/shell.json (made by crew/tools/shell-make.py from
// photographs of Titanic on the slip and in dock). What was read and what follows a
// rule are parts of their own, so whoever points at a seam learns which it is.
//
// The side is plated in and out. An outer strake stands a thickness before its neighbours,
// and its lower edge throws the dark line seen in every photograph; the upper edge catches
// light. A butt is a lap, its free edge facing aft. Rivet heads stand proud only in the
// doubled band Y, Z and at the foot of X (H1501, H1502, st0406): below that they were
// flush, and none are drawn.
//
// This file holds the lines and the ends. The plates between them: structure/plates.mjs.
import {readFileSync} from 'node:fs';
import {plan, deckZ} from './plan.mjs';
import {mix} from './core.mjs';
import {batten} from './fair.mjs';

const T = JSON.parse(readFileSync(new URL('../crew/runs/shell.json', import.meta.url), 'utf8'));
// The lap of a butt, .28 (H1560), and the pitch of the rivets.
const LAP = .28, ENDS = [1, 257.6]; export const PITCH = .117;
export const OUTER = 'KMPRTVXY', ORDER = 'KLMNPQRSTUVWXYZ';
// Rows of the doubled band: every set ends at its own place (runs/shell-band.json).
// A change of the band lies at the end of a plate, and that at a frame, .05 abaft it (`settle`
// in structure/plates.mjs): the readings, good to .3, are carried there wherever they stand.
const AT = Object.values(JSON.parse(readFileSync(new URL('./frames.json', import.meta.url), 'utf8')).x);
export const ROWS = (T => { const to = new Map(T.steps.filter(s => s.plate).map(s => [s.x, Math.round((AT.reduce((a, f) => Math.abs(f - .05 - s.x) < Math.abs(a - .05 - s.x) ? f : a) - .05) * 1e4) / 1e4])), go = (v, k) => typeof v === 'number' && ['x', 'to', '0', '1'].includes(k) ? to.get(v) ?? v : v && typeof v === 'object' ? (Array.isArray(v) ? v.map((w, i) => go(w, String(i))) : Object.fromEntries(Object.entries(v).map(([k, w]) => [k, go(w, k)]))) : v; return go(T); })(JSON.parse(readFileSync(new URL('../crew/runs/shell-band.json', import.meta.url), 'utf8')));
const within = ([a, b], x) => x > a && x < b;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Lower edge of an outer strake as one line, and the stretches of it by status.
const line = {}, reach = {};
for (const k of OUTER) { const S = T.seams.filter(s => s.strake === k).sort((a, b) => a.line[0][0] - b.line[0][0]); line[k] = S.flatMap((s, i) => s.line.slice(i ? 1 : 0)); reach[k] = [line[k][0][0], line[k].at(-1)[0]]; }
const has = (k, x) => x >= reach[k][0] && x <= reach[k][1];
// The drawn line is a batten through the readings (fair.mjs), never the readings joined.
// Errors: of two cameras on one seam, .07 to .15; more where it was carried on by eye.
// X and Y keep a distance from deck C instead (runs/shell-band.json): the stringer and the
// landings belong to the deck. Where the doubling begins or ends the distance changes at once,
// at STEPS. `levelOf(name, x)` gives it; deckC is the deck at the side as one fair line.
export const STEPS = ROWS.steps.map(s => s.x), deckC = batten(Array.from({length: 136}, (_, i) => i * 2 - 10).filter(x => Number.isFinite(deckZ('C', x))).map(x => [x, deckZ('C', x), .008]));
// Two readings make a straight distance: a batten is held by three at least.
const along = at => { const [a, b] = at; return at.length > 2 ? batten(at.map(([x, h]) => [x, h, .02])) : x => mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };
const zones = {}; for (const [name, L] of Object.entries(ROWS.levels)) zones[name] = L.map(z => ({to: z.to, f: along(z.at)}));
// The corner of the plate that ends there is cut: half its length along the ship to each side.
export const CORNER = {'Y top': .5}; const corner = name => CORNER[name] ?? .25;
export const levelOf = (name, x) => {
  const L = zones[name], i = L.findIndex(z => x < z.to), n = i < 0 ? L.length - 1 : i, w = corner(name);
  for (const m of [n - 1, n]) if (L[m] && L[m + 1] && Math.abs(x - L[m].to) < w) { const e = L[m].to; return mix(L[m].f(e - w), L[m + 1].f(e + w), (x - e + w) / (2 * w)); }
  return L[n].f(x);
};
// Where a line of the band bends for that: the nets of plates and rows have a column there.
export const BREAKS = [...new Set(Object.entries(ROWS.levels).flatMap(([name, L]) => L.slice(0, -1).flatMap(z => [z.to - corner(name), z.to + corner(name)])))].map(x => Math.round(x * 1000) / 1000).sort((a, b) => a - b);
const EDGES = {X: 'X foot', Y: 'Y foot'};
// Read anew by machine in four pictures of Titanic whose cameras stand on her side lights, the
// error of each camera taken off by the rows of lights beside the lap (crew/tools/light-rows.py, laps-make.py).
// Forward the feet of V, T, R and P lie .1 to .3 higher than shell.json has them, amidships V .11
// lower, and two pictures agree wherever both see a lap. Within 5 m of such a reading the old one is dropped.
const READ = JSON.parse(readFileSync(new URL('../crew/runs/shell-laps-read.json', import.meta.url), 'utf8')).laps;
export const stations = k => { const own = READ[k] ?? [], m = new Map(before(k).filter(([x]) => !own.some(p => Math.abs(p[0] - x) <= 5)).map(p => [p[0], p])); for (const p of own) m.set(p[0], p); return [...m.values()].sort((a, b) => a[0] - b[0]); };
const before = k => { const m = new Map(); for (const s of T.seams) if (s.strake === k) for (const [x, z] of s.line) m.set(x, [x, z, Math.min(s.status === 'photograph' ? .08 : .13, m.get(x)?.[2] ?? 9)]); return [...m.values()]; };
const fair = {}; for (const k of OUTER) if (!EDGES[k]) fair[k] = batten(stations(k));
export const foot = (k, x) => EDGES[k] ? deckC(x) + levelOf(EDGES[k], x) : fair[k](x);
export const topY = x => deckC(x) + levelOf('Y top', x);
// V's upper edge, where the rows on it were read; toward both ends its breadth as before.
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, topV = x => smooth((x - 15) / 25) * smooth((235 - x) / 22);
// Y lies over the top of X, so X is seen only as far as the foot of Y: also beyond the last
// reading of Y at 258.0, for both are drawn to the stem and a square stood open there.
export const tall = (k, x) => { if (k === 'Y') return topY(x) - foot('Y', x); if (k === 'X') return foot('Y', x) - foot('X', x); const h = mix(T.tall[k].midships_and_aft, T.tall[k].bow, smooth((x - 170) / 75)); return k === 'V' ? mix(h, deckC(x) + levelOf('V top', x) - foot('V', x), topV(x)) : h; };
// Heights between which a strake is seen at x, or null where its edges are not known.
export function seen(k, x) {
  if (OUTER.includes(k)) return has(k, x) ? [foot(k, x), foot(k, x) + tall(k, x)] : null;
  const i = ORDER.indexOf(k), lo = ORDER[i - 1], up = ORDER[i + 1]; if (i < 1 || !has(lo, x)) return null;
  const a = foot(lo, x) + tall(lo, x); if (k === 'Z') return [a, deckC(x) + 2.87]; // top of Z, Fig. 14: 22.45, the deck at 19.58
  return has(up, x) && foot(up, x) - a > .15 ? [a, foot(up, x)] : null;
}
// Where a photograph shows the band change, a plate of Y ends: those ends are in the list too.
const changes = ['port', 'starboard'].flatMap(side => ROWS.steps.filter(s => s.plate).map(s => ({strake: 'Y', side, x: s.x, status: s.status, evidence: [s.evidence], step: true})));
const joints = ROWS.joints.map(j => ({strake: 'Y', ...j, evidence: [j.evidence]})); // under straps, read from the straps' ends
// Read since: each takes the place of the inferred butt nearest to it, half a plate away at most.
// `gone`: places where the rule puts a butt and a photograph shows bare plate.
const {butts: LATER, gone: GONE} = JSON.parse(readFileSync(new URL('../crew/runs/shell-butts-read.json', import.meta.url), 'utf8')), counted = T.inferred_butts.filter(b => !GONE.some(r => r.strake === b.strake && Math.abs(r.x - b.x) < .1) &&!LATER.some(r => r.strake === b.strake && r.side === b.side && Math.abs(r.x - b.x) < 4.6 && T.inferred_butts.every(o => o.strake !== r.strake || o.side !== r.side || Math.abs(o.x - r.x) >= Math.abs(b.x - r.x))));
export const butts = side => [...T.butts, ...LATER, ...joints, ...counted, ...changes].filter(b => b.side === side && b.x > ENDS[0] && b.x < ENDS[1] - LAP && ORDER.includes(b.strake));

// Whether a butt lies under a strap of the doubled band.
export const strapped = b => b.strake === 'Y' && !b.step && within(ROWS.straps, b.x);

// Openings that a wedge must leave alone: gangway doors and the hawse pipe.
const holes = [...plan.gangways.doors.map(d => ({side: d.side, x0: d.x - d.w / 2 - .06, x1: d.x + d.w / 2 + .06, z0: d.z - d.h / 2 - .06, z1: d.z + d.h / 2 + .06})), ...(h => [-1, 1].map(side => ({side, x0: Math.min(...h.map(p => p[0])) - .25, x1: Math.max(...h.map(p => p[0])) + .25, z0: Math.min(...h.map(p => p[1])) - .25, z1: Math.max(...h.map(p => p[1])) + .25})))(plan.bow.hawse)];
// Pieces of [a, b] along x (or z) that keep clear of them, given the breadth across.
export function clear(a, b, side, across, up = false) {
  let L = [[a, b]]; const [p, q, r, s] = up ? ['z0', 'z1', 'x0', 'x1'] : ['x0', 'x1', 'z0', 'z1'];
  for (const h of holes) { if (h.side !== side) continue; L = L.flatMap(([a, b]) => { const [u, v] = across(clamp((h[p] + h[q]) / 2, a, b)); return b <= h[p] || a >= h[q] || v <= h[r] || u >= h[s] ? [[a, b]] : [[a, Math.min(b, h[p])], [Math.max(a, h[q]), b]].filter(([a, b]) => b - a > .02); }); }
  return L;
}
