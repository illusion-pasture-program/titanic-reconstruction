// What joins a girder to the beams over it: a lug to each crossing and, between two beams, a
// plate that stands on the table up to the deck. And the bracket at its end on a watertight
// bulkhead. Taken into the one list by list.mjs.
//
// Seen on Olympic under E (RMG 20506, H1550) and under B, over C (RMG 20508); `inferred` elsewhere.
// The number of rivets is seen, but not drawn here: rivets are in MISSING.
// The curved knees between beams and frames are in side.mjs.
import {SIZE} from '../bare-kit.mjs';
import {plan} from '../plan.mjs';

// How much of a bay the plate fills; the rest is open, and pipes go through there. .55 in
// RMG 20506, .48 and .52 in RMG 20508.
export const FILL = .55;
// It is riveted to the after beam of the bay and stops short of the next.
export const overPlate = (beam, next) => ({a: beam.x, b: beam.x + FILL * (next.x - beam.x), z0: Math.max(beam.foot, next.foot), z1: Math.min(beam.head, next.head)});

// Where a girder ends on a watertight bulkhead (hull-runs.mjs cuts it there) a curved bracket
// goes down from its web to the stiffener. Seen in H1550, Olympic, and st0279, Titanic, on the
// after side of bulkhead E; this curve is read in H1550 by its camera of 24 December, +-.03:
// metres from the bulkhead and below the foot of the web. Other bulkheads and fore sides
// inferred. Left out where a post stands within its reach, for that carries the end.
export const KNEE = [[1.05, 0], [.80, .02], [.57, .11], [.40, .26], [.24, .45]];
const BELOW = {A: 'B', B: 'C', C: 'D', D: 'E', E: 'F', F: 'G'};
const wallAt = (d, x, y, k) => plan.bulkheads.find(b => b.d === BELOW[d] && Math.abs(b.a[0] - b.b[0]) < .01 && (b.a[0] - x) * k > 0 && (b.a[0] - x) * k < .05 && (b.a[1] - y) * (b.b[1] - y) <= 0);

const SEEN = {E: 'RMG 20506; H1550', B: 'RMG 20508'}, STEP = .05;
const span = (m, k) => [Math.min(...m.section.map(r => r[k])), Math.max(...m.section.map(r => r[k + 2]))];
const zAt = (P, k, v) => { let i = P.findIndex(p => p[k] >= v - 1e-6); i = i < 0 ? P.length - 1 : Math.max(1, i); const [a, b] = [P[i - 1], P[i]], t = Math.min(1, Math.max(0, (v - a[k]) / (b[k] - a[k] || 1))); return a[2] + (b[2] - a[2]) * t; };

export function joints(M, tie) {
  const out = [], beams = {}; for (const m of M) if (m.what === 'beam') (beams[m.deck] ??= []).push(m);
  for (const L of Object.values(beams)) L.sort((a, b) => a.x - b.x);
  for (const g of M) if (g.what === 'girder') {
    const y = g.path[0][1], [a, b] = [g.path[0][0], g.path.at(-1)[0]], [y0, y1] = span(g, 0), top = span(g, 1)[1], own = {deck: g.deck, status: SEEN[g.deck] ? 'sister' : 'inferred', evidence: SEEN[g.deck] ?? `as under E and B:${Object.values(SEEN).join('; ')}`, side: [1, 0, 0]};
    const on = (beams[g.deck] ?? []).filter(m => m.x > a - .02 && m.x < b + .02).flatMap(m => {
      const P = [...m.path].sort((p, q) => p[1] - q[1]); if (P[0][1] > y + y0 || P.at(-1)[1] < y + y1) return [];
      const z = zAt(P, 1, y), [foot, head] = span(m, 1), [u0, u1] = span(m, 0);
      // Where a girder is laid across a step of the deck it does not touch its beams: no joint.
      if (Math.abs(z + foot - zAt(g.path, 0, m.x) - top) > STEP) return [];
      return [{m, x: m.x, foot: z + foot, head: z + head, k: u1 > -u0 ? 1 : -1, reach: Math.max(u1, -u0), web: m.section[0][2] - m.section[0][0], flange: m.section[1][3] - m.section[1][1]}];
    });
    for (const [k, e] of [[-1, a], [1, b]]) {
      const wall = wallAt(g.deck, e, y, k), foot = zAt(g.path, 0, e) + span(g, 1)[0]; if (!wall || b - a < 1.4) continue;
      const X = wall.a[0] - k * .012; if (M.some(m => m.what === 'pillar' && Math.abs(m.path[0][1] - y) < .2 && Math.abs(m.x - X) < 1.15 && Math.max(...m.path.map(p => p[2])) > foot - .1 && Math.min(...m.path.map(p => p[2])) < foot - .5)) continue;
      const own2 = wall.a[0] === 183.794 && k > 0 && g.deck === 'E' ? {status: 'sister', evidence: 'H1550; st0279, Titanic, shows the form'} : {status: 'inferred', evidence: 'as at bulkhead E: H1550, st0279'};
      const ring = [[X, foot - KNEE.at(-1)[1]], [X, foot], ...KNEE.map(([u, v]) => [X - k * u, foot - v])], w = SIZE.plate, knee = {...own, ...own2, id: `girder bracket/${g.id.replace('girder/', '')}/${k > 0 ? 'fore' : 'after'}`, what: 'girder bracket', x: X, thick: w, ring: k > 0 ? ring : ring.reverse(), holes: [], flip: true, put: (u, v, back) => [u, y + w * (.5 - back), v], rolled: `plate ${Math.round(w * 1000)} mm, curved edge`, to: []};
      out.push(knee); tie(knee, g, 'under the web');
    }
    const name = m => `${g.id.replace('girder/', '')}/${m.id.split('/').at(-1)}`, t = SIZE.lug.thick;
    for (const q of on) { // on the back of the web, clear of the flanges
      const lug = {...own, id: `lug/${name(q.m)}`, what: 'lug', x: q.x, path: [[q.x, y + y0, q.foot], [q.x, y + y1, q.foot]], section: [q.k > 0 ? [-t, 0, 0, SIZE.lug.high] : [0, 0, t, SIZE.lug.high]], rolled: `lug ${Math.round(SIZE.lug.high * 1000)} mm high, two rivets`, to: []};
      out.push(lug); tie(lug, q.m, 'two rivets'); tie(lug, g, 'on the table');
    }
    for (const [i, q] of on.entries()) {
      const n = on[i + 1]; if (!n || n.x - q.x > 1.05 || Math.abs(n.foot - q.foot) > STEP) continue;
      const p = overPlate(q, n), w = SIZE.plate, r = SIZE.hole / 2, h = p.z1 - p.z0, c = .003;
      // Cut round the flanges of the beam, or round the lug where that is on this side.
      const x0 = q.x + (q.k > 0 ? q.web : 0), ring = q.k > 0
        ? [[x0, p.z0 + q.flange + c], [q.x + q.reach + c, p.z0 + q.flange + c], [q.x + q.reach + c, p.z0], [p.b, p.z0], [p.b, p.z1], [q.x + q.reach + c, p.z1], [q.x + q.reach + c, p.z1 - q.flange - c], [x0, p.z1 - q.flange - c]]
        : [[x0, q.foot + SIZE.lug.high + c], [x0 + t + c, q.foot + SIZE.lug.high + c], [x0 + t + c, p.z0], [p.b, p.z0], [p.b, p.z1], [x0, p.z1]];
      const holes = [.28, .72].map(s => [p.a + (p.b - p.a) * s, p.z0 + h * .62]).map(([x, z]) => Array.from({length: 14}, (_, j) => [x + r * Math.cos(j / 7 * Math.PI), z + r * Math.sin(j / 7 * Math.PI)]));
      const plate = {...own, id: `plate over girder/${name(q.m)}`, what: 'plate over girder', x: q.x, thick: w, ring, holes, flip: true, put: (u, v, back) => [u, y + w * (.5 - back), v], rolled: `plate ${Math.round(w * 1000)} mm, two holes of ${Math.round(SIZE.hole * 1000)}`, to: []};
      out.push(plate); tie(plate, q.m, 'at its after edge'); tie(plate, g, 'stands on the table');
    }
  }
  return out;
}
