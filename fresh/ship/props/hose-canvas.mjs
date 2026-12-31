// A flat canvas fire hose in bights over an iron holder, its brass branch pipe beside it. From the
// sale of Olympic in 1935: "4-in. canvas hose", that is flat, so 2 1/2 in bore, in lengths of 50 to
// 92 ft, with brass nozzle and unions, on iron holders. Sources and sums: crew/props/hydrant-deck.md.
//
// 18 m (60 ft) hang here: 17 bights of about 1.06 m. Origin: on the wall, behind the middle of the
// holder. `lead`: the end of the hose goes up to a valve at this place, [x, y, z] of its mouth.
import {place} from '../core.mjs';

const FLAT = .102, THICK = .0062, N = 17, R0 = .075, DEPTH = .33, X0 = .022; // the holder has a round head of R0
export const TURNS = N, LONG = N * (2 * DEPTH + Math.PI * (R0 + N * THICK / 2) * 1.35);
const arc = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);

export default {
  name: 'hose-canvas', label: 'Canvas fire hose, 60 ft, with its brass nozzle on an iron holder',
  evidence: 'Sale of Olympic, 1935: canvas hoses of 50 to 92 ft with brass nozzles and screw connexions in the passages of all decks; lots 2609 and 2882: iron holders; lot 2708', status: 'sister', ship: 'Olympic',
  note: 'Sizes and stuff from the sale list. How it hung, the form of the holder and of the nozzle are inferred.',
  mount: 'wall', up: 1.36, budget: 2400, wear: 2, material: 'store/canvas', look: [.07, 0, -.12],
  options: {form: 'plain', lead: null, nozzle: true},
  forms: {near: {with: {form: 'near'}, at: 1.4, budget: 7200}, far: {with: {form: 'far'}, at: 6, budget: 60}},
  joints: {},
  photos: [],
  draw(g, p) {
    const {form, lead, nozzle} = p.with, near = form === 'near';
    const R1 = R0 + N * THICK * 1.06, x1 = X0 + FLAT, low = r => -DEPTH - .05 * (r - R0) / (R1 - R0) * 1.4; // the outer bights hang lower
    // Centre line of a bight of radius r: up one side, over the holder, down, and round at the foot, where it closes in.
    const bight = (r, k) => { const z = low(r), pts = []; for (const a of arc(0, Math.PI, k)) pts.push([-r * Math.cos(a), r * Math.sin(a) * .96]); const w = r * .90; pts.push([r * .97, z * .5]); for (const a of arc(0, Math.PI, k)) pts.push([w * Math.cos(a), z - w * .80 * Math.sin(a)]); pts.push([-r * .97, z * .5]); return pts; };
    if (form === 'far') {
      g.mat('store/canvas'); const a = bight(R1, 3), b = bight(R0, 3); g.loft([a.map(([y, z]) => [X0, y, z]), a.map(([y, z]) => [x1, y, z]), b.map(([y, z]) => [x1, y, z])].map(r => [...r, r[0]]), {creaseRow: [1], flip: true});
      if (nozzle) { g.mat('store/brass-polished'); g.tube([[.076, 0, -.36], [.076, 0, .02]], .024, 4); } return;
    }
    // The holder: a round-backed iron saddle on a back plate, with a lip in front.
    g.step = 1; g.mat('store/red-paint'); g.box([0, -.050, -.090], [.008, .050, .095], {bevel: .002}); for (const z of [-.07, .075]) for (const s of [-1, 1]) g.at(place(.008, s * .034, z, 0, {tilt: Math.PI / 2}), () => g.turn([[.0075, 0], [.006, .003], [0, .004]], 8));
    { const k = near ? 14 : 8, row = r => arc(.05, Math.PI - .05, k).map(a => [-r * Math.cos(a), r * Math.sin(a) * .96]), o = row(R0 - .002), i = row(R0 - .008), L = x1 + .012; g.loft([i.map(([y, z]) => [.006, y, z]), i.map(([y, z]) => [L, y, z]), o.map(([y, z]) => [L, y, z]), o.map(([y, z]) => [.006, y, z])], {both: true, creaseRow: [1, 2]});
      const lip = row(R0 + .022); g.loft([o.map(([y, z]) => [L, y, z]), lip.map(([y, z]) => [L, y, z]), lip.map(([y, z]) => [L + .005, y, z]), o.map(([y, z]) => [L + .005, y, z])], {both: true, creaseRow: [1, 2]}); }
    // The bights. Near, each stands by itself; else the inner ones are one body with grooves.
    g.mat('store/canvas'); const k = near ? 11 : 8, count = near ? N : 6, step = (R1 - R0) / count;
    for (let i = 0; i < count; i++) {
      const r = R0 + step * (i + .5), h = step * .45, ln = x => Math.sin(i * 12.9 + x * 7) * .0022, out = bight(r + h, k), inn = bight(r - h, k), close = a => [...a, a[0]], sh = ln(1);
      const at = (P, x) => close(P.map(([y, z], j) => [x + (j > k ? ln(j) : sh), y, z])); const e = near ? .0025 : 0;
      const rows = near ? [at(inn, X0 + .004), at(bight(r - h * .2, k), X0), at(out, X0 + .004), at(out, x1 - .004), at(bight(r - h * .2, k), x1 + e), at(inn, x1 - .004)] : [at(out, X0), at(out, x1), at(inn, x1)]; g.loft(rows, {creaseRow: near ? [] : [1], flip: true});
    }
    // The end that goes to the valve: from the back of the outer bight up to the mouth.
    if (lead) {
      const [a, b, c] = lead, y = -R1 - .012, P = []; const s = [(X0 + x1) / 2, y, -.22], m = [(X0 + x1) / 2, y - .018, -.36], q = [a + .045, b + .012, c - .17], t = [a + .006, b, c - .012]; const bez = u => [0, 1, 2].map(i => (1 - u) ** 3 * s[i] + 3 * (1 - u) ** 2 * u * m[i] + 3 * (1 - u) * u * u * q[i] + u ** 3 * t[i]); for (const u of arc(0, 1, near ? 16 : 8)) P.push(bez(u));
      const round = u => Math.min(1, Math.max(0, (u - .55) / .4)); // flat on the holder, round at the coupling
      g.loft(P.map((v, i) => { const u = i / (P.length - 1), d = P[Math.min(P.length - 1, i + 1)].map((w, j) => w - P[Math.max(0, i - 1)][j]), l = Math.hypot(d[1], d[2]) || 1, nn = [0, -d[2] / l, d[1] / l], f = round(u), A = .050 * (1 - f) + .034 * f, B = .007 * (1 - f) + .034 * f; return arc(0, 2 * Math.PI, near ? 12 : 8).map(q => [v[0] + A * Math.cos(q), v[1] + nn[1] * B * Math.sin(q), v[2] + nn[2] * B * Math.sin(q)]); }), {both: true});
      g.mat('store/brass-satin'); const e = P.at(-1), f = P.at(-3), dir = e.map((v, i) => v - f[i]), l = Math.hypot(...dir), u = dir.map(v => v / l); g.tube([e.map((v, i) => v - u[i] * .050), e], .040, near ? 16 : 10, {caps: true});
    }
    if (!nozzle) return;
    // The branch pipe hangs in the loop of the bights, on two clips from the wall.
    const y = 0, n = near ? 20 : 12, x = .076, foot = -.368;
    g.mat('store/brass-polished'); g.at(place(x, y, foot), () => g.turn([[.0085, .004], [.0085, 0], [.0145, 0], [.0155, .003], [.0150, .020], [.0128, .026], [.0140, .070], [.0200, .200], [.0262, .325], [.0275, .330], [.0275, .338], [.0262, .342], [.0320, .350], [.0400, .354], [.0410, .357], [.0410, .392], [.0400, .395], [.033, .398]], n));
    if (near) { g.mat('store/void'); g.at(place(x, y, foot + .003, 0, {tilt: Math.PI}), () => g.turn([[.0084, 0], [0, .0005]], 10)); g.mat('store/brass-polished'); for (const a of [0, 2.09, 4.19]) g.at(place(x, y, foot, a), () => g.box([.039, -.007, .360], [.050, .007, .386], {bevel: .002})); }
    g.mat('store/red-paint'); for (const z of [foot + .07, foot + .24]) { const r = z < foot + .1 ? .0175 : .0245; g.box([0, y - .012, z - .010], [.004, y + .012, z + .010], {bevel: .001}); g.tube([[.003, y, z], [x - r, y, z]], .004, near ? 8 : 5); g.tube(arc(.75 * Math.PI, 2.25 * Math.PI, near ? 14 : 8).map(a => [x + r * Math.sin(a - Math.PI * 1), y + r * Math.cos(a - Math.PI * 1), z]).map(q => [2 * x - q[0], q[1], q[2]]), .0032, near ? 7 : 4, {caps: true}); }
  },
};
