// How she answers her rudder: the plain equations of a ship that sways and turns, fitted to what is
// known of the two sisters under helm. ship/berg-way.mjs drives them with the rudder of the night
// (ship/helm-log.mjs). To port is plus, for turning, sliding and force. Metres, seconds, degrees.
//
// Known. Olympic at 21 1/2 knots: two points in 37 seconds from the order (Wilding, British inquiry
//   q25292), some 1200 to 1300 ft run (q25293), 440 yards forward (Wilding 1913 and 1915, in S. Halpern,
//   She Turned Two Points in 37 Seconds, titanicology.com, read whole). Titanic at full speed: the circle
//   between 3800 and 3900 ft across (Wilding 1915, same place).
// Worked out by others. In the steady circle .775 of her speed and 8.2 degrees of drift (Halpern).
// Similar. The shape of the equations and their first numbers: Clarke's formulas for merchant hulls
//   (1983), from her length, breadth, draught and block coefficient .684.
// Fitted, four numbers to four facts (37 s, the circle, the speed and the drift in it): FIT.
//   Not fitted, and so a test: she then runs 405 m forward in the 37 s; Wilding has 440 yards, 402 m.
export const LONG = 259.08, WIDE = 28.19, DEEP = 10.35, MIDDLE = 128; // MIDDLE: ship's x of her centre of weight
export const TRIAL = {knots: 21.5, seconds: 37, turned: 22.5, across: 3850 * .3048, forward: 402, slowed: .775, drift: 8.2};
export const FIT = {rudder: .0030900676452333504, turning: .0027088040624473806, drag: .7110012680694933, side: 2.4658540369445228};
const D = Math.PI / 180, B = .684, b = WIDE / DEEP, w = WIDE / LONG, d = DEEP / LONG, k = Math.PI * d * d;
export const MASS = 53150e3; // kg: 52,310 long tons
const m = MASS / (.5 * 1025 * LONG ** 3), I = m / 16;
const Yv = -k * (1 + .4 * B * b) * FIT.side, Yr = -k * (-.5 + 2.2 * w - .08 * b), Nv = -k * (.5 + 2.4 * d), Nr = -k * (.25 + .039 * b - .56 * w);
const P = m + k * (1 + .16 * B * b - 5.1 * w * w), Q = k * (.67 * w - .0033 * b * b), R = k * (1.1 * w - .041 * b), S = I + k * (1 / 12 + .017 * B * b - .33 * w), DET = P * S - Q * R;
const EASE = .0297; // m/s2: her resistance at full speed over her weight

// `rudder(t)`: degrees, below 0 the blade to port. `speed(t)`: metres a second ahead, where that is
// known from elsewhere; without it she slows by the turn itself. One row for each step:
// t, turned, rate (degrees), slide (m/s to port), ahead (m/s), pull (m/s2 to port on her weight),
// x and y (metres made good along the first course, and to port of it).
export function steer({rudder, start, from = 0, to, speed, step = 1 / 32}) {
  const out = []; let v = 0, r = 0, u = start, h = 0, x = 0, y = 0;
  for (let i = 0, n = Math.round((to - from) / step); i <= n; i++) {
    const t = from + i * step; if (speed) u = speed(t); const V = Math.hypot(u, v), s = v / V, g = r * LONG / V, F = Math.sin(-2 * rudder(t) * D) / 2 * FIT.rudder;
    const Y = Yv * s + (Yr - m * u / V) * g - F, N = Nv * s + Nr * g + F / 2 - FIT.turning * g * Math.abs(g);
    const a = (Y * S - Q * N) / DET * V * V / LONG, q = (N * P - R * Y) / DET * V * V / LONG / LONG;
    out.push({t, turned: h / D, rate: r / D, slide: v, ahead: u, pull: a + u * r, side: -F * V * V / LONG / m, x, y});
    x += (u * Math.cos(h) - v * Math.sin(h)) * step; y += (u * Math.sin(h) + v * Math.cos(h)) * step; h += r * step;
    if (!speed) u += (EASE * (1 - (u / start) ** 2) + FIT.drag * v * r) * step; v += a * step; r += q * step;
  }
  return out;
}

// How she leans in it. The water holds her at half her draught, the rudder a little lower, her weight
// lies higher: thrown outward by the turn, after a first small lean inward from the rudder alone.
// Known: metacentric height 2.63 ft and centre of weight 35.7 ft over the keel that night (Halpern,
// A Matter of Stability and Trim). Inferred: her own slow time of rolling, 24 s, from that height and a
// radius of .38 of her breadth; how fast it dies. RULE: the bare sum gives 6 degrees in the steady
// circle (so has Halpern); the rule for passenger ships, .2 V V / L for the pull, gives .75 of that, and is taken.
// Contradiction: nobody speaks of a lean, though Beesley, awake in his cabin, had noticed her slight list on that voyage.
export const RULE = .75, METACENTRE = .80, WEIGHT = 10.88, ROLL = 2 * Math.PI * .38 * WIDE / Math.sqrt(9.81 * METACENTRE), DIES = .12;
export function lean(rows) { // degrees; plus: her port side goes down, as in level-log.mjs
  const W = 2 * Math.PI / ROLL, step = rows[1].t - rows[0].t; let a = 0, v = 0; const out = [];
  // A pull to port under her centre of weight throws the masts to starboard: minus.
  for (const s of rows) { out.push(a / D); const want = -RULE * (s.pull * (WEIGHT - DEEP / 2) + s.side * (DEEP / 2 - 4.6)) / (9.81 * METACENTRE); v += (W * W * (want - a) - 2 * DIES * W * v) * step; a += v * step; }
  return out;
}
