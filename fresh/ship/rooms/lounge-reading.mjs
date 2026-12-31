// First-class reading and writing room, A deck. White, late Georgian.
//
// Plan, openings and furniture: Titanic's plan and The Shipbuilder 1911,
// Fig. 80. Everything else: Olympic, Fig. 81. The post stands under the beam
// that runs from the fire to the forward wall. The plate puts it four tenths of
// the way along, in line with the posts of the lounge.
import {roomOf, itemsIn} from '../plan.mjs';
import {sash, door, mitred} from '../fittings.mjs';
import {onFrame} from './steel-rooms.mjs';
import {level, lined, around, course, strip, ribbon, rib, gaps, plain, shape, frame, BEAD, FINE, box4, eared, shrink, hang, slab, range, dist, TAU, leaf, shell, cscroll, sscroll, place, mix, onWall} from './lounge-kit.mjs';

const OLY = {status: 'sister', ship: 'Olympic'};
const F81 = 'Shipbuilder 1911, Fig. 81', F80 = 'Shipbuilder 1911, Fig. 80', NARA = 'NARA 5722336';
// SILL is the cap of the dado: a quarter of the wall in Fig. 81, so the lounge's .83. The camera of
// that plate cannot be fitted to Titanic's plan (its bow misses by 50 dots of 2400).
export const SILL = .83;
// The ceiling is that of the lounge, 11 ft 4 clear (lounge-saloon.mjs). What stands on the wall was
// read from the plate as a share of a wall of 3.73 and keeps its share, S; so the dado of .83 is
// now a quarter of the wall, as the plate has it (it was .22).
export const CEIL = 3.454;
const S = CEIL / 3.73, TOP = 2.95 * S, BEAM = 2.93, SOFFIT = 3.20 * S, WALL = 141.35, STEP = .30, POST = [onFrame(136.5), BEAM]; // read at 136.5 by the plate; frame 8 forward is at 136.25
const white = 'loungeWhite', carved = 'loungeWhiteCarved';
const ARCHI = [[0, 0], [0, .016], [.012, .030], [.034, .026], [.05, .04], [.07, .034], [.078, .012], [.078, 0], [0, 0]];

export function reading(s) {
  const r = roomOf('a-reading'), walls = lined(r, .05), L = level(r);
  s.part({id: 'lounge/reading', name: 'First-class reading and writing room', parent: 'ship', material: white, evidence: `${NARA}; ${F80}; ${F81}`, region: 'lounge', ...OLY,
    note: 'Plan from Titanic. Finish from Olympic: no photograph of Titanic’s own room was found in the evidence.'});
  const part = (o, draw) => s.part({parent: 'lounge/reading', material: white, evidence: F81, ...OLY, ...o, id: 'lounge/reading/' + o.id}, g => { g.step = .32; g.at(L, () => draw(g)); });

  part({id: 'carpet', name: 'Carpet', material: 'loungePlain'}, g => {
    g.fill(r.ring, ([x, y]) => [x, y, .004], {step: .4, uv: ([x, y]) => [y, x]});
    // Raised recess with two steps before it.
    const U = [[WALL + .02, 3.10], [145.48, 3.10], [145.48, 8.33], [WALL + .02, 8.33]];
    g.fill(U, ([x, y]) => [x, y, STEP], {step: .4, uv: ([x, y]) => [y, x]});
    for (const [i, x] of [WALL - .44, WALL - .20].entries()) { const z = STEP * (i + 1) / 3; g.quad([x, 4.0, z], [.26 + (i ? .0 : 0), 0, 0], [0, 3.05, 0], {step: .5}); }
    g.mat(white);
    for (const [i, x] of [WALL - .44, WALL - .20, WALL + .04].entries()) { const z = STEP * i / 3; g.quad([x, 7.05, z], [0, -3.05, 0], [0, 0, STEP / 3 - .012], {step: .04}); g.box([x - .015, 4.0, z + STEP / 3 - .014], [x + .05, 7.05, z + STEP / 3 + .003], {bevel: .004}); }
    for (const y of [4.0, 7.05]) g.box([WALL - .46, y - .02, 0], [WALL, y + .02, STEP / 3 + .02], {bevel: .004});
  });
  part({id: 'walls', name: 'White panelling', note: 'Panels are fitted to Titanic’s walls. Their ears, carved borders and narrow strips follow the plate.'}, g => {
    for (const w of walls) g.at(w.frame, () => side(g, w));
    const stop = w => [...w.holes.filter(h => h.type === 'door').map(h => [h.a - .10, h.b + .10]), ...(w.i === 14 ? [[8.29 - 3.127 - 1.02, 8.29 - 3.127 + 1.02]] : [])];
    const low = around(walls, stop), high = around(walls);
    course(g, low, [[.035, 0], [.035, .14], [.022, .165], [0, .18]]);
    course(g, low, [[0, SILL - .10], [.014, SILL - .095], [.02, SILL - .06]]); g.mat(carved); strip(g, low, .020, SILL - .06, SILL - .015, 3.2); g.mat(white); course(g, low, [[.02, SILL - .015], [.045, SILL - .010], [.05, SILL + .012], [.035, SILL + .02], [0, SILL + .022]]);
    entablature(g, high);
  });
  part({id: 'windows', name: 'Bow and side windows', evidence: `${F81}; ${NARA}`, note: 'Titanic’s plan has eight short faces in the bow. They are paired here behind four sets of curtains.'}, g => {
    for (const w of walls) for (const h of w.holes) if (h.type === 'window') g.at(w.frame, () => { const c = (h.a + h.b) / 2; g.at(place(c, 0, h.lo), () => window(g, h.b - h.a, h.hi - h.lo, w.l > 1 ? 4 : 2)); });
    curtains(g, walls);
  });
  part({id: 'partition', name: 'Arch of the recess', evidence: `${F81}; ${F80}`}, partition);
  part({id: 'door', name: 'Door', evidence: `${NARA} for place`, status: 'inferred', ship: 'Titanic'}, g => { for (const w of walls) for (const h of w.holes) if (h.type === 'door') g.at(w.frame, () => {
    const c = (h.a + h.b) / 2, W = h.b - h.a;
    g.at(place(c, .0, 0, Math.PI), () => door(g, W - .02, h.hi - .03, {wood: white}));
    g.mat(white); frame(g, [[c - W / 2, 0], [c - W / 2, h.hi], [c + W / 2, h.hi], [c + W / 2, 0]], 0, ARCHI, false);
    const o = eared(c - W / 2 - .02, c + W / 2 + .02, h.hi + .20, TOP - .08, .07, .035); frame(g, o, 0, BEAD); hang(g, 'lounge/crest-white', c, .006, (h.hi + TOP) / 2 + .03, .8);
  }); });
  part({id: 'fire', name: 'Chimneypiece and clock', evidence: `${F81}; ${F80} for place`}, g => g.at(walls[14].frame, () => g.at(place(8.29 - 3.127, FORTH, 0), () => fire(g))));
  part({id: 'post', name: 'Fluted column', note: 'Place recovered from the plate to about 20 cm along the beam, then set on the nearest frame, .25 m aft.'}, g => g.at(place(POST[0], POST[1], 0), () => column(g)));
  part({id: 'ceiling', name: 'Ceiling and beam'}, g => ceiling(g, r));
  s.kind('lounge/bowl', {material: 'loungeCrystal', evidence: F81, ...OLY, label: 'Beaded bowl light'}, bowl);
  part({id: 'lights', name: 'Beaded bowl lights', material: 'loungeCrystal', note: 'Two large ones inboard of the beam, smaller ones beyond it. Exact places inferred.'}, g => {
    for (const [x, y, k] of [[135.05, -.15, 1.25], [139.35, -.15, 1.25], [134.8, 4.75, .9], [139.4, 4.75, .9], [137.05, 6.15, 1], [135.0, 7.45, .8], [139.2, 7.45, .8], [143.4, 5.7, .9]]) {
      g.put('lounge/bowl', x, y, CEIL, 0, {scale: k}); g.lamp([x, y, CEIL - .38 * k], [1, .80, .56], 3.6 * k * k, .22 * k);
      g.put('lounge/rosette', x, y + .40 * k, CEIL, 0, {scale: [.9 * k, .7 * k, .9]}); g.put('lounge/rosette', x, y - .40 * k, CEIL, Math.PI, {scale: [.9 * k, .7 * k, .9]});
      g.put('lounge/rosette', x + .46 * k, y, CEIL, -Math.PI / 2, {scale: [.6 * k, .6 * k, .9]}); g.put('lounge/rosette', x - .46 * k, y, CEIL, Math.PI / 2, {scale: [.6 * k, .6 * k, .9]});
    }
  });
  part({id: 'brackets', name: 'Wall brackets', material: 'loungeBronze'}, g => {
    const put = (x, z = 1.72) => { hang(g, 'lounge/reading-sconce', x, .012, z, 1.25); g.lamp([x, .2, z + .22], [1, .66, .38], .9, .12); };
    g.at(walls[1].frame, () => { put(.62); put(3.10); put(5.56); }); g.at(walls[14].frame, () => { put(1.55); put(7.15); put(10.55); }); g.at(walls[0].frame, () => { put(.75); put(4.4); });
    g.at(walls[3].frame, () => { put(.85, 1.95); put(4.4, 1.95); });
  });
  furnish(s, L);
}

function entablature(g, runs) {
  const up = u => TOP + u * S, line = p => course(g, runs, p.map(([o, u]) => [o, up(u)]));
  g.mat(white); line([[0, 0], [.02, .005], [.03, .025], [.04, .03], [.04, .055], [.018, .07]]);
  g.mat(carved); strip(g, runs, .018, up(.07), up(.36), 1.05);
  g.mat(white); line([[.018, .36], [.03, .37], [.045, .40], [.05, .455], [.09, .46], [.095, .50]]);
  g.mat(carved); strip(g, runs, .095, up(.50), up(.585), 3.4);
  g.mat(white); line([[.095, .585], [.12, .59], [.125, .62], [.16, .665], [.21, .69], [.225, .73], [.24, .735], [.245, .78]]);
  // Dentils.
  for (const r of runs) { const p = r.closed ? [...r.path, r.path[0]] : r.path; for (let i = 1; i < p.length; i++) { const l = dist(p[i - 1], p[i]), n = Math.floor(l / .075); g.at(place(p[i - 1][0], p[i - 1][1], 0, Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0])), () => { for (let k = 0; k < n; k++) { const x = (k + .22) * l / n; g.box([x, -.086, up(.402)], [x + .042, -.045, up(.452)], {skip: '+y+z', step: 1}); } }); } }
}
function carvedBand(g, path, w, y) {
  const n = path.length, d = shrink(path, w); let far = 0; g.mat(carved);
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [path[i], path[(i + 1) % n], d[i], d[(i + 1) % n]], l = dist(a, b), k = Math.max(1, Math.ceil(l / .3)), f = far;
    g.loft([0, .25, .5, .75, 1].map(t => range(0, 1, k).map(s => [mix(mix(a[0], b[0], s), mix(c[0], e[0], s), t), y, mix(mix(a[1], b[1], s), mix(c[1], e[1], s), t)])), {uv: (r, j) => [(f + l * j / k) * 1.5, r * .25 * w * 1.5]}); far += l;
  }
  g.mat(white);
}

function strips(g, a, b) { frame(g, box4(a, b, SILL + .13, TOP - .12), 0, FINE.map(([o, u]) => [o * 1.6, u * 1.5])); frame(g, box4(a + .045, b - .045, SILL + .175, TOP - .165), 0, FINE); }
function great(g, a, b) {
  const p = eared(a, b, SILL + .13, TOP - .12, .13, .06);
  frame(g, p, 0, BEAD.map(([o, u]) => [o, u * 1.2])); carvedBand(g, shrink(p, .012), .062, .008); frame(g, shrink(p, .085), 0, FINE.map(([o, u]) => [o * 1.3, u * 1.4]));
}
function side(g, w) {
  g.mat(white);
  const up = w.i >= 2 && w.i <= 4 ? STEP : 0; void up;
  const fire = w.i === 14 ? [{a: 8.29 - 3.127 - .98, b: 8.29 - 3.127 + .98, lo: 0, hi: 1.28}] : [];
  plain(g, 0, w.l, 0, CEIL, 0, [...w.holes, ...(w.i === 14 ? [{a: 8.29 - 3.127 - .48, b: 8.29 - 3.127 + .48, lo: 0, hi: .92}] : [])]);
  if (w.i >= 5 && w.i <= 12) return;
  const M = .10, span = w.i === 4 ? [[0, 145.45 - WALL - .10], [145.45 - WALL + .10, w.l]] : [[0, w.l]];
  for (const [A, B] of span) {
    const clear = [...w.holes, ...fire].map(h => ({a: h.a - M - (h.type === 'window' ? .22 : 0), b: h.b + M + (h.type === 'window' ? .22 : 0)}));
    for (const [a, b] of gaps(w.l, clear).map(([a, b]) => [Math.max(a, A), Math.min(b, B)])) {
      const l = b - a; if (l < .24) continue;
      if (l < .72) { strips(g, a + .06, b - .06); continue; }
      if (l < 1.7) { great(g, a + .10, b - .10); continue; }
      const n = Math.max(1, Math.round((l - .46) / 2.5)), t = .46, k = (l - t * (n + 1)) / n;
      for (let i = 0; i <= n; i++) strips(g, a + i * (k + t) + .06, a + i * (k + t) + t - .06);
      for (let i = 0; i < n; i++) great(g, a + t + i * (k + t) + .05, a + t + i * (k + t) + k - .05);
    }
    // Dado: long plain sunk panels.
    for (const [a, b] of gaps(w.l, [...w.holes.filter(h => h.type === 'door'), ...fire].map(h => ({a: h.a - M, b: h.b + M}))).map(([a, b]) => [Math.max(a, A), Math.min(b, B)])) { const n = Math.max(1, Math.round((b - a) / 1.3)); if (b - a > .3) for (let i = 0; i < n; i++) frame(g, box4(mix(a, b, i / n) + .08, mix(a, b, (i + 1) / n) - .08, .26, SILL - .17), 0, FINE.map(([o, u]) => [o * 1.4, u * 1.4])); }
  }
  // The round frame over the fire hangs in its own panel.
  if (w.i === 14) { const c = 8.29 - 3.127; frame(g, eared(c - .92, c + .92, 1.42, TOP - .12, .13, .06), 0, BEAD.map(([o, u]) => [o, u * 1.2])); }
}

function window(g, w, h, across) {
  const x = w / 2, bar = (x0, z0, x1, z1, y0 = -.055, y1 = -.025) => g.box([x0, y0, z0], [x1, y1, z1], {bevel: .004});
  // Clear of the lining of the opening: teak and white lay in one plane.
  sash(g, w - .004, h - .002, {frame: .05, depth: .028, set: -.084, mullions: across > 2 ? 1 : 0, transom: h * .74, wood: 'store/teak-dark'}); // as the bays of the saloon
  g.mat(white);
  g.quad([-x, -.08, 0], [0, .085, 0], [0, 0, h], {back: true}); g.quad([x, .005, 0], [0, -.085, 0], [0, 0, h], {back: true}); g.quad([-x, -.08, h], [0, .085, 0], [w, 0, 0], {back: true}); g.quad([-x, .005, .002], [0, -.085, 0], [w, 0, 0], {back: true});
  mitred(g, -x, 0, x, h, -.042, -.055, -.025, {b: .004});
  for (let i = 1; i < across; i++) { const u = mix(-x + .04, x - .04, i / across), t = across === 4 && i === 2 ? .022 : .009; bar(u - t, .04, u + t, h - .04, -.050, -.030); }
  for (let j = 1; j < 6; j++) { const z = mix(.045, h - .045, j / 6); bar(-x + .04, z - .009, x - .04, z + .009, -.049, -.031); }
  g.mat('glass'); g.quad([x - .035, -.040, .04], [-w + .07, 0, 0], [0, 0, h - .08], {step: .4});
  g.mat(white); if (across > 2) frame(g, [[-x, 0], [-x, h], [x, h], [x, 0]], 0, ARCHI, false);
}
function curtains(g, walls) {
  const z0 = SILL + .01, zt = 2.66, H = [1, 1.35, zt - z0];
  const pelmet = (x0, x1) => { g.mat(white); g.box([x0, .0, zt - .02], [x1, .115, zt + .03], {bevel: .006}); g.mat('loungeRose'); const n = Math.round((x1 - x0) / .02); g.loft([zt - .13, zt - .02].map((z, i) => range(0, n, n).map(k => [mix(x1, x0, k / n), .095 + .008 * Math.cos(k * 1.5), z + (i ? 0 : .018 * Math.cos(k / n * TAU * Math.round((x1 - x0) / .33)))])), {both: true}); };
  // Four pairs along the bow, one at each other window.
  for (let i = 5; i < 13; i += 2) { const a = walls[i], b = walls[i + 1]; g.at(a.frame, () => { pelmet(0, a.l + .005); g.put('lounge/drape-l', .03, .02, z0, Math.PI / 2, {scale: [1, .72, H[2]]}); }); g.at(b.frame, () => { pelmet(-.005, b.l); g.put('lounge/drape-r', b.l - .03, .02, z0, Math.PI / 2, {scale: [1, .72, H[2]]}); });
    g.mat(white); g.at(a.frame, () => g.box([a.l - .035, -.02, SILL], [a.l + .035, .02, TOP], {bevel: .006, step: .5})); }
  for (const i of [4, 13]) for (const h of walls[i].holes) g.at(walls[i].frame, () => { const a = Math.max(.02, h.a - .22), b = Math.min(walls[i].l - .02, h.b + .22); pelmet(a, b); g.put('lounge/drape-l', a + .01, .02, z0, Math.PI / 2, {scale: [1, 1, H[2]]}); g.put('lounge/drape-r', b - .01, .02, z0, Math.PI / 2, {scale: [1, 1, H[2]]}); });
}

// Wall across the forward end: a wide low arch between two narrow lights.
function partition(g) {
  const y0 = 3.13, y1 = 8.29, T = .09, l = y1 - y0, C = (7.02 + 4.03) / 2, W = 1.42, sp = 2.38 * S, rise = .46 * S, head = 2.90 * S, eye = 2.37;   // eye: middle of the ovals, between the lights and the frieze
  for (const e of [-1, 1]) {
    const up = e > 0 ? STEP : 0;
    g.at(place(WALL + e * T, e > 0 ? y1 : y0, 0, e > 0 ? -Math.PI / 2 : Math.PI / 2), () => {
      const at = y => e > 0 ? y1 - y : y - y0, c = at(C), lights = [[3.13, 4.03], [7.02, 8.29]].map(([a, b]) => at((a + b) / 2));
      const arc = range(0, Math.PI, 28).map(t => [c + W * Math.cos(t), sp + rise * Math.sin(t) ** .8]);
      g.mat(white);
      plain(g, 0, l, up, CEIL, 0, [{a: c - W, b: c + W, lo: up, hi: head}, ...lights.map(m => ({a: m - .24, b: m + .24, lo: SILL + .06, hi: 2.02}))]);
      for (const f of [-1, 1]) { const h = arc.filter(p => f * (p[0] - c) >= -1e-6); shape(g, [...h, [c + f * W, head]], 0, {step: .5}); }
      const path = [[c - W, up], ...[...arc].reverse(), [c + W, up]];
      frame(g, path, 0, ARCHI.map(([o, u]) => [o * 1.2, u * 1.2]), false);
      // Reveal of this half of the wall.
      g.loft([0, -T].map(y => path.map(([x, z]) => [x, y, z])), {});
      // Pilasters that carry the arch.
      for (const f of [-1, 1]) { const x = c + f * (W + .03); g.at(place(x, .02, 0), () => { g.box([-.10, -.02, up], [.10, .09, up + .16], {bevel: .008}); g.box([-.085, -.02, up + .16], [.085, .065, sp - .12], {bevel: .006, step: .5}); g.box([-.11, -.02, sp - .03], [.11, .10, sp + .02], {bevel: .008}); shell(g, 0, sp - .10, .07, {n: 5, y: .065}); for (const q of [-1, 1]) cscroll(g, [q * .07, sp - .07], q > 0 ? -.3 : Math.PI + .3, .16, q * 10, q * 110, {w: .010, y: .075}); for (const q of [-.045, 0, .045]) g.box([q - .009, .064, up + .24], [q + .009, .072, sp - .18], {step: .8}); g.box([-.115, -.02, SILL - .03], [.115, .095, SILL + .03], {bevel: .01}); }); }
      for (const m of lights) {
        frame(g, box4(m - .24, m + .24, SILL + .06, 2.02), 0, ARCHI.map(([o, u]) => [o * .8, u]));
        if (e < 0) { g.quad([m - .24, -2 * T, SILL + .06], [0, 2 * T, 0], [0, 0, 1.25], {back: true}); g.quad([m + .24, 0, SILL + .06], [0, -2 * T, 0], [0, 0, 1.25], {back: true}); for (const q of [-.08, .08]) g.box([m + q - .009, -T - .01, SILL + .06], [m + q + .009, -T + .01, 2.02], {step: .6}); for (const j of [1, 2, 3, 4]) { const z = mix(SILL + .06, 2.02, j / 5); g.box([m - .24, -T - .01, z - .009], [m + .24, -T + .01, z + .009], {step: .6}); } g.mat('glass'); g.quad([m + .24, -T, SILL + .06], [-.48, 0, 0], [0, 0, 1.25]); g.mat(white); }
        // Oval over each light.
        const o = range(0, 31, 31).map(i => [m - .19 * Math.cos(i / 32 * TAU), eye + .24 * Math.sin(i / 32 * TAU)]);
        g.mat('mirror'); shape(g, o, .004, {step: .2}); g.mat(white); frame(g, o, .0, ARCHI); for (const j of [-.08, .08]) { g.tube([[m - .165, .010, eye + j], [m + .165, .010, eye + j]], .006, 4); g.tube([[m + j * .8, .010, eye - .21], [m + j * .8, .010, eye + .21]], .006, 4); }
      }
      const run = [{path: [[l, 0], [c + W + .13, 0]], closed: false}, {path: [[c - W - .10, 0], [0, 0]], closed: false}];
      course(g, run, [[.035, up], [.035, up + .14], [.022, up + .165], [0, up + .18]]); course(g, run, [[0, SILL - .10], [.02, SILL - .06], [.045, SILL - .010], [.05, SILL + .012], [.035, SILL + .02], [0, SILL + .022]]);
      entablature(g, [{path: [[l, 0], [0, 0]], closed: false}]);
    });
  }
}

// The chimneypiece stands forward so that its hearth clears the lounge behind.
const FORTH = .17;
function fire(g) {
  const W = .98, H = 1.26; void W;
  g.mat('marble'); g.step = .18;
  for (const e of [-1, 1]) g.box([Math.min(e * .48, e * .90), -FORTH, 0], [Math.max(e * .48, e * .90), .004, 1.19], {bevel: .004});
  g.box([-.48, -FORTH, .95], [.48, .004, 1.19], {}); g.box([-1.04, -FORTH, 1.18], [1.04, .004, H], {bevel: .004});
  for (const e of [-1, 1]) {
    const bx = (a, b, d, z0, z1, k = .006) => g.box([Math.min(e * a, e * b), 0, z0], [Math.max(e * a, e * b), d, z1], {bevel: k});
    bx(.48, .66, .10, 0, .96); bx(.66, .90, .17, 0, .13); bx(.68, .88, .15, .13, .98);
    frame(g, box4(Math.min(e * .72, e * .84), Math.max(e * .72, e * .84), .20, .72), .15, FINE);
    // Long console under each end of the shelf.
    g.at(place(e * .78, .15, .80), () => { slab(g, [[-.02, -.10], [.02, -.10], [.035, 0], [.045, .12], [.09, .24], [.15, .33], [.15, .38], [-.02, .38]], 'x', -.075, .075, {crease: 40}); leaf(g, [0, .30], -Math.PI / 2, .34, .05, {y: .05}); });
  }
  g.box([-.66, 0, .92], [.66, .12, 1.18], {bevel: .006}); g.box([-.24, .10, .95], [.24, .145, 1.15], {bevel: .008});
  // Swag on the tablet.
  g.at(place(0, .148, 0), () => { for (let i = 0; i <= 14; i++) { const t = i / 14, q = .010 + .011 * Math.sin(t * Math.PI); g.at(place(mix(-.15, .15, t), 0, 1.10 - .055 * Math.sin(t * Math.PI)), () => g.turn([[0, -q], [q, 0], [0, q]], 6)); } for (const e of [-1, 1]) { shell(g, e * .16, 1.105, .025, {n: 5, y: 0}); leaf(g, [e * .16, 1.09], -Math.PI / 2, .09, .012, {y: 0}); } });
  g.mould([[0, 1.18], [.17, 1.18], [.19, 1.195], [.23, 1.205], [.25, 1.225], [.255, 1.25], [.24, H], [0, H]], [[1.04, 0, 0], [-1.04, 0, 0]], {step: .4}); for (const e of [-1, 1]) g.fill([[0, 1.18], [.17, 1.18], [.19, 1.195], [.23, 1.205], [.25, 1.225], [.255, 1.25], [.24, H], [0, H]], ([o, v]) => [e * 1.04, o, v], {flip: e < 0});
  g.box([-1.10, -.18, 0], [1.10, .60, .03], {bevel: .008});
  g.mat('soot'); g.quad([.40, -.20, .03], [-.80, 0, 0], [0, 0, .95]); g.quad([.50, .02, .03], [-.10, -.22, 0], [0, 0, .95]); g.quad([-.40, -.20, .03], [-.10, .22, 0], [0, 0, .95]); g.quad([-.5, -.20, .95], [1, 0, 0], [0, .22, 0], {back: true});
  g.mat('grate');
  g.box([-.48, .02, .70], [.48, .045, .94], {bevel: .004}); slab(g, [[.03, .72], [.12, .66], [.13, .67], [.045, .76]], 'x', -.34, .34); for (const e of [-1, 1]) g.box([Math.min(e * .37, e * .48), .02, .03], [Math.max(e * .37, e * .48), .045, .72], {bevel: .004});
  const bow = t => [mix(-.33, .33, t), .03 + .10 * Math.sin(t * Math.PI)]; for (const z of [.16, .22, .28, .34, .40]) g.tube(range(0, 1, 12).map(t => [...bow(t), z]), .008, 6); for (const t of [0, .5, 1]) g.tube([[...bow(t), .05], [...bow(t), .44]], .011, 6);
  for (let i = 0; i < 34; i++) { const u = (i * .618) % 1, v = (i * .7549) % 1, q = .035 + .03 * ((i * .569) % 1); g.mat(i % 4 ? 'soot' : 'loungeEmber'); g.at(place(mix(-.29, .29, u), -.10 + .17 * v, .19 + .10 * Math.sin(u * Math.PI) * (1 - v), i), () => g.turn([[0, -q], [q * .9, -q * .4], [q, q * .3], [q * .4, q * .8], [0, q * .85]], 6, {crease: 10})); }
  g.lamp([0, .05, .36], [1, .42, .14], 1.6, .15);
  // Railed brass fender and irons.
  g.mat('brass'); const fp = [[-.98, .20], [-.98, .66], [.98, .66], [.98, .20]];
  for (const z of [.05, .13, .20]) g.tube(fp.map(p => [...p, z]), z > .15 ? .013 : .008, 6, {caps: true});
  for (let i = 1; i < 4; i++) { const [a, b] = [fp[i - 1], fp[i]], n = Math.round(dist(a, b) / .12); for (let k = 0; k <= n; k++) g.tube([[mix(a[0], b[0], k / n), mix(a[1], b[1], k / n), .03], [mix(a[0], b[0], k / n), mix(a[1], b[1], k / n), .20]], .006, 5); }
  for (const e of [-1, 1]) g.at(place(e * .42, .20, .03), () => g.turn([[.05, 0], [.05, .02], [.02, .04], [.017, .16], [.028, .2], [.017, .24], [.017, .42], [.034, .47], [.012, .53], [0, .55]], 12));
  // Bracket clock, dark, with a pointed crest.
  g.at(place(-.05, .13, H), () => {
    g.mat('loungeWalnut'); g.box([-.17, -.10, 0], [.17, .11, .04], {bevel: .006}); g.box([-.145, -.085, .04], [.145, .09, .33], {bevel: .008}); g.box([-.17, -.10, .33], [.17, .11, .36], {bevel: .008});
    g.loft([[.15, .36], [.14, .39], [.09, .42], [.075, .47], [.03, .49]].map(([q, z]) => [[q, -q * .6, z], [q, q * .65, z], [-q, q * .65, z], [-q, -q * .6, z]]), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
    g.mat('brass'); for (const x of [-.15, .15]) for (const y of [-.08, .09]) g.at(place(x, y, .36), () => g.turn([[.012, 0], [.016, .02], [.006, .035], [.010, .045], [0, .065]], 8)); g.at(place(0, 0, .49), () => g.turn([[.02, 0], [.024, .02], [.008, .04], [.012, .05], [0, .08]], 9));
    const ring = (q, o) => Array.from({length: 24}, (_, j) => [q * Math.cos(-j / 24 * TAU), o, .20 + q * Math.sin(-j / 24 * TAU)]); g.loft([ring(.105, .088), ring(.10, .10), ring(.092, .094)], {closeU: true}); g.mat('china'); g.loft([ring(.093, .094), ring(.045, .0945), ring(.001, .095)], {closeU: true}); if (g.props) g.put('prop/clock-hands', 0, .0955, .20, Math.PI / 2, {with: {r: .090}});
  });
  // Ring over the fire: two hoops joined by small bosses.
  g.mat('loungeBronze'); const hoop = (q, w) => g.tube(range(0, 40, 40).map(i => [q * Math.cos(i / 40 * TAU), .03 - FORTH, 2.21 + q * Math.sin(i / 40 * TAU)]), w, 7); hoop(.50, .016); hoop(.31, .011);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; g.at(place(.405 * Math.cos(a), .02 - FORTH, 2.21 + .405 * Math.sin(a)), () => shell(g, 0, 0, .035, {n: 7, spread: 2.8, y: .005})); }
}

// Fluted Ionic column on an eight-sided foot.
function column(g) {
  g.mat(white); const D = 3.20 - SOFFIT;   // the capital was drawn for a beam at 3.20 and comes down with it
  const oct = (q, z) => Array.from({length: 8}, (_, i) => [q * Math.cos((i + .5) / 8 * TAU), q * Math.sin((i + .5) / 8 * TAU), z]), all = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  g.loft([oct(.315, 0), oct(.315, .19), oct(.295, .215)], {closeU: true, creaseCol: all, creaseRow: [1]}); g.fill(oct(.295, 0).map(p => [p[0], p[1]]), ([x, y]) => [x, y, .215]);
  g.turn([[.27, .215], [.285, .235], [.285, .265], [.265, .285], [.235, .29], [.225, .31], [.24, .33], [.245, .35], [.225, .37], [.19, .375]], 28);
  const N = 20, sect = (q, d) => Array.from({length: N * 4}, (_, j) => { const a = j / (N * 4) * TAU, k = [0, .8, 1, .8][j % 4] * d; return [(q - k * .015) * Math.cos(a), (q - k * .015) * Math.sin(a)]; });
  const rows = [[.375, .188, 0], [.42, .185, 0], [.45, .184, 1], [1.2, .183, 1], [1.25, .183, 1], [2.0, .174, 1], [2.88 - D, .158, 1], [2.92 - D, .158, 0], [2.955 - D, .158, 0]];
  g.loft(rows.map(([z, q, d]) => sect(q, d).map(p => [...p, z])), {closeU: true});
  g.turn([[.158, 2.95], [.178, 2.955], [.182, 2.97], [.17, 2.985], [.19, 3.0], [.215, 3.03], [.215, 3.05]].map(([q, z]) => [q, z - D]), 28);
  g.box([-.23, -.23, 3.13 - D], [.23, .23, 3.20 - D], {bevel: .014}); g.box([-.19, -.19, 3.04 - D], [.19, .19, 3.14 - D], {bevel: .01});
  // Scrolls at the four corners.
  for (let i = 0; i < 4; i++) g.at(place(0, 0, 0, i * Math.PI / 2 + Math.PI / 4), () => { for (const e of [-1, 1]) g.tube(range(0, 1, 30).map(t => { const a = Math.PI / 2 - t * 14, q = .068 * (1 - .84 * t); return [.225 + q * Math.cos(a), e * .018 + e * .006 * t, 3.065 - D + q * Math.sin(a)]; }), .013, 6); });
  for (let i = 0; i < 4; i++) g.at(place(0, 0, 0, i * Math.PI / 2), () => { g.tube([[.205, -.17, 3.115 - D], [.205, 0, 3.085 - D], [.205, .17, 3.115 - D]], .012, 6); g.at(place(.20, 0, 0, -Math.PI / 2), () => shell(g, 0, 3.075 - D, .05, {n: 5, y: .01})); });
}

function ceiling(g, r) {
  g.mat('loungePlaster'); g.fill(r.ring, ([x, y]) => [x, y, CEIL], {flip: true, step: .4});
  g.mat(white);
  // Beam, enriched like the cornice, with a fluted band.
  const x0 = 132.97, x1 = WALL - .08, w = .15;
  g.box([x0, BEAM - w, SOFFIT], [x1 + .2, BEAM + w, CEIL], {bevel: .01, skip: '+z', step: .5});
  for (const e of [-1, 1]) {
    const run = [{path: e > 0 ? [[x0, BEAM + w], [x1, BEAM + w]].reverse() : [[x0, BEAM - w], [x1, BEAM - w]], closed: false}], z = SOFFIT;
    const line = p => course(g, run, p.map(([o, u]) => [o, z + u * S]));
    line([[0, .02], [.014, .025], [.02, .045], [0, .05]]); line([[0, .205], [.02, .21], [.03, .235], [.03, .25]]); g.mat(carved); strip(g, run, .031, z + .25 * S, z + .345 * S, 3); g.mat(white); line([[.03, .345], [.06, .35], [.065, .38], [.10, .42], [.15, .44], [.165, .48], [.18, .49], [.185, .53]]);
    const y = BEAM + e * w, n = Math.floor((x1 - x0) / .46);
    for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n; for (let k = 0; k < 7; k++) g.box([a + .06 + k * .044, y, z + .07], [a + .084 + k * .044, y + e * .012, z + .19 * S], {step: 1}); g.at(place(a + .415, y, z + .13 * S, e > 0 ? 0 : Math.PI), () => shell(g, 0, 0, .026, {n: 7, spread: 2.8, y: .003})); }
  }
  g.mat(carved); g.loft([-.07, .07].map(o => range(x0 + .3, x1 - .2, 14).map(x => [x, BEAM + o, SOFFIT - .004])), {flip: true, uv: (i, j) => [j * .57, i * .14]}); g.mat(white);
  // Brackets where the beam meets the walls.
  for (const [x, t] of [[x0 + .01, 0], [x1, Math.PI]]) g.at(place(x, BEAM, SOFFIT, t), () => { slab(g, [[0, 0], [0, -.30], [.03, -.29], [.05, -.20], [.10, -.13], [.19, -.11], [.23, -.07], [.24, 0]], 'y', -.13, .13, {crease: 35}); for (const e of [-1, 1]) g.tube(range(0, 1, 20).map(q => { const a = -1.4 + q * 9, k = .055 * (1 - .8 * q); return [.17 + k * Math.cos(a), e * .135, -.065 + k * Math.sin(a)]; }), .008, 5); });
  // Fine garlands that link the lights.
  const thin = [[-.012, 0], [-.012, .006], [0, .012], [.012, .006], [.012, 0], [-.012, 0]], line = (p, c = true) => { g.mat('loungePlaster'); rib(g, p, CEIL, thin, c); };
  line([[133.95, -2.1], [140.55, -2.1], [140.55, 2.0], [133.95, 2.0]]); g.mat('loungeStucco'); ribbon(g, [[133.95, -2.1], [140.55, -2.1], [140.55, 2.0], [133.95, 2.0]], CEIL - .003, .05, {closed: true});
  const bow = range(0, Math.PI, 16).map(t => [137.03 + 2.1 * Math.cos(t), 7.35 + 1.05 * Math.sin(t)]), p = [[133.95, 3.95], [140.4, 3.95], [140.4, 7.35], ...bow, [133.95, 7.35]]; line(p); g.mat('loungeStucco'); ribbon(g, p, CEIL - .003, .05, {closed: true});
  for (const [x, y, t] of [[137.2, -2.0, 0], [137.2, 1.9, Math.PI], [137.2, 4.05, 0]]) g.put('lounge/rosette', x, y, CEIL, t, {scale: [.7, .7, .9]});
  line([[142.1, 3.9], [144.8, 3.9], [144.8, 7.5], [142.1, 7.5]]);
}

function bowl(g) {
  const N = 36, ring = (q, z, k = 0) => Array.from({length: N}, (_, i) => [q * (1 - k * (i % 2)) * Math.cos(i / N * TAU), q * (1 - k * (i % 2)) * Math.sin(i / N * TAU), z]);
  g.mat('loungeBronze');
  g.loft([[.17, 0], [.18, -.02], [.165, -.03]].map(([q, z]) => ring(q, z)), {closeU: true, flip: true}); g.loft([[.235, -.115], [.25, -.12], [.255, -.14], [.245, -.16], [.23, -.16]].map(([q, z]) => ring(q, z)), {closeU: true, flip: true});
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, P = (t, q, z) => [q * Math.cos(t), q * Math.sin(t), z]; g.tube([P(a, .17, -.02), P(a, .215, -.06), P(a, .235, -.12)], .007, 5); g.tube(range(0, 1, 7).map(t => P(a + t * TAU / 6, .20, -.045 - .05 * Math.sin(t * Math.PI))), .0065, 5); }
  g.mat('loungeCrystal'); g.loft(range(0, 1, 7).map(t => ring(.232 * Math.cos(t * Math.PI / 2) ** .75 + .001, -.155 - .195 * Math.sin(t * Math.PI / 2), .05)), {closeU: true, flip: true});
  g.mat('loungeBronze');
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; g.tube(range(0, .93, 6).map(t => { const q = .234 * Math.cos(t * Math.PI / 2) ** .75 + .001; return [q * Math.cos(a), q * Math.sin(a), -.155 - .196 * Math.sin(t * Math.PI / 2)]; }), .0022, 3); }
  g.turn([[0, -.405], [.010, -.40], [.022, -.375], [.03, -.355], [.012, -.34]], 10);
}

function furnish(s, L) {
  s.part({id: 'lounge/reading/furniture', name: 'Furniture', parent: 'lounge/reading', material: 'loungeChintz', evidence: `${F80} for place; ${F81} for form`, ...OLY,
    note: 'Fig. 80 shows easy chairs between the fire and the forward wall. Round and square marks are read as light chairs and easy chairs.'}, g => g.at(L, () => {
    let n = 0;
    for (const i of itemsIn('a-reading')) {
      const turn = i.angle + Math.PI / 2, up = i.x > WALL && i.y > 3.1 ? STEP : 0, put = (k, z = 0, o) => g.put('lounge/' + k, i.x, i.y, .004 + up + z, turn, o);
      if (i.kind === 'sofa') put('reading-sofa');
      else if (i.kind === 'tea') put('reading-tea');
      else if (i.kind === 'cards') { put('reading-cards'); if (i.y < 0) put('tea', .73); }
      else if (i.kind === 'writing') { put('writing'); g.put('lounge/lamp', i.x, i.y, .004 + up + .90, turn); g.lamp([i.x, i.y, up + 1.16], [1, .62, .36], 1.4, .07); }
      else if (i.kind === 'plant') put('stand');
      else if (i.kind === 'saloon') put('reading-easy');
      else if (i.kind === 'cane') { const free = [135.557, 137.995].some(x => Math.abs(x - i.x) < .01) || Math.abs(i.x - 133.861) < .01 || Math.abs(i.x - 140.147) < .01; put(free ? (n++ % 2 ? 'reading-open' : 'reading-easy') : 'reading-chair', 0, free ? {scale: [1, .92, 1]} : undefined); }
    }
    // Plants the plate shows beside the arch.
    for (const [x, y] of [[140.75, 3.35], [140.75, 7.75]]) g.put('lounge/stand', x, y, .004, 1);
  }));
}
