// The ordinary first-class cabins, drawn. Which piece a room has is read from White Star's plan of
// December 1911, where it stands is cabin-first-rule.mjs, how it looks is The Shipbuilder 1911,
// Figs 108 to 111 (Olympic). Walls, ceiling and lamp are those of cabins.mjs and
// ceilings.mjs; this trade takes only the furniture and the floor.
//
// The plan tells pieces and places but not woods or cloths. Those go by the grade of the room, which
// the plan does show: rooms with two basins or a writing table have the dark inlaid set of C 15
// (Fig. 111) and grey marble (Fig. 110), the others the plain one of C 9 (Fig. 109) and white marble
// (Fig. 108). That is inferred, and so are the colours of the sofas.
import {plan as ship, roomOf} from '../plan.mjs';
import {proud, shape} from './lower-kit.mjs';
import {carpet} from './first-kit.mjs';
import {SKIRT_OUT, hanger, near, room, spot} from './cabin-fit.mjs';
import {lit, pieces, plan} from './cabin-first-rule.mjs';
import {OWN} from './cabin-first-own.mjs';
import {fieldsOf, firstPanels, uprights} from '../panels.mjs';
export {CABINS} from './cabin-first-rule.mjs';

export const FIRST = {evidence: 'White Star plan of first-class accommodation, December 1911 (pieces and places); The Shipbuilder 1911, Figs 108 to 111, Olympic (forms)', status: 'sister', ship: 'Olympic'};
const SHUT = {flap: 1, 'stay-head': 1, 'stay-upper': 1, 'stay-lower': 1, tray: 1}, CLOTHS = ['velvet-green', 'velvet-red', 'velvet-blue', 'velvet-brown', 'velvet-rose'];
// A room of our own arrangement has the set of its photograph, whatever its pieces.
export const grade = id => OWN[id]?.grade ?? (pieces(id).some(p => p.code === 'B2' || p.code === 'R') ? 'fine' : 'plain');
const pick = (id, n) => [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261) % 9973 % n;
const PULLMAN = {wide: 1.90, lo: 1.585, hi: 2.285, out: .215}, RACK = {wide: 1.22, lo: 1.44, hi: 1.93, out: .20}, POCKET = {wide: .28, lo: 1.06, hi: 1.25, out: .13, bare: true}, BELL = {wide: .08, out: .035, bare: true};

// Everything with its place in the ship: `put` stands, `hung` hangs, `free` is left for others:
// {push, bell, belts, number, heater}. `lacks`: upper berths of the plan for which there is no wall.
const done = new Map();
export function furnish(id) {
  if (done.has(id)) return done.get(id);
  const P = plan(id), {R, set, n} = P, put = [], hung = [], lacks = [], q = room(R), H = hanger(R, set, b => uprights(b, firstPanels(R.r.d))), fine = grade(id) === 'fine', style = fine ? 'inlaid' : 'plain';
  const add = (list, name, at, more = {}) => list.push({name, at, ...more}), wall = (b, s, z, out = .003) => [...b.at(s, z, out), Math.atan2(b.n[1], b.n[0])];
  const [D] = q.doors, free = {push: null, bell: [], belts: [], number: null, heater: null}, mid = (D.h.a + D.h.b) / 2, door = D.b.at(mid, 0).slice(0, 2);
  // The plate of the switch: on the handle's side of the door, 1.35 up.
  const plate = {wide: .13, lo: 1.24, hi: 1.47, out: .05, bare: true}, s0 = D.handle + Math.sign(D.handle - mid) * .16;
  const got = H.free(D.b, s0, plate) ? H.take(D.b, s0, plate) : H.hang(plate, (b, s) => -near(b, s, D.b.at(D.handle, 0).slice(0, 2)) - (b === D.b ? 0 : .3));
  if (got) free.push = {at: wall(got.b, got.s, 1.35)};
  free.number = {at: D.b.at(mid, 1.72, -.10), note: 'on the leaf, passage side'};

  for (const c of set) {
    const {piece} = c, across = piece.scale && piece.scale !== 1 ? {scale: [1, piece.scale, 1]} : {}, stand = (more = {}) => add(put, 'prop/' + piece.prop, spot(R, c), {...across, with: more});
    if (c.name === 'bed') {
      const [hx, hy] = c.b.at(c.hand > 0 ? c.s1 : c.s0, 0), [fx, fy] = c.b.at(c.hand > 0 ? c.s0 : c.s1, 0), turn = Math.atan2(fy - hy, fx - hx), open = -Math.sin(turn) * c.b.n[0] + Math.cos(turn) * c.b.n[1] > 0 ? 1 : -1;
      const at = [...c.b.at(c.s, 0, SKIRT_OUT + piece.d / 2), turn], bed = {wide: piece.wide, hand: open};
      const own = OWN[id] || {}, frame = own.bed || 'bed-scroll';
      add(put, 'prop/' + frame, at, {with: bed}); add(put, 'prop/bedding-cabin', at, {with: {...bed, bed: 'made', ...(frame === 'bed-lattice' && {frame: 'lattice'}), ...(own.bare?.includes(c.for) && {pillow: false})}});
    }
    if (c.name === 'wash') { if (piece.prop === 'washstand-second') add(put, 'prop/washstand-second', spot(R, c), {with: {plain: true}, ...piece.shut && {pose: SHUT}}); else stand({marble: fine ? 'grey' : 'white'}); }
    if (['dressing', 'desk', 'wardrobe'].includes(c.name)) stand({style});
    if (c.name === 'chest') stand();
    if (c.name === 'wardrobe') free.belts.push({at: spot(R, c, c.s, .25, 2.13), high: +(R.steel - 2.13).toFixed(2), note: 'on the wardrobe'});
    if (c.name === 'sofa') add(put, 'prop/sofa-first', spot(R, c), {with: {long: piece.long, cloth: CLOTHS[pick(id, CLOTHS.length)]}});
    if (c.name === 'chair' || c.name === 'table') add(put, 'prop/' + piece.prop, [...c.xy, R.floor(c.xy[0]), c.turn]);
  }
  // Over the beds: the folding berths first, which need most room, then what hangs beside a pillow.
  const beds = set.filter(c => c.name === 'bed'), over = new Map(), low = hanger(R, set.filter(c => c.name !== 'bed'));
  for (const c of beds.filter(c => c.upper)) {
    const s = [0, .03, -.03].map(v => c.s + v).find(s => R.steel > 2.30 && !lit(c) && H.free(c.b, s, PULLMAN));
    if (s === undefined) { lacks.push(c.for); continue; }
    H.take(c.b, s, PULLMAN); over.set(c, true); add(put, 'prop/berth-pullman', spot(R, {...c, s}, s, .003), {with: {style}});
  }
  for (const c of beds) {
    const head = c.hand > 0 ? c.s1 : c.s0, on = v => head - c.hand * v, pillow = c.b.at(on(.3), 0, .4).slice(0, 2);
    // One push for each who sleeps there, within reach of the pillow (The Shipbuilder 1911, p. 305).
    for (const [z, note] of c.upper ? [[1.30, 'lower berth'], [1.50, 'upper berth']] : [[1.30, 'bed']]) {
      let h = null; for (const v of [0, .06, -.06, .15, -.15]) { h ??= H.hang({...BELL, lo: z + v - .045, hi: z + v + .045}, (b, s) => { const d = near(b, s, pillow); return d < 1.1 && !b.side ? -d : null; }); if (h) { free.bell.push({at: wall(h.b, h.s, z + v), note}); break; } }
    }
    // Between its posts a bed is only .75 high, so the pocket hangs over it, lower than they stand.
    low.hung.splice(0, Infinity, ...H.hung); const s = [.62, .50, .78, .95].map(on).find(s => low.free(c.b, s, POCKET)); if (s !== undefined) { H.take(c.b, s, POCKET); add(hung, 'prop/pocket-wicker', wall(c.b, s, 1.225)); }
    // Figs 108 and 110 have the rack over a bed that stands alone; under a folding berth there is none.
    if (!over.has(c) && R.steel > 2.1) { const s = [c.s, on(.75), on(1.2)].find(s => H.free(c.b, s, RACK)); if (s !== undefined) { H.take(c.b, s, RACK); add(hung, 'prop/rack-first', wall(c.b, s, 1.575)); } }
  }
  // A room too full for that many: the rest go wherever there is a free wall.
  while (free.bell.length < n) { const z = [1.35, 1.50, 1.60, 1.20, 1.70, 1.80, 1.05]; let h = null; for (const v of z) { h = H.hang({...BELL, lo: v - .045, hi: v + .045}, (b, s) => b.side ? null : -Math.min(...beds.map(c => near(b, s, c.b.at(c.s, 0, .4).slice(0, 2))))); if (h) { free.bell.push({at: wall(h.b, h.s, v), note: 'berth'}); break; } } if (!h) break; }

  // The heater before the hooks: it needs the broader wall, low down.
  for (const [wide, hi] of [[.62, .62], [.34, .80]]) { const h = free.heater ? null : H.hang({wide, lo: .06, hi, out: .20}, (b, s) => (b.side ? .2 : 0) + .3 * Math.min(2, near(b, s, door))); if (h) free.heater = {at: wall(h.b, h.s, 0), wide}; }
  // Hooks: up to three by the door or the washstand, one kind in a room: an arm for the hat and two at the
  // sides (Fig. 111, and H1728 on Titanic). There each hangs in the middle of a field of the panelling;
  // only a wall without such a place gets one elsewhere.
  // Wider than a hook is: the heads of wardrobes and washstands stand out .04 beyond their foot.
  const hook = {wide: .24, lo: 1.58, hi: 1.86, out: .13, plate: .033}, seen = [], fields = R.edges.filter(b => !b.side).flatMap(b => fieldsOf(b, firstPanels(R.r.d)).map(([a, e]) => [b, (a + e) / 2]));
  for (let i = 0; i < 3; i++) {
    const good = (b, s) => b.side ? null : (i ? .3 * Math.min(1.5, ...seen.map(v => Math.hypot(...b.at(s, 0).slice(0, 2).map((p, k) => p - v[k])))) : 0) - (i ? .15 : .5) * near(b, s, door);
    const mid = fields.filter(([b, s]) => H.free(b, s, hook)).sort((p, q) => good(...q) - good(...p))[0], h = mid ? H.take(...mid, hook) : H.hang(hook, good);
    if (h) { seen.push(h.b.at(h.s, 0)); add(hung, 'prop/hook-triple-dark', wall(h.b, h.s, 1.775)); }
  }
  { const h = H.hang({wide: .24, lo: 1.44, hi: 1.80, out: .03, bare: true, plate: .115}, (b, s) => -near(b, s, door) + (b === D.b ? .5 : 0)); if (h) add(hung, 'lower/notice', wall(h.b, h.s, 1.62)); }
  const out = {...P, put, hung, free, lacks, grade: fine ? 'fine' : 'plain'}; done.set(id, out); return out;
}

// --- drawing ------------------------------------------------------------------------
export function cabin(s, id) {
  const F = furnish(id), d = F.R.r.d, base = `cabins/${d}/${id}`, put = (g, l) => { for (const {name, at, ...more} of l) g.put(name, ...at, more); };
  const part = (name, title, more, draw) => s.part({id: `${base}/${name}`, name: title, parent: base, region: 'cabins-first', ...FIRST, ...more}, draw);
  const how = F.reading === 'doubt' ? ' This page of the plan is soft: one or more pieces are read with doubt.' : '', gone = [...F.left, ...F.lacks.map(() => 'upper berth')], less = gone.length ? ` Drawn on the plan, but without room here: ${gone.join(', ')}.` : '', far = F.set.filter(c => c.off > .6).length;
  part('furniture', 'Beds, washstand, dressing table, wardrobe', {material: 'store/mahogany', note: `Pieces and places from the plan.${far ? ` ${far} stand more than .60 m from their place there, where our room had no free place nearer.` : ''}${how}${less} Woods, marble and cloth inferred from the grade of the room.`}, g => put(g, F.put));
  if (carpeted(id)) { const {R} = F; part('floor', 'Carpet', {material: 'firstCarpetPlain', status: 'maker', ship: undefined, evidence: 'Piece said to be left over from a C deck stateroom of Titanic, given by a steward of hers: Titanic Historical Society; ZBA3038, Royal Museums Greenwich. Figs 109 to 111 of The Shipbuilder 1911 show a dark carpet with a small figure', note: 'Deep green with a paler trellis. That it lay in every cabin, and the size of the figure, are inferred.'}, g => carpet(g, R.ring, (x, y) => [x, y, R.floor(x) + .004], {seam: Math.min(...R.ring.map(p => p[0])), kind: 'carpetPlain', holes: holesIn(id)})); }
  if (F.hung.length) part('fittings', 'Rack, pocket, hooks and notice', {material: 'store/mahogany', note: 'Kinds from the photographs; that every cabin had them, and where, is inferred.'}, g => put(g, F.hung.map(h => ({...h, at: proud(F.R, h.at)}))));
}
// The six rooms on the boat deck keep the linoleum of that deck.
// Openings of the deck that lie wholly in the room: C 142 has the shaft of the restaurant lift.
export const holesIn = id => { const {d, box: b} = roomOf(id); return ship.cuts.filter(c => c.deck === d && c.a > b[0] && c.b < b[2] && c.lo > b[1] && c.hi < b[3]).map(c => c.outline); };
const carpeted = id => shape(id).r.d !== 'boat';
export const claims = id => ['things', ...carpeted(id) ? ['floor'] : []].map(w => `cabins/${shape(id).r.d}/${id}#${w}`);

// From just inside the door, at eye height, and from the pillow of the first bed.
const SHOWN = ['cabin-a-5', 'cabin-b-26', 'cabin-b-78', 'cabin-c-9', 'cabin-c-15', 'cabin-c-117', 'cabin-c-86', 'cabin-d-34', 'cabin-d-20', 'cabin-e-3'];
export const views = Object.fromEntries(SHOWN.filter(id => roomOf(id)).flatMap(id => {
  const R = shape(id), door = room(R).doors[0]; if (!door) return [];
  const {b, h} = door, eye = b.at((h.a + h.b) / 2, 1.55, .12), [x, y] = R.r.mid, z = R.floor(x), key = 'first-' + id.slice(6), [x0, y0, x1, y1] = R.r.box, far = [[x0, y0], [x0, y1], [x1, y0], [x1, y1]].map(p => p.map((v, k) => v + ([x, y][k] - v) * .22)).filter(p => R.edges.every(e => (p[0] - e.p[0]) * e.n[0] + (p[1] - e.p[1]) * e.n[1] > .15)).sort((p, q) => Math.hypot(q[0] - eye[0], q[1] - eye[1]) - Math.hypot(p[0] - eye[0], p[1] - eye[1]))[0] ?? [x, y];
  return [[key, {name: roomOf(id).name, group: 'First-class cabins', eye, target: [x, y, z + 1.05], fov: 84}], [key + '-in', {name: roomOf(id).name + ', from within', group: 'First-class cabins', eye: [...far, z + 1.45], target: [eye[0], eye[1], z + 1.05], fov: 84}]];
}));
