// The fronts of the houses on B, A and the boat deck. The bridge front draws their weather faces and
// what is let into them, so within the room the lining stands further in than a partition's does:
// FRONT from the line of the plan, not section.mjs WALL.face (.05). The walls are drawn so by
// cabins.mjs; trades/lower-kit.mjs shape() gives the same line to all that hangs or stands there.
export const FRONT = .085;
export function byFront(d, a, b) {
  const x = (a[0] + b[0]) / 2, y = Math.abs(a[1] + b[1]) / 2, flat = Math.abs(a[1] - b[1]) < .02, up = Math.abs(a[0] - b[0]) < .02;
  if (d === 'A') return flat && Math.abs(y - 9.362) < .06 && x > 150 || up && Math.abs(x - 199.313) < .1;
  if (d === 'B') return flat && (Math.abs(y - 9.702) < .06 || Math.abs(y - 13.564) < .1) && x > 150 || up && Math.abs(x - 202.165) < .1;
  return d === 'boat' && x > 155.5;
}
