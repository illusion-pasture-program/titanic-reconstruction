// One of the three high writing stands before the counter of the enquiry office. Sizes from the
// solved camera of the one photograph (ship/purser-plan.mjs): .76 broad, .875 high, the body only
// .13 deep under a top of .20. Heights of its members read from the nearest of the three, 1270
// dots of the enlargement to .875 m. crew/props/purser.md.
// Axes: x out of the front (toward the hall), y to the right of who faces it, z up.
import {place} from '../core.mjs';
import {range} from '../rooms/stairs-sculpt.mjs';
import {berry, tufts} from './_purser-joinery.mjs';

const W = .70, D = .13, H = .875, OAK = 'store/oak', CARVED = 'store/oak-carved', PALE = 'store/oak-pale', WIRE = 'store/brass-satin', X = D / 2, HW = W / 2;
const unit = v => { const l = Math.hypot(...v); return v.map(c => c / l); };
const both = f => { f(1); f(-1); };
// A round thing on the plane x: a boss of `n` petals or a plain button.
const boss = (g, x, y, z, r, n = 14) => g.at(place(x, y, z, 0, {tilt: Math.PI / 2}), () => g.turn([[r, -.003], [r, .002], [r * .72, .006], [r * .55, .004], [r * .34, .008], [.0004, .010]], n));

export default {
  name: 'purser-stand', label: 'Writing stand before the enquiry office',
  evidence: 'Olympic, enquiry office on C deck, photograph of the 1920s (found/purser/olympic_first_office_C.jpg), camera solved', status: 'sister', ship: 'Olympic',
  note: 'Year unknown: the photograph is of the 1920s, and no plan of Titanic marks these stands. They stand here by the owner’s decision of 25 December 2026. Form and sizes are measured; that the openwork is carved oak is inferred, a tone lighter than the posts as in the photograph; only its thin upright strings are taken for brass wire.',
  mount: 'floor', budget: 13500, wear: 1, solid: true, material: OAK,
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 6, budget: 1500}},
  joints: {}, moving: {}, look: [X, 0, .46],
  photos: [{file: 'found/purser/olympic_first_office_C.jpg', crop: [235, 420, 500, 730], note: 'The nearest of the three, Olympic', light: 'lamp'}],
  draw(g, p) {
    const far = p.with.form === 'far', ring = o => [[X + o, HW + o, 0], [X + o, -HW - o, 0], [-X - o, -HW - o, 0], [-X - o, HW + o, 0]], run = (o, z) => g.mould(o.map(([a, b]) => [a, b + z]), [...ring(0)].reverse(), {closed: true, step: .5});
    g.step = .3; g.mat(OAK);
    // Plinth, a plain board .093 high, and the slope of three members on it.
    g.box([-X - .030, -HW - .030, 0], [X + .030, HW + .030, .092], {bevel: .003, skip: '-z'});
    run([[.030, .092], [.026, .100], [.026, .112], [.016, .128], [.010, .146], [.010, .156], [0, .168]], 0);
    // Two posts and the rails between; the middle is open.
    const post = .105, z0 = .190, z1 = .745, y1 = HW - post;
    both(s => g.box([-X, s > 0 ? y1 : -HW, .15], [X, s > 0 ? HW : -y1, .80], {bevel: .003}));
    g.box([-X, -y1, .15], [X, y1, z0], {bevel: .002}); g.box([-X, -y1, z1], [X, y1, .80], {bevel: .002});
    // A moulding round the opening, on both faces.
    for (const s of [1, -1]) g.at(place(0, 0, 0, s > 0 ? 0 : Math.PI), () => g.mould([[0, 0], [0, .010], [-.010, .013], [-.018, .006], [-.026, .002], [-.030, -.012]], [[X, -y1, z0], [X, -y1, z1], [X, y1, z1], [X, y1, z0]].reverse(), {closed: true, up: [1, 0, 0], step: .6}));
    // Carved band and the top, .20 deep, that writers lean on.
    run([[0, .786], [.006, .789], [.010, .796]], 0);
    if (far) { g.mat(CARVED); run([[.010, .796], [.012, .846]], 0); } else {
      g.mat(CARVED); run([[.006, .796], [.006, .846]], 0);
      for (const [l, turn, out] of [[W, 0, X], [W, Math.PI, X], [D, Math.PI / 2, HW], [D, -Math.PI / 2, HW]]) g.at(place(0, 0, .821, turn), () => tufts(g, out + .006, l));
    }
    g.mat(OAK); run([[.010, .846], [.016, .850], [.020, .858], [.034, .866], [.036, .875], [-X, .875]], 0); g.quad([-X - .034, -HW - .034, H], [D + .068, 0, 0], [0, W + .068, 0], {step: .3});
    // The openwork: a medallion in an oval ring hung from a bow, drops of husks from the bow to
    // the lower corners, roses in the four corners with a thin string down each side.
    const c = [0, .455], x = 0, oval = (a, b, n = 28) => range(0, 2 * Math.PI, n).slice(0, -1).map(t => [c[0] + a * Math.sin(t), c[1] + b * Math.cos(t)]);
    // In the photograph the medallion is lighter than the posts on all three stands (201, 198 and 192
    // of 255 against 158): the oak of the store that is waxed only, not varnished. That finish is inferred.
    g.mat(PALE);
    // One leaf in the plane of the work: from (y, z), turned `q` from upright, `l` long, bent toward `e`.
    const leaf = (o, z, q, l, w, e = 1, y = 0, turn = q) => g.loft(range(0, 1, far ? 3 : 5).map(t => { const a = turn + e * .35 * t, s = w * Math.sin(Math.PI * (.12 + .88 * t) ** .8); return [-1, 0, 1].map(k => [x + o + .007 * Math.sin(Math.PI * t) * (1 - .8 * Math.abs(k)), y + l * t * Math.sin(a) + k * s * Math.cos(a), z + l * t * Math.cos(a) - k * s * Math.sin(a)]); }).map(([u, m, v]) => [u, m, v, [m[0] - .014, m[1], m[2]]]), {closeU: true}); // carved, so with a back of its own: two sheets in one place show the light of the wrong side
    const disc = (a, b, h, n) => { for (const s of [1, -1]) { const o = g.vertex([s * (h + .004), ...c], [s, 0, 0], [0, 0]), e = oval(a, b, n), m = e.map(([y, z]) => g.vertex([s * h, y, z], unit([s * .8, (y - c[0]) * 4, (z - c[1]) * 3]), [y, z])); m.forEach((q, i) => { const r = m[(i + 1) % m.length]; if (s > 0) g.tri(o, r, q); else g.tri(o, q, r); }); } };
    disc(.052, .105, .005, far ? 14 : 28);
    const loop = (a, b, r, n, m) => { const l = oval(a, b, n); g.tube([...l, l[0]].map(([y, z]) => [x, y, z]), r, m); };
    loop(.056, .110, .0065, far ? 14 : 28, far ? 4 : 6); loop(.096, .152, .0085, far ? 14 : 32, far ? 4 : 6);
    if (!far) { loop(.083, .138, .0032, 32, 4); for (let i = 0; i < 22; i++) { const a = i / 22 * 2 * Math.PI; for (const t of [0, Math.PI]) g.at(place(0, 0, 0, t), () => berry(g, .002, c[0] + .083 * Math.sin(a), c[1] + .138 * Math.cos(a), .0070)); } } // beads on the middle hoop, on both faces
    // The work hangs from a bar of its own, close under the rail: a pale line with a dark gap over it.
    g.box([-.006, -y1, .698], [.006, y1, .711], {bevel: far ? 0 : .002});
    const top = [0, .640], low = [.205, .235], T = [.205, .655];
    // Straps that tie the medallion to its hoops and these to the frame, above and below.
    g.tube([[x, 0, .562], [x, 0, .700]], .006, 5); g.tube([[x, 0, z0], [x, 0, .348]], .006, 5);
    if (!far) for (const s of [-1, 1]) g.tube([[x, s * .052, c[1]], [x, s * .098, c[1]]], .0045, 5);
    for (const e of [-1, 1]) {
      // Loops and ends of the bow.
      // Read .245 across: a broad ribbon, its loop filled by its own fold, and a short tail.
      // Each leaf lies clear of the next by its own thickness: closer, they take the light from each other.
      leaf(0, top[1] + .016, e * 1.50, .128, .031, -e); if (!far) for (const s of [1, -1]) { leaf(s > 0 ? .012 : -.019, top[1] + .010, e * 1.98, .098, .022, -e); leaf(s > 0 ? .024 : -.031, top[1] + .040, e * 2.75, .066, .024, e); }
      // A drop of husks, thicker downward. It swings out clear of the oval ring and then
      // falls nearly straight: read at .05, .12, .147 and .195 from the middle.
      const way = t => [e * (.045 + (low[0] - .045) * (t < .3 ? 1.62 * t : .486 + .514 * ((t - .3) / .7) ** 1.35)), top[1] - .006 + (low[1] - top[1] + .006) * t], n = far ? 6 : 11;
      // Profiles across the plate, set upright: the bright body is .025 to .035 broad above, .035 to .053 near the
      // foot, one body without waists, its edge gently waved. So it is carved as one: whorls of six laurel leaves,
      // each out from under the one before, with a sharp midrib. The single leaf is inferred.
      if (far) g.tube(range(0, 1, n).map(t => [x, ...way(t)]), t => .014 + .010 * t, 4); else {
        const m = 9, rows = [], sharp = [], ring = (s, r) => rows.push(Array.from({length: 12}, (_, k) => {
          const rib = k % 2 === 0, u = Math.min(1.03, (s + (rib ? r[2] : 0)) / m), [y0, z0] = way(u), [y1, z1] = way(u + .01), l = Math.hypot(y1 - y0, z1 - z0), T = [(y1 - y0) / l, (z1 - z0) / l], b = (.0135 + .0115 * u) * (rib ? r[0] : r[1]), q = k * Math.PI / 6;
          return [x + Math.max(.8 * b, .010 * r[0]) * Math.cos(q), y0 + b * Math.sin(q) * T[1], z0 - b * Math.sin(q) * T[0]];
        }));
        ring(0, [.05, .05, 0]);
        for (let i = 0; i < m; i++) { sharp.push(rows.length); ring(i, [.62, .50, 0]); ring(i + .25, [.90, .66, 0]); ring(i + .65, [1.16, .74, 0]); sharp.push(rows.length); ring(i + .90, [1.10, .58, .45]); }
        ring(m, [.05, .05, 0]); g.loft(rows, {closeU: true, creaseCol: range(0, 11, 11), creaseRow: sharp});
      }
      // Roses, string and the tie into the posts.
      for (const z of [T[1], low[1]]) { boss(g, x + .003, e * T[0], z, .031, far ? 8 : 16); if (!far) { for (let i = 0; i < 6; i++) { const q = i * Math.PI / 3; leaf(.008, z + .010 * Math.cos(q), 0, .024, .010, 1, e * T[0] + .010 * Math.sin(q), q); } g.at(place(0, 0, 0, Math.PI), () => boss(g, .003, -e * T[0], z, .031, 12)); } g.tube([[x, e * T[0], z], [x, e * (y1 + .004), z]], .004, 4); }
      g.mat(WIRE); g.tube([[x, e * (T[0] + .012), T[1]], [x, e * (T[0] + .012), low[1]]], .0022, 4); g.mat(PALE);
      // The foot: two leaves either side of a small palmette, on a bar.
      // Read .13 across and .045 high below, a narrower part .04 across up to .285: solid, not thin leaves.
      leaf(.006, .216, e * 1.36, .080, .026, e * .3); if (!far) { leaf(.016, .210, e * .92, .072, .024, e * .3); leaf(-.022, .210, e * .92, .072, .024, e * .3); } g.tube([[x, e * .070, .206], [x, e * T[0], .206]], .003, 4);
    }
    // Middle leaf of the foot, and the fall of the ribbon from the knot down to the ring.
    for (const o of far ? [.004] : [.022, -.016]) { leaf(o, .200, 0, .088, .022, 0); leaf(o, .672, Math.PI, .078, .036, 0); }
  },
};
