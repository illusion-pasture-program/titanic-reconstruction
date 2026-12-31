// Every lamp of the built ship, room by room, against the ceilings and beams.
//   node fresh/crew/tools/lights-census.mjs [pack]     writes crew/runs/lights.json and prints a summary
// Reads ship.json and spots.bin of a pack of the whole ship under public/ (fresh-whole, unless
// another is named; it was `fresh`, which nobody builds any more, and so counted lamps long gone),
// runs/ceilings.json, runs/hull.json and the plan. Run it again after every build and after the decks drop (#184).
import {readFileSync} from 'node:fs';
import {argv, writeFileSync} from './runs-lock.mjs';
import {rooms, roomOf, inside, headAt, deckZ, DECKS} from '../../ship/plan.mjs';

const at = p => new URL(p, import.meta.url), json = p => JSON.parse(readFileSync(at(p), 'utf8'));
const PACK = '../../../public/' + (argv[2] ?? 'fresh-whole');
const S = json(PACK + '/ship.json'), C = json('../runs/ceilings.json'), H = json('../runs/hull.json');
const spots = readFileSync(at(PACK + '/spots.bin')), names = Object.keys(S.kinds.list);

// Things set down, with the name of their kind.
const kindAt = []; for (const s of S.stands) for (let i = s.first; i < s.first + s.count; i++) kindAt[i] = s.kind;
const LAMP = /lamp|lantern|globe|sconce|bracket|bowl|branch|crown|drop|cherub|electrol|candle/i, NOT = /bowls|punch|fruit|finger|basin/i;
const placed = []; const kindCount = {};
for (let i = 0; i < S.placed; i++) {
  const k = kindAt[i]; if (!LAMP.test(k) || NOT.test(k)) continue;
  const o = i * 80, p = [0, 4, 8].map(q => spots.readFloatLE(o + q)); kindCount[k] = (kindCount[k] ?? 0) + 1; placed.push({k, p, lit: 0});
}
void names;

const cell = p => p.map(v => Math.floor(v / 1.5)).join(), grid = new Map(); for (const q of placed) { const c = cell(q.p); grid.has(c) ? grid.get(c).push(q) : grid.set(c, [q]); }
const near = p => { let best = null, d = .75; const c = p.map(v => Math.floor(v / 1.5)); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) for (const q of grid.get([c[0] + a, c[1] + b, c[2] + e].join()) ?? []) { const l = Math.hypot(q.p[0] - p[0], q.p[1] - p[1], q.p[2] - p[2]); if (l < d) { d = l; best = q; } } return best; };

// Rooms by deck, to find where a lamp hangs.
const list = rooms.map(r => { const m = roomOf(r.id); return {id: r.id, d: r.d, name: r.name, m, z: m.z}; });
const byDeck = Object.groupBy(list, r => r.d), kindOf = new Map(C.rooms.map(r => [r.id, r]));
const deckOf = (x, z) => { let best = null, gap = 9; for (const d of DECKS) { const g = z - deckZ(d, x); if (g > .3 && g < gap) { gap = g; best = d; } } return best; };
const beams = {}; for (const r of H.runs) { const m = r.id.match(/^steel\/(beam|girder)\/(\w+)\//); if (m) (beams[m[2]] ??= []).push(r); }
const inBeam = (d, x, y, z) => {
  const up = DECKS[DECKS.indexOf(d) + 1]; for (const r of beams[up] ?? []) { const [a, b] = [r.path[0], r.path.at(-1)], [w, h] = r.size;
    if (r.id.includes('/beam/')) { if (Math.abs(a[0] - x) < w / 2 + .13 && y > Math.min(a[1], b[1]) && y < Math.max(a[1], b[1]) && Math.abs(z - a[2]) < h / 2 + .13) return r.id; }
    else if (Math.abs(a[1] - y) < w / 2 + .13 && x > Math.min(a[0], b[0]) && x < Math.max(a[0], b[0]) && Math.abs(z - a[2]) < h / 2 + .13) return r.id; }
  return null;
};

const out = new Map(), open = {}, where = [];
for (const l of S.lamps) {
  const [x, y, z] = l.p, q = near(l.p); if (q) q.lit++;
  // A lamp under a raised ceiling belongs to the room below it, not to the deck beside it.
  let d = deckOf(x, z) ?? '?'; const low = DECKS[DECKS.indexOf(d) - 1], raised = ['a-smoke', 'a-reading', 'a-lounge'].map(id => list.find(r => r.id === id)).find(r => r?.d === low && z < r.z + 4.4 && inside(r.m.ring, x, y)); if (raised) d = low;
  const r = (byDeck[d] ?? []).filter(r => inside(r.m.ring, x, y)).sort((a, b) => a.m.area - b.m.area)[0], lum = l.power * (.2126 * l.color[0] + .7152 * l.color[1] + .0722 * l.color[2]);
  const head = r ? r.z + r.m.height : headAt(d === '?' ? 'boat' : d, x), beam = inBeam(d, x, y, z);
  const rec = {part: l.part, kind: q?.k ?? null, p: [+x.toFixed(2), +y.toFixed(2), +z.toFixed(2)], d, room: r?.id ?? null, below: +(head - z).toFixed(2), beam, lum};
  where.push(rec);
  const key = r?.id ?? `${d}/passages and open`, o = r ? out : open; const e = r ? out.get(key) ?? {n: 0, lum: 0, kinds: {}, parts: {}} : (open[key] ??= {n: 0, lum: 0, kinds: {}, parts: {}});
  e.n++; e.lum += lum; e.kinds[q?.k ?? 'none'] = (e.kinds[q?.k ?? 'none'] ?? 0) + 1; e.parts[l.part.split('/').slice(0, 2).join('/')] = 1; if (r) o.set(key, e);
}
const group = f => { const g = {}; for (const w of where) { const k = f(w); g[k] = (g[k] ?? 0) + 1; } return g; };
const roomRows = list.map(r => { const e = out.get(r.id), c = kindOf.get(r.id); return {id: r.id, d: r.d, name: r.name, kind: c?.kind, area: +r.m.area.toFixed(1), lamps: e?.n ?? 0, lum: +(e?.lum ?? 0).toFixed(2), fittings: e?.kinds ?? {}, ceiling: c?.type}; });
const byKind = {}; for (const r of roomRows) { const k = byKind[r.kind] ??= {rooms: 0, area: 0, lamps: 0, lum: 0, dark: 0}; k.rooms++; k.area += r.area; k.lamps += r.lamps; k.lum += r.lum; if (!r.lamps) k.dark++; }
for (const k of Object.values(byKind)) { k.area = Math.round(k.area); k.areaPerLamp = +(k.area / (k.lamps || 1)).toFixed(1); k.lumPerArea = +(k.lum / k.area).toFixed(2); k.lumPerLamp = +(k.lum / (k.lamps || 1)).toFixed(2); delete k.lum; }

const unlit = {}; for (const q of placed) if (!q.lit) unlit[q.k] = (unlit[q.k] ?? 0) + 1;
const beamHits = where.filter(w => w.beam && !/machinery|front|upper|stairs|restaurant|dining|lounge|smoke|second|baths/.test(w.part)), inRoomBeam = where.filter(w => w.beam);
// Where the lamps of cabins, passages and stores should go: the middle of a bay
// between beams, under the plating, panel or lining, clear of the runs the
// other trades have laid. One entry per lamp, joint at the ceiling.
const V = json('../runs/ventilation.json'), E = json('../runs/electrical.json'), M = json('../runs/machinery.json'), segs = [];
const lay = (id, path, size, mirror) => { if (!path) return; const [w, h] = Array.isArray(size) ? size : [size ?? .05, size ?? .05]; for (const k of mirror ? [1, -1] : [1]) for (let i = 1; i < path.length; i++) segs.push({id, a: [path[i - 1][0], k * path[i - 1][1], path[i - 1][2]], b: [path[i][0], k * path[i][1], path[i][2]], w: w / 2, h: h / 2}); };
for (const g of V.groups) for (const e of g.entries) lay(e.id, e.path, e.size ?? g.size, e.mirror ?? g.mirror);
for (const e of E.entries) lay(e.id, e.path, e.size); for (const e of M.runs) lay(e.id, e.path, e.size, e.mirror);
const duct = (x, y, z) => { for (const s of segs) { const [a, b] = [s.a, s.b], q = [x, y, z - .1]; if (q.some((v, i) => v < Math.min(a[i], b[i]) - s.w - s.h - .2 || v > Math.max(a[i], b[i]) + s.w + s.h + .2)) continue; const n = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = n[0] ** 2 + n[1] ** 2 + n[2] ** 2 || 1, t = Math.max(0, Math.min(1, n.reduce((v, c, i) => v + c * (q[i] - a[i]), 0) / L)); const o = q.map((v, i) => Math.abs(a[i] + n[i] * t - v)); if (Math.hypot(o[0], o[1]) < s.w + .13 && o[2] < s.h + .13) return s.id; } return null; };
const bays = (d, y) => (beams[DECKS[DECKS.indexOf(d) + 1]] ?? []).filter(r => r.id.includes('/beam/') && y > Math.min(r.path[0][1], r.path.at(-1)[1]) - .2 && y < Math.max(r.path[0][1], r.path.at(-1)[1]) + .2).map(r => r.path[0][0]).sort((a, b) => a - b);
const PASS = /passages|corridor|-way|-cross/, entries = [], left = [], ductNow = [], index = {};
let bunker = 0, moved = 0;
for (const w of where) {
  if (!w.part.startsWith('cabins/')) continue; const [x, y] = w.p, r = w.room && list.find(r => r.id === w.room), c = kindOf.get(w.room);
  if (w.d === 'G' && !r && x > 102.4 && x < 200.2) { bunker++; continue; }
  if (duct(x, y, w.p[2] + .1)) ductNow.push(w.room ?? w.d);
  const up = DECKS[DECKS.indexOf(w.d) + 1], top = X => up ? deckZ(up, X) : r ? r.z + r.m.height + .1 : 0, first = /first-class|suites|officers|convertible/.test(c?.kind ?? ''), type = c?.type ?? (/[ABC]/.test(w.d) && x > 60 ? 'cased' : 'bare');
  const drop = c?.type === 'flat' && c.below ? c.below : type === 'cased' ? .17 : .1, xs = bays(w.d, y), mids = xs.slice(1).map((v, i) => (v + xs[i]) / 2).filter((m, i) => xs[i + 1] - xs[i] < 1.2);
  const ok = (X, Y) => !r || [[.15, 0], [-.15, 0], [0, .15], [0, -.15]].every(([a, b]) => inside(r.m.ring, X + a, Y + b));
  const choice = []; for (const m of mids.length && drop < .25 ? mids.filter(m => Math.abs(m - x) < 1.6) : [x]) for (const v of [0, .3, -.3, .6, -.6, .9, -.9]) if (ok(m, y + v)) choice.push([Math.abs(m - x) + Math.abs(v), m, y + v]);
  choice.sort((a, b) => a[0] - b[0]); const hit = choice.find(([, X, Y]) => !inBeam(w.d, X, Y, top(X) - drop - .12) && !duct(X, Y, top(X) - drop)); if (!hit) { left.push(w.room ?? `${w.d} passage ${w.p}`); continue; }
  const [, X, Y] = hit, z = top(X) - drop, key = w.room ?? `${w.d}-passage`, n = index[key] = (index[key] ?? 0) + 1; if (Math.hypot(X - x, Y - y) > .05) moved++;
  const hold = /cargo|hold|store|refriger|mail|baggage/.test(w.room ?? ''), way = !r || PASS.test(c?.kind ?? '');
  entries.push({id: `lights/${key}/${n}`, at: [X, Y, z].map(v => +v.toFixed(3)), type: hold ? 'guarded' : way && type === 'bare' ? 'guarded' : first ? 'glass bowl' : 'small bulb', light: +(z - .13).toFixed(3), cp: 16, burn: hold ? 'work' : way ? 'night' : 'switched'});
}
const report = {
  about: 'Census of the built ship by lights-census.mjs, and `entries`: proposed places for the lamps of cabins, passages and stores. at is the joint on the ceiling where the wire enters; light is the height of the light. All places inferred. lum is relative luminous intensity (power times luminance of colour); compare lamps with each other, not with candles.',
  built: S.lamps.length, byKind, unlitFittings: unlit, fittings: kindCount, passages: Object.fromEntries(Object.entries(open).map(([k, v]) => [k, {n: v.n, kinds: v.kinds}])),
  below: group(w => /^cabins/.test(w.part) ? `cabins ${w.below.toFixed(1)}` : 'modules'), beamHits: inRoomBeam.length, beamHitsCabins: beamHits.length, noFitting: group(w => w.kind ?? 'none').none ?? 0,
  bunkerLamps: bunker, inDuctNow: ductNow.length, laid: entries.length, moved, noPlace: left,
  sys: 'el', what: 'lamp', evidence: 'Shipbuilder 1911 p0304; RMG G10780 (Olympic E90) for the place between beams', status: 'inferred', entries, rooms: roomRows,
};
writeFileSync(at('../runs/lights.json'), JSON.stringify(report, (k, v) => v, 1).replace(/\n {3,}/g, ' '));
if (process.argv[2] === 'list') { for (const w of where.filter(w => w.part.includes(process.argv[3]))) console.log(JSON.stringify(w)); process.exit(); }
const {rooms: _, entries: __, ...short} = report; console.log(JSON.stringify(short, null, 1));
console.log('no fitting near:', group(w => w.kind ? 'has' : w.part.split('/').slice(0, 2).join('/')));
