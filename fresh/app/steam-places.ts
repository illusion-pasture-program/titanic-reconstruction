// Where steam comes out, how much of it and when: the one list. Change it here.
// How a jet moves, how far it is seen and how it looks is worked out in smoke.ts.
//
//   at, dir   metres, ship coordinates (x forward of the after perpendicular, y to port, z over the keel)
//   bore      metres across the hole; `rate` kilograms of steam a second; its speed follows from both
//   air       what it blows into: sea air by day or night, the engine room, a stokehold
//   day       share of `rate` with the engines running by day, 0 to 1
//   night     [seconds after 23:40, share], straight between; before the first the first, after the last the last
//   beat      [seconds between two breaths, share of the time it is open]; without it steam comes evenly
type V3 = [number, number, number];
export interface SteamPlace { id: string; inside: boolean; at: V3; dir: V3; bore: number; rate: number; air: 'sea' | 'engines' | 'stoke'; day: number; night: [number, number][]; beat?: [number, number]; status: string; source: string }

// The middle of the rim of each funnel: props/_funnel.mjs, held to it by a test.
export const RIMS: Record<number, V3> = {1: [181.6891, 0, 48.80], 2: [145.7843, 0, 49.22], 3: [109.7227, 0, 49.35], 4: [74.2143, 0, 49.05]};
const L = Math.hypot(1, 1 / 6), C = 1 / L, S = 1 / 6 / L; export const LEAN: V3 = [-S, 0, C]; // up along a funnel, raked 1 in 6
export const onFunnel = (n: number, x: number, y: number, z: number): V3 => { const r = RIMS[n]; return [r[0] + x * C - z * S, y, r[2] + x * S + z * C]; };
// Heads of the pipes: 2.7 m under the rim, .43 m off the shell, one before and one behind (props/funnel-gear.mjs).
const pipe = (n: number, side: 1 | -1): V3 => onFunnel(n, side * (3.734 + .43), 0, -2.68);
const bell = (n: number): V3 => onFunnel(n, 3.734 + .95, 0, -5.70 + 1.25);

// --- the open air -------------------------------------------------------------
// The roar. It began as the engines stopped (Chambers, US day 13; Boxhall, British inquiry
// 15576, heard it within ten minutes), through "one single steam pipe" of the forward funnel
// (Chambers; Beesley: "a large steam pipe reaching high up one of the funnels"; Bride:
// "directly over our cabin", which is the after pipe), for three quarters of an hour
// (Pitman, US day 4); the captain had it abated after the first calls for help, 00:15 to
// 00:27 (Bride, US day 14); at boat 8, about 01:00, one still could not hear (Jones), later it
// had quieted down (Buley, both US day 7).
//
// Which pipe is inferred. The wireless cabin lies at x 170 to 173, abaft funnel 1, so Bride's
// "directly over our cabin" fits its after pipe best. Chambers' "starboard side" stays
// unexplained: both pipes of that funnel stand on the middle line.
//
// How bright it stood that night; no moon. All inferred, a factor of two or three either way.
//  Starlight alone. A clear moonless sky: some 2.5e-4 cd/m2 (21.6 mag/arcsec2). The side of a
//   dense white column faces half of that sky and a black sea, and throws back .8 to .9: 1.1e-4
//   cd/m2, .45 of the sky behind. So by the stars alone it would stand DARKER than the sky.
//  Her own lamps. Open to the sky are the domes of the stairs, the lights at the funnels and the
//   lamps on the walls of the boat deck. By power / d2 x 7.85 cd (ship/daylight.mjs), bare and
//   nothing lost in glass or shades: .30 lux 21 m over the pipe, .07 lux at 71 m. That is .08 and
//   .02 cd/m2: 300 and 70 times the sky. If a tenth of it got up there, still 30 and 7 times.
//  The film. As shown on the screen by night 1500: from 140, -60, 34 the lit side of the foot some
//   40 times the sky, 25 m over the pipe 20 times, 35 m over it 3 times, the shaded side 2 to 3 times.
//   From 200 m at sea the foot 10 times; from 35 m over the pipe up it is about as dark as the sky and known
//   by the stars it hides. That lies above what the stars alone give and below what her lamps by this
//   sum could give: the film's choice, not a finding. No witness says how it looked.
export const ROAR: [number, number][] = [[78, 0], [110, .55], [300, 1], [2700, 1], [3000, .55], [3900, .4], [4500, .12], [4800, 0]];
// The other two funnels had safety valves of their own. Nobody speaks of them: a feather only, inferred.
const FEATHER: [number, number][] = [[84, 0], [130, 1], [420, .8], [900, 0]];
const LEAK = 'The 1997 film, 0:33:02 to 0:33:12: wisps at the heads of the pipes of funnels 1 to 4 at sea';
export const DECK: SteamPlace[] = [
  {id: 'roar', inside: false, at: pipe(1, -1), dir: LEAN, bore: .32, rate: 3.5, air: 'sea', day: 0, night: ROAR, status: 'inferred', source: 'Place and time: testimony, above. The rate is inferred: a tenth of what her boilers made at speed'},
  {id: 'feather-2', inside: false, at: pipe(2, -1), dir: LEAN, bore: .32, rate: .8, air: 'sea', day: 0, night: FEATHER, status: 'inferred', source: 'Safety valves of boiler rooms 3 and 4'},
  {id: 'feather-3', inside: false, at: pipe(3, -1), dir: LEAN, bore: .32, rate: .6, air: 'sea', day: 0, night: FEATHER, status: 'inferred', source: 'Safety valves of boiler room 2'},
  // At sea: auxiliary steam and drains blowing through the same pipes.
  {id: 'wisp-1', inside: false, at: pipe(1, -1), dir: LEAN, bore: .32, rate: .035, air: 'sea', day: 1, night: [[0, 1], [60, 1], [78, 0]], beat: [3.1, .5], status: 'film', source: LEAK},
  {id: 'wisp-2', inside: false, at: pipe(2, -1), dir: LEAN, bore: .32, rate: .05, air: 'sea', day: 1, night: [[0, 1], [70, 1], [84, 0]], beat: [4.3, .55], status: 'film', source: LEAK},
  {id: 'wisp-3', inside: false, at: pipe(3, -1), dir: LEAN, bore: .32, rate: .03, air: 'sea', day: 1, night: [[0, 1], [70, 1], [84, 0], [900, 0], [1200, .8], [7800, .6], [9000, 0]], beat: [3.7, .5], status: 'film', source: LEAK},
  {id: 'wisp-4', inside: false, at: pipe(4, -1), dir: LEAN, bore: .32, rate: .025, air: 'sea', day: 1, night: [[0, 1], [5400, .5], [9000, 0]], beat: [5.2, .45], status: 'film', source: LEAK + '. Funnel 4: exhaust of the galleys and the ice engines'},
];
// The whistles stand on funnels 1 and 2 (#133). Blown when asked: Plume.whistle.
export const WHISTLES: SteamPlace[] = [1, 2].map(n => ({id: 'whistle-' + n, inside: false, at: bell(n), dir: LEAN, bore: .20, rate: 1.3, air: 'sea', day: 0, night: [[0, 0]], status: 'inferred', source: 'Bells of 9, 15 and 12 inches; the rate is inferred from their slits'}));

// --- the engine room ----------------------------------------------------------
// Only what holds steam leaks it, where ship/engine/*.mjs, ship/networks.mjs and the stands of
// machinery/pump have it; tests/fresh-plume.test.js holds the list to them. The drains have no
// open end: they are closed pipes from a cock under each cylinder down through the plates to
// the hotwell pipe, so one can leak only at its cock. Four "drains" once stood at the foot of
// the columns, x 90.90 and 96.35, z 3.62: beside the shaft, where nothing has steam. A relief
// valve does not blow in steady running. That each leaks a little is the film's, 0:30:10 to 0:30:50, and so is
// how much: knee to head high, gone within a second or two. Until the engines stop, and
// those of pumps and dynamos until steam failed about 02:10.
const FILM = 'The 1997 film, 0:30:10 to 0:30:50', RUN: [number, number][] = [[0, 1], [78, 1], [100, .35], [900, .35], [3600, .1], [6000, 0]], PUMPS: [number, number][] = [[0, 1], [7200, .9], [9000, .3], [9400, 0]];
export const LEAKS = 2; // all leaks of the engine room at once, for the hand of who films
const er = (id: string, at: V3, dir: V3, rate: number, night: [number, number][], beat?: [number, number], bore = .012): SteamPlace => ({id, inside: true, at, dir, bore, rate: rate * LEAKS, air: 'engines', day: 1, night, beat, status: 'film', source: FILM});
// Port, and the starboard one in its mirror.
const both = (id: string, [x, y, z]: V3, [a, b, c]: V3, rate: number, night: [number, number][], beat: [number, number]) => [er(id + '-p', [x, y, z], [a, b, c], rate, night, beat), er(id + '-s', [x, -y, z], [a, -b, c], rate, night, beat)];
export const ENGINES: SteamPlace[] = [
  // Piston rods, one breath to each turn of the crank: 75 a minute, .8 s. On the inboard side of the rod.
  ...both('gland-lp-aft', [84.09, 4.95, 9.49], [0, -.5, -.85], .004, RUN, [.8, .5]), ...both('gland-ip', [88.80, 4.90, 9.49], [-.4, -.5, -.75], .005, RUN, [.8, .5]),
  ...both('gland-hp', [94.90, 4.83, 9.49], [.3, -.5, -.8], .007, RUN, [.8, .55]), ...both('gland-lp-fore', [99.62, 4.77, 9.49], [0, -.5, -.85], .004, RUN, [.8, .5]),
  // Spindle of the high-pressure valve, and the cocks where the drains of two cylinders begin.
  ...both('spindle-hp', [92.67, 4.92, 9.65], [-.2, -.7, -.7], .004, RUN, [.8, .5]),
  ...both('drain-hp', [95.74, 5.13, 9.87], [.3, -.9, -.3], .003, RUN, [6.5, .7]), ...both('drain-ip', [87.89, 5.22, 9.87], [-.3, -.9, -.3], .003, RUN, [7.3, .65]),
  // The reversing engine could leak too, at the gland of its steam cylinder, 94.19, 2.05, 6.40. Not yet:
  // the ship as built on 24 December has it otherwise than engine/valves.mjs, and it would hang in the air.
  // Rods of the hotwell and feed pumps, where they come out of the steam cylinder.
  ...both('pump-1', [93.22, 11.94, 5.09], [0, -.9, -.4], .005, PUMPS, [2.4, .55]), ...both('pump-2', [97.77, 12.11, 5.09], [0, -.9, -.4], .005, PUMPS, [2.9, .55]), ...both('pump-3', [99.67, 12.19, 5.09], [0, -.9, -.4], .004, PUMPS, [2.1, .55]),
];
// --- the stokeholds -------------------------------------------------------------
// Water on hot plates and in furnaces. Room 6: fires drawn from two minutes on, water at the
// bars after about five. Room 5: "all the water which had been thrown on the furnaces when they
// were pulled out was making the stokehold thick with steam" (Barrett, 2038 and before), 20 to
// 45 minutes after. Room 4: water through the plates, 90 to 102 minutes. The width and the
// strength are inferred.
const st = (id: string, at: V3, bore: number, rate: number, night: [number, number][], source: string): SteamPlace => ({id, inside: true, at, dir: [0, 0, 1], bore, rate: rate * .08, air: 'stoke', day: 0, night, status: 'inferred', source});
export const STOKEHOLDS: SteamPlace[] = [
  st('room-6-port', [195.4, 3.4, 3.0], 1.6, .10, [[90, 0], [240, .7], [420, 1], [900, .5], [1300, 0]], 'British inquiry 668e to 680, Beauchamp'), st('room-6-starboard', [195.4, -3.4, 3.0], 1.6, .12, [[60, 0], [200, .8], [420, 1], [900, .5], [1300, 0]], 'British inquiry 668e to 680, Beauchamp'),
  st('room-5-port', [177.6, 3.2, 3.0], 1.6, .10, [[1200, 0], [1500, 1], [2400, 1], [2800, .3], [3600, 0]], 'British inquiry, Barrett, before 2036'), st('room-5-starboard', [177.6, -3.2, 3.0], 1.6, .10, [[1260, 0], [1600, 1], [2400, 1], [2800, .3], [3600, 0]], 'British inquiry, Barrett, before 2036'),
  st('room-4-port', [159.8, 3.2, 3.0], 1.4, .05, [[5400, 0], [5900, .8], [6300, .5], [6900, 0]], 'British inquiry 4248 to 4294, Cavell'), st('room-4-starboard', [159.8, -3.2, 3.0], 1.4, .05, [[5400, 0], [5700, .8], [6300, .5], [6900, 0]], 'British inquiry 4248 to 4294, Cavell'),
];
// The wisps of the film at the pipe heads. No photograph of her at sea shows one, so they are left out: 1 brings them back.
export const WISPS: number = 0;
export const PLACES: SteamPlace[] = [...DECK.filter(p => WISPS || !p.id.startsWith('wisp')), ...ENGINES, ...STOKEHOLDS];
