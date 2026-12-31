// Every gauge and counter of the engine and boiler rooms shows what the engines are doing at the
// second that is shown, by day and in the night: ship/engine-state.mjs says what that is, this only
// turns the hands and drums. Hooked into works.ts beside the clocks, whose rows carry them. A gauge
// that nobody is near costs nothing until he comes.
import type {Works} from './works';
import type {Vec3} from '../../src/engine/math';
// @ts-ignore: plain JavaScript, shared with the build and the tests
import {reads, count, drums} from '../ship/engine-state.mjs';
// @ts-ignore: the same
import {BLOW, shipsTime} from '../ship/ships-time.mjs';

type Machine = Works['list'][number];
interface One { m: Machine; gauge?: {of: string; lo: number; hi: number; sweep: number}; counter?: {of: string}; phase: number; key: number }
const LOOKS = 14; // from farther than this nobody sees a hand tremble

export class Gauges {
  list: One[] = []; private mine = new Map<Machine, One>(); private works: Works; private when: number | null = null;
  constructor(works: Works) {
    this.works = works;
    for (const m of works.list) {
      const {gauge, counter} = m.W.spec; if (!gauge && !counter) continue; m.runs = true; m.night = []; // nobody turns it by hand
      const one = {m, gauge, counter, phase: Math.abs(Math.sin(m.at[0] * 12.9898 + m.at[1] * 78.233 + m.at[2] * 37.719) * 43758.5453) % 1, key: NaN}; this.list.push(one); this.mine.set(m, one);
    }
  }
  has(m: Machine) { return this.mine.has(m); }
  // One of them at a moment. True if it moved.
  private set(g: One, night: number | null, clock: number): boolean {
    const {m} = g, W = m.W;
    if (g.gauge) { const {of, lo, hi, sweep} = g.gauge, v = Math.max(0, Math.min(1, (reads(of, {night, clock, phase: g.phase}) - lo) / (hi - lo))) * sweep; if (Math.abs(v - g.key) < .02) return false; g.key = v; this.works.put(m, W.at(v)); return true; }
    const c = this.works.clocks, n = count(g.counter!.of, {night, clock, ago: BLOW - shipsTime(null, c.day(), 0, c.hour)}); if (n === g.key) return false; g.key = n;
    let v = W.at(14 * Math.sin(2 * Math.PI * n)); drums(n).forEach((d: number, i: number) => { v = W.at(d / 10, {drive: 'drum' + i, start: v}); }); this.works.put(m, v); return true;
  }
  night(time: number | null, clock: number) { this.when = time; for (const g of this.list) this.set(g, time, clock); }
  step(clock: number, eye: Vec3): boolean {
    let on = false; for (const g of this.list) { const a = g.m.at; if (Math.hypot(a[0] - eye[0], a[1] - eye[1], a[2] - eye[2]) < LOOKS && this.set(g, this.when, clock)) on = true; } return on;
  }
  // For a finished picture of another moment, and back to what the page shows.
  hold(m: Machine, time: number | null) { this.set(this.mine.get(m)!, time, 0); }
  again(clock: number) { for (const g of this.list) { g.key = NaN; this.set(g, this.when, clock); } }
}
