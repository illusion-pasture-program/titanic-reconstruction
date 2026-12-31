// Can a piece of a plume be in the picture? Between two knots of its line the gas keeps within a pipe
// 1.42 times as wide as it is thick, with ends as long as it is wide (past() in plume-work.wgsl); a tile
// of the picture sees a little beside itself. Rather yes than no: a yes too many costs time, a no too
// many would leave smoke out. `up` and `sea`: seen in the mirror of the sea, a plane through that point.
type V3 = [number, number, number];
export function before(M: ArrayLike<number>, eye: V3, a: {at: V3; R: number}, b: {at: V3; R: number}, up?: V3, sea?: V3): boolean {
  const turn = (p: V3): V3 => { if (!up || !sea) return p; const h = 2 * p.reduce((s, v, i) => s + (v - sea[i]) * up[i], 0); return p.map((v, i) => v - h * up[i]) as V3; };
  const p = turn(a.at), q = turn(b.at), pad = Math.max(a.R, b.R) * 1.8 + .1 + .03 * Math.max(Math.hypot(...p.map((v, i) => v - eye[i])), Math.hypot(...q.map((v, i) => v - eye[i]))), out = [0, 0, 0, 0, 0];
  for (let n = 0; n < 8; n++) {
    const c = [0, 1, 2].map(i => n >> i & 1 ? Math.max(p[i], q[i]) + pad : Math.min(p[i], q[i]) - pad), row = (k: number) => M[k] * c[0] + M[k + 4] * c[1] + M[k + 8] * c[2] + M[k + 12], X = row(0), Y = row(1), W = row(3);
    if (X < -W) out[0]++; if (X > W) out[1]++; if (Y < -W) out[2]++; if (Y > W) out[3]++; if (W < 0) out[4]++;
  }
  return !out.includes(8);
}
