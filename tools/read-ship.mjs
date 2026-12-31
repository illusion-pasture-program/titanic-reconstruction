// Copies the readings of the whole ship out of the aligned-plans repository.
// Positions, sizes and names only: no drawing code, materials or furniture
// shapes come across. Run again whenever the plans are corrected.
//
//   node tools/read-ship.mjs [path to the aligned-plans repository]
//
// Ship coordinates throughout: X metres forward of the aft perpendicular,
// Y metres to port of the centreline, Z metres above the keel.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {pathToFileURL, fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const source = (process.argv[2] ?? join(here, '../../cleanTitanic2')).replaceAll('\\', '/');
const load = p => import(pathToFileURL(join(source, p)).href);
const {compileWalk} = await load('src/walk/assembly.js');
const {boundaries} = await load('src/walk/structure.js');
const H = await load('src/ship/hull.js');
const {SHIP} = await load('src/ship/shipDef.js'), {rudder} = await load('src/ship/rudder.js');
const spec = JSON.parse(readFileSync(join(source, 'data/evidence/reconcile-spec.json'), 'utf8'));
const {model: m} = await compileWalk(spec);

// Working notes of the plan readers stay behind; so do links back up the tree.
const DROP = new Set(['owner', 'observation', 'mark', 'marks', 'readings', 'refs', 'reading', 'comparisons', 'photoPoints', 'points', 'ink', 'traces', 'checks', 'parentRoom', 'locator', 'facts', 'axes']);
const r3 = v => Math.round(v * 1000) / 1000;
function tidy(v, above = []) {
  if (typeof v === 'number') return Number.isFinite(v) ? r3(v) : null;
  if (!v || typeof v !== 'object') return typeof v === 'function' ? undefined : v;
  if (above.includes(v) || above.length > 14) return undefined;
  const next = [...above, v];
  if (Array.isArray(v)) return v.map(t => tidy(t, next) ?? null);
  if (v instanceof Map) return tidy([...v.values()], above);
  const out = {};
  for (const [k, t] of Object.entries(v)) {
    if (DROP.has(k) || k.startsWith('_')) continue;
    if (k === 'parent' && t && typeof t === 'object') { out.parent = t.id ?? null; continue; }
    const q = tidy(t, next);
    if (q !== undefined) out[k] = q;
  }
  return out;
}
const range = (a, b, step) => Array.from({length: Math.round((b - a) / step) + 1}, (_, i) => a + i * step);
const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));

const strips = Object.fromEntries(m.ship.floors.map(f => [f.d, f.strips.map(s => {
  const xs = [...new Set([s.a, s.b, ...s.stops, ...range(Math.ceil(s.a), Math.floor(s.b), 1)].filter(x => x >= s.a && x <= s.b).map(r3))].sort((a, b) => a - b);
  // Just inside each end, where a step would otherwise read the wrong side.
  return {name: s.name, a: s.a, b: s.b, at: xs.map(x => { const q = Math.min(s.b - 1e-4, Math.max(s.a + 1e-4, x)), w = s.width(q); return [x, w, s.z(q, 0), s.z(q, w)]; })};
})]));

const hx = range(-9.5, 260, .5), hz = range(0, 27.5, .5);
const hull = {x: hx, z: hz, half: hx.map(x => hz.map(z => H.halfBreadth(x, z))), outer: hx.map(x => hz.map(z => H.outerHalfBreadth(x, z))),
  // The ends turn quickly, so they are read more closely.
  ends: [range(-9.25, -1, .125), range(236, 259.875, .125)].map(xs => ({x: xs, half: xs.map(x => hz.map(z => H.halfBreadth(x, z)))})),
  top: hx.map(H.hullTop), keel: hx.map(H.keelZ), aft: hz.map(H.xAft), fwd: hz.map(H.xFwd), profile: H.PROFILE};

const houses = {};
for (const [d, h] of Object.entries(m.houses)) houses[d] = {
  rooms: h.rooms.map(r => ({...pick(r, ['id', 'name', 'purpose', 'skin', 'rise', 'a', 'b', 'lo', 'hi', 'ring', 'source', 'status', 'roof', 'noWalls', 'arrangement', 'inner'])})),
  walls: h.walls.map(w => ({room: w.owner?.id ?? null, p: w.p, q: w.q, rise: w.rise ?? undefined, shared: w.shared,
    opening: w.opening ? pick(w.opening, ['kind', 'type', 'start', 'end', 'sill', 'height', 'status', 'source', 'photo', 'plain', 'glass']) : undefined})),
  items: (h.outfit?.items ?? []).map(i => pick(i, ['kind', 'x', 'y', 'z', 'length', 'breadth', 'height', 'angle', 'parent', 'id'])),
  leaves: (h.joinery?.leaves ?? []).map(l => ({...pick(l, ['x', 'y', 'cx', 'cy', 'dx', 'dy', 'width', 'label', 'hinge', 'reverse', 'travel', 'sign']), room: l.room?.id})),
  lamps: h.lights?.fitted, rails: h.rails, fittings: h.weatherFittings, stairs: h.stairs, platforms: h.platforms, dome: h.dome, afterLight: h.afterLight,
  roofs: h.roofs, passages: h.passages, coffers: h.coffers, compass: h.compass, screens: h.screens, smokeRoof: h.smokeRoof, loungeRoof: h.loungeRoof, loungeLight: h.loungeLight,
  cabs: h.cabs, engineRooms: h.engineRooms, gymnasium: h.gymnasium, cylinder: h.cylinder, court: h.court, jambs: h.jambs,
};
const t = m.houses.tankTop;
let bulkheads = [];
try { bulkheads = [...boundaries(m)].map(b => pick(b, ['id', 'kind', 'd', 'a', 'b', 'z0', 'z1', 'h0', 'h1', 'name'])); } catch (e) { console.error('Bulkheads were not read: ' + e.message); }

const out = tidy({
  note: 'Generated by tools/read-ship.mjs. Do not edit: correct the plans and run it again.', revision: spec.revision ?? null,
  strips, hull, houses, bulkheads, cuts: m.ship.cuts, ports: m.ports.all ?? m.ports, gangways: m.gangways, boats: m.boats,
  funnels: m.funnels, poles: m.poles, weather: m.weather, wing: {curve: m.front.curve, cap: m.front.cap, edge: m.front.edge},
  roofVents: m.roofVents, fidleys: m.fidleys, stairHouses: m.stairHouses, engineStair: m.engineStair, cargo: m.cargo, moorings: m.moorings,
  bilgeKeels: m.bilgeKeels, groundTackle: m.groundTackle, rig: m.rig, weatherLights: m.weatherLights, promDeck: m.promDeck,
  rudder: {...rudder, hinge: undefined}, appendages: SHIP.appendages, aperture: SHIP.aperture, stern: SHIP.stern,
  halls: m.halls, runs: m.runs, lifts: m.lifts, baths: m.baths, wells: m.wells,
  machinery: {gear: t.gear, drive: t.drive, plant: t.plant, bunkers: t.bunkers, div: t.div, doors: t.doors, details: t.details, throats: t.throats, stern: t.stern, numbers: t.roomsByNumber},
});
mkdirSync(join(here, '../fresh/data'), {recursive: true});
writeFileSync(join(here, '../fresh/data/ship.json'), JSON.stringify(out));
for (const [k, v] of Object.entries(out)) console.log(k, ((JSON.stringify(v)?.length ?? 0) / 1000).toFixed(0) + ' kB');
