// First-class lounge, A deck. Louis Quinze, after Versailles.
//
// Plan, openings, posts and furniture: Titanic's plan and The Shipbuilder 1911,
// Fig. 80. Everything on the walls and ceiling: Olympic, Fig. 79, a retouched
// photograph. Its viewpoint was recovered from the posts, the bookcase and the
// far bay: near the port forward post, looking aft to starboard. Lengths across
// it agree to a few centimetres, heights only roughly.
import {roomOf, itemsIn} from '../plan.mjs';
import {LOUNGE} from '../house-plan.mjs';
import {sash, pane} from '../fittings.mjs';
import {LOW, FIELD, SOFFIT, OUTER, POSTS, ceilings, beams, great, lamps, lampKinds} from './lounge-ceiling.mjs';
import {level, lined, around, course, strip, gaps, plain, shape, frame, BEAD, FINE, box4, bowed, shrink, hang, slab, range, dist, TAU, leaf, shell, cscroll, place, mix, onWall} from './lounge-kit.mjs';

const OLY = {status: 'sister', ship: 'Olympic'};
const F79 = 'Shipbuilder 1911, Fig. 79', F80 = 'Shipbuilder 1911, Fig. 80', HW = 'Harland & Wolff H1546 and H1547', NARA = 'NARA 5722336';
// SILL is the cap of the dado, one height all through the room: .80 by Fig. 79 with a camera of
// its own (horizon from that same cap at four distances), .83 to .86 by Olympic's own woodwork
// at Alnwick, taken square on (found/survivors, ro_lounge__alnwick2008-30). The windows stand
// higher: a flat board on the dado, a shelf at .91 to .94, then the sash.
// LOW, 11 ft 4, is the clear height in the sale of Olympic's lounge, 1935; the steel of the roof allows
// 3.489. HIGH is the field inside the great oval, under the crown of the roof. Ceiling, beams, posts and
// lamps are read from two photographs of Olympic in lounge-ceiling.mjs, which holds their heights.
export {LOW};
export const HIGH = FIELD, SILL = .83, TOP = 2.92;
const AFTX = 121.77, SCREEN = OUTER;
const SCREENS = [[117.95, .10], [124.1, .30], [130.2, .10]];
const oak = 'loungeOak', dark = 'loungeOakDark';

// The bookcase stands in a hollow that runs on forward of the casing, so the
// casing is taken as far as the tips of that hollow.
function hall() {
  const r = roomOf('a-lounge'), ring = r.ring.map(p => [...p]);
  for (const p of ring) if (Math.abs(p[0] - 120.256) < .02) p[0] = AFTX;
  const walls = r.walls.map((w, i) => i < 3 ? {...w, p: ring[i], q: ring[i + 1], length: dist(ring[i], ring[i + 1]), openings: []} : w);
  return {...r, ring, walls};
}

export function lounge(s) {
  const r = hall(), walls = lined(r, .06), L = level(r);
  s.part({id: 'lounge', name: 'First-class lounge', parent: 'ship', material: oak, evidence: `${NARA}; ${F80}; ${F79}`, region: 'lounge', ...OLY,
    note: 'Plan from Titanic. Finish from Olympic: no photograph of Titanic’s own lounge was found in the evidence.'});
  const part = (o, draw) => s.part({parent: 'lounge', material: oak, evidence: F79, ...OLY, ...o, id: 'lounge/' + o.id}, g => { g.step = .32; g.at(L, () => draw(g)); });

  part({id: 'carpet', name: 'Carpet', material: 'loungeCarpet', note: 'One pattern to the walls, as in the plate.'}, g => g.fill(roomOf('a-lounge').ring, ([x, y]) => [x, y, .004], {step: .4, uv: ([x, y]) => [y, x]}));
  part({id: 'walls', name: 'Boiseries', note: 'The run of wide and narrow panels is fitted to each length of Titanic’s wall. Their heads and carving follow the plate.'}, g => {
    for (const w of walls) if (w.i !== 1) g.at(w.frame, () => boiserie(g, w));
    const doors = w => w.i === 1 ? [[.40, w.l - .40]] : w.i === 13 ? [...w.holes.map(h => [h.a - .12, h.b + .12]), [8.28 - 1.38, 8.28 + 1.38]] : w.holes.filter(h => h.type === 'door').map(h => [h.a - .12, h.b + .12]);
    const low = around(walls, doors), high = around(walls, w => w.i === 1 ? [[.40, w.l - .40]] : w.i === 13 ? [[8.28 - 1.38, 8.28 + 1.38]] : []);
    course(g, low, [[.045, 0], [.045, .11], [.034, .135], [.018, .15], [0, .16]]);
    course(g, low, [[0, SILL - .075], [.016, SILL - .07], [.03, SILL - .045], [.052, SILL - .035], [.058, SILL - .012], [.050, SILL], [0, SILL + .004]]);
    entablature(g, high);
  });
  part({id: 'windows', name: 'Windows of the bays', evidence: `st0399 (Titanic, outside) for height; ${F79}, and Olympic’s woodwork at Alnwick; st0285 for the outer sashes`, note: 'One opening: clear outer sashes, then leaded lights, then silk. The lights inside follow the bar of the sashes; at Alnwick they stand up to .2 higher.'}, g => { for (const w of walls) for (const h of w.holes) if (h.type === 'window') g.at(w.frame, () => g.at(place((h.a + h.b) / 2, 0, h.lo), () => window(g, h.b - h.a, h.hi - h.lo, w.l > 1.6 && w.l < 1.8, h.lo - SILL))); });
  part({id: 'doors', name: 'Glazed doors', evidence: `${NARA} for place; ${F79} for form`}, g => { for (const w of walls) for (const h of w.holes) if (h.type === 'door') g.at(w.frame, () => g.at(place((h.a + h.b) / 2, 0, 0), () => doorway(g, h.b - h.a, h.hi))); });
  part({id: 'screens', name: 'Screens between the bays', evidence: `${F80}; ${F79}`, note: 'The figure marks a light in each screen. The plate shows dark hangings there.'}, screens);
  part({id: 'posts', name: 'Carved posts', material: oak, evidence: `${F80} for place; ${HW} for size and tone; column at the White Swan, Alnwick`}, g => {
    for (const [x, y] of POSTS) post(g, x, y);
  });
  part({id: 'bookcase', name: 'Bookcase', evidence: `${F80}; ${F79}`, note: 'The middle of it lies outside the plate and repeats its edge.'}, g => g.at(walls[1].frame, () => bookcase(g, walls[1].l)));
  part({id: 'fire', name: 'Chimneypiece', material: 'loungeMarble', evidence: `${F80} for place; text of the 1911 number for the fire`, status: 'inferred', ship: 'Titanic', note: 'No plate shows it. Marble, mirror and the figure of Diana follow later descriptions of Olympic’s room and are a reconstruction.'}, g => g.at(walls[13].frame, () => g.at(place(8.28, 0, 0), () => fire(g))));
  lampKinds(s, OLY);
  part({id: 'ceiling', name: 'Ceilings', material: 'loungePlaster', evidence: `${HW}; ${F79}; sale of Olympic, 1935, lot 3503: 11 ft 4 high; cast oval at the White Swan, Alnwick`, note: 'Middle and aisles read from two solved photographs of Olympic to about .03. The four bays follow the cast oval at Alnwick, its size inferred from its garland; the end fields repeat the one that is seen.'}, g => ceilings(g, r));
  part({id: 'beams', name: 'Cased beams', material: oak, evidence: `${HW}; column head at the White Swan, Alnwick, for the profile`}, beams);
  part({id: 'electrolier', name: 'Great electrolier', material: 'loungeGilt', evidence: `${HW}; the electrolier itself, now in Sheffield (found/survivors, ch_electrolier_below); sale of Olympic, 1935, lot 378`}, g => great(g));
  part({id: 'lights', name: 'Electroliers of the bays and ends', material: 'loungeGilt', evidence: 'Sale of Olympic, 1935, lots 379 and 380: four oval, eight round', note: 'The number is that of the sale. The photographs show none in the long fields of the aisles, so the eight stand in the end fields. Their size and drop are inferred.'}, lamps);
  part({id: 'brackets', name: 'Candle brackets', material: 'loungeGilt'}, g => {
    const put = (x, y = .012) => { hang(g, 'lounge/sconce', x, y, 1.62); g.lamp([x, y + .16, 1.80], [1, .72, .42], 2.0, .1); };
    for (const w of walls) g.at(w.frame, () => {
      if (w.i === 1) { for (const x of [.21, w.l - .21]) put(x, .02); return; }
      if (w.i === 13) { for (const x of [8.28 - 1.62, 8.28 + 1.62]) put(x); return; }
      const win = w.holes.filter(h => h.type === 'window'); if (win.length === 2) put((win[0].b + win[1].a) / 2, .03);
      if (w.i === 0 || w.i === 2) for (const t of [.25, .75]) put(w.l * t, .02);
    });
    for (const [x, th] of SCREENS) for (const k of [-1, 1]) for (const e of [-1, 1]) g.at(place(x + e * th / 2, k * (SCREEN + .26), 0, e > 0 ? -Math.PI / 2 : Math.PI / 2), () => put(0, .02));
  });
  furnish(s, L);
}

const ARCHI = [[0, 0], [0, .018], [.014, .032], [.036, .026], [.052, .040], [.074, .036], [.088, .016], [.088, 0], [0, 0]];
const CORNICE = [[0, -.03], [.022, -.025], [.03, -.005], [.042, 0], [.042, .03], [.02, .045]];
const CROWN = [[.02, .255], [.035, .27], [.05, .30], [.085, .315], [.09, .345], [.115, .36], [.13, .40], [.165, .44], [.215, .465], [.225, .50], [.24, .505], [.245, LOW - TOP]];
function entablature(g, runs) {
  g.mat(oak); course(g, runs, CORNICE, TOP);
  g.mat('loungeCarved'); strip(g, runs, .021, TOP + .045, TOP + .255, 1.55);
  g.mat(oak); course(g, runs, CROWN, TOP);
}

// One stretch of carved wall. Wide panels stand between narrow ones.
function boiserie(g, w, {z1 = TOP, holes = w.holes, l = w.l} = {}) {
  g.mat(oak);
  const M = .115, fireAt = w.i === 13 ? [{a: 8.28 - 1.36, b: 8.28 + 1.36, lo: 0, hi: 9, own: true}] : [];
  plain(g, 0, l, 0, LOW, 0, [...holes, ...(w.i === 13 ? [{a: 8.28 - .55, b: 8.28 + .55, lo: 0, hi: 1}] : [])]);
  const all = [...holes, ...fireAt];
  for (const [a, b] of gaps(l, all.filter(h => h.type === 'door' || h.own).map(h => ({a: h.a - .13, b: h.b + .13})))) {
    const n = Math.max(1, Math.round((b - a) / .78));
    for (let i = 0; i < n; i++) dado(g, mix(a, b, i / n) + .06, mix(a, b, (i + 1) / n) - .06);
  }
  for (const [a, b] of gaps(l, all.map(h => ({a: h.a - M, b: h.b + M})))) upper(g, a, b, z1);
  for (const h of holes) if (h.type === 'door') {
    // Over the door a short panel with a cartouche.
    const p = bowed(h.a - .02, h.b + .02, h.hi + .26, z1 - .06, {rise: .07, notch: .04}); frame(g, p, 0, BEAD); frame(g, shrink(p, .05), 0, FINE);
    hang(g, 'lounge/crest', (h.a + h.b) / 2, .004, h.hi + .42, 1.1);
  }
}
function dado(g, a, b) {
  if (b - a < .10) return;
  g.mat(oak);
  const p = bowed(a, b, .215, SILL - .125, {rise: .001, notch: .035}); frame(g, p, 0, FINE.map(([o, u]) => [o * 1.7, u * 1.6]));
  if (b - a > .35) hang(g, 'lounge/crest-small', (a + b) / 2, .002, .40, .8);
}
function upper(g, a, b, z1, z0 = SILL + .06) {
  g.mat(oak);
  const w = b - a;
  if (w < .10) return;
  if (w < .48) { narrow(g, a + .02, b - .02, z0, z1); return; }
  if (w < 1.05) { wide(g, a + .05, b - .05, z0, z1); return; }
  // Narrow, wide, narrow, wide ... narrow.
  const n = Math.max(1, Math.round((w - .24) / 1.10)), s = .24, k = (w - s * (n + 1)) / n;
  for (let i = 0; i <= n; i++) narrow(g, a + i * (k + s) + .01, a + i * (k + s) + s - .01, z0, z1);
  for (let i = 0; i < n; i++) wide(g, a + s + i * (k + s) + .035, a + s + i * (k + s) + k - .035, z0, z1);
}
// Slender strip, set forward, with a drop at its head and foot.
function narrow(g, a, b, z0, z1, wood = oak) {
  g.mat(wood);
  const m = (a + b) / 2, w = b - a;
  g.box([a, -.004, z0 - .03], [b, .020, z1], {bevel: .006, skip: '-y', step: .5, grain: 2});
  if (w < .1) return;
  const p = bowed(a + .035, b - .035, z0 + .05, z1 - .06, {rise: .05, notch: .02}); frame(g, p, .020, FINE);
  if (w < .17) return;
  hang(g, 'lounge/drop', m, .022, z1 - .16); hang(g, 'lounge/foot', m, .022, z0 + .20, Math.min(1, w / .3));
}
function wide(g, a, b, z0, z1) {
  g.mat(oak);
  const p = bowed(a, b, z0 + .04, z1 - .07, {rise: .17, notch: .06}), m = (a + b) / 2;
  frame(g, p, 0, BEAD);
  // The field lies a little back inside a second, finer line.
  frame(g, shrink(p, .055), 0, FINE);
  hang(g, 'lounge/crest', m, .012, z1 - .15, Math.min(1.15, (b - a) / .72));
  hang(g, 'lounge/foot', m, .012, z0 + .085, Math.min(1.3, (b - a) / .6));
  for (const e of [-1, 1]) if (b - a > .5) hang(g, 'lounge/drop', m + e * ((b - a) / 2 - .15), .004, z1 - .36, .62);
}

// `up`: from the cap of the dado to the foot of the opening.
function window(g, w, h, arched, up) {
  const x = w / 2, zt = LOUNGE.bar - LOUNGE.sill;
  sash(g, w - .004, h - .002, {frame: .055, depth: .030, set: -.094, mullions: 1, transom: zt, wood: 'store/teak-dark'}); // nearly black from the deck, and behind the face of the plate: st0399, st0312
  g.mat(oak);
  // Board between dado and window, with the nosing of the shelf over it (Alnwick).
  g.box([-x, -.004, -up + .002], [x, .018, -.022], {bevel: .004, skip: '-y', step: .5}); g.box([-x, -.004, -.024], [x, .034, .003], {bevel: .008, skip: '-y', step: .5});
  // Boards round the thickness of the wall, out to the sash.
  g.quad([-x, -.09, 0], [0, .095, 0], [0, 0, h], {back: true}); g.quad([x, .005, 0], [0, -.095, 0], [0, 0, h], {back: true});
  g.quad([-x, -.09, h], [0, .095, 0], [w, 0, 0], {back: true}); g.quad([-x, .005, .002], [0, -.095, 0], [w, 0, 0], {back: true});
  const bar = (x0, z0, x1, z1, d = .03) => g.box([x0, -.062, z0], [x1, -.062 + d, z1], {bevel: .004});
  bar(-x, 0, -x + .045, h); bar(x - .045, 0, x, h); bar(-x + .045, 0, x - .045, .045); bar(-x + .045, h - .045, x - .045, h);
  bar(-x + .045, zt - .03, x - .045, zt + .03, .045);
  const light = (m, x0, x1, z0, z1) => { g.mat(m); g.quad([x0, -.05, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], {step: .12, uv: (a, b) => [a / (x1 - x0), b / (z1 - z0)]}); };
  if (arched) {
    light('loungeLead', -x + .04, x - .04, .04, h - .04);
    g.mat(oak); bar(-.014, .045, .014, h - .05); bar(-x + .045, zt * .5 - .012, x - .045, zt * .5 + .012);
    // Round head cut from a board.
    const R = x - .05, c = h - .06 - R, arc = range(0, Math.PI, 18).map(a => [R * Math.cos(a), c + R * Math.sin(a)]);
    shape(g, [[x - .01, c], ...arc.slice(1, -1), [-x + .01, c], [-x + .01, h - .01], [x - .01, h - .01]].map(p => p), -.012);
    frame(g, [[-R, c - .3], ...[...arc].reverse(), [R, c - .3]], -.012, FINE, false);
  } else { light('loungeOval', -x + .04, x - .04, zt + .02, h - .04); light('loungeLead', -x + .04, x - .04, .04, zt - .02); }
  g.mat(oak);
  const top = range(-1, 1, 12).map(k => [k * x, h - .001 + .030 * (1 - k * k)]);
  shape(g, [[-x, h - .002], ...top.slice(1, -1), [x, h - .002]], .004, {step: 1});
  frame(g, [[-x, -up], [-x, h], ...top.slice(1, -1), [x, h], [x, -up]], 0, ARCHI, false);
  hang(g, 'lounge/crest', 0, .026, h + .155, .92);
  // Silk drawn aside under a light rail.
  g.mat('brass'); g.tube([[-x + .02, .012, zt - .055], [x - .02, .012, zt - .055]], .008, 6, {caps: true});
  const H = [1, w / 1.15, zt - .075]; // modelled for a window 1.15 broad
  g.put('lounge/curtain-l', -x + .035, -.012, .015, Math.PI / 2, {scale: H}); g.put('lounge/curtain-r', x - .035, -.012, .015, Math.PI / 2, {scale: H});
}

function doorway(g, w, h) {
  const x = w / 2, rise = .30, sp = h - .035 - rise, arc = range(0, Math.PI, 18).map(a => [(x - .01) * Math.cos(a), sp + rise * Math.sin(a)]);
  g.mat(oak);
  g.quad([-x, -.12, 0], [0, .125, 0], [0, 0, h], {back: true}); g.quad([x, .005, 0], [0, -.125, 0], [0, 0, h], {back: true}); g.quad([-x, -.12, h], [0, .125, 0], [w, 0, 0], {back: true});
  shape(g, [[x, sp], ...arc.slice(1, -1), [-x, sp], [-x, h + .002], [x, h + .002]], -.012);
  g.fill([[x, sp], ...arc.slice(1, -1), [-x, sp], [-x, h], [x, h]], ([u, v]) => [u, -.09, v]);
  const line = u => sp + rise * Math.sqrt(Math.max(0, 1 - (u / x) ** 2));
  for (const e of [-1, 1]) {
    const a = e < 0 ? -x + .006 : .004, b = e < 0 ? -.004 : x - .006, y0 = -.075, y1 = -.030, st = .085;
    const bx = (x0, z0, x1, z1, k = 0) => g.box([x0, y0 + k, z0], [x1, y1 - k, z1], {bevel: .005});
    g.leaf([a, y0], [b, y0], e < 0 ? 'a' : 'b', () => {
    bx(a, .01, a + st, h - .02); bx(b - st, .01, b, h - .02); bx(a + st, .01, b - st, .20); bx(a + st, .62, b - st, .72); bx(a + st, .20, b - st, .62, .012);
    frame(g, box4(a + st + .045, b - st - .045, .245, .575), y1 - .012, FINE);
    // Panes: two across, five up, under the round head.
    const m = (a + b) / 2, z0 = .72, z1 = h - .02;
    bx(m - .011, z0, m + .011, line(m), .008);
    for (let i = 1; i < 5; i++) { const z = mix(z0, z1, i / 5); bx(a + st, z - .010, b - st, z + .010, .010); }
    pane(g, a + st - .01, b - st + .01, z0, z1, -.052, 'glass'); g.mat('brass');
    g.at(place(e < 0 ? b - .042 : a + .042, y1, 1.02), () => { g.tube([[0, 0, 0], [0, .035, 0], [-e * -.09, .04, 0]], .008, 6, {caps: true}); g.box([-.018, 0, -.08], [.018, .005, .08], {bevel: .002}); }); g.mat(oak);
    });
  }
  frame(g, [[-x, 0], ...[...arc].reverse().map(([u, v]) => [u * x / (x - .01), v]), [x, 0]], 0, ARCHI.map(([o, u]) => [o * 1.35, u * 1.2]), false);
}

function screens(g) {
  const y0 = 8.28, y1 = SCREEN - .08;
  for (const [x, th] of SCREENS) for (const k of [-1, 1]) {
    for (const e of [-1, 1]) {
      // Each face is a wall of its own, with the room on its left.
      const p = [x + e * th / 2, k * (e * k > 0 ? y1 : y0)], q = [p[0], k * (e * k > 0 ? y0 : y1)], a = e > 0 ? [p[0], k > 0 ? y0 : -y1] : [p[0], k > 0 ? y1 : -y0], b = e > 0 ? [p[0], k > 0 ? y1 : -y0] : [p[0], k > 0 ? y0 : -y1];
      void q;
      g.at(onWall(a, b, 0, 0), () => {
        const l = dist(a, b), inboard = (e > 0) === (k > 0), at = u => inboard ? l - u : u;   // u from the inboard end
        const A = Math.min(at(.56), at(2.02)), B = Math.max(at(.56), at(2.02)), z0 = .93, z1 = 2.70;
        g.mat(oak); plain(g, 0, l, 0, LOW, 0, [{a: A, b: B, lo: z0, hi: z1}]);
        const o = bowed(A, B, z0, z1, {rise: .24, notch: .05, foot: false}), head = o.slice(1, -1);
        for (const f of [-1, 1]) { const hs = head.filter(c => f < 0 ? c[0] <= (A + B) / 2 + 1e-6 : c[0] >= (A + B) / 2 - 1e-6), c = f < 0 ? [A, z1] : [B, z1]; shape(g, [...hs, c], 0, {step: .5}); }
        frame(g, o, 0, ARCHI); hang(g, 'lounge/crest', (A + B) / 2, .03, z1 + .02, 1.25);
        g.mat('loungePortiere');
        const N = 72; g.loft([z0, z1].map(z => range(0, N, N).map(i => [mix(B, A, i / N), -.026 + .016 * Math.cos(i / N * TAU * 12), z])), {uv: (i, j) => [j / N * (B - A) * 1.5, i * (z1 - z0)]});
        g.mat(oak);
        const e0 = [Math.min(at(0), at(.40)), Math.max(at(0), at(.40))], e1 = [Math.min(at(2.18), at(l)), Math.max(at(2.18), at(l))];
        narrow(g, e0[0] + .05, e0[1] - .05, SILL + .06, TOP); upper(g, e1[0], e1[1], TOP);
        dado(g, A - .10, (A + B) / 2 - .05); dado(g, (A + B) / 2 + .05, B + .10);
        const run = [{path: [[l, 0], [0, 0]], closed: false}];
        course(g, run, [[.045, 0], [.045, .11], [.018, .15], [0, .16]]); course(g, run, [[0, SILL - .075], [.03, SILL - .045], [.058, SILL - .012], [.050, SILL], [0, SILL + .004]]);
        entablature(g, run);
      });
    }
    // Carved post at the inboard end.
    g.mat(oak);
    const h = th / 2 + .055, block = (z0, z1, i, opt) => { const [a, b] = [k * (y1 - .08 - i), k * (y1 + .05 + i)].sort((p, q) => p - q); g.box([x - h + .02 - i, a, z0], [x + h - .02 + i, b, z1], opt); };
    block(0, .14, .02, {bevel: .01}); block(.14, SOFFIT, 0, {bevel: .012, grain: 2}); block(SILL - .06, SILL, .02, {bevel: .012});
    g.at(place(x, k * (y1 - .08), 0, k > 0 ? Math.PI : 0), () => { const v = h - .055; if (v > .04) frame(g, bowed(-v, v, SILL + .08, TOP - .07, {rise: .05, notch: .02}), .004, FINE); hang(g, 'lounge/drop', 0, .006, TOP - .14); hang(g, 'lounge/foot', 0, .006, SILL + .25, .7); });
    // Pairs of scrolls under each beam that lands here, as at the posts; inboard only where one crosses.
    const pair = (px, py, turn, off) => g.at(place(px, py, SOFFIT, turn), () => { for (const s of [-1, 1]) g.put('lounge/bracket', 0, s * off, 0, 0, {scale: [1, .62, .95]}); });
    for (const e of [-1, 1]) pair(x + e * (h - .02), k * (y1 - .015), e > 0 ? 0 : Math.PI, .045);
    if (th < .2) pair(x, k * (y1 - .08), k > 0 ? -Math.PI / 2 : Math.PI / 2, .05);
  }
  // Short screens that close the alcoves, with tall mirrors towards the room.
  for (const [a, b, k] of [[115.27, 116.27, 1], [115.27, 116.27, -1], [131.5, 132.87, -1]]) {
    const y = k * SCREEN, l = b - a;
    for (const e of [-1, 1]) g.at(place(e > 0 ? a : b, y + e * .05, 0, e > 0 ? 0 : Math.PI), () => {
      g.mat(oak); plain(g, 0, l, 0, LOW, 0);
      const p = bowed(.13, l - .13, SILL + .10, 2.62, {rise: .22, notch: .06});
      if (e !== k) { g.mat('mirror'); shape(g, p, .010, {step: .25}); g.mat(oak); }
      frame(g, p, .004, ARCHI.map(([o, u]) => [o * .8, u])); hang(g, 'lounge/crest', l / 2, .02, 2.66, 1); dado(g, .10, l - .10);
      const run = [{path: [[l, 0], [0, 0]], closed: false}]; g.mat(oak);
      course(g, run, [[.045, 0], [.045, .11], [.018, .15], [0, .16]]); course(g, run, [[0, SILL - .075], [.03, SILL - .045], [.058, SILL - .012], [.050, SILL], [0, SILL + .004]]); entablature(g, run);
    });
    const x = a < 120 ? b : a;
    g.mat(oak); g.box([x - .04, y - .075, 0], [x + .04, y + .075, LOW], {bevel: .012, grain: 2});
  }
}

function post(g, x, y) {
  g.mat(oak);
  // The shaft is .24 square in H1546 and H1547 and runs up plain, without a necking, to the double
  // scrolls under each beam; so it stands at the White Swan too.
  g.box([x - .165, y - .165, 0], [x + .165, y + .165, .14], {bevel: .014}); g.box([x - .145, y - .145, .14], [x + .145, y + .145, SILL + .02], {bevel: .012, grain: 2});
  g.box([x - .165, y - .165, SILL], [x + .165, y + .165, SILL + .065], {bevel: .02}); g.box([x - .12, y - .12, SILL + .065], [x + .12, y + .12, SOFFIT], {bevel: .016, grain: 2});
  for (let i = 0; i < 4; i++) g.at(place(x, y, 0, i * Math.PI / 2), () => {
    g.mat(oak);
    g.at(place(0, .12, 0), () => { frame(g, box4(-.078, .078, SILL + .14, 2.93), 0, FINE.map(([o, u]) => [o * 1.1, u * 1.3])); hang(g, 'lounge/drop', 0, .004, 2.84); hang(g, 'lounge/foot', 0, .004, SILL + .32, .75); hang(g, 'lounge/crest-small', 0, .004, 1.72, .7); });
    g.at(place(0, .145, 0), () => frame(g, box4(-.095, .095, .22, SILL - .08), 0, FINE.map(([o, u]) => [o * 1.3, u * 1.3])));
  });
  // Two scrolls side by side under each beam that lands here: none athwart at the after posts.
  for (const d of x > 128 ? [0, 1, 2, 3] : [0, 2]) g.at(place(x, y, SOFFIT, d * Math.PI / 2), () => { for (const e of [-1, 1]) g.put('lounge/bracket', .115, e * .070, 0, 0, {scale: [1, .72, .95]}); });
}

function bookcase(g, l) {
  const c = l / 2, P = [[.40, 0], [1.55, -.674], [2.66, -.966], [l - 2.66, -.966], [l - 1.55, -.674], [l - .40, 0]];
  // Piers at the tips.
  for (const x of [.20, l - .20]) {
    g.mat(oak); plain(g, x - .20, x + .20, 0, LOW, 0); narrow(g, x - .17, x + .17, SILL + .06, TOP); dado(g, x - .16, x + .16);
    g.put('lounge/bracket', x, .02, SOFFIT, Math.PI / 2, {scale: [.7, 1, 1]});
  }
  const runs = [{path: [...P].reverse(), closed: false}];
  for (let i = 0; i < 5; i++) g.at(onWall(P[i], P[i + 1], 0, 0), () => {
    const w = dist(P[i], P[i + 1]);
    g.mat(oak);
    if (i === 0 || i === 4) {
      plain(g, 0, w, 0, LOW, 0);
      const a = i ? .30 : .10, b = i ? w - .10 : w - .30; wide(g, a, b, SILL + .20, TOP);
      // Cartouche clock on the starboard panel; its fellow is inferred.
      const m = (a + b) / 2;
      g.mat('loungeGilt'); shell(g, m, 2.12, .10, {n: 7, y: .02}); for (const e of [-1, 1]) { cscroll(g, [m + e * .115, 1.93], Math.PI / 2 - e * .1, .34, e * 5, e * 46, {w: .013, y: .025}); leaf(g, [m + e * .05, 1.76], -Math.PI / 2 + e * .5, .19, .03, {y: .02, bend: -e * 4}); }
      leaf(g, [m, 1.76], -Math.PI / 2, .26, .035, {y: .02});
      g.at(place(m, .02, 1.93), () => { const ring = (q, o) => Array.from({length: 24}, (_, j) => [q * Math.cos(-j / 24 * TAU), o, q * Math.sin(-j / 24 * TAU)]); g.loft([ring(.105, 0), ring(.10, .035), ring(.083, .042), ring(.08, .034)], {closeU: true}); g.mat('china'); g.loft([ring(.081, .034), ring(.04, .035), ring(.001, .036)], {closeU: true}); if (g.props) g.put('prop/clock-hands', 0, .0405, 0, Math.PI / 2, {with: {r: .078}}); g.mat('dark'); for (let j = 0; j < 12; j++) { const q = j / 12 * TAU; g.tube([[.062 * Math.cos(q), .038, .062 * Math.sin(q)], [.074 * Math.cos(q), .038, .074 * Math.sin(q)]], .0022, 4); } });
      return;
    }
    shelves(g, w, i);
  });
  // The plaster ends close before it (HOLLOW in lounge-ceiling.mjs), so the crown stands out little here.
  g.mat(oak); course(g, runs, CORNICE, TOP); course(g, [{path: P.slice(1, 5).reverse(), closed: false}], CROWN.map(([o, u]) => [o * .3, u]), TOP);
  g.mat('loungeCarved'); strip(g, runs, .021, TOP + .045, TOP + .255, 1.55); g.mat(oak);
  // Low cupboards in front, straight at the sides and hollow in the middle.
  const F = [[c - 2.10, -.46], [c - .95, -.46], [c - .95, -.60], [c - .55, -.60], [c + .55, -.60], [c + .95, -.60], [c + .95, -.46], [c + 2.10, -.46]], zt = .86;
  const back = [...P].reverse().filter(p => Math.abs(p[0] - c) < 2.0);
  const poly = [...F, ...back];
  g.mat(oak); g.fill(poly, ([x, y]) => [x, y, zt], {step: .25});
  const front = [{path: [...F].reverse(), closed: false}];
  course(g, front, [[.0, zt - .075], [.012, zt - .07], [.025, zt - .045], [.045, zt - .038], [.05, zt - .012], [.04, zt], [-.02, zt]]);
  course(g, front, [[.03, 0], [.03, .10], [.012, .13], [0, .14]]);
  for (let i = 1; i < F.length; i++) g.at(onWall(F[i - 1], F[i], 0, 0), () => { const w = dist(F[i - 1], F[i]); g.mat(oak); plain(g, 0, w, 0, zt - .05, 0); if (w < .2) return; const n = Math.max(1, Math.round(w / .5)); for (let k = 0; k < n; k++) { const a = mix(0, w, k / n) + .05, b = mix(0, w, (k + 1) / n) - .05; g.mat(oak); frame(g, bowed(a, b, .19, zt - .13, {rise: .05, notch: .035}), 0, FINE.map(([o, u]) => [o * 1.6, u * 1.6])); hang(g, 'lounge/crest-small', (a + b) / 2, .004, zt - .20, .8); } });
  g.mat(oak);
}
// Glazed press: shelves of books behind doors with bars that bow at the head.
function shelves(g, w, seed) {
  const z0 = .86, z1 = 2.62, D = -.34;
  g.mat(dark);
  plain(g, 0, w, 0, z0, 0); g.mat(oak); plain(g, 0, w, z1, LOW, 0, [], .10); g.mat(dark);
  g.quad([w, D, z0], [-w, 0, 0], [0, 0, z1 - z0]); g.quad([0, D, z0], [0, -D, 0], [0, 0, z1 - z0], {back: true}); g.quad([w, 0, z0], [0, D, 0], [0, 0, z1 - z0], {back: true}); g.quad([0, D, z1], [0, -D, 0], [w, 0, 0], {back: true});
  const n = 5, H = (z1 - z0) / n;
  for (let j = 0; j < n; j++) {
    const z = z0 + j * H; g.mat(oak); g.box([.03, D, z - .004], [w - .03, -.06, z + .016], {});
    let x = .05, i = 0;
    while (x < w - .08) {
      const q = Math.abs(Math.sin((i + 1) * 12.9898 + j * 78.233 + seed * 37.7) * 43758.5453) % 1, t = .022 + .026 * q, h = H * (.62 + .24 * ((q * 7.3) % 1)), set = Math.floor((x * 2.2 + j * 1.7 + seed)) % 3;
      g.mat(['loungeBooks', 'loungeBooksGreen', 'loungeBooksTan'][(set + 3) % 3]); g.box([x, D + .05, z + .016], [x + t - .002, -.115 - .02 * ((q * 3.1) % 1), z + .016 + h], {skip: '-y-z', step: 1});
      if (q > .35) { g.mat('loungeGilt'); g.quad([x + t - .003, -.111, z + .016 + h * .78], [-(t - .004), 0, 0], [0, 0, .008]); }
      x += t; i++;
    }
  }
  g.mat(dark);
  g.box([0, -.05, z0], [.045, .02, z1], {bevel: .006}); g.box([w - .045, -.05, z0], [w, .02, z1], {bevel: .006}); g.box([w / 2 - .035, -.045, z0], [w / 2 + .035, .012, z1], {bevel: .008});
  for (const e of [0, 1]) {
    const a = e ? w / 2 + .035 : .045, b = e ? w - .045 : w / 2 - .035, bar = (x0, u0, x1, u1) => g.box([x0, -.032, u0], [x1, -.012, u1], {bevel: .003});
    bar(a, z0, b, z0 + .06); bar(a, z1 - .05, b, z1); bar(a, z0, a + .03, z1); bar(b - .03, z0, b, z1);
    for (const t of [1 / 3, 2 / 3]) bar(mix(a, b, t) - .006, z0 + .05, mix(a, b, t) + .006, z1 - .20);
    for (let j = 1; j < 6; j++) { const z = mix(z0, z1 - .10, j / 6); bar(a, z - .006, b, z + .006); }
    // Bowed bar and scrolls at the head of the glass.
    const m = (a + b) / 2; g.tube(range(-1, 1, 14).map(k => [m + k * (b - a) / 2 * .92, -.018, z1 - .20 + .10 * Math.cos(k * Math.PI) * .5 + .05]), .008, 5);
    for (const f of [-1, 1]) cscroll(g, [m + f * .09, z1 - .12], f > 0 ? .5 : Math.PI - .5, .20, -f * 6, -f * 60, {w: .007, y: -.018});
    g.mat('glass'); g.quad([b - .02, -.026, z0 + .04], [-(b - a) + .04, 0, 0], [0, 0, z1 - z0 - .07], {step: .6}); g.mat(dark);
  }
  course(g, [{path: [[w, 0], [0, 0]], closed: false}], [[0, z1 - .02], [.02, z1 - .01], [.04, z1 + .02], [.075, z1 + .035], [.08, z1 + .07], [.06, z1 + .085], [0, z1 + .09]]);
  hang(g, 'lounge/crest', w / 2, .035, z1 + .15, 1.25);
}

// Chimney breast, marble chimneypiece, mirror and the figure of Diana.
function fire(g) {
  const B = 1.36, d = .24;
  g.mat(oak);
  g.at(place(0, d, 0), () => {
    plain(g, -B, B, 0, LOW, 0, [{a: -.50, b: .50, lo: 0, hi: .84}]);
    for (const e of [-1, 1]) { narrow(g, e * 1.16 - .15, e * 1.16 + .15, 1.24, TOP); dado(g, Math.min(e * 1.02, e * 1.33), Math.max(e * 1.02, e * 1.33)); }
    // Tall mirror with a bowed head.
    const p = bowed(-.86, .86, 1.26, TOP - .05, {rise: .24, notch: .08, foot: false}); g.mat('mirror'); shape(g, p, .012, {step: .25}); g.mat('loungeGilt'); frame(g, p, .006, ARCHI.map(([o, u]) => [o * .9, u * 1.2])); hang(g, 'lounge/crest', 0, .03, TOP - .06, 1.6);
  });
  g.mat(oak);
  for (const e of [-1, 1]) { g.quad([e * B, e > 0 ? 0 : d, 0], [0, e > 0 ? d : -d, 0], [0, 0, LOW], {uv: (s, t) => [s, t]}); }
  const run = [{path: [[B, 0], [B, d], [-B, d], [-B, 0]], closed: false}];
  entablature(g, run);
  course(g, [{path: [[B, 0], [B, d], [1.03, d]], closed: false}, {path: [[-1.03, d], [-B, d], [-B, 0]], closed: false}], [[.045, 0], [.045, .11], [.018, .15], [0, .16]]);
  // Marble: bowed shelf on two scrolled jambs.
  g.mat('loungeMarble'); g.step = .16;
  const S = (k, x) => d + (.30 + .05 * Math.cos(x / 1.02 * Math.PI * 2) + .035 * Math.cos(x / 1.02 * Math.PI)) * k, xs = range(-1.02, 1.02, 30).reverse(), row = (k, z, o = 0) => xs.map(x => [x * (1 + o), S(k, x), z]);
  g.loft([row(.80, 1.03), row(.90, 1.055), row(1.0, 1.065), row(1.02, 1.09), row(1.0, 1.115), row(.96, 1.12)], {creaseRow: [2, 4]});
  g.fill([...xs.map(x => [x, S(.96, x)]), [-1.02, d], [1.02, d]], ([x, y]) => [x, y, 1.12]); g.fill([...xs.map(x => [x, S(.80, x)]), [-1.02, d], [1.02, d]], ([x, y]) => [x, y, 1.03], {flip: true});
  for (const e of [-1, 1]) g.quad([e * 1.02, e > 0 ? d : S(1, 1.02), 1.03], [0, (e > 0 ? 1 : -1) * (S(1, 1.02) - d), 0], [0, 0, .09]);
  // Frieze that dips to a shell in the middle.
  const lowEdge = x => .80 + .07 * Math.cos(x / .56 * Math.PI) * -1 * (Math.abs(x) < .56 ? 1 : 0) + (Math.abs(x) >= .56 ? .07 : 0), fr = range(-.70, .70, 28).reverse();
  g.loft([fr.map(x => [x, S(.62, x), Math.min(.87, lowEdge(x))]), fr.map(x => [x, S(.72, x), .95]), fr.map(x => [x, S(.74, x), 1.03])]);
  g.loft([fr.map(x => [x, d - .02, Math.min(.87, lowEdge(x))]), fr.map(x => [x, S(.62, x), Math.min(.87, lowEdge(x))])], {});
  g.at(place(0, S(.68, 0), .90), () => { shell(g, 0, 0, .10, {n: 9}); for (const e of [-1, 1]) { leaf(g, [e * .05, -.01], e > 0 ? .1 : Math.PI - .1, .24, .018, {bend: e * 3}); cscroll(g, [e * .33, .02], e > 0 ? -.15 : Math.PI + .15, .30, e * 3, e * 40, {w: .012}); } });
  for (const e of [-1, 1]) {
    g.at(place(e * .82, d, 0), () => {
      slab(g, [[0, 0], [.27, 0], [.27, .13], [.215, .16], [.19, .30], [.175, .55], [.20, .76], [.255, .90], [.28, .98], [.275, 1.03], [0, 1.03]], 'x', -.15, .15, {crease: 40});
      g.at(place(0, .215, .84), () => { shell(g, 0, .03, .08, {n: 5}); leaf(g, [0, .0], -Math.PI / 2, .24, .024, {y: -.01}); for (const f of [-1, 1]) cscroll(g, [f * .09, -.02], f > 0 ? -1.3 : Math.PI + 1.3, .20, -f * 6, -f * 70, {w: .010, y: .012}); });
      g.box([-.17, 0, 0], [.17, .30, .10], {bevel: .008});
    });
    g.box([Math.min(e * .50, e * .68), d - .02, 0], [Math.max(e * .50, e * .68), d + .10, .98], {bevel: .006});
  }
  g.box([-1.15, d - .3, 0], [1.15, d + .66, .035], {bevel: .01});
  // Hearth with a dog grate.
  g.mat('soot'); const y0 = d - .02, b = d - .27;
  g.quad([.42, b, .03], [-.84, 0, 0], [0, 0, .9]); g.quad([.50, y0, .03], [-.08, b - y0, 0], [0, 0, .9]); g.quad([-.42, b, .03], [-.08, y0 - b, 0], [0, 0, .9]); g.quad([-.5, b, .9], [1, 0, 0], [0, y0 - b, 0], {back: true});
  g.mat('grate');
  const bow = t => [mix(-.34, .34, t), y0 + .02 + .11 * Math.sin(t * Math.PI)];
  for (const z of [.16, .22, .28, .34]) g.tube(range(0, 1, 12).map(t => [...bow(t), z]), .009, 6); for (const t of [0, .5, 1]) g.tube([[...bow(t), .06], [...bow(t), .40]], .012, 6);
  for (let i = 0; i < 34; i++) { const u = (i * .618) % 1, v = (i * .7549) % 1, q = .035 + .03 * ((i * .569) % 1); g.mat(i % 4 ? 'soot' : 'loungeEmber'); g.at(place(mix(-.3, .3, u), y0 - .16 + .2 * v, .19 + .08 * Math.sin(u * Math.PI) * (1 - v), i), () => g.turn([[0, -q], [q * .9, -q * .4], [q, q * .3], [q * .4, q * .8], [0, q * .85]], 6, {crease: 10})); }
  g.lamp([0, y0 + .02, .34], [1, .42, .14], 1.6, .15);
  g.mat('loungeGilt');
  for (const e of [-1, 1]) g.at(place(e * .43, d + .16, .035), () => { g.turn([[.06, 0], [.065, .02], [.03, .05], [.02, .10], [.035, .15], [.02, .2], [.018, .30], [.035, .34], [.04, .38], [.02, .43], [0, .45]], 12); });
  g.tube([[-1.02, d + .30, .10], [-1.02, d + .56, .10], ...range(-.95, .95, 8).map(x => [x, d + .60, .10]), [1.02, d + .56, .10], [1.02, d + .30, .10]], .014, 7, {caps: true});
  for (const x of range(-.95, .95, 12)) g.tube([[x, d + .60, .035], [x, d + .60, .10]], .006, 5);
  g.at(place(0, d + .17, 1.12), () => diana(g));
  for (const e of [-1, 1]) g.at(place(e * .66, d + .16, 1.12), () => { g.mat('loungeGilt'); g.turn([[.07, 0], [.07, .015], [.03, .04], [.018, .10], [.03, .15], [.014, .2], [.012, .26]], 12); for (const q of [0, 2.1, 4.2]) { const c = Math.cos(q), n = Math.sin(q); g.tube(range(0, 1, 6).map(t => [c * .11 * t, n * .11 * t, .26 - .04 * Math.sin(t * Math.PI) + .04 * t]), .006, 5); g.at(place(c * .11, n * .11, .30), () => { g.mat('china'); g.turn([[.009, 0], [.009, .08], [0, .081]], 7); g.mat('loungeFlame'); g.turn([[.006, .08], [.012, .098], [0, .14]], 7); g.mat('loungeGilt'); }); } g.lamp([0, 0, .40], [1, .72, .42], 1.6, .1); });
}
// After the Diana of Versailles: striding, reaching for an arrow, a hind
// beside her. About .62 m with its base.
function diana(g) {
  g.mat('bronze');
  g.box([-.17, -.085, 0], [.17, .085, .035], {bevel: .006}); g.box([-.155, -.075, .035], [.155, .075, .055], {bevel: .006});
  const t = (p, r, n = 8) => g.tube(p, r, n, {caps: true}), z = .055;
  t([[.055, .01, z + .005], [.045, .005, z + .05], [.03, .012, z + .13], [.015, .01, z + .24]], k => .013 + .017 * k); t([[.075, .02, z + .008], [.045, .01, z + .008]], .010);
  t([[-.085, -.01, z + .02], [-.065, -.01, z + .06], [-.04, .0, z + .13], [-.012, .0, z + .24]], k => .012 + .018 * k); t([[-.075, -.005, z + .010], [-.092, -.012, z + .028]], .009);
  // Short tunic with its folds blown back, girdle and bodice.
  const rings = [[.17, .075, .052], [.21, .066, .046], [.27, .052, .038], [.315, .037, .029], [.335, .036, .027], [.38, .046, .034], [.415, .043, .030], [.44, .020, .018]];
  g.loft(rings.map(([h, a, b], i) => Array.from({length: 24}, (_, j) => { const q = j / 24 * TAU, f = i < 3 ? 1 + .09 * Math.cos(q * 8 + i) : 1; return [a * f * Math.cos(q) - (i < 2 ? .008 : 0), b * f * Math.sin(q), z + h - (i === 0 ? .012 * Math.cos(q * 4) : 0)]; })), {closeU: true});
  t([[0, 0, z + .43], [.003, .003, z + .47]], .014); g.at(place(.004, .004, z + .495), () => { g.turn([[0, -.028], [.016, -.02], [.022, 0], [.021, .015], [.012, .028], [0, .031]], 12); g.at(place(-.022, 0, .012), () => g.turn([[0, -.012], [.012, 0], [0, .012]], 8)); });
  t([[-.038, 0, z + .415], [-.075, .015, z + .43], [-.075, .0, z + .475], [-.035, -.025, z + .478]], k => .013 - .005 * k); t([[.038, 0, z + .41], [.065, .015, z + .35], [.085, .04, z + .29]], k => .012 - .004 * k);
  t([[-.03, -.035, z + .36], [-.045, -.03, z + .50]], .012); t([[.10, .045, z + .36], [.115, .05, z + .27], [.09, .045, z + .19]], .004, 5);
  // Hind.
  t([[.11, .045, z + .13], [.06, .045, z + .14], [.0, .045, z + .135]], k => .024 + .004 * Math.sin(k * 3)); t([[.11, .045, z + .14], [.135, .045, z + .19]], .012); t([[.13, .045, z + .195], [.165, .045, z + .185]], k => .012 - .005 * k);
  for (const [x, o] of [[.12, .01], [.10, -.01], [.02, -.008], [0, .012]]) t([[x, .045 + o, z + .125], [x + .006, .045 + o, z + .06], [x, .045 + o, z]], k => .009 - .004 * k, 6);
  for (const e of [-1, 1]) t([[.135, .045 + e * .004, z + .205], [.128, .045 + e * .016, z + .235], [.140, .045 + e * .02, z + .262]], .003, 4);
}

// --- furniture -----------------------------------------------------------------
function furnish(s, L) {
  s.part({id: 'lounge/furniture', name: 'Furniture', parent: 'lounge', material: 'loungeDamask', evidence: `${F80} for place; ${F79} for form`, ...OLY,
    note: 'Fig. 80 marks round and square chairs but not their kind. Which form stands where is inferred.'}, g => g.at(L, () => {
    const items = itemsIn('a-lounge'), tables = items.filter(i => ['cards', 'oval', 'low'].includes(i.kind));
    let n = 0;
    for (const i of items) {
      const turn = i.angle + Math.PI / 2, put = (k, z = 0, o) => g.put('lounge/' + k, i.x, i.y, .004 + z, turn, o);
      if (i.kind === 'sofa') put(Math.abs(i.y) > 6.5 ? 'settee' : 'sofa');
      else if (i.kind === 'low') { put('low'); if (Math.abs(i.x + i.y * 3) % 1 < .4) put('tea', .70); }
      else if (i.kind === 'oval') { put('oval'); if (i.x > 125) put('tea', .74); }
      else if (i.kind === 'cards') {
        put('cards');
        if (Math.abs(i.y) > 8.5) { put('lamp', .74); g.lamp([i.x, i.y, .98], [1, .62, .36], 1.2, .07); }
      } else if (i.kind === 'saloon') {
        const t = tables.map(t => [Math.hypot(t.x - i.x, t.y - i.y), t]).sort((a, b) => a[0] - b[0])[0], k = n++;
        if (t[1].kind === 'cards' && t[0] < .86) put(Math.abs(i.y) > 8.5 ? 'side' : k % 2 ? 'side' : 'tub');
        else if (Math.abs(i.y) > 6.3) put(['easy', 'side', 'tub'][k % 3]);
        else put(['wing', 'shell', 'easy', 'tub'][k % 4]);
      }
    }
  }));
}
