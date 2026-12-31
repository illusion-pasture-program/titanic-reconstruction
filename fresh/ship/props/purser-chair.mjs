// The purser's chair: mahogany with a padded seat (sale of Olympic, November 1935, lots 929 to 934).
// Drawn as the plain office chair of the time, with a curved back rail and arms that meet it.
// Axes: x forward from the back, y across, z up; origin on the floor under the seat.
import {range} from '../rooms/stairs-sculpt.mjs';

const M = 'store/mahogany', S = .455, HW = .245, HD = .225;

export default {
  name: 'purser-chair', label: 'Mahogany chair with padded seat',
  evidence: 'Sale of Olympic, Knight, Frank & Rutley, November 1935, lots of the purser’s offices: a mahogany chair with padded seat', status: 'sister', ship: 'Olympic',
  note: 'Wood and padded seat by the catalogue; arms, back and the green hide are inferred.',
  mount: 'floor', budget: 3400, wear: 1, material: M, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 5, budget: 900}},
  joints: {seat: [0, 0, S]}, look: [0, 0, .5], photos: [], moving: {},
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 5 : 10, leg = (a, b, r0, r1) => g.tube(range(0, 1, far ? 1 : 4).map(t => a.map((v, i) => v + (b[i] - v) * t + (i === 0 ? .010 * Math.sin(Math.PI * t) : 0))), t => r0 + (r1 - r0) * t, n, {caps: true}); g.step = .3; g.mat(M);
    for (const s of [-1, 1]) {
      // The legs splay a little and end inside the frame of the seat.
      leg([HD + .004, s * (HW - .010), 0], [HD - .042, s * (HW - .050), S - .036], .015, .020); leg([-HD - .034, s * (HW - .015), 0], [-HD + .046, s * (HW - .055), S - .036], .015, .020);
      g.tube([[HD - .010, s * (HW - .028), .200], [-HD + .008, s * (HW - .033), .200]], .010, n);
      // Post of the back and support of the arm: both end in the bow.
      leg([-HD + .040, s * (HW - .060), S - .030], [-.183, s * .233, .716], .015, .012); leg([HD - .100, s * (HW - .020), S - .030], [HD - .068, s * (HW + .012), .686], .014, .012);
    }
    g.tube([[0, -HW + .030, .200], [0, HW - .030, .200]], .009, n);
    // Seat frame, and the pad with its row of nails.
    const ring = o => range(0, 2 * Math.PI, far ? 12 : 28).slice(0, -1).map(t => { const c = Math.cos(t), s = Math.sin(t), k = 1 / Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, .2); return [(HD + o) * c * k, (HW + o) * s * k * (1 - .05 * (1 - c))]; });
    const lay = (o, z) => ring(o).map(([x, y]) => [x, y, z]); g.loft([lay(-.020, S - .052), lay(0, S - .050), lay(.004, S - .040), lay(0, S - .014), lay(-.014, S - .012)], {closeU: true});
    g.mat('store/leather-green'); { const pad = [[-.010, -.014], [-.012, -.002], [-.030, .014], [-.080, .024], [-.150, .027], [-.2245, .028]].map(([o, z]) => lay(o, S + z)); g.loft(pad, {closeU: true, uv: (i, j) => { const v = pad[i][j % pad[i].length]; return [v[0], v[1] + (v[2] - S) * Math.sign(v[1])]; }}); }
    if (!far) { g.mat('store/brass-lacquered'); for (const [x, y] of ring(-.0115)) g.box([x - .0035, y - .0035, S - .012], [x + .0035, y + .0035, S - .004], {bevel: .002}); }
    // The bow: one piece round the back that runs forward into both arms, rising in the middle.
    g.mat(M); const bow = range(-1, 1, far ? 10 : 24).map(t => { const q = t * Math.PI * .5, arm = Math.abs(t) > .62 ? (Math.abs(t) - .62) / .38 : 0, a = Math.min(1, Math.abs(t) / .62) * Math.PI / 2, s = Math.sign(t); void q; return [arm ? -.105 + arm * .285 : -.105 - .185 * Math.cos(a), arm ? s * (HW + .012) : s * (HW + .012) * Math.sin(a), .690 + .085 * Math.max(0, Math.cos(a)) ** 1.5 * (arm ? 0 : 1)]; });
    g.loft(bow.map((c, i) => { const b = bow[Math.min(bow.length - 1, i + 1)], a = bow[Math.max(0, i - 1)], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1, o = [d[1] / l, -d[0] / l]; return [[-.024, -.012], [-.020, .010], [0, .016], [.020, .010], [.024, -.012], [0, -.016]].map(([u, z]) => [c[0] + o[0] * u, c[1] + o[1] * u, c[2] + z]); }), {closeU: true});
    for (const s of [-1, 1]) g.fill([[-.024, -.012], [0, -.016], [.024, -.012], [.020, .010], [0, .016], [-.020, .010]], ([u, z]) => [bow.at(-1)[0] + .0005, s * (HW + .012) + u, .690 + z], {step: 1});
    // Seven turned sticks in the back.
    for (let i = -3; i <= 3; i++) { const a = i / 3.6 * Math.PI / 2 * .86, y = (HW + .012) * Math.sin(a), x = -.105 - .185 * Math.cos(a), z = .690 + .085 * Math.cos(a) ** 1.5; g.tube([[-HD + .030 + .018 * Math.abs(i) / 3, y * .84, S - .014], [(-HD + .02 + x) / 2, y * .93, (S + z) / 2], [x, y, z - .010]], t => .006 + .003 * Math.sin(Math.PI * t), far ? 4 : 7); }
  },
};
