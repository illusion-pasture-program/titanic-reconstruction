// Saves a piece of film a frame at a time beside the comparison pictures. The
// clock is the frame count, so it comes out even however slow the machine is.
import {cameraFor, type Renderer, type View} from './renderer';
import {HAZE} from '../ship/daylight.mjs';

type V3 = [number, number, number];
export interface Shot {
  name: string; from: number; seconds: number; rate?: number; // from: seconds after the collision; rate: how fast the night runs
  eye: V3; target: V3; eye2?: V3; target2?: V3; fov: number; exposure: number; lamp?: number; grade?: number;
}
const mix = (a: V3, b: V3, k: number) => a.map((v, i) => v + (b[i] - v) * k) as V3;

export async function film(r: Renderer, s: Shot, w = 1920, h = 1080, fps = 30, first = 0, count = Infinity) {
  const n = Math.round(s.seconds * fps), was = {...r.look}, F = r.flood!, going: Promise<void>[] = []; let saved = 0; r.newReel();
  for (let f = first; f < Math.min(n, first + count); f++) {
    const k = f / Math.max(1, n - 1), e = k * k * (3 - 2 * k), t = f / fps;
    F.seek(s.from + t * (s.rate ?? 1)); r.time = 100 + t;
    // The camera stands upright, as a person would; the ship leans round it.
    const v: View = {name: s.name, eye: mix(s.eye, s.eye2 ?? s.eye, e), target: mix(s.target, s.target2 ?? s.target, e), fov: s.fov, up: F.up()};
    Object.assign(r.look, {auto: false, exposure: s.exposure, day: .004, lamp: s.lamp ?? 1, grey: false, contrast: 1.08, haze: HAZE, grade: s.grade ?? 0, ...(s.grade ? {auto: true} : {})});
    // Drawn at once, read back later: a page out of sight waits long for that.
    const drawn = r.picture(cameraFor(v, w, h), w, h, 1, t); Object.assign(r.look, was);
    going.push(save(f, drawn)); if (going.length >= 12) { await Promise.all(going); going.length = 0; }
  }
  async function save(f: number, drawn: Promise<Blob>) {
    const blob = await drawn;
    for (let tries = 0; ; tries++) { // one lost connection should not end a long film
      const a = await fetch(`/fresh-save?name=film-${s.name}-${String(f).padStart(4, '0')}`, {method: 'POST', body: blob}).catch(() => null);
      if (a?.ok) break; if (tries > 4) throw new Error('could not save frame ' + f); await new Promise(r => setTimeout(r, 400));
    }
    saved++;
  }
  await Promise.all(going); return saved;
}
