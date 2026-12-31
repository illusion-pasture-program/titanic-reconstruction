// The fire service in sight: hydrants, their hoses and boxes, the pipes where they show, and the
// extinguishers and buckets. Nothing is placed here: crew/tools/fire-gear-runs.mjs finds the places
// and lays the pipes, and writes crew/runs/fire-gear.json and the entries `laid: 'fire'` of
// crew/runs/plumbing-fresh.json. Evidence and measures: crew/props/hydrant-deck.md.
//
//   weather decks   prop/hydrant-deck on its pipe; on A at .60, under the rail, as photographed
//   first, second   prop/hose-box on the wall, valve and hose in it
//   third, crew     valve and hose in the open
//
// Most of the pipes are hidden and stay undrawn, in the hollow of the ship's side and over the ceilings.
// Drawn are those in the open on the weather decks, the last length of each branch, from where it comes
// through the wall of the passage, and the casing over a riser that stands before the plating of a room on B.
import {existsSync, readFileSync} from 'node:fs';
import {deckZ, rooms, roomAt} from '../plan.mjs';
import {RUNS_AT, entries, lineOf, entryOf} from '../networks.mjs';
import {stretchOf} from '../systems.mjs';
import {clip, strap, wallFlange} from '../bare-kit.mjs';
import {FOOT, HOSE, VALVE} from '../props/hose-box.mjs';
import {WATER} from './deck-wood.mjs';
import {AXIS, mouth} from '../props/hydrant-valve.mjs';
import {pictured} from '../../crew/owed.mjs';

const FILE = new URL('fire-gear.json', RUNS_AT), SUNK = WATER.side.deep; // the pipes on A and the poop stand in the waterway at the side
export const {places = [], gear = []} = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {};
export const UP = 1.15, HOSE_UP = FOOT + HOSE[2]; // over the deck: the seat of the valve, the holder of the hose
const NAMES = {boat: 'the boat deck', A: 'A', B: 'B', C: 'C', D: 'D', E: 'E', F: 'F', G: 'G'}, WHITE = 'store/gloss-white';
const WAY = /passage|corridor|companion|alley|landing|lobby|circulation|entrance/i, isWay = r => !r || WAY.test(`${r.name} ${r.purpose}`), photo = new Set(rooms.filter(pictured).map(r => r.id));
const region = p => ['boat', 'A'].includes(p.deck) || p.kind === 'deck' ? 'out-fire-gear' : 'cabins-' + p.deck;

// The end of a branch, in metres along it, from where it enters the passage of its hydrant.
export function shown(p) {
  const w = lineOf(p.pipe), L = w.length, z0 = deckZ(p.deck, p.at[0]); if (p.foot) { for (let t = L; t > 0; t -= .02) if (at(w, t)[2] < z0 + .004) return [t, L]; return [0, L]; }
  // As far as the wall it comes through and a little into it, or the plating of the deck over it.
  // Many turn in the wall itself, so its place is sought to the nearest 5 mm.
  const over = {G: 'F', F: 'E', E: 'D'}[p.deck]; let t = L; for (; t > .05; t -= .005) { const q = at(w, t); if (!isWay(roomAt(p.deck, q[0], q[1]))) { let s = t - .015; if (Math.abs(along(w, t)[2]) > .3) while (s > .02 && t - s < .15 && Math.abs(along(w, s)[2]) > .3) s -= .01; /* one that turns up at the wall: to where it lies level */ return [Math.max(0, s), L]; } if (q[2] > (over ? deckZ(over, q[0]) - .10 : z0 + 2.75)) break; } return [t <= .05 ? 0 : t, L];
}
// The riser of the fire service and the mains from it, in the open in the passages of E: [id, from, to], each end a little way into the wall or the deck.
// So do the branches that leave a main there and go into a wall or the deck. Not drawn: what goes on to the ship's side,
// and all of it aft of x 20.3, where the plan has no walls that would close an end.
const MAINS = ['salt/fire/rise', 'salt/fire/m4', 'salt/fire/m5', 'salt/fire/port'], AFT = 20.3;
const openE = q => q[0] > AFT && q[2] > deckZ('E', q[0]) && q[2] < deckZ('D', q[0]) - .08 && isWay(roomAt('E', q[0], q[1]));
export const mains = () => entries().filter(e => e.path && (MAINS.includes(e.id) || e.id.startsWith('salt/fire/') && [e.from ?? []].flat().some(f => MAINS.includes(f)))).map(e => e.id).flatMap(id => {
  const w = lineOf(id), own = places.find(p => p.pipe === id && p.deck === 'E' && p.kind !== 'deck'), stop = own ? shown(own)[0] : Infinity;
  const into = (t, k) => { let s = t; do s += k * .01; while (Math.abs(s - t) < .15 && s > .02 && s < w.length - .02 && Math.abs(along(w, s)[2]) > .3 && !openE(at(w, s)) && at(w, s)[2] < deckZ('D', at(w, s)[0]) - .08); return Math.max(0, Math.min(w.length, s)); };
  const main = MAINS.includes(id), closed = b => { const q = at(w, Math.min(w.length, b + .05)); return q[2] > deckZ('D', q[0]) - .12 || !!roomAt('E', q[0], q[1]); };
  return where(id, openE).filter(([a, b]) => main || a < .03 && (b >= stop || closed(b))).map(([a, b]) => [a < .03 ? 0 : into(a, -1), Math.min(b > w.length - .03 ? w.length : into(b, 1), stop)]).filter(([a, b]) => b - a > .05).map(o => [id, ...o]);
});
const at = (w, t) => { let i = 1; while (i < w.along.length - 1 && w.along[i] < t) i++; const u = (t - w.along[i - 1]) / (w.along[i] - w.along[i - 1] || 1); return w.line[i - 1].map((v, k) => v + (w.line[i][k] - v) * u); };
// The stretches of a run for which `ok` holds, in metres along it.
export function where(id, ok) { const w = lineOf(id), out = []; let a = null; for (let t = 0; t <= w.length + 1e-6; t += .02) { const now = ok(at(w, Math.min(t, w.length))); if (now && a === null) a = t; if (!now && a !== null) { out.push([a, t]); a = null; } } if (a !== null) out.push([a, w.length]); return out.filter(([a, b]) => b - a > .03); }
// `every`: a ring at least so often. The light is kept in the rings: a pipe with one in its dark box and one under its flange is black between.
const tube = (g, id, [a, b], seg = 10, every = 0) => { const w = lineOf(id), s = stretchOf(w, a, b), l = s.line ?? s; g.tube(every ? l.flatMap((p, i) => { if (!i) return [p]; const q = l[i - 1], n = Math.ceil(Math.hypot(...p.map((v, k) => v - q[k])) / every); return Array.from({length: n}, (_, j) => p.map((v, k) => q[k] + (v - q[k]) * (j + 1) / n)); }) : l, w.sec.d / 2, seg); };
const along = (w, t) => { const p = at(w, Math.max(0, t - .02)), q = at(w, Math.min(w.length, t + .02)), l = Math.hypot(...q.map((v, i) => v - p[i])); return q.map((v, i) => (v - p[i]) / l); };

export default s => {
  if (!places.length || !s.props) return;
  s.part({id: 'fire-gear', name: 'Fire service', parent: 'ship', material: 'store/red-paint', evidence: 'British report 1912: fire service on all decks; Shipbuilder 1911, p. 254; the places: crew/runs/fire-gear.json', status: 'inferred', region: 'cabins-E'}, () => {});
  for (const p of places) {
    const e = entryOf(p.id), w = lineOf(p.pipe), base = {parent: 'fire-gear', evidence: e.evidence, status: e.status, note: e.note, ...(e.status === 'sister' && {ship: 'Olympic'})}, r = w.sec.d / 2, id = `fire-gear/${p.deck}/${p.id.split('/').at(-1)}`, where_ = p.where ? `the ${p.where}` : NAMES[p.deck];
    if (p.kind === 'deck') {
      const [x, y, z] = p.at; s.part({id, name: `Hydrant on ${where_}`, material: 'store/red-paint', region: region(p), ...base, net: [p.id, p.pipe]}, g => g.put('prop/hydrant-deck', x, y, z, p.turn, {lamp: false}));
      // The pipe in the open: over the deck A or B, and under the boat deck.
      const open = p.deck === 'boat' ? where(p.pipe, q => q[2] > deckZ('A', q[0]) - SUNK && q[2] < deckZ('boat', q[0]) - .06) : p.deck === 'A' ? where(p.pipe, q => q[2] > deckZ('A', q[0]) - SUNK) : p.where === 'poop' ? where(p.pipe, q => q[2] > deckZ('B', q[0]) - SUNK) : []; if (!open.length) continue;
      s.part({id: `${id}/pipe`, name: 'Pipe of the hydrant', material: WHITE, region: region(p), ...base, net: [p.pipe], status: p.deck === 'boat' ? 'inferred' : base.status, note: p.deck === 'boat' ? 'Along the plating and under the beams to the hydrant above, after P3616; the join of the two is inferred.' : base.note}, g => {
        g.step = 1; g.mat(WHITE); for (const o of open) tube(g, p.pipe, o, 12);
        const [a] = open[0], foot = at(w, a), side = Math.sign(foot[1]); wallFlange(g, {at: [foot[0], foot[1], deckZ(p.deck === 'boat' ? 'A' : p.deck, foot[0]) - SUNK + .001], d: 2 * r, out: [0, 0, 1]});
        // Clips to the plating on the upright, a strap under the beams on the length across, feet along the bulwark of the poop.
        for (const o of open) for (let t = o[0] + .35; t < o[1] - .08; t += p.where ? 1.8 : 1.1) { const q = at(w, t), d = along(w, t); if (Math.abs(d[2]) > .9) clip(g, {at: q, r, along: d, out: [0, side, 0], reach: Math.min(.085, r + .04)}); else if (Math.abs(d[1]) > .9) strap(g, {at: q, r, up: deckZ('boat', q[0]) - .06}); else clip(g, {at: q, r, along: d, out: [0, 0, -1], reach: q[2] - deckZ('B', q[0]) - .002}); }
      }); continue;
    }
    // Indoors. The prop's x looks out of the wall, its y to the right of who faces it.
    const c = Math.cos(p.turn), n = Math.sin(p.turn), [fx, fy, fz] = p.face, spot = ([x, y, z]) => [fx + x * c - y * n, fy + x * n + y * c, fz + z], box = p.kind === 'box', m = mouth(p.foot), lead = [m[0], VALVE[1] - HOSE[1] + m[1], UP - HOSE_UP + m[2]].map(v => Math.round(v * 1e4) / 1e4);
    s.part({id, name: `Hydrant and hose on ${where_}`, material: 'store/brass-cast', region: region(p), ...base, net: [p.id, p.pipe]}, g => {
      g.put('prop/hydrant-valve', ...spot([0, VALVE[1], UP]), p.turn, {with: {cap: false, foot: p.foot}, lamp: false}); g.put('prop/hose-canvas', ...spot([0, HOSE[1], HOSE_UP]), p.turn, {with: {lead}, lamp: false});
      if (box) g.put('prop/hose-box', ...spot([0, 0, FOOT]), p.turn, {lamp: false});
    });
    const [a, b] = shown(p); if (b - a > .05) s.part({id: `${id}/pipe`, name: 'Pipe of the hydrant', material: WHITE, region: region(p), ...base, net: [p.pipe], status: 'inferred'}, g => {
      g.step = 1; g.mat(WHITE); tube(g, p.pipe, [a, b], 10, .25); const q = at(w, a), d = along(w, a), out = p.foot ? [0, 0, 1] : d; wallFlange(g, {at: p.foot ? [q[0], q[1], fz + .001] : q, d: 2 * r, out});
      for (let t = b - .35; t > a + .1; t -= 1.5) { const v = at(w, t), k = along(w, t); if (Math.abs(k[2]) > .9) clip(g, {at: v, r, along: k, out: [-c, -n, 0], reach: AXIS - .001}); }
    });
  }
  // In parts of some 40 m of the ship each, a long main cut every 24 m: no part may reach from end to end (rules.mjs).
  const ended = new Set(entries().filter(e => e.what === 'cap').map(e => e.id)), bays = new Map(); for (const [id, a, b] of mains()) for (let n = Math.ceil((b - a) / 24), i = 0; i < n; i++) { const o = [id, a + (b - a) * i / n, a + (b - a) * (i + 1) / n], k = Math.floor(at(lineOf(id), (o[1] + o[2]) / 2)[0] / 40); if (!bays.has(k)) bays.set(k, []); bays.get(k).push(o); }
  for (const [k, hung] of bays) s.part({id: `fire-gear/E/mains-${k}`, name: 'Fire mains and their branches under D', parent: 'fire-gear', material: WHITE, region: 'cabins-E', evidence: 'British report 1912: fire service on all decks. Mauretania had two fire mains, for Titanic none is described: the places are inferred', status: 'inferred', net: [...new Set(hung.map(h => h[0]))]}, g => {
    g.step = 1; g.mat(WHITE); for (const [id, a, b] of hung) { const w = lineOf(id), r = w.sec.d / 2; tube(g, id, [a, b], r > .045 ? 12 : 8);
      // Where the list says that a main goes no farther, a blank flange: two plates, the outer one whole.
      if (b > w.length - .03 && ended.has(`salt/end/${id}`)) { const e = at(w, w.length), d = along(w, w.length), to = t => e.map((v, i) => v + d[i] * t); g.tube([to(-.018), to(.018)], .083, 16, {caps: true}); } for (let n = Math.round((b - a) / 2.4), i = 0; i < n; i++) { const t = a + (b - a) * (i + .5) / n, q = at(w, t), d = along(w, t); if (Math.abs(d[2]) < .1) clip(g, {at: q, r, along: d, out: [0, 0, 1], reach: deckZ('D', q[0]) - .10 - q[2]}); } }
  });
  // A riser on B stands before the plating, inside the lining: a narrow casing from deck to deck.
  const cased = [...new Set(places.map(p => p.pipe))].filter(id => /^salt\/fire\/up-(A|boat)-/.test(id)).flatMap(id => where(id, q => q[2] > deckZ('B', q[0]) + .03 && q[2] < deckZ('A', q[0]) - .30 && Math.abs(q[1]) > 13.5 && q[0] > 61 && q[0] < 195.5).filter(([a, b]) => b - a > 1.5).map(o => ({id, o})));
  const list = cased.filter(({id, o}) => { const q = at(lineOf(id), (o[0] + o[1]) / 2), r = roomAt('B', q[0], q[1] - Math.sign(q[1]) * .5); return r && !photo.has(r.id); });
  if (list.length) s.part({id: 'fire-gear/B/casings', name: 'Casings over the risers of the fire service', parent: 'fire-gear', material: 'store/enamel-white', region: 'cabins-B', evidence: 'Shipbuilder 1911, Figs 109 and 111: pipes and wires on the ship’s side in narrow casings', status: 'inferred', note: 'Where each stands is inferred with the pipe in it. None in the rooms known from photographs.', net: list.map(c => c.id)}, g => {
    g.step = 1; g.mat('store/enamel-white'); for (const {id, o} of list) { const w = lineOf(id), q = at(w, (o[0] + o[1]) / 2), k = Math.sign(q[1]), y0 = 13.636, y1 = 13.735; g.box([q[0] - .060, Math.min(k * y0, k * y1), deckZ('B', q[0]) + .03], [q[0] + .060, Math.max(k * y0, k * y1), deckZ('A', q[0]) - .28], {bevel: .003}); }
  });
  for (const q of gear) s.part({id: `fire-gear/${q.deck}/${q.id}`, name: q.kind === 'fire-bucket' ? 'Fire bucket' : 'Fire extinguisher', parent: 'fire-gear', material: q.kind === 'fire-bucket' ? 'store/red-paint' : 'store/green-paint', region: 'cabins-' + q.deck, evidence: q.evidence, status: q.status, ship: 'Olympic', note: q.note}, g => g.put('prop/' + q.kind, q.at[0], q.at[1], q.at[2] + (q.kind === 'fire-bucket' ? 1.5 : 1.3), q.turn, {lamp: false}));
};

// Views for pictures, from the places themselves: one of each kind, seen from 1.7 m.
const look = (p, far = 1.7, up = 1.5) => { const c = Math.cos(p.turn), n = Math.sin(p.turn), z = p.kind === 'deck' ? p.at[2] - (p.deck === 'A' ? .6 : 0) : p.face?.[2] ?? p.at[2], o = p.face ?? p.at, [f, a] = p.kind === 'deck' ? [far, far * .45] : [.62, 1.25] /* a passage is narrow: from along it */; return {eye: [o[0] + c * f - n * a, o[1] + n * f + c * a, z + up], target: [o[0], o[1], z + (p.kind === 'deck' ? (p.deck === 'A' ? .7 : .2) : 1.1)], fov: 50}; };
const first = f => places.find(f);
export const views = Object.fromEntries(Object.entries({
  'fire-a-17a': first(p => p.deck === 'A' && p.side === 'p' && Math.abs(p.at[0] - 114.4) < .5), 'fire-a-45a': first(p => p.deck === 'A' && p.side === 'p' && Math.abs(p.at[0] - 88.5) < .5), 'fire-boat': first(p => p.deck === 'boat' && p.at[0] > 140 && p.side === 'p'), 'fire-poop': first(p => p.where === 'poop'), 'fire-fore': first(p => p.where === 'forecastle'), 'fire-well': first(p => p.where === 'after well' && p.side === 'p'), 'fire-well-fore': first(p => p.where === 'fore well' && p.side === 'p'),
  ...Object.fromEntries(['B-s-12', 'D-s-8', 'D-s-9', 'D-p-9', 'D-s-10', 'E-s-13'].map(n => ['fire-' + n.toLowerCase(), first(p => p.id === 'salt/hydrant/' + n)])), // moved clear of a door or its leaf
  'fire-box-b': first(p => p.kind === 'box' && p.deck === 'B'), 'fire-box-c': first(p => p.kind === 'box' && p.deck === 'C'), 'fire-open-e': first(p => p.kind === 'open' && p.deck === 'E'), 'fire-open-f': first(p => p.kind === 'open' && p.deck === 'F'), 'fire-open-g': first(p => p.kind === 'open' && p.deck === 'G'), 'fire-cone': gear.find(q => q.kind === 'extinguisher-cone'), 'fire-buckets': gear.find(q => q.kind === 'fire-bucket' && q.deck === 'C'),
}).filter(([, p]) => p).map(([k, p]) => [k, {name: `Fire service: ${k.slice(5)}`, group: 'Fire service', ...look(p)}]).concat([['fire-mains', {name: 'Fire service: main in the passage of E', group: 'Fire service', eye: [109, -6.5, deckZ('E', 109) + 1.55], target: [113, -6.9, deckZ('E', 113) + 2.05], fov: 60}]]));
