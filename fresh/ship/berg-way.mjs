// Where the iceberg is at every second of that night, and how she turned and leaned before it.
// All from the clock alone: the same second gives the same place, forwards or backwards.
//
// The ship is drawn standing still and the world goes past her. The berg stands still in
// the water (both drift with it alike), so its way past her is her own way through the
// water (app/way.ts), slid and turned as her rudder (helm-log.mjs) makes her: turn.mjs.
// Nothing of her path is drawn by hand. The whole account: crew/props/iceberg.md.
//
// Said. British inquiry by question, United States inquiry by witness.
//   Berg right ahead, on neither bow (Fleet q17275 to 17286); three bells, then the telephone. His own
//     sketch has it a little to starboard of the bow (in Halpern, see below).
//   From bells to order about half a minute: Hichens q973; Fleet, US: half a minute at the telephone.
//   As Fleet looked up from it her head "just started to go", to port; "a little over a point, or two
//     points", until the berg was alongside (US). Lee q2425 to 2437: to port, the berg to starboard.
//   Wheel hard over and reported as she struck, or almost (Hichens q951 to 958, 1012 to 1016; US).
//   Two points as she struck: Hichens q949 to 954, 1000, 1007.
//   Olliver left the standard compass at the bells and came on the bridge as she struck; hard
//     a-port he heard after that, the ice being "away up stern" (US). Scarrott q352 to 356: her
//     head going to starboard, her quarter clear of the ice. Rowe, US: it went close by the poop.
//   Engines: engine-log.mjs, bridge/orders.mjs. They do nothing to her path before the blow.
// These do not go together. (1) Two points by helm need 37 s (Olympic, Wilding q25292), and hers
//   would then have been turned so far that the berg began 5 to 8 degrees on the PORT bow: against Fleet.
//   (2) Hard over takes the wheel seven seconds and the rudder some eighteen, not 37: Hichens
//   against himself. (3) The report has bells and order at almost one moment: against Hichens, Fleet
//   and Olliver's walk of 50 to 55 s (Halpern). The 37 s were never a time of that night.
// Decided, as S. Halpern does (She Turned Two Points in 37 Seconds, titanicology.com, read whole): right
//   ahead stands. Then the order comes 20 s before the blow; she has turned 7 degrees as she
//   strikes, a point and a half as it passes amidships, and a little over two points at the most, half a minute
//   after: that is what the man at the compass saw. Bells half a minute before the order.
// Inferred. How far ice and ship pushed one another apart (GAVE); that she came back to her course.
//   Later writers have her head well to the north in the end: unresolved.
import {way} from '../app/way.ts';
import {HELM, RUDDER} from './helm-log.mjs';
import {MIDDLE, lean, steer} from './turn.mjs';

export {HELM};
export const BELLS = -50;                            // the first of three strokes
export const STROKES = [BELLS, BELLS + .9, BELLS + 1.8]; // one after another, by hand: the pace is inferred
export const FIRST = -90, LAST = 420;                // the berg is drawn between these and at no other time
export const HOME = 100;                             // from here on she lies on her course again, to the last bit
const D = Math.PI / 180, clamp = (a, b, v) => Math.max(a, Math.min(b, v)), ease = (a, b, t) => { const k = clamp(0, 1, (t - a) / (b - a)); return k * k * (3 - 2 * k); };

// Metres the two are pushed apart in the grinding, at the seconds named. Her side at the depth
// where she was opened is 1 m from the middle line at the forepeak and 12.6 at boiler room 6, and
// ran past the ice in six seconds: to touch at both and cut through neither, the ice has to give
// way by the difference, and it goes on moving off, slower and slower, while her stern swings
// towards it. Crushed, turned or shouldered aside: which, is unknown. All of it is given to the ice;
// what she gave herself nobody measured. Solved from the two forms; tests/fresh-berg.test.js watches it.
const GAVE = [[0, 0], [1, 1.5], [2, 3.1], [3, 4.8], [4, 6.6], [5, 8.1], [6, 9.3], [8, 11.6], [10, 14], [12, 16.6], [14, 19], [16, 20.8], [18, 21.9], [21, 22.6], [25, 23]];
const push = t => {
  if (t <= 0) return 0; const n = GAVE.length; if (t >= GAVE[n - 1][0]) return GAVE[n - 1][1];
  let i = 0; while (t > GAVE[i + 1][0]) i++;
  const rise = k => k < 0 || k > n - 2 ? 0 : (GAVE[k + 1][1] - GAVE[k][1]) / (GAVE[k + 1][0] - GAVE[k][0]), slope = k => { const a = rise(k - 1), b = rise(k); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const [a, p] = GAVE[i], [b, q] = GAVE[i + 1], h = b - a, k = (t - a) / h, k2 = k * k, k3 = k2 * k;
  return p * (2 * k3 - 3 * k2 + 1) + slope(i) * h * (k3 - 2 * k2 + k) + q * (3 * k2 - 2 * k3) + slope(i + 1) * h * (k3 - k2);
};

// Her way through the water, second by second, from the rudder.
const FROM = -120, STEP = 1 / 32, O = -FROM / STEP;
const helm = t => { if (t <= RUDDER[0][0]) return RUDDER[0][1]; for (let i = Math.max(1, Math.floor((t - RUDDER[0][0]) / .5) - 1); i < RUDDER.length; i++) if (t <= RUDDER[i][0]) { const [a, p] = RUDDER[i - 1], [b, q] = RUDDER[i]; return p + (q - p) * (t - a) / (b - a); } return 0; };
const ROWS = steer({rudder: helm, start: way(0, FROM).speed, from: FROM, to: LAST + 20, speed: t => way(0, t).speed, step: STEP}), LEAN = lean(ROWS), N = ROWS.length;
const left = i => { const t = FROM + i * STEP; return t <= HELM || t >= HOME ? 0 : ROWS[i].turned * (1 - ease(HOME - 20, HOME, t)); }; // what is left of the swing dies out by HOME
const read = (f, t) => { const v = clamp(0, N - 1.001, (t - FROM) / STEP), i = Math.floor(v), a = f(i); return a + (f(i + 1) - a) * (v - i); };
export const BLOW = {x: 258.5, y: -19.5}; // where the middle of the berg stands as she strikes: her wounds hold it there
export const TURNED = left(O);            // degrees to port at the blow

// Where the berg lies in the still water, and from there where it is from her.
const seen = (i, p) => { const s = ROWS[i], h = left(i) * D, a = p[0] - s.x, b = p[1] - s.y; return [MIDDLE + a * Math.cos(h) + b * Math.sin(h), b * Math.cos(h) - a * Math.sin(h)]; };
const LIES = (() => { const s = ROWS[O], h = TURNED * D, a = BLOW.x - MIDDLE, b = BLOW.y; return [s.x + a * Math.cos(h) - b * Math.sin(h), s.y + a * Math.sin(h) + b * Math.cos(h)]; })();
const X = new Float64Array(N), Y = new Float64Array(N); for (let i = 0; i < N; i++) [X[i], Y[i]] = seen(i, LIES); X[O] = BLOW.x; Y[O] = BLOW.y;

// Degrees she has turned to port of her course at `t` seconds after 23:40. Nothing before the
// order and nothing once she is back on it, to the last bit: every other hour keeps its stars.
export const turnedAt = t => t <= HELM || t >= HOME ? 0 : read(left, t);
// Degrees she leans from the turn alone, to be added to the list of level-log.mjs, with its sign:
// plus, her port side goes down; minus, her starboard side. First a little towards the turn, then away from it.
export const LEVEL = HOME + 40;
export const heelAt = t => t <= HELM || t >= LEVEL ? 0 : read(i => LEAN[i], t) * (1 - ease(HOME, LEVEL, t));
// Her track over the water, for drawings: metres along her first course, metres to port of it, degrees.
export const trackAt = t => ({x: read(i => ROWS[i].x, t) - ROWS[O].x, y: read(i => ROWS[i].y, t), turned: turnedAt(t), rate: read(i => ROWS[i].rate, t), slide: read(i => ROWS[i].slide, t), berg: [LIES[0] - ROWS[O].x, LIES[1]]});

// The blow comes under water, below the middle of the berg: its foot is pushed away and its
// head leans over towards her, comes back and goes on rocking slowly. Degrees, over to port.
export const ROCK = {most: 1.7, period: 19, dies: 26};
export const rocking = t => t <= 0 ? 0 : ROCK.most * Math.sin(2 * Math.PI * Math.min(t, 400) / ROCK.period) * Math.exp(-t / ROCK.dies) * ease(0, 2.5, t);
// The sea was like glass; what swell there was lifts it by a hand's breadth.
export const heaving = t => .05 * Math.sin(2 * Math.PI * t / 11.3) + .03 * Math.sin(2 * Math.PI * t / 7.1 + 1);

// Where it is: middle at the waterline in the ship's own metres, degrees turned as seen from above
// (it keeps its heading in the world, so it seems to turn as she does), lean, and lift.
export function bergAt(t) {
  return {x: read(i => X[i], t), y: read(i => Y[i], t) - push(t), turn: TURNED - turnedAt(t), lean: rocking(t), lift: heaving(t)};
}
export const inSight = t => t !== null && t >= FIRST && t <= LAST;
// A place on the berg (metres forward, to port and over the water, from its middle) as it stands at `t`.
export function placed(b, p, sea = 10.35) {
  const l = b.lean * D, y = p[1] * Math.cos(l) + p[2] * Math.sin(l), z = p[2] * Math.cos(l) - p[1] * Math.sin(l), a = b.turn * D, c = Math.cos(a), s = Math.sin(a);
  return [b.x + p[0] * c - y * s, b.y + p[0] * s + y * c, sea + b.lift + z];
}
