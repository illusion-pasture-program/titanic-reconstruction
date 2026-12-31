// Which lamps leave light in the air before the eye, and how much of each counts.
//
// What a lamp lights of the air stays where it is, whoever looks: post.wgsl asks the map of how
// far the lamp sees (lamps.ts), so a lamp behind a pipe lights the air beside the pipe, and
// nothing changes when the camera moves on. Until 25 December one ray from the eye to the lamp
// decided for the whole picture: when a lamp came out from behind a pipe, its light went up
// all over the stokehold within a tenth of a second (the owner's notes at 2:26 of cuts 2 and 3).
//
// Here it is only decided which lamps are worth the work: sixteen at the most. None may come or
// go while it still counts, so the share of each falls to nothing before its place in the list
// is lost to another. That hangs on the eye's place alone and not on what was drawn before.
import type {Vec3} from '../../src/engine/math';

export const LAMPS = 16; // the length of `lamps` in post.wgsl
const soft = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// What a lamp is worth to an eye: `far` metres off, `ahead` metres before it.
export const worthOf = (power: number, far: number, ahead: number) => power / (far * far + 2) * (1 - soft(22, 30, far)) * soft(-7, -1, ahead);
// Of lamps by their worth, the first `most`, each with a share that is 0 where the next would take its place.
export function shares<T extends {w: number}>(list: T[], most = LAMPS): (T & {share: number})[] {
  const s = list.filter(l => l.w > 0).sort((a, b) => b.w - a.w), next = s[most]?.w ?? 0;
  return s.slice(0, most).map(l => ({...l, share: next ? soft(1, 1.7, l.w / next) : 1}));
}

// Can any air that a lamp lights be seen? Asked at the lamp and at six places round it, in its own light.
type Cast = (o: Vec3, d: Vec3, far: number) => {t: number} | null;
const AROUND: Vec3[] = [[.8, .4, -.45], [-.8, -.4, -.45], [.4, -.8, -.45], [-.4, .8, -.45], [0, 0, -1], [.1, .1, 1]];
export class Airs {
  private places = new Map<number, Vec3[]>(); private last = new Map<number, number>(); private cast: Cast; private at: (i: number) => Vec3;
  constructor(at: (i: number) => Vec3, cast: Cast) { this.at = at; this.cast = cast; }
  private of(i: number) {
    let l = this.places.get(i); if (l) return l; const p = this.at(i); l = [p];
    for (const q of AROUND) { const n = Math.hypot(...q), d = q.map(v => v / n) as Vec3, from = p.map((v, k) => v + d[k] * .12) as Vec3, h = this.cast(from, d, 2), t = .12 + (h ? h.t : 2) * .7; if (t > .3) l.push(p.map((v, k) => v + d[k] * t) as Vec3); }
    this.places.set(i, l); return l;
  }
  private open(e: Vec3, p: Vec3, near: number) { const v = p.map((q, k) => q - e[k]) as Vec3, l = Math.hypot(...v); if (l < .6) return true; const h = this.cast(e, v.map(q => q / l) as Vec3, l); return !h || h.t > l - near; }
  // 1 or 0; with `tries` null when so many looks did not settle it and the next picture must go on.
  see(i: number, e: Vec3, tries = Infinity): 1 | 0 | null {
    const P = this.of(i), before = this.failed.get(i) ?? 0; let k = this.last.get(i) ?? 0;
    for (let n = before; n < P.length; n++) {
      if (n - before >= tries) { this.last.set(i, k); this.failed.set(i, n); return null; }
      if (this.open(e, P[k], k ? .1 : .5)) { this.last.set(i, k); this.failed.delete(i); return 1; }
      k = (k + 1) % P.length;
    }
    this.last.set(i, k); this.failed.delete(i); return 0;
  }
  private failed = new Map<number, number>(); // looks in vain since the last answer
}
