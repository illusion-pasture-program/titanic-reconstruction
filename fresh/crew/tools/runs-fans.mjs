// The cable from its board to the motor of every fan that has none. Called by runs-links.mjs.
//
// Shipbuilder 1911: the Sirocco fans were driven by electric motors, each stokehold fan by
// its own. The boards for them are in the list of the lights and power; the way from board
// to motor is in no source. It is laid as cables go everywhere here: along the ship under
// the beams, athwart through the bay over the girders, and upright beside the shaft.
import {plan, deckZ} from '../../ship/plan.mjs';
import {athwart, steelUnder} from '../../ship/lay.mjs';
import {surface} from '../../ship/topside.mjs';
import {items} from '../../ship/structure/list.mjs';

const D = .024, SIDE = .42, list = v => v == null ? [] : Array.isArray(v) ? v : [v];
const far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + .3 * Math.abs(a[2] - b[2]);

// The deck a thing stands on.
const DECKS = ['orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'], storey = p => DECKS.filter(d => deckZ(d, p[0], p[1]) <= p[2] + .05).at(-1);

// Every piece of every other run as a box, half its size to each side.
let boxes = null;
const solids = all => boxes ??= all.filter(e => e.path && !['steel', 'rig', 'coal', 'door'].includes(e.sys) && !e.inside && e.laid !== 'links').flatMap(e => {
  const s = e.size?.d ?? e.size, [w, h] = Array.isArray(s) ? [s[0] / 2, s[1] / 2] : [(s ?? .05) / 2, (s ?? .05) / 2], out = [];
  for (let i = 1; i < e.path.length; i++) { const a = e.path[i - 1], b = e.path[i], up = Math.abs(a[2] - b[2]) > Math.hypot(a[0] - b[0], a[1] - b[1]), r = up ? [Math.max(w, h), Math.max(w, h), 0] : [Math.abs(a[1] - b[1]) > Math.abs(a[0] - b[0]) ? w : 0, Math.abs(a[1] - b[1]) > Math.abs(a[0] - b[0]) ? 0 : w, h]; if (r.some(v => !Number.isFinite(v))) continue; out.push([a.map((v, k) => Math.min(v, b[k]) - r[k]), a.map((v, k) => Math.max(v, b[k]) + r[k])]); }
  return out;
});

// A cable that an earlier run laid (`before`) keeps its way as long as board and fan stand where
// it begins and ends; so a second run changes nothing.
export function fanCables({names, rows, joint, run, before = () => null}) {
  const same = (p, q) => p && q && Math.hypot(...p.map((v, k) => v - q[k])) < .02;
  const all = names.flatMap(l => rows(l)), fed = new Set(all.filter(e => e.sys === 'el' && e.laid !== 'links' && e.path).flatMap(e => list(e.to))), none = [], count = new Map(), drops = new Map(); let laid = 0;
  const boards = all.filter(e => e.what === 'box' && /^el\/box\/(roof-fans|fans-boat|fans-A|stoke-fans)/.test(e.id));
  for (const f of all.filter(e => e.what === 'fan' && e.at && !e.path)) {
    const name = 'el/fan/cable/' + f.id.split('/').slice(2).join('-'), other = list(f.needs).filter(n => !n.startsWith('el/fan/cable/'));
    // Of a pair each fan has its own cable: `to` names /p and /s (the stokehold fans, cabin-wires-fans.mjs).
    if (fed.has(f.id) || f.mirror && ['/p', '/s'].every(m => fed.has(f.id + m)) || other.some(n => /^el\//.test(n))) continue;
    // A fan that stands between decks is fed on its own deck, from the nearest box there, and its
    // cable comes down to the motor from under the deck above; only the others stand on the roof.
    const stoke = /stoke-(\d)/.exec(f.id), room = !stoke && f.at[2] < surface(f.at[0], f.at[1]) - 1.5 ? storey(f.at) : null, B = (room ? all.filter(b => b.what === 'box' && /^el\/box\//.test(b.id) && b.laid !== 'winches' /* the switches of the cranes and winches feed nothing else */ && b.at && storey(b.at) === room) : boards.filter(b => stoke ? b.id === 'el/box/stoke-fans-' + stoke[1] : !/stoke/.test(b.id))).sort((a, b) => far(a.at, f.at) - far(b.at, f.at))[0];
    if (!B || !stoke && far(B.at, f.at) > 45) { none.push(f.id); continue; }
    const deck = stoke ? 'F' : room ? DECKS[DECKS.indexOf(room) + 1] : 'boat', S = steelUnder(deck), o = B.joints?.out ?? B.at, twin = f.mirror, side = twin ? Math.sign(f.at[1]) : Math.sign(o[1] - f.at[1]) || 1;
    for (const [mark, m] of twin ? [['/p', 1], ['/s', -1]] : [['', 1]]) {
      // The cables of one board lie beside each other, a hand's breadth apart.
      const n = count.get(B.id) ?? 0; count.set(B.id, n + 1);
      // Down through the deck clear of beams and girders: beside the board if it hangs over one.
      const place = []; for (let k = 0; k < 9; k++) for (const x of [0, .16, -.16, .24, -.24, .32, -.32]) place.push([x, (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .06]);
      const used = drops.get(B.id) ?? drops.set(B.id, []).get(B.id), free = ([x, v]) => !used.some(q => Math.hypot(q[0] - x, q[1] - v) < .05) && !S.beams.some(b => o[0] + x + D / 2 + .03 > b.aft && o[0] + x - D / 2 - .03 < b.fore && o[1] + v > b.y0 && o[1] + v < b.y1) && !S.girders.some(g => o[0] > g.a && o[0] < g.b && Math.abs(o[1] + v - g.y) < g.half + D / 2 + .012);
      const go = place.filter(free).sort((p, q) => Math.abs(p[0]) + Math.abs(p[1]) - Math.abs(q[0]) - Math.abs(q[1]))[0] ?? [0, (n % 2 ? 1 : -1) * Math.ceil(n / 2) * .06]; used.push(go);
      const y = m * (f.at[1] + side * (room ? .35 : SIDE)), a = [o[0] + go[0], o[1] + go[1], o[2]], up = stoke || room ? f.at[2] : Math.max(surface(f.at[0], y) + .25, f.at[2]);
      // As high as all the beams allow that it passes, as far as the lane where it turns.
      const below = (...X) => Math.min(deckZ(deck, a[0]) - .3, ...S.beams.filter(b => b.x > Math.min(a[0], ...X) - 1.2 && b.x < Math.max(a[0], ...X) + 1.2 && a[1] > b.y0 && a[1] < b.y1).map(b => b.foot)) - D / 2 - .012; let z = below(f.at[0]);
      // Athwart in the bay of the fan, or, where a trunk opens the deck there, in the next bay
      // before or behind the opening, on the side of the board; then along to the motor over the deck.
      const holes = items().filter(t => t.what === 'trunk carling' && t.deck === deck && t.path[0][1] > Math.min(a[1], y) - .05 && t.path[0][1] < Math.max(a[1], y) + .05); let lane = f.at[0]; const back = Math.sign(a[0] - f.at[0]) || 1;
      for (let k = 0; k < 4; k++) { const t = holes.find(t => lane > t.path[0][0] - .02 && lane < t.path[1][0] + .02); if (!t) break; lane = back > 0 ? t.path[1][0] + .45 : t.path[0][0] - .45; }
      // Nothing holds a cable across the open casing of the boilers, where the ladders go up:
      // it passes before or behind that, and comes back under the deck on the other side.
      const open = plan.cuts.filter(c => c.deck === deck && Math.min(a[1], y) < c.lo && Math.max(a[1], y) > c.hi), wellAt = x => open.find(c => x > c.a - .2 && x < c.b + .2), well = wellAt(lane);
      if (well) lane = [well.a - .35, well.b + .35].sort((p, q) => Math.abs(p - a[0]) + Math.abs(p - f.at[0]) - Math.abs(q - a[0]) - Math.abs(q - f.at[0]))[0];
      // Not through a shaft, a flue or a riser either: the nearest lane that is free of them.
      { const zs = z - .2, ze = z + .36, meets = (L, [p, q]) => L.some(s => [0, 1, 2].every(k => Math.max(p[k], q[k]) > s[0][k] - .02 && Math.min(p[k], q[k]) < s[1][k] + .02)), S2 = solids(all).filter(s => s[1][2] > zs && s[0][2] < ze && s.id !== B.id);
        const bad = x => meets(S2, [[x, a[1], z], [x, y, ze - .1]]) + meets(S2, [[a[0], a[1], z], [x, a[1], z]]) + 9 * (holes.some(t => x > t.path[0][0] - .02 && x < t.path[1][0] + .02) || !!wellAt(x)), first = lane; let best = bad(lane);
        for (let k = 1; best && k <= 40; k++) for (const s of [back, -back]) { const x = first + s * k * .08, b = bad(x); if (b < best) { best = b; lane = x; } } }
      z = below(f.at[0], lane);
      const over = athwart({deck, d: D, x: lane, from: a[1], to: y, fall: 0}), X0 = over.path?.[0][0] ?? lane, by = S.beams.find(b => X0 + D / 2 + .03 > b.aft && X0 - D / 2 - .03 < b.fore && b.y1 > Math.min(a[1], y) - .05 && b.y0 < Math.max(a[1], y) + .05), X = !by ? X0 : X0 < (by.aft + by.fore) / 2 ? by.aft - .17 : by.fore + .17 /* room for its bend */, h0 = over.path?.[0][2] ?? z, h = !stoke && !room && Math.abs(h0 - z) < .15 ? z : h0 /* too little for two bends: level */, end = [lane === f.at[0] ? X : f.at[0], y, up];
      // On the other side: under the beams there, and up beside the one the fan stands over.
      const low = Math.min(z, ...S.beams.filter(b => b.x > Math.min(X, f.at[0]) - 1 && b.x < Math.max(X, f.at[0]) + 1 && y > b.y0 && y < b.y1).map(b => b.foot - D / 2 - .012));
      const at = S.beams.find(b => f.at[0] + D / 2 + .03 > b.aft && f.at[0] - D / 2 - .03 < b.fore && y > b.y0 - .05 && y < b.y1 + .05), U = !at ? f.at[0] : f.at[0] < (at.aft + at.fore) / 2 ? at.aft - .06 : at.fore + .06;
      const goal = well ? [U, y, up] : end, old = before(name + mark), keep = same(old?.path?.[0], o) && (same(old.path.at(-1), goal) || same(old.path.at(-1), [f.at[0], y, up]));
      run('electrical', name + mark, 'el', 'cable', keep ? structuredClone(old.path) : [o, a, [a[0], a[1], z], [X, a[1], z], [X, a[1], h], [X, y, h], ...(well ? [[X, y, low], [U, y, low], [U, y, up]] : [[X, y, up], end])], D, {bend: keep ? structuredClone(old.bend) : .072, from: [B.id], to: [f.id + mark], hold: {by: 'cleat', every: .45, dir: [0, 0, 1], reach: .4}, evidence: 'Shipbuilder 1911: Sirocco fans with electric motors; the way of the cable from board to motor inferred', note: 'Lead and return together.'}); laid++;
      if (m > 0) joint(f.id, 'el', keep ? [...old.path.at(-1)] : goal);
    }
    f.needs = [...other, name + (twin ? '/{side}' : '')];
  }
  return {laid, none};
}
