// The pen: from a few places it passes to a drawn line that swells and thins.
//
// A letter is a way of the pen, not an outline. Its places are written as text:
//   '0 1! 0 .25 .18 0 .38 .3'   x y, height of a small letter = 1, y up
//   !    the pen turns sharply here (the top of an i, the foot of an h)
//   *1.4 presses more (or less) here than the direction alone would give
// Between two sharp turns the line is Hobby's curve (J. Hobby, 1986, the one of
// METAFONT): the roundest line through all places at once. A whole word is one
// such line, so each join comes from both its neighbours by itself.

export interface Knot { x: number; y: number; p: number; sharp: boolean }

export function knots(text: string): Knot[] {
  const out: Knot[] = [], w = text.trim().split(/\s+/);
  for (let i = 0; i + 1 < w.length; i += 2) {
    const m = /^(-?[\d.]+)(!?)(?:\*([\d.]+))?$/.exec(w[i + 1]);
    if (!m || !Number.isFinite(+w[i])) throw Error(`Not a place of the pen: ${w[i]} ${w[i + 1]} in "${text}"`);
    out.push({x: +w[i], y: +m[1], p: m[3] ? +m[3] : 1, sharp: !!m[2]});
  }
  return out;
}

export interface Nib {
  hair: number;    // thinnest line, in heights of a small letter
  shade: number;   // added where the pen is pulled down
  tight: number;   // 1 round; over 1 straighter, more angular
  even: number;    // length over which a change of width is spread
}

const wrap = (a: number) => a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a;
const calm = (a: number) => Math.max(-2, Math.min(2, a));

// Bézier handles for one stretch without sharp turns.
function hobby(z: Knot[], tight: number): number[] {
  const n = z.length - 1, d: number[] = [], a: number[] = [], psi = new Array(n + 1).fill(0), th = new Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) { const x = z[i + 1].x - z[i].x, y = z[i + 1].y - z[i].y; d.push(Math.hypot(x, y) || 1e-6); a.push(Math.atan2(y, x)); }
  for (let i = 1; i < n; i++) psi[i] = wrap(a[i] - a[i - 1]);
  if (n > 1) {
    // Three-term system, solved from the left.
    const c = new Array(n + 1), r = new Array(n + 1);
    c[0] = 1; r[0] = -psi[1];
    for (let i = 1; i < n; i++) {
      const A = 1 / d[i - 1], D = 1 / d[i], m = 2 * A + 2 * D - A * c[i - 1];
      c[i] = D / m; r[i] = (-2 * A * psi[i] - D * psi[i + 1] - A * r[i - 1]) / m;
    }
    th[n] = -r[n - 1] / (1 - c[n - 1] || 1e-6);
    for (let i = n - 1; i >= 0; i--) th[i] = r[i] - c[i] * th[i + 1];
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = calm(th[i]), f = calm(-psi[i + 1] - th[i + 1]), s = Math.sin, k = Math.cos;
    const part = (t: number, f: number) => (2 + Math.SQRT2 * (s(t) - s(f) / 16) * (s(f) - s(t) / 16) * (k(t) - k(f))) / (3 * (1 + .618034 * k(t) + .381966 * k(f)));
    const p = Math.min(2, part(t, f)) * d[i] / tight, q = Math.min(2, part(f, t)) * d[i] / tight;
    out.push(z[i].x + p * k(a[i] + t), z[i].y + p * s(a[i] + t), z[i + 1].x - q * k(a[i] - f), z[i + 1].y - q * s(a[i] - f));
  }
  return out;
}

// The line of one stroke: x, y, half the width, for each point on it.
export function trace(z: Knot[], nib: Nib, ends: {from?: number; to?: number} = {}): Float32Array {
  const pts: number[] = [], want: number[] = [];
  for (let from = 0; from < z.length - 1;) {
    let to = from + 1; while (to < z.length - 1 && !z[to].sharp) to++;
    const run = z.slice(from, to + 1), h = hobby(run, nib.tight);
    for (let i = 0; i < run.length - 1; i++) {
      const A = run[i], B = run[i + 1], [cx, cy, ex, ey] = h.slice(i * 4, i * 4 + 4), long = Math.hypot(B.x - A.x, B.y - A.y);
      const bend = Math.hypot(cx - (2 * A.x + B.x) / 3, cy - (2 * A.y + B.y) / 3) + Math.hypot(ex - (A.x + 2 * B.x) / 3, ey - (A.y + 2 * B.y) / 3);
      const n = Math.max(2, Math.min(9, Math.ceil(1.6 + 7.5 * bend / (long + .3) + long * 1.1)));
      for (let j = pts.length ? 1 : 0; j <= n; j++) {
        const t = j / n, u = 1 - t, x = u * u * u * A.x + 3 * u * u * t * cx + 3 * u * t * t * ex + t * t * t * B.x, y = u * u * u * A.y + 3 * u * u * t * cy + 3 * u * t * t * ey + t * t * t * B.y;
        const dx = u * u * (cx - A.x) + 2 * u * t * (ex - cx) + t * t * (B.x - ex), dy = u * u * (cy - A.y) + 2 * u * t * (ey - cy) + t * t * (B.y - ey), v = Math.hypot(dx, dy) || 1;
        const down = Math.max(0, -dy / v), pull = down * down * (3 - 2 * down) * (A.p + (B.p - A.p) * t);
        pts.push(x, y); want.push((nib.hair + nib.shade * pull) / 2);
      }
    }
    from = to;
  }
  // The hand cannot press and lift at once: spread the change along the line, both ways.
  const n = want.length, out = new Float32Array(n * 3), w = want.slice();
  for (let i = 1; i < n; i++) { const k = Math.exp(-Math.hypot(pts[2 * i] - pts[2 * i - 2], pts[2 * i + 1] - pts[2 * i - 1]) / nib.even); w[i] = w[i - 1] * k + w[i] * (1 - k); }
  for (let i = n - 2; i >= 0; i--) { const k = Math.exp(-Math.hypot(pts[2 * i] - pts[2 * i + 2], pts[2 * i + 1] - pts[2 * i + 3]) / nib.even); w[i] = w[i + 1] * k + w[i] * (1 - k); }
  // Set down and taken off: `from`, `to` say how full the line is there.
  let gone = 0; const from = ends.from ?? .8, to = ends.to ?? .45, reach = .22;
  for (let i = 0; i < n; i++) { if (i) gone += Math.hypot(pts[2 * i] - pts[2 * i - 2], pts[2 * i + 1] - pts[2 * i - 1]); if (gone < reach) w[i] *= from + (1 - from) * gone / reach; }
  gone = 0;
  for (let i = n - 1; i >= 0; i--) { if (i < n - 1) gone += Math.hypot(pts[2 * i] - pts[2 * i + 2], pts[2 * i + 1] - pts[2 * i + 3]); if (gone < reach) w[i] *= to + (1 - to) * gone / reach; }
  for (let i = 0; i < n; i++) { out[3 * i] = pts[2 * i]; out[3 * i + 1] = pts[2 * i + 1]; out[3 * i + 2] = w[i]; }
  return out;
}

// The shape of the ink: pieces with a common sense of turning, so that a loop
// over itself stays filled.
export function outline(path: Path2D, line: Float32Array, wider = 0) {
  const n = line.length / 3, X = (i: number) => line[3 * i], Y = (i: number) => line[3 * i + 1], R = (i: number) => line[3 * i + 2] + wider;
  const disc = (i: number) => { const r = R(i); path.moveTo(X(i) + r, Y(i)); path.arc(X(i), Y(i), r, 0, 2 * Math.PI); path.closePath(); };
  if (n < 2) { if (n) disc(0); return; }
  const nx: number[] = [], ny: number[] = [];
  for (let i = 0; i < n - 1; i++) { const x = X(i + 1) - X(i), y = Y(i + 1) - Y(i), l = Math.hypot(x, y) || 1; nx.push(-y / l); ny.push(x / l); }
  disc(0);
  for (let from = 0; from < n - 1;) {
    let to = from + 1;
    while (to < n - 1 && nx[to - 1] * nx[to] + ny[to - 1] * ny[to] > .8) to++;
    const at = (i: number, side: number): [number, number] => {
      const a = Math.max(from, i - 1), b = Math.min(to - 1, i); let x = nx[a] + nx[b], y = ny[a] + ny[b]; const l = Math.hypot(x, y) || 1;
      return [X(i) + side * x / l * R(i), Y(i) + side * y / l * R(i)];
    };
    path.moveTo(...at(from, -1));
    for (let i = from + 1; i <= to; i++) path.lineTo(...at(i, -1));
    for (let i = to; i >= from; i--) path.lineTo(...at(i, 1));
    path.closePath(); disc(to); from = to;
  }
}

// Chance that is always the same for the same place.
export function seedOf(...of: (string | number)[]): number {
  let h = 2166136261; for (const c of of.join('\u0001')) { h ^= c.codePointAt(0)!; h = Math.imul(h, 16777619); } return h >>> 0;
}
export function chance(seed: number) {
  let a = seed | 0;
  const next = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // Near 0 most of the time, seldom beyond 1.
  return Object.assign(next, {near: () => (next() + next() + next() - 1.5) / 1.1});
}
