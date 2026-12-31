// Things with moving parts that work: davits, watertight doors, engines. How
// their parts hang together is said once, in ship/works.mjs, and read here as
// it was checked on the bench.
//
// What the card needs lies behind the rows of the doors (doors.ts), three rows
// a part: where it stands, seen from where it was drawn. The fourth number in
// the row of a thing set down names the first of them. 0: it stands as drawn,
// and costs nothing.
//
// The boats leave the ship (ship/launch.mjs). A boat with all that belongs to it
// is moved as a whole: every part of it has the boat's own place before its own.
// What is not there at a moment, such as the open boat by day, has empty rows.
import type {Package, Stand} from './renderer';
import type {Vec3} from '../../src/engine/math';
import {meets, type Doors} from './doors.ts';
import {Clocks} from './clocks.ts';
import {Gauges} from './gauges.ts';
// @ts-ignore: plain JavaScript, shared with the build
import {works, after, undo} from '../ship/works.mjs';
// @ts-ignore: the same
import {launch, fallTo, draught} from '../ship/launch.mjs';

export interface Doing { t: number; drive?: string; to?: number; water?: Vec3; launch?: Sent }
type State = Record<string, number>;
interface Place { X: number[]; Y: number[]; Z: number[]; o: number[] }
// What a thing is in the launch: `what` of it, and of which boat, or boats.
interface Sent { what: 'day' | 'night' | 'number' | 'fall' | 'coil' | 'davit'; id?: number | string; end?: number; trim?: number; a?: number | null; b?: number | null; berth?: any }
interface Machine { n: number; kind: string; name: string; W: any; row: number; v: State; away: boolean; at: Vec3; night: Doing[]; drive: string; value: number; start: State; falling: number; sent?: Sent; home: State; whole?: Place; gone?: string[] | true; key?: number; back?: Place; way?: Way; runs: boolean; ran?: string; size: number; first: number /* of the stand it belongs to */ }
// The doorway of a door the page opens for a walker: its two edges, where its foot is.
interface Way { a: number[]; b: number[]; z: number; open: boolean }
interface Pose { level: number; trim: number; list: number }
// Water gauges (#2121): how near one is looked after, and what change is worth a
// write. The boilers of room 1 have one end and are 3.58 m long, not 6.10.
interface Glass { m: Machine; dx: number; dy: number }
const LOOKS = 15, SEEN = .002, SINGLE = {to: 110, less: (6.096 - 3.581) / 2};
const REACH = 3.2, LAID = ['led', 'stow'], CALM = 1; // seconds from one look at a boat to the next, while nobody works at her

export class Works {
  list: Machine[] = []; private doors: Doors; private T: number; private byN = new Map<number, Machine>(); private engines: Machine[] = []; private going = new Set<Machine>(); private asked = false;
  private held = false; private clock = 0; private ways: Machine[] = []; private swinging = false;
  wrote = 0; // rows written in the last step, for the bench
  stale = false; busy = false; // the shadows are of another moment; something moves that will stop
  // Where the sea stands at a time: the flood's poseAt. Without it no boat leaves.
  sea: ((t: number) => Pose) | null = null;
  private sent: Machine[] = []; private boats: any = null; private berths: any[] = []; private out: {stand: Stand; lo: Vec3; hi: Vec3; mine: Machine[]}[] = []; private night_ = false;

  constructor(pack: Package, spots: ArrayBuffer, doors: Doors) {
    this.doors = doors; this.T = doors.table[1]; const s = new Float32Array(spots), P = pack as any, read = new Map<unknown, any>(), night = new Map<number, Doing[]>(P.worked ?? []); let row = doors.table.length / 4;
    for (const g of pack.stands) {
      const part = P.kinds.parts[pack.kinds.list[g.kind].part], spec = part?.works; if (!spec) continue;
      const key = JSON.stringify(spec), W = read.get(key) ?? works(spec), mine: Machine[] = []; read.set(key, W);
      for (let n = g.first; n < g.first + g.count; n++) {
        const o = n * 20, did = night.get(n) ?? [], sent = did[0]?.launch, m: Machine = {n, first: g.first, kind: g.kind, name: part.name, W, row, v: W.rest, away: false, at: [s[o], s[o + 1], s[o + 2] + (part.sweep?.hi[2] ?? 1) * .4], night: sent ? [] : did, drive: 'main', value: W.drives.main.rest, start: W.rest, falling: 0, sent, home: W.rest, runs: !sent && (!!W.drives.main.runs || W.logged), size: part.sweep ? Math.hypot(...part.sweep.hi.map((v: number, i: number) => v - part.sweep.lo[i])) / 2 : 1};
        if (part.opens) {
          const c = Math.cos(s[o + 3]), k = Math.sin(s[o + 3]), [a, b] = part.opens.map((p: Vec3) => [s[o] + p[0] * s[o + 4] * c - p[1] * s[o + 5] * k, s[o + 1] + p[0] * s[o + 4] * k + p[1] * s[o + 5] * c]);
          m.way = {a, b, z: s[o + 2] + part.opens[0][2] * s[o + 6], open: false}; this.ways.push(m);
        }
        this.list.push(m); this.byN.set(n, m); row += W.names.length * 3; if (m.runs) this.engines.push(m);
        if (W.drives.level && W.drives.list && W.drives.trim) { // the glass, seen from the middle of its boiler, in the ship's axes: the maker says how far, for a boiler with two ends
          const far = (k: string) => W.spec.links.find((l: any) => l.name === k).radius, c = Math.cos(s[o + 3]), k = Math.sin(s[o + 3]), out = far('trim') - (s[o] < SINGLE.to ? SINGLE.less : 0), side = far('list') * (g.kind.includes('side=right') ? 1 : -1);
          this.glasses.push({m, dx: out * c - side * k, dy: out * k + side * c});
        }
        if (sent) { const c = Math.cos(s[o + 3]), k = Math.sin(s[o + 3]); m.back = undo({X: [c, k, 0], Y: [-k, c, 0], Z: [0, 0, 1], o: [s[o], s[o + 1], s[o + 2]]}); this.sent.push(m); mine.push(m); if (sent.berth) this.berths.push(sent.berth); }
      }
      if (mine.length && mine[0].sent!.what !== 'davit') this.out.push({stand: g, lo: [...g.lo] as Vec3, hi: [...g.hi] as Vec3, mine});
    }
    if (this.berths.length) { this.seaRow = row; row += this.berths.length * 2; }
    if (this.list.length) { const t = new Float32Array(row * 4); t.set(doors.table); doors.table = t; }
    for (const m of this.sent) { m.home = this.homeOf(m); this.day(m); } this.stale = false;
    this.clocks = new Clocks(this, s); this.engines = this.engines.filter(m => !this.clocks.has(m)); // they go by the hour, clocks.ts
    this.gauges = new Gauges(this); // they show what the engines do, gauges.ts
  }
  clocks: Clocks; gauges: Gauges;

  rows(n: number) { const m = this.byN.get(n); return m?.away ? {t: this.doors.table, row: m.row, gives: !!m.way && !this.locked(m)} : null; }
  // A door whose key or bolt somebody turned.
  private locked(m: Machine) { return Object.keys(m.W.drives).some(k => k !== 'main' && Math.abs(m.W.stands(k, m.v) - m.W.drives[k].rest) > 1e-6); }
  // For what is left out of a picture: false if it is not there at all, and where
  // it is if it has left the place it was set down in.
  where(n: number): number[] | false | null { const m = this.byN.get(n); return !m?.sent ? null : m.gone === true ? false : m.whole ? m.whole.o : null; }

  // Where every part of one of them stands. `whole`: all of it has gone there, in the
  // ship's axes; `gone`: parts that are not there, or true, nothing is.
  put(m: Machine, v: State, whole?: Place, gone?: string[] | true) {
    if ((v !== m.v || gone !== m.gone) && !m.runs) this.stale = true;
    m.v = v; m.whole = whole; m.gone = gone; const W = m.W, t = this.doors.table, was = m.away; m.away = !!whole || !!gone || W.names.some((k: string) => Math.abs(v[k]) > 1e-9);
    if (m.away) {
      const pose = gone === true ? null : W.pose(v), T = (m.sent?.trim ?? 0) * Math.PI / 180, c = Math.cos(T), s = Math.sin(T);
      // Drawn with her bow up by her trim, so that is taken out before her place is put in.
      const base = whole ? after(m.back, after(whole, undo({X: [c, 0, s], Y: [0, 1, 0], Z: [-s, 0, c], o: [0, 0, 0]}))) : null;
      W.names.forEach((k: string, j: number) => {
        const none = !pose || gone && (gone as string[]).includes(k), {X, Y, Z, o} = none ? NONE : base ? after(base, pose[k]) : pose[k], r = m.row + j * 3;
        for (let i = 0; i < 3; i++) { const q = (r + i) * 4; if (t[q] === Math.fround(X[i]) && t[q + 1] === Math.fround(Y[i]) && t[q + 2] === Math.fround(Z[i]) && t[q + 3] === Math.fround(o[i])) continue; t[q] = X[i]; t[q + 1] = Y[i]; t[q + 2] = Z[i]; t[q + 3] = o[i]; this.doors.changed.add(r + i); this.wrote++; }
      });
    }
    if (was !== m.away) { t[(this.T + m.n) * 4 + 3] = m.away ? m.row : 0; this.doors.changed.add(this.T + m.n); }
  }

  // --- by hand ---------------------------------------------------------------
  // The one that somebody standing here and looking that way could reach. What the
  // night has in its hands is left to it.
  near(eye: Vec3, dir: Vec3): Machine | null {
    let best: Machine | null = null, most = .55;
    for (const m of this.list) { if (m.sent && (this.night_ || m.gone)) continue; const d = [m.at[0] - eye[0], m.at[1] - eye[1]], l = Math.hypot(...d); if (l > REACH || Math.abs(m.at[2] - eye[2]) > 3 || m.runs) continue; const c = (d[0] * dir[0] + d[1] * dir[1]) / (l * Math.hypot(dir[0], dir[1]) || 1) + (l < 1 ? .5 : 0); if (c > most) { most = c; best = m; } }
    return best;
  }
  private take(m: Machine, drive: string) { m.drive = drive; m.start = m.v; m.value = m.W.stands(drive, m.v); }
  // Turns it on, or back, for so many seconds of work.
  turn(m: Machine, secs: number) {
    // A handle that is stowed is shipped first: only then does anything turn.
    const ship = m.W.drives.ship; if (ship && m.drive !== 'ship' && m.v.ship < 1) {
      const first = Math.min(1, m.v.ship + Math.abs(secs) / ship.secs), to = m.drive; this.put(m, m.W.at(first, {drive: 'ship', start: m.v})); this.take(m, to); return;
    }
    const D = m.W.drives[m.drive]; if (m.falling || D.law) return; const lo = Math.min(D.from, D.to), hi = Math.max(D.from, D.to), way = Math.sign(D.to - D.from), full = D.secs || 10;
    m.value = Math.max(lo, Math.min(hi, m.value + way * secs * (hi - lo) / full)); this.put(m, m.W.at(m.value, {drive: m.drive, start: m.start}));
  }
  mains = () => true; // is there current? The page asks its lamps (main.ts)
  // Throws it over to its next drive. One that goes by itself begins at once.
  next(m: Machine): string {
    if (m.falling) return this.says(m); const names = Object.keys(m.W.drives).filter(k => !m.W.drives[k].after || m.W.drives[k].after === m.drive), k = names[(names.indexOf(m.drive) + 1) % names.length];
    if (m.W.drives[k].mains && !this.mains()) return `${m.name}: it stands still, the current has failed`;
    this.take(m, k); if (m.W.drives[k].law) { m.falling = 1e-6; this.going.add(m); } return this.says(m);
  }
  says(m: Machine) { const D = m.W.drives[m.drive], u = D.unit === 'metres' ? 'm' : D.unit; if (D.law && D.by) return `${m.name}: ${D.by}`; /* it goes by itself: its measure at the start says nothing */ return `${m.name}: ${D.part} ${m.value.toFixed(D.unit === 'metres' ? 2 : 1)} ${u}${D.by ? ', ' + D.by : ''}`; }

  // Doors that work, for whoever walks at them: the knob turns, the leaf goes to the
  // side it is hung for, and shuts after. One locked by hand stays shut. While it
  // is off its latch it gives way, as the plain leaves do (solid.ts).
  pass(dt: number, feet: Vec3, going: [number, number]): boolean {
    this.swinging = false; if (this.held) return false; const [X, Y, Z] = feet, l = Math.hypot(...going) || 1;
    for (const m of this.ways) {
      const w = m.way!, near = Math.abs(w.z - Z) < 1.3 && Math.abs(w.a[0] - X) < 4 && Math.abs(w.a[1] - Y) < 4; if (!near && !w.open && !m.away || this.locked(m)) continue;
      if (near) {
        const {gap, wanted} = meets(w.a, w.b, X, Y, going[0] / l, going[1] / l);
        if (wanted) w.open = true; else if (w.open && gap > 1.5 + Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) / 2) w.open = false; else if (!w.open && gap < 1.5) continue; // in somebody's hand
      } else w.open = false;
      const D = m.W.drives.main, is = m.W.stands('main', m.v), to = w.open ? D.to : D.from, step = Math.abs(D.to - D.from) / D.secs * dt * (w.open ? 2.6 : 1.4); if (Math.abs(to - is) < 1e-6) continue;
      m.drive = 'main'; m.start = m.W.rest; m.value = is + Math.sign(to - is) * Math.min(step, Math.abs(to - is)); this.put(m, m.W.at(m.value, {drive: 'main', start: m.start})); this.swinging = true;
    }
    return this.swinging;
  }

  // --- the boats -------------------------------------------------------------------
  // `ship`: how far the handle of the crank is shipped, 0 stowed as at sea.
  private arms(m: Machine, a: number | null, b: number | null, ship = 0): State {
    const W = m.W, D = W.drives, hold = (v: State): State => { if (!D.ship) return v; const s = W.at(ship, {drive: 'ship'}); return {...v, ship: s.ship, off: s.off, handle: s.handle, 'chain-turn': s['chain-turn']}; };
    let v = a !== null ? W.at(a) : W.rest; if (!D.b) return hold(v);
    if (b !== null && Math.abs(b - D.b.rest) > 1e-6) v = W.at(b, {drive: 'b', start: W.at(D.throw.to, {drive: 'throw', start: v})}); return hold(v);
  }
  private berth(id: number | string | null | undefined) { return id === null || id === undefined ? null : this.berths.find(b => b.id === id) ?? null; }
  // By day: the arms of the cutters are out, their falls draw in to the hooks.
  private homeOf(m: Machine): State {
    const s = m.sent!; if (s.what === 'davit') { const h = (id?: number | null) => this.berth(id)?.ends[0].home ?? null; return this.arms(m, h(s.a), h(s.b)); }
    const b = this.berth(s.id); if (s.what !== 'fall' || b?.kind !== 'cutter') return m.W.rest;
    const L = launch(this.berths, () => ({level: 10.35, trim: 0, list: 0})), q = L.of(b.id).home(); return this.fallen(m, b, s.end!, b.ends[0].home, q[s.end!]);
  }
  private fallen(m: Machine, b: any, end: number, crank: number, d: number[]): State {
    const W = m.W, e = b.ends[end], to = fallTo(d, e.turn), v = W.at(crank), low = to.long - (e.eye[2] - e.ring[2] - v.rise);
    return W.at(low, {drive: 'lower', start: W.at(to.trim, {drive: 'trim', start: W.at(to.list, {drive: 'list', start: v})})});
  }
  private day(m: Machine) { const w = m.sent!.what; m.key = undefined; this.put(m, m.home, undefined, w === 'night' || w === 'coil' ? true : undefined); }

  // All of them as they are at a time. Each boat is looked at again when somebody
  // works at her or she is rowed, else once a second, each in her turn.
  private sail(time: number | null) {
    this.night_ = time !== null && !!this.sea; if (!this.sent.length) return; if (!this.night_) this.shape = '';
    if (!this.night_) { for (const m of this.sent) if (m.key !== undefined) this.day(m); this.boxes(); this.mirrored(null, new Map()); return; }
    const L = this.boats ??= launch(this.berths, this.sea), t = time!, seen = new Map<unknown, any>(); let any = false;
    const look = (id: number | string) => { if (!seen.has(id)) { const b = L.of(id), k = L.ids.indexOf(String(id)) / 20, q = t < b.first ? 0 : b.busy(t) ? t : Math.max(0, Math.floor(t / CALM + k) - k) * CALM; const old = this.last.get(id); const now = old?.q === q ? old : {q, get s() { const s = L.boat(id, q); Object.defineProperty(this, 's', {value: s}); return s; }, b}; seen.set(id, now); this.last.set(id, now); } return seen.get(id); };
    for (const m of this.sent) {
      const S = m.sent!;
      if (S.what === 'davit') { const ids = [S.a, S.b].filter(i => i !== null && this.berth(i)) as number[], key = Math.max(...ids.map(i => L.of(i).turning(t) ? t : Math.floor(t / CALM) * CALM)); if (key === m.key) continue; m.key = key; const h = (id?: number | null) => this.berth(id) ? L.crank(id, key) : null; this.put(m, this.arms(m, h(S.a), h(S.b), Math.max(...ids.map(i => L.of(i).shipped(key))))); continue; }
      const {q, b} = look(S.id!), key = q; if (key === m.key) continue; m.key = key; any = true; const s = look(S.id!).s, small = this.berth(S.id).kind === 'cutter', rows = s.phase === 'away' && t > b.gone + 5, there = s.phase === 'rest' && S.what !== 'night' ? undefined : s.M;
      if (S.what === 'fall' || S.what === 'coil') { const v = s.falls ? this.fallen(m, this.berth(S.id), S.end!, s.crank, s.falls[S.end!]) : m.home; this.put(m, v, undefined, s.stripped ? S.what === 'coil' ? undefined : LAID : S.what === 'coil' ? true : undefined); }
      else if (S.what === 'number') this.put(m, m.W.rest, there);
      else {
        const first = small ? !rows : s.covered; // which of the two stands here now
        if ((S.what === 'day') !== first) { this.put(m, m.W.rest, undefined, true); continue; }
        let v = m.W.rest; const D = m.W.drives, oars = m.W.names.filter((k: string) => k.startsWith('oar-'));
        if (s.raised !== undefined && D.sling) { // a collapsible: her sides as far up as they are, the slings up only at the hooks; oars on the seats or out, none in A and B
          v = m.W.at(s.raised, {start: v}); v = m.W.at(D.sling.from + (D.sling.to - D.sling.from) * s.slung, {drive: 'sling', start: v}); if (rows && s.raised) v = m.W.at(s.stroke % 1, {drive: 'row', start: v});
          const hide = [...(rows && s.raised ? [] : oars), ...(rows || !s.raised && s.phase !== 'rest' ? ['stowed'] : []), ...(s.phase === 'rest' ? [] : ['chocks'])].filter(k => m.W.names.includes(k)); this.put(m, v, there, hide.length ? hide : undefined); continue;
        }
        if (D.row) { if (s.phase === 'away') v = m.W.at(Math.min(D.main.to, (t - b.gone) / D.main.secs * D.main.to)); if (rows) v = m.W.at(s.stroke % 1, {drive: 'row', start: v}); } // the lever is thrown and both hooks open; a stroke for each length she goes
        this.put(m, v, there, rows || !oars.length ? undefined : oars);
      }
    }
    if (any) { this.boxes(); for (const b of this.berths) look(b.id); this.mirrored(L, seen); }
    // For the picture of her side that the sea mirrors: another one when boats or arms stand otherwise.
    if (any) this.shape = L.ids.map((i: string) => { const b = L.of(i); return t < b.first ? 0 : t > b.gone + 60 ? 9 : b.busy(t) ? 1 + Math.floor(t / 10) : 1; }).join();
  }
  private last = new Map<number | string, any>(); // each boat as she was last looked at
  shape = ''; // of what hangs along her sides
  // The boats that float, for the sea to mirror (scene.wgsl, boatIn): two rows each,
  // the middle of her at the water and half her length; the way of her bow, half her
  // beam and how high she stands. Row 0 of the table says where they begin, and how many.
  private seaRow = 0;
  private mirrored(L: any, seen: Map<unknown, any>) {
    if (!this.seaRow) return; let n = 0; if (L) for (const b of this.berths) {
      const l = L.of(b.id), k = seen.get(b.id); if (!k || k.q < l.touch) continue; const {M} = k.s, low = draught(b), [beam, depth, keel] = b.size, up = Math.sign(M.Z[2]), f = up < 0 ? keel + depth - low : low, h = Math.hypot(M.X[0], M.X[1]);
      this.row(this.seaRow + n * 2, [M.o[0] + M.Z[0] * f, M.o[1] + M.Z[1] * f, M.o[2] + M.Z[2] * f, b.kind === 'cutter' ? 3.84 : b.kind === 'lifeboat' ? 4.57 : 4.27]); this.row(this.seaRow + n * 2 + 1, [M.X[0] / h, M.X[1] / h, beam / 2, depth + keel - low]); n++;
    }
    const t = this.doors.table; this.row(0, [t[0], t[1], this.seaRow, n]);
  }
  private row(r: number, v: number[]) { const t = this.doors.table; if (v.every((x, i) => t[r * 4 + i] === Math.fround(x))) return; t.set(v, r * 4); this.doors.changed.add(r); this.wrote++; }

  // The boxes by which the page leaves things out of a picture go with them.
  private boxes() {
    for (const {stand, lo, hi, mine} of this.out) { const a = [...lo], b = [...hi]; for (const m of mine) if (m.whole) for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], m.whole.o[i] - 5); b[i] = Math.max(b[i], m.whole.o[i] + 5); } Object.assign(stand, {lo: a, hi: b}); }
  }

  // --- by the clock --------------------------------------------------------------
  // Things done that night. Where water does it, the moment is found once, from
  // the water itself. `null`: it is not that night.
  night(time: number | null, wet: (p: Vec3, after: number) => number) {
    if (!this.asked && time !== null) { this.asked = true; for (const m of this.list) { let last = 0; m.night = m.night.map(e => { const t = e.water ? wet(e.water, last) : e.t; last = t; return {...e, t}; }).filter(e => Number.isFinite(e.t)); } }
    for (const m of this.list) if (m.night.length) { m.falling = 0; this.going.delete(m); this.put(m, time === null ? m.W.rest : m.W.night(m.night, time)); }
    for (const m of this.sent) { m.falling = 0; this.going.delete(m); } this.sail(time);
    // The engines, with their shafts and screws, by the log of that night: worked out from
    // the time alone, so they stand right in a film taken picture by picture too.
    this.when = time; for (const m of this.engines) this.run(m); if (time === null) for (const g of this.glasses) this.glass(g, null);
    this.clocks.night(time, wet, this.clock); this.gauges.night(time, this.clock);
  }

  // --- the water in the boilers ----------------------------------------------------
  // It lies flat while the ship leans, so the glass at the end that goes down stands
  // higher. What somebody does to the cocks stays as it is.
  private glasses: Glass[] = []; private when: number | null = null;
  private glass({m, dx, dy}: Glass, P: Pose | null, least = 0): boolean {
    const D = m.W.drives.level, to = P ? Math.max(D.from, Math.min(D.to, P.trim * dx + P.list * dy)) : 0, off = Math.abs(to - m.W.stands('level', m.v)); if (off < 1e-9 || off < least || this.going.has(m)) return false;
    const stale = this.stale, set = (start: State) => m.W.at(to, {drive: 'level', start}); m.start = set(m.start); this.put(m, set(m.v)); this.stale = stale /* no shadow tells it */; return true;
  }
  private leans(time: number | null) { return time !== null && this.sea ? this.sea(time) : null; }

  // An engine where its clock has it, or its log in the night. True if it went on.
  private run(m: Machine): boolean { const k = m.W.mark(this.clock, this.when); if (k === m.ran) return false; m.ran = k; this.put(m, m.W.turned(this.clock, this.when)); return true; }
  // What the renderer is about to draw for the eye: the engines among it are set to this
  // moment, whatever the distance and whether she is whole or cut open. Until 25 December
  // step() judged by metres from the eye, and in the cut ship, seen from 30 m off and more,
  // all engines stood still while she made 22 knots. Under three pixels nobody sees it.
  private shown = new Set<Machine>();
  show(stands: {kind: string; first: number; count: number}[], eye: Vec3, focal: number) {
    this.shown.clear(); if (this.held) return; const drawn = new Set(stands.map(s => s.first));
    for (const m of this.engines) if (drawn.has(m.first) && 2 * m.size * focal > 3 * Math.hypot(m.at[0] - eye[0], m.at[1] - eye[1], m.at[2] - eye[2])) { this.shown.add(m); this.run(m); }
  }

  // Returns true while anything moves that may be in sight.
  step(dt: number, eye: Vec3): boolean {
    this.wrote = 0; let on = false; if (this.held) return false;
    this.clock += dt; if (this.clocks.step(this.clock, eye)) on = true; if (this.gauges.step(this.clock, eye)) on = true;
    for (const m of this.shown) if (this.run(m)) on = true; // those of the last picture; so the page draws on while an engine runs in it
    for (const m of this.going) {
      const D = m.W.drives[m.drive]; if (D.mains && !this.mains()) continue;
      const from = m.W.stands(m.drive, m.start); m.falling += dt; const last = m.W.lasts(m.drive, from, D.to), t = Math.min(m.falling, last); on = true;
      m.value = m.W.when(m.drive, from, D.to, t); this.put(m, m.W.at(m.value, {drive: m.drive, start: m.start, time: t}));
      if (m.falling >= last) { m.falling = 0; this.going.delete(m); const then = Object.keys(m.W.drives).find(k => m.W.drives[k].after === m.drive); if (then) this.take(m, then); }
    }
    const P = this.glasses.length ? this.leans(this.when) : null;
    for (const g of this.glasses) if (Math.hypot(g.m.at[0] - eye[0], g.m.at[1] - eye[1]) < LOOKS && Math.abs(g.m.at[2] - eye[2]) < 9 && this.glass(g, P, SEEN)) on = true;
    this.busy = this.going.size > 0 || this.swinging; return on;
  }
  // For a finished picture: everything at rest, or as the clock has it, and the
  // machines of one name at a place of a drive. Gives back what puts them back.
  hold(show?: [string, string, number], time: number | null = null): () => void {
    const was = this.list.map(m => ({v: m.v, whole: m.whole, gone: m.gone})), boxes = this.out.map(o => ({lo: o.stand.lo, hi: o.stand.hi})); this.held = true;
    for (const m of this.list) if (show && (m.kind === show[0] || m.kind.startsWith(show[0] + '!'))) this.put(m, m.W.at(show[2], {drive: show[1]})); else if (m.sent) { if (time === null) { const k = m.key; this.day(m); m.key = k; } } else if (this.clocks.has(m)) this.clocks.at(time, 0); else if (this.gauges.has(m)) this.gauges.hold(m, time); else { m.ran = undefined; this.put(m, time !== null && m.runs ? m.W.turned(0, time) : time !== null && m.night.length ? m.W.night(m.night, time) : m.W.rest); }
    const P = this.leans(time); if (P) for (const g of this.glasses) if (!show || g.m.kind !== show[0] && !g.m.kind.startsWith(show[0] + '!')) this.glass(g, P);
    return () => { this.list.forEach((m, i) => this.put(m, was[i].v, was[i].whole, was[i].gone)); this.out.forEach((o, i) => Object.assign(o.stand, boxes[i])); this.held = false; this.clocks.again(this.clock); this.gauges.again(this.clock); };
  }
  rest() { for (const m of this.list) if (m.sent) this.day(m); else if (!this.clocks.has(m) && !this.gauges.has(m)) { m.ran = undefined; this.put(m, m.W.rest); } this.boxes(); }
}
const NONE: Place = {X: [0, 0, 0], Y: [0, 0, 0], Z: [0, 0, 0], o: [0, 0, 0]};
