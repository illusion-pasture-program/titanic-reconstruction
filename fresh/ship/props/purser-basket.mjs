// Waste paper basket of split cane, round, wider at the top, with some crumpled forms in it.
// Every office of the time had one; none of ours is recorded. Axes: z up, origin on the floor.
const H = .33, R0 = .115, R1 = .155, CANE = 'store/oak-plain', at = (q, z, out = 0) => { const r = R0 + (R1 - R0) * z / H + out; return [Math.cos(q) * r, Math.sin(q) * r, z]; };

export default {
  name: 'purser-basket', label: 'Waste paper basket', evidence: 'Usual in offices of 1912; none is recorded for this one', status: 'inferred', note: 'Form, size and stuff are inferred.',
  mount: 'floor', budget: 2600, wear: 1, solid: true, material: CANE, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 4, budget: 240}},
  joints: {}, look: [0, 0, .2], photos: [], moving: {},
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 10 : 26; g.step = .5; g.mat(CANE); g.turn([[.0004, .006], [R0, .006], [R0, .014], [.0004, .014]], n);
    if (far) { const ring = z => Array.from({length: n + 1}, (_, i) => at(-i / n * Math.PI * 2, z)); g.loft([ring(.006), ring(H)], {both: true}); }
    else {
      // Upright canes, and hoops woven round them: before one, behind the next.
      for (let i = 0; i < n; i++) { const q = i / n * Math.PI * 2; g.tube([at(q, .006), at(q, H)], .0026, 4); }
      for (const [k, z] of [.03, .055, .15, .165, .27, .295].entries()) g.tube(Array.from({length: n + 1}, (_, i) => at(i / n * Math.PI * 2, z, (i + k) % 2 ? .0040 : -.0040)), .0024, 3);
    }
    g.tube(Array.from({length: n + 1}, (_, i) => at(i / n * Math.PI * 2, H)), .007, far ? 3 : 6);
    g.mat('store/paper-cream'); for (const [x, y, z, r, k] of far ? [[0, 0, .10, .085, 1]] : [[.02, .03, .055, .045, 1], [-.045, -.02, .060, .040, 2], [.03, -.05, .075, .038, 3], [-.01, .01, .125, .042, 4]]) {
      // A crumpled sheet: a ball whose points lie unevenly far out.
      const m = far ? 5 : 9, rows = Array.from({length: far ? 4 : 6}, (_, j, l = far ? 3 : 5) => { const t = j / l * Math.PI; return Array.from({length: m + 1}, (_, i) => { const e = i % m, q = -e / m * Math.PI * 2, u = r * (j % l ? .80 + .20 * Math.sin(e * 5.3 + j * 7.1 + k * 2.7) : .8); return [x + Math.sin(t) * Math.cos(q) * u, y + Math.sin(t) * Math.sin(q) * u, z + Math.cos(t) * u]; }); }); g.loft(rows, {both: true});
    }
  },
};
