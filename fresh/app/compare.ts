// A period photograph and our ship, seen from the photographer's own place and
// through his lens (fresh/crew/compare.json, compare.mjs). Ours is the live
// picture, so both can be enlarged together: the wheel zooms, a drag moves.
import type {View} from './renderer';
import type {Vec3} from '../../src/engine/math';

export interface Pair { id: string; title: string; ship: string; credit: string; camera: {eye: Vec3; forward: Vec3; up: Vec3; focal: number; size: number[]; crop: number[]; past?: number}; by?: string; day?: number; sun?: Vec3 /* where it stood for the photograph */; page?: string; film?: boolean; rough?: string; differs?: string[] }
export type Mode = 'side' | 'flip' | 'wipe' | 'blend' | 'difference';
export const MODES: Mode[] = ['side', 'flip', 'wipe', 'blend', 'difference'];
export interface Rect { x: number; y: number; w: number; h: number }
const NEAREST = 16; // times

// Where the two pictures go in the space there is: beside each other or one
// below the other, whichever makes them larger; laid over each other otherwise.
export function places(room: Rect, shape: number, mode: Mode, gap = 8): [Rect, Rect] {
  const put = (w: number, h: number, x: number, y: number): Rect => { const k = Math.min(w, h * shape); return {x: x + (w - k) / 2, y: y + (h - k / shape) / 2, w: k, h: k / shape}; };
  if (mode !== 'side') { const a = put(room.w, room.h, room.x, room.y); return [a, a]; }
  const w = (room.w - gap) / 2, h = (room.h - gap) / 2, row = put(w, room.h, room.x, room.y), col = put(room.w, h, room.x, room.y);
  return row.w >= col.w ? [row, put(w, room.h, room.x + w + gap, room.y)] : [col, put(room.w, h, room.x, room.y + h + gap)];
}
// The piece shown, after zooming by `by` with the point (u, v) of the picture held still, then moved. Never beyond the photograph.
export function piece(whole: number[], now: number[], by: number, u: number, v: number, du = 0, dv = 0): number[] {
  const w = Math.min(whole[2], Math.max(whole[2] / NEAREST, now[2] / by)), h = w * whole[3] / whole[2], hold = (a: number, lo: number, most: number) => Math.max(lo, Math.min(most, a));
  return [hold(now[0] + u * (now[2] - w) - du * w, whole[0], whole[0] + whole[2] - w), hold(now[1] + v * (now[3] - h) - dv * h, whole[1], whole[1] + whole[3] - h), w, h];
}

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export class Compare {
  pair: Pair | null = null; mode: Mode = 'side'; crop = [0, 0, 1, 1]; at: [number, number] | null = null; // `at`: where one points, in our picture
  private show: (v: View) => void; private canvas: HTMLCanvasElement; private a: Rect = {x: 0, y: 0, w: 1, h: 1}; private b = this.a; private ours = false; private drag: [number, number] | null = null;
  private paper = $('paper'); private img = this.paper.querySelector('img')!; private glass = $('glass'); private spot = $('spot'); private slide = $<HTMLInputElement>('slide'); private grey = $<HTMLInputElement>('greyBoth');

  constructor(canvas: HTMLCanvasElement, show: (v: View) => void) {
    this.canvas = canvas; this.show = show; const g = this.glass;
    this.grey.checked = localStorage.getItem('fresh-compare-colour') !== '1';
    this.grey.onchange = () => { localStorage.setItem('fresh-compare-colour', this.grey.checked ? '0' : '1'); this.dress(); }; this.slide.oninput = () => { if (this.pair) this.dress(); };
    for (const b of document.querySelectorAll<HTMLButtonElement>('#modes button')) b.onclick = () => { const m = b.dataset.mode as Mode; if (m === 'flip' && this.mode === 'flip') this.flip(); else this.set(m); };
    this.img.onerror = () => { $('capPhoto').textContent = 'The photograph could not be loaded'; };
    g.addEventListener('wheel', e => { e.preventDefault(); const p = this.over(e); if (p) this.move(Math.exp(-Math.max(-240, Math.min(240, e.deltaY)) * .0022), ...p); }, {passive: false});
    g.addEventListener('pointerdown', e => { if (e.button === 0 && this.over(e)) { this.drag = [e.clientX, e.clientY]; g.setPointerCapture(e.pointerId); } });
    g.addEventListener('pointerup', () => { this.drag = null; }); g.addEventListener('pointercancel', () => { this.drag = null; });
    g.addEventListener('pointermove', e => {
      if (this.drag) { const [x, y] = this.drag; this.drag = [e.clientX, e.clientY]; this.move(1, 0, 0, (e.clientX - x) / this.a.w, (e.clientY - y) / this.a.h); }
      const p = this.over(e); this.at = p ? [p[0] * this.b.w, p[1] * this.b.h] : null; this.spot.hidden = !p || this.mode !== 'side'; if (!p) return;
      const o = this.inside(this.a, e) ? this.b : this.a; this.spot.style.left = o.x + p[0] * o.w + 'px'; this.spot.style.top = o.y + p[1] * o.h + 'px';
    });
    g.addEventListener('pointerleave', () => { this.spot.hidden = true; }); g.addEventListener('dblclick', () => { if (this.pair) { this.crop = [...this.pair.camera.crop]; this.place(); } });
    addEventListener('resize', () => { if (this.pair) this.place(); });
  }
  private inside(r: Rect, e: MouseEvent) { return e.clientX >= r.x && e.clientX <= r.x + r.w && e.clientY >= r.y && e.clientY <= r.y + r.h; }
  // The same point of both pictures, 0 to 1.
  private over(e: MouseEvent): [number, number] | null { const r = this.inside(this.a, e) ? this.a : this.inside(this.b, e) ? this.b : null; return r && [(e.clientX - r.x) / r.w, (e.clientY - r.y) / r.h]; }
  private move(by: number, u: number, v: number, du = 0, dv = 0) { if (!this.pair) return; this.crop = piece(this.pair.camera.crop, this.crop, by, u, v, du, dv); this.place(); }

  open(p: Pair) {
    this.pair = p; this.crop = [...p.camera.crop]; this.ours = false; this.at = null; this.img.src = p.page ?? `/fresh/crew/tour/${p.id}.jpg`; this.img.alt = `${p.title}, ${p.ship}, ${p.credit}`;
    $('capPhoto').textContent = `${p.ship} · ${p.credit}`; $('capOurs').textContent = 'Ours, from the same place'; document.body.classList.add('comparing');
    this.paper.hidden = this.glass.hidden = false; this.place();
  }
  close() {
    if (!this.pair) return; this.pair = null; this.at = null; document.body.classList.remove('comparing'); this.paper.hidden = this.glass.hidden = this.spot.hidden = true;
    for (const k of ['left', 'top', 'width', 'height', 'filter']) this.canvas.style.removeProperty(k);
  }
  set(m: Mode) { this.mode = m; this.ours = false; this.place(); }
  cycle() { this.set(MODES[(MODES.indexOf(this.mode) + 1) % MODES.length]); }
  flip() { if (this.mode !== 'flip') this.set('flip'); else { this.ours = !this.ours; this.dress(); } }

  view(): View { const p = this.pair!, c = p.camera; return {name: p.title, eye: c.eye, forward: c.forward, up: c.up, focal: c.focal, past: c.past, size: c.size, crop: this.crop, sun: p.sun, fov: 2 * Math.atan(this.crop[3] / 2 / c.focal) * 180 / Math.PI}; }
  private place() {
    const wide = innerWidth >= 900, t = $('tour').getBoundingClientRect(), x = wide ? 354 : 12, y = wide ? 12 : t.bottom + 12, whole = this.pair!.camera.crop;
    [this.a, this.b] = places({x, y, w: Math.max(80, innerWidth - x - 12), h: Math.max(80, innerHeight - y - 12)}, whole[2] / whole[3], this.mode);
    const put = (e: HTMLElement, r: Rect) => { e.style.left = r.x + 'px'; e.style.top = r.y + 'px'; e.style.width = r.w + 'px'; e.style.height = r.h + 'px'; };
    put(this.paper, this.a); put(this.canvas, this.b);
    const k = this.a.w / this.crop[2], s = this.img.style; s.width = whole[2] * k + 'px'; s.height = whole[3] * k + 'px'; s.left = (whole[0] - this.crop[0]) * k + 'px'; s.top = (whole[1] - this.crop[1]) * k + 'px';
    for (const [id, r] of [['capPhoto', this.a], ['capOurs', this.b]] as const) { $(id).style.left = r.x + 8 + 'px'; $(id).style.top = r.y + 8 + 'px'; }
    this.dress(); this.show(this.view());
  }
  private dress() {
    const m = this.mode, v = +this.slide.value, grey = m === 'difference' || this.grey.checked && !this.pair!.film, p = this.paper.style;
    this.img.style.filter = this.canvas.style.filter = grey ? 'grayscale(1)' : ''; p.mixBlendMode = m === 'difference' ? 'difference' : ''; p.opacity = String(m === 'blend' ? v : m === 'flip' && this.ours ? 0 : 1); p.clipPath = m === 'wipe' ? `inset(0 ${(1 - v) * 100}% 0 0)` : '';
    this.paper.classList.toggle('edge', m === 'wipe'); $('slideRow').hidden = m !== 'wipe' && m !== 'blend'; this.grey.disabled = m === 'difference' || !!this.pair!.film;
    $('capPhoto').hidden = m === 'difference' || m === 'flip' && this.ours; $('capOurs').hidden = m !== 'side' && !(m === 'flip' && this.ours);
    document.querySelectorAll<HTMLButtonElement>('#modes button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
  }
}
