// Parlour suites: B-51/53/55 and B-52/54/56 with their private promenades,
// and the sitting rooms and bedrooms C-55/57 and C-62/64.
// B-51 follows its own photograph, st0283, Titanic: parlour-b51.mjs. The rest take
// their style from Olympic's rooms in The Shipbuilder 1911, Figs. 95 to 98.
import {place, mix} from '../core.mjs';
import {itemsIn, plan, roomOf} from '../plan.mjs';
import {fill, openings} from '../lights-inside.mjs';
import {baysOf, onFrame, beamsIn} from './steel-rooms.mjs';
import {caseIn, falsely} from '../overhead.mjs';
import * as B51 from './parlour-b51.mjs';
import {roundel} from '../pictures.mjs';
import {sanitary} from '../sanitary.mjs';
import {clearNear} from '../lamp-air.mjs';
import {besideWalls} from '../plant-room.mjs';
import {PI, range, facesOf, face, sheet, rect, arched, oval, frame, frameBand, band, strip, stripBand, free, SKIRT, RAIL, SMALL, BOLD, around, window, casing, door, curtain, pelmet, beam, onCeiling, plate, leafAt, husks} from './restaurant-lib.mjs';

const H32 = B51.PRINT, F = n => `The Shipbuilder 1911, Fig. ${n}`;
const S = {
  adams: {name: 'Adams', ev: H32, status: 'photograph', wood: 'restCream', carved: 'restCreamCarved', field: 'restCream', gilt: 'restCream', floor: 'restLozRed', drape: 'restBlue', edge: 'restCream', panels: 'double', rail: .80, light: 'restaurant/sconce', cornice: 'flute'},
  seize: {name: 'Louis Seize', ev: F(95), status: 'sister', wood: 'restCream', carved: 'restGiltCarved', field: 'restCream', gilt: 'restCream', floor: 'restLozGreen', drape: 'restRose', edge: 'restGilt', panels: 'notch', rail: .74, light: 'restaurant/sconce', cornice: 'leaf', beams: true},
  empire: {name: 'Empire', ev: F(97), status: 'sister', wood: 'restCream', carved: 'restCreamCarved', field: 'restCream', gilt: 'restCream', floor: 'restLozBlue', drape: 'restBlue', edge: 'restGilt', panels: 'double', rail: .74, light: 'restaurant/sconce', cornice: 'flute'},
  georgian: {name: 'Georgian', ev: F(98), status: 'sister', wood: 'restCream', carved: 'restCreamCarved', field: 'restCream', gilt: 'restCream', floor: 'restLozGreen', drape: 'restChintz', edge: 'restCream', panels: 'notch', rail: .76, light: 'restaurant/sconce', cornice: 'leaf', ring: true},
  quatorze: {name: 'Louis Quatorze', ev: F(96), status: 'sister', wood: 'restSatin', carved: 'restGiltCarved', field: 'restSatin', gilt: 'restGilt', floor: 'restLozRed', drape: 'restRose', edge: 'restGilt', panels: 'arch', rail: .72, light: 'restaurant/sconce', cornice: 'cove'},
  plain: {name: 'painted', ev: 'The Shipbuilder 1911, Figs. 91 and 92', status: 'inferred', wood: 'restCream', carved: 'restCream', field: 'restCream', gilt: 'restCream', floor: 'restLozGreen', panels: 'double', rail: .80, cornice: 'plain'},
};
const PORT = 'b-service-vestibule-suite-port', STAR = 'b-service-vestibule-suite-starboard';
const LIST = [
  ['cabin-b-51', 'adams'], ['cabin-b-53', 'empire'], ['cabin-b-55', 'georgian'], ['cabin-b-52', 'seize'], ['cabin-b-54', 'georgian'], ['cabin-b-56', 'empire'],
  ['cabin-c-55', 'quatorze'], ['cabin-c-62', 'quatorze'], ['cabin-c-57', 'empire'], ['cabin-c-64', 'georgian'],
  ['b-service-197', 'plain'], ['b-service-198', 'plain'], ['b-service-199', 'plain'], ['b-service-200', 'plain'], [PORT, 'plain'], [STAR, 'plain'],
  ['b-private-promenade-suites-observed-bath-1', 'bath'], ['b-private-promenade-suites-observed-bath-2', 'bath'], ['b-private-promenade-suites-observed-wc-1', 'bath'], ['b-private-promenade-suites-observed-wc-2', 'bath'],
];
export const SUITE_ROOMS = LIST.map(([id]) => id);

// A loose chair at a round table with something close behind it stands with its seat under the cloth.
// The plan draws all four of B-52 drawn out, and the one between table and cabinet shut the way from
// the door on the passage to that on the promenade (note 61). That such chairs were moved about:
// B-51 as photographed, where none stands as the plan has it (st0283). How far in is inferred.
export const pushedIn = (i, items, clear = 1.0, seat = .78) => {
  const t = i.kind === 'carmine' && items.find(t => (t.kind === 'round' || t.kind === 'parlourTable') && Math.hypot(t.x - i.x, t.y - i.y) < 1.2); if (!t) return i;
  const l = Math.hypot(i.x - t.x, i.y - t.y), u = [(i.x - t.x) / l, (i.y - t.y) / l], close = items.some(o => { const dx = o.x - i.x, dy = o.y - i.y, d = Math.hypot(dx, dy); return o !== i && o !== t && d < clear && (dx * u[0] + dy * u[1]) / d > .8; });
  return close ? {...i, x: t.x + u[0] * seat, y: t.y + u[1] * seat} : i;
};

export function suites(s) {
  s.part({id: 'restaurant/suites', name: 'Parlour suites', parent: 'restaurant', material: 'restCream', evidence: 'General arrangement, B and C decks', status: 'measured'});
  for (const [id, style] of LIST) style === 'bath' ? bathroom(s, id) : room(s, id, S[style]);
}

// The six parlours and bedrooms of B: plaster at 2.53 between the beams, and every beam cased.
// B-51 by its picture; the other five by the rule of board #2718, inferred, +-.04: all the rooms
// of Titanic on B that were photographed agree on it (out/suites-b/joint.txt). C and the small
// rooms stand at the plate until each has a height (board #2695).
const ON_B = /^cabin-b-5[1-6]$/, heightOf = (id, Q) => ON_B.test(id) ? B51.B51.flat : Q.H;
const across = r => ON_B.test(r.id) ? beamsIn(r.box[0], r.box[2], .30) : spread(r);
const spread = r => { const [a, , b] = r.box, n = b - a > 4.5 ? 3 : 2; return range(a, b, n).slice(1, -1).map(onFrame); };
function room(s, id, k) {
  const r = roomOf(id), C = r.d === 'C', Q = facesOf(id, w => C && Math.abs(w.p[1]) > 13.9 && Math.abs(w.q[1]) > 13.9 ? .13 : .05), H = heightOf(id, Q), at = Q.at, base = 'restaurant/' + id, items = itemsIn(id), small = r.area < 8;
  const P = (n, o) => ({parent: base, status: k.status, ...(k.status === 'sister' ? {ship: 'Olympic'} : {}), evidence: k.ev, material: k.wood, id: base + '-' + n, ...o});
  s.part({id: base, name: r.name, parent: 'restaurant/suites', material: k.wood, evidence: `General arrangement, ${r.d} deck`, status: 'measured', note: `Drawn in the ${k.name} style. ${k.status === 'photograph' ? '' : 'Which style this room had is not recorded, so the choice is inferred.'}`});
  s.part(P('floor', {name: 'Carpet', material: k.floor}), g => g.fill(Q.ring, ([x, y]) => at(x, y, .005), {step: .45, uv: ([x, y]) => [x - r.mid[0], y - r.mid[1]]}));
  s.part(P('ceiling', {name: 'Ceiling', material: 'restPlaster'}), g => {
    g.fill(Q.ring, ([x, y]) => at(x, y, H), {flip: true, step: .4}); if (small) return; const [x0, y0, x1, y1] = r.box, o = {w: .15, d: .11, wood: 'restCream', carved: 'restCreamCarved', k: k.cornice === 'flute' ? 3 : 1};
    // B-51: st0283 has a cased beam at x 154.55, over the after part of the forward window, and
    // the steel has one at 154.53. An earlier reading of the same print had missed it and took
    // the beams for false ones under a lining at 2.43. So on B they are the steel, each cased.
    const xs = across(r), n = xs.length + 1, B = ON_B.test(id); if (B) o.d = caseIn(id, H);
    if (id === 'cabin-b-51') return B51.beams(g, at, [x0, y0 + .055, x1, y1 - .055], xs, o.d);
    for (const x of xs) { beam(g, at(x, y0 + .06, H), at(x, y1 - .06 - (C && y1 > 13 ? .08 : 0), H), o); }
    if (!B) falsely('moulded beams of ' + id, 'two or three wide bays under the plate, by Olympic’s rooms; which steel they would case is not known', {d: r.d, xs});
    if (k.beams) for (const t of [1 / 3, 2 / 3]) beam(g, at(x0 + .06, mix(y0, y1, t), H), at(x1 - .06, mix(y0, y1, t), H), {...o, d: .09, w: .12});
    if (k.ring || k.panels === 'arch') { g.mat('restGarland'); for (const [u, v] of baysOf(x0, x1, xs)) { const cx = (u + v) / 2, a = (v - u) * .34, b = Math.min(1.5, (y1 - y0) * .3); onCeiling(g, range(2 * PI, 0, 40).slice(0, -1).map(t => at(cx + a * Math.cos(t), r.mid[1] + b * Math.sin(t), H - .001)), .09, 0, {closed: true}); } }
  });
  s.part(P('walls', {name: `${k.name} panelling`}), g => { for (const w of Q.walls) g.at(w.m, () => id === 'cabin-b-51' ? B51.walls(g, w, H) : wall(g, w, H, k, {small, C, id, r})); });
  if (id === 'cabin-b-51') s.part(P('curtains', {name: 'Curtains', material: 'restBlue', note: 'Form and length by the print, stuff and colour not known'}), g => { const w = Q.walls[0]; g.at(w.m, () => B51.curtains(g, w)); });
  if (id === 'cabin-b-51') s.part(P('hangings', {name: 'Lamps, medallion and plates', material: 'restGilt', note: 'The lamps are stand-ins, the picture in the medallion too'}), g => { const w = Q.walls[1]; g.at(w.m, () => B51.hangings(g, w)); });
  else s.part(P('cornice', {name: 'Cornice'}), g => cornice(g, around(Q, 0), H, k));
  if (!small) s.part(P('lights', {name: 'Ceiling light', material: 'restGilt'}), g => { const B = baysOf(r.box[0], r.box[2], across(r)), [a, b] = B[B.length >> 1]; for (const [x, y] of [clearNear(...at((a + b) / 2, r.mid[1], H - .004), .3)]) { g.put('restaurant/bowl', ...at(x, y, H - .004)); g.lamp(at(x, y, H - .34), [1, .74, .46], 8, .1); } });
  else s.part(P('lights', {name: 'Ceiling light', material: 'restGilt'}), g => { const m = clearNear(...at(...r.mid, H - .004)); g.put('restaurant/globe', ...at(...m, H - .004)); g.lamp(at(...m, H - .22), [1, .74, .46], 3, .05); });
  if (!items.length) return;
  s.part({id: base + '-furniture', name: 'Furniture', parent: base, material: 'restMahogany', evidence: `General arrangement, ${r.d} deck. Forms from ${k.ev}`, status: 'measured', note: 'Places from the plan. Forms of pieces that no figure shows are inferred'}, g => {
    const white = k === S.georgian, chair = k === S.adams ? 'shield' : k === S.quatorze ? 'high-chair' : 'tapestry-chair', put = (n, i, a) => g.put('restaurant/' + n, ...at(i.x, i.y), a);
    const deskAt = [];
    for (const i of id === 'cabin-b-51' ? B51.placed(items) : items.map(i => pushedIn(i, items))) { const a = i.angle + PI / 2;
      if (/^bed/.test(i.kind)) g.put('restaurant/shade', ...at(i.x, i.y), i.angle, {scale: [2.6, i.kind === 'bedstead' ? 1.6 : 1.0, .6]});
      if (i.kind === 'bedstead') put(white ? 'bed-wide-white' : 'bed-wide', i, i.angle); else if (i.kind === 'bed') put(white ? 'bed-white' : 'bed', i, i.angle);
      else if (i.kind === 'wash') sanitary(g, i, at(i.x, i.y, .005)[2], r.d, Math.max(...RAIL.map(p => p[0])) + .002); else if (i.kind === 'toiletTable') put('toilet', i, a); else if (i.kind === 'wardrobe') put('wardrobe', i, a);
      else if (i.kind === 'silk' || i.kind === 'suiteSofa') put(k === S.adams || white ? 'settee' : 'settee-rose', i, a);
      else if (i.kind === 'round' || i.kind === 'parlourTable') { put(k === S.adams ? 'parlour-table-white' : 'parlour-table', i, i.angle); if (k !== S.adams && g.props) g.put('prop/vase-flowers', ...at(i.x, i.y, .74), i.angle, {with: {seed: 1 + LIST.findIndex(([n]) => n === id) % 3}}); /* in B-51 the cloth is bare, st0283 */ g.put('restaurant/shade', ...at(i.x, i.y), 0, {scale: [1.2, 1.2, 1]}); }
      else if (['carmine', 'rose', 'shieldChair', 'cane'].includes(i.kind)) { const easy = i.kind === 'carmine' && Math.abs(Math.sin(i.angle * 2)) > .2; put(easy ? 'easy' : chair, i, a); }
      else if (i.kind === 'writing') { put(k === S.quatorze ? 'desk-satin' : 'desk', i, a); deskAt.push([i, a]); } else if (i.kind === 'cabinet') put(k === S.quatorze ? 'cabinet-satin' : 'cabinet', i, a); else if (i.kind === 'posy') besideWalls(g, put('palm', i, i.angle), Q.ring); else if (i.kind === 'low') put('low-table', i, i.angle); }
    if (id === 'cabin-b-51') for (const [x, y, a] of B51.CHAIRS) put('shield', {x, y}, a);
    for (const [i, a] of deskAt) { const y = .5, p = at(i.x - .1 * Math.cos(a) - y * Math.sin(a), i.y - .1 * Math.sin(a) + y * Math.cos(a), .963 + .0); g.put('restaurant/lamp-desk', ...p, 0); g.lamp([p[0], p[1], p[2] + .30], [1, .72, .42], 1.6, .05); }
  });
  const hearthAt = items.find(i => /hearth/i.test(i.kind));
  if (hearthAt) s.part(P('chimneypiece', {name: 'Chimneypiece', material: 'restCream', note: k === S.adams ? 'Read from the photograph' : 'White chimneypiece as in the figure, simplified'}), g => { const w = Q.walls[1], c = Math.abs(hearthAt.y - w.p[1]); g.at(w.m, () => { if (id !== 'cabin-b-51') return hearth(g, c, k, H); B51.hearth(g, c); B51.clock(g, c); B51.glass(g, c); }); });
}

function cornice(g, p, H, k) {
  const o = {closed: true, step: .5}, z = H - .20; g.mat(k.wood);
  if (k.cornice === 'plain') { g.mould([[0, z + .06], [.02, z + .066], [.03, z + .10], [.06, z + .14], [.065, H]], p, o); return; }
  g.mould([[0, z - .06], [.012, z - .054], [.016, z - .042], [.006, z - .034], [0, z - .03]], p, o); g.mould([[0, z], [.022, z + .006], [.022, z + .024]], p, o);
  if (k.cornice === 'cove') { g.mould([[.022, z + .024], [.03, z + .06], [.055, z + .10], [.10, z + .135], [.15, z + .15], [.155, H]], p, o); return; }
  g.mould([[.045, z + .085], [.06, z + .09], [.075, z + .12], [.10, z + .14], [.105, z + .165], [.12, H]], p, o); g.mat(k.carved); band(g, p, [.022, z + .024], [.045, z + .085], k.cornice === 'leaf' ? 1 : 3, o);
}

function wall(g, w, H, k, {small, C, id, r}) {
  const l = w.l, shell = C && Math.abs(w.p[1]) > 13.8 && Math.abs(w.q[1]) > 13.8, z1 = H - .30; g.mat(k.field);
  const ports = shell ? openings('C', w.p, w.q, [-(w.q[1] - w.p[1]) / l, (w.q[0] - w.p[0]) / l], r.floor, {hi: H - .32}) : [], ops = [...w.ops.map(o => o.type === 'window' ? {...o, hi: Math.min(o.hi, H - .32)} : o), ...ports].sort((a, b) => a.a - b.a);   // H1732: blank wall between the curtains and the cornice
  sheet(g, l, H - .02, ops); g.mat(k.wood); for (const [a, b] of free(l, w.ops, 0, .085)) strip(g, a, b, 0, SKIRT);
  const chimney = id === 'cabin-b-51' || id === 'cabin-b-52' ? w.i === 1 : false;
  for (const [a, b] of free(l, ops, k.rail, .06)) { strip(g, a, b, k.rail, RAIL); }
  for (const o of ops) {
    if (o.type === 'door') { g.mat(k.floor); doorway(g, o); }
    g.mat(k.wood);
    if (o.type === 'door') { const across = o.b - o.a > .85; casing(g, o, 0, .08, .024); door(g, o, {wood: k.wood, trimMat: k.gilt, leaves: 1, panels: 2, light: false}); void across; if (!small) { g.mat(k.wood); g.mould([[0, 0], [.02, .008], [.045, .028], [.05, .04], [0, .045]], [[o.b + .10, 0, o.hi + .09], [o.a - .10, 0, o.hi + .09]]); } continue; }
    if (o.type === 'port') { sideLight(g, o, k); lower(g, o.a, o.b, k.rail - .07, k); continue; }
    window(g, o, {d: .048, wood: k.wood, cols: 1, rows: 2, bar: .03, thick: .024}); casing(g, o, 0, .05, .02);
    lower(g, o.a, o.b, Math.min(k.rail, o.lo) - .06, k);
    // Looped curtains below a small carved cornice (st0283).
    const e = .07, top = Math.min(o.hi + .03, H - .36); g.mat(k.drape); curtain(g, o.a - e, o.a + (o.b - o.a) * .48, o.lo - .06, top, .03, {folds: 3, deep: .03, tie: -1, tieAt: mix(o.lo, o.hi, .35), band: k.drape}); curtain(g, o.b - (o.b - o.a) * .48, o.b + e, o.lo - .06, top, .034, {folds: 3, deep: .03, tie: 1, tieAt: mix(o.lo, o.hi, .35), band: k.drape}); pelmet(g, o.a - e - .01, o.b + e + .01, top + .01, .01, {drop: k.panels === 'arch' ? .22 : .12, out: .075, mat: k === S.adams ? 'restCream' : k.drape, edge: k.edge});
  }
  const hx = chimney ? Math.abs(7.457 - Math.abs(w.p[1])) : 0, blocks = chimney ? [{a: hx - .98, b: hx + .98, lo: 0, hi: 9}] : [];
  for (const [p, q] of free(l, [...ops.map(o => o.type === 'port' ? {...o, lo: 0} : o), ...blocks], [.17, z1], .085)) {
    const a = p + .05, b = q - .05, s = b - a; if (s < .16) continue; const T = small ? .8 : 1.05, n = Math.max(1, Math.round(s / T)), G = .09, W = (s - (n - 1) * G) / n;
    for (let i = 0; i < n; i++) { const x = a + i * (W + G); lower(g, x, x + W, k.rail - .07, k); upper(g, x, x + W, k.rail + .07, z1, k, small); if (!small && W > .55 && k.light && (i + w.i) % 2 === 0 && w.l > 3) { g.put(k.light, x + W / 2, .004, 1.66, PI / 2); g.lamp([x + W / 2, .17, 1.76], [1, .70, .46], 1.8, .05); } else if (!small && W > .55 && k === S.adams) medallion(g, x + W / 2, 1.60); }
  }
  if (chimney) { g.mat(k.gilt); frame(g, rect(hx - .90, k.rail + .07, hx + .90, z1), .001, BOLD); for (const e of [-1, 1]) lower(g, hx + e * .80 - .10, hx + e * .80 + .10, k.rail - .07, k); }
}
// Floor under a door, from this face to just past the middle of the wall.
function doorway(g, o) { g.quad([o.a, -.07, .003], [o.b - o.a, 0, 0], [0, .09, 0]); }
function lower(g, a, b, z, k) { if (b - a < .1 || z < .3) return; g.mat(k.gilt); frame(g, rect(a, .17, b, z), .001, SMALL); }
function upper(g, a, b, z0, z1, k, small) {
  g.mat(k.gilt); const W = b - a;
  if (k.panels === 'double') { frame(g, rect(a, z0, b, z1), .001, SMALL); if (W > .35 && !small) frame(g, rect(a + .05, z0 + .05, b - .05, z1 - .05), .001, [[0, 0], [-.003, .006], [-.009, .006], [-.012, 0]]); }
  else if (k.panels === 'notch') { frame(g, rect(a, z0, b, z1, .06), .001, SMALL); if (W > .3) for (const x of [a + .03, b - .03]) for (const z of [z0 + .03, z1 - .03]) g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [x, .001, z], flip: false}, () => g.turn([[.024, 0], [.020, .008], [.010, .006], [.006, .012], [0, .013]], 12)); if (W > .35) { g.mat(k.carved); frameBand(g, rect(a + .05, z0 + .05, b - .05, z1 - .05, .05), .001, 0, -.022, 3, {h: .007}); g.mat(k.gilt); } }
  else { const p = arched(a, z0, b, z1, Math.min(.16, W * .3)); frame(g, p, .001, BOLD.map(([u, v]) => [u * .8, v])); if (W > .35) { frame(g, arched(a + .06, z0 + .06, b - .06, z1 - .06, Math.min(.13, W * .25)), .001, [[0, 0], [-.003, .006], [-.009, .006], [-.012, 0]]); const c = (a + b) / 2; for (let i = -3; i <= 3; i++) leafAt(g, [c, .012, z1 - .06], [Math.sin(i * .42), 0, Math.cos(i * .42)], [Math.cos(i * .42), 0, -Math.sin(i * .42)], .10 - Math.abs(i) * .008, .035, [0, 1, 0], false); } }
}
function medallion(g, x, z) { g.mat('restCream'); frame(g, oval(x, z, .145, .145, 28), .001, [[0, 0], [-.004, .018], [-.02, .022], [-.034, .012], [-.05, .014], [-.055, .004]]); roundel(g, 'medalAdam', oval(x, z, .095, .095, 24), .005); }
function sideLight(g, o, k) { // The side light in its box (lights-inside.mjs), with curtains.
  fill(g, o, {mat: k.wood, trim: null}); g.mat(k.wood); casing(g, o, 0, .05, .02);
  const e = .10, top = o.hi + .05; g.mat(k.drape); curtain(g, o.a - e, o.a + .06, o.lo - .30, top, .025, {folds: 3, deep: .03, tie: -1, tieAt: o.lo - .02, band: k.drape}); curtain(g, o.b - .06, o.b + e, o.lo - .30, top, .025, {folds: 3, deep: .03, tie: 1, tieAt: o.lo - .02, band: k.drape}); pelmet(g, o.a - e - .02, o.b + e + .02, top + .01, .01, {drop: .15, out: .075, mat: k.drape, edge: k.edge});
}

// Chimneypiece about x = c on the wall, 1.52 m over the shelf and 1.14 high.
function hearth(g, c, k, H) {
  const D = .20, W = .70, z = 1.10; g.mat('restCream');
  // Jambs with a leaf drop on each, frieze with flutes and a tablet, shelf.
  for (const s of [-1, 1]) { const x = c + s * (W - .09); g.box([x - .09, 0, 0], [x + .09, D, .84], {bevel: .004, skip: '-y-z'}); g.box([x - .10, 0, 0], [x + .10, D + .015, .10], {bevel: .004, skip: '-y-z'}); g.at(place(0, D, 0), () => { frame(g, rect(x - .062, .14, x + .062, .80), 0, SMALL); g.at(place(x, .001, .75), () => husks(g, 8, .54, .055)); }); }
  g.box([c - W, 0, .84], [c + W, D, 1.03], {bevel: .004, skip: '-y'}); g.box([c - .16, 0, .84], [c + .16, D + .02, 1.03], {bevel: .004, skip: '-y'}); g.mould([[0, 0], [.014, .008], [.014, .02], [0, .026]], [[c + W - .18, D, .84], [c - W + .18, D, .84]]);
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const x = c + s * (.19 + i * .036); g.box([x - .010, D, .875], [x + .010, D + .008, .995], {skip: '-y', bevel: .003}); } for (const s of [-1, 1]) g.at(place(c + s * (W - .09), D, .935), () => { frame(g, oval(0, 0, .055, .055, 18), 0, SMALL); });
  g.at(place(c, D + .021, .935), () => { for (const s of [-1, 1]) { g.tube(range(0, 1, 16).map(t => { const q = .045 * (1 - t * .8), w = PI + s * t * 9; return [s * .07 + q * Math.cos(w), .004, q * Math.sin(w)]; }), .006, 5); leafAt(g, [0, .003, 0], [s * .8, 0, .6], [.6 * s, 0, -.8], .05, .03, [0, 1, 0], false); } });
  g.mould([[0, 1.03], [.010, 1.035], [.018, 1.055], [.05, 1.07], [.06, 1.085], [.085, 1.095], [.09, 1.115], [.082, z + .035], [-.02, z + .035]], [[c + W, 0, 0], [c + W, D, 0], [c - W, D, 0], [c - W, 0, 0]].map(p => p)); g.quad([c - W - .06, 0, z + .034], [2 * W + .12, 0, 0], [0, D + .07, 0]);
  // Marble slips, brass frame and grate, tiled hearth, fender.
  g.mat('restBreccia'); face(g, c - W + .18, .0, c - .22, .84, .09); face(g, c + .22, 0, c + W - .18, .84, .09); face(g, c - .22, .74, c + .22, .84, .09); g.mat('brass'); g.mould([[.03, 0], [.03, .02], [.01, .028], [0, .012], [0, 0]], [[c - .19, 0], [c - .19, .72], [c + .19, .72], [c + .19, 0]].map(([x, v]) => [x, .09, v]), {up: [0, 1, 0]});
  g.mat('soot'); face(g, c - .19, 0, c + .19, .72, .012); for (const s of [-1, 1]) g.quad(s < 0 ? [c - .19, .012, 0] : [c + .19, .012, 0], s < 0 ? [0, .08, 0] : [0, 0, .72], s < 0 ? [0, 0, .72] : [0, .08, 0]); g.mat('grate'); g.box([c - .19, .03, .50], [c + .19, .10, .72], {bevel: .01, skip: '-y'}); for (let i = 0; i < 5; i++) g.tube([[c - .18, .10, .20 + i * .045], [c, .135, .20 + i * .045], [c + .18, .10, .20 + i * .045]], .008, 6); for (const s of [-1, 1]) g.box([c + s * .18 - .015, .06, 0], [c + s * .18 + .015, .13, .46], {bevel: .005}); g.mat('soot'); for (let i = 0; i < 16; i++) g.at(place(c - .14 + (i % 6) * .056, .06 + (i % 3) * .02, .21 + (i % 4) * .04), () => g.turn([[0, -.03], [.03, -.012], [.034, .012], [0, .03]], 6));
  g.mat('marble'); g.box([c - W, 0, .004], [c + W, .42, .02], {bevel: .004}); g.mat('brass'); g.mould([[0, 0], [.012, .004], [.012, .11], [.018, .12], [.010, .13], [-.006, .13], [-.006, 0]], [[c + W, D, .02], [c + W, .42, .02], [c - W, .42, .02], [c - W, D, .02]]);
  // Clock.
  if (g.props) g.put('prop/clock-mantel', c, .115, z + .0345, PI / 2);      // the one of B-51, its feet on the shelf
  // Glass over the shelf, upright. The oval one of B-51 is in parlour-b51.mjs.
  { const top = Math.min(2.16, H - .42), p = arched(c - .42, z + .10, c + .42, top, .10); g.mat('mirror'); plate(g, p, .008); g.mat('restGilt'); frame(g, p, .004, BOLD.map(([u, v]) => [u + .046, v])); for (let i = -4; i <= 4; i++) leafAt(g, [c + i * .02, .02, top + .01], [Math.sin(i * .35), .1, Math.cos(i * .35)], [Math.cos(i * .35), 0, -Math.sin(i * .35)], .13 - Math.abs(i) * .012, .04, [0, 1, 0], false); }
}

function bathroom(s, id) {
  const r = roomOf(id), Q = facesOf(id), H = heightOf(id, Q), at = Q.at, base = 'restaurant/' + id, ev = 'General arrangement, B deck', items = itemsIn(id);
  s.part({id: base, name: r.name, parent: 'restaurant/suites', material: 'whiteTile', evidence: ev, status: 'inferred', note: 'Finish of the private bathrooms is inferred: tiled floor and dado, painted wall'}, g => {
    g.mat('floorTile'); g.fill(Q.ring, ([x, y]) => at(x, y, .005), {step: .4}); g.mat('restCream'); g.fill(Q.ring, ([x, y]) => at(x, y, H), {flip: true, step: .4});
    for (const w of Q.walls) g.at(w.m, () => { g.mat('whiteTile'); sheet(g, w.l, 1.40, w.ops, {rows: [.1, .7]}); g.mat('restCream'); g.fill([[0, 1.4], [w.l, 1.4], [w.l, H - .01], [0, H - .01]], ([u, v]) => [u, 0, v], {flip: true, holes: w.ops.map(o => [o.a, 1.4, o.b, o.hi])}); for (const [a, b] of free(w.l, w.ops, 1.4, .07)) strip(g, a, b, 1.40, RAIL); for (const o of w.ops) { g.mat('floorTile'); doorway(g, o); g.mat('restCream'); casing(g, o, 0, .07, .022); door(g, o, {wood: 'restCream', leaves: 1}); } });
    g.mat('restCream'); g.mould([[0, H - .10], [.02, H - .09], [.035, H - .05], [.06, H - .02], [.065, H]], around(Q, 0), {closed: true});
    const m = clearNear(...at(...r.mid, H - .004)); g.put('restaurant/globe', ...at(...m, H - .004)); g.lamp(at(...m, H - .22), [1, .74, .46], 3.4, .05);
    for (const i of items) sanitary(g, i, at(i.x, i.y, .005)[2], r.d);
  });
  void stripBand;
}
