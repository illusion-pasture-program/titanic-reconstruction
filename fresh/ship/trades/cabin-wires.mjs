// Switch, bell pushes and heater in every cabin of the first and second class, and the bell
// indicators in their passages. Pages: crew/props/switch-door.md, push-bell.md, heater-cabin.md,
// bell-board.md.
//
// There is no list of places here. Which room has what, and where, is cabin-wires-rule.mjs, which
// takes the places that the trade of each class leaves free. The wires behind are in
// crew/runs/electrical-cabins.json (crew/tools/cabin-wires-runs.mjs); they lie in the hollows of
// the partitions and are not drawn. Where a wall is the ship's side the wire comes down its face in a
// narrow casing, as in Figs 109 and 111 of The Shipbuilder 1911: that is drawn, along the run.
import {listOf} from '../networks.mjs';
import {roomOf} from '../plan.mjs';
import {CASING, casings as cover, drawCasing, split} from '../cable-casing.mjs';
import {place} from '../core.mjs';
import {box, proud} from './lower-kit.mjs';
import {stretchOf, work} from '../systems.mjs';
import {CABINS, bulkhead, fittings} from './cabin-wires-rule.mjs';

const FIGS = 'The Shipbuilder 1911, Figs 107 to 111 and p. 305, Olympic', SECOND = 'RMG 20503 and 20504, Olympic, E 89 and E 90; The Shipbuilder 1911, p. 305';
const runs = () => listOf('electrical-cabins'), BAY = 40;

// The legs of the wires of a room that lie on the face of a lining: [{b, p, q, id}].
export function casings(f) {
  const out = []; for (const e of runs().values()) {
    if (!e.path || !e.seen) continue; const X = f.R.ring.map(p => p[0]), Y = f.R.ring.map(p => p[1]);
    for (let i = 1; i < e.path.length; i++) { const p = e.path[i - 1], q = e.path[i], m = p.map((v, k) => (v + q[k]) / 2); if (Math.abs(m[2] - f.R.floor(m[0]) - 1.2) > 1.6 || m[0] < Math.min(...X) - .1 || m[0] > Math.max(...X) + .1 || m[1] < Math.min(...Y) - .1 || m[1] > Math.max(...Y) + .1) continue;
      for (const b of f.R.edges) if (b.side || bulkhead(f.R, b)) { const o = b.at(0, 0), d = v => (v[0] - o[0]) * b.n[0] + (v[1] - o[1]) * b.n[1], s = v => (v[0] - o[0]) * -b.e[0] + (v[1] - o[1]) * -b.e[1]; if (Math.abs(d(p) - .010) < .004 && Math.abs(d(q) - .010) < .004 && s(m) > 0 && s(m) < b.l) out.push({b, id: e.id, s0: s(p), s1: s(q), z0: p[2] - f.R.floor(p[0]), z1: q[2] - f.R.floor(q[0])}); } }
  }
  return out;
}

export default s => {
  if (!CABINS.size) return;
  s.part({id: 'cabin-electric', name: 'Switches, bells and heaters of the cabins', parent: 'ship', material: 'store/china', evidence: FIGS, status: 'sister', ship: 'Olympic'}, () => {});
  for (const id of CABINS.keys()) {
    // Only what has its wire in the list is hung; `lost` in that list names the rest.
    const all = fittings(id), has = id => runs().has(id), f = {...all, switch: has(`el/switch/${id}`) ? all.switch : null, push: all.push.filter((p, i) => has(`signal/bell/push/${id}-${i + 1}`)), heater: has(`el/heater/${id}`) ? all.heater : null};
    const d = roomOf(id).d, first = f.cls === 'first', at = `cabins/${d}/${id}`; if (!f.switch && !f.push.length && !f.heater) continue;
    const strips = casings(f), net = [...new Set(strips.map(c => c.id))];
    s.part({id: `${at}/electric`, name: 'Light switch and bell pushes', parent: 'cabin-electric', region: 'cabins-' + d, material: 'store/china', evidence: first ? FIGS : SECOND, status: 'sister', ship: 'Olympic', ...net.length && {net},
      note: `A switch by the door and a push at each berth are known of the class; their places in this cabin are inferred.${strips.length ? ' The narrow casings on the ship’s side carry the wires.' : ''}`}, g => {
      if (f.switch) g.put('prop/switch-door', ...proud(f.R, f.switch.at), {with: {style: first ? 'nickel' : 'china'}});
      for (const p of f.push) g.put('prop/push-bell', ...proud(f.R, p.at), {with: {style: first ? 'white' : 'dark'}});
      for (const {b, s0, s1, z0, z1} of strips) { g.mat('store/gloss-white'); const up = Math.abs(z1 - z0) > Math.abs(s1 - s0), a = Math.min(s0, s1), c = Math.max(s0, s1), [x, y, z] = b.at((s0 + s1) / 2, 0), t = Math.atan2(b.n[1], b.n[0]);
        g.at(place(x, y, z, t), () => up ? box(g, 0, -.013, Math.min(z0, z1), .018, .013, Math.max(z0, z1), .002) : box(g, 0, -(c - a) / 2 - .013, (z0 + z1) / 2 - .013, .018, (c - a) / 2 + .013, (z0 + z1) / 2 + .013, .002)); }
    });
    if (f.heater) s.part({id: `${at}/heater`, name: 'Electric heater', parent: 'cabin-electric', region: 'cabins-' + d, material: 'store/nickel-plate', evidence: 'The Shipbuilder 1911, p. 298 and Fig. 128', status: 'sister', ship: 'Olympic', note: 'One in each first-class cabin is known, its place here inferred.'}, g => g.put('prop/heater-cabin', ...proud(f.R, f.heater.at), {with: {wide: f.heater.wide}}));
  }
  for (const e of runs().values()) if (/^signal\/bell\/board\//.test(e.id)) s.part({id: `passages/bells/${e.id.split('/').at(-1)}`, name: 'Bell indicator of the cabins', parent: 'cabin-electric', region: 'cabins-' + e.deck, material: 'store/mahogany', evidence: 'Sale list of Olympic, 1935: bell indicators in the passages of A to G', status: 'sister', ship: 'Olympic', note: `For ${e.windows} pushes in ${e.rooms.length} cabins. Section, place and pattern inferred.`},
    g => g.put('prop/bell-board', ...e.at, e.turn, {with: {cols: e.cols ?? 6, rows: Math.max(2, Math.ceil(e.windows / (e.cols ?? 6)))}}));
  // Where the cables cross a passage or go along it they hang free under the beams (`open`, metres along the run).
  // In a finished place they lie in a painted casing instead: cable-casing.mjs.
  const decks = new Map(), free = freeOf(runs()), {bare, cased} = split(free), boxes = new Map();
  for (const {id, line, two, r, d} of bare) {
      // A part of the ship may not run her whole length (rules.mjs): cut where a stretch of BAY metres ends, and drawn on in the next part from the same point.
      let bay = Math.floor(line[0][0] / BAY), piece = [line[0]]; const give = () => { const k = `${d}/${bay}`; if (piece.length > 1) (decks.get(k) ?? decks.set(k, []).get(k)).push({id, line: piece, r, two}); };
      for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i]; for (let to = Math.floor(q[0] / BAY); bay !== to;) { const up = to > bay, x = (up ? bay + 1 : bay) * BAY, t = (x - p[0]) / (q[0] - p[0]), c = p.map((v, k) => v + (q[k] - v) * t); if (Math.hypot(...c.map((v, k) => v - piece.at(-1)[k])) > 1e-4) piece.push(c); give(); piece = [c]; bay += up ? 1 : -1; } if (Math.hypot(...q.map((v, k) => v - piece.at(-1)[k])) > 1e-4) piece.push(q); } give(); }
  for (const b of cover(cased)) { const k = `${b.d}/${Math.floor(b.o[0] / BAY)}`; (boxes.get(k) ?? boxes.set(k, []).get(k)).push(b); }
  for (const [k, list] of boxes) s.part({...CASING, id: `passages/cabin-casings/${k}`, name: 'Casings of the cables of the cabins', parent: 'cabin-electric', region: 'cabins-' + k.split('/')[0], net: [...new Set(list.flatMap(b => b.ids))]}, g => { for (const b of list) drawCasing(g, b); });
  for (const [k, list] of decks) { const [d] = k.split('/'); s.part({id: `passages/cabin-wires/${k}`, name: 'Cables of the cabins', parent: 'cabin-electric', region: 'cabins-' + d, material: 'store/iron-japanned', net: [...new Set(list.map(q => q.id))], evidence: 'The Shipbuilder 1911, p. 304: cables along the passages', status: 'inferred', note: 'That cables lie under the beams of the passages is known; these ways are inferred.'}, g => {
    for (const {line, r, two} of list) for (const u of two ? [-r, r] : [0]) g.tube(line.map(p => [p[0], p[1], p[2] + u]), r, 5);
  }); }
};
// Every stretch that hangs free: [{id, line, size, r, two}].
export function freeOf(list) { const out = [];
  for (const e of list.values()) if (e.path && e.open) { const w = work(e), two = Array.isArray(e.size), r = (two ? e.size[1] : e.size) / 2, long = work(e).length, whole = [];
    // `open` breaks at every corner from one lane to the next, and stops at the face of a wall: short breaks are drawn through.
    for (const [a, b] of e.open) { const last = whole.at(-1); if (last && a - last[1] < .5) last[1] = b; else whole.push([a, b]); }
    // Straight on, as it stands there: past the face the run soon turns along the wall, inside it.
    const on = (p, q) => { const l = Math.hypot(...p.map((v, k) => v - q[k])) || 1; return p.map((v, k) => v + (v - q[k]) / l * .035); };
    for (const [a, b] of whole) { const line = [...stretchOf(w, a, b).line]; if (a > .01) line.unshift(on(line[0], line[1])); if (b < long - .01) line.push(on(line.at(-1), line.at(-2))); out.push({id: e.id, line, size: e.size, r, two}); } }
  return out;
}

export const views = {};
