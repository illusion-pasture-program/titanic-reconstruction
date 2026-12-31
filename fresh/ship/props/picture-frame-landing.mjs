// Carved oak frame of the paintings on the landings of the grand staircases: a moulding with a leaf
// edge, a drop of fruit and flowers down each side, garlands and a pierced, scrolled crown above.
//
// Cut by picture-frame-landing.py from height and normal maps of the frame that survives from Olympic
// with the landscape with a ruin. Sizes from its canvas, 36 in. high (sale of 1935, lot 3525).
// What is seen and what is inferred: crew/props/picture-frame-landing.md.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const FORM = JSON.parse(readFileSync(fileURLToPath(new URL('_picture-frame-landing.json', import.meta.url)), 'utf8'));
// Of the frame measured, metres: the canvas.
const W0 = .7478, H0 = .9144, SURV = 'found/survivors/';
// Section of the moulding: out from the edge of the canvas, and out of the wall. .051 broad: a flat face, and a
// hollow with leaves that falls in towards the picture. Breadths from the photograph, heights inferred.
const OUTER = [[.051, 0], [.051, .042], [.048, .046], [.031, .047], [.028, .045]], HOLLOW = [[.028, .045], [.0235, .0425], [.016, .038], [.010, .0355], [.007, .035]], SLIP = [[.007, .035], [.007, .033], [-.003, .032], [-.003, .024]];
// The drop grows less than the picture: 1.13 long beside a canvas of .914, 1.30 beside one of 1.37 (landscape with peasants).
const longer = h => 1 + .34 * (h - H0) / 1.13;

export default {
  name: 'picture-frame-landing', label: 'Carved oak frame of the paintings on the landings',
  evidence: SURV + 'ro_landscapewithruinpainting.jpg, ro_nymphspainting.jpg, ro_flowerspainting.jpg, ro_musicianspainting.jpg; sale of 1935, lots 3525 to 3538',
  status: 'sister', ship: 'Olympic',
  note: 'Outlines and place of every form from the photograph of one frame; the four that survive have different drops, ours all have those of one. How far the carving stands out, .045, and the depths of the moulding are inferred. Painted white today; oak as on the stair in 1911.',
  mount: 'wall', up: 1.9, budget: 15000, wear: 1, material: 'store/oak-carved',
  options: {width: W0, height: H0, fine: true},
  look: [.03, -.42, .56],
  photos: [
    {file: SURV + 'ro_landscapewithruinpainting.jpg', note: 'The frame the maps were made of, now white', light: 'day', eye: [3.4, 0, .06], target: [0, 0, .06], fov: 26},
    {file: SURV + 'ro_nymphspainting.jpg', note: 'Its fellow of the forward stair', light: 'day'}],
  forms: {far: {at: 4, with: {fine: false}, budget: 1800}},

  draw(g, p) {
    const {width: w, height: h, fine} = p.with, a = w / 2, b = h / 2;
    const rect = o => [[-a - o, -b - o], [a + o, -b - o], [a + o, b + o], [-a - o, b + o]];
    // One side after another, mitred: along the canvas, `o` out from it.
    const side = (k, t, [o, d]) => { const [p0, q0] = rect(o)[k], [p1, q1] = rect(o)[(k + 1) % 4]; return [d, p0 + (p1 - p0) * t, q0 + (q1 - q0) * t]; };
    const strip = (line, crease) => { for (let k = 0; k < 4; k++) g.loft([0, 1].map(t => line.map(q => side(k, t, q))), {creaseCol: crease, flip: true}); };
    g.mat('store/oak-carved');
    strip(fine ? OUTER : [OUTER[0], OUTER[1], OUTER[3]], [1, 2, 3]); strip(SLIP, [1, 2]);
    if (!fine) strip([OUTER[3], SLIP[0]], []);
    else {
      const s = p.sheet('leaf'), [pitch, band] = FORM.leaf; g.mat(s.mat);
      const run = [0]; for (let i = 1; i < HOLLOW.length; i++) run.push(run[i - 1] + Math.hypot(HOLLOW[i][0] - HOLLOW[i - 1][0], HOLLOW[i][1] - HOLLOW[i - 1][1]));
      for (let k = 0; k < 4; k++) {
        // Whole leaves on every side, the nearest number to a run of 50 mm.
        const n = Math.round((k % 2 ? h : w) * 1000 / pitch);
        for (let i = 0; i < n; i++) {
          const v = [0, 1].map(t => HOLLOW.map((q, j) => {
            const u = HOLLOW[Math.min(j + 1, HOLLOW.length - 1)], l = HOLLOW[Math.max(j - 1, 0)], [dx, dy] = [l[0] - u[0], l[1] - u[1]], m = Math.hypot(dx, dy), out = [[0, -1], [1, 0], [0, 1], [-1, 0]][k];
            return g.vertex(side(k, (i + t) / n, q), [dx / m, -out[0] * dy / m, -out[1] * dy / m], s.uv(t * pitch, band * (1 - run[j] / run.at(-1))));
          }));
          for (let j = 0; j + 1 < HOLLOW.length; j++) { g.tri(v[0][j], v[1][j], v[1][j + 1]); g.tri(v[0][j], v[1][j + 1], v[0][j + 1]); }
        }
      }
    }
    // The carvings: placed by the upper corners of the canvas, the crown stretched to its breadth.
    const lay = (name, place, sx, sy) => {
      const {near, far} = FORM[name], m = fine ? near : far, s = p.sheet(name), ids = []; g.mat(s.mat);
      for (let i = 0; i < m.v.length / 3; i++) {
        const n = [m.n[i * 3 + 2], m.n[i * 3] / sx, m.n[i * 3 + 1] / sy], l = Math.hypot(...n);
        ids.push(g.vertex([Math.max(0, m.v[i * 3 + 2]) / 1000, ...place(m.v[i * 3] / 1000, m.v[i * 3 + 1] / 1000)], n.map(v => v / l), s.uv(m.uv[i * 2], m.uv[i * 2 + 1])));
      }
      for (let i = 0; i < m.f.length; i += 3) g.tri(ids[m.f[i]], ids[m.f[i + 1]], ids[m.f[i + 2]]);
    };
    const k = longer(h), at = n => FORM[n].at.map(v => v / 1000);
    for (const [n, x] of [['left', -a], ['right', a - W0]]) { const [x0, y0, , y1] = at(n), tall = y1 - y0; lay(n, (u, v) => [x + x0 + u, b - y0 - (tall - v) * k], 1, k); }
    const [x0, y0, x1, y1] = at('crown'), c = (x0 + x1) / 2, r = (w + (x1 - x0) - W0) / (x1 - x0);
    lay('crown', (u, v) => [(x0 + u - c) * r + c - W0 / 2, b - y1 + v], r, 1);
  },
};
