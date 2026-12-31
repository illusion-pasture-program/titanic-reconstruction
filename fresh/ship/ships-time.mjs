// What every clock in the ship shows at any second. Read by the page (app/works.ts), by the tests and by
// whoever writes a time into the film. Seconds `t` are those of the night: 0 is 23:40 by the ship.
//
// SHIP'S TIME, 14 April: 2 h 58 min behind Greenwich, so 2 h 2 min ahead of New York (Eastern Standard
//   Time, 5 h behind Greenwich). The same relation turns the stars (app/stars.ts, crew/props/iceberg.md).
//   S. Halpern works out the same 2 h 2 min from her noon place (encyclopedia-titanica.org); Bride says about
//   two hours. The Senate's reckoning, 1 h 33 min ahead of New York, does not agree: unresolved, see there.
// SET BACK IN THE NIGHT: the clocks were due to go back 47 minutes (Hichens), by later writers in two
//   parts, 24 at midnight and 23 in the watch after. Whether any clock was is disputed. After the blow nobody is known to have done it, and the times that
//   witnesses give of the boats and of the end run on from 11.40 without a step. So no clock here is set back.
// MAGNETA: a master in the chart room sends a current each half minute, from a magneto of its own. The
//   dials jump by half a minute, need none of the ship's mains, and stand when the masters drown at
//   02:15:30 (bridge/clocks.mjs) or when the water reaches them, whichever comes first. The dials hang
//   in one circuit; that a drowned one stops the others is not known, and they are let go on.
// SPRING: a clock with works of its own goes until the water reaches it.
//
// The page reads this file, so it imports nothing: what draws the ship reads files, which a browser cannot.
// These two are those of bridge/clocks.mjs; tests/fresh-clocks.test.js holds them together.
export const STOPPED = 9330, STRUCK = 11 + 2 / 3;

export const BLOW = 23 * 3600 + 40 * 60, DAY = 86400, GREENWICH = 2 * 3600 + 58 * 60, NEW_YORK = GREENWICH - 5 * 3600;
// The hour of the views that are not of the sinking. By day Rau's own: the clock of the stair stands at
// 10.53 in his picture. In the evening, a little before the blow, as the stars of the page stand.
// A view may say its own: `hour`, in hours of the ship's day.
export const MORNING = 10 * 3600 + 53 * 60, SUNSET = 18 * 3600 + 45 * 60, EVENING = 23 * 3600 + 35 * 60;

// Seconds of the ship's day. `night`: second of the night, or null. `day`: the page's daylight, 1 to .004.
// `went`: seconds since the view was opened, for clocks that go while somebody looks.
export function shipsTime(night, day = 1, went = 0, hour = null) {
  if (night !== null && night !== undefined) return BLOW + night;
  return (hour !== null && hour !== undefined ? hour * 3600 : day > .3 ? MORNING : day > .03 ? SUNSET : EVENING) + went;
}

const magneta = {step: 30, master: true}, spring = {step: 1};
// Every clock by the name of its object. `drawn`: the hour at which its hands are drawn.
const point = t => { const [h, m = '0'] = String(t).split(/[.:]/); return +h + +m.padEnd(2, '0') / 60; };
export const CLOCKS = {
  'clock-honour-glory': {...magneta, drawn: w => point(w.time ?? '10.53'), where: 'forward first-class stair'},
  'clock-after': {...magneta, drawn: w => point(w.time ?? '10.53'), where: 'after first-class stair'},
  'clock-smoking': {...spring, drawn: w => point(w.time ?? '10.53'), where: 'first-class smoking room'},
  'clock-hands': {...magneta, drawn: () => 0, where: 'enquiry office, swimming bath, reading and writing room, lounge (two), second-class smoking and dining rooms. That those on the chimneypieces hung in the circuit too is inferred'},
  // No lead is to be seen on the shelf in st0283, so works of its own. Its hands are drawn as the print has them.
  'clock-mantel': {...spring, drawn: w => w.hour ?? 9 + 1 / 6, where: 'chimneypieces of B-51 and the other parlour suites'},
  'bridge-clock': {...magneta, drawn: w => w.hour ?? STRUCK, where: 'wheelhouse'},
  'bridge-master-clock': {step: 30, master: true, drawn: w => w.hour ?? STRUCK, where: 'chart room, two'},
  'engine-clock': {step: 1, drawn: w => w.time ?? 11.3, where: 'starting platform'},
  // Bride, US inquiry, day 10: "one was keeping New York time and the other was keeping ship's time",
  // about two hours apart, which bears out the 2 h 2 min above. Nobody says which
  // hung where, and the plate shows no label. In Browne's plate they cannot be read. Taken: New York's to
  // the left, over the operator's left hand.
  'marconi-clock': {...spring, drawn: w => w.hour ?? 10.05, zone: w => w.hour < 8 ? NEW_YORK : 0, where: 'operating room, two'},
};

// Turns of the minute hand from where it is drawn, 0 to 12: what its works are driven by.
// `wet`: the second of the night at which the water reaches it.
export function turnsOf(clock, seconds, options = {}, wet = Infinity) {
  let s = seconds; const stop = Math.min(wet, clock.master ? STOPPED : Infinity); if (Number.isFinite(stop)) s = Math.min(s, BLOW + stop);
  if (clock.step) s = Math.floor(s / clock.step + 1e-6) * clock.step; s += clock.zone?.(options) ?? 0;
  const turns = s / 3600 - clock.drawn(options); return ((turns % 12) + 12) % 12;
}
// The hour its dial then shows, 0 to 12.
export const shows = (clock, turns, options = {}) => (((clock.drawn(options) + turns) % 12) + 12) % 12;
// Angles of its hands from XII, in degrees, clockwise.
export const hands = hour => ({hour: hour * 30, minute: hour % 1 * 360, second: hour * 3600 % 60 * 6});

// The lamp on the charging panel of the wireless room (props/marconi-charging-panel.mjs). It is a
// resistance: it stands in the way of the current that fills the eight emergency cells from the ship's
// mains, four amperes at the most (AWA Review 25, 2012, p. on Figs 28 and 29). It has nothing to do with
// the key or the converter. The cells were seldom used and were filled for short periods only. In
// Browne's plate, by day, one of the two burns. For the evening of the 14th nobody says; the likeliest is
// dark, with the switch open. In the night the set worked from the mains, so it stays dark.
export const CHARGING = (night, day = 1) => (night === null || night === undefined) && day > .3;
