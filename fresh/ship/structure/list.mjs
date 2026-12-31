// Her steel as one list: what crew/tools/export-steel.mjs writes out, and what the drawn
// ship has to agree with (tests/fresh-structure.test.js).
//
//   items()      every plate and member, with what each is riveted to in `to`
//   solid(item)  its closed body, {pos, idx}, metres in the ship's axes
//   weight(item) tonnes, from that body
//   MISSING      what is not in the list yet. Read it before you call the list whole
//
// A member: {id, what, path, side, section, to, status, evidence}. `path` is the line of its
// toe or middle, `side` the direction of the section's first axis, and `section` a list of
// rectangles [u0, v0, u1, v1] across the path, or {d} for a round bar, {d, wall} for a tube.
// The second axis is up for what runs level, inboard for what stands.
import {readFileSync} from 'node:fs';
import {unit, sub, cross, dot} from '../core.mjs';
import {half, outward, aftEnd, foreEnd, sheet} from '../sheets.mjs';
import {deckZ, UNDER, SHOOTS} from '../plan.mjs';
import {FRAMES, pieces, facing, frameFacing, isWeb, sectionUnder, FRONT_FRAMING, archRing} from '../steel.mjs';
import {plates, edges, face, plateAt, steps, twentieths} from './plates.mjs';
import {flats, floorPlates, girderPlates, slab} from './flats.mjs';
import {foot} from '../plating.mjs';
import {STEM} from './sizes.mjs';
import {sternItems, tieStern} from './stern.mjs';
import {joints} from './joints.mjs';
import {endItems, tieEnds} from './ends.mjs';
import {knees, KNEE} from './side.mjs';
import {underItems} from './under.mjs';
import {edgeBars} from './edge-a.mjs';

export const DENSITY = 7850;
export const MISSING = ['bottom abaft x 12.3 and forward of 246.5, where it closes on stern frame and stem', 'floors and stringers inside the counter abaft x 2; its plates, frames and the beams of B and C are in, but how the beams abaft 158A end on the cant frames is not', 'laps between the plates of tank top and bulkheads, and the butts of the decks: they lie edge to edge; liners between a deck strake that lies over its neighbours and the beams', 'watertight doors', 'casings, seats and shaft tunnels', 'plating and spectacle frames of the bossings; the brackets inside them are in', 'the corner of X set out over the foot of Y before each strap: drawn, in no body', 'rivets, and clips; knees under A and the boat deck, where no frame is in; how a beam ends on a deep frame','deck houses and bulwarks', 'stanchions and side plating above B, which carry the beams of A and of the boat deck, but for the three tees at the front of A', 'carlings round the openings; only those before the house on A are in'];
const S = JSON.parse(readFileSync(new URL('../../crew/runs/scantlings.json', import.meta.url), 'utf8')), IN = .0254, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Sections. u runs along `side`, v the other way. k = 1 or -1: which way the flanges look.
const flip = (R, k) => R.map(([a, b, c, d]) => k > 0 ? [a, b, c, d] : [-c, b, -a, d]);
const channel = (deep, flange, web, thick, k) => flip([[0, 0, web, deep], [web, 0, flange, thick], [web, deep - thick, flange, deep]], k);
const angle = (deep, leg, t, k) => flip([[0, 0, t, deep], [t, 0, leg, t]], k);
const flat = (w, h) => [[-w / 2, -h / 2, w / 2, h / 2]];

// Ordinary frames: from the side of the double bottom up to B, or to C in the wells.
const at = name => FRAMES.find(f => f.name === name)?.x;
const regions = S.frames.regions.map(r => ({...r, a: at(r.from) ?? -99, b: at(r.to) ?? 999}));
const top = x => (x > 39.78 && x < 205.02 || x < 23 || x > 220.8 ? deckZ('B', x) : deckZ('C', x)) - UNDER;
// Y and Z are of two thicknesses amidships (scantlings.json, double_x).
const DOUBLE = S.shell.strakes.Y.double_x, doubled = p => 'YZ'.includes(p.strake) && (p.x[0] + p.x[1]) / 2 > DOUBLE[0] && (p.x[0] + p.x[1]) / 2 < DOUBLE[1];
// The lines are those of the plating's outer face on an inner strake. A frame stands
// within it: by one plate, by two where the side is doubled.
export const toe = (x, z) => half(x, z) - twentieths(x) * .00127 * (x > DOUBLE[0] - 6 && x < DOUBLE[1] + 6 && z > foot('Y', x) - .1 ? 2 : 1) - .001;
function frames() {
  const out = [], webs = pieces('web frame');
  for (const {name, x} of FRAMES) {
    const r = regions.find(q => x >= q.a - .01 && x <= q.b + .01); if (!r || x < 2 || x > 257) continue;
    // A deep frame ends under F or E. From there up the frame is one like its neighbours.
    const web = isWeb(x) ? Math.max(...webs.filter(w => Math.abs(w.path[0][0] - x) < .02).flatMap(w => w.path.map(p => p[2]))) : 0;
    const [deep, leg] = r.section_in.map(v => (v ?? 0) * IN), k = frameFacing(x), thin = r.web_t ?? r.t, thick = r.flange_t ?? r.t;
    // The knee lies between the backs of beam and frame, so the frame stands off by its thickness.
    const off = R => R.map(([a, b, c, d]) => [a + k * KNEE.thick, b, c + k * KNEE.thick, d]);
    const zs = [], z0 = web || (x > 30 && x < 235 ? 2.13 : 2.6); for (let z = z0; z < top(x); z += .75) if (half(x, z) > .45) zs.push(z); if (zs.length < 3) continue; zs.push(top(x));
    for (const side of [-1, 1]) out.push({id: `frame/${name}-${side > 0 ? 'p' : 's'}`, what: 'frame', x, port: side, path: zs.map(z => [x, side * toe(x, z), z]), side: [1, 0, 0], section: off(r.kind === 'channel' ? channel(deep, leg, thin, thick, k) : [...angle(deep, leg, thick, k), ...(r.reverse_in ? /* its toe against the other bar, never past the shell */ (far => flip([[-thick, far - r.reverse_in[0] * IN, 0, far], [-r.reverse_in[1] * IN, far - thick, -thick, far]], k))(Math.max(deep, r.reverse_in[0] * IN + thick)) : [])]), rolled: `${r.section_in.filter(Boolean).join(' x ')} in ${r.kind}`, status: r.status === 'maker' ? 'maker' : r.status, evidence: r.evidence});
  }
  return out;
}

const PLATE = {'web frame': ['t', S.frames.webs.t], 'side stringer': ['t', S.frames.stringers.t], floor: ['t', S.double_bottom.floors.t], 'watertight floor': ['t', S.double_bottom.floors.watertight_t20 * .00127], 'centre keelson': ['t', S.double_bottom.centre_girder.t], 'intercostal girder': ['t', S.double_bottom.side_girders.t], 'watertight longitudinal': ['t', S.double_bottom.side_girders.t]};
function member(r) {
  const {size, what} = r, x = r.path[0][0], k = facing(x, what === 'beam' ? r.id.split('/')[2] : undefined), base = {id: r.id.replace(/^steel\//, ''), what, x, path: r.path, side: r.side ?? [1, 0, 0], status: r.status, evidence: r.evidence};
  if (what === 'pillar') return {...base, section: {d: size.d}, rolled: `solid round, ${Math.round(size.d * 1000)} mm`};
  if (what === 'beam') { const d = r.id.split('/')[2], q = sectionUnder(d, x), h = size[1];
    // A beam is cut to the flare of the side: no corner of it past the plating.
    if (d !== 'boat' && d !== 'A') { const z = r.path[0][2], most = Math.min(...[-1, 1].flatMap(i => [0, k * q.flange].map(u => toe(x + u, z + i * h / 2)))) - .01; base.path = r.path.map(p => [p[0], clamp(p[1], -most, most), p[2]]); }
    return {...base, deck: d, section: channel(h, q.flange, q.thick, q.thick, k).map(([a, b, c, e]) => [a, b - h / 2, c, e - h / 2]), rolled: `channel ${(h / IN).toFixed(0)} in`}; }
  // Two channels back to back.
  if (what === 'strong beam') { const h = size[1], w = 4 * IN, C = channel(h, w, .015, .0127, 1).map(([a, b, c, e]) => [a, b - h / 2, c, e - h / 2]); return {...base, section: [...C, ...flip(C, -1)], rolled: 'two channels 15 x 4 in'}; }
  // A tee under the beams: its table lies against them, its web hangs down (H1550, RMG 20506).
  if (what === 'girder') { const [w, h] = size, t = .0127; return {...base, deck: r.id.split('/')[2], section: [[-w / 2, h / 2 - t, w / 2, h / 2], [-t / 2, -h / 2, t / 2, h / 2 - t]], rolled: 'tee under the beams, table up'}; }
  // The framing before the house on A: steel.mjs, FRONT_FRAMING.
  if (what === 'carling') { const h = size[1], q = sectionUnder('boat'); return {...base, deck: 'boat', section: channel(h, q.flange, q.thick, q.thick, r.path[0][1] < 0 ? 1 : -1).map(([a, b, c, e]) => [a, b - h / 2, c, e - h / 2]), rolled: `channel ${(h / IN).toFixed(0)} in`}; }
  // At the sides of the opening for a trunk: crew/tools/hull-runs.mjs. Its flanges look away from it.
  if (what === 'trunk carling') { const d = r.id.split('/')[2], q = sectionUnder(d, x), h = size[1]; return {...base, deck: d, section: channel(h, q.flange, q.thick, q.thick, r.look).map(([a, b, c, e]) => [a, b - h / 2, c, e - h / 2]), rolled: `channel ${(h / IN).toFixed(0)} in`}; }
  // Across its two ends, from carling to carling. The hatch coamings' plate, 8/20 in; inferred.
  if (what === 'trunk coaming') return {...base, deck: r.id.split('/')[2], section: flat(.4 * IN, size[1]), rolled: 'plate 8/20 in'};
  if (what === 'arched web') { const y = r.path[0][1], t = size[0], [a, b] = r.path, top = u => a[2] + (b[2] - a[2]) * (u - a[0]) / (b[0] - a[0]); return {...base, deck: 'boat', thick: t, ring: archRing(), holes: [], flip: false, put: (u, h, back) => [u, y + t * (.5 - back), top(u) - h], rolled: `plate ${(t / IN * 20).toFixed(0)}/20 in, arched below`}; }
  if (what === 'stanchion') { const [w, b] = size, t = FRONT_FRAMING.post.thick; return {...base, section: [[w / 2 - t, -b / 2, w / 2, b / 2], [-w / 2, -t / 2, w / 2 - t, t / 2]], rolled: `tee ${(w / IN).toFixed(0)} x ${(b / IN).toFixed(0)} in`}; }
  // Plates on edge; the measured breadth stands, the thickness is that of scantlings.json.
  const t = PLATE[what][1]; if (what === 'web frame') { const Z = r.path.map(p => p[2]), lo = Math.min(...Z), hi = Math.max(...Z), n = Math.ceil((hi - lo) / .4), s = Math.sign(r.path.at(-1)[1]); base.path = Array.from({length: n + 1}, (_, i) => { const z = lo + (hi - lo) * i / n; return [x, s * (toe(x, z) - size[0] / 2), z]; }); } return {...base, section: size[0] > size[1] ? flat(size[0], t) : flat(t, size[1]), rolled: `plate ${(t / IN * 20).toFixed(0)}/20 in`};
}

// A deep frame: a plate 30 in broad along the side, with an oval hole every 1.15 m.
function webPlate(m) {
  const {x} = m, W = S.frames.webs, H = W.lightening_holes, s = Math.sign(m.path.at(-1)[1]), out = m.path.map(p => [toe(x, p[2]), p[2]]), zs = out.map(p => p[1]), lo = Math.min(...zs), hi = Math.max(...zs), holes = [];
  for (let z = lo + H.pitch_z / 2 + .2; z < hi - .5; z += H.pitch_z) { const y = toe(x, z) - W.depth / 2; holes.push(Array.from({length: 16}, (_, j) => { const a = (j + .5) / 8 * Math.PI, q = Math.sin(a); return [y + Math.cos(a) * H.wide / 2, z + q * H.wide / 2 + Math.sign(q) * (H.high - H.wide) / 2]; })); }
  return {...m, thick: W.t, ring: [...out, ...[...out].reverse().map(([y, z]) => [Math.max(.05, y - W.depth), z])], holes, flip: s < 0, put: (y, z, back) => [x + W.t * (.5 - back), s * y, z]};
}

let made; export function items() {
  if (made) return made;
  const P = plates().map(p => ({...p, what: 'shell plate', rolled: `plate ${p.t20}/20 in`, evidence: 'crew/runs/shell.json; crew/runs/scantlings.json', to: []}));
  P.push(...P.filter(doubled).map(p => ({...p, id: p.id + '/inner', inner: true, status: 'inferred', to: [{id: p.id, how: 'doubled'}]})));
  const M = [...frames(), ...['beam', 'girder', 'pillar', 'strong beam', 'web frame', 'side stringer', 'watertight floor', 'floor', 'centre keelson', 'intercostal girder', 'watertight longitudinal', 'carling', 'trunk carling', 'trunk coaming', 'arched web', 'stanchion'].flatMap(w => pieces(w).map(member)), ...edgeBars()].map(m => ({...m, to: []}));
  for (const p of P) if (p.inner) P.find(q => q.id === p.to[0].id).to.push({id: p.id, how: 'doubled'});
  const Q = flats(M).map(p => ({...p, to: []})), N = M.flatMap(m => m.what === 'web frame' ? [webPlate(m)] : /floor$/.test(m.what) ? floorPlates(m) : /keelson|intercostal|longitudinal/.test(m.what) ? girderPlates(m) : [m]).map(m => ({...m, to: []}));
  made = [...P, ...N, ...Q, ...sternItems(), ...endItems(), ...joints(N, tie)]; join(N); joinFlats(N, Q); tieStern(made, tie); tieEnds(made, tie); made.push(...knees(N, tie, toe, SHOOTS), ...underItems(N, tie, SHOOTS)); return made;
}

// A plate is tied to what it lies on and to the plates it touches.
function joinFlats(M, Q) {
  const box = p => p.box ??= p.ring.reduce((b, [u, v]) => [Math.min(b[0], u), Math.max(b[1], u), Math.min(b[2], v), Math.max(b[3], v)], [9e9, -9e9, 9e9, -9e9]), meet = (a, b, e = .06) => { const p = box(a), q = box(b); return p[0] < q[1] + e && p[1] > q[0] - e && p[2] < q[3] + e && p[3] > q[2] - e; };
  const of = w => Q.filter(q => q.what === w), group = (L, key) => L.reduce((o, m) => ((o[key(m)] ??= []).push(m), o), {}), beams = group(M.filter(m => m.what === 'beam'), m => m.deck), floors = M.filter(m => /floor$/.test(m.what));
  for (const [d, L] of Object.entries(group(of('deck plate'), m => m.deck))) for (const [i, p] of L.entries()) {
    const b = box(p); for (const m of beams[d] ?? []) if (m.x > b[0] && m.x < b[1] && Math.min(...m.path.map(q => q[1])) < b[3] && Math.max(...m.path.map(q => q[1])) > b[2]) tie(p, m, 'on the beam');
    if (d === 'boat') for (const m of M) if (['carling', 'arched web', 'stanchion'].includes(m.what)) { const [q, e] = [m.path[0], m.path.at(-1)]; if (e[0] > b[0] && q[0] < b[1] && q[1] > b[2] - .01 && q[1] < b[3] + .01) tie(p, m, m.what === 'stanchion' ? 'head' : 'under the plate'); }
    for (let j = 0; j < i; j++) if (meet(p, L[j])) tie(p, L[j], 'seam or butt');
  }
  const T = of('tank top plate'); for (const [i, p] of T.entries()) { for (const f of floors) if (f.x > p.x[0] && f.x < p.x[1] && (box(p)[2] < 0 ? -1 : 1) * f.port > (box(p)[2] * box(p)[3] < 0 ? -9 : 0)) tie(p, f, 'on the floor'); for (let j = 0; j < i; j++) if (meet(p, T[j])) tie(p, T[j], 'seam or butt'); }
  const B = Q.filter(q => q.what === 'shell plate'); for (const [i, p] of B.entries()) {
    for (const f of floors) if (f.x > p.x[0] && f.x < p.x[1] && p.strake < 'L' && (!p.side || p.side === f.port)) tie(p, f, 'angle bar');
    for (const f of M) if ((f.what === 'frame' || f.what === 'web frame') && p.strake >= 'K' && f.x > p.x[0] && f.x < p.x[1] && Math.sign(f.path[0][1]) === p.side) tie(p, f, 'riveted, .173 pitch');
    for (let j = 0; j < i; j++) if ((!p.side || !B[j].side || p.side === B[j].side) && (p.side ? meet(p, B[j]) : B[j].strake <= 'B' && p.x[0] < B[j].x[1] && p.x[1] > B[j].x[0])) tie(p, B[j], 'lap');
    if (p.strake === 'L') for (const q of made) if (q.strake === 'M' && q.side === p.side && q.aft.x < p.x[1] && q.fore.x > p.x[0]) tie(p, q, 'seam');
  }
  const W = group(Q.filter(q => q.bulkhead), q => q.id.split('/').slice(0, 4).join('/')); for (const L of Object.values(W)) for (const [i, p] of L.entries()) for (let j = 0; j < i; j++) { const q = L[j], a = p.ring ? p : q, b = p.ring ? q : p; if (a.ring && b.ring ? meet(a, b) : a.ring && b.path && Math.min(...a.ring.map(r => r[1])) < b.path[1][2] && Math.max(...a.ring.map(r => r[1])) > b.path[0][2]) { if (b.path) { const y = a.ring.map(([u, v]) => a.put(u, v, 0)[1]); if (b.path[0][1] < Math.min(...y) || b.path[0][1] > Math.max(...y)) continue; } tie(p, q, b.path ? 'stiffener' : 'seam or butt'); } }
}

// What is riveted to what. A join is written in both. `loose(item)` tells which ends of a
// member meet nothing in the list: some meet a part that is MISSING, a carling or a casing.
const tie = (a, b, how) => { if (!a.to.some(t => t.id === b.id)) a.to.push({id: b.id, how}); if (!b.to.some(t => t.id === a.id)) b.to.push({id: a.id, how}); };
function join(M) {
  const key = x => Math.round(x * 50), byX = {}; for (const m of M) if (['beam', 'strong beam', 'frame', 'web frame', 'floor', 'watertight floor', 'pillar'].includes(m.what)) (byX[key(m.x)] ??= []).push(m);
  const near = x => [-1, 0, 1].flatMap(d => byX[key(x) + d] ?? []), long = M.filter(m => ['girder', 'side stringer', 'centre keelson', 'intercostal girder', 'watertight longitudinal'].includes(m.what));
  const spot = (m, x) => { const L = m.path, f = L.findIndex(p => p[0] >= x), i = f < 0 ? L.length - 1 : Math.max(1, f), [a, b] = [L[i - 1], L[i]], t = (x - a[0]) / (b[0] - a[0]); return a.map((v, k) => v + (b[k] - v) * t); };
  for (const f of M.filter(m => m.what === 'frame' || m.what === 'web frame')) {
    const side = Math.sign(f.path[0][1]), zs = f.path.map(p => p[2]), [lo, hi] = [Math.min(...zs), Math.max(...zs)];
    for (let z = lo; z < hi; z += .3) { const p = plateAt(f.x, z, side); if (p) tie(f, made.find(q => q.id === p.id), 'riveted, .173 pitch'); }
    for (const b of near(f.x)) {
      if (b.what.endsWith('beam')) for (const e of b.path) if (Math.sign(e[1]) === side && half(f.x, e[2]) - Math.abs(e[1]) < .9 && e[2] > lo - .3 && e[2] < hi + .3) tie(f, b, 'knee');
      if (b.what.endsWith('floor') && b.port === side) tie(f, b, 'tank side bracket');
    }
  }
  for (const g of long) for (const f of FRAMES) {
    const X = g.path.map(p => p[0]); if (f.x < X[0] - .05 || f.x > X.at(-1) + .05) continue; const p = spot(g, clamp(f.x, X[0], X.at(-1)));
    for (const b of near(f.x)) {
      if (g.what === 'girder') { if (f.x > X[0] - .005 && f.x < X.at(-1) + .005 && b.what === 'beam' && b.deck === g.deck && Math.min(...b.path.map(q => q[1])) < p[1] && Math.max(...b.path.map(q => q[1])) > p[1]) tie(g, b, 'under the beam'); }
      else if (g.what === 'side stringer') { if (b.what.endsWith('frame') && Math.sign(b.path[0][1]) === Math.sign(p[1])) tie(g, b, 'notched round it'); }
      else if (b.what.endsWith('floor') && (!p[1] || Math.sign(p[1]) === b.port)) tie(g, b, 'angle bars');
    }
  }
  for (const c of M.filter(m => m.what === 'pillar')) {
    const [a, b] = c.path[0][2] < c.path.at(-1)[2] ? [c.path[0], c.path.at(-1)] : [c.path.at(-1), c.path[0]], over = (m, p) => { const Y = m.path.map(q => q[1]); return p[1] > Math.min(...Y) - .1 && p[1] < Math.max(...Y) + .1 && Math.abs(m.path[0][2] - p[2]) < .45; };
    for (const g of long) if (g.what === 'girder' && c.x > g.path[0][0] - .3 && c.x < g.path.at(-1)[0] + .3) for (const [p, how] of [[b, 'head'], [a, 'foot']]) { const q = spot(g, clamp(c.x, g.path[0][0], g.path.at(-1)[0])); if (Math.abs(q[1] - p[1]) < .35 && Math.abs(q[2] - p[2]) < .5) tie(c, g, how); }
    for (const m of near(c.x)) { if (m.what.endsWith('beam')) { if (over(m, b)) tie(c, m, 'head'); else if (over(m, a)) tie(c, m, 'foot'); } else if (m.what === 'pillar' && m !== c && Math.abs(m.path[0][1] - c.path[0][1]) < .1 && m.path.some(q => c.path.some(p => Math.abs(p[2] - q[2]) < .5))) tie(c, m, 'one above the other'); else if (m.what.endsWith('floor') && a[2] < 2.6) tie(c, m, 'foot, on the tank top'); }
  }
  // At the front of A: a short beam ends on the members it meets or passes over their line,
  // an arched plate hangs across the beams, and a tee takes its fore end.
  const front = M.filter(m => ['carling', 'arched web', 'stanchion'].includes(m.what));
  for (const m of front) if (m.what !== 'stanchion') { const y = m.path[0][1], [a, b] = [m.path[0][0], m.path.at(-1)[0]]; for (const q of M) if (q.what === 'beam' && q.deck === 'boat' && q.x > a - .02 && q.x < b + .02 && q.path[0][1] < y + .02 && q.path[1][1] > y - .02) tie(m, q, 'angle clip'); }
    else for (const q of front) if (q.what === 'arched web' && q.path[0][1] === m.path[0][1]) tie(m, q, 'head');
  // The carlings of a trunk: the cut beams end on them, and they on whole beams.
  for (const m of M) if (m.what === 'trunk carling') { const y = m.path[0][1], [a, b] = [m.path[0][0], m.path.at(-1)[0]]; for (const q of M) if (q.what === 'beam' && q.deck === m.deck && q.x > a - .1 && q.x < b + .1 && q.path[0][1] < y + .02 && q.path.at(-1)[1] > y - .02) tie(m, q, q.path.some(p => Math.abs(p[1] - y) < .02) ? 'beam ends on the carling' : 'angle clip'); }
  for (const m of M) if (m.what === 'trunk coaming') for (const q of M) if (q.what === 'trunk carling' && q.deck === m.deck && q.path[0][0] < m.x && q.path.at(-1)[0] > m.x && m.path.some(p => Math.abs(p[1] - q.path[0][1]) < .02)) tie(m, q, 'angle clip');
  // The channel under the edge of A lies between the ends of A's beams: edge-a.mjs.
  for (const m of M) if (m.what === 'edge bar') for (const q of M) if (q.what === 'beam' && q.deck === 'A' && m.beams.some(x => Math.abs(x - q.x) < .02) && Math.min(...q.path.map(p => p[1])) < m.path[0][1] + .15 && Math.max(...q.path.map(p => p[1])) > m.path[0][1] - .15) tie(m, q, 'angle clip');
  // Plates to their neighbours: butts along the strake, seams above and below.
  const by = {}; for (const p of made) if (p.what === 'shell plate' && p.aft && !p.inner) (by[p.side + p.strake] ??= []).push(p);
  for (const [k, L] of Object.entries(by)) {
    for (let i = 1; i < L.length; i++) tie(L[i - 1], L[i], L[i].rides || L[i - 1].ridesFore ? 'lapped butt' : 'butt under a strap');
    const all = 'MNPQRSTUVWXYZ', s = k.at(-1), next = by[k.slice(0, -1) + all[all.indexOf(s) + 1]]; if (next) for (const p of L) for (const q of next) if (q.aft.x < p.fore.x && q.fore.x > p.aft.x) tie(p, q, 'seam');
  }
}
export function loose(m) {
  const n = {beam: 2, 'strong beam': 2, pillar: 2}[m.what]; if (!n) return m.to.length ? 0 : 1;
  const ends = m.what === 'pillar' ? ['head', 'foot'].filter(h => m.to.some(t => t.how.startsWith(h))).length + (m.to.some(t => t.how.startsWith('one')) ? 1 : 0) : m.to.filter(t => t.how === 'knee').length;
  return Math.max(0, n - ends);
}

// --- bodies ------------------------------------------------------------------
const net = () => { const pos = [], idx = []; return {pos, idx, material: '', mat() {}, vertex(p) { pos.push(p); return pos.length - 1; }, tri(a, b, c) { if (a !== b && b !== c && a !== c) idx.push([a, b, c]); }}; };
function plateBody(p) {
  const g = net(), R = x => edges(p.strake, x).real, a = p.x[0], b = Math.min(p.x[1], STEM), n = Math.max(2, Math.ceil((b - a) / 1.2)), X = [...new Set([...Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n), ...steps(p).filter(x => x > a && x < b)])].sort((q, r) => q - r);
  const N = (x, z) => outward(clamp(x, aftEnd(z) + .02, foreEnd(z) - .02), z), put = (x, z, back) => { const u = clamp(x, aftEnd(z), foreEnd(z)), m = N(u, z), o = (p.inner ? (p.strake === 'Y' ? 0 : -p.thick) : face(p, x, z)) - back * p.thick; return [u + m[0] * o, -p.side * (-half(u, z) + m[1] * o), z + m[2] * o]; };
  // Both faces from one net of points, so that the edges between them close exactly.
  const lo = x => R(x)[0], hi = x => R(x)[1], ring = [...X.map(x => [x, lo(x)]), ...[...X].reverse().map(x => [x, hi(x)])], holes = p.holes.map(h => h.ring).filter(r => r.every(([x, z]) => x > a + .01 && x < b - .01 && z > lo(x) + .01 && z < hi(x) - .01));
  const flat = net(); sheet(flat, ring, {holes, lift: ([x, z]) => [x, z], normal: () => [0, 0, 1], uv: q => q, step: 1e4, stepY: .6, breaks: X});
  // One vertex to a place, whatever the net called it.
  const same = new Map(), ids = flat.pos.map(([x, z]) => { const k = `${x.toFixed(4)}/${z.toFixed(4)}`; if (!same.has(k)) same.set(k, same.size); return same.get(k); }), at = [...same.keys()].map(k => k.split('/').map(Number)), T = flat.idx.map(t => t.map(i => ids[i])).filter(([a, b, c]) => a !== b && b !== c && a !== c), m = at.length;
  for (const back of [0, 1]) for (const [x, z] of at) g.pos.push(put(x, z, back));
  const flipIt = p.side > 0, add = (a, b, c) => g.idx.push(flipIt ? [a, c, b] : [a, b, c]), count = new Map(); for (const t of T) for (let i = 0; i < 3; i++) count.set(t[i] + '>' + t[(i + 1) % 3], 1);
  for (const [a, b, c] of T) { add(a, b, c); add(a + m, c + m, b + m); }
  for (const e of count.keys()) { const [a, b] = e.split('>').map(Number); if (!count.has(b + '>' + a)) { add(b, a, a + m); add(b, a + m, b + m); } }
  return {pos: g.pos, idx: g.idx};
}
// A section carried along a path. At a bend it is cut on the plane that halves it.
function memberBody(m) {
  const pos = [], idx = [], L = m.path.filter((p, i, A) => !i || Math.hypot(...sub(p, A[i - 1])) > 1e-4), n = L.length, dir = i => unit(sub(L[Math.min(n - 1, i + 1)], L[Math.max(0, i - 1)]));
  const rings = Array.isArray(m.section) ? m.section.map(([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]]) : [Array.from({length: 12}, (_, i) => [m.section.d / 2 * Math.cos(i * Math.PI / 6), m.section.d / 2 * Math.sin(i * Math.PI / 6)])];
  const inboard = m.what === 'frame' ? -Math.sign(m.path[0][1]) : 0;
  const axes = L.map((_, i) => { const t = dir(i); let s = m.side; s = sub(s, t.map(v => v * dot(s, t))); if (Math.hypot(...s) < .1) s = sub([1, 0, 0], t.map(v => v * t[0])); s = unit(s); let v = cross(t, s); if (inboard ? v[1] * inboard < 0 : Math.abs(v[2]) > .3 && v[2] < 0) v = v.map(q => -q); return [s, v, t]; });
  for (const R of rings) {
    const from = pos.length, k = R.length; L.forEach((p, i) => { const [s, v] = axes[i]; for (const [a, b] of R) pos.push(p.map((q, j) => q + s[j] * a + v[j] * b)); });
    const turned = dot(cross(axes[0][0], axes[0][1]), axes[0][2]) < 0, add = (a, b, c) => idx.push(turned ? [a, c, b] : [a, b, c]);
    for (let i = 1; i < n; i++) for (let j = 0; j < k; j++) { const a = from + (i - 1) * k + j, b = from + (i - 1) * k + (j + 1) % k; add(a, b, b + k); add(a, b + k, a + k); }
    for (let j = 2; j < k; j++) { add(from, from + j, from + j - 1); const e = from + (n - 1) * k; add(e, e + j - 1, e + j); }
  }
  return {pos, idx};
}
export const solid = m => m.mesh ? m.mesh() : m.ring ? slab(m) : m.what === 'shell plate' ? plateBody(m) : memberBody(m);
export const volume = ({pos, idx}) => idx.reduce((s, [a, b, c]) => s + dot(pos[a], cross(pos[b], pos[c])) / 6, 0);
export const weight = m => volume(solid(m)) * DENSITY / 1000;
