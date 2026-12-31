// What belongs to the machine of a Waygood lift: ropes and head pulleys, car, balance weight, guides,
// bed or platform, controller, conduit. Measures and trains: numbers.mjs; the machine: machine.mjs.
import {place, aim, drum, slab, box, rodTo, ring, soft, PI, TAU, BRIGHT, OILED, FORGED, NUT, BRONZE, BRASS} from '../steering/shapes.mjs';
import {cast} from './letters.mjs';
import {ROPE, panelAt, leads} from './numbers.mjs';
import {drawMachine, sheave, turned, PAINT as WHITE, GREY, DARK, WIRE, COPPER, IRON} from './machine.mjs';

const V = [0, 1, 0], UP = [0, 0, 1], TEAK = 'store/teak-worn', SLATE = 'store/slate-black', SHEET = 'store/steel-sheet', ACROSS = {X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, 0, 0], flip: false};
const span = (a, b) => a < b ? [a, b] : [b, a];
// How high the bed of a machine is: planks of H1528 at .25; for the others the top of the frame under the case.
export const footOf = q => q.id === 'stores' ? .25 : q.kind === 'drum' ? .08 : q.D.z - q.gear.wheel - q.m.module - .014 * q.m.k - .012;

// --- ropes ------------------------------------------------------------------------------------------
// Points of the way that stands still in space: from where the car's rope meets its wheel to where the weight's leaves.
function way(q) {
  const P = q.path.slice(1, -1).filter((p, i, all) => !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 1e-6), wheels = q.pulleys.length ? [...q.pulleys, q.D] : [q.D], on = p => wheels.find(w => Math.abs(Math.hypot(p[0] - w.u, p[1] - w.z) - w.r) < 1e-4), out = [];
  // Two points more in each step round a wheel, so that the drawn rope lies in the groove and not across it.
  P.forEach((p, i) => { const w = on(p), b = P[i - 1]; if (i && w && on(b) === w) { const a0 = Math.atan2(b[1] - w.z, b[0] - w.u), a1 = Math.atan2(p[1] - w.z, p[0] - w.u), d = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)); for (const t of [1 / 3, 2 / 3]) out.push([w.u + w.r * Math.cos(a0 + d * t), w.v, w.z + w.r * Math.sin(a0 + d * t)]); } out.push([p[0], w?.v ?? 0, p[1]]); }); return out;
}
export function drawRopes(g, p, F, q) {
  const r = ROPE.d / 2, seg = F.near ? 7 : F.far ? 3 : 4, offs = F.far ? [0] : ROPE.off, R = F.far ? r * 1.6 : r;
  g.mat(WIRE); if (q.kind === 'sheave') { let W = way(q); if (F.far) W = W.filter((_, i) => i % 3 === 0 || i === W.length - 1); for (const o of offs) g.tube(W.map(([u, v, z]) => [u, v + o, z]), R, seg, {caps: false}); }
  const l = q.kind === 'drum' ? leads(q) : null, top = q.pulleys.length ? [q.pulleys[0].z, q.pulleys[2].z] : [q.D.z, q.D.z];
  for (const [n, u, v, z1, z0, v0, i] of [['car', q.c, q.vc, top[0], q.hang, l?.car(q.high), 0], ['weight', q.w, q.vw, top[1], q.wTop, l?.weight(q.low), 1]]) {
    const vt = l ? (i ? l.weight(q.rest) : l.car(q.rest)) : v, ve = l ? v0 : v; p.move('rope-' + n, () => { g.mat(WIRE); for (const o of offs) g.tube([[u, vt + o, z1], [u, ve + o, z0]], R, seg, {caps: false}); });
  }
}
// End of the two ropes at the car or the weight: each in a socket on a screwed rod with two nuts, over a plate at `z`.
function hitch(g, F, q, u, v, z, plate) {
  if (F.far) return; for (const o of ROPE.off) { g.mat(BRONZE); g.at(place(u, v + o * 1.9, 0), () => { g.turn([[ROPE.d / 2 + .0006, z + .006], [.0085, z + .002], [.0125, z - .040], [.0125, z - .052], [0, z - .052]].reverse(), F.s); g.mat(OILED); g.turn([[0, plate - .055], [.006, plate - .055], [.006, z - .050]], F.s); g.mat(NUT); g.turn([[.006, plate - .036], [.0125, plate - .036], [.0125, plate - .020], [.006, plate - .020]], 6); g.turn([[.006, plate - .050], [.0125, plate - .050], [.0125, plate - .038], [.006, plate - .038]], 6); }); }
}

// --- head pulleys of the stores lift, in hangers from the deck above -----------------------------------
export function drawPulleys(g, p, F, q) {
  const roof = 2.846; // foot of the beams of C over the deck D
  for (const w of q.pulleys) {
    const v = w.v, side_ = v < 0 ? -1 : 1, inside = w.n === 'over-car';
    p.move(w.n, () => sheave(g, F, w, {bore: .021, turn: w.n === 'outer' ? 10 : 40}));
    if (F.far) continue;
    // Pin, held in two hanger plates; plate with a round hole and a big nut in H1528.
    g.mat(OILED); turned(g, [w.u, 0, w.z], V, [[0, v - .105], [.020, v - .105], [.020, v + .105], [0, v + .105]], F.m);
    for (const s of [-1, 1]) {
      const v0 = v + s * .070, a = w.u - .085, b = w.u + .085, W = [[a, w.z - .055], [a + .045, w.z - .095], [b - .045, w.z - .095], [b, w.z - .055], [b + (inside ? 0 : .03), roof], [a - (inside ? 0 : .03), roof]], other = q.pulleys.some(o => o !== w && Math.abs(o.u - w.u) < o.r + .14 && Math.sign(o.v) === s); void other;
      g.mat(WHITE); g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [0, v0, 0], flip: false}, () => slab(g, W, -.006, .006, {holes: [ring(.0215, F.m, [w.u, w.z]), ring(.040, F.m, [w.u, w.z + .20])], step: 1}));
      box(g, [a - .03, ...span(v0, v0 + s * .055)].flatMap((c, i) => i === 1 ? [Math.min(v0, v0 + s * .055)] : i === 2 ? [] : [c]).concat([roof - .008]), [b + .03, Math.max(v0, v0 + s * .055), roof], 0);
      g.mat(NUT); g.at(aim([w.u, v0 + s * .007, w.z], [0, s, 0]), () => { g.turn([[.040, 0], [.040, .004], [0, .004]], F.m); g.turn([[.034, .004], [.034, .026], [0, .027]], 6); });
      if (F.near) for (const x of [a - .012, b + .012]) g.at(place(x, v0 + s * .032, roof - .008, 0, {tilt: PI}), () => g.turn([[.013, 0], [.013, .012], [0, .013]], 6));
    }
  }
}

// --- car and what holds it ---------------------------------------------------------------------------
// Flat bars crossing in a frame of angles, waist high: the sides of the goods car in H1528.
function lattice(g, F, a, b, z0, z1, at, face) { // a..b along the side, at(s, z, off) gives a point
  const n = Math.max(2, Math.round((b - a) / .15)), rows = Math.max(1, Math.round((z1 - z0) / ((b - a) / n * 1.6))), step = (b - a) / n, h = (z1 - z0) / rows, strip = (p, q, o) => { const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d), e = [-d[1] / l * .011, d[0] / l * .011], P = (c, k) => at(c[0] + k * e[0], c[1] + k * e[1], o); const c = [P(p, 1), P(p, -1), P(q, -1), P(q, 1)]; g.quad(c[0], c[1].map((x, i) => x - c[0][i]), c[3].map((x, i) => x - c[0][i]), {back: true, step: 9}); }; void face;
  for (let i = -rows; i < n; i++) { const clipd = (s0, z, s1, zz) => { let A = [s0, z], B = [s1, zz]; const cut = (P, Q, s) => [s, P[1] + (Q[1] - P[1]) * (s - P[0]) / (Q[0] - P[0])]; if (Math.max(A[0], B[0]) <= a || Math.min(A[0], B[0]) >= b) return null; if (A[0] < a) A = cut(A, B, a); if (B[0] < a) B = cut(A, B, a); if (A[0] > b) A = cut(A, B, b); if (B[0] > b) B = cut(A, B, b); return [A, B]; };
    const s0 = a + i * step, s1 = s0 + rows * step, one = clipd(s0, z0, s1, z1), two = clipd(s1, z0, s0, z1); if (one) strip(...one, .0015); if (two) strip(...two, -.0005); }
  if (F.near) { g.mat(NUT); for (let i = 0; i <= 2 * n; i++) for (let j = 1; j < 2 * rows; j++) if ((i + j + rows * 0) % 2 === 0) { const s = a + i * step / 2, z = z0 + j * h / 2; if (s > a + .01 && s < b - .01) g.at(aim(at(s, z, .0018), [0, 1, 2].map(k => at(s, z, 1)[k] - at(s, z, 0)[k])), () => g.turn([[.006, 0], [.004, .003], [0, .004]], 5)); } }
}
const angleBar = (g, F, p, q, a, b, w = .032, t = .005) => { // an angle along p-q, its legs toward a and b
  const add = (x, y, k) => x.map((c, i) => c + y[i] * k); for (const [m, n] of [[a, b], [b, a]]) { const L = [p, add(p, m, w), add(add(p, m, w), n, t), add(p, n, t)], d = q.map((c, i) => c - p[i]); g.loft([L, L.map(c => add(c, d, 1))].map(r => r), {closeU: true, both: true}); }
};
export function drawCar(g, p, F, q) {
  const c = q.car, z0 = q.rest, u0 = c.cu - c.long / 2, u1 = c.cu + c.long / 2, v0 = -c.broad / 2, v1 = c.broad / 2, top = z0 + c.high, G = q.guides.car;
  p.move('car', () => {
    if (F.far) { g.mat(IRON); if (c.open) { box(g, [u0, v0, z0 - .05], [u1, v1, z0], 0); for (const v of [v0, v1 - .02]) box(g, [u0, v, top - .12], [u1, v + .02, top], 0); } else if (q.kind === 'sheave') box(g, [u0, v0, z0 - .05], [u1, v1, top], 0); return; }
    const plate = q.hang - .06; // the ropes' screws go down through the crosshead under their sockets
    if (q.kind === 'sheave') {
      g.mat(IRON); box(g, [u0, v0, z0 - .05], [u1, v1, z0 - .012], 0); g.mat(c.open ? TEAK : SHEET); const n = c.open ? Math.round(c.broad / .12) : 1; for (let i = 0; i < n; i++) box(g, [u0 + .006, v0 + .006 + i * (c.broad - .012) / n + .001, z0 - .012], [u1 - .006, v0 + .006 + (i + 1) * (c.broad - .012) / n - .001, z0], 0);
      g.mat(IRON); for (const [u, a] of [[u0, 1], [u1, -1]]) for (const [v, b] of [[v0, 1], [v1, -1]]) angleBar(g, F, [u, v, z0], [u, v, top], [a, 0, 0], [0, b, 0]);
      // Sides with no door. Faces are given in the ship; `turn` brings them into these axes.
      const T = q.place[3], dirs = {'+x': [1, 0], '-x': [-1, 0], '+y': [0, 1], '-y': [0, -1]}, doors = c.faces.map(f => { const [x, y] = dirs[f]; return [Math.round(x * Math.cos(T) + y * Math.sin(T)), Math.round(-x * Math.sin(T) + y * Math.cos(T))].join(); }), sides = [['1,0', v0, v1, (s, z, o) => [u1 - .006 - o, s, z]], ['-1,0', v0, v1, (s, z, o) => [u0 + .006 + o, s, z]], ['0,1', u0, u1, (s, z, o) => [s, v1 - .006 - o, z]], ['0,-1', u0, u1, (s, z, o) => [s, v0 + .006 + o, z]]];
      for (const [f, a, b, at] of sides) {
        const lay = (z, h, t) => { const A = at(a, z, -.006), B = at(b, z + h, t); box(g, [0, 1, 2].map(k => Math.min(A[k], B[k])), [0, 1, 2].map(k => Math.max(A[k], B[k])), 0); }; g.mat(IRON); lay(top - .032, .032, -.001); if (doors.includes(f)) continue; lay(z0 + .0, .032, -.001);
        if (c.open) { lay(top - .115, .010, -.001); lattice(g, F, a + .03, b - .03, z0 + .03, top - .115, at); g.mat(IRON); for (const s of [a, b]) for (const z of [z0 + .03, top - .115]) { const e = s === a ? 1 : -1, P = [at(s + e * .004, z, -.0005), at(s + e * .10, z, -.0005), at(s + e * .004, z + (z < z0 + .1 ? .10 : -.10), -.0005)]; const d = [P[1], P[2]].map(x => x.map((y, i) => y - P[0][i])); g.quad(P[0], d[0].map(x => x), d[1].map(x => x * .8), {back: true, step: 9}); } }
        else { g.mat(WHITE); const A = at(a + .004, z0, 0), B = at(b - .004, top, .0025); g.box([0, 1, 2].map(k => Math.min(A[k], B[k])), [0, 1, 2].map(k => Math.max(A[k], B[k])), {step: .5}); }
      }
      if (!c.open) { g.mat(WHITE); box(g, [u0 + .004, v0 + .004, top - .003], [u1 - .004, v1 - .004, top], 0); g.mat(SHEET); box(g, [u0 + .0095, v0 + .0095, z0 + c.high / 2], [u1 - .0095, v1 - .0095, z0 + c.high / 2 + .005], 0); }
    }
    // Crosshead: two channels from guide to guide, clamp plates over them where the ropes come down; uprights to the floor.
    const [A, B] = G, d = [B[0] - A[0], B[1] - A[1]], l = Math.hypot(...d), e = [d[0] / l, d[1] / l], h = [-e[1], e[0]], k = q.kind === 'drum' ? 1.5 : q.beside ? 1 : .62, H = .080 * k, z = q.kind === 'drum' ? plate - H - .012 : top - .004 + (q.beside ? 0 : .004), dz = z + H, r = G[0][2], frame = {X: [e[0], e[1], 0], Y: [h[0], h[1], 0], Z: UP, o: [A[0], A[1], 0], flip: false}, clear = r + .030 * k;
    // `s` runs from guide to guide, `w` across; w 0 is the plane of the guides, the ropes hang at w = hv.
    const hu = q.c - A[0], hv0 = q.vc + (q.kind === 'drum' ? 0 : 0) - A[1], sR = hu * e[0] + hv0 * e[1];
    g.mat(q.kind === 'drum' ? DARK : IRON); g.at(frame, () => {
      for (const f of [-1, 1]) { const w0 = f * .022 * k, w1 = f * .050 * k, y = span(w0, w0 + f * .006 * k), y2 = span(w0, w1); box(g, [clear, y[0], z], [l - clear, y[1], dz], 0); box(g, [clear, y2[0], z], [l - clear, y2[1], z + .007 * k], 0); box(g, [clear, y2[0], dz - .007 * k], [l - clear, y2[1], dz], 0); }
      box(g, [sR - .10 * k, -.055 * k, dz], [sR + .10 * k, .055 * k, dz + .012], F.bevel); // clamp plate
      if (F.near) { g.mat(NUT); for (const x of [-.075, .075]) for (const y of [-.036, .036]) g.box([sR + x * k - .009 * k, y * k - .009 * k, dz + .012], [sR + x * k + .009 * k, y * k + .009 * k, dz + .012 + .012 * k], {bevel: .001}); for (const x of [clear + .05 * k, l - clear - .05 * k]) for (const f of [-1, 1]) for (const y of [.25, .75]) g.at(aim([x, f * .028 * k, z + H * y], [0, f, 0]), () => g.turn([[.010 * k, 0], [.010 * k, .008 * k], [0, .009 * k]], 6)); }
      // Uprights beside the car, shoes over and under it: each a bracket with a brass-lined eye open to the outside.
      const low = z0 - (q.kind === 'drum' ? .16 : .085); for (const s of [0, 1]) {
        const x = s ? l - clear : clear, f = s ? -1 : 1; g.mat(q.kind === 'drum' ? DARK : IRON); box(g, [...[Math.min(x, x + f * .008 * k)], -.030 * k, low], [Math.max(x, x + f * .008 * k), .030 * k, dz], 0);
        for (const c0 of [low + .02, dz - .02]) { const X = s ? l : 0; g.mat(IRON); g.at(place(X, 0, 0), () => slab(g, [[f * clear, -.024 * k], [f * clear, .024 * k], [0, r + .013 * k], [-f * .004, r + .013 * k], [-f * .004, r + .0045], ...Array.from({length: 7}, (_, i) => { const t = PI / 2 - i / 6 * PI; return [f * (r + .0045) * Math.cos(t), (r + .0045) * Math.sin(t)]; }), [-f * .004, -r - .0045], [-f * .004, -r - .013 * k], [0, -r - .013 * k]], c0 - .030 * k, c0 + .030 * k, {step: 1})); if (F.near) { g.mat(BRASS); g.at(place(X, 0, 0), () => slab(g, [...Array.from({length: 7}, (_, i) => { const t = PI / 2 - i / 6 * PI; return [f * (r + .0044) * Math.cos(t), (r + .0044) * Math.sin(t)]; }), ...Array.from({length: 7}, (_, i) => { const t = -PI / 2 + i / 6 * PI; return [f * (r + .0010) * Math.cos(t), (r + .0010) * Math.sin(t)]; })], c0 - .034 * k, c0 + .034 * k, {step: 1})); } }
        // Safety gear beneath: a wedge in its box beside each guide, lifted by a rocking shaft when the ropes go slack. Inferred.
        g.mat(FORGED); box(g, [Math.min(x, x + f * .085 * k), -.034 * k, low - .012 * k], [Math.max(x, x + f * .085 * k), .034 * k, low + .004], 0);
        const jaw = (s ? l : 0) - f * .010 * k, wide = Math.max(.034 * k, r + .012); for (const y of [-1, 1]) box(g, [Math.min(jaw, x + f * .01), Math.min(y * (r + .004), y * wide), low - .012 * k], [Math.max(jaw, x + f * .01), Math.max(y * (r + .004), y * wide), low + .004], 0); if (F.near) { g.mat(BRIGHT); const X = s ? l : 0; for (const y of [-1, 1]) { const a = y * (r + .004), b = y * (r + .020 * k); g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [X, 0, 0], flip: false}, () => slab(g, [[a, low - .060 * k], [a, low - .0125 * k], [b, low - .0125 * k]], -.010 * k, .010 * k, {step: 1})); } }
      }
      g.mat(OILED); if (!F.far) rodTo(g, [clear + .02, 0, low - .026 * k], [l - clear - .02, 0, low - .026 * k], .009 * k, F.s); if (F.near) { g.mat(FORGED); for (const x of [clear + .035 * k, l - clear - .035 * k]) { box(g, [x - .006 * k, -.030 * k, low - .040 * k], [x + .006 * k, .030 * k, low - .012 * k], 0); } }
      // Cast name on the head rail, H1528: on the side of the landing.
      if (F.near && q.beside) for (const f of [-1, 1]) cast(g, 'R.WAYGOOD & CO LD LONDON S.E.', (x, y, o) => [l / 2 + f * -x, f * (.0276 + o), z + H * .5 + y - .017], .034, {squeeze: .72});
    });
    if (q.kind === 'drum' || q.beside) hitch(g, F, q, q.c, q.kind === 'drum' ? leads(q).car(q.high) : q.vc, q.hang, dz + .012); else hitch(g, F, q, q.c, q.vc, q.hang, dz + .012);
    if (q.beside && F.near) { g.mat(WHITE); for (const v of [v0 - .001, v1 + .001]) void v; }
  });
}
// Balance weight: slabs of cast iron one on another, held by two rods in a frame with a shoe at each corner.
export function drawWeight(g, p, F, q) {
  const [t, b, h] = q.weight, z1 = q.wTop - .115, z0 = z1 - h, G = q.guides.weight, n = F.near ? Math.round(h / .10) : F.far ? 1 : 3;
  p.move('weight', () => {
    g.mat('store/iron-cast'); for (let i = 0; i < n; i++) box(g, [q.w - t / 2, -b / 2, z0 + i * h / n + .001], [q.w + t / 2, b / 2, z0 + (i + 1) * h / n - .001], F.near ? .004 : 0); if (F.far) return;
    g.mat(FORGED); box(g, [q.w - t * .42, -b / 2, z1], [q.w + t * .42, b / 2, z1 + .022], 0); box(g, [q.w - t * .42, -b / 2 + .008, z0 - .016], [q.w + t * .42, b / 2 - .008, z0], 0);
    for (const s of [-1, 1]) { const v = s * b * .30; g.mat(OILED); rodTo(g, [q.w, v, z1 + .02], [q.w, v, z1 + .05], .008, F.s); g.mat(NUT); g.at(place(q.w, v, z1 + .022), () => g.turn([[.016, 0], [.016, .014], [0, .015]], 6)); g.at(place(q.w, v, z0 - .016, 0, {tilt: PI}), () => g.turn([[.016, 0], [.016, .014], [0, .015]], 6)); }
    G.forEach(([u, v, r]) => { const f = Math.sign(v); for (const z of [z0 + .03, z1 - .03]) { g.mat(BRASS); g.at(place(u, v, 0), () => slab(g, [[-r - .010, -f * (Math.abs(v) - b / 2)], [r + .010, -f * (Math.abs(v) - b / 2)], [r + .010, 0], [r + .0015, 0], ...Array.from({length: 5}, (_, i) => { const a = i / 4 * PI; return [(r + .0015) * Math.cos(a), -f * (r + .0015) * Math.sin(a)]; }), [-r - .0015, 0], [-r - .010, 0]], z - .022, z + .022, {step: 1})); } });
    // Bow of the weight with the plate for the ropes' screws.
    g.mat(FORGED); const y = q.kind === 'drum' ? leads(q).weight(q.low) : q.vw, plate = q.wTop - .062; for (const s of [-1, 1]) rodTo(g, [q.w, y + s * .045, plate - .006], [q.w, Math.max(-b * .28, Math.min(b * .28, y + s * .12)), z1 + .02], .007, F.s); box(g, [q.w - .022, y - .06, plate - .010], [q.w + .022, y + .06, plate], F.bevel); hitch(g, F, q, q.w, y, q.wTop, plate);
  });
}
// Round turned guides (text and H1528), with a bracket at each deck they pass.
export function drawGuides(g, p, F, q, stops) {
  const top = { stores: 2.40 }[q.id] ?? (q.kind === 'drum' ? -.36 : footOf(q) - .10), [hu, hv] = q.shaft, z0 = q.floor + .004; g.mat(BRIGHT);
  for (const [n, L] of Object.entries(q.guides)) for (const [u, v, r] of L) { const head = n === 'weight' && q.beside ? 1.96 : top; g.tube([[u, v, z0], [u, v, (z0 + head) / 2], [u, v, head]], r, F.near ? 14 : F.far ? 4 : 8, {caps: true}); }
  if (F.far) return; g.mat(IRON);
  for (const z of stops) for (const [n, L] of Object.entries(q.guides)) for (const [u, v, r] of L) {
    // Clip behind the rod, to the nearest wall of the shaft: the shoes are open on that side.
    const toU = hu - Math.abs(u), toV = hv - Math.abs(v), alongV = q.kind !== 'drum' || q.id === 'second', s = Math.sign(alongV ? v : u), end = alongV ? s * hv : s * hu, from = (alongV ? v : u) + s * (r - .001); void toU; void toV; if ((end - from) * s < .004) continue; const w = r * (alongV ? .8 : .4), o = !alongV && n === 'weight' ? Math.sign(v) * (w + .0015) : 0 /* clear of the shoe, which is open outward */, a = alongV ? [u - w, Math.min(from, end), z - .025] : [Math.min(from, end), v + o - w, z - .025], b = alongV ? [u + w, Math.max(from, end), z + .025] : [Math.max(from, end), v + o + w, z + .025]; box(g, a, b, 0);
  }
}

// --- under the machine -----------------------------------------------------------------------------------
export function drawBed(g, F, q) {
  const {m, D} = q, foot = footOf(q), k = m.k, X = x => D.u + m.dir * x;
  if (q.id === 'stores') {
    // Platform of H1528: planks along the ship, thick edge, rounded corners, on tees and blocks. In the picture it reaches
    // .2 nearer the shaft; here it ends clear of the post at the corner of our stairwell.
    const a = 1.86, b = 4.44, c = -.405, d = .86, slots = [[D.u - .30, D.u + .30, -.040, .040], [D.u - .26, D.u + .26, m.gv - m.t - .008, m.gv + m.t + .008]], n = F.far ? 1 : Math.round((b - a) / .165), t = .045;
    g.mat(TEAK); for (let i = 0; i < n; i++) { const u0 = a + i * (b - a) / n, u1 = a + (i + 1) * (b - a) / n, gap = F.far ? 0 : .0012, cuts = F.far ? [] : slots.filter(s => s[0] < u1 && s[1] > u0).map(s => [s[2], s[3]]); let from = c + .045; for (const [p, r] of [...cuts, [d, d]]) { if (p > from + .002) box(g, [u0 + gap, from, foot - t], [u1 - gap, p, foot], F.near ? .002 : 0); from = r; } }
    // The edge: a thick timber along the front and the ends, round at the corners.
    const edge = [...soft([[a - .03, c], [b, c], [b, c + .045], [a + .02, c + .045], [a + .02, d], [a - .03, d]], [.05, 0, 0, .012, 0, 0], F.near ? 6 : 2)]; slab(g, edge, foot - .075, foot + .001, {step: .6, bevel: F.near ? .004 : 0}); if (F.far) return;
    // Tees under the planks and the blocks they stand on.
    for (const u of [a + .14, 2.62, 3.30, b - .14]) { if (Math.abs(u - D.u) < .30) continue; g.mat(WHITE); box(g, [u - .045, c + .02, foot - t - .012], [u + .045, d - .02, foot - t], 0); box(g, [u - .006, c + .02, foot - t - .080], [u + .006, d - .02, foot - t - .012], 0); g.mat(TEAK); for (const v of [c + .10, .22, d - .10]) box(g, [u - .06, v - .05, .001], [u + .06, v + .05, foot - t - .080], F.bevel); }
    // Cast bed under motor and brake, with raised edges, on the planks.
    g.mat(WHITE); const y0 = m.gv - .33, y1 = m.gv + .33, e = [X(D.r + .043) /* clear of the rim */, X(m.motor[1] + .02)]; box(g, [e[0], y0, foot + .0005], [e[1], y1, foot + .030], F.bevel); for (const f of [-1, 1]) box(g, [e[0], Math.min(m.gv + f * .33, m.gv + f * .345), foot + .0005], [e[1], Math.max(m.gv + f * .33, m.gv + f * .345), foot + .042], F.near ? .003 : 0); return;
  }
  const w = q.kind === 'drum' ? .075 : .040 * k + .012, [hu, hv] = q.shaft, v0 = q.kind === 'drum' ? m.pv - .14 : m.pv - .045 * k - .02, v1 = m.gv + Math.max(m.t, m.motor[2] * .98) + .02, span_ = [X(m.cap - .02), X(m.motor[1] + .06)].sort((a, b) => a - b), bed = foot - .012;
  // A bedplate all in one, on two girders; the wheel hangs through a slot in it.
  g.mat(q.kind === 'drum' ? GREY : IRON); const r = D.r + .045; const slots = q.kind === 'drum' ? leads(q).wide / 2 + .05 : .036, plate = (a, b, c, d) => { if (b - a > .004 && d - c > .004) box(g, [a, c, bed], [b, d, foot], F.bevel); };
  const s0 = Math.max(span_[0], D.u - r), s1 = Math.min(span_[1] < D.u + r ? D.u + r + .03 : span_[1], D.u + r), end = Math.max(span_[1], D.u + r + .02), start = Math.min(span_[0], D.u - r - .02), clampU = u => q.kind === 'drum' ? u : Math.max(-hu + .006, Math.min(hu - .006, u)); const [A, B] = [clampU(start), clampU(end)], c0 = Math.max(q.kind === 'drum' ? -9 : -hv + .006, v0), c1 = q.kind === 'drum' ? v1 : Math.min(hv - .006, v1);
  // The feeder of the three lifts comes up through the deck at this corner of the port machine (hoist/feeds.mjs): the bed is cut away round its plate.
  const cut = q.id === 'first-2' ? {u: .80, v: c1 - .10} : null, B1 = cut ? cut.u : B;
  if (F.far) { box(g, [A, c0, bed - .05], [B, cut ? cut.v : c1, foot], 0); if (cut) box(g, [A, cut.v, bed - .05], [B1, c1, foot], 0); return; }
  plate(A, B, c0, -slots); // under the pedestal
  const gu = q.gear.wheel + m.module + .014 * k + .006, dip = q.kind === 'drum' ? null : null; void dip; plate(A, B, slots, cut ? cut.v : c1); if (cut) plate(A, B1, cut.v, c1); void gu; plate(A, Math.max(A, s0), -slots, slots); plate(Math.min(B, s1), B, -slots, slots);
  // Girders: channels to the walls of the shaft, or, for the passenger lifts, over the opening in the deck.
  g.mat(q.kind === 'drum' ? DARK : IRON); const H = q.kind === 'drum' ? foot - .012 : .062, ends = q.kind === 'drum' ? [A - .10, B + .06] : [-hu + .002, hu - .002]; for (const v of [c0 + w / 2, slots + w / 2 + .006, c1 - w / 2]) { if (cut && v > cut.v) ends[1] = B1; if (q.kind === 'drum') { box(g, [ends[0], v - w / 2, .002], [ends[1], v + w / 2, .010], 0); box(g, [ends[0], v - .005, .010], [ends[1], v + .005, bed - .008], 0); box(g, [ends[0], v - w / 2, bed - .008], [ends[1], v + w / 2, bed], 0); } else { box(g, [ends[0], v - .003, bed - H], [ends[1], v + .003, bed], 0); box(g, [ends[0], v - w / 2, bed - .006], [ends[1], v + w / 2, bed], 0); box(g, [ends[0], v - w / 2, bed - H], [ends[1], v + w / 2, bed - H + .006], 0); } }
  // Holding-down bolts at the corners of the plate.
  if (F.near) { g.mat(NUT); for (const u of [A + .03, B - .03]) for (const v of [c0 + .02, c1 - .02]) g.at(place(cut && v > cut.v ? Math.min(u, B1 - .03) : u, v, foot), () => g.turn([[.010 * k + .003, 0], [.010 * k + .003, .010 * k + .002], [0, .011 * k + .002]], 6)); }
  // Slots in the deck for the ropes, with a low coaming: the passenger gear stands over the shafts.
  if (q.kind === 'drum') { const l = leads(q); for (const [u, vs] of [[q.c, [l.car(q.low), l.car(q.high)]], [q.w, [l.weight(q.low), l.weight(q.high)]]]) { const a = Math.min(...vs) - .05, b = Math.max(...vs) + .05; g.mat('store/void'); g.quad([u - .05, a, .0045], [.10, 0, 0], [0, b - a, 0], {step: 9}); g.mat(IRON); for (const [p, r] of [[[u - .062, a - .012], [u - .05, b + .012]], [[u + .05, a - .012], [u + .062, b + .012]], [[u - .05, a - .012], [u + .05, a]], [[u - .05, b], [u + .05, b + .012]]]) box(g, [...p, .001], [...r, .045], 0); } }
}
// Rail of H1528: two thin rods through ball stanchions, along the front of the platform. They begin at the balls of the
// post that stands on the deck before it and belongs to the stair (ways-rails.mjs; the test asks whether it is still there).
export const POST = {u: 1.775, v: -.2025 /* the rail goes on to the wall since walk-2, 169, and its posts moved with it */, balls: [.612, 1.122]};
export function drawRail(g, F, q) {
  if (q.id !== 'stores') return; const z = .25, posts = [[2.64, -.30], [3.60, -.33]] /* the cage closes the rest */, h = [.37, .82]; g.mat(WHITE); POST.balls.forEach((b, i) => rodTo(g, [POST.u + .02, POST.v, b], [posts[0][0] - .02, posts[0][1], z + h[i]], .0095, F.s));
  for (const [u, v] of posts) { const y = z + .001; g.at(place(u, v, y), () => F.far ? g.turn([[.014, 0], [.014, h[1]], [0, h[1]]], 4) : g.turn([[.036, 0], [.036, .006], [.018, .012], [.0135, .03], [.0135, h[0] - .024], [.024, h[0] - .012], [.026, h[0]], [.024, h[0] + .012], [.0125, h[0] + .024], [.0125, h[1] - .022], [.026, h[1] - .010], [.028, h[1]], [.024, h[1] + .015], [.012, h[1] + .026], [0, h[1] + .028]], F.m)); if (F.near) { g.mat(NUT); for (const s of [-1, 1]) g.at(place(u + s * .026, v, y + .006), () => g.turn([[.006, 0], [.006, .005], [0, .006]], 6)); g.mat(WHITE); } }
  for (const k of h) for (let i = 1; i < posts.length; i++) rodTo(g, [posts[i - 1][0] + .02, posts[i - 1][1], z + k], [posts[i][0] - .02, posts[i][1], z + k], .0095, F.s);
}

// --- controller ----------------------------------------------------------------------------------------------
// Slate panel with three contactors that the record of the trip closes and opens, their blow-out coils, fuses, and
// behind them the grids of the starting resistance; bars of copper join them.
export function drawPanel(g, p, F, q) {
  const P = panelAt(q), {u, v, z, w, h, s, cage} = P;
  if (F.far) { P.pins.forEach(([x, y, c], i) => p.move('contact-' + (i + 1), () => { g.mat(BRIGHT); g.quad([x - .01, y, c], [.02, 0, 0], [0, 0, .1 * s], {back: true, step: 9}); })); g.mat(cage ? SHEET : IRON); if (cage) box(g, [cage[0], cage[2], .25 + .13], [cage[1], cage[3], cage[5]], 0); else box(g, [u - w / 2, v - .03, z - h / 2], [u + w / 2, v + .05, z + h / 2], 0); return; }
  g.mat(SLATE); box(g, [u - w / 2, v - .012, z - h / 2], [u + w / 2, v + .012, z + h / 2], F.near ? .003 : 0);
  P.pins.forEach(([x, y, c], i) => {
    // Contactor: the magnet over the hinge draws the arm in, until its carbon meets the copper jaw above.
    g.mat(FORGED); box(g, [x - .030 * s, v + .012, c - .012 * s], [x + .030 * s, y - .0125, c + .012 * s], 0); if (!F.far) { for (const f of [-1, 1]) box(g, [x + f * .021 * s - .0025, y - .013, c - .010 * s], [x + f * .021 * s + .0025, y + .006, c + .010 * s], 0); rodTo(g, [x - .023 * s, y, c], [x + .023 * s, y, c], .0032, F.s); } g.mat(COPPER); // bracket and pin of the hinge
 turned(g, [x, v + .012, c + .055 * s], V, [[0, 0], [.028 * s, 0], [.028 * s, .021 * s], [.012 * s, .021 * s], [.012 * s, .025 * s], [0, .025 * s]].reverse(), F.s + 2);
    box(g, [x - .014 * s, v + .012, c + .115 * s], [x + .014 * s, v + .020 + .012 * s, c + .150 * s], 0); if (F.near) { turned(g, [x, v + .012, c + .20 * s], [1, 0, 0], [[.006, -.022 * s], [.022 * s, -.022 * s], [.022 * s, .022 * s], [.006, .022 * s]], 10); }
    p.move('contact-' + (i + 1), () => { g.mat(BRIGHT); const lean = .055 * s, at = (d, o) => [y + .006 + o + d * 0, c + d]; const L = [[-.10 * s, .020 * s], [0, .004], [.105 * s, .034 * s], [.150 * s, .034 * s]].map(([d, o]) => at(d, o)); g.at(ACROSS, () => slab(g, [...L, ...[...L].reverse().map(([a, b]) => [a + .006 * s, b])], x - .012 * s, x + .012 * s, {step: 1})); turned(g, [x, y, c], [1, 0, 0], [[.0040, -.011 * s], [.0098, -.011 * s], [.0098, .011 * s], [.0040, .011 * s], [.0040, -.011 * s]], F.s); g.mat(DARK); const [a, b] = L[3]; box(g, [x - .012 * s, a - .010 * s, b - .036 * s], [x + .012 * s, a, b], 0); void lean; });
  });
  // Fuses below, and the grids of the resistance behind the slate.
  g.mat('store/porcelain'); for (const i of [-1, 0, 1]) box(g, [u + (i * .16 - .035) * s, v + .012, z - h / 2 + .03], [u + (i * .16 + .035) * s, v + .012 + .035 * s, z - h / 2 + .03 + .05 * s], F.near ? .003 : 0);
  const grids = F.near ? 9 : 4, back = q.kind === 'drum' || cage ? -1 : 0; if (back) { g.mat('store/iron-scale'); for (let i = 0; i < grids; i++) { const x = u - w * .42 + w * .84 * i / (grids - 1), y0 = v - .16, y1 = v - .05; if (F.near) { const Z = 8, L = Array.from({length: Z + 1}, (_, j) => [x, j % 2 ? y1 : y0, z - h * .376 + h * .752 * j / Z]); g.tube(L, .0045, 4); } else box(g, [x - .004, y0, z - h * .376], [x + .004, y1, z + h * .376], 0); } g.mat(OILED); for (const [a, b] of [[v - .05, z - h * .38], [v - .16, z - h * .38], [v - .05, z + h * .38], [v - .16, z + h * .38]]) rodTo(g, [u - w * .46, a, b], [u + w * .46, a, b], .005, 5); g.mat(IRON); for (const f of [-1, 1]) box(g, [u + f * w * .46 - .003, v - .17, z - h * .42], [u + f * w * .46 + .003, v - .012, z + h * .42], 0); }
  if (F.near) { g.mat(COPPER); for (const [a, b] of [[-1, 0], [0, 1]]) rodTo(g, [P.pins[a + 1][0], v + .020, z + .125 * s], [P.pins[b + 1][0], v + .020, z + .125 * s], .004, 6); for (const [x] of P.pins) rodTo(g, [x, v + .018, z - .12 * s], [x, v + .018, z - h / 2 + .03 + .05 * s], .0035, 6); }
  if (cage) { // the slate is bolted to two rails across the cage, these to an upright on either side
    const top = cage[5] - .16 + .16 * (v - .02 - cage[2]) / (cage[3] - cage[2]) - .012; g.mat(IRON); for (const x of [cage[0] + .004, cage[1] - .010]) box(g, [x, v - .046, cage[4]], [x + .006, v - .018, top], 0); for (const f of [-.40, .40]) box(g, [cage[0] + .008, v - .018, z + f * h - .014], [cage[1] - .008, v - .012, z + f * h + .014], 0); drawCage(g, F, cage);
  } else if (q.kind === 'drum') {
    // Two bent tubes carry it, as in the advertisement; they stand on the bed beside the brake.
    g.mat(GREY); for (const f of [-1, 1]) { const x = u + f * w * .36, y = v - .185; g.tube([[x, y, .082], [x, y, z - h * .1], [x, y, z + h / 2 - .02], [x, y + .03, z + h / 2 + .03], [x, v, z + h / 2 + .035], [x, v, z + h / 2 - .01]], .017, F.s); g.at(place(x, y, .078), () => g.turn([[.045, 0], [.045, .010], [.022, .014], [.017, .03]], F.m)); }
  } else { // flat iron case on the wall of the shaft, its lid of perforated sheet
    g.mat(IRON); const y0 = v + .012, y1 = v + .10 * s + .02; box(g, [u - w / 2 - .01, v - .032, z - h / 2 - .01], [u + w / 2 + .01, v - .0125, z + h / 2 + .01], 0); for (const f of [-1, 1]) { box(g, [...[u + f * (w / 2 + .006) - .003], y0 - .02, z - h / 2 - .01], [u + f * (w / 2 + .006) + .003, y1, z + h / 2 + .01], 0); box(g, [u - w / 2 - .003, y0 - .02, z + f * (h / 2 + .006) - .003], [u + w / 2 + .003, y1, z + f * (h / 2 + .006) + .003], 0); }
  }
}
// Sheet with square holes in rows, in the plane through `o` with the directions a and b.
function perforated(g, F, o, a, b, la, lb, pitch = .020) { const at = (s, t) => o.map((c, i) => c + a[i] * s + b[i] * t), na = Math.max(2, Math.round(la / (F.near ? pitch : pitch * 2.6))), nb = Math.max(2, Math.round(lb / (F.near ? pitch : pitch * 2.6))), share = F.near ? .44 : .46; g.mat(WHITE);
  for (let i = 0; i <= na; i++) { const s = la * i / na, w = la / na * share / 2; g.quad(at(Math.max(0, s - w), 0), a.map(c => c * 2 * w), b.map(c => c * lb), {back: true, step: 9}); } for (let i = 0; i <= nb; i++) { const s = lb * i / nb, w = lb / nb * share / 2; g.quad(at(0, Math.max(0, s - w)), a.map(c => c * la), b.map(c => c * 2 * w), {back: true, step: 9}); } }
function drawCage(g, F, [u0, u1, v0, v1, z0, z1]) {
  const t = .026, foot = .251, slope = .16; g.mat(WHITE); // front (v0) lower at the top: the lid slopes to it
  for (const u of [u0, u1]) for (const [v, top] of [[v0, z1 - slope], [v1, z1]]) box(g, [u === u0 ? u : u - t, v === v0 ? v : v - t, z0], [u === u0 ? u + t : u, v === v0 ? v + t : v, top], 0);
  for (const z of [z0, z1 - slope - t]) box(g, [u0, v0, z], [u1, v0 + t, z + t], 0); for (const z of [z0, z1 - t]) box(g, [u0, v1 - t, z], [u1, v1, z + t], 0); for (const u of [u0, u1 - t]) box(g, [u, v0, z0], [u + t, v1, z0 + t], 0);
  g.at(ACROSS, () => { for (const u of [u0, u1 - t]) slab(g, [[v0, z1 - slope - t], [v1, z1 - t], [v1, z1], [v0, z1 - slope]], u, u + t, {step: 1}); }); box(g, [u0, v0, z0 - .010], [u1, v1, z0], 0);
  // Cast legs.
  for (const u of [u0 + .03, u1 - .03]) for (const v of [v0 + .03, v1 - .03]) g.at(place(u, v, foot), () => g.turn([[.036, 0], [.036, .008], [.020, .016], [.014, .05], [.018, z0 - .010 - foot]], F.s));
  const mid = (u0 + u1) / 2, X = [1, 0, 0], Z = [0, 0, 1], zf = z1 - slope; // two doors in front with a slot between them, the sides, the lid
  for (const [a, b] of [[u0 + t, mid - .018], [mid + .018, u1 - t]]) { perforated(g, F, [a, v0 + .004, z0 + t], X, Z, b - a, zf - z0 - 2 * t); g.mat(WHITE); for (const [c, d] of [[a, a + .018], [b - .018, b]]) box(g, [c, v0 - .004, z0 + t], [d, v0 + .003, zf - t], 0); for (const z of [z0 + t, zf - t - .018]) box(g, [a, v0 - .004, z], [b, v0 + .003, z + .018], 0); }
  for (const u of [u0 + .004, u1 - .004]) perforated(g, F, [u, v0 + t, z0 + t], V, Z, v1 - v0 - 2 * t, zf - z0 - 2 * t); const l = Math.hypot(v1 - v0, slope); perforated(g, F, [u0 + t, v0 + .01, zf + .002], X, [0, (v1 - v0) / l, slope / l], u1 - u0 - 2 * t, l - .02);
  if (F.near) { g.mat(BRASS); for (const f of [-1, 1]) { const x = mid + f * .036; rodTo(g, [x, v0 - .024, (z0 + zf) / 2 - .045], [x, v0 - .024, (z0 + zf) / 2 + .045], .006, 8); for (const c of [-.045, .045]) rodTo(g, [x, v0 - .004, (z0 + zf) / 2 + c], [x, v0 - .025, (z0 + zf) / 2 + c], .005, 6); } g.mat(NUT); for (const u of [u0 + .012, u1 - .012]) for (const z of [z0 + .14, zf - .14]) { box(g, [u - .012, v0 - .010, z - .035], [u + .012, v0 - .003, z + .035], .001); } }
}

// Conduit from the panel to the motor, and the box where the ship's cable comes in.
export const FEED = q => { const P = panelAt(q); return q.id === 'stores' ? [3.80, -.10, .275] : q.kind === 'drum' ? [P.u - .10, P.v - .02, .115] : [P.u + P.w * .40, P.v - .010, P.z + P.h / 2 + .03]; };
const termOf = q => { const {m, D, zw} = q, k = m.motor[2] / .31, x = D.u + m.dir * (m.motor[1] - .16 * k); return q.id === 'stores' ? [x, m.gv - m.motor[2] * .80 - .028, zw - m.motor[2] * .62] : [x, m.gv - m.motor[2] * .86 - .030 * k, zw - m.motor[2] * .40]; };
function drawConduit(g, F, q) {
  if (F.far) return; const P = panelAt(q), T = termOf(q), foot = footOf(q), f = FEED(q), k = Math.max(.55, q.m.k), r = .0125 * k, low = foot + r + .002; g.mat(q.kind === 'drum' ? GREY : WHITE);
  const line = (pts, R = r) => g.tube(pts, R, F.near ? 10 : 5, {caps: true}), kT = q.m.motor[2] / .31, from = [T[0], T[1], T[2] - .044 * kT];
  if (q.id === 'stores') { // elbow with a square cover at the motor's foot, along the planks and under the cage, up into it
    line([from, [T[0], T[1], low + .02], [T[0] + .02, T[1], low], [f[0] - .05, T[1], low], [f[0], T[1] + .01, low], [f[0], f[1] - .03, low]]); g.at(place(f[0], f[1], foot + .001), () => g.turn([[.055, 0], [.055, .030], [.048, .036], [0, .036]], F.m)); line([[f[0], f[1], foot + .03], [f[0], f[1], .385]]); return; }
  if (q.kind === 'drum') { line([from, [from[0], from[1], low + .03], [from[0], P.v + .03, low], [f[0], P.v + .03, low]]); g.at(place(f[0], f[1], foot + .001), () => g.turn([[.06, 0], [.06, .064] /* the ship's cable comes in at its side: hoist/feeds.mjs */, [.05, .070], [0, .070]], F.m)); line([[f[0], f[1], foot + .066], [f[0], f[1], P.z - P.h / 2]]); return; }
  line([from, [from[0], from[1], P.z - P.h / 2 - .06], [from[0], P.v + .02, P.z - P.h / 2 - .06], [P.u, P.v + .02, P.z - P.h / 2 - .06], [P.u, P.v + .02, P.z - P.h / 2 + .01]], r * .8); box(g, [f[0] - .03, f[1] - .02, P.z + P.h / 2 + .009], [f[0] + .03, f[1] + .02, f[2]], 0);
}

// Everything of one lift. The bed goes under the case, the pedestal stands on it.
export function drawHoist(g, p, F, q, part = 'all') {
  g.step = 1; const foot = footOf(q), stops = [...new Set([q.low + .25, q.low + q.travel * .25, q.low + q.travel * .5, q.low + q.travel * .75, q.kind === 'drum' ? -.40 : q.beside ? 2.2 : footOf(q) - .14])];
  void part; drawBed(g, F, q); drawMachine(g, p, F, q, foot, F.far ? null : termOf(q)); drawPanel(g, p, F, q); drawConduit(g, F, q);
  drawRopes(g, p, F, q); drawPulleys(g, p, F, q); drawCar(g, p, F, q); drawWeight(g, p, F, q); drawGuides(g, p, F, q, stops); drawRail(g, F, q);
}
void drum; void TAU;
