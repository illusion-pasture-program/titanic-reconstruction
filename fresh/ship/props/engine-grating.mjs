// One panel of the open platforms of the engine rooms: flat iron bars on edge,
// close together, held by round ties, in a frame of heavier bar. One sees the
// engine through it, and drops a spanner through it at one's peril.
//
// Known: the dashed hatching of these galleries on Plates VII and VIII of The
// Shipbuilder 1911, against the plain floor plates below; close parallel bars on
// other ships of the builders. The section of a bar and the pitch are inferred.
//
// Bars run along x. Origin under the middle; the walking face is at HIGH.
export const HIGH = .045, PITCH = .040;
export default {
  name: 'engine-grating', label: 'Grating of the engine-room platforms',
  evidence: 'The Shipbuilder 1911, Plates VII and VIII: galleries hatched as gratings', status: 'sister', ship: 'Olympic',
  note: 'Thickness, depth and pitch of the bars inferred', mount: 'floor', budget: 5200, wear: 3, material: 'store/iron-oily',
  options: {form: 'plain', long: 1.48, wide: .92},
  // Far off two bars are drawn as one twice as thick. As much iron meets the eye,
  // and the pattern is coarse enough not to swim. Seen low along the platform the
  // bars hide the gaps, and bright tops against dark sides, finer than a pixel, made
  // zebra stripes: so there top and sides are of one iron and take the light alike.
  // The near and the plain form have the same bars. Only within 3 m are they cut into short
  // lengths, along which light and wear change: there are 190 panels in one room.
  forms: {near: {with: {form: 'near'}, at: 3, budget: 5200}, far: {with: {form: 'far'}, at: 7, budget: 1700}}, look: [0, 0, HIGH], photos: [],
  draw(g, p) {
    const {long: L, wide: W, form} = p.with, far = form === 'far', e = .008, n = Math.max(2, Math.round((W - 2 * e) / (PITCH * (far ? 2 : 1)))), t = far ? .014 : .007, x0 = -L / 2 + e, x1 = L / 2 - e;
    g.mat('store/iron-oily'); g.step = form === 'near' ? .5 : 4;
    for (const s of [-1, 1]) { g.box([-L / 2, s * W / 2, 0], [L / 2, s * (W / 2 - e), HIGH], {}); g.box([s * L / 2, -W / 2 + e, 0], [s * (L / 2 - e), W / 2 - e, HIGH], {}); }
    // The boots have worn the tops bright.
    for (let i = 1; i < n; i++) { const y = -W / 2 + e / 2 + (W - e) * i / n; g.mat('store/iron-oily'); g.box([x0, y - t / 2, HIGH - .032], [x1, y + t / 2, HIGH - .0005], {skip: '-x+x+z'}); if (!far) g.mat('store/steel-worn'); g.quad([x0, y - t / 2, HIGH - .0005], [x1 - x0, 0, 0], [0, t, 0], {}); }
    if (far) for (let i = 0; i < g.nrm.length; i += 3) { g.nrm[i] = 0; g.nrm[i + 1] = 0; g.nrm[i + 2] = 1; }
    g.mat('store/iron-oily'); const m = Math.max(1, Math.round(L / .30)); for (let i = 1; i < m; i++) { const x = -L / 2 + L * i / m; g.tube([[x, -W / 2 + e, HIGH - .020], [x, W / 2 - e, HIGH - .020]], .005, form === 'near' ? 5 : 3); }
  },
};
