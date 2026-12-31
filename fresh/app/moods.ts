// The look of the 1997 film, by place and time of day. This is the one file that
// holds it: how warm and strong lamps are, what comes in from outside, the air,
// how the eye settles, and the grade. The numbers were found against the film
// itself: see crew/briefs/look.md and crew/look/.
//
// A mood changes the light a lamp gives, never where a lamp is, and never the
// colour of a thing. Without the grade nothing here is used.
import {LIFT_LOBBY} from '../ship/lobby.mjs';
import {HAZE} from '../ship/daylight.mjs';

export interface Mood {
  lamp: V;        // colour the baked lamp light is multiplied by
  glass: number;  // how bright the glass of a burning lamp stands: on film it is the brightest thing in the room
  day: V;         // the same for baked daylight and sun
  fill: number;   // least daylight, so that night outside has a soft light from above
  lit: number;    // strength of daylight
  sun: number;    // the sun itself against the light of the sky: high is hard light
  ray: V;         // colour of the sun itself, over that of the day
  sky: V;         // colour of sky and of what mirrors it, as a share of its daylight
  low: V; even: number; // the band of light above the horizon at evening, and how much of it there is
  stars: number; cloud: number;
  calm: number;   // 0 a breeze on the sea, 1 a sea like glass
  fire: number;   // how much more the light of open furnaces counts than that of lamps
  rim: number;    // how much more lamps glint on metal, gilt and polish
  smoke: number;  // how uneven the air is
  air: V;         // colour of the air where light meets it, as a share of the picture's own middle brightness
  thick: number;  // how much of it to a metre
  halo: number;   // light that lamps leave in the air
  beam: number;   // light that the sun leaves in the air
  far: number;    // haze outside, to a metre
  key: number; adapt: number; most: number; // how bright a picture settles, how far the eye makes up for dark, and its limit
  slope: number; pivot: number; white: number; black: number; // the curve
  dark: V; mid: V; light: V; // green to red, blue to yellow, roughly in units of Lab; and how much of its colour a tone keeps
  turn: number;   // degrees that strong colours turn, red to yellow above nought; whites and greys do not
  glow: number; red: number; // light spread by the lens, and the red ring film leaves round lamps
  edge: number; grain: number;
  deep: number;   // how far a dark tone that leans to blue keeps only the tint of its light: her black side. Post.wgsl, trueDark
}
type V = [number, number, number];
type Part = Partial<Mood>;
type Hour = 'day' | 'dusk' | 'night' | 'sinking';
interface Place { all: Part; day?: Part; dusk?: Part; night?: Part; sinking?: Part }

// What holds everywhere unless a place says otherwise. The colour of a place is
// in its light: `lamp` and `day` hold the camera's white balance, worked out by
// crew/look/balance.mjs so that a neutral card comes out as the whites of the
// film. The tints of the print stay close to nothing; with strong ones white is
// right and wood is mauve.
const PLAIN: Mood = {
  lamp: [.94, 1, .95], glass: 3, day: [1, 1, 1], fill: 0, lit: 1, sun: 1, ray: [1, 1, 1], sky: [1, 1, 1], low: [1, .5, .16], even: 0, stars: 0, cloud: 1,
  calm: 0, fire: 0, rim: .3, smoke: 0,
  air: [1, .86, .62], thick: .004, halo: .5, beam: 0, far: HAZE,
  // most: a room with a lamp of its own settles at .1 to 2.5, a hold without one at 8. With 24 the light
  // under a door in an unlit passage was glare (walk-2, note 184). 9 is also the limit without the film.
  key: .16, adapt: .72, most: 9, slope: 1.4, pivot: .4, white: .94, black: .012,
  dark: [0, 1, .85], mid: [-1, 1, .9], light: [-2, 1, .85], turn: 4, glow: .09, red: .05, edge: .22, grain: .011, deep: 0,
};

export const PLACES: Record<string, Place> = {
  // White paint by a high soft blue light, warm windows, a black sky with stars.
  outside: {
    all: {thick: 0, far: .0004},
    day: {deep: 1, day: [.59, .7, .82], lit: 1, sun: 5.6, ray: [1.12, 1, .8], sky: [1.3, 1.36, 1.3], far: .0005, key: .35, adapt: .8, slope: 2.35, pivot: .52, white: .98, mid: [0, 1, 1], light: [-2, 1, .9], dark: [-1, 0, .7], turn: 0, glow: .06},
    dusk: {deep: 1, day: [.64, .92, 1.09], sun: 2.6, ray: [1.7, 1, .42], sky: [1, 1.08, 1.12], low: [1.7, 1.06, .5], even: 1, cloud: .15, far: .0006, calm: .35, key: .9, slope: 1.65, pivot: .56, white: .97, mid: [0, 1, 1], light: [-1, 1, 1], turn: 0, glow: .1},
    night: {day: [.42, .82, 1.2], fill: .05, sun: .7, sky: [.012, .022, .045], stars: 1, cloud: 0, calm: .96, glass: 5, lamp: [1.05, 1.17, 1.28], key: .2, adapt: .5, most: 9, slope: 1.25, pivot: .3, dark: [-1, -2, .8], mid: [-4, -1, .8], light: [-3, 1, .85], turn: 0, glow: .1, red: .06},
  },
  // Honey oak, small near-white bowls, a pale dome; a little haze.
  stairs: {
    all: {lamp: [.84, 1, 1.4], glass: 12, rim: 2.2, thick: .004, key: .215, slope: 1.75, pivot: .43, white: .985, dark: [0, 0, .66], mid: [0, 1, .7], light: [0, 1, .8], turn: 16, glow: .11}, // 23 December: oak had the film's hue, but 37 of colour against its 32
    day: {day: [1.10, .92, .86]}, // by the ceiling round the dome: its warm glass and the oak add yellow and green to the sky's light
  },
  // Dark wood, pools of amber round shaded brackets.
  suite: {
    all: {lamp: [.91, 1.022, 1.218], glass: 9, rim: 1.6, thick: .004, halo: 1.2, key: .0986, slope: 2.1, pivot: .41, dark: [0, 1, .85], mid: [0, 1, .95], light: [0, 2, .95], glow: .14, red: .06, edge: .42}, // the owner's choice: midway between the film's dark and a room one can read
    day: {day: [1.17, .98, .68], sun: 1.8, beam: .005, halo: 1.1, key: .108, slope: 1.6, pivot: .4, edge: .34, mid: [2, 1, .85], light: [-1, 1, .85], dark: [2, 1, .85]}, // the film's middle tones lean to red (a 6), its whites to green; on our cream walls the dusk of a room went olive
  },
  // White boards and dark wood by one lamp: second class, officers and wherever
  // the crew slept. The film has no such room; it stands between the suites and
  // the white passages, with the deep darks of the period photographs.
  second: {
    all: {lamp: [.89, 1.01, 1.25], key: .19, slope: 1.7, pivot: .42, edge: .3},
    day: {day: [1.12, .99, .81], sun: 1.8, key: .23},
  },
  // Cream paint, brackets, soft: hardly any shadow.
  passage: {all: {lamp: [.76, 1.04, 1.26], thick: .006, key: .27, slope: 1.2, pivot: .42, dark: [0, 0, .7], mid: [-1, 1, .85], edge: .24}},
  saloon: {
    all: {lamp: [.9, 1.02, 1.14], thick: .006, halo: .8, key: .145, slope: 1.55, pivot: .4, dark: [0, 0, .8], mid: [0, 1, .9], light: [0, 1, .9], glow: .11},
    day: {day: [1.18, 1.01, .76], sun: 1.5, key: .15, slope: 1.6, dark: [0, 0, .75], mid: [-2, 1, .8], light: [-3, 1, .8]},
  },
  // Daylight in smoke: the distance is lifted and pale.
  verandah: {
    all: {lamp: [.88, 1.01, 1.22], thick: .01, key: .15},
    day: {day: [.92, .91, .83], sun: 2.2, air: [1, .98, .86], thick: .014, beam: .04, key: .25, slope: 1.6, pivot: .42, dark: [0, 1, .75], mid: [-1, 1, .8], light: [-1, 1, .75], glow: .17},
  },
  gym: {
    all: {lamp: [.97, .98, 1.13], key: .15},
    day: {day: [1.07, .985, .82] /* the light has come back off a room of wood: less warm than a card would ask */, sun: 2.2, thick: .007, beam: .034, key: .13, slope: 1.75, pivot: .42, dark: [0, 1, .8], mid: [0, 1, .85], light: [0, 1, .85], glow: .16},
  },
  // Mahogany and dark leather, lamps small and white.
  smoking: {all: {lamp: [.76, .971, 1.318], thick: .008, halo: 1, key: .148, slope: 2.15, pivot: .42, dark: [-1, 1, .72], mid: [-2, 1, .74], light: [-2, 1, .75], turn: 15, edge: .42}},
  // Yellow lamps in smoke and beer.
  third: {
    all: {lamp: [.96, 1.02, 1.03], air: [1, .76, .36], thick: .02, halo: 1.1, key: .105, slope: 1.55, pivot: .42, dark: [0, 1, .9], mid: [0, 1, 1], light: [1, 2, 1], glow: .14, red: .05},
    sinking: {lamp: [.8, 1, 1], air: [.7, .95, .8], mid: [-9, -5, .7], light: [-8, -4, .6]},
  },
  thirdCabin: {all: {lamp: [.81, 1.01, 1.45], key: .12, slope: 1.45, dark: [-1, 1, .75], mid: [-2, 1, .75], light: [-2, 1, .75]}},
  // White gloss paint, even and bright, a little green; bulbs in a row.
  crew: {
    all: {lamp: [.81, 1.01, 1.55], thick: .006, halo: .7, key: .235, slope: 1.1, pivot: .4, dark: [1, 2, .8], mid: [-1, 1, .8], light: [-2, 0, .8], black: .03, edge: .18},
    sinking: {lamp: [.68, 1, 1.12], air: [.6, .95, .85], mid: [-10, -7, .65], light: [-9, -7, .6], dark: [-4, -2, .7]},
  },
  // Fire. Everything else is black.
  boilers: {all: {lamp: [1.08, .88, .64], air: [1, .5, .13], thick: .02, halo: 3.6, fire: 1.4, rim: 2.8, smoke: .85, key: .3, adapt: .5, most: 14, slope: 2.15, pivot: .37, black: .004, turn: 3, dark: [-1, 1, .6], mid: [0, 1, .9], light: [3, 1, .9], glow: .17, red: .05, edge: .4, grain: .013}},
  // Steel, blue-green gaps, small warm bulbs.
  engines: {all: {lamp: [.84, 1, 1.43], air: [.7, .95, 1], thick: .006, halo: 1.3, key: .145, slope: 2.05, pivot: .36, dark: [-1, -2, .8], mid: [-4, -3, .72], light: [-5, -3, .75], turn: 0, glow: .13, red: .05, edge: .32}},
  bridge: {
    all: {key: .16},
    day: {day: [1.1, .99, .8], key: .24, slope: 1.5},
    night: {lamp: [.055, .1, .23], day: [.4, .8, 1.35], fill: .045, sky: [.015, .028, .055], stars: 1, cloud: 0, calm: .96, key: .17, adapt: .5, most: 9, slope: 1.2, pivot: .3, dark: [-1, -2, .8], mid: [-2, -4, .8], light: [-3, 1, .8], turn: 0, edge: .3},
  },
  hold: {all: {lamp: [.87, .99, 1.13], thick: .012, halo: 1, key: .14, slope: 1.5, pivot: .36, edge: .36}},
};

// A covered deck by day: the same air and paint as the open one, but half of what
// one sees lies in shade lit by the planks. With the steep curve of the open deck
// its white ceiling came out brown and the chairs black. In the film such places
// are bright and soft.
PLACES.promenade = {...PLACES.outside, day: {...PLACES.outside.day, sun: 3.4, key: .36, slope: 1.55, pivot: .46}};

export const moodNames = Object.keys(PLACES);
// The places of the list of props (crew/props/list.json) and the mood each has,
// so that a thing on the bench is seen in the light of the room it is for.
const STAND: Record<string, string> = {b58: 'suite', 'c-cabin': 'suite', room6: 'boilers', passage: 'crew', third: 'thirdCabin', crew: 'second', 'boat-deck': 'outside'};
export const moodNamed = (n: string) => STAND[n] ?? (PLACES[n] ? n : 'passage');
const KEYS = Object.keys(PLAIN) as (keyof Mood)[];
const flat = (m: Mood) => KEYS.flatMap(k => m[k] as number | V);
const open = (v: number[]) => { let i = 0; return Object.fromEntries(KEYS.map(k => [k, Array.isArray(PLAIN[k]) ? v.slice(i, i += 3) : v[i++]])) as unknown as Mood; };
const at = (p: Place, h: Hour) => flat({...PLAIN, ...p.all, ...(h === 'sinking' ? {...p.night, ...p.sinking} : p[h])});
const mix = (a: number[], b: number[], k: number) => k <= 0 ? a : k >= 1 ? b : a.map((v, i) => v + (b[i] - v) * k);
const step = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

// `day` is the page's daylight: 1 noon, .12 sunset, .004 night. `sunk`, 0 to 1:
// how far the night of the sinking has gone.
export function moodOf(name: string, day: number, sunk = 0): number[] {
  const p = PLACES[name] ?? PLACES.passage, hour = Math.log(Math.max(day, 1e-4)), dusk = Math.log(.12), noon = step(dusk, Math.log(.7), hour);
  // Where a place has no dusk of its own, evening is its night by degrees.
  const m = mix(at(p, p.dusk && hour > dusk ? 'dusk' : 'night'), hour > dusk ? at(p, 'day') : at(p, p.dusk ? 'dusk' : 'night'), hour > dusk ? noon : step(Math.log(.01), dusk, hour));
  return p.sinking ? mix(m, at(p, 'sinking'), sunk) : m;
}
export const moodFrom = open;

interface Room { id: string; d: string; purpose: string; lo: number[]; hi: number[]; ring: [number, number][] }
// Which mood a room has, from what it was used for.
const KINDS: [RegExp, string][] = [
  [/boiler-room|stokehold/, 'boilers'],
  [/engine-room|shaft|switchboard|turbine|machinery|power gen|condenser|watertight access|crew access/, 'engines'],
  [/wheelhouse|bridge|navigat|chart|lookout/, 'bridge'],
  [/open promenade|enclosed first-class promenade|covered third-class promenade|sheltered promenade/, 'promenade'],
  [/third-class stateroom/, 'thirdCabin'],
  [/third-class|3smoke|3general|3lobby/, 'third'],
  [/captain/, 'suite'], [/sleeping cabin|sleeping quarters|quarters|accommodation|stewardess’s cabin/, 'second'],
  [/lavatory|bathroom|water closet|washroom|crew|steward|pantry|galley|kitchen|scullery|quarters|accommodation|housekeeping|larder|bakery|firemen|staff/, 'crew'],
  [/second-class stateroom|convertible stateroom|class uncertain|officer’s sleeping|unnumbered stateroom|surgeon|medical|hospital|isolation/, 'second'],
  [/verandah/, 'verandah'], [/exercise|athletic/, 'gym'],
  [/smoking|cards/, 'smoking'],
  [/stateroom|sitting room|sleeping cabin|day room|private enclosed|wardrobe|pilot|wireless/, 'suite'],
  [/entrance hall|lift bank|stair|gangway entrance|vestibule/, 'stairs'],
  [/dining|reception|café|restaurant|library|reading|lounge/, 'saloon'],
  [/corridor|circulation|cabin access|passage|promenade access|lobby/, 'passage'],
  [/hold|cargo|store|storage|stowage|mail|baggage|luggage|bunker|ash |ventilation|tank|locker/, 'hold'],
];
// The purpose goes before the name: a bath beside the turbine casing is a bath.
export const kindOf = (r: {id: string; purpose: string; d?: string}) => { const say = (t: string) => KINDS.find(([k]) => k.test(t.toLowerCase()))?.[1]; return /-lounge$|a-reading$|-reception$/.test(r.id) ? 'saloon' : say(r.purpose) ?? say(r.id) ?? (/^[EFG]$/.test(r.d ?? '') ? 'crew' : 'passage'); };

// A draft of one maker has no list of rooms. Its mirrors have boxes with names
// (`maker-room`), and these serve instead.
export const boxRooms = (probes: Record<string, {lo: number[]; hi: number[]}>): Room[] => Object.entries(probes).map(([k, {lo, hi}]) => {
  const n = k.replace(/^(restaurant|dining|lounge|baths|second)-(?=.)/, ''), purpose = /cabin/.test(n) ? 'stateroom' : /gymnas/.test(n) ? 'exercise' : /smok/.test(n) ? 'smoking' : /palm/.test(n) ? 'verandah' : /pool|cooling|temperate|court/.test(n) ? 'bathroom' : /^passage/.test(k) ? 'crew' /* the working passage on E */ : /^second/.test(k) && !/^3|library|dining|galley|pantry/.test(n) ? 'second-class stateroom' : k.replace(/-/g, ' ');
  return {id: n, d: '', purpose, lo, hi, ring: [[lo[0], lo[1]], [hi[0], lo[1]], [hi[0], hi[1]], [lo[0], hi[1]]]};
});

const inRing = (ring: [number, number][], x: number, y: number) => { let q = false; for (let i = 0; i < ring.length; i++) { const p = ring[i], n = ring[(i + 1) % ring.length]; if ((p[1] > y) !== (n[1] > y) && x < p[0] + (n[0] - p[0]) * (y - p[1]) / (n[1] - p[1])) q = !q; } return q; };
// The mood of a point: of its room, else of the passages of that deck.
export function placeOf(p: readonly number[], rooms: Room[], aboard: boolean): string {
  // The smallest room wins: a porch before the hall it lies in.
  let best: Room | null = null, size = 1e9;
  for (const r of rooms) if (p[2] > r.lo[2] - .1 && p[2] < r.hi[2] + .4 && p[0] > r.lo[0] && p[0] < r.hi[0] && p[1] > r.lo[1] && p[1] < r.hi[1] && inRing(r.ring, p[0], p[1])) { const a = (r.hi[0] - r.lo[0]) * (r.hi[1] - r.lo[1]); if (a < size) { size = a; best = r; } }
  // The lobby before the lifts is no room of the plan, but it opens from the stair hall and has its floor and lamps.
  const lobby = (l: {hall: string; from: number; to: number; half: number}) => { const h = rooms.find(r => r.id === l.hall); return !!h && p[0] > l.from && p[0] < l.to && Math.abs(p[1]) < l.half && p[2] > h.lo[2] - .1 && p[2] < h.hi[2] + .4; };
  if (!best && Object.values(LIFT_LOBBY).some(lobby)) return 'stairs';
  return best ? kindOf(best) : !aboard ? 'outside' : p[2] < 9 ? p[0] < 100 ? 'engines' : 'hold' : p[2] < 17 ? 'crew' : 'passage';
}

// How near is near enough, for each number of a mood: colour shifts count in
// Lab, so a twentieth is nothing; the rest by the size the number usually has.
const NEAR = KEYS.flatMap(k => k === 'dark' || k === 'mid' || k === 'light' ? [.05, .05, .01] : [PLAIN[k]].flat().map(v => .01 * Math.max(Math.abs(v), k === 'far' || k === 'thick' ? 0 : k === 'turn' ? 5 : .05)));

// Walks from mood to mood. An eye takes about a second and a half to settle.
export class Moods {
  now: number[] | null = null; still = true; as = ''; // `as`: a place by name instead of where the eye is
  private was = [1e9, 0, 0]; private seen = new Map<string, string>(); private rooms: Room[]; private aboard: (p: readonly number[]) => boolean;
  private roofed: (p: readonly number[]) => boolean;
  constructor(rooms: Room[], aboard: (p: readonly number[]) => boolean, roofed: (p: readonly number[]) => boolean = () => false) { this.rooms = rooms; this.aboard = aboard; this.roofed = roofed; }
  place(p: readonly number[]) {
    if (this.as) return moodNamed(this.as);
    const k = p.map(v => v.toFixed(1)).join(); let n = this.seen.get(k);
    if (!n) { n = placeOf(p, this.rooms, this.aboard(p)); if (n === 'outside' && this.roofed(p)) n = 'promenade'; if (this.seen.size > 400) this.seen.clear(); this.seen.set(k, n); }
    return n;
  }
  // A staircase is one space over all its decks. It keeps its mood a storey
  // below and above its halls, where no room may be listed, and gives it up by
  // degrees of height, not at a line.
  well(p: readonly number[]) {
    if (this.as) return 0;
    this.stairs ??= this.rooms.filter(r => kindOf(r) === 'stairs' && (r.hi[0] - r.lo[0]) * (r.hi[1] - r.lo[1]) > 60);
    let gap = 1e9; for (const r of this.stairs) if (p[0] > r.lo[0] && p[0] < r.hi[0] && p[1] > r.lo[1] && p[1] < r.hi[1] && inRing(r.ring, p[0], p[1])) gap = Math.min(gap, Math.max(r.lo[2] - p[2], p[2] - r.hi[2], 0));
    return 1 - step(2.5, 4.7, gap);
  }
  private stairs?: Room[];
  at(p: readonly number[], day: number, sunk = 0) { const n = this.place(p), here = moodOf(n, day, sunk), w = n === 'stairs' ? 0 : this.well(p); return w ? mix(here, moodOf('stairs', day, sunk), w) : here; }
  // `dt` in seconds; none means at once.
  walk(p: readonly number[], day: number, sunk = 0, dt?: number): Mood {
    const jumped = Math.hypot(p[0] - this.was[0], p[1] - this.was[1], p[2] - this.was[2]) > 6; this.was = [...p];
    const want = this.at(p, day, sunk);
    this.now = !this.now || dt === undefined || jumped ? want : mix(this.now, want, 1 - Math.exp(-dt / .55));
    // Settled when no eye could tell: then it stands on the mark.
    this.still = this.now.every((v, i) => Math.abs(v - want[i]) < NEAR[i] + .008 * Math.abs(want[i])); if (this.still) this.now = want;
    return open(this.now);
  }
}
