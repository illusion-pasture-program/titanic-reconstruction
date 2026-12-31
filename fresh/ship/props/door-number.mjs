// The number of a cabin: an oval of white enamelled iron with black figures and a screw
// at each end, on the head of the door. crew/props/door-number.md says what is known.
//
// Axes: x out of the door, y to the RIGHT of whoever reads it, z up. Origin on the face
// of the leaf, behind the middle of the plate.
//
// It rides on the leaf. The page swings a leaf about one of its two edges, so the plate
// is drawn in a leaf of its own with the very same edges: `long` is the breadth of the
// door's leaf, and whoever sets it down takes that from the door (trades/cabin-doors.mjs).
//
// The face is cut into cells, one for each figure, so that nothing lies on anything and
// nothing can flicker. One small sheet serves for every number of the ship.
export const WIDE = .066, TALL = .045, THICK = .0022;
// The face of a leaf from its middle, and the middle of the top rail over the foot of a
// door 2.02 high: door() in cabins.mjs.
export const LEAF = .020, UP = 1.9435;
const CELL = 21, SIGNS = '0123456789ABCDEFG', BAND = 9.5, A = WIDE * 500, B = TALL * 500, END = A * Math.sqrt(1 - (BAND / B) ** 2), SCREW = 7;
const breadth = c => c === ' ' ? 2.4 : c >= 'A' ? 16.1 : 11.07;
const spell = t => [...String(t).replace(/^([A-G])(?=\d)/, '$1 ')];

export default {
  name: 'door-number', label: 'Number of a cabin',
  evidence: 'Harland and Wolff H1529, Olympic: white oval plate with the black number 102 and a screw at each end; H1645, Maloja 1911: the same with 399 and 400. Olympic C-62: outline of the number plate at the top of the corridor side of the door',
  status: 'sister', ship: 'Olympic',
  note: 'Form, colours and screws are those of the plates in both photographs, which are on a switch box and on drawers. That the cabin doors had the same is inferred, and so are the size, the letter of the deck in first and second class, and the plain number in third.',
  mount: 'wall', budget: 60, wear: 1, material: 'store/enamelled-iron',
  options: {form: 'plain', text: 'C62', long: .714, hung: 'a'}, // hung: the end of y the leaf under it hangs from
  forms: {near: {with: {form: 'near'}, at: 1.3, budget: 260}},
  look: [0, 0, 0],
  photos: [
    {file: 'found/door-numbers/h1529-olympic-102.png', note: 'Olympic, on a switch box: H1529', light: 'day'},
    {file: 'found/door-numbers/h1645-maloja-399.png', note: 'Maloja 1911, on a drawer: H1645', light: 'day'}],

  draw(g, p) {
    const {form, text, long} = p.with, near = form === 'near', s = p.sheet('set'), mm = v => v / 1000, signs = spell(text), tex = (a, b) => s.uv(a, b), white = tex(5 * CELL + 1.5, 2 * CELL + 1.5);
    if (!signs.every(c => c === ' ' || SIGNS.includes(c)) || signs.length > 5) throw Error(`no plate for ${text}`);
    // Four signs are set a little narrower, as a sign writer does: E 107.
    const room = 2 * (END - SCREW), whole = signs.reduce((n, c) => n + breadth(c), 0), slim = Math.min(1, (room - 2.4) / whole), all = whole * slim; if (slim < .8) throw Error(`${text} is too long for its plate`);
    g.leaf([-LEAF, -long / 2, -UP], [-LEAF, long / 2, -UP], p.with.hung, () => {
      g.mat(s.mat);
      const at = (a, b) => [THICK, mm(a), mm(b)];
      // The band across the middle: screw, white, figures, white, screw.
      let u = -END; const cell = (w, i, from, k = 1) => { w *= k; if (w < 1e-6) return; const a = u; u += w; const x = (i % 6) * CELL + from, y = Math.floor(i / 6) * CELL + 1;
        g.quad(at(a, -BAND), [0, mm(w), 0], [0, 0, mm(2 * BAND)], {step: 9, uv: (c, d) => i < 0 ? white : tex(x + c * 1000 / k, y + d * 1000)}); };
      cell(SCREW, 17, (CELL - SCREW) / 2); cell((room - all) / 2, -1);
      for (const c of signs) c === ' ' ? cell(breadth(c), -1, 0, slim) : cell(breadth(c), SIGNS.indexOf(c), (CELL - breadth(c)) / 2, slim);
      cell((room - all) / 2, -1); cell(SCREW, 17, (CELL - SCREW) / 2);
      // Above, below and at both ends, up to the edge.
      const t0 = Math.asin(BAND / B), arc = (a, b, n) => Array.from({length: n + 1}, (_, i) => { const t = a + (b - a) * i / n; return [Math.cos(t), Math.sin(t)]; }), n = near ? 12 : 5, m = near ? 4 : 2;
      const parts = [arc(-t0, t0, m), arc(t0, Math.PI - t0, n), arc(Math.PI - t0, Math.PI + t0, m), arc(Math.PI + t0, 2 * Math.PI - t0, n)];
      const r = near ? .0010 : 0; // the edge is dipped and round
      for (const l of parts) { const v = l.map(([c, d]) => g.vertex(at(A * c, B * d), [1, 0, 0], white)); for (let i = 2; i < v.length; i++) g.tri(v[0], v[i - 1], v[i]); }
      const ring = parts.flatMap(l => l.slice(0, -1)), row = (x, out, lean) => [...ring, ring[0]].map(([c, d]) => { const q = [c / A, d / B], k = Math.hypot(...q), e = [q[0] / k, q[1] / k]; return g.vertex([x, mm(A * c) + e[0] * out, mm(B * d) + e[1] * out], [lean, e[0] * Math.sqrt(1 - lean * lean), e[1] * Math.sqrt(1 - lean * lean)], white); });
      const rows = near ? [row(THICK, 0, .95), row(THICK - r * .3, r * .7, .7), row(THICK - r, r, 0), row(0, r, 0)] : [row(THICK, 0, .3), row(0, 0, 0)];
      for (let j = 1; j < rows.length; j++) for (let i = 1; i < rows[j].length; i++) { const [a, b, c, d] = [rows[j - 1][i - 1], rows[j - 1][i], rows[j][i], rows[j][i - 1]]; g.tri(a, d, c); g.tri(a, c, b); }
    });
  },
};
