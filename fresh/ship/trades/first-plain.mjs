// The plain first-class cabin on C, as a pattern: `plain(s, id, options)` lines
// any room of plan.mjs whose sides are straight, whatever its size, doors and
// side lights. Add a room by one line in PLAIN.
//
// Sale list of 1935, Olympic (lots 3743 to 3756, board #968): "oak painted
// panelled walls, with 3 ft oak dado, and oak doors and fittings, about 52 ft
// run by 4 ft high, and the painted wood ceiling". So oak to .91 and white
// painted panels for four feet over it, to 2.13; frieze and cornice above.
// The list prints B for these rooms; stencils on surviving panels say C.
import {place, mix} from '../core.mjs';
import {roomOf, itemsIn, plan} from '../plan.mjs';
import {baysOf, beamsIn} from '../rooms/steel-rooms.mjs';
import {range, facesOf, face, sheet, rect, frame, strip, free, casing, curtain, plate, beam, around, SMALL} from '../rooms/restaurant-lib.mjs';
import {fill, openings} from '../lights-inside.mjs';
import {PI, hung as hungSilk, leaf, sill, lining, carpet} from './first-kit.mjs';

const EV = 'Sale list of 1935, lots 3743 to 3756 (board #968)', OAK = {wood: 'firstOak', line: 'firstLine', orn: false, lock: 'firstNickel', knob: 'firstIvory'};
export const DADO = .914, TOP = 2.134, CEIL = 2.565, CLEAR = 2.37;
// The outer wall stands .23 in from the shell: the lining of the plating,
// hull/inside, lies .12 in, and a side light needs a recess of .08 before it.
// `own`: doors on this room's own piece, as [wall, number]. The leaves of the
// others belong to the room behind them. `hung`: edge with the hinges; a third word in `own` for one door.
// C-76 to the lobby: a leaf hung inboard in The Shipbuilder and NARA 5722336, and nobody else to hang it.
export const PLAIN = {'cabin-c-76': {own: [[0, 0], [1, 1, 'a']], hung: 'b'}, 'cabin-c-98': {own: [[0, 0]], hung: 'b', from: -1}};      // `from`: corner of the view, 1 forward, -1 aft
export const takesOf = id => ['wall', 'door', 'floor', 'lamp', 'things', 'shell'].map(p => `cabins/C/${id}#${p}`);
export const viewsOf = () => Object.fromEntries(Object.entries(PLAIN).map(([id, {from = 1}]) => { const r = roomOf(id), [x0, , x1, y1] = r.box, z = r.floor(r.mid[0]) + 1.6; return ['first-' + id.slice(6).replace('-', ''), {name: `${id.slice(6).toUpperCase()}, a plain cabin`, group: 'First-class cabins', eye: [from > 0 ? x1 - .55 : x0 + .55, r.box[1] + .55, z], target: [mix(x0, x1, from > 0 ? .35 : .65),mix(r.box[1], y1, .75), z - .55], fov: 74}]; }));

export function plain(s, id, {own = [], hung = 'b'} = {}) {
  const r = roomOf(id), side = w => Math.abs(w.p[1]) > 13.8 && Math.abs(w.q[1]) > 13.8, Q = facesOf(id, w => side(w) ? .23 : .05), at = Q.at, base = 'first/' + id.replace('cabin-', ''), items = itemsIn(id);
  const P = (n, o) => ({id: `${base}-${n}`, parent: base, material: 'firstOak', evidence: EV, status: 'sister', ship: 'Olympic', ...o});
  s.part({id: base, name: `First-class cabin ${id.slice(6).toUpperCase()}`, parent: 'first', material: 'firstPaint', evidence: EV, status: 'sister', ship: 'Olympic', note: 'Plain type. That this room of Titanic was of the type of the same number in Olympic is inferred'});
  s.part(P('floor', {name: 'Carpet', material: 'firstCarpetPlain', status: 'maker', ship: undefined, evidence: 'Piece said to be left over from a C deck stateroom of Titanic, given by a steward of hers: Titanic Historical Society; ZBA3038, Royal Museums Greenwich (board: gaps-makers, first real colours)', note: 'Deep green with a paler trellis. That it lay in this very room, and the size of the figure, are inferred'}), g => carpet(g, Q.ring, (x, y) => at(x, y, .005), {seam: Q.ring[0][0], kind: 'carpetPlain'}));
  s.part(P('walls', {name: 'Oak dado and painted panels', note: 'Heights from the list. Division into tall panels after a surviving Olympic cabin (board #1094 and next)'}), g => { for (const w of Q.walls) g.at(w.m, () => wall(g, w, r, side(w.w), own, hung)); });
  const [x0, , x1] = r.box, bays = baysOf(x0, x1, beamsIn(x0, x1, .3)), reach = Q.walls.map(w => w.p);
  s.part(P('ceiling', {name: 'Painted wood ceiling', material: 'firstPaint', note: 'Boards between cased beams, one to each frame, inferred; lowest point .37 under the deck above'}), g => {
    g.fill(Q.ring, ([x, y]) => at(x, y, CEIL), {flip: true, step: .4}); const lo = Math.min(...reach.map(p => p[1])), hi = Math.max(...reach.map(p => p[1]));
    // Where a line across the ship at x meets the inner and the outer wall.
    const end = (x, y) => { for (const {p, q} of Q.walls) if (Math.abs(q[0] - p[0]) > 1 && (p[0] - x) * (q[0] - x) < 0) { const t = p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]); if (Math.abs(t - y) < .5) return t; } return y; };
    for (const [x] of bays.slice(1)) { beam(g, at(x, end(x, lo) + .045, CEIL), at(x, end(x, hi) - .045, CEIL), {w: .15, d: CEIL - CLEAR, wood: 'firstPaint'}); }
    g.mat('firstJoint'); for (const [a, b] of bays) { for (let x = a + .22; x < b - .15; x += .19) { const u = end(x, lo) + .05, v = end(x, hi) - .05, z = at(x, 0, CEIL)[2]; g.quad([x - .003, v, z - .0012], [.006, 0, 0], [0, u - v, 0], {step: .4}); } }
    g.mat('firstPaint'); g.mould([[0, CEIL - .075], [.008, CEIL - .070], [.014, CEIL - .045], [.034, CEIL - .020], [.045, CEIL - .014], [.045, CEIL]], around(Q, 0), {closed: true, step: .5});
  });
  s.part(P('lights', {name: 'Lamps', material: 'firstLine', status: 'inferred', ship: undefined, evidence: 'Forms from H1728; places by likeness'}), g => { const c = [mix(...bays[Math.floor(bays.length / 2)], .5), r.mid[1]]; g.put('first/bowl-small', ...at(...c, CEIL)); g.lamp(at(...c, CEIL - .10), [1, .74, .46], 3.0, .06); });
  s.part(P('furniture', {name: 'Furniture', material: 'firstOakUp', note: 'Places from the plan of Titanic. Pieces from the lots of plain rooms, #976; their exact forms are not pictured'}), g => {
    const DESK = /toilet|desk|writing/i, CHAIR = /chair|cane|rose|carmine/i;
    for (const i of items) { const a = i.angle + PI / 2, put = (k, turn = a) => g.put('first/' + k, ...at(i.x, i.y), turn);
      if (i.kind === 'bedstead') put('bed-oak-wide', i.angle); else if (i.kind === 'bed') put('bed-oak', i.angle); else if (i.kind === 'wash') put('wash-oak'); else if (i.kind === 'wardrobe') put('wardrobe-oak'); else if (DESK.test(i.kind)) put('dressing-oak'); else if (/settee|sofa|silk/i.test(i.kind)) put('settee-oak'); else if (CHAIR.test(i.kind)) put('chair-oak'); }
    const desk = items.find(i => DESK.test(i.kind)); if (desk && !items.some(i => CHAIR.test(i.kind))) { const a = desk.angle + PI / 2; g.put('first/chair-oak', ...at(desk.x + .62 * Math.cos(a), desk.y + .62 * Math.sin(a)), a + PI); }
    // A bracket by the pillow of each bed, on the wall along it.
    for (const i of items.filter(i => /^bed/.test(i.kind))) { let best; const c = Math.cos(i.angle), t = Math.sin(i.angle);
      for (const w of Q.walls) { const e = [(w.q[0] - w.p[0]) / w.l, (w.q[1] - w.p[1]) / w.l], u = (i.x - w.p[0]) * e[0] + (i.y - w.p[1]) * e[1], d = Math.abs((i.y - w.p[1]) * e[0] - (i.x - w.p[0]) * e[1]), along = c * e[0] + t * e[1]; if (Math.abs(along) > .8 && d < 1.1 && (!best || d < best.d)) best = {w, d, u: u - Math.sign(along) * .62}; }
      if (best) g.at(best.w.m, () => { g.put('first/bracket', best.u, .002, 1.64, PI / 2); for (const j of [-1, 1]) g.lamp([best.u + j * .09, .10, 1.62], [1, .74, .46], .9, .045); }); }
  });
}

function wall(g, w, r, shell, own, hung) {
  const l = w.l, doors = w.ops, holes = shell ? openings('C', w.p, w.q, w.n ?? [-(w.q[1] - w.p[1]) / l, (w.q[0] - w.p[0]) / l], r.floor, {hi: CLEAR - .06}) : [], ops = [...doors, ...holes].sort((a, b) => a.a - b.a);
  // Points close together: a run whose only points are its ends, in a corner
  // and behind a curtain, is dark along its whole length.
  g.step = Math.min(g.step, .22);
  // One sheet to the dado, one over it.
  g.mat('firstOak'); sheet(g, l, DADO, doors);
  g.mat('firstPaint'); g.at(place(0, 0, DADO), () => sheet(g, l, CEIL - DADO, ops.map(o => ({...o, lo: Math.max(0, (o.lo ?? 0) - DADO), hi: o.hi - DADO})), {rows: [.03, .3, .7, 1.1, 1.3]}));
  const F = free(l, doors, .3, .078);
  for (const [a, b] of F) { g.mat('firstOak'); strip(g, a, b, 0, [[0, 0], [.018, 0], [.018, .11], [.012, .124], [0, .13]]); strip(g, a, b, DADO, [[0, -.050], [.007, -.046], [.009, -.022], [.020, -.012], [.026, 0], [.022, .010], [0, .012]]); }
  g.mat('firstPaint'); for (const [a, b] of free(l, ops, TOP, .055)) strip(g, a, b, TOP, [[0, -.020], [.009, -.015], [.014, 0], [.010, .010], [0, .014]]);
  // Panels: a low one of oak and a tall one of paint over it, about .5 wide.
  for (const [a, b] of F) { const W = b - a; if (W < .16) continue; const n = Math.max(1, Math.round(W / .52)), G = .075;
    for (let i = 0; i < n; i++) { const p = mix(a, b, i / n) + G / 2, q = mix(a, b, (i + 1) / n) - G / 2, hit = holes.filter(o => o.a < q + .05 && o.b > p - .05), z1 = hit.length ? Math.min(...hit.map(o => o.lo)) - .10 : TOP - .065;
      g.mat('firstOak'); frame(g, rect(p, .185, q, DADO - .095), 0, [[0, 0], [-.004, .008], [-.012, .009], [-.022, .002], [-.030, .0006]]); g.mat('firstPaint'); if (z1 - DADO > .25) frame(g, rect(p, DADO + .062, q, z1), 0, [[0, 0], [-.003, .007], [-.010, .008], [-.018, .002]]); } }
  for (const [j, o] of doors.entries()) {
    // Short panel over the door, as in the surviving cabin.
    g.mat('firstPaint'); frame(g, rect(o.a, TOP + .05, o.b, CEIL - .12), 0, SMALL); g.mat('firstOak'); casing(g, o, 0, .075, .024); sill(g, o, 'carpetPlain');
    const mine = own.find(([a, b]) => a === w.i && b === j);
    if (mine) { lining(g, o, OAK, -.10, 0); leaf(g, o, OAK, OAK, mine[2] ?? hung, {low: .22, mid: [.80, .965]}); }
  }
  for (const o of holes) light(g, o);
  // Fittings of the list. Their places are inferred.
  if (!shell && F.length) { const [a, b] = F.slice().sort((p, q) => q[1] - q[0] - p[1] + p[0])[0], c = mix(a, b, .5 / Math.max(1, Math.round((b - a) / .52))); if (w.i === 1) g.put('first/notice', c, .003, 1.52, PI / 2); if (w.i === 0) { g.put('first/hook-plated', c, .003, 1.72, PI / 2); } }
}
// The side light in its box (lights-inside.mjs), with a pair of short curtains on a rod.
function light(g, o) {
  fill(g, o, {mat: 'firstPaint', trim: null}); g.mat('firstPaint'); casing(g, o, 0, .05, .02);
  const e = .09, top = o.hi + .10; g.mat('brass'); g.tube([[o.a - e - .03, .045, top], [o.b + e + .03, .045, top]], .007, 8, {caps: true}); for (const u of [o.a - e, o.b + e]) g.tube([[u, 0, top], [u, .045, top]], .006, 6);
  hungSilk(g, () => { for (const [p, q] of [[o.a - e, o.a + .07], [o.b - .07, o.b + e]]) curtain(g, p, q, o.lo - .16, top - .004, .03, {folds: 3, deep: .028}); });
}
