// What of the ship's runs is in plain sight in a finished passengers' passage.
//
//   node fresh/crew/passage-sight.mjs [B,C]     metres by deck and list, and the longest runs of each deck
//   FRESH_RUNS=<copy> and FRESH_LINING=passages  measure a draft of the lists, or the lining
//
// A run is out of sight above the lining (passage-lining.mjs), in a boxed trunk under it (passage-trunks.mjs), or
// behind the frieze of the wall (frieze.mjs). Everything else that hangs there is in sight, and only what a
// photograph shows may be: SEEN. No photograph of a finished first-class passage of Titanic or Olympic is known, and
// that of Aquitania (RMG G10930, 1914) shows no run at all: so SEEN is empty. Working passages are not counted.
import {fileURLToPath} from 'node:url';
import {LISTS, listOf} from '../ship/networks.mjs';
import {work} from '../ship/systems.mjs';
import {freeOf} from '../ship/trades/cabin-wires.mjs';
import {deckZ, headAt, inside, plan, roomAt, stripsAt} from '../ship/plan.mjs';
import {HEAD, panelledAt} from '../ship/passage-walls.mjs';
import {lanesOf} from '../ship/passage-lamps.mjs';
import {finishedAt} from '../ship/finished.mjs';
import {hidden} from '../ship/frieze.mjs';
import {linedAt} from '../ship/passage-lining.mjs';
import {LEAST, isLined} from '../ship/passage-trunks.mjs';

export const SEEN = []; // {list, id: /…/, why: 'photograph'}
// Ways of the crew that lie among those of the passengers: on the plan no door of a passenger's room opens on them. Their mouths have a
// head (ship/passage-walls.mjs), so what hangs in them is not seen from the passage. INFERRED from the rooms round them.
export const WORKING = [{d: 'B', x0: 103.22, x1: 104.28, y: 3.12, why: 'between the service lockers and the stewards’ stairs'}];
const working = (d, p) => WORKING.some(w => w.d === d && p[0] > w.x0 && p[0] < w.x1 && Math.abs(p[1]) < w.y);
// The valve of a hydrant and the elbow it sits on have to be in reach, on the wall: hoses hung in the passages of B to G (sale of Olympic, 1935).
const HYDRANT = /^salt\/fire\/to-/, ELBOW = .14;
const DECKS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'], STEP = .25;
const deckOf = p => DECKS.find(d => stripsAt(d, p[0]).length && deckZ(d, p[0]) < p[2] - .3 && p[2] < headAt(d, p[0]) + .4);
// How far a point of a passage is from the wall of the nearest room.
const off = (d, p) => { for (let t = 0; t < 1.2; t += .02) for (const [x, y] of [[t, 0], [-t, 0], [0, t], [0, -t]]) if (roomAt(d, p[0] + x, p[1] + y)) return Math.max(0, t - .05); return 9; };
// With the panelled passages the cove goes on over the mouths of the side ways (heads in ship/passage-walls.mjs), so there the
// line of the wall counts and not the next room, which lies further off; and what stands within the breadth of a wall is in it.
// A shaft or casing that passes through the deck is no passage, though no room is there either: `inShaft`.
const inShaft = (d, x, y) => plan.cuts.some(c => c.deck === d && c.kind !== 'stairs' && x > c.a && x < c.b && y > c.lo && y < c.hi && (c.outline.length < 5 || inside(c.outline, x, y)));
// A lane is known at the middles of the bays. Its walls go on from the last of them to the wall across its end, the head over a mouth there too.
const reach = new Map(), endOf = (d, l, way) => { const key = `${d} ${l.along} ${l.u0} ${l.at[0][1]} ${way}`; if (reach.has(key)) return reach.get(key); const [u, a, b] = way < 0 ? l.at[0] : l.at.at(-1), m = (a + b) / 2; let t = 0; while (t < 1.4 && !(l.along === 'x' ? roomAt(d, u + way * t, m) : roomAt(d, m, u + way * t))) t += .02; const e = u + way * (t < 1.4 ? t : .6); reach.set(key, e); return e; };
const toWall = (d, p) => { let m = 9; for (const l of lanesOf(d)) { if (l.at.length < 3) continue; const [u, v] = l.along === 'x' ? [p[0], p[1]] : [p[1], p[0]]; if (u < endOf(d, l, -1) || u > endOf(d, l, 1)) continue; const q = l.at.reduce((a, b) => Math.abs(b[0] - u) < Math.abs(a[0] - u) ? b : a);
  // Beside a mouth the lane has only the mean of the wall before it and the wall after it. The two may stand a finger apart: the nearer counts.
  const own = l.at.filter(b => !l.cross.includes(b[0])), W = !l.cross.includes(q[0]) || !own.length ? [q] : [own.filter(b => b[0] < q[0]).at(-1), own.find(b => b[0] > q[0])].filter(Boolean);
  for (const w of W) if (v > w[1] - .06 && v < w[2] + .06) m = Math.min(m, Math.max(0, Math.min(v - w[1], w[2] - v) - .05)); } return m; };
const behind = (d, p) => { if (!panelledAt(d, p[0], p[1])) return false; if (inShaft(d, p[0], p[1]) || off(d, p) < .001 /* in the hollow of a partition */) return true; const o = toWall(d, p), h = p[2] - deckZ(d, p[0]); return o < .001 && h > HEAD.hi || hidden(d, p, o); };
const covered = (d, p, half) => { const top = linedAt(d, p[0], p[1]); if (top === null || !isLined(d, p[0], p[1])) return false; return p[2] - deckZ(d, p[0]) - half >= LEAST; };

// The deck on which a run of that half thickness would be in sight at p, or null. inSight() counts by it; a tool that lays
// runs asks it first (crew/tools/winch-cables.mjs), so that nothing new comes into a finished passage.
export const showsAtPoint = (p, half) => { const d = deckOf(p); return !d || !finishedAt(d, p[0], p[1]) || roomAt(d, p[0], p[1]) || working(d, p) || covered(d, p, half) || hidden(d, p, off(d, p)) || behind(d, p) ? null : d; };

// [{deck, list, id, m, x, y, low}], one for each run and deck.
export function inSight(decks = DECKS) {
  const out = new Map();
  for (const list of LISTS) {
    const lines = list === 'electrical-cabins' ? freeOf(listOf(list)) : [...listOf(list).values()].filter(e => e.path && !e.inside).flatMap(e => { try { return [{id: e.id, line: work(e).line, size: e.size}]; } catch { return []; } });
    for (const e of lines) {
      if (SEEN.some(s => s.list === list && s.id.test(e.id))) continue; const s = [e.size].flat(), half = +(s[1] ?? s[0]?.d ?? s[0] ?? .02) / 2;
      for (let i = 1; i < e.line.length; i++) { const a = e.line[i - 1], b = e.line[i], L = Math.hypot(...a.map((v, k) => b[k] - v)), n = Math.max(1, Math.round(L / STEP));
        for (let k = 0; k < n; k++) { const p = a.map((v, j) => v + (b[j] - v) * (k + .5) / n), d = showsAtPoint(p, half); if (!d || !decks.includes(d) || HYDRANT.test(e.id) && Math.hypot(...p.map((v, j) => v - e.line.at(-1)[j])) < ELBOW) continue;
          const key = d + ' ' + e.id, h = p[2] - half - deckZ(d, p[0]), t = out.get(key) ?? out.set(key, {deck: d, list, id: e.id, m: 0, x: p[0], y: p[1], low: h}).get(key); t.m += L / n; t.low = Math.min(t.low, h); } }
    }
  }
  return [...out.values()];
}
export const byDeck = found => { const T = {}; for (const f of found) { const t = T[f.deck] ??= {all: 0}; t.all += f.m; t[f.list] = (t[f.list] ?? 0) + f.m; } return T; };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const found = inSight(process.argv[2]?.split(',')), T = byDeck(found);
  for (const d of Object.keys(T).sort()) { const {all, ...by} = T[d]; console.log(d, all.toFixed(0), 'm:', Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', '));
    for (const f of found.filter(f => f.deck === d).sort((a, b) => b.m - a.m).slice(0, 8)) console.log('   ', f.m.toFixed(1), f.list, f.id, `at ${f.x.toFixed(1)},${f.y.toFixed(1)}`, 'lowest', f.low.toFixed(2)); }
}
