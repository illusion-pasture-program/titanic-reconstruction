// What of the ship's networks lies open in the working passage on E, port. No course is
// typed here: every line is that of its run in crew/runs, cut off at the walls and at the
// plating overhead. Where two of them met in the passage, or one lay in a beam or before a
// door, the run itself was moved, in crew/tools/runs-links.mjs.
import {deckZ} from '../plan.mjs';
import {lineOf, listOf} from '../networks.mjs';

// The drawn stretch of the passage; what goes on past it: passage-onward.mjs.
export const X0 = 156.6, X1 = 204.83;

// The part of a run inside: [{id, of, d, group, line: [ship], path: [[x, y, up from E]]}].
// `box`: {x: [a, b], y: x => [inner, outer], up: [lo, hi]}
export function cut(id, {x: [a, b], y, up: [lo, hi]}) {
  const {line} = lineOf(id), E = x => deckZ('E', x), out = []; let on = null;
  const inside = p => { if (p[0] < a || p[0] > b) return false; const [i, o] = y(p[0]), h = p[2] - E(p[0]); return p[1] > i && p[1] < o && h > lo && h < hi; };
  const at = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
  const edge = (p, q, s, t) => { const was = inside(at(p, q, s)); for (let i = 0; i < 20; i++) { const m = (s + t) / 2; if (inside(at(p, q, m)) === was) s = m; else t = m; } return at(p, q, was ? s : t); };
  const put = p => { const l = on.at(-1); if (!l || Math.hypot(...l.map((v, k) => v - p[k])) > 1e-4) on.push(p); };
  for (let i = 1; i < line.length; i++) {
    const p = line[i - 1], q = line[i], n = Math.max(1, Math.ceil(Math.hypot(...p.map((v, k) => q[k] - v)) / .02)); let was = inside(p); if (was && !on) { on = []; put(p); }
    for (let k = 1; k <= n; k++) { const now = inside(at(p, q, k / n)); if (now !== was) { const e = edge(p, q, (k - 1) / n, k / n); if (now) { on = []; put(e); } else { put(e); out.push(on); on = null; } } was = now; }
    if (on) put(q);
  }
  if (on) out.push(on);
  return out.filter(l => l.length > 1).map(l => ({line: l, path: l.map(p => [p[0], p[1], p[2] - E(p[0])])}));
}

// Which runs are looked for, by the way they are drawn.
const WANTED = [
  ['mains', 'plumbing-fresh', /^(fresh|salt)\/(cold|hot)\/m1$/],
  ['branches', 'plumbing-fresh', /^(fresh|salt)\/(cold|hot)\/(soil|wash)-/],
  ['steam', 'plumbing-fresh', /^steam\/pool-coil$/], ['steam', 'electrical', /^steam\/emergency(-riser-5)?$/],
  ['waste', 'plumbing-waste', /^waste\/D\./],
  ['cables', 'electrical', /^el\/(feeder|em)\/cable\//], ['cables', 'bridge', /^signal\/stokehold\/[56]$/],
  ['tray', 'electrical', /^el\/feeder\/cable-in-tray\/(.*-p|stoke-fans-\d)$/],
  ['hydrant', 'plumbing-fresh', /^salt\/hydrant\/passage\/drop$/],
];
export function overhead(box, more = []) {
  const [a, b] = box.x, out = [];
  for (const [group, list, re] of [...WANTED, ...more]) for (const e of listOf(list).values()) {
    if (!e.path || !re.test(e.id) || !e.path.some((p, i) => i && Math.max(p[0], e.path[i - 1][0]) > a && Math.min(p[0], e.path[i - 1][0]) < b)) continue;
    const {sec} = lineOf(e.id), hot = /\/hot\//.test(e.id) || e.sys === 'steam';
    cut(e.id, box).forEach((c, i) => out.push({id: `${group}/${e.id}${i ? '/' + i : ''}`, of: e.id, group, d: sec.d ?? sec.h, pair: !sec.d /* lead and return side by side */, lag: hot && sec.d > .05, ...c}));
  }
  return out;
}
// In the tray lead and return lie side by side; where a cable leaves it they are bound into
// one, twice as thick. That begins in the tray, a little before the turn: begun at the turn
// itself, it showed a blunt round face beside the tray.
const inTray = id => /^el\/feeder\/cable\//.test(id) ? listOf('electrical').get(id.replace('/cable/', '/cable-in-tray/')) : null;
export const trayOf = runs => [...new Set(runs.map(r => inTray(r.of)?.id).filter(Boolean))];
export function leaving(r) {
  const t = inTray(r.of); if (!t?.path) return r.line;
  const L = lineOf(t.id).line, p = L.at(-1), apart = q => Math.hypot(...p.map((v, k) => v - q[k])), back = apart(r.line[0]) > .01, line = back ? [...r.line].reverse() : r.line; if (apart(line[0]) > .01) return r.line;
  // Back round the turn and .12 along the tray; its foot lies on the floor of the tray, as theirs.
  const tail = []; for (let i = L.length - 2; i >= 0; i--) { const a = L[i + 1], b = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), on = tail.length && l > .15; tail.push((on ? a.map((v, k) => v + (b[k] - v) * .12 / l) : b).map((v, k) => k === 2 ? v + r.d / 4 : v)); if (on) break; }
  const out = [...tail.reverse(), ...line];
  return back ? out.reverse() : out;
}
// Which end of that line begins in the tray: there the binding is worked off to the two leads.
export const tipOf = (r, line) => line[0] !== r.line[0] ? 0 : line.at(-1) !== r.line.at(-1) ? -1 : null;
// Everything the boxed casing holds: wires, telemotor pipes, telephones, lights forward.
export const cased = () => [...listOf('bridge').values()].filter(e => e.path && /^signal\/(telegraph|telemotor-pipe|phone|submarine|helm-indicator|stokehold\/main)|^el\/masthead-light/.test(e.id) && e.path.some((p, i) => i && Math.abs(p[0] - e.path[i - 1][0]) > 4 && Math.max(p[0], e.path[i - 1][0]) > 157 && Math.min(p[0], e.path[i - 1][0]) < 204 && p[1] > 3 && p[1] < 3.9 && Math.abs(p[2] - deckZ('E', p[0]) - 2.05) < .12)).map(e => e.id);
