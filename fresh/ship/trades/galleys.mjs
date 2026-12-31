// The plant and the furniture of every room where food was made or handed out: galleys, bakeries,
// butcher, sculleries, pantries, bars and their stores. What stands where is galleys-rule.mjs;
// the things themselves are props/galley-*.mjs. Walls, floors and lamps of the great rooms are
// rooms/second-galley.mjs, those of the others cabins.mjs, their deckheads the trade `ceilings`.
import {take} from '../claims.mjs';
import {itemsIn, roomOf} from '../plan.mjs';
import {CASE, ZONES, netOf, plan4} from './galleys-rule.mjs';
import {rooms as OWN} from '../rooms/second-galley.mjs';
import {place} from '../core.mjs';
import {entries, lineOf} from '../networks.mjs';
import {bx} from '../props/_galley.mjs';

const known = new Map(entries().filter(e => /^galley\/flue\/|^air\/duct\/D-foul-1698/.test(e.id)).map(e => [e.id, e])), entryOf = id => known.get(id);

const own = id => OWN.includes(id), at = id => `cabins/${roomOf(id).d}/${id}`;
const LIST = {evidence: 'Shipbuilder 1911, p. 101 to 103, for the plant; Paul Lee, annotated deck plans (modern), and Plates IV and V for the places', status: 'inferred', ship: 'Titanic'};
const PHOTO = {evidence: 'Historic England BL24990/038, pantry of Olympic; Paul Lee, annotated plan of D (modern)', status: 'sister', ship: 'Olympic'};
const NAMES = {'d-pantry1-port': 'First-class pantry, port', 'd-pantry1-starboard': 'First-class pantry, starboard', 'd-stewards-way': 'Urns between the pantries'};
// What the plan data put here before.
export function before() { for (const id of ZONES.flat()) if (!own(id) && itemsIn(id).length) take('galleys', at(id) + '#things'); }

const TABLE = .004;
export function drawn(id) {
  const {Z, stand, hung, boards} = plan4(id), out = [];
  const put = (prop, x, y, z, a, how) => out.push({prop: 'prop/galley-' + prop, at: [x, y, z, a], ...how});
  for (const c of stand) {
    const [x, y] = c.origin ?? [c.x, c.y], net = c.plant || c.wet ? netOf(c).map(e => e.id) : [];
    // A long row of shelves is several cases side by side.
    const n = c.prop === 'cupboard' ? Math.max(1, Math.round(c.l / 1.2)) : 1;
    for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * c.l / n; put(c.prop, x - Math.sin(c.a) * u, y + Math.cos(c.a) * u, c.z + TABLE, c.a, {with: n > 1 ? {...c.with, long: +(c.l / n).toFixed(3)} : c.with, c, ...net.length && {net}}); }
    for (const [prop, u, w = {}] of c.on ?? []) put(prop, c.x - Math.sin(c.a) * u, c.y + Math.cos(c.a) * u, c.z + TABLE + (c.prop === 'table' ? .87 : .92), c.a, {with: w, c, ...net.length && {net}});
  }
  for (const h of hung) put(h.prop, h.origin?.[0] ?? h.x, h.origin?.[1] ?? h.y, h.prop === 'coppers' ? h.z + .66 : h.z, h.a, {with: h.with, h, hung: true, ...h.net && {net: h.net}});
  for (const b of boards) put('duckboard', b.x, b.y, b.z + TABLE, b.a, {with: b.with, b});
  void Z; return out;
}

export default function galleys(s) {
  for (const [id] of ZONES) {
    const list = drawn(id); if (!list.length) continue;
    const base = own(id) ? `second-${id}` : at(id), name = NAMES[id] ?? roomOf(id).name, photo = /^d-pantry1/.test(id), region = own(id) ? undefined : 'galleys';
    const part = (tail, title, l, more) => l.length && s.part({id: `${base}${own(id) ? '-' : '/'}${tail}`, name: title, parent: base, material: 'store/iron-blackleaded', ...region && {region}, ...(photo ? PHOTO : LIST), ...more}, g => { for (const {prop, at: p, with: w, net} of l) g.put(prop, ...p, {with: w, ...net && {net}}); });
    const plant = list.filter(o => o.c?.plant && !/dresser|cold-locker/.test(o.prop)), rest = list.filter(o => !plant.includes(o));
    part('plant', `${name}: plant`, plant, {note: 'Kinds and numbers from the list of the plant; places from a modern plan; joined to the pipes of the ship.'});
    part('furniture', `${name}: dressers, racks and tables`, rest, {material: 'store/teak-dark', note: photo ? 'Counter, rack for jugs, table and cabinets as photographed on the sister ship; racks on the walls and the lockers inferred in number.' : 'Dressers and lockers where the plans draw them; the racks over them inferred after the photographed pantry of Olympic.'});
  }
  flues(s); trunk(s);
}

// --- smoke and foul air ------------------------------------------------------------------------
// The smoke pipes of the coal fires, along the lines of the lists (galley/flue/*). All flues of the
// great galley go down through the deck (Shipbuilder 1911, p. 101), so over its ranges there is no
// smoke pipe, only the trunks of air (trades/ventilation.mjs) and the hoods over the pots.
// Beyond the after wall the main one is drawn by funnels.mjs.
const SOOT = 'store/iron-sooted', FLUE = {status: 'inferred', ship: 'Titanic', material: SOOT, evidence: 'Shipbuilder 1911, p. 101: all flues are taken below the deck; British report: the galley flues went up the fourth funnel; Paul Lee, annotated deck plans (modern), for the fires'};
const along = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), far = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));
function smoke(g, line, r) {
  const N = r > .3 ? 18 : 12; g.mat(SOOT); g.tube(line, r, N, {caps: true});
  // Joint bands on the straights, 1.2 apart.
  for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], l = far(a, b); if (l < .5) continue; const m = Math.max(1, Math.round(l / 1.2)); for (let k = 0; k < m; k++) { const t = (k + .5) / m; g.tube([along(a, b, t - .016 / l), along(a, b, t + .016 / l)], r + .009, N, {caps: true}); } }
}
// A damper on an upright pipe: collar, quadrant and handle on the side of `a`.
function damper(g, x, y, z, r, a) { g.at(place(x, y, z, a), () => { g.mat(SOOT); g.tube([[0, 0, -.05], [0, 0, .05]], r + .014, 12, {caps: true}); g.mat('store/steel-turned'); bx(g, r + .01, -.075, -.055, r + .020, .075, .055, 0, ''); bx(g, r + .02, -.012, -.02, r + .036, .012, .17, .002, ''); bx(g, r + .03, -.014, .13, r + .085, .014, .155, .003, ''); }); }
const line = id => lineOf(id).line;
// The main one: from its blind end, .33 forward of the middle of the pipe which comes down into it (so the list has it),
// to where it leaves for the funnel.
const mainLine = () => line('galley/flue/main').filter(p => p[0] > 78.3 && p[2] < 18.03);
function flues(s) {
  const pipes = (id, parent, name, ids, more, extra = () => {}) => s.part({id, name, parent, ...FLUE, ...more, net: ids}, g => { for (const i of ids) smoke(g, i === 'galley/flue/main' ? mainLine() : line(i), entryOf(i).size / 2); extra(g); });
  const under = ['main', 'range-1-p', 'range-1-s', 'range-2-p', 'range-2-s', 'grills-s', 'grill-s2', 'grills-p', 'grill-p2'].map(n => 'galley/flue/' + n);
  pipes('second-d-galley-flues', 'second-d-galley', 'Smoke pipes of the galley, under its deck', under, {note: 'They hang in the head of the engine casing under D. The range has its dampers and soot doors at the front. The main one begins with a bolted cover and a door for soot (inferred).'}, g => {
    // The blind end of the main one, forward of the pipe of range 2 which comes down into it: flange, cover, soot door with two hinges and a latch.
    const p = mainLine()[0], r = entryOf('galley/flue/main').size / 2; g.mat(SOOT);
    g.at(place(...p, 0, {tilt: Math.PI / 2}), () => { g.turn([[r, -.03], [r + .05, -.03], [r + .05, .022], [.0004, .022]], 24); for (let k = 0; k < 16; k++) { const a = (k + .5) * Math.PI / 8, c = Math.cos(a) * (r + .025), s = Math.sin(a) * (r + .025); g.at(place(c, s, .022), () => g.turn([[.012, 0], [.012, .010], [.0004, .012]], 6)); } });
    bx(g, p[0] + .022, p[1] - .19, p[2] - .19, p[0] + .036, p[1] + .19, p[2] + .19, .003, ''); g.mat('store/steel-turned');
    for (const q of [-.11, .11]) bx(g, p[0] + .036, p[1] - .22, p[2] + q - .018, p[0] + .046, p[1] + .06, p[2] + q + .018, 0, ''); bx(g, p[0] + .036, p[1] + .13, p[2] - .06, p[0] + .062, p[1] + .16, p[2] + .06, .002, '');
  });
  // Where the main pipe comes up through the floor by the after wall: a riveted plate casing, a door for soot in front.
  s.part({id: 'second-d-galley-flue-casing', name: 'Casing of the main smoke pipe', parent: 'second-d-galley', net: ['galley/flue/main'], material: 'store/gloss-white', status: 'inferred', ship: 'Titanic', evidence: 'Shipbuilder 1911, Plate IV: closed box on D, x 81 to 82.8', note: 'That the box is the casing of the smoke pipe is inferred; Lee takes it for a dresser. Height and door inferred.'}, g => {
    const [a, b, c, e] = CASE.box, z = plan4(CASE.room).Z.floor(82), t = z + CASE.tall; bx(g, a, b, z, c, e, t, 0, '-z-x');
    for (const y of [b + .03, (2 * b + e) / 3, (b + 2 * e) / 3, e - .03]) bx(g, c, y - .03, z, c + .008, y + .03, t, 0, '-z-x'); bx(g, c, b, t - .06, c + .012, e, t, 0, '-x');
    g.mat(SOOT); bx(g, c + .008, -.72, z + .25, c + .022, -.28, z + .75, .003, '-x'); g.mat('store/steel-turned'); for (const q of [.34, .66]) bx(g, c + .022, -.74, z + q - .015, c + .030, -.50, z + q + .015, 0, '-x'); bx(g, c + .022, -.34, z + .47, c + .05, -.31, z + .53, 0, '-x');
  });
  const base = id => own(id) ? `second-${id}-` : at(id) + '/', up = id => own(id) ? `second-${id}` : at(id), reg = id => own(id) ? {} : {region: 'galleys'};
  // The two ovens and the pastry range come into the pipe from three sides.
  pipes(base('d-bake') + 'flue', up('d-bake'), 'Smoke pipe of the bake house', ['galley/flue/bake', 'galley/flue/bake-perkins', 'galley/flue/bake-tube', 'galley/flue/bake-range'].filter(entryOf), {...reg('d-bake'), note: 'Breeches from both ovens and the pastry range inferred; the pipe between them, and from there through the wall of the casing, as in the list.'}, g => {
    const f = entryOf('galley/flue/bake-range')?.path[0];
    // The breeches themselves are runs of galley-branches.json. Where they meet, a box for the soot.
    { const p = entryOf('galley/flue/bake').path[0]; g.mat(SOOT); bx(g, p[0] - .19, p[1] - .19, p[2] - .15, p[0] + .19, p[1] + .19, p[2] + .15, .004, ''); }
    if (f) damper(g, f[0], f[1], f[2] + .65, .10, Math.PI); for (const n of ['perkins', 'tube']) { const p = entryOf('galley/flue/bake-' + n)?.path[0]; if (p) damper(g, p[0], p[1], p[2] + .11, .11, 0); }  });
  pipes(base('b-restaurant-galley') + 'flue', up('b-restaurant-galley'), 'Smoke pipe of the restaurant galley, under its deck', ['galley/flue/restaurant'], reg('b-restaurant-galley'));
  const third = ['third', 'third-oven-1', 'third-oven-2'].map(n => 'galley/flue/' + n);
  if (third.every(entryOf)) pipes(base('f-third-galley') + 'flue', up('f-third-galley'), 'Smoke pipe of the third-class galley', third, {...reg('f-third-galley'), evidence: 'Paul Lee, annotated F deck plan (modern), for the range and ovens; Shipbuilder 1911, Plate VI, for the uptake of funnel 3', note: 'Way inferred: over the ovens, through the boiler casing beside the galley, into the uptake of funnel 3.'}, g => { for (const i of third) { const L = line(i), z = Math.max(L[0][2] + (i.endsWith('third') ? .7 : .22), 0); damper(g, L[0][0], L[0][1], z, entryOf(i).size / 2, 0); } });
}
// The white trunk along the port side of the girder over the pantry, its end cut slanting: the great
// horizontal thing at the upper left of BL24990/038. Thrown on the ship by the solved camera, the
// girder there is steel/girder/C/so-0 (y -8.88; foot 2.57 up) and the trunk comes out of the trunk
// of foul air that crosses at x 106.95 in the same height.
function trunk(s) {
  const e = entryOf('air/duct/D-foul-1698-362'), id = 'd-pantry1-starboard'; if (!e) return; const f = plan4(id).Z.floor, y = -8.60, w = .16, x1 = e.path[0][0] - e.size[0] / 2 + .01, x0 = 100.62, lo = 2.27, hi = 2.56, c = .03;
  s.part({id: `second-${id}-trunk`, name: 'Air trunk along the girder', parent: `second-${id}`, net: ['air/duct/D-foul-1698-362'], ...PHOTO, evidence: 'Historic England BL24990/038, pantry of Olympic; place by the solved camera', material: 'store/gloss-white', note: 'Height, start and slanting end from the photograph. Its breadth, and that it belongs to the trunk of foul air, are inferred.'}, g => {
    const row = (x, z0) => [[y - w, hi], [y - w, z0 + c], [y - w + c, z0], [y + w - c, z0], [y + w, z0 + c], [y + w, hi]].map(([q, z]) => [x, q, f(x) + Math.min(z, hi)]);
    const X = [x0 + .42]; for (let x = x0 + 1.4; x < x1 - .4; x += 1.2) X.push(x); X.push(x1); const rows = [row(x0, hi - .035), ...X.map(x => row(x, lo))];
    g.loft(rows, {creaseRow: [1], creaseCol: [1, 2, 3, 4]}); g.quad(rows[0][0], [0, 2 * w, 0], [0, 0, -.034], {back: true}); g.loft([rows[0], rows[0].map(p => [p[0], p[1], rows[0][0][2]])], {both: true});
    for (const x of X.slice(1, -1)) g.loft([-.014, .014].map(o => row(x + o, lo - .006).map(([a, q, z]) => [a, y + (q - y) * 1.04, z])), {creaseCol: [1, 2, 3, 4], both: true});
  });
}

const v = (name, group, eye, target, fov = 74) => ({name, group, eye, target, fov});
export const views = {
  'galley-pantry': v('First-class pantry, starboard', 'D deck', [99.35, -13.1, 18.15], [102.6, -8.6, 17.55], 66),
  'galley-main': v('Galley: ranges', 'D deck', [89.0, 6.0, 18.0], [86.2, -2.0, 17.2], 72),
  'galley-steam': v('Galley: steam ovens and stock pots', 'D deck', [93.2, 6.2, 18.0], [90.2, .5, 17.2], 72),
  'galley-bakers': v('Bakers’ shop', 'D deck', [81.0, 13.4, 18.1], [75.8, 10.4, 17.2], 76),
  'galley-second-pantry': v('Second-class pantry', 'D deck', [72.5, 6.4, 18.1], [69.2, -2.5, 17.3], 74),
  'galley-restaurant': v('Restaurant galley', 'B deck', [83.95, 8.6, 24.0], [81.6, 1.6, 22.9], 78),
  'galley-third': v('Third-class galley', 'F deck', [111.9, -12.5, 12.7], [107.6, -9.6, 11.9], 80),
  'galley-crew': v('Crew’s galley', 'C deck', [229.2, 9.2, 23.1], [224.6, 8.8, 22.3], 80),
  'galley-crew-boilers': v('Crew’s galley: boilers', 'C deck', [225.1, 8.6, 23.1], [229.3, 7.0, 22.2], 80),
  'galley-scullery': v('Galley scullery', 'D deck', [85.5, -9.0, 18.0], [88.6, -13.6, 17.2], 80),
};
