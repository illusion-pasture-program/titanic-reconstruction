// Every second-class cabin, and the cabins of E that were sold as first or second: what stands
// and hangs in them, drawn. Which rooms, what they get and where the furniture stands is
// cabin-second-rule.mjs; how a room is fitted is cabin-fit.mjs.
// The two rooms after the photographs stand in lower-second.mjs.
import {facing} from '../steel.mjs';
import {above} from '../plan.mjs';
import {shape, walls, floor, steelwork, lights, beamsOf, range, vented, SECOND} from './lower-kit.mjs';
import {SKIRT_OUT, hanger, meet, near, room, spot} from './cabin-fit.mjs';
import {DEEP, JOINT, LONG, middle, pillow, plan} from './cabin-second-rule.mjs';
export {CABINS} from './cabin-second-rule.mjs';

export const RAIL = 2.235;
const SHUT = {flap: 1, 'stay-head': 1, 'stay-upper': 1, 'stay-lower': 1, tray: 1}, CASED = .14;

// Everything with its place in the ship: `put` stands, `hung` hangs, `rods` carry curtains, and
// `free` is left for others: {push, bell, belts, number, heater}. crew/briefs/cabin-second.md.
const done = new Map();
export function furnish(id) {
  if (done.has(id)) return done.get(id);
  const P = plan(id), {R, set, kind, n} = P, put = [], hung = [], rods = [], q = room(R), H = hanger(R, set);
  const add = (list, name, at, more = {}) => list.push({name, at, ...more});
  const [D] = q.doors, free = {push: null, bell: [], belts: [], number: null, heater: null}, mid = (D.h.a + D.h.b) / 2, door = D.b.at(mid, 0).slice(0, 2);
  const wall = (b, s, z, out = .003) => [...b.at(s, z, out), Math.atan2(b.n[1], b.n[0])];
  // The plate with switch and push: on the handle's side of the door, 1.35 up.
  const plate = {wide: .13, lo: 1.24, hi: 1.47, out: .05, bare: true}, s0 = D.handle + Math.sign(D.handle - mid) * .16;
  const got = H.free(D.b, s0, plate) ? H.take(D.b, s0, plate) : H.hang(plate, (b, t) => -near(b, t, D.b.at(D.handle, 0).slice(0, 2)) - (b === D.b ? 0 : .3));
  if (got) free.push = {at: wall(got.b, got.s, 1.35)};
  free.number = {at: D.b.at(mid, 1.72, -.10), note: 'on the leaf, passage side'};

  for (const c of set) {
    const w = c.piece.wide;
    if (/^berths/.test(c.name)) {
      const head = c.hand > 0 ? c.s1 : c.s0, on = v => head - c.hand * v, thin = c.piece.d < DEEP;
      add(put, 'prop/berths-second', spot(R, c, on(LONG / 2 + .006)), {with: {hand: c.hand}, ...thin && {scale: [c.piece.d / DEEP, 1, 1]}});
      if (w) { const s = on(LONG + .012 + JOINT + w / 2); add(put, 'prop/wardrobe-second', spot(R, c, s), {with: {wide: w, ...thin && {deep: +(c.piece.d - .03).toFixed(3)}}}); free.belts.push({at: spot(R, c, s, .33, 2.03), high: +(R.steel - 2.03).toFixed(2), note: 'on the wardrobe'}); }
      rods.push({c, d: c.d + .045, m: on(.95), ends: [[on(.02), 'berth', -c.hand]]});
      for (const z of [.94, 1.86]) if (z < R.steel - .2) free.bell.push({at: wall(c.b, on(.72), z), note: z < 1.2 ? 'lower berth' : 'upper berth'});
      free.belts.push({at: spot(R, c, on(LONG - .12), SKIRT_OUT + .02, 1.36), note: 'against the wall at the foot of the upper berth'}, {at: spot(R, c, on(LONG - .12), SKIRT_OUT + .02, .50), note: 'against the wall at the foot of the lower berth'});
      // Wall tidies by the pillows, about three to a cabin in the list.
      for (const z of [.98, 1.74]) if (z < 1.2 || !q.ports.some(p => p.b === c.b && Math.abs((p.h.a + p.h.b) / 2 - on(.42)) < .4)) { H.take(c.b, on(.42), {wide: .24, lo: z - .18, hi: z + .06, out: .06}); add(hung, 'lower/tidy', wall(c.b, on(.42), z)); }
    }
    if (c.name === 'wash') add(put, 'prop/washstand-second', spot(R, c), {with: {plain: true}, ...c.piece.shut && {pose: SHUT}});
    if (c.name === 'sofa') { add(put, 'prop/sofa-berth-second', spot(R, c)); rods.push({c, d: SKIRT_OUT + .89, m: c.s, ends: [[c.s0 + .006, 'sofa', 1], [c.s1 - .006, 'sofa', -1]]}); }
    if (c.name === 'wardrobe') { add(put, 'prop/wardrobe-second', spot(R, c), {with: {wide: w, deep: c.piece.deep}}); free.belts.push({at: spot(R, c, c.s, .25, 2.03), high: +(R.steel - 2.03).toFixed(2), note: 'on the wardrobe'}); }
    if (c.name === 'seat') add(put, 'prop/flap-seat-second', spot(R, c, c.s, .004), c.piece.up ? {pose: {seat: 1}} : {});
    if (c.name === 'chair') add(put, 'prop/chair-cane', spot(R, c, c.s, SKIRT_OUT + .30));
    if (c.name === 'ladder') { const [x, y, z, t] = spot(R, c, c.s, SKIRT_OUT + .21); add(put, 'lower/ladder', [x, y, z, t + Math.PI]); }
  }
  // At the washstand, on its right as in E 90 or, where that is a corner, on its left: the
  // jug on its hook, the ring for a glass, the towel.
  const w = set.find(c => c.name === 'wash');
  // What a curtain takes up, drawn back at `s` to the side `k`: .38 along the rod, .07 to each hand of it. At the sofa none is drawn to
  // an end where the washstand stands: 68 hung through its top. Nor does the jug hang in one.
  const cloth = (r, s, k) => (r.c.name === 'sofa' ? [[-.04, -.18], [.56, -.18], [.56, .18], [-.04, .18]] : [[.0, -.07], [.38, -.07], [.38, .07], [.0, .07]]).map(([u, v]) => r.c.b.at(s + k * u, 0, r.d + v).slice(0, 2));
  // The one at the berths is drawn to the pillow (E 89, E 90), or to the foot where the washstand stands before the pillow.
  const solid = set.filter(c => /^(wardrobe|ladder|wash)$/.test(c.name)).map(c => c.poly).filter(Boolean);
  // Nor to where the steps to the upper berth stand (one in D did). And one at the sofa whose end lies in the frame of the door is pushed back
  // from it along the rod, as in E 2 (seven in E stood .03 in the door).
  const steps = set.filter(c => c.name === 'ladder').map(c => { const [x, y, , t] = spot(R, c, c.s, SKIRT_OUT + .21), e = Math.cos(t), f = Math.sin(t); return [[-.22, -.18], [.06, -.18], [.06, .18], [-.22, .18]].map(([u, v]) => [x + u * e - v * f, y + u * f + v * e]); });
  const frame = [[D.h.a - .06, -.1], [D.h.b + .06, -.1], [D.h.b + .06, .08], [D.h.a - .06, .08]].map(([u, v]) => D.b.at(u, 0, v).slice(0, 2)), hangs = (r, s, k) => [[-.02, -.07], [.4, -.07], [.4, .07], [-.02, .07]].map(([u, v]) => r.c.b.at(s + k * u, 0, r.d + v).slice(0, 2));
  for (const r of rods) if (r.c.name === 'sofa') r.ends = r.ends.map(([s, on, k]) => { let t = 0; while (t < .12 && meet(hangs(r, s + k * t, k), frame)) t += .02; return [s + k * t, on, k]; });
  for (const r of rods) { const clear = ([s, , k]) => !meet(cloth(r, s, k), w.poly) && (r.c.name !== 'sofa' ? !steps.some(p => meet(cloth(r, s, k), p)) : !solid.some(p => meet(cloth(r, s, k), p))); if (r.c.name !== 'sofa' && !clear(r.ends[0])) { const [s, on, k] = r.ends[0]; r.ends = [[s + k * (LONG - .04), on, -k]]; } r.ends = r.ends.filter(clear); for (const [s, , k] of r.ends) H.keep.push({foot: .4, top: 2.2, poly: cloth(r, s, k)}); }
  for (const [name, wide, lo, hi, z, off, more] of [['lower/jug', .20, 1.60, 1.93, 1.77, .10], ['lower/ring', .10, .85, .97, .90, .06], ['lower/towel', .24, .02, .84, .84, .06, {scale: [1, .8, .8]}]]) {
    const o = {wide, lo, hi, out: .14}, at = [w.s1 + off, w.s0 - off].find(s => H.free(w.b, s, o)), h = at !== undefined ? H.take(w.b, at, o) : H.hang(o, (b, s) => { const d = near(b, s, middle(w)); return d < 1.15 ? -d : null; });
    if (h) add(hung, name, wall(h.b, h.s, z, more ? .012 : .003), more);
  }
  // No hook and no notice behind a gathered curtain. The jug hangs close to one in E 90.
  for (const r of rods) for (const [s, , k] of r.ends) { const a = r.c.b.at(s + k * .17, 0, r.d).slice(0, 2), sq = [[-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2]].map(([u, v]) => [a[0] + u, a[1] + v]); H.keep.push({foot: .4, top: 2.2, poly: sq}); }
  // Hooks. A row of three by the door is seen in the glass of E 90, dark; the list has six
  // triple and three single ones to a cabin.
  const one = {wide: .11, lo: 1.58, hi: 1.86, out: .12}, row = H.hang({...one, wide: .35}, (b, s) => -near(b, s, door) + (b === D.b ? .4 : 0));
  if (row) for (const k of [-1, 0, 1]) add(hung, 'prop/hook-double-dark', wall(row.b, row.s + k * .12, 1.72));
  for (let i = row ? 0 : -3; i < (set.some(c => c.piece.wide) ? 2 : 4); i++) { const h = H.hang(one, (b, s) => b.side ? -3 : .3 * Math.min(1.5, ...H.hung.filter(v => v.b === b).map(v => Math.abs(v.s - s))) - .2 * near(b, s, door)); if (h) add(hung, i < 0 ? 'prop/hook-double-dark' : 'lower/hook', wall(h.b, h.s, 1.74)); }
  { const h = H.hang({wide: .24, lo: 1.44, hi: 1.80, out: .03, bare: true}, (b, s) => -near(b, s, door) + (b === D.b ? .5 : 0)); if (h) add(hung, 'lower/notice', wall(h.b, h.s, 1.62)); }
  if (!vented(id) && D.h.hi + CASED < R.steel - .15) add(hung, 'lower/slide', wall(D.b, mid, Math.min(2.18, R.steel - .20)));
  // A heater, where a room was first class too: .62 broad, or an upright one of .34 where that finds no wall.
  if (kind === 'convertible') for (const [wide, hi] of [[.62, .62], [.34, .80]]) { const h = free.heater ? null : H.hang({wide, lo: .06, hi, out: .20}, (b, s) => b.side ? .2 : -.05 * s); if (h) free.heater = {at: wall(h.b, h.s, 0), wide}; }
  // The luggage rack of battens hangs from the beams over the foot of the upper berth, in the
  // rooms for four: the list has one to every other cabin.
  if (n > 3 && R.steel > 2.15) { const B = set[0], past = B.piece.wide ? B.piece.wide + JOINT : 0, s = B.hand > 0 ? B.s0 + past + 1.02 : B.s1 - past - .02; add(hung, 'lower/rack', [...B.b.at(s, R.steel - .024, .004), Math.atan2(B.n[1], B.n[0]) - Math.PI / 2]); }
  const out = {...P, put, hung, rods, free}; done.set(id, out); return out;
}

// --- drawing ------------------------------------------------------------------------
export function kinds(s) {
  s.kind('cabin/rod', {label: 'Curtain rod', material: 'lowerBase', ...SECOND, note: 'Dark rod with brass ends, 1.86 long: length inferred.'}, g => { const R = .93; g.step = 9;
    g.mat('store/brass-browned~0'); g.tube([[0, -R + .03, 0], [0, R - .03, 0]], .013, 6); g.mat('store/brass-polished'); for (const k of [-1, 1]) g.tube([[0, k * (R - .035), 0], [0, k * R, 0]], .0165, 6, {caps: true}); });
  for (const [name, k] of [['cabin/rings', 1], ['cabin/rings-m', -1]]) s.kind(name, {label: 'Curtain rings', material: 'lowerBase', ...SECOND}, g => { g.step = 9; g.mat('store/brass-browned~0'); for (let i = 0; i < 6; i++) g.tube(range(0, 2 * Math.PI, 7).map(t => [.02 * Math.cos(t), k * (.05 + i * .024 + .003 * Math.sin(i * 5)), -.008 + .022 * Math.sin(t)]), .0028, 3); });
  // One metre of it, stretched to the deck.
  s.kind('cabin/stem', {label: 'Hanger of the curtain rod', material: 'store/brass-polished', ...SECOND}, g => { g.step = 9; g.mat('store/brass-polished'); g.tube([[0, 0, 0], [0, 0, 1]], .008, 6); });
  s.kind('cabin/stem-foot', {label: 'Foot of the hanger', material: 'store/brass-polished', ...SECOND}, g => { g.step = 9; g.mat('store/brass-polished'); g.turn([[.012, -.034], [.018, -.024], [.036, -.012], [.038, 0]], 8); });
}
// Rod, hangers, rings and cloth along the wall of `c`, d out of it, the rod's middle at m.
// `ends`: where cloth is drawn to, of which sort, and to which side it lies.
export function curtains(g, R, {c, d, m, ends}, beams = beamsOf(R)) {
  const t = Math.atan2(c.b.n[1], c.b.n[0]); g.put('cabin/rod', ...c.b.at(m, RAIL, d), t);
  for (const q of [m - .51, m + .63]) { const [x, y, z] = c.b.at(q, RAIL, d), top = R.floor(x) + (beams.some(v => Math.abs(v - x) < .11) ? R.steel : R.h); if (top - z > .02) g.put('cabin/stem', x, y, z, 0, {scale: [1, 1, top - z]}); g.put('cabin/stem-foot', x, y, top, 0); }
  for (const [q, on, hand] of ends) { const [x, y, z] = c.b.at(q, 0, d); g.put('prop/curtain-second', x, y, z, t, {with: {on, hand}}); g.put(hand > 0 ? 'cabin/rings' : 'cabin/rings-m', x, y, z + RAIL, t); }
}
export function cabin(s, id) {
  const F = furnish(id), {R} = F, base = `cabins/${R.r.d}/${id}`, part = (name, title, more, draw) => s.part({id: `${base}/${name}`, name: title, parent: base, region: 'cabins-second', ...SECOND, ...more}, draw), put = (g, l) => { for (const {name, at, ...more} of l) g.put(name, ...at, more); };
  part('lining', 'White panelling, lattice linoleum, beams', {material: 'lowerWhite', note: 'Bays with canted heads, reeded cornice and lattice floor after E 89 and E 90; that every cabin had them is inferred. The beams stand where the list of steel has them.'}, g => { walls(g, R, {style: () => 'panel2'}); floor(g, R, 'lino'); steelwork(g, R); lights(g, R); });
  part('furniture', 'Berths, washstand, wardrobe and seat', {material: 'store/mahogany', note: 'What stands here is taken from the photographs and the sale list, the number of berths from Plate IV. The place of each piece is inferred: it is fitted so that the door opens and .60 m stays free to walk.'}, g => put(g, F.put));
  const beams = beamsOf(R), deck = above(R.r.d);
  part('fittings', 'Curtains, hooks, lamp and small things', {material: 'lowerCurtain', note: 'Kinds and numbers by the photographs and the list; places inferred.'}, g => {
    put(g, F.hung);
    for (const r of F.rods) curtains(g, R, r, beams);
    // The hand rail on the beam nearest to the pillow of the upper berth.
    const B = F.set[0]; let best = null; for (const q of range(B.s0 + .1, B.s1 - .1, 40)) { const [x, y] = B.b.at(q, 0, .52), v = beams.reduce((u, w) => Math.abs(w - x) < Math.abs(u - x) ? w : u, 99), e = Math.abs(v - x) * 3 + Math.abs(q - pillow(B)); if (Math.abs(v - x) < .3 && (!best || e < best.e)) best = {e, x: v, y}; }
    if (best) g.put('lower/grab', best.x + facing(best.x, deck) * .045, best.y, R.floor(best.x) + R.steel, 0);
    // One bare bulb close to a beam, over the clear floor before the washstand.
    const w = middle(F.set.find(c => c.name === 'wash')), all = [0, 1].map(k => F.set.reduce((s, c) => s + middle(c)[k], 0) / F.set.length); let at = null;
    F.walk.cells((x, y) => { const v = Math.hypot(x - (w[0] + all[0]) / 2, y - (w[1] + all[1]) / 2) + (beams.some(u => Math.abs(u - x) < .13) ? 9 : 0); if (!at || v < at.v) at = {v, x, y}; });
    const {x, y} = at, z = R.floor(x) + R.h; g.put('lower/bulb', x, y, z, 0); g.lamp([x, y, z - .10], [1, .72, .42], 1.4, .035, {joint: [x, y, z]});
  });
}
export function claims(id) { const R = shape(id), at = `cabins/${R.r.d}/${id}#`; return ['wall', 'floor', 'lamp', 'things', ...R.edges.some(e => e.side) ? ['shell'] : []].map(w => at + w); }
