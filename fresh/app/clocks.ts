// Every clock shows the time of the second that is shown: by day, in the evening, and through the
// night until the water or the end of its current stops it. What time that is, and which clock shows
// which, stands in ship/ships-time.mjs; this only turns the hands. Hooked into works.ts, whose rows
// carry them, so a clock costs a write each time its hands move and nothing between.
// The lamp and switch of the charging panel in the wireless room go by the same time.
import type {Works} from './works';
import type {Vec3} from '../../src/engine/math';
// @ts-ignore: plain JavaScript, shared with the build and the tests
import {CLOCKS, CHARGING, shipsTime, turnsOf, shows} from '../ship/ships-time.mjs';

type Machine = Works['list'][number];
interface One { m: Machine; clock: any; options: Record<string, number | string>; at: Vec3; wet: number; key: number }
const LOOKS = 15; // from nearer than this somebody may see a hand move, so the page draws again
// `prop/marconi-clock@hour=4.87!form=...`: the name of the object and what it was asked for.
export function named(kind: string): {name: string; options: Record<string, number | string>} {
  const [, name = '', said = ''] = /^prop\/([\w-]+)(?:@([^!]*))?/.exec(kind) ?? [], options: Record<string, number | string> = {};
  for (const p of said ? said.split(',') : []) { const [k, v] = p.split('='); options[k] = k === 'time' && name.startsWith('clock-') ? v : Number.isFinite(+v) ? +v : v; }
  return {name, options};
}

export class Clocks {
  list: One[] = []; private panels: {m: Machine; on?: boolean}[] = []; private mine = new Set<Machine>(); private when: number | null = null; private asked = false; private works: Works;
  // What the page shows: its daylight (main.ts hands it over), and the hour, if a view has its own.
  day: () => number = () => 1; hour: number | null = null;

  constructor(works: Works, spots: Float32Array) {
    this.works = works;
    for (const m of works.list) {
      const {name, options} = named(m.kind), clock = CLOCKS[name], panel = name === 'marconi-charging-panel' && m.W.names.includes('glow'); if (!clock && !panel) continue;
      m.runs = true; m.night = []; this.mine.add(m); // nobody turns it by hand, and no list of the night drives it
      if (panel) { this.panels.push({m}); continue; }
      const o = m.n * 20, [x, y, z] = m.W.parts.minute.at, c = Math.cos(spots[o + 3]), k = Math.sin(spots[o + 3]), X = x * spots[o + 4], Y = y * spots[o + 5];
      this.list.push({m, clock, options, at: [spots[o] + X * c - Y * k, spots[o + 1] + X * k + Y * c, spots[o + 2] + z * spots[o + 6]], wet: Infinity, key: NaN});
    }
  }
  has(m: Machine) { return this.mine.has(m); }
  // The hour they all go by, in seconds of the ship's day. Whatever else says the time in the page asks
  // here: until 26 December the helm had 12.00 written into it, while they stood at 10.53. `day`: at
  // another daylight than what is shown.
  private went = 0;
  now(day = this.day()): number { return shipsTime(this.when, day, this.went, this.hour); }

  // All of them as they stand at a time. `went`: seconds they have gone since the view was opened.
  // True if a hand moved that somebody at `eye` may see.
  at(time: number | null, went: number, eye?: Vec3): boolean {
    const day = this.day(), s = shipsTime(time, day, went, this.hour); let on = false;
    for (const c of this.list) { const v = turnsOf(c.clock, s, c.options, time === null ? Infinity : c.wet); if (v === c.key) continue; c.key = v; this.works.put(c.m, c.m.W.at(v)); if (eye && Math.hypot(c.at[0] - eye[0], c.at[1] - eye[1], c.at[2] - eye[2]) < LOOKS) on = true; }
    for (const p of this.panels) { const lit = CHARGING(time, day); if (lit === p.on) continue; p.on = lit; this.works.put(p.m, p.m.W.at(lit ? p.m.W.drives.main.from : 0), undefined, lit ? undefined : ['glow']); on = true; }
    return on;
  }
  // The sea reaches a clock once, and when is asked once.
  night(time: number | null, wet: (p: Vec3, after: number) => number, clock: number) {
    if (time !== null && !this.asked) { this.asked = true; for (const c of this.list) c.wet = wet(c.at, 0); }
    this.when = time; this.went = clock; this.at(time, time === null ? clock : 0);
  }
  step(clock: number, eye: Vec3) { this.went = clock; return this.at(this.when, this.when === null ? clock : 0, eye); }
  // After a finished picture of another moment: back to what the page shows.
  again(clock: number) { for (const c of this.list) c.key = NaN; for (const p of this.panels) p.on = undefined; this.at(this.when, this.when === null ? clock : 0); }
  // What each shows now, for whoever checks: hours, 0 to 12.
  read() { return this.list.map(c => ({kind: c.m.kind, at: c.at, shows: shows(c.clock, c.key, c.options) as number, wet: c.wet})); }
}
