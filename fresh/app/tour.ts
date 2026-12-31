// The review tour: takes the owner to each space that is ready to be judged,
// shows it from a few places, and then waits. fresh/crew/tour.json says which.
//
// While it leads it holds the camera. Any step, or a real turn of the mouse,
// takes over; from then on one is free in the space until going on.
//
// Where there is a photograph the space begins with it: beside it stands our
// ship from the photographer's place (compare.ts), for as long as one likes.
import type {Compare, Pair} from './compare';
import type {Renderer, View} from './renderer';
import type {Notes} from './notes';
import type {Vec3} from '../../src/engine/math';

interface Shot { view?: string; eye?: Vec3; target?: Vec3; fov?: number; day?: number; hold?: number }
interface Stop { id: string; title: string; text: string; known?: string[]; compare?: string; shots: Shot[] }
interface Pose { eye: Vec3; yaw: number; pitch: number; fov: number }
export interface Guide {
  r: Renderer; notes: Notes; views: Record<string, View>; compare: Compare;
  put(p: Pose): void;         // hold the camera here
  stand(): void;              // let go of it: on foot from where it is
  light(day: number, mood: string, plain?: boolean): void; // plain: without the look of the film
  begin(): void;              // the title and the helm's cameras give way
  loose(): void;              // give the mouse back to the page
  ready(): boolean;           // the picture has settled
  say(t: string): void;
}
const $ = (id: string) => document.getElementById(id)!, ease = (t: number) => t * t * (3 - 2 * t);
const HOLD = 4.5, SPEED = 1.3; // seconds at each place; metres a second between them

export class Tour {
  on = false; leads = false; private g: Guide; private stops: Stop[] = []; private n = 0; private k = 0;
  private pairs = new Map<string, Pair>(); private phase: 'compare' | 'veil' | 'hold' | 'glide' = 'veil'; private t = 0; private long = 0; private from: Pose | null = null; private pushed = 0; private busy = false;

  constructor(g: Guide) {
    this.g = g; g.notes.changed = () => this.show();
    $('tourGo').onclick = () => void this.start(); $('tourNext').onclick = () => this.next(); $('tourBack').onclick = () => this.move(this.n - 1); $('tourAgain').onclick = () => this.move(this.n);
    $('tourGood').onclick = () => void this.good(); $('tourWork').onclick = () => this.work(); $('tourEnd').onclick = () => this.end(); $('tourPhoto').onclick = () => this.compare(); $('tourRound').onclick = () => this.round();
  }
  // Begins where the owner left off: at the first space not yet judged.
  async start() {
    const read = async (f: string) => { const a = await fetch(`/fresh/crew/${f}.json`, {cache: 'no-store'}); if (!a.ok) throw Error('no ' + f); return a.json(); };
    try { const [t, c] = await Promise.all([read('tour'), read('compare')]); this.stops = t.stops; this.pairs = new Map(c.pairs.map((p: Pair) => [p.id, p])); } catch (e) { this.g.say('The tour could not be read: ' + (e as Error).message); return; }
    this.stops = this.stops.filter(s => s.shots.every(q => q.eye || this.g.views[q.view!])); if (!this.stops.length) { this.g.say('This build has none of the spaces of the tour'); return; }
    await this.g.notes.load(); this.g.begin(); this.on = true; document.body.classList.add('touring'); const i = this.stops.findIndex(s => !this.g.notes.verdict(s.id)); this.move(i < 0 ? 0 : i);
  }
  end() { if (!this.on) return; const led = this.leads; this.on = this.leads = false; this.g.notes.stop = null; $('veil').classList.remove('on'); this.g.compare.close(); $('tour').hidden = true; document.body.classList.remove('touring'); if (led) this.g.stand(); }

  private pose(s: Shot): Pose {
    const v = {...(s.view ? this.g.views[s.view] : {}), ...(s.eye && {eye: s.eye}), ...(s.target && {target: s.target}), ...(s.fov && {fov: s.fov})} as View, f = v.target ? v.target.map((q, i) => q - v.eye[i]) : v.forward!;
    return {eye: [...v.eye] as Vec3, yaw: Math.atan2(f[1], f[0]), pitch: Math.asin(f[2] / Math.hypot(...f)), fov: v.fov ?? 66};
  }
  private get stop() { return this.stops[this.n]; }
  private day(s: Shot) { return s.day ?? 1; }
  private move(n: number) {
    if (!this.on || this.g.notes.open) return; this.n = Math.max(0, Math.min(this.stops.length - 1, n)); this.k = 0; this.g.notes.stop = this.stop.id; this.g.compare.close(); if (this.pair) this.compare(); else { this.cut(); this.show(); }
  }
  private get pair() { return this.pairs.get(this.stop.compare ?? ''); }
  get comparing() { return this.on && this.leads && this.phase === 'compare'; }
  // The photograph and ours. Pressed again it goes through the ways of comparing.
  private compare() {
    const p = this.pair; if (!this.on || !p || this.g.notes.open) return; if (this.comparing && this.g.compare.pair === p) { this.g.compare.cycle(); return; }
    this.leads = true; this.phase = 'compare'; this.t = this.long = this.k = 0; $('veil').classList.remove('on'); this.g.loose(); this.g.light(p.day ?? 1, '', !p.film); this.show(); this.g.compare.open(p);
  }
  // From the photograph into the space itself: the places of the tour, or straight on foot.
  private round() { if (!this.comparing || this.g.notes.open) return; if (this.stop.shots.length) { this.g.compare.close(); this.k = 0; this.cut(); this.show(); } else this.free(); }
  next() { if (this.n === this.stops.length - 1) { const left = this.stops.filter(s => !this.g.notes.verdict(s.id)).length; this.g.say(left ? `That was the last space. ${left} still without an answer.` : 'That was the last space. Thank you.'); this.end(); } else this.move(this.n + 1); }
  private cut() { this.leads = true; this.phase = 'veil'; this.t = 0; this.pushed = 0; $('veil').classList.add('on'); }
  // Between two places of one space the camera travels, if nothing stands in the way.
  private clear(a: Vec3, b: Vec3) { const d = b.map((v, i) => v - a[i]) as Vec3, l = Math.hypot(...d); if (l < .05) return true; if (l > 25) return false; const h = this.g.r.cast(a, d.map(v => v / l) as Vec3, l + .3); return !h; }

  // Called for every picture. True while the camera is led.
  step(dt: number): boolean {
    if (!this.on || !this.leads || this.g.notes.open || this.phase === 'compare') return false; // a photograph stands still
    this.t += dt; this.pushed = Math.max(0, this.pushed - 60 * dt); const shots = this.stop.shots, s = shots[this.k];
    if (this.phase === 'veil') {
      if (this.t < .35) return true;                    // the old picture darkens first
      if (!this.long) { this.long = 1; this.g.light(this.day(s), this.g.views[s.view ?? '']?.mood ?? ''); this.from = this.pose(s); }
      this.g.put(this.from!); if (this.t > 1 && this.g.ready() || this.t > 6) { this.long = 0; this.phase = 'hold'; this.t = 0; $('veil').classList.remove('on'); }
    } else if (this.phase === 'hold') {
      const p = this.from!; this.g.put(p);
      if (this.t > (s.hold ?? HOLD)) {
        const q = shots[this.k + 1]; if (!q) { this.free(); return false; }
        this.k++; const to = this.pose(q); if (this.day(q) === this.day(s) && this.clear(p.eye, to.eye)) { this.phase = 'glide'; this.t = 0; const spin = Math.abs(((to.yaw - p.yaw + 9 * Math.PI) % (2 * Math.PI)) - Math.PI); this.long = Math.max(2.5, Math.min(12, Math.hypot(...to.eye.map((v, i) => v - p.eye[i])) / SPEED), spin / .6); } else this.cut();
      }
    } else {
      const a = this.from!, b = this.pose(s), w = ease(Math.min(1, this.t / this.long)), mix = (p: number, q: number) => p + (q - p) * w, spin = ((b.yaw - a.yaw + 9 * Math.PI) % (2 * Math.PI)) - Math.PI;
      this.g.put({eye: a.eye.map((v, i) => mix(v, b.eye[i])) as Vec3, yaw: a.yaw + spin * w, pitch: mix(a.pitch, b.pitch), fov: mix(a.fov, b.fov)});
      if (this.t >= this.long) { this.from = b; this.phase = 'hold'; this.t = 0; this.long = 0; }
    }
    return true;
  }
  // A hand on the mouse: a tremble is not a wish to look elsewhere.
  nudge(dx: number, dy: number) { this.pushed += Math.hypot(dx, dy); if (this.pushed > 70) this.free(); return !this.leads; }
  // The owner takes over from here.
  free() { if (!this.leads) return; if (this.phase === 'compare') this.g.compare.close(); else if (this.phase === 'veil') { if (!this.long) { const s = this.stop.shots[this.k]; this.g.light(this.day(s), ''); this.g.put(this.pose(s)); } $('veil').classList.remove('on'); } this.leads = false; this.long = 0; this.g.stand(); this.show(); }

  private async good() { if (this.busy || !this.on || this.g.notes.open) return; this.busy = true; const s = this.stop; try { await this.g.notes.good(s.id); this.g.say(s.title + ': good'); this.next(); } catch (e) { this.g.say('Not saved: ' + (e as Error).message); } finally { this.busy = false; } }
  private work() { if (!this.on || this.g.notes.open) return; const s = this.stop; if (!this.comparing) this.free(); this.g.notes.start({stop: s.id, title: s.title + ' needs work', after: saved => { if (saved) this.next(); }}); }
  // True if the key was the tour's.
  key(code: string) {
    if (!this.on) return false;
    if (code === 'Enter' || code === 'NumpadEnter') this.next(); else if (code === 'Backspace') this.move(this.n - 1); else if (code === 'KeyR') this.move(this.n);
    else if (code === 'Digit1' || code === 'Numpad1') void this.good(); else if (code === 'Digit2' || code === 'Numpad2') this.work(); else if (code === 'KeyO' && this.pair) this.compare(); else if (code === 'KeyX' && this.comparing) this.g.compare.flip(); else if (code === 'KeyC' && this.comparing) this.round(); else return false;
    return true;
  }
  private show() {
    if (!this.on) return; const s = this.stop, v = this.g.notes.verdict(s.id), mine = this.g.notes.list.filter(n => n.kind === 'note' && n.stop === s.id && n.state !== 'withdrawn').length;
    $('tour').hidden = false; $('tourTitle').textContent = `${this.n + 1} of ${this.stops.length} · ${s.title}`; $('tourText').textContent = s.text;
    const p = this.pair, side = this.comparing, known = [...(side && p ? p.differs ?? [] : []), ...s.known ?? []];
    $('tourKnown').textContent = known.length ? 'Already known: ' + known.join('; ') + '.' : ''; $('tourRough').textContent = side && p?.rough || ''; $('tourPhoto').hidden = !p || side; $('compareRow').hidden = !side;
    $('tourState').textContent = [v ? (v === 'good' ? 'You said: good' : 'You said: needs work') : 'Not judged yet', mine ? `${mine} ${mine === 1 ? 'note' : 'notes'} here` : ''].filter(Boolean).join(' · ');
    $('tourHint').textContent = side ? 'Scroll to zoom both, drag to move, double-click for the whole. Point at either picture and press F to give feedback.' : this.leads ? 'Move or turn to take over. F gives feedback on what the dot is on.' : 'You are free to walk. F gives feedback on what the dot is on.';
  }
}
