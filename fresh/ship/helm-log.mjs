// The helm that night: what was ordered, and what the rudder did. One log for all that
// steers: the telemotor aft, the engine, the quadrant (ship/steering/) and the rudder
// outside (props/_turning.mjs). Seconds after she struck; degrees, below 0 the blade to
// port, which is "hard a-starboard" by the custom of 1912.
//
// Known. Hard a-starboard before the blow, helm hard over, 40 degrees, as she struck or just
//   before (Hichens q948 to 1016). Afterwards hard a-port was heard (Olliver, US 8210); no other
//   order is told.
// Worked out. The order came 20 s before the blow, not 37: the 37 s are a trial of Olympic and
//   no time of that night. Why: berg-way.mjs.
// Inferred. The wheel put over in 7 s. The engine takes 30 s from hard over to hard over: no
//   trial of the class was found; 30 s asks 76 turns a minute of an engine of 18 in stroke,
//   and three cylinders of 17 in then have some 1000 foot-tons at the rudder head, where the
//   maker of Mauretania's gear gives 1240. When the helm was put a-port, and when midships.
//   That the man then met her with the wheel and brought her back to her course by the
//   compass: EASED, MET, STEADY; those seconds are solved so that she lies on it and is still.
//
// What the rudder does is not written down but worked out: the telemotor opens the
// control valve, the engine runs, and as it runs it screws the valve shut again. The
// opening is what the rudder still lacks of the order.
export const HARD_OVER = 40, SECS = 30, RATE = 2 * HARD_OVER / SECS; // degrees a second with the valve open
export const OPEN = 9, MOST = 21; // degrees of difference that open the valve fully, and that bring it to its stop: then the wheel goes no faster than the rudder
export const HELM = -20, PORT = 2, EASED = 46, MET = 55, STEADY = 67, MIDSHIPS = 72;
// What the man at the wheel wants: [second, degrees].
export const WANTED = [[-60, 0], [HELM, 0], [HELM + 7, -HARD_OVER], [PORT, -HARD_OVER], [PORT + 14, HARD_OVER], [EASED, HARD_OVER], [MET, -35], [STEADY, -35], [MIDSHIPS, 0], [90, 0]];
const read = (l, t) => { if (t <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (t <= l[i][0]) { const [a, p] = l[i - 1], [b, q] = l[i]; return p + (q - p) * (t - a) / (b - a); } return l.at(-1)[1]; };
export function follow(wanted, step = 1 / 64, every = 32) {
  const order = [], rudder = []; let r = wanted[0][1];
  for (let i = 0, t = wanted[0][0]; t <= wanted.at(-1)[0] + 1e-9; i++, t = wanted[0][0] + i * step) {
    const o = Math.max(r - MOST, Math.min(r + MOST, read(wanted, t)));
    if (i % every === 0) { const R = v => Math.round(v * 1e4) / 1e4 + 0; order.push([t, R(o)]); rudder.push([t, R(r)]); }
    r += RATE * Math.max(-1, Math.min(1, (o - r) / OPEN)) * step;
  }
  order.push([order.at(-1)[0] + 1, wanted.at(-1)[1]]); rudder.push([order.at(-1)[0], wanted.at(-1)[1]]); return {order, rudder};
}
export const {order: ORDER, rudder: RUDDER} = follow(WANTED);
export const orderAt = t => read(ORDER, t), rudderAt = t => read(RUDDER, t);
