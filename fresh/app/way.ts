// How fast she goes through the water, and how far she has gone: the one answer
// for the sea, the wake, the smoke and whatever else depends on her way.
//
// The ship stays where she is drawn. What passes her is the water, aft, by
// `way(...).run` metres, and the air, which on that night and in the film's
// morning is still: the wind on deck is her own.
//
// Known: 75 turns a minute that Sunday (Barrett, 2206-2216), and about 22 and a
// quarter knots by the log and the turns. What the engines did after she struck
// is ship/engine-log.mjs. Inferred: how her speed fell off. A ship of 52,000
// tons with engines stopped, then slowly astern, loses it by the resistance of
// the water, which goes nearly with the square of the speed.
export const KNOT = 1852 / 3600, FULL_KNOTS = 22.25;
// Seconds after 23:40, knots.
const NIGHT: [number, number][] = [[0, 22.25], [40, 20.2], [96, 16.4], [132, 13.2], [180, 9.0], [228, 5.6], [262, 4.6], [348, 4.4], [420, 3.2], [540, 1.7], [720, .6], [900, 0]];
const RUN = NIGHT.reduce<number[]>((all, [t, k], i) => { if (!i) return [0]; const [t0, k0] = NIGHT[i - 1]; all.push(all[i - 1] + (t - t0) * (k + k0) / 2 * KNOT); return all; }, []);

export type Way = {knots: number; speed: number; run: number}; // speed in metres a second, run in metres

// `clock`: seconds on the ship's running clock. `night`: seconds after 23:40, or null before.
// `ordered` is for a picture of her at anchor or at another speed.
export function way(clock: number, night: number | null, ordered = 0): Way {
  if (night === null) return {knots: ordered, speed: ordered * KNOT, run: clock * ordered * KNOT};
  if (night <= 0) return {knots: FULL_KNOTS, speed: FULL_KNOTS * KNOT, run: night * FULL_KNOTS * KNOT};
  const i = NIGHT.findIndex(([t]) => t > night); if (i < 0) return {knots: 0, speed: 0, run: RUN.at(-1)!};
  const [t0, k0] = NIGHT[i - 1], [t1, k1] = NIGHT[i], a = night - t0, k = k0 + (k1 - k0) * a / (t1 - t0);
  return {knots: k, speed: k * KNOT, run: RUN[i - 1] + a * (k0 + k) / 2 * KNOT};
}
