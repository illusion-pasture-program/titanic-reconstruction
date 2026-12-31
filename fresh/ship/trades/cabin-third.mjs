// The cabins of third class, the rooms of the crew, and what the single cabins of the crew
// still wanted: drawn. Which rooms, what they get and where it stands is cabin-third-rule.mjs.
// Byron's cabin, two others and two rooms of the crew stand in lower-third and lower-crew.
//
// Walls, floor and the bare steel overhead stay as cabins.mjs and ceilings.mjs have them.
import {hang} from '../bare-steel.mjs';
import {over} from '../overhead.mjs';
import {furnish as fixture} from '../furnish.mjs';
import {THIRD_PANELS, uprights} from '../panels.mjs';
import {itemsIn} from '../plan.mjs';
import {SKIRT_OUT, hanger, near, outline, meet, room, spot} from './cabin-fit.mjs';
import {CABINS, MEN, THIRD, heldIn, lot, plan, wants} from './cabin-third-rule.mjs';
export {CABINS} from './cabin-third-rule.mjs';

const SISTER = {evidence: 'Byron, third-class cabin of Olympic (Historic England BL24990/053); White Star booklet of Olympic and Titanic; sale list of Olympic, 1935, lots 2786 to 2875; Plates IV and V for berths and basins', status: 'sister', ship: 'Olympic'};
const CREW = {evidence: 'Sale list of Olympic, 1935, lots 2187 to 2880, for what stood in the rooms of the crew; Plates IV and V for the number of men', status: 'sister', ship: 'Olympic'};
// The lowest foot of the listed beams over an outline: R.steel is the depth of one beam of the
// room, and others of it are up to .03 deeper.
const footOver = (d, P) => { const [X, Y] = [0, 1].map(k => P.map(p => p[k])); return Math.min(Infinity, ...over(d, Math.min(...X) - .06, Math.max(...X) + .06).beams.filter(b => b.y0 < Math.max(...Y) && b.y1 > Math.min(...Y)).map(b => b.foot)); };
const middle = P => [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length), HOOK = {wide: .11, lo: 1.58, hi: 1.86, out: .12, plate: .022}, BULB = [1, .72, .42];

// Everything with its place: `put` stands, `hung` hangs; `free` is left for others:
// {push, bell, belts, number}. Neither third class nor crew is known to have had a push.
const done = new Map();
export function furnish(id) {
  if (done.has(id)) return done.get(id);
  const P = plan(id), {R, set, kind, n} = P, put = [], hung = [], lamps = [], q = room(R), all = kind === 'single' ? [...heldIn(id), ...set] : set, H = hanger(R, all, kind === 'third' ? b => uprights(b, THIRD_PANELS) : null);
  const add = (list, name, at, more = {}) => list.push({name, at, ...more}), wall = (b, s, z, out = .003) => [...b.at(s, z, out), Math.atan2(b.n[1], b.n[0])];
  const on = (c, out = 0) => { const [x, y] = [c.x - Math.sin(c.a) * out, c.y + Math.cos(c.a) * out]; return [x, y, R.floor(x)]; };
  // No partition stands at the ship's side: nothing hangs there.
  const up = (o, prefer) => R.steel < o.hi + .05 ? null : H.hang(o, (b, s) => b.side ? null : prefer(b, s), kind === 'men' && n > 6 ? .12 : .03);
  const [D] = q.doors, mid = (D.h.a + D.h.b) / 2, door = D.b.at(mid, 0).slice(0, 2), free = {push: null, bell: null, belts: [], number: {at: D.b.at(mid, 1.72, -.10), note: 'on the leaf, passage side'}};
  const basin = set.find(c => c.name === 'basin'), W = kind === 'men' ? wants(id) : null;

  // What stands along a wall, and what stands free with its middle at x, y.
  const stood = (c, prop, more = {}, about = false) => add(put, prop, c.b ? about ? [...spot(R, c, c.s, SKIRT_OUT + c.piece.d / 2 - .005)] : spot(R, c) : [...on(c), c.a + (about ? Math.PI / 2 : 0)], more);
  for (const [i, c] of set.entries()) {
    if (c.name === 'berths') {
      const d = c.b ? c.piece.d - SKIRT_OUT : c.piece.d, hand = c.b ? c.hand : c.piece.hand, scale = [+(d / .614).toFixed(3), +Math.min(1, (c.piece.l - .006) / 1.83).toFixed(3), 1], more = {with: {hand, ...!c.b && {free: true}}, ...(scale[0] < .999 || scale[1] < .999) && {scale}};
      add(put, 'prop/berths-third', c.b ? spot(R, c) : [...on(c, -d / 2), c.a + Math.PI / 2], more);
      const foot = c.b ? c.b.at(hand > 0 ? c.s0 + .14 : c.s1 - .14, 0, .05) : on(c); for (const z of [.655, 1.42]) free.belts.push({at: [foot[0], foot[1], foot[2] + z], note: `at the foot of the ${z < 1 ? 'lower' : 'upper'} berth`});
    }
    if (c.name === 'basin') { const linen = [-1, 1].every(k => H.free(c.b, c.s + k * .355, {wide: .15, lo: .55, hi: 1.12, out: .06})); stood(c, 'prop/basin-third', linen ? {} : {with: {linen: 'glasses'}}); if (linen) for (const k of [-1, 1]) H.take(c.b, c.s + k * .355, {wide: .15, lo: .5, hi: 1.15, out: .06}); }
    if (c.name === 'iron') { add(put, 'prop/berths-crew', [...on(c), c.a], {with: {...c.piece.single && {single: true}, slept: ['01', '00', '10', '12'][(lot(id, 4) + i * 3) % 4]}}); free.belts.push({at: [c.x, c.y, R.floor(c.x) + 1.3], note: 'on the upper berth'}); }
    if (c.name === 'plain') { const it = itemsIn(id).find(v => v.id === c.piece.item); put.push({item: {...it, x: c.x, y: c.y}, name: it.kind, at: [c.x, c.y, R.floor(c.x) + .004, c.a]}); }
    if (c.name === 'lockers') stood(c, 'prop/lockers-crew', {with: {cols: c.piece.cols}});
    if (c.name === 'chest') stood(c, 'prop/chest-crew', {with: {wood: W?.k === 'petty' ? 'mahogany' : 'paint'}});
    if (c.name === 'table') stood(c, 'prop/table-crew', {with: {long: c.piece.l}}, true);
    if (c.name === 'form') stood(c, 'prop/form-deal', {with: {long: c.piece.l}}, true);
    if (c.name === 'flap') add(put, 'prop/flap-seat-third', spot(R, c, c.s, .004));
    if (c.name === 'chair') add(put, 'prop/chair-cane', spot(R, c, c.s, SKIRT_OUT + .30));
    if (c.name === 'ladder') { const [x, y, z, t] = spot(R, c, c.s, SKIRT_OUT + .21); add(put, 'lower/ladder', [x, y, z, t + Math.PI]); }
  }
  const hooks = (many, name, best, z = 1.74) => { let got = 0; for (; got < many; got++) { const h = up(HOOK, best); if (!h) break; add(hung, name, wall(h.b, h.s, z)); } return got; };
  // Not all in one row: a hook keeps off those that hang there.
  const apart = (b, s) => .3 * Math.min(1.2, ...H.hung.filter(v => v.b === b).map(v => Math.abs(v.s - s)));

  if (kind === 'third') {
    if (basin) {
      const o = {wide: .30, lo: 1.64, hi: 2.01, out: .03}, b = basin.b; let s = basin.s;
      if (R.steel > 2.05 && H.free(b, s, o)) { H.take(b, s, o); add(hung, 'prop/mirror-third', wall(b, s, 1.82)); } else { const h = up(o, (b, t) => -near(b, t, middle(basin.poly))); if (h) add(hung, 'prop/mirror-third', wall(h.b, h.s, 1.82)); }
      // The slotted box at the foot of the end wall: under the basin in the booklet.
      for (const w of [.60, .45]) if (!b.side && !set.some(c => c !== basin && meet(c.poly, outline(b, s - w / 2, s + w / 2, 0, .06))) && s - w / 2 > 0 && s + w / 2 < b.l) { add(hung, 'lower/vent', wall(b, s, .004), {scale: [1, w, 1]}); break; }
      hooks(2, 'prop/hook-double-dark', (b, s) => { const d = near(b, s, middle(basin.poly)); return -d; });
    } else { const h = up({wide: .30, lo: 1.42, hi: 1.80, out: .03}, (b, s) => -near(b, s, door)); if (h) add(hung, 'prop/mirror-third', wall(h.b, h.s, 1.60)); }
    hooks(Math.max(0, n - (basin ? 2 : 0)), 'prop/hook-double-dark', (b, s) => apart(b, s) - .2 * near(b, s, door));
    // One shelf to a cabin, over the berths: high enough for the head of who lies there.
    { const o = {wide: .61, lo: 1.98, hi: 2.19, out: .16}, h = up(o, (b, s) => -.3 * near(b, s, middle(set[0].poly))) ?? up({...o, lo: 1.62, hi: 1.95}, (b, s) => -.2 * near(b, s, door)); if (h) add(hung, 'prop/bracket-shelf', wall(h.b, h.s, h.lo + .13)); }
    if (!lot(id, 4, 'notice')) { const h = up({wide: .24, lo: 1.44, hi: 1.80, out: .03, bare: true, plate: .115}, (b, s) => -near(b, s, door)); if (h) add(hung, 'lower/notice', wall(h.b, h.s, 1.62)); }
    // Battens under the beams over the head of a berth, at the left in Byron's picture.
    const c = set.find(v => v.name === 'berths' && v.b); if (n > 3 && c && R.steel > 2.15) { const s = c.hand > 0 ? c.s1 - .02 : c.s0 + 1.02, at = c.b.at(s, R.steel - .024, .004); add(hung, 'lower/rack', [at[0], at[1], Math.min(at[2], footOver(R.r.d, [c.b.at(s, 0, .004), c.b.at(s - 1, 0, .004), c.b.at(s, 0, .61), c.b.at(s - 1, 0, .61)]) - .024), Math.atan2(c.n[1], c.n[0]) - Math.PI / 2]); }
  } else if (W) {
    for (let i = 0; i < W.mirrors; i++) { const h = up({wide: .34, lo: 1.36, hi: 1.84, out: .03}, (b, s) => apart(b, s) * 3 - .1 * near(b, s, door)); if (h) add(hung, 'prop/mirror-crew', wall(h.b, h.s, 1.60)); }
    for (let i = 0; i < (W.k === 'deck' ? Math.round(n / 7) : W.k === 'petty' ? 1 : 0); i++) { const h = up({wide: .54, lo: 1.55, hi: 1.99, out: .14}, (b, s) => apart(b, s) - .1 * near(b, s, door)); if (h) add(hung, 'prop/bracket-shelf', wall(h.b, h.s, 1.62), {with: {tiers: 2}}); }
    // On every fourth hook a jacket: that a watch below hung its things up is inferred.
    let i = 0; for (; i < Math.ceil(W.hooks / 4); i++) { const h = up({wide: .44, lo: .88, hi: 1.86, out: .20}, (b, s) => apart(b, s) - .02 * near(b, s, door)); if (!h) break; add(hung, 'lower/crewhook', wall(h.b, h.s, 1.74)); add(hung, W.k === 'deck' && i % 2 ? 'lower/oilskin' : 'lower/jacket', wall(h.b, h.s, 1.72)); }
    hooks(W.hooks - i, 'lower/crewhook', (b, s) => apart(b, s) - .03 * near(b, s, door));
    if (/deck|engine/.test(W.k)) set.filter(c => c.name === 'iron').forEach((c, k) => { if (k % 2 === 0) add(put, 'lower/boots', [c.x + Math.cos(c.a) * .5, c.y + Math.sin(c.a) * .5, R.floor(c.x + Math.cos(c.a) * .5), c.a + Math.PI / 2]); });
  } else {
    if (!itemsIn(id).some(i => i.kind === 'wash')) { const h = up({wide: .34, lo: 1.36, hi: 1.84, out: .03}, (b, s) => -near(b, s, door)); if (h) add(hung, 'prop/mirror-crew', wall(h.b, h.s, 1.60)); }
    hooks(2 * Math.min(2, n), 'lower/crewhook', (b, s) => apart(b, s) - .2 * near(b, s, door));
  }

  // One bare bulb over the clear floor; in a large room one to every fifteen square metres.
  if (kind !== 'single') {
    const xs = R.ring.map(p => p[0]), ys = R.ring.map(p => p[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), cols = Math.max(1, Math.round(w / 4)), rows = Math.max(1, Math.round(h / 4));
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const at = cols * rows === 1 ? middle(R.ring) : [Math.min(...xs) + w * (i + .5) / cols, Math.min(...ys) + h * (j + .5) / rows]; let best = null; P.walk.cells((x, y) => { const v = Math.hypot(x - at[0], y - at[1]); if (!best || v < best.v) best = {v, x, y}; }); if (best && best.v < 2.2 && !lamps.some(l => Math.hypot(l[0] - best.x, l[1] - best.y) < 1.8)) lamps.push([best.x, best.y]); }
    if (!lamps.length) lamps.push(middle(R.ring));
  }
  const out = {...P, put, hung, lamps, free}; done.set(id, out); return out;
}

// --- drawing ------------------------------------------------------------------------
export function cabin(s, id) {
  const F = furnish(id), {R, kind} = F, d = R.r.d, base = `cabins/${d}/${id}`, third = kind === 'third', of = third ? SISTER : CREW;
  const part = (name, title, more, draw) => s.part({id: `${base}/${name}`, name: title, parent: base, region: 'cabins-third', ...of, ...more}, draw);
  const put = (g, l) => { for (const {name, at, item, ...more} of l) if (item) fixture(g, item, at[2], at[3]); else g.put(name, ...at, more); };
  if (F.put.length) part('furniture', third ? 'Berths and basin' : 'Berths, lockers and forms', {material: third ? 'store/mahogany-dark' : 'store/galvanised', note: third ? 'Berths and basins stand where Plate IV or V has them, moved only as far as walls and the door ask. A flap seat in one cabin of three, and a form in rooms for six, are inferred places for things the sources name.' : 'The plates give the number of men and draw no berths here: how the berths stand is inferred. What else stands here is taken from the sale list by the number and rating of the men; each place is inferred.'}, g => put(g, F.put));
  if (F.hung.length || F.lamps.length) part('fittings', third ? 'Glass, hooks, shelf and lamp' : 'Hooks, glass and lamps', {material: 'store/gunmetal', note: 'Kinds and numbers by the pictures and the sale list; places inferred.'}, g => {
    put(g, F.hung);
    for (const [x, y] of F.lamps) { const h = hang(d, R.r, x, y), z = R.floor(h.x) + R.h - h.drop; g.put('lower/bulb', h.x, h.y, z, 0); g.lamp([h.x, h.y, z - .10], BULB, third ? 1.3 : 1.8, .035, {joint: [h.x, h.y, z]}); }
  });
}
// The single cabins keep their fixtures and their lamp.
export function claims(id) { const at = `cabins/${plan(id).R.r.d}/${id}#`; return plan(id).kind === 'single' ? [] : ['lamp', 'things'].map(w => at + w); }

// Two, four and six berths, the berths forward on G, the men: from the door, and from a berth.
const SHOWN = {'f-aft-room-001': 'four', 'g-forward-CB-5': 'g', 'd-watch-s': 'firemen', 'e-first-class-stewards-quarters': 'stewards', 'e-seamen-quarters': 'seamen'};
{ const six = THIRD.find(id => plan(id).set.filter(c => c.name === 'berths').length === 3 && plan(id).set.some(c => c.name === 'form')); if (six) SHOWN[six] = 'six'; const eight = THIRD.find(id => plan(id).set.filter(c => c.name === 'berths').length === 4); if (eight) SHOWN[eight] = 'eight'; const two = THIRD.find(id => { const n = plan(id).set.map(c => c.name).join(); return n === 'berths,basin,flap'; }); if (two) SHOWN[two] = 'two'; const petty = MEN.find(id => wants(id).k === 'petty'); if (petty) SHOWN[petty] = 'petty'; }
export const views = Object.fromEntries(Object.entries(SHOWN).filter(([id]) => CABINS.includes(id)).flatMap(([id, name]) => {
  const {R, set, walk, kind} = plan(id), [{b, h}] = room(R).doors, m = middle(R.ring), group = kind === 'third' ? 'Third-class cabins' : 'Rooms of the crew', title = R.r.name, eye = b.at((h.a + h.b) / 2, 1.55, .12); let far = null;
  walk.cells((x, y) => { const v = Math.hypot(x - eye[0], y - eye[1]); if (!far || v > far.v) far = {v, x, y}; });
  const bed = set.filter(c => /berths|iron/.test(c.name)).at(-1), at = middle(bed.poly), z = R.floor(at[0]), aim = kind === 'third' ? m : [far.x, far.y];
  return [['third-' + name, {name: title, group, eye, target: [aim[0], aim[1], R.floor(aim[0]) + 1.2], fov: 84}], ['third-' + name + '-berth', {name: title + ', from a berth', group, eye: [far ? far.x : at[0], far ? far.y : at[1], z + 1.35], target: [...b.at((h.a + h.b) / 2, 1.0, .1)], fov: 84}]];
}));
