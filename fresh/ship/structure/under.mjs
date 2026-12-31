// What hangs under the decks and at the side besides beams, girders and knees: the plates of the
// coal shoots, the short bars between beams aft, the knee at the end of the entrance's girder,
// and the groups of rivets in the beams there. The list takes them from here (list.mjs), and
// the rooms draw the same bodies: show(g, item).
//
// Read on RMG 20508, Olympic, by its camera (+-.05):
//   laps of the deck plating   heads at y .76 and 2.245 from the middle line, .075 apart; the list
//                              has its landings at .77 and 2.32. RMG 20507: 8.50, the list 8.46.
//                              From below the strakes at the middle line and beyond 2.2 stand
//                              proud, the one between lies over them: flats.mjs, `raised`.
//   three bars                 they run fore and aft from beam to beam, not aslant as they look
//                              in the picture: both ends lie at the same y within .06.
import {slab} from './flats.mjs';
import {half} from '../sheets.mjs';
import {deckZ, plan, THIRD_ENTRANCE} from '../plan.mjs';
import {CHANNEL} from '../steel.mjs';
import {PLATE, ANGLE} from '../coaling.mjs';

const SEEN = {status: 'sister', evidence: 'RMG 20508, Olympic, third-class entrance on C'};
// Breadth .05 and .09 by two of them, .055 deep. Starboard of the middle only, where the picture shows them.
export const BARS = {wide: .05, deep: .055, at: [['120A', '119A', -2.04], ['121A', '120A', -.33], ['122A', '121A', -.33]]};
// Three heads side by side low in the web of each beam over the entrance, read at seven beams at
// 2.41 to 2.80 to starboard; port inferred. What they hold is not known.
export const HEADS = {y: [-2.70, 2.70], by: [-.12, 0, .12], up: .080, r: .014};
export const headsOf = x => x > THIRD_ENTRANCE.wall + .1 && x < 23.06 ? HEADS.y.flatMap(y => HEADS.by.map(v => ({y: y + v, up: HEADS.up}))) : [];
// The knee under the end of the girder on the after wall of the entrance, +-.03: a plain plate
// with a straight sloping edge, on a palm. From the palm: reach at the girder and at the toe, drop
// below the girder's web. The seam of the wall behind it is taken for the middle line.
export const END = {out: .27, toe: .095, drop: .20, thick: .0127, palm: [.20, .20]};

// The plates of a shoot on one deck. Two athwart, each on its frame, unless a watertight
// bulkhead stands there; the strip that ties each to the frame; the plate inboard.
const OVER = {F: 'E', G: 'F', orlop: 'G'}, WEB = .18;
export const wallOf = (s, x, d) => plan.bulkheads.some(b => b.d === d && Math.abs(b.a[0] - b.b[0]) < .1 && Math.abs(b.a[0] - x) < .12 && Math.min(b.a[1], b.b[1]) < s.side * s.face(s.z0) && Math.max(b.a[1], b.b[1]) > s.side * s.face(s.z0));
export function shootPlates(q, d) {
  const e = q.side, inn = q.face, out = (x, z) => half(x, z) - WEB, z0 = deckZ(d, q.x), z1 = deckZ(OVER[d], q.x) - .05, low = z1 - CHANNEL.deep, Z = [z0, (z0 + low) / 2, low], x0 = q.a - .006, x1 = q.b - .006, aft = !wallOf(q, q.a, d), fore = !wallOf(q, q.b, d), L = [];
  const base = {what: 'coal shoot plate', deck: d, port: e, thick: PLATE, holes: [], rolled: `plate ${Math.round(PLATE * 1000)} mm`, status: 'inferred', evidence: 'st0279, Titanic; H1550, Olympic; places The Shipbuilder 1911, Plate V'}, id = `coal shoot/${d}/${q.x.toFixed(1)}-${e > 0 ? 'p' : 's'}`;
  const across = (name, x, from, inner, outer) => L.push({...base, id: `${id}/${name}`, x, ring: [...Z.map(z => [inner(z), z]), ...[...Z].reverse().map(z => [outer(z), z])], flip: e < 0, put: (y, z, back) => [from + PLATE * (1 - back), e * y, z]});
  for (const [name, x, there, look] of [['after', x0, aft, -1], ['fore', x1, fore, 1]]) if (there) {
    across(name, look < 0 ? q.a : q.b, look < 0 ? x - PLATE : x, inn, z => out(x, z));
    across(name + ' strip', look < 0 ? q.a : q.b, look < 0 ? x - 2 * PLATE : x + PLATE, z => out(x, z) - .012, z => out(x, z) - .012 + ANGLE);
  }
  // Up between the beams to the deck overhead.
  const a = x0 - (aft ? PLATE : 0), b = fore ? x1 + PLATE : q.b, u = q.a + CHANNEL.flange + .006, v = q.b - .012;
  L.push({...base, id: `${id}/inboard`, x: (a + b) / 2, ring: [[a, z0], [b, z0], [b, low], [v, low], [v, z1], [u, z1], [u, low], [a, low]], flip: e < 0, put: (x, z, back) => [x, e * (inn(z) - PLATE * (1 - back)), z]});
  return L;
}

// All of it, tied to what the list has: M are its beams, frames and girders.
export function underItems(M, tie, shoots) {
  const out = [], beams = M.filter(m => m.what === 'beam'), frames = M.filter(m => /^(web )?frame$/.test(m.what)), head = b => b.path[0][2] + Math.max(...b.section.map(r => r[3])), near = (L, x) => L.filter(m => Math.abs(m.x - x) < .03);
  for (const q of shoots) for (const d of q.down) {
    const L = shootPlates(q, d).map(m => ({...m, to: []})), inb = L.at(-1); out.push(...L);
    for (const m of L) if (m !== inb) {
      const strip = m.id.endsWith('strip'), f = near(frames, m.x).find(f => f.path.at(-1)[1] * q.side > 0); if (strip && f) tie(m, f, 'rivets .11 apart');
      if (strip) tie(m, L.find(o => o.id === m.id.replace(' strip', '')), 'riveted'); else tie(m, inb, 'angle inside the corner, flush rivets');
    }
    for (const x of [q.a, q.b]) for (const b of near(beams, x)) if (b.deck === OVER[d]) tie(inb, b, 'riveted');
  }
  const B = beams.filter(b => b.deck === 'B'), of = n => B.find(b => b.id.endsWith('/' + n));
  for (const b of B) { const h = headsOf(b.x); if (h.length) b.heads = h; }
  for (const [a, c, y] of BARS.at) {
    const p = of(a), q = of(c), z = m => head(m) - CHANNEL.thick - BARS.deep / 2, m = {...SEEN, id: `deck bar/B/${a}`, what: 'deck bar', deck: 'B', x: (p.x + q.x) / 2, path: [[p.x + CHANNEL.thick, y, z(p)], [q.x, y, z(q)]], side: [0, 1, 0], section: [[-BARS.wide / 2, -BARS.deep / 2, BARS.wide / 2, BARS.deep / 2]], rolled: 'bar 50 x 55 mm', to: []};
    out.push(m); tie(m, p, 'against the web'); tie(m, q, 'against the back');
  }
  const G = M.find(m => m.id === 'girder/B/pm-0'), x = THIRD_ENTRANCE.wall + .05;
  if (G) for (const m of endKnee(x, G.path[0][1], G.path[0][2] + Math.min(...G.section.map(r => r[1])))) { out.push(m); tie(m, G, 'riveted'); if (out.at(-2)?.what === m.what) tie(m, out.at(-2), 'riveted'); }
  return out;
}
// The body of a listed plate, drawn as it is listed. `move`: where a room draws its steel lower or
// higher than the list; `step`: the longest side of a triangle, for the light is kept at corners.
export function show(g, m, {move = p => p, step = .6} = {}) {
  const {pos, idx} = slab({...m, step, stepY: step}), P = pos.map(move);
  for (const t of idx) {
    const [a, b, c] = t.map(i => P[i]), u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (l < 1e-9) continue;
    const N = n.map(q => q / l), k = N.map(Math.abs).indexOf(Math.max(...N.map(Math.abs))), uv = p => p.filter((_, i) => i !== k); g.tri(...[a, b, c].map(p => g.vertex(p, N, uv(p))));
  }
}
// Its two plates, from the wall at x and the foot of the girder's web at z.
export function endKnee(x, y, z) {
  const t = END.thick, base = {...SEEN, what: 'girder knee', deck: 'B', x, thick: t, holes: [], to: []}, [w, h] = END.palm, id = 'girder knee/B/entrance';
  return [
    {...base, id, ring: [[t, 0], [t, -END.drop], [END.toe, -END.drop], [END.out, 0]], flip: false, rolled: 'plate 1/2 in', put: (u, v, back) => [x + u, y - t / 2 + t * back, z + v]},
    {...base, id: id + '/palm', ring: [[-w / 2, -h], [w / 2, -h], [w / 2, 0], [-w / 2, 0]], flip: false, rolled: 'plate 1/2 in', put: (u, v, back) => [x + t * (1 - back), y + u, z + v]},
  ];
}

// The strakes of a deck that stand proud at x when seen from below: {y0, y1}, and which of their
// edges lie bare, for a lap is there.
const below = new Map();
export function proudStrakes(items, d, x) {
  if (!below.has(d)) {
    below.set(d, items.filter(m => m.what === 'deck plate' && m.deck === d && !m.id.endsWith('/upper')).map(m => { const X = m.ring.map(p => p[0]); return {raised: m.raised, ring: m.ring, x0: Math.min(...X), x1: Math.max(...X)}; }));
  }
  const at = below.get(d).filter(m => m.x0 < x && m.x1 > x).map(m => {
    const Y = m.ring.flatMap((p, i) => { const q = m.ring[(i + 1) % m.ring.length]; return p[0] > x !== q[0] > x ? [p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])] : []; }); return {raised: m.raised, y0: Math.min(...Y), y1: Math.max(...Y)};
  }), over = at.filter(m => m.raised);
  return at.filter(m => !m.raised).map(m => ({...m, edges: [m.y0, m.y1].filter(y => over.some(o => y > o.y0 - .01 && y < o.y1 + .01))}));
}
