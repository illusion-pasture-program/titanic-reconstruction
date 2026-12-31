// What carries a lamp shade: three thin wires from the stem to a ring in the
// shade. A dozen table lamps had shades that hung in the air (clash, `float`).
// Form as on any gallery of the time; not seen in the photographs.
export function spider(g, z, r, {from = .004, n = 3, thick = .0016, turn = .4} = {}) {
  for (let k = 0; k < n; k++) {
    const a = turn + k / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
    g.tube([[from * c, from * s, z], [r * c, r * s, z]], thick, 4);
  }
}
