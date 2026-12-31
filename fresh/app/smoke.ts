// What the smoke and the steam do, as numbers: how much leaves each mouth, how it rises,
// bends and widens, and when that night it began and ended. No drawing here: plume.ts.
//
// Everything is a function of the time given. A parcel of gas that left at a time stays in
// the still air where the ship left it (way.ts: the wind is her own) and rises by the laws
// of plume rise: G. A. Briggs, Plume Rise (US Atomic Energy Commission, 1969) and Plume rise
// predictions (1975), for gas bent over by a wind; Morton, Taylor and Turner (1956) for
// gas that goes straight up. Nothing is carried over from one picture to the next.
import {way, KNOT} from './way.ts';
import {LEAN, PLACES, RIMS, WHISTLES, type SteamPlace} from './steam-places.ts';

type V3 = [number, number, number];
const G = 9.81, {PI} = Math, clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = (a: number, b: number, v: number) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const least = (a: number, b: number) => a <= 0 || b <= 0 ? 0 : 1 / Math.cbrt(1 / (a * a * a) + 1 / (b * b * b)); // the smaller of two, without a kink
const root4 = (v: number) => Math.sqrt(Math.sqrt(v)); // powers written as roots: this runs a thousand times a picture
const along = (list: [number, number][], t: number) => { if (t <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) if (t < list[i][0]) { const [a, p] = list[i - 1], [b, q] = list[i]; return p + (q - p) * (t - a) / (b - a); } return list.at(-1)![1]; };
const chance = (a: number, b = 0) => { let h = Math.imul(Math.floor(a) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.floor(b) + 77, 0xc2b2ae35); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };

// --- what she burns ---------------------------------------------------------------
// 620 long tons a day at 22.25 knots. 24 boilers lit and five out, those of room 1
// (Barrett, British inquiry 2205; US day 18). Rooms 6 and 5 smoke through funnel 1, 4 and 3
// through funnel 2, 2 and 1 through funnel 3. A pound of coal under natural draught takes
// about 20 of air; the gas leaves some 300 degrees warm (Seaton, 1907, gives 500 to 600 F).
export const COAL = 620 * 1016 / 86400, GAS = 21, WARM = 573; // kg/s, kg of gas to one of coal, kelvin
export const FIRES: Record<number, {rooms: number[]; boilers: number}> = {1: {rooms: [6, 5], boilers: 9}, 2: {rooms: [4, 3], boilers: 10}, 3: {rooms: [2], boilers: 5}};
const MOUTH = PI * 6.15 / 2 * 4.4 / 2; // the smoke pipe within the funnel: Shipbuilder 1911, Fig. 44; briefs/funnels.md, 5
// Soot by weight of coal, in the mean, and what a gram of it hides, m2. The share is set by
// eye against the photographs of April 1912 (found/smoke-steam, and Stuart's): a haze in steady
// steaming, a third to a half opaque over the rim after firing, a veil at two funnel heights.
// The third smokes more for its coal than the others: heaviest of all off Queenstown (photograph 55).
export const SOOT = .003, HIDES = 5000, SMOKY: Record<number, number> = {1: 1, 2: 1, 3: 2.2}; // HIDES: m2/kg

export interface Air { warm: number; wet: number; still: number /* rise of its potential warmth with height, K/m */; stir: number /* m/s its own eddies move, in the mean */ }
export const DAY: Air = {warm: 283, wet: .75, still: .004, stir: .65}, NIGHT: Air = {warm: 272.5, wet: .8, still: .02, stir: .04}; // 14 April: 43 F at 7.30, 31 F by ten and less later; flat calm and clear
const ROOMS: Record<string, Air> = {engines: {warm: 306, wet: .5, still: 0, stir: 0}, stoke: {warm: 303, wet: .85, still: 0, stir: 0}};
// How far the open air's own eddies have carried a parcel, in the mean: G. I. Taylor (1921), with
// eddies that last 80 s. A trail far aft is wide by this, not by its own rise.
const strayed = (age: number, air: Air) => air.stir * age / Math.sqrt(1 + age / 160);
const dense = (T: number) => 353 / T; // kg/m3

// How far the fires of a funnel burn, 0 to 1, at a moment of the night: the dampers shut as
// she struck (Barrett 1860 to 1867); room 6 left within the first quarter of an hour, room 5
// drawn 20 to 45 minutes after (2005 to 2038); room 4 partly drawn, water in it from 90
// minutes on (Cavell 4252 to 4294); room 2 kept steam for the dynamos until the lights failed.
const NIGHT_FIRES: Record<number, [number, number][]> = {
  1: [[0, 1], [8, .9], [120, .34], [600, .26], [900, .18], [1200, .17], [2700, 0]],
  2: [[0, 1], [8, .9], [120, .34], [900, .28], [3000, .22], [4200, .12], [5400, .08], [6600, 0]],
  3: [[0, 1], [8, .9], [120, .38], [900, .33], [6000, .28], [7800, .18], [9000, .05], [9400, 0]],
};
export const fires = (n: number, night: number | null, day = 1) => night === null ? day : along(NIGHT_FIRES[n], night);
// Darker puffs. Furnaces were fired by a bell, Kilroy's stoking indicator, which showed one
// number at a time to a whole stokehold: so in each room a sixth of the fires had fresh coal
// together, every minute and a half, and smoked for some twenty seconds after. The boilers are
// fired from both ends, so each room has two stokeholds, half a turn out of step.
const EVERY = 95;
export function firing(n: number, t: number) {
  const {rooms} = FIRES[n]; let q = .5;
  for (const room of rooms) for (const end of [0, .5]) { const o = room * .37 + end, id = room + end * 40, k0 = Math.floor(t / EVERY + o); for (let k = k0 - 2; k <= k0; k++) { const from = (k - o + .3 * chance(k, id)) * EVERY, a = t - from; if (a > 0) q += (1 - Math.exp(-a / 3)) * Math.exp(-a / 20) * (.4 + 1.4 * chance(k, id + 50)) * 2.6 / rooms.length / 2; } }
  return q;
}

// --- how gas rises ------------------------------------------------------------------
// F and M: flux of buoyancy, m4/s3, and of momentum, m4/s2, both over pi, as Briggs has them.
export interface Gas { F: number; M: number; w: number /* m/s at the mouth */; r: number /* radius of the mouth */; light: number /* its weight over that of the air */ }
export const gasOf = (kg: number, T: number, area: number, air: Air, light = air.warm / T): Gas => { const V = kg / (dense(air.warm) * light), w = V / area; return {F: G * V / PI * (1 - light), M: light * w * V / PI, w, r: Math.sqrt(area / PI), light}; };
export const funnelGas = (n: number, share = 1, air = DAY): Gas => gasOf(Math.max(share, .02) * COAL * FIRES[n].boilers / 24 * GAS, air.warm + (WARM - air.warm) * Math.max(.25, share) ** .4, MOUTH, air);

const WIDE = .144, JET = .15; // how fast a plume going up widens (6/5 of .12), and a jet
const CALM = (4 / 3) ** .75 * (3 / (4 * WIDE * WIDE)) ** .25; // Morton, Taylor and Turner: height = CALM F^1/4 t^3/4
// Metres risen a time after leaving, in a wind of U: [by its own speed, by its lightness].
export function risen(g: Gas, age: number, U: number, air: Air): [number, number] {
  if (age <= 0) return [g.w * age, 0]; const t = age, u = Math.max(U, .05);
  const bj = 1 / 3 + u / Math.max(g.w, .1), jet = least(g.w * t, least(Math.sqrt(2 * Math.sqrt(g.M) * t / JET), Math.cbrt(3 * g.M * t / (bj * bj * u))));
  let up = least(CALM * root4(g.F * t * t * t), Math.cbrt(3 * g.F * t * t / (2 * .36 * u)));
  up = least(up, .5 * G * (1 - g.light) / g.light * t * t); // it has to gather speed first: the laws above begin with no end of it
  // Air that is warmer above holds it down in the end: Briggs, 2.6 (F / U s)^1/3, and 5 F^1/4 s^-3/8 in a calm.
  if (air.still > 0) { const s = G / air.warm * air.still, top = least(2.6 * Math.cbrt(g.F / (u * s)), 5 * root4(g.F / (s * Math.sqrt(s)))); up = least(up, top * (1 + .06 * Math.log1p(t / 120))); }
  return [jet, up];
}
// Half its width there. A plume bent over widens by .6 of its rise, one going up by a sixth.
export function width(g: Gas, age: number, U: number, air: Air, speed: number, [a, b] = risen(g, age, U, air)) {
  const rise = Math.cbrt(a * a * a + b * b * b), t = Math.max(age, 0), calm = rise ? CALM * root4(g.F * t * t * t) + Math.sqrt(2 * Math.sqrt(g.M) * t / JET) : 0;
  const bent = rise ? soft(.25, .8, 1 - rise / Math.max(calm, 1e-6)) : 0, own = g.r * Math.sqrt(clamp(g.w / Math.max(speed, .05), .15, 1.6));
  return Math.hypot(own, (.17 + .43 * bent) * rise, 1.5 * strayed(t, air));
}

// How many kilograms of air a kilogram of steam must have met before the last drop is gone.
const holds = (T: number) => { const c = T - 273.15, e = 611.2 * Math.exp(17.62 * c / (243.12 + c)); return .622 * e / (101325 - e); };
const known = new Map<Air, number>();
export function gone(air: Air) { const had = known.get(air); if (had) return had; const S = dried(air); known.set(air, S); return S; }
function dried(air: Air) { let S = 8; while (S < 1e5) { const T = air.warm + 1.9 * (373 - air.warm) / (1.005 * S), have = air.wet * holds(air.warm) + 1 / S; if (T < 372 && have < holds(T)) break; S *= 1.02; } return S; }
export const DROPS = 300; // m2 hidden by a kilogram of drops 5 micrometres in radius: 3 / (2 rho r)

// --- her way through the air ----------------------------------------------------------
// `calm` counts the seconds in which she hardly moved: along with `run` it gives each
// parcel a place of its own that never changes, and the billows are drawn from that.
const STILL = (() => { const out = [0]; for (let t = 1; t <= 1200; t++) out.push(out[t - 1] + 1 - soft(1.5, 7, way(0, t - .5).knots)); return out; })();
export interface Clock { t: number; night: boolean; ordered: number }
const HALT = way(1200, 1200).run; // from then on she lies still
export function parcel(c: Clock, at: number) {
  if (c.night && at >= 1200) return {run: HALT, U: 0, calm: STILL[1200] + at - 1200};
  const w = way(at, c.night ? at : null, c.ordered);
  return {run: w.run, U: w.speed, calm: !c.night ? at * (1 - soft(1.5, 7, c.ordered)) : at <= 0 ? 0 : at >= 1200 ? STILL[1200] + at - 1200 : STILL[Math.floor(at)] + (at % 1) * (STILL[Math.floor(at) + 1] - STILL[Math.floor(at)])};
}

// --- the sources ------------------------------------------------------------------------
export const KNOTS = 40, HISTORY = 256;
export interface Source {
  id: string; kind: 0 /* smoke */ | 1 /* steam */; inside: boolean; at: V3; dir: V3; life: number; air: Air; colour: V3;
  hides: number;             // m2 a second at full flow
  kg: number;                // of steam a second at full flow
  gas: (flow: number) => Gas;
  flow: (t: number) => number;  // slow: what the rise hangs on
  puff: (t: number) => number;  // quick: what the thickness hangs on, in shares of full flow
  far: number; // metres it may reach
  steady: boolean; // its flow and her way never change: the line stays the same
}
// Coal smoke is grey with a little brown in it (the 1997 film, 0:33:02 to 0:33:40, has it nearly
// black); what looks warm is sunlight coming through.
const BROWN: V3 = [.215, .205, .205], PALE: V3 = [.62, .63, .64], WHITE: V3 = [.88, .88, .88];

export function smokes(c: Clock, strength = 1): Source[] {
  const air = c.night ? NIGHT : DAY, night = (t: number) => c.night ? t : null, by = c.night ? 1 : clamp(.32 + .68 * (c.ordered / 22.25) ** 3);
  const out: Source[] = [1, 2, 3].map(n => ({id: 'funnel-' + n, kind: 0, inside: false, at: RIMS[n], dir: LEAN, life: c.night ? 1000 : 2000 /* 23 km, lost in the haze */, air, colour: BROWN, kg: 0, hides: COAL * FIRES[n].boilers / 24 * SOOT * SMOKY[n] * HIDES * strength, far: 24000, steady: false,
    gas: f => funnelGas(n, f, air), flow: t => fires(n, night(t), by), puff: t => fires(n, night(t), by) * firing(n, t)}));
  // The fourth took no smoke of the boilers (British report: a ventilator; the galley funnels
  // were led up it). Warm air of the turbine and engine casings, and the galley chimney, whose
  // fires burn a hundredth of hers and burn it cleaner: no photograph shows smoke over it. A shimmer of haze: never more.
  const galley = (t: number) => !c.night ? 1 : t < 0 ? .5 : along([[0, .5], [3600, .3], [7200, 0]], t);
  out.push({id: 'funnel-4', kind: 0, inside: false, at: RIMS[4], dir: LEAN, life: 45, air, colour: PALE, kg: 0, hides: .003 * COAL * SOOT * HIDES * strength, far: 520, steady: !c.night, gas: () => gasOf(45, 308, 27, air), flow: () => 1, puff: galley});
  return out;
}
// Breaths of a leak: open and shut softly, each a little longer or stronger than the last.
export function breath(beat: [number, number] | undefined, t: number, seed: number) {
  if (!beat) return .85 + .3 * chance(Math.floor(t * 2), seed); const [T, on] = beat, k = Math.floor(t / T + chance(seed)), a = t / T + chance(seed) - k, long = on * (.7 + .5 * chance(k, seed));
  return soft(0, .12, a) * (1 - soft(long * .7, Math.min(.98, long), a)) * (.55 + .7 * chance(k, seed + 9));
}
const lives = new Map<string, number>(); // found once for each place and speed of hers
const seedOf =(id: string) => [...id].reduce((h, x) => h * 31 + x.charCodeAt(0) | 0, 7) & 65535;
export function steamOf(p: SteamPlace, c: Clock, open?: (t: number) => number): Source {
  const air = p.air !== 'sea' ? ROOMS[p.air] : c.night ? NIGHT : DAY, area = PI * p.bore ** 2 / 4, seed = seedOf(p.id), broad = p.bore > 1;
  const flow = open ?? ((t: number) => c.night ? along(p.night, t) : p.day), gas = (f: number) => gasOf(Math.max(f, .03) * p.rate, broad ? air.warm + 30 : 373, area, air, broad ? .93 : dense(373) * .62 / dense(air.warm));
  // As long as drops are left at full flow, and a little over.
  const U = p.inside ? 0 : parcel(c, c.t).U, key = [p.id, p.rate, p.bore, air.warm, U].join(); let life = lives.get(key) ?? 0;
  if (!life) { const g = gas(1), S = gone(air); for (life = .5; life < 160; life *= 1.12) { const v = Math.max(speedOf(g, life, U, air), .05), R = width(g, life, U, air, v); if (dense(air.warm) * PI * R * R * v > 1.9 * S * p.rate) break; } if (lives.size > 400) lives.clear(); lives.set(key, life); }
  return {id: p.id, kind: 1, inside: p.inside, at: p.at, dir: unit(p.dir), life: broad ? Math.min(life, 14) : life, air, colour: WHITE, kg: p.rate, hides: p.rate * DROPS * (broad ? .12 : 1) /* off hot water most is vapour still, and its drops are few and big; by eye */, gas, flow, puff: open ?? (t => flow(t) * (p.beat ? breath(p.beat, t, seed) : 1)), far: 400, steady: !c.night && !open};
}
const speedOf = (g: Gas, age: number, U: number, air: Air) => { const e = Math.max(.01, age * .02), h = (a: number) => { const [p, q] = risen(g, a, U, air); return Math.cbrt(p ** 3 + q ** 3); }; return Math.hypot(U, (h(age + e) - h(age)) / e); };

// Everything that may be seen at a time. `whistle`: [second it is blown, for how long], on the same clock.
export function sources(c: Clock, eye: V3, o: {strength?: number; whistle?: [number, number][]; inside?: boolean} = {}): Source[] {
  const out: Source[] = [], near = (p: V3) => Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]);
  // By twos the open air has eight at the most, and so has a room: what lies outside is not seen from within.
  if (!o.inside) {
    out.push(...smokes(c, o.strength)); const steam = PLACES.filter(p => !p.inside && Math.max(...(c.night ? [0, .3, .6, 1].map(k => along(p.night, c.t - 12 * k)) : [p.day])) > .001).map(p => steamOf(p, c));
    for (const p of WHISTLES) { const blown = (o.whistle ?? []).filter(([at, long]) => c.t > at && c.t < at + long + 25); if (blown.length) steam.unshift(steamOf(p, c, t => Math.max(0, ...blown.map(([at, long]) => soft(at, at + .25, t) * (1 - soft(at + long, at + long + .3, t)))))); }
    out.push(...steam.slice(0, 8 - out.length));
  } else {
    const list = PLACES.filter(p => p.inside && near(p.at) < REACH && (!c.night ? p.day : Math.max(along(p.night, c.t), along(p.night, c.t - 6))) > .001).sort((a, b) => near(a.at) - near(b.at)).slice(0, 9), last = list.length > 8 ? near(list[8].at) : REACH;
    for (const p of list.slice(0, 8)) { const s = steamOf(p, c); s.hides *= 1 - soft(last - 4, last, near(p.at)); out.push(s); } // the one that gives way is gone before another takes its place
  }
  return out.filter(s => c.t <= 1e9 && (s.kind === 1 || s.id === 'funnel-4' || [0, .1, .3, .6, 1].some(k => s.puff(c.t - k * s.life) > .001)));
}
const REACH = 34;

export interface Knot { age: number; left: number; at: V3; to: V3; R: number; thick: number /* share hidden to a metre at full flow */; run: number; calm: number; speed: number }
// The line the gas of a source lies along now, youngest first. The first knot is still in the pipe.
export function line(s: Source, c: Clock, up: V3): Knot[] {
  const now = parcel(c, c.t), back = unit([-1 + up[0] * up[0], up[0] * up[1], up[0] * up[2]]); // aft, along the sea
  let flow = NaN, gas = s.gas(1); // most sources keep one flow all along: work it out once
  const place = (age: number) => {
    const at = c.t - age, p = parcel(c, at), U = s.inside ? 0 : p.U, f = s.flow(at); if (f !== flow) { flow = f; gas = s.gas(f); }
    const g = gas, r = risen(g, age, U, s.air), [jet, light] = r, sum = jet + light, k = sum > 0 ? Math.cbrt(jet * jet * jet + light * light * light) / sum : 1, a = jet * k, b = light * k;
    const slip = .32, aft = s.inside || age <= 0 ? 0 : now.run - p.run - U * slip * (1 - Math.exp(-age / slip)); // it takes a third of a second to go with the wind
    // Eddies larger than the trail carry it aside as a whole: each piece of air its own way, the same for all funnels.
    const far = s.kind || s.inside || age <= 0 ? 0 : strayed(age, s.air), w = far * (Math.sin(at / 67 + 1.3) * .7 + Math.sin(at / 29.3) * .3), h = far * .25 * Math.sin(at / 41 + .6);
    return {p, U, g, r, at: [s.at[0] + s.dir[0] * a + up[0] * b + back[0] * aft, s.at[1] + s.dir[1] * a + up[1] * b + back[1] * aft + w, s.at[2] + s.dir[2] * a + up[2] * b + back[2] * aft + h] as V3};
  };
  const mouth = s.gas(1), within = -Math.min(.6, 1.5 * mouth.r / mouth.w);
  return Array.from({length: KNOTS}, (_, i) => {
    const age = i ? s.life * ((i - 1) / (KNOTS - 2)) ** 2.6 : within, e =Math.max(.01, age * .01), a = place(age), b = place(age + e), d: V3 = [b.at[0] - a.at[0], b.at[1] - a.at[1], b.at[2] - a.at[2]], long = Math.sqrt(dot(d, d)), speed = Math.max(.03, long / e);
    const R = age <= 0 ? a.g.r : width(a.g, age, a.U, s.air, speed, a.r);
    return {age, left: c.t - age, at: a.at, to: long > 1e-7 ? unit(d) : s.dir, R, thick: s.hides / (PI * R * R * speed), run: a.p.run, calm: s.inside ? c.t - age : a.p.calm, speed};
  });
}
export const sideOf = (s: Source): V3 => { const q = cross(s.dir, [0, 0, 1]); return !s.inside || Math.hypot(...q) < .3 ? [0, 1, 0] : unit(q); };
