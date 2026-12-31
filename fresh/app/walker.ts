// A person on the ship: stands on decks, climbs stairs, slides along walls,
// falls if there is nothing below. No browser needed, so tests can walk too.
//
// Ladders are told by data, `ladders` in ship.json, and not guessed from their
// shape: the rungs above would stop the body. On a ladder nothing stops it.
// Whether the way is really clear is for climb.mjs to say.
import type {Solid} from './solid';
import type {Vec3} from '../../src/engine/math';

export interface Ladder {
  id: string; part?: string;
  foot: Vec3; head: Vec3;   // on the line of the rungs, at the two floors
  wide: number;             // between the strings
  side: [number, number];   // level, from the rungs towards the climber
  land?: Vec3;              // where one stands after the last rung
}

export const EYE = 1.62;
const STEP = .42, HEAD = 1.72, STRIDE = .12;
// How high he is upright, with his head bent, and crouching: the stages at the guides of the
// main engines have 1.24 m over them.
const TALL = [HEAD, 1.36, 1.12], PACE = [1, .8, .5];
// A grown person in clothes: .48 across the shoulders and .30 from chest to back. Upright and
// going ahead he is as good as round; where that is too broad he turns and goes sideways, an
// oval of the same .48, its length along the way (two rounds of .30, ASIDE to each side of the
// middle). Slower so, and never over an edge.
export const WIDE = .24, SLIM = .15; const ASIDE = .09, SIDLE = .6;
// Heights of the balls that make up the body, clear of what can be stepped on and
// so close that no rail of a hand's breadth fits between two.
const pile = (r: number, top: number) => { const lo = STEP + r, hi = top - r - .02, n = Math.ceil((hi - lo) / (r * 1.1)); return Array.from({length: n + 1}, (_, i) => lo + (hi - lo) * i / n); };
const BROAD = TALL.map(h => pile(WIDE, h)), THIN = TALL.map(h => pile(SLIM, h));
const FEET = [[0, 0], [.12, 0], [-.12, 0], [0, .12], [0, -.12]];
// On a ladder: how far the body hangs from the rungs, its share of walking
// speed, and from which look, up or down, the look decides and not the side.
const HANG = .32, CLIMB = .5, STEEP = .5;
// Where one is on a ladder: `t` in metres up it, `held` the way it was mounted,
// `to` a floor being stepped on to.
interface On { l: Ladder; t: number; held: number; to: Vec3 | null }

export class Walker {
  at: Vec3 = [0, 0, 0]; // where the feet are
  eye = 0;              // height of the eye, eased on stairs
  ground = false; blocked = false;
  private speed: [number, number] = [0, 0]; private fall = 0; private safe: Vec3 | null = null; private air = 0;
  private tris: number[] = []; private from: Vec3 = [1e9, 0, 0]; solid: Solid;
  ladders: Ladder[]; on: On | null = null; // the ladder one hangs on
  private ends = new Map<Ladder, [Vec3 | null, Vec3 | null]>(); private left: Ladder | null = null; private loose = false; private moving = false;
  constructor(solid: Solid, ladders: Ladder[] = solid.pack?.ladders ?? []) { this.solid = solid; this.ladders = ladders; }

  // Stand below an eye point. False if there is no floor within `reach`.
  // Where furniture or a wall is in the way, the nearest free place that is seen from the
  // eye. Pushed out of a washstand, one came to stand in the room next door.
  place(eye: Vec3, reach = 3.2): boolean {
    const free = (p: Vec3, thin = false) => this.put(p, reach, thin) && Math.hypot(this.at[0] - p[0], this.at[1] - p[1]) < .12 && this.at[2] - this.sole < .3 && !this.touches();
    if (free(eye) || free(eye, true)) return true;
    for (const r of [.2, .4, .6, .8, 1.05, 1.3, 1.6]) for (let k = 0; k < 16; k++) {
      const a = k * Math.PI / 8, d: Vec3 = [Math.cos(a), Math.sin(a), 0];
      if (this.solid.cast(eye, d, r + .2, true)) continue;
      if (free([eye[0] + d[0] * r, eye[1] + d[1] * r, eye[2]])) return true;
    }
    return this.put(eye, reach);
  }
  private sole = 0; // the deck under the place asked for
  private put(eye: Vec3, reach: number, thin = false): boolean {
    const h = this.solid.cast([eye[0], eye[1], eye[2] - .3], [0, 0, -1], reach, false) ?? this.solid.cast(eye, [0, 0, -1], reach + .3, true);
    this.speed = [0, 0]; this.fall = 0; this.air = 0; this.safe = null; this.on = this.left = null; this.loose = this.moving = false;
    if (!h) return false;
    this.at = [eye[0], eye[1], this.solid.cast([eye[0], eye[1], eye[2] - .3], [0, 0, -1], reach, false) ? eye[2] - .3 - h.t : eye[2] - h.t];
    this.sole = this.at[2]; this.look(true); this.shut = null; this.hold(null); if (thin) this.fit(); for (let i = 0; i < 6 && this.clear(); i++);
    const g = this.floor(); if (g > -1e8) this.at[2] = g;
    this.eye = eye[2]; this.ground = true; this.safe = [...this.at] as Vec3;
    return true;
  }
  // Set down with the feet at p, as one who stands there already. For tests that go from place to place.
  stand(p: Vec3) {
    this.at = [...p] as Vec3; this.eye = p[2] + EYE; this.speed = [0, 0]; this.fall = 0; this.air = 0; this.safe = null; this.on = this.left = null; this.loose = this.moving = false; this.ground = true; this.shut = null;
    this.look(true); this.fit(2);
  }

  // Keep the surfaces round the body at hand; ask again after a few steps.
  private look(force = false) {
    const p = this.at, f = this.from;
    if (!force && Math.hypot(p[0] - f[0], p[1] - f[1]) < .6 && Math.abs(p[2] - f[2]) < .6) return;
    this.from = [...p] as Vec3;
    this.tris = this.all = this.solid.near([p[0] - 1.05, p[1] - 1.05, p[2] - 1.4], [p[0] + 1.05, p[1] + 1.05, p[2] + 2.6]);
  }
  private all: number[] = []; private again = false; private press = 0;

  // --- how the body is held -------------------------------------------------
  turned: [number, number] | null = null; // going sideways: the way his shoulders lie, level
  bend = 0;                                // 0 upright, 1 with his head down, 2 crouching: TALL
  private wide = WIDE; private balls = BROAD[0]; private top = HEAD; private shut: number[] | null = null;
  private hold(turned: [number, number] | null, bend = 0) { this.turned = turned; this.bend = bend; this.wide = turned ? SLIM : WIDE; this.balls = (turned ? THIN : BROAD)[bend]; this.top = TALL[bend]; }
  private touches(): boolean { const p = [...this.at] as Vec3, t = this.clear(); this.at = p; return t; }
  // Broad and upright where there is room for it, else turned whichever way is free, else bent as
  // far as `most`. Where nothing fits, broad and upright.
  private fit(most = 0) {
    for (let b = 0; b <= most; b++) { this.hold(null, b); if (!this.touches()) return; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 8; this.hold([Math.cos(a), Math.sin(a)], b); if (!this.touches()) return; } }
    this.hold(null);
  }
  // Room again: he straightens and goes ahead as before.
  private ease(t: number) {
    const a = this.turned, b = this.bend; if (!a && !b) return;
    // Out of a tight place he goes a foot farther before he squares his shoulders, or he would
    // turn and turn again between two posts.
    if (a) { this.hold(null, b); this.room = this.touches() ? 0 : this.room + t; this.hold(a, b); }
    for (let k = 0; k <= b; k++) for (const w of !a ? [null] : this.room > .35 ? [null, a] : [a]) { this.hold(w, k); if (k === b && w === a || !this.touches()) return; }
  }
  private room = 0;

  // Highest thing underfoot that can be stood on.
  private floor(): number {
    const T = this.tris, [X, Y, Z] = this.at; let best = -1e9;
    for (let i = 0; i < T.length; i += 9) {
      const ax = T[i], ay = T[i + 1], az = T[i + 2], bx = T[i + 3], by = T[i + 4], bz = T[i + 5], cx = T[i + 6], cy = T[i + 7], cz = T[i + 8];
      if (Math.min(ax, bx, cx) > X + .13 || Math.max(ax, bx, cx) < X - .13 || Math.min(ay, by, cy) > Y + .13 || Math.max(ay, by, cy) < Y - .13 || Math.max(az, bz, cz) <= best || Math.min(az, bz, cz) > Z + STEP) continue;
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, nz = ux * vy - uy * vx;
      if (Math.abs(nz) < 1e-9) continue;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz; if (nz * nz < .3 * (nx * nx + ny * ny + nz * nz)) continue;
      for (const [dx, dy] of FEET) {
        const px = X + dx - ax, py = Y + dy - ay, s = (px * vy - py * vx) / nz, t = (ux * py - uy * px) / nz;
        if (s < -1e-6 || t < -1e-6 || s + t > 1 + 1e-6) continue;
        const z = az + s * uz + t * vz; if (z <= Z + STEP && z > best) best = z;
      }
    }
    return best;
  }

  // Push the body out of whatever it touches, sideways only.
  private clear(): boolean {
    const T = this.tris, p = this.at, R = this.wide, a = this.turned, over = R + (a ? ASIDE : 0), SIDES = a ? [ASIDE, -ASIDE] : [0]; let touched = false;
    for (let i = 0; i < T.length; i += 9) {
      if (Math.min(T[i], T[i + 3], T[i + 6]) > p[0] + over || Math.max(T[i], T[i + 3], T[i + 6]) < p[0] - over || Math.min(T[i + 1], T[i + 4], T[i + 7]) > p[1] + over || Math.max(T[i + 1], T[i + 4], T[i + 7]) < p[1] - over) continue;
      if (Math.min(T[i + 2], T[i + 5], T[i + 8]) > p[2] + this.top || Math.max(T[i + 2], T[i + 5], T[i + 8]) < p[2] + STEP) continue;
      // A sliver without area cannot be seen, so it must not be felt either.
      const ux = T[i + 3] - T[i], uy = T[i + 4] - T[i + 1], uz = T[i + 5] - T[i + 2], vx = T[i + 6] - T[i], vy = T[i + 7] - T[i + 1], vz = T[i + 8] - T[i + 2];
      if ((uy * vz - uz * vy) ** 2 + (uz * vx - ux * vz) ** 2 + (ux * vy - uy * vx) ** 2 < 1e-10) continue;
      const lo = Math.min(T[i + 2], T[i + 5], T[i + 8]) - p[2] - R, hi = Math.max(T[i + 2], T[i + 5], T[i + 8]) - p[2] + R;
      for (const h of this.balls) if (h > lo && h < hi) for (const e of SIDES) {
        const x = p[0] + (a ? a[0] * e : 0), y = p[1] + (a ? a[1] * e : 0), z = p[2] + h, q = closest(T, i, x, y, z), dx = x - q[0], dy = y - q[1], dz = z - q[2], flat = Math.hypot(dx, dy);
        // Written so that a triangle without area, which has no nearest point, is passed over.
        if (!(flat * flat + dz * dz < R * R && flat > 1e-5)) continue;
        const k = (Math.sqrt(R * R - dz * dz) - flat + 1e-4) / flat; p[0] += dx * k; p[1] += dy * k; touched = true;
      }
    }
    return touched;
  }

  // `want` is the speed asked for, in metres a second along x and y. `look` is
  // the way the eyes point; without it one looks where one goes.
  step(dt: number, want: [number, number], jump = false, look?: Vec3) {
    if (this.on) { this.climb(dt, want, jump, look); return; }
    if (this.ladders.length && this.ground && !jump && this.mount(want, look)) { this.climb(dt, want, false, look); return; }
    this.walk(dt, want, jump);
    // One who falls beside a ladder takes hold of it, unless he has let go.
    if (this.ground) this.loose = false;
    else if (this.ladders.length && !this.loose && this.fall < -1) this.grab();
  }
  private walk(dt: number, want: [number, number], jump: boolean) {
    if (this.turned || this.bend) { const k = (this.turned ? SIDLE : 1) * PACE[this.bend]; want = [want[0] * k, want[1] * k]; jump = false; }
    const ease = 1 - Math.exp(-dt * (this.ground ? 14 : 3));
    this.speed[0] += (want[0] - this.speed[0]) * ease; this.speed[1] += (want[1] - this.speed[1]) * ease;
    if (!want[0] && !want[1] && Math.hypot(...this.speed) < .02) this.speed = [0, 0];
    const far = Math.hypot(...this.speed) * dt, n = Math.max(1, Math.ceil(far / STRIDE)), was = [...this.at];
    this.blocked = false;
    if (jump && this.ground) { this.fall = 3.1; this.ground = false; }
    for (let i = 0; i < n; i++) {
      const x = this.at[0], y = this.at[1]; let hit = false;
      this.at[0] += this.speed[0] * dt / n; this.at[1] += this.speed[1] * dt / n;
      this.look(); this.tris = this.all;
      // Once he touches something the surfaces are gone over many times: then only those within reach of this step.
      for (let k = 0; k < 4 && this.clear(); k++) { if (!hit) this.tris = this.among(x - .62, y - .62, x + .62, y + .62, this.close); this.blocked = hit = true; }
      if (hit && this.crossed(x, y)) { this.at[0] = x; this.at[1] = y; }
      this.press = hit ? this.press + dt / n : 0; if (!hit) this.next = 0;
      if (hit && this.ground) { const dx = this.speed[0] * dt / n, dy = this.speed[1] * dt / n; if (!this.duck(x, y, dx, dy)) this.turn(x, y, dx, dy); }
      // Between a bunk and the ship's side one push can shove the body through
      // the other. Whoever would cross a surface stays where he was.
      if (hit && this.crossed(x, y)) { this.at[0] = x; this.at[1] = y; }
      let g = this.floor(); const t = dt / n;
      // Squeezed in between two things nobody steps over an edge he cannot see.
      if (this.turned && this.ground && g <= this.at[2] - .48) { this.at[0] = x; this.at[1] = y; g = this.floor(); }
      if (this.ground && g > this.at[2] - .48) { this.at[2] = g; this.ease(t); continue; }
      if (this.ground) { this.ground = false; this.fall = 0; }
      this.fall = Math.max(-20, this.fall - 9.8 * t);
      const z = this.at[2] + this.fall * t;
      if (this.fall > 0 && this.under(this.at[2] + HEAD, z + HEAD + .05)) this.fall = 0;
      else if (this.fall <= 0 && g >= z) { this.at[2] = g; this.ground = true; this.fall = 0; }
      else this.at[2] = z;
    }
    this.tris = this.all;
    // What was lost against a wall is lost, so that one does not shoot off at its end.
    if (this.blocked && dt > 0) { const x = (this.at[0] - was[0]) / dt, y = (this.at[1] - was[1]) / dt, now = Math.hypot(x, y), had = Math.hypot(...this.speed); if (now < had) this.speed = [x, y]; }
    this.air = this.ground ? 0 : this.air + dt;
    if (this.ground) this.safe = [...this.at] as Vec3;
    else if (this.safe && (this.air > 4 || this.at[2] < -.5)) { this.at = [...this.safe] as Vec3; this.ground = true; this.air = 0; this.fall = 0; this.look(true); }
    const to = this.at[2] + EYE - (HEAD - TALL[this.bend]), gap = to - this.eye;
    this.eye = this.ground && Math.abs(gap) < .7 ? this.eye + gap * (1 - Math.exp(-dt * 16)) : to;
  }
  // Stopped by something: if it is only the head, under a lid or a beam as over
  // the third-class stair (RMG 20508), dip it and go on; crouch if that is not enough.
  private duck(x: number, y: number, dx: number, dy: number): boolean {
    const far = Math.hypot(dx, dy), [X, Y] = this.at, was = this.bend; if (far < 1e-6) return false;
    const won = (px: number, py: number) => ((px - x) * dx + (py - y) * dy) / far, tall = won(X, Y); if (tall > far * .7) return true;
    if (this.press < this.next) return false; this.next = this.press + .1; // no use asking at every step along a wall
    for (let b = was + 1; b < TALL.length; b++) {
      this.hold(this.turned, b); this.at[0] = x + dx; this.at[1] = y + dy; for (let k = 0; k < 4 && this.clear() && won(this.at[0], this.at[1]) > tall; k++);
      const gain = won(this.at[0], this.at[1]) > Math.max(tall, 0) + far * .5 && !this.crossed(x, y) && !this.touches(), [ax, ay] = this.at; let lid = false;
      if (gain) for (const k of [0, .15, .3, -.15, -.3]) { this.at[0] = ax + dx / far * k; this.at[1] = ay + dy / far * k; lid ||= this.under(this.at[2] + TALL[b], this.at[2] + HEAD + .45); }
      this.at[0] = lid ? ax : X; this.at[1] = lid ? ay : Y; if (lid) return true;
    }
    this.hold(this.turned, was); return false;
  }
  // Stopped, and not by his head: would he get on sideways? One who only leans on a wall gains
  // the few centimetres to it and no more, so both ways of going are tried PROBE far ahead, and
  // he turns only for a way that the broad body does not have. A place that has once said no is
  // not asked again until he has moved or means to go another way.
  private turn(x: number, y: number, dx: number, dy: number) {
    const far = Math.hypot(dx, dy); if (far < 1e-6) return;
    const s = this.shut; this.again = !!s && Math.hypot(x - s[0], y - s[1]) < .04 && Math.abs(this.at[2] - s[2]) < .1 && (dx * s[3] + dy * s[4]) / far > .966;
    if (this.again && s![5]) return;
    // Nobody turns at the first touch, nor weighs it anew at every step along a wall.
    if (!this.turned) { if (this.press < .15) return; this.press = this.next = 0; }
    // He looks half a metre ahead: farther than what is at hand may reach by now.
    if (!this.turned && Math.hypot(x - this.from[0], y - this.from[1]) > .2) this.look(true);
    // Many tries on the same spot: with the few surfaces in reach of them, not all that are at hand.
    const all = this.tris, a = this.turned ? 0 : .5 / far, X = x + dx * a, Y = y + dy * a, r = .42 + far; this.tris = this.all; this.tris = this.among(Math.min(x, X) - r, Math.min(y, Y) - r, Math.max(x, X) + r, Math.max(y, Y) + r, this.ahead);
    this.sidle(x, y, dx, dy, far); this.tris = all;
  }
  // The surfaces at hand that reach into a box, written into a list kept for it.
  private close: number[] = []; private ahead: number[] = [];
  private among(x0: number, y0: number, x1: number, y1: number, out: number[]): number[] {
    const T = this.tris, z0 = this.at[2] - .6, z1 = this.at[2] + HEAD + .6; let n = 0;
    for (let i = 0; i < T.length; i += 9) {
      const a = T[i], b = T[i + 3], c = T[i + 6]; if (a < x0 && b < x0 && c < x0 || a > x1 && b > x1 && c > x1) continue;
      const d = T[i + 1], e = T[i + 4], f = T[i + 7]; if (d < y0 && e < y0 && f < y0 || d > y1 && e > y1 && f > y1) continue;
      const g = T[i + 2], h = T[i + 5], k = T[i + 8]; if (g < z0 && h < z0 && k < z0 || g > z1 && h > z1 && k > z1) continue;
      for (let j = 0; j < 9; j++) out[n++] = T[i + j];
    }
    out.length = n; return out;
  }
  private sidle(x: number, y: number, dx: number, dy: number, far: number) {
    const u = [dx / far, dy / far] as [number, number], won = () => (this.at[0] - x) * u[0] + (this.at[1] - y) * u[1], [X, Y] = this.at; if (won() > far * .7) return;
    const bend = this.bend;
    if (this.turned) {
      // The shoulders follow the way: first as he means to go, then as he really gets on.
      const was = this.turned, had = won(); let best = had + far * .1, to: Vec3 | null = null, how = was, low = bend;
      const left = [X - x, Y - y], l = Math.hypot(...left), tries: [number, number][] = [u, ...(l > far * .2 ? [[left[0] / l, left[1] / l] as [number, number]] : []), ...[1, -1, 2, -2, 3, -3].map(k => { const c = Math.cos(k * .4), s = Math.sin(k * .4); return [u[0] * c - u[1] * s, u[0] * s + u[1] * c] as [number, number]; })];
      for (let b = bend; b < TALL.length && !to; b++) for (const a of tries) { this.hold(a, b); this.at[0] = x + dx; this.at[1] = y + dy; for (let k = 0; k < 4 && this.clear(); k++); if (won() > best && !this.crossed(x, y) && !this.touches()) { best = won(); to = [...this.at] as Vec3; how = a; low = b; } }
      if (!to) this.shut = [x, y, this.at[2], ...u, 1];
      this.hold(how, low); this.at[0] = to ? to[0] : X; this.at[1] = to ? to[1] : Y; return;
    }
    const PROBE = .5, n = 7, z = this.at[2], go = (a: [number, number] | null, b = bend) => {
      this.hold(a, b); this.at = [x, y, z];
      for (let i = 0; i < n; i++) {
        const [px, py] = this.at; this.at[0] += u[0] * PROBE / n; this.at[1] += u[1] * PROBE / n; let k = 0; while (k < 4 && this.clear()) k++;
        if (k === 4 && this.touches() || k && this.crossed(px, py)) { this.at[0] = px; this.at[1] = py; break; }
        const g = this.floor(); if (g <= this.at[2] - .48) { this.at[0] = px; this.at[1] = py; break; } this.at[2] = g;
      }
      return won();
    };
    // Sideways as he is; where that will not do either, at the next step sideways and crouching.
    const last = TALL.length - 1, low = this.again ? last : bend, yes = go(u, low) > go(null) + .17;
    this.at = [X, Y, z]; if (!yes) { this.hold(null, bend); this.shut = [x, y, z, ...u, low === last ? 1 : 0]; return; }
    this.shut = null; this.hold(u, low); this.at[0] = x + dx; this.at[1] = y + dy; for (let k = 0; k < 4 && this.clear(); k++);
  }
  // Does the way from (x, y) to where the body now is lead through a surface, at
  // the height of any of its balls?
  private crossed(x: number, y: number): boolean {
    const T = this.tris, [X, Y, Z] = this.at, dx = X - x, dy = Y - y; if (dx * dx + dy * dy < 1e-12) return false;
    // Handed on from one thing to the next he came through a wall 1.3 m away (third-class store, E): no push is so long.
    if (dx * dx + dy * dy > .4) return true;
    for (let i = 0; i < T.length; i += 9) {
      if (Math.min(T[i], T[i + 3], T[i + 6]) > Math.max(x, X) || Math.max(T[i], T[i + 3], T[i + 6]) < Math.min(x, X) || Math.min(T[i + 1], T[i + 4], T[i + 7]) > Math.max(y, Y) || Math.max(T[i + 1], T[i + 4], T[i + 7]) < Math.min(y, Y)) continue;
      const lo = Math.min(T[i + 2], T[i + 5], T[i + 8]), hi = Math.max(T[i + 2], T[i + 5], T[i + 8]); if (lo > Z + this.top || hi < Z + STEP) continue;
      const ux = T[i + 3] - T[i], uy = T[i + 4] - T[i + 1], uz = T[i + 5] - T[i + 2], vx = T[i + 6] - T[i], vy = T[i + 7] - T[i + 1], vz = T[i + 8] - T[i + 2];
      const det = dx * (uy * vz - uz * vy) + dy * (uz * vx - ux * vz); if (Math.abs(det) < 1e-12) continue;
      for (const h of this.balls) {
        const z = Z + h; if (z < lo || z > hi) continue;
        // Moller and Trumbore, with the way as the ray.
        const sx = x - T[i], sy = y - T[i + 1], sz = z - T[i + 2], hx = dy * vz, hy = -dx * vz, hz = dx * vy - dy * vx, a = ux * hx + uy * hy + uz * hz; if (Math.abs(a) < 1e-12) continue;
        const s = (sx * hx + sy * hy + sz * hz) / a; if (s < 0 || s > 1) continue;
        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, t = (dx * qx + dy * qy) / a; if (t < 0 || s + t > 1) continue;
        const k = (vx * qx + vy * qy + vz * qz) / a; if (k >= 0 && k <= 1) return true;
      }
    }
    return false;
  }
  private under(z0: number, z1: number) {
    const T = this.tris, [X, Y] = this.at;
    for (let i = 0; i < T.length; i += 9) {
      if (Math.min(T[i + 2], T[i + 5], T[i + 8]) > z1 || Math.max(T[i + 2], T[i + 5], T[i + 8]) < z0) continue;
      const ux = T[i + 3] - T[i], uy = T[i + 4] - T[i + 1], vx = T[i + 6] - T[i], vy = T[i + 7] - T[i + 1], nz = ux * vy - uy * vx; if (Math.abs(nz) < 1e-9) continue;
      const px = X - T[i], py = Y - T[i + 1], s = (px * vy - py * vx) / nz, t = (ux * py - uy * px) / nz;
      if (s >= 0 && t >= 0 && s + t <= 1) return true;
    }
    return false;
  }

  // --- ladders ---------------------------------------------------------------
  private long(l: Ladder) { return Math.hypot(l.head[0] - l.foot[0], l.head[1] - l.foot[1], l.head[2] - l.foot[2]); }
  // Where the feet are at `t` metres up it.
  private hang(l: Ladder, t: number): Vec3 {
    const k = t / this.long(l), p = [0, 1, 2].map(i => l.foot[i] + (l.head[i] - l.foot[i]) * k) as Vec3;
    p[0] += l.side[0] * HANG; p[1] += l.side[1] * HANG; return p;
  }
  // The floors at both ends, foot first, each looked for once: null if there is
  // nothing to stand on. A deck is never taken on trust from the data.
  floors(l: Ladder): [Vec3 | null, Vec3 | null] {
    let e = this.ends.get(l); if (e) return e;
    const [x, y] = l.side, H = l.head, F = l.foot, w = l.wide / 2 + .35, at = (p: Vec3, a: number, b: number): Vec3 => [p[0] + x * a - y * b, p[1] + y * a + x * b, p[2]];
    const first = (list: Vec3[]) => { for (const thin of [false, true]) for (const p of list) { const q = this.stands(p, thin); if (q) return q; } return null; };
    // At the head: past the ladder, to either hand, or back over the hole.
    e = [first([at(F, .4, 0), at(F, .5, 0), at(F, HANG, 0), at(F, .4, w), at(F, .4, -w)]),
      first([...(l.land ? [l.land] : []), at(H, -.4, 0), at(H, -.6, 0), at(H, 0, w), at(H, 0, -w), at(H, HANG, w), at(H, HANG, -w), at(H, .8, 0)])];
    this.ends.set(l, e); return e;
  }
  private stands(p: Vec3, thin: boolean): Vec3 | null {
    const was = this.at, how = this.turned, bent = this.bend; this.at = [...p] as Vec3; this.look(true); this.hold(null); if (thin) this.fit(2);
    for (let k = 0; k < 6 && this.clear(); k++);
    const z = this.floor(), got: Vec3 = [this.at[0], this.at[1], z], fits = Math.hypot(got[0] - p[0], got[1] - p[1]) < .15 && Math.abs(z - p[2]) < .35;
    this.at = got; const free = fits && !this.clear(); this.at = was; this.hold(how, bent); this.look(true);
    return free ? got : null;
  }
  // Does this step lead on to a ladder? From below by walking against it, from
  // above by walking towards the place where one would hang.
  private mount(want: [number, number], look?: Vec3): boolean {
    const v = Math.hypot(...want), p = this.at;
    if (this.left) { const l = this.left, d = Math.min(...[l.foot, l.head].map(q => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))); if (v < .05 || d > 1.2) this.left = null; }
    if (v < .05) return false;
    const u = [want[0] / v, want[1] / v], down = look ? look[2] < -.35 || look[0] * u[0] + look[1] * u[1] < 0 : false; let best: {l: Ladder; top: boolean; cost: number; far: boolean} | null = null;
    for (const l of this.ladders) {
      if (l === this.left || !this.way(l, want, look)) continue;
      for (const top of [false, true]) {
        const e = top ? l.head : l.foot; if (Math.abs(p[2] - e[2]) > .5) continue;
        const [x, y] = l.side, dx = p[0] - e[0], dy = p[1] - e[1]; if (Math.hypot(dx, dy) > 1.6) continue;
        let off: number, far = false;
        if (!top) {
          const a = dx * x + dy * y; off = Math.abs(dy * x - dx * y);
          // One still a step away counts, so that he is not taken down another first.
          far = a > .48; if (a < 0 || a > 1 ||off > l.wide / 2 + .1 || -(u[0] * x + u[1] * y) < .6) continue;
        } else {
          const land = this.floors(l)[1]; if (!land) continue;
          const h = this.hang(l, this.long(l)), hx = h[0] - p[0], hy = h[1] - p[1], gap = Math.hypot(hx, hy), ahead = hx * u[0] + hy * u[1]; off = Math.abs(hx * u[1] - hy * u[0]);
          if (gap > Math.hypot(land[0] - h[0], land[1] - h[1]) + .2 || off > .3 || ahead < gap * .7) continue;
        }
        const cost = off + (top === down ? 0 : 1); if (!best || cost < best.cost) best = {l, top, cost, far};
      }
    }
    if (!best || best.far) return false;
    const {l, top} = best; this.hold(null); this.on ={l, t: top ? this.long(l) : 0, held: top ? -1 : 1, to: null}; this.ground = false; this.fall = 0; this.air = 0;
    return true;
  }
  private grab() {
    const p = this.at;
    for (const l of this.ladders) {
      const k = (p[2] - l.foot[2]) / (l.head[2] - l.foot[2]); if (k < 0 || k > 1 || p[2] - l.foot[2] < .6) continue;
      const t = k * this.long(l), h = this.hang(l, t); if (Math.hypot(p[0] - h[0], p[1] - h[1]) > .5) continue;
      this.on = {l, t, held: 0, to: null}; this.fall = 0; this.air = 0; this.speed = [0, 0]; return;
    }
  }
  // Which way the keys mean: 1 up, -1 down, 0 neither. W goes where one looks,
  // S the other way. Looking level, W goes up, or down with the back to the
  // ladder. A and D mean nothing here.
  private way(l: Ladder, want: [number, number], look?: Vec3): number {
    const v = Math.hypot(...want); if (v < .05) return 0;
    const d = look ?? [want[0] / v, want[1] / v, 0], flat = Math.hypot(d[0], d[1]) || 1, f = (want[0] * d[0] + want[1] * d[1]) / flat / v;
    if (Math.abs(f) < .3) return 0;
    const faces = -(d[0] * l.side[0] + d[1] * l.side[1]) / flat;
    return Math.sign(f) * (Math.abs(d[2]) > STEEP ? Math.sign(d[2]) : faces > -.35 ? 1 : -1);
  }
  private climb(dt: number, want: [number, number], jump: boolean, look?: Vec3) {
    const o = this.on!, l = o.l, L = this.long(l), from = [...this.at] as Vec3; this.speed = [0, 0]; this.blocked = false;
    if (jump && !o.to) { // let go
      this.on = null; this.loose = true; this.ground = false; this.fall = 0; this.air = 0; this.moving = true; this.look(true); return;
    }
    const v = Math.hypot(...want), glide = (to: Vec3, by: number) => { const d = to.map((c, i) => c - this.at[i]), far = Math.hypot(...d); this.at = far <= by ? [...to] as Vec3 : this.at.map((c, i) => c + d[i] / far * by) as Vec3; return far <= by; };
    if (o.to) {
      // Once begun, a step off is finished, whatever the keys do.
      if (glide(o.to, Math.max(1.4, v * .8) * dt)) {
        this.on = null; this.left = l; this.ground = true; this.safe = [...this.at] as Vec3; this.look(true); this.fit(2);
      }
    } else {
      let go = this.way(l, want, look);
      // One who has just stepped on goes on the way he came, looking wherever,
      // until he lets the key go or his look says the same.
      if (o.held) { if (v < .05 || go === o.held) o.held = 0; else if (go) go = o.held; }
      // A hang that is not reached yet is reached first: so one is never pulled.
      const t = Math.max(0, Math.min(L, o.t + go * Math.min(2.2, v * CLIMB) * dt)), end = go > 0 && t >= L ? 1 : go < 0 && t <= 0 ? 0 : -1; o.t = t;
      const there = glide(this.hang(l, t), Math.max(2.6, v) * dt);
      if (there && end >= 0) o.to = this.floors(l)[end as 0 | 1];
    }
    const to = this.at[2] + EYE; this.eye += (to - this.eye) * (1 - Math.exp(-dt * 16));
    this.moving = !!this.on?.to || Math.hypot(...this.at.map((c, i) => c - from[i])) > 1e-5 || Math.abs(this.eye - to) > .001;
  }
  still() { if (this.on) return !this.moving; return this.ground &&!this.speed[0] && !this.speed[1] && Math.abs(this.at[2] + EYE - this.eye) < .001; }
}

// Nearest point of a triangle, after Ericson, Real-Time Collision Detection 5.1.5.
function closest(T: number[], i: number, x: number, y: number, z: number): Vec3 {
  const ax = T[i], ay = T[i + 1], az = T[i + 2], bx = T[i + 3], by = T[i + 4], bz = T[i + 5], cx = T[i + 6], cy = T[i + 7], cz = T[i + 8];
  const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
  const d1 = ux * (x - ax) + uy * (y - ay) + uz * (z - az), d2 = vx * (x - ax) + vy * (y - ay) + vz * (z - az);
  if (d1 <= 0 && d2 <= 0) return [ax, ay, az];
  const d3 = ux * (x - bx) + uy * (y - by) + uz * (z - bz), d4 = vx * (x - bx) + vy * (y - by) + vz * (z - bz);
  if (d3 >= 0 && d4 <= d3) return [bx, by, bz];
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const t = d1 / (d1 - d3); return [ax + ux * t, ay + uy * t, az + uz * t]; }
  const d5 = ux * (x - cx) + uy * (y - cy) + uz * (z - cz), d6 = vx * (x - cx) + vy * (y - cy) + vz * (z - cz);
  if (d6 >= 0 && d5 <= d6) return [cx, cy, cz];
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const t = d2 / (d2 - d6); return [ax + vx * t, ay + vy * t, az + vz * t]; }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const t = (d4 - d3) / (d4 - d3 + d5 - d6); return [bx + (cx - bx) * t, by + (cy - by) * t, bz + (cz - bz) * t]; }
  const k = 1 / (va + vb + vc), s = vb * k, t = vc * k; return [ax + ux * s + vx * t, ay + uy * s + vy * t, az + uz * s + vz * t];
}
