// What a tap gives has to run off. Finds the taps whose fixture has no waste pipe and lays
// one: down through the deck and square, clear of steel and of other runs, to the nearest
// waste pipe that is wide enough, with its fall. Called by runs-links.mjs.
//
// No source draws these pipes. That a closet, a sink or a boiler of the galleys had one is
// certain, the way is inferred.
import {work, passes, plating} from '../../ship/systems.mjs';
import {deckZ, half} from '../../ship/plan.mjs';
import {field} from './steel-cross.mjs';

const DECKS = ['tankTop', 'lowerOrlop', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'], FALL = .021, LOAD = 10.65; // LOAD: the least height of a discharge, just over the load line
const list = v => v === undefined || v === null || v === '' ? [] : Array.isArray(v) ? v : [v], r3 = p => p.map(v => Math.round(v * 1e3) / 1e3), flat = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const wide = e => typeof e.size === 'number' ? e.size : Array.isArray(e.size) ? Math.max(...e.size) : e.size?.d ?? .05;
// Water that is used up: it goes into the dough or freezes.
const KEPT = [[/dough/, 'The water goes into the dough'], [/\/g-ice$/, 'The water is frozen']];
// The hot presses are cupboards heated by steam; their water is that of the steam, and goes
// back by the drain of the steam pipe.
const DRY = [[/press-[ps]$/, 'Hot press: what condenses goes back by the steam trap']];

export function undrained(net) {
  const taps = net.rows('plumbing-fresh').filter(e => !e.path && e.at && /^fresh\/tap\//.test(e.id)), D = net.raw('plumbing-waste'), named = new Set(D.things.flatMap(t => list(t.from)));
  const starts = [...D.runs.filter(r => r.path).map(r => r.path[0]), ...D.things.filter(t => t.what === 'trap' && t.at).map(t => t.at)];
  return taps.filter(t => !named.has(t.id) && !starts.some(p => Math.abs(p[2] - t.at[2]) < 1.6 && flat(p, t.at) < .6));
}

// A drain that an earlier run laid keeps its place, for pipes of other lists end on it
// (galley-branches). Only one whose fixture has gone elsewhere, or whose main is no more, is
// sought anew.
function kept(net, need, out) {
  const old = id => net.before?.(id), W = 'plumbing-waste', name = t => `waste/tap/${t.id.replace(/^fresh\/tap\//, '')}`, may = new Map(need.map(t => [name(t), t]));
  const holds = (id, t) => { const e = old(id), trap = old(id + '/trap'); return e?.path && trap?.at && flat(trap.at, t.at) < 1.2 && Math.abs(trap.at[2] - t.at[2]) < 1.6 && list(e.to).every(m => may.has(m) || net.row(m)?.path || /^waste\/outlet\/tap\//.test(m) && old(m)); };
  for (let gone = true; gone;) { gone = false; for (const [id, t] of may) if (!holds(id, t)) { may.delete(id); gone = true; } }
  for (const id of may.keys()) for (const k of [...list(old(id).to).filter(m => /^waste\/outlet\/tap\//.test(m)), id, id + '/trap']) { const {asked, through, ...e} = structuredClone({...old(k)}); net.add(W, e); }
  out.kept = may.size; return new Set([...may.values()].map(t => t.id));
}

export function drains(net, {lists}) {
  const out = {laid: 0, kept: 0, none: []}; let need = undrained(net); if (!need.length) return out;
  { const stay = kept(net, need, out); need = need.filter(t => !stay.has(t.id)); if (!need.length) return out; }
  const meets = field(), W = 'plumbing-waste', D = net.raw(W), sizeOf = r => wide(r), mains = D.runs.filter(r => r.path && !/^waste\/vent/.test(r.id) && r.g !== 'overflow' && r.g !== 'vent' && r.g !== 'scupper');
  // Everything that lies in the ship, by square of 2 m, as straight pieces.
  // A duct has its two sides, [half its breadth, half its height, the way of the breadth], and
  // is taken with its bends: the great trunks of the stokeholds lean away under a deck.
  const cells = new Map(), at = v => Math.floor(v / 2), put = (id, path, r, box) => { const m = Math.max(.3, r + .1); for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i]; for (let x = at(Math.min(a[0], b[0]) - m); x <= at(Math.max(a[0], b[0]) + m); x++) for (let y = at(Math.min(a[1], b[1]) - m); y <= at(Math.max(a[1], b[1]) + m); y++) { const k = x * 1000 + y; if (!cells.has(k)) cells.set(k, []); cells.get(k).push({id, a, b, r, box: box?.(i - 1)}); } } };
  for (const l of lists) for (const e of net.rows(l)) if (e.path && !['steel', 'rig'].includes(e.sys)) { const w = Array.isArray(e.size) ? work(e) : null; if (w?.sides?.[0] && !w.bad.length) put(e.id, w.line, wide(e) / 2, i => [e.size[0] / 2, e.size[1] / 2, w.sides[i]]); else put(e.id, e.path, wide(e) / 2); }
  const inBox = ([w, h, side], v, d, r) => { const l = Math.hypot(...d) || 1, along = Math.abs(v.reduce((m, q, k) => m + q * d[k] / l, 0)), u = Math.abs(v.reduce((m, q, k) => m + q * side[k], 0)), n = Math.sqrt(Math.max(0, v.reduce((m, q) => m + q * q, 0) - along * along - u * u)); return u < w + r && n < h + r && along < r + .002; };
  const free = (line, r, skip) => {
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], n = Math.max(1, Math.ceil(Math.hypot(...a.map((v, k) => v - b[k])) / .04));
      for (let j = 0; j <= n; j++) { const p = a.map((v, k) => v + (b[k] - v) * j / n); for (const s of cells.get(at(p[0]) * 1000 + at(p[1])) ?? []) { if (skip.has(s.id)) continue; const d = s.b.map((v, k) => v - s.a[k]), l = d.reduce((m, v) => m + v * v, 0) || 1, t = Math.min(1, Math.max(0, d.reduce((m, v, k) => m + v * (p[k] - s.a[k]), 0) / l)); const v = p.map((q, k) => q - s.a[k] - d[k] * t); if (s.box ? inBox(s.box, v, d, r + .002) : Math.hypot(...v) < r + s.r + .002) return false; } }
    }
    return true;
  };
  for (const t of need) {
    const kept = [...KEPT, ...DRY].find(([re]) => re.test(t.id)); if (kept) { t.drain = kept[1]; continue; }
    const soil = /\/wc-\d+$/.test(t.id), d = soil ? .114 : .061, bend = soil ? .114 : .092, deck = DECKS.reduce((m, k) => { const z = deckZ(k, t.at[0]); return z < t.at[2] && z > deckZ(m, t.at[0]) ? k : m; }, 'tankTop'), z0 = deckZ(deck, t.at[0]), tries = [];
    // The trap stands under the fixture: beside the tap, inboard, no nearer to the side than .35.
    const lim = half(t.at[0], z0) - .35, S = [t.at[0], Math.max(-lim, Math.min(lim, t.at[1])), z0 + .02], spots = [0, .15, -.15, .3, -.3, .45, -.45].map(x => [S[0] + x, S[1], S[2]]);
    for (const m of mains) {
      if (sizeOf(m) < d - .001) continue; const P = m.path;
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], l = Math.hypot(...a.map((v, k) => v - b[k])), n = Math.max(1, Math.ceil(l / .2));
        // Every .2 m, and where a pipe straight from the fixture meets it.
        const T = Array.from({length: n + 1}, (_, k) => k / n); for (const c of [0, 1]) if (Math.abs(b[c] - a[c]) > .3) for (const s of c ? [S] : spots) { const u = (s[c] - a[c]) / (b[c] - a[c]); if (u > 0 && u < 1) T.push(u); }
        for (const u of T) { const k = u * n, q = a.map((v, c) => v + (b[c] - v) * u), f = Math.abs(q[0] - S[0]) + Math.abs(q[1] - S[1]); if (f > 9 || q[2] > z0 - .11 - d / 2 - f * FALL /* close under the plate, which lies .10 under the floor */ || q[2] < z0 - 2.4 || l > .5 && (k === 0 || k === n)) continue; tries.push([f + .4 * (z0 - q[2]), q, m]); }
      }
    }
    tries.sort((p, q) => p[0] - q[0]); let best = null;
    for (const [, q, m] of tries.slice(0, 500)) {
      for (const s of spots) {
        for (const turn of [0, 1]) for (const lift of [0, .1, .2, .35, .5]) {
          const c = turn ? [s[0], q[1]] : [q[0], s[1]], f1 = flat(s, c), f2 = flat(c, q), z2 = q[2] + lift + f2 * FALL, z1 = z2 + f1 * FALL; if (z1 > z0 - .11 - d / 2) continue; if (f1 > .001 && f1 < 2.1 * bend || f2 > .001 && f2 < 2.1 * bend || lift && lift < 2.1 * bend - .001 && lift < .19) continue;
          const path = r3([]) && [s, [s[0], s[1], z1], [c[0], c[1], z2], [q[0], q[1], q[2] + lift], q].map(r3).filter((p, i, A) => !i || Math.hypot(...p.map((v, k) => v - A[i - 1][k])) > .003); if (path.length < 3) continue;
          const e = {id: `waste/tap/${t.id.replace(/^fresh\/tap\//, '')}`, sys: 'waste', path, bend, size: d, fall: .02}, w = work(e); if (w.bad.length || meets(e, w).length) continue; if (passes(w).some(c => !/^deck/.test(c.name ?? c.what ?? ''))) continue;
          if (!free(w.line, d / 2, new Set([m.id]))) continue; best = {e, m}; break;
        }
        if (best) break;
      }
      if (best) break;
    }
    // No pipe within reach: out through the ship's side by itself, as the other discharges go.
    if (!best) for (const s of spots) {
      for (const way of S[1] < 0 ? [-1, 1] : [1, -1]) for (const down of [.3, .22, .15, .36, .42, .5, .6, .7, .85, 1, 1.2]) {
        const z1 = z0 - down, side = half(s[0], z1), l = side - way * s[1], z2 = z1 - l * FALL; if (z2 < LOAD || l < 2.1 * bend) continue; const y = way * (plating(s[0], z2) + .03), path = [s, [s[0], s[1], z1], [s[0], y, z2]].map(r3), id = t.id.replace(/^fresh\/tap\//, '');
        const e = {id: `waste/tap/${id}`, sys: 'waste', path, bend, size: d, fall: .02, outlet: true, to: `waste/outlet/tap/${id}`}, w = work(e); if (w.bad.length || meets(e, w).length || passes(w).some(c => !/^(deck|shell|side)/.test(c.name ?? c.what ?? '')) || !free(w.line, d / 2, new Set())) continue; best = {e, m: {id: e.to}, out: path.at(-1)}; break;
      }
      if (best) break;
    }
    if (best?.out) net.add(W, {id: best.m.id, sys: 'waste', what: 'outlet', at: best.out, from: [best.e.id], fails: [], bore: soil ? .102 : .051, kind: 'storm valve with spindle to the deck above', status: 'inferred', evidence: 'No waste pipe within reach', laid: 'links'});
    if (!best) { out.none.push(t.id); continue; }
    const {e, m} = best, id = e.id, trap = `${id}/trap`; net.add(W, {id, sys: 'waste', what: 'branch', from: [trap], to: m.id, path: e.path, bend: e.bend, size: d, bore: soil ? .102 : .051, flange: soil ? .178 : .1, fall: .02, hold: {by: soil ? 'hanger' : 'clip', every: soil ? 2 : 1.5, dir: [0, 0, 1], reach: .7}, fails: ['cut'], status: 'inferred', evidence: 'The fixture stands on the plan or in the list of the galleys; no source gives the way of its waste', laid: 'links'});
    net.add(W, {id: trap, sys: 'waste', what: soil ? 'closet' : 'fixture', at: e.path[0], from: [t.id], joints: {drain: e.path[0], tap: t.at}, fails: [], status: 'inferred', evidence: 'Follows from the tap', note: 'Trap under the fixture', laid: 'links'});
    put(id, e.path, d / 2); mains.push({id, path: e.path, size: d}); out.laid++;
  }
  return out;
}
