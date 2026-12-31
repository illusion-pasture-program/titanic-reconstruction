// How narrow the surface is at each vertex, from the widest triangle there: 0 at
// 20 mm and more, towards 127 for a line. build.mjs writes it into the fourth
// byte of the normal; the page keeps strips thinner than a pixel from flashing
// with it (app/scene.wgsl, "hair").
export function narrow(s) {
  const wide = new Float32Array(s.pos.length / 3), p = s.pos;
  for (let t = 0; t < s.idx.length; t += 3) {
    const v = [s.idx[t], s.idx[t + 1], s.idx[t + 2]], [a, b, c] = v.map(i => i * 3), long = (i, j) => Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1], p[i + 2] - p[j + 2]);
    const u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], w = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
    const h = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / Math.max(long(a, b), long(b, c), long(c, a), 1e-9);
    for (const i of v) wide[i] = Math.max(wide[i], h);
  }
  return Uint8Array.from(wide, h => Math.round(Math.max(0, 1 - h / .02) * 127));
}
