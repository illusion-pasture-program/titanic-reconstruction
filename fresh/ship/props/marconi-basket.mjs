// The wire basket under the bell mouths, where the carriers of the pneumatic tube fall: a
// frame of stout wire with diamond mesh, its front cut lower than its back.
//
// From Titanic's plate: mesh .020 across, front .145 high, back .19. Breadth .22: from its left
// edge to the wall, for its right side runs out of the picture. Depth .24 inferred.
const W = .22, D = .24, F = .145, B = .19, M = .0205, MAT = 'store/iron-japanned';
export default {
  name: 'marconi-basket', label: 'Wire basket for the carriers of the pneumatic tube',
  evidence: 'st0378 (Father Browne, Titanic)', status: 'photograph',
  note: 'Mesh and heights from the plate within a tenth; breadth and depth inferred.',
  mount: 'table', budget: 7000, wear: 1, material: MAT, options: {}, joints: {}, look: [0, 0, .08], moving: {},
  photos: [{file: 'evidence/video-every-picture/sources/st0378__commons.jpg', crop: [1060, 690, 1280, 940], note: 'Titanic, st0378', light: 'day'}],
  draw(g) {
    g.step = .5; g.mat(MAT); const X = D / 2, Y = W / 2, top = x => x > .02 ? F : F + (B - F) * Math.min(1, (.02 - x) / .10), rod = (pts, r = .0021) => g.tube(pts, r, 6, {caps: true});
    const rim = [[X, -Y, F], [X, Y, F], [.02, Y, F], [-.08, Y, B], [-X, Y, B], [-X, -Y, B], [-.08, -Y, B], [.02, -Y, F], [X, -Y, F]]; rod(rim); rod([[X, -Y, .003], [X, Y, .003], [-X, Y, .003], [-X, -Y, .003], [X, -Y, .003]]); for (const x of [X, -X]) for (const y of [-Y, Y]) rod([[x, y, .003], [x, y, top(x)]]);
    // Diamond mesh: wires at 45 degrees both ways, cut at the frame of each side.
    const mesh = (len, high, at) => { const s = M * Math.SQRT2; for (const d of [1, -1]) for (let c = -B - s; c < len + B + s; c += s) { let last = null, run = []; for (let i = 0; i <= 40; i++) { const z = .003 + (B - .003) * i / 40, u = c + d * (z - .003); if (u >= 0 && u <= len && z <= high(u) + 1e-6) run.push([u, z]); last = u; } void last; if (run.length > 1) g.tube([at(...run[0]), at(...run.at(-1))], .00075, 3); } };
    mesh(W, () => F, (u, z) => [X, u - Y, z]); mesh(W, () => B, (u, z) => [-X, u - Y, z]); for (const s of [1, -1]) mesh(D, u => top(X - u), (u, z) => [X - u, s * Y, z]);
    const s = M * Math.SQRT2; for (const d of [1, -1]) for (let c = -D; c < W + D; c += s) { const u0 = Math.max(0, d > 0 ? -c : c - W), u1 = Math.min(D, d > 0 ? W - c : c); if (u1 - u0 > .004) g.tube([[X - u0, c + d * u0 - Y, .003], [X - u1, c + d * u1 - Y, .003]], .00075, 3); }
  },
};
