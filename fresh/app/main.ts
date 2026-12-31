// The page: load the ship, look round it, walk its decks, ask any part what
// it is.
//
//   fresh.html                 begins with the title (voyage.ts)
//   fresh.html?pack=<folder under public/>#<view>
//   fresh.html?tour            begins the review tour (tour.ts)
//   fresh.html?t=<seconds since the collision>&rate=<1, 10, 60 or 300>&lamps&eye=x,y,z&look=x,y,z
// `lamps` keeps them burning after 02:18.
//   fresh.html?knots=0&smoke=0  she lies still before the blow, without smoke (under-way.ts)
//   fresh.html?folk             with everybody who was aboard, each in his room or at his work (folk.ts)
//   fresh.html?people=160       with so many people on the open decks (people.ts)
//   fresh.html?paper=<id>     begins with a paper of the purser's office in hand (papers/)
import {Renderer, cameraFor, type View, type Room} from './renderer';
import {Folk} from './folk';
import {HAZE} from '../ship/daylight.mjs';
import {Walker, EYE} from './walker';
import {beside, within} from './beside';
import {Notes} from './notes';
import {Tour} from './tour';
import {Compare} from './compare';
import {Voyage} from './voyage';
import {asked as askedWay, underWay} from './under-way';
import {hint, paperNear, papersHere, read, reading} from './papers/near';
import type {Vec3} from '../../src/engine/math';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('view'), card = $('card'), status = $('status'), plan = $<HTMLCanvasElement>('plan');
const assetBase = ((import.meta as any).env?.VITE_ASSET_BASE ?? '').replace(/\/$/, '');
const defaultPack = (import.meta as any).env?.VITE_DEFAULT_PACK || 'fresh-draft';
if (assetBase) { Renderer.packed = `${assetBase}/fresh/tex/`; Folk.base = `${assetBase}/fresh-people/`; Folk.patchShard = 256 * 1024 * 1024; }
const pack = (new URLSearchParams(location.search).get('pack') ?? defaultPack).replace(/[^a-z0-9-]/g, '');
const r = new Renderer(), keys = new Set<string>(), WIDE = 75;
let walker: Walker, yaw = 0, pitch = 0, eye: Vec3 = [0, 0, 0], fov = WIDE, fixed: View | null = null, walking = true, playing = false, zoom = false, dirty = 4, views: Record<string, View> = {}, deck = '', rooms: Room[] = [];
const DECKS = ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'orlop', 'tankTop'], SAY: Record<string, string> = {boat: 'Boat', orlop: 'Orlop', lowerOrlop: 'Lower orlop', tankTop: 'Engines'};

const direction = (): Vec3 => [Math.cos(pitch) * Math.cos(yaw), Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch)];
// The head stays upright while the ship leans under it.
const up = (): Vec3 => r.flooding && r.flood ? r.flood.up() : [0, 0, 1];
function lean(d: Vec3, u = up()): Vec3 {
  const l = Math.hypot(1, u[0] / u[2]), x: Vec3 = [1 / l, 0, -u[0] / u[2] / l], y: Vec3 = [u[1] * x[2] - u[2] * x[1], u[2] * x[0] - u[0] * x[2], u[0] * x[1] - u[1] * x[0]];
  return [0, 1, 2].map(i => x[i] * d[0] + y[i] * d[1] + u[i] * d[2]) as Vec3;
}
// A view from outside belongs to the sea, not to the ship: as she goes down by
// the head it stays where it was over the water. Tied to her, it went under.
const DRY = 10.35, MID = 134; // her sea level when whole; about where she turns
function afloat(v: View): View {
  if (!r.flooding || !r.flood) return v;
  const [x, y, z] = v.eye, out = Math.abs(y) > 15 || x < -4 || x > 266;
  if (!out) return {...v, up: v.up ?? up()};
  const at = (p: Vec3): Vec3 => { const d = lean([p[0] - MID, p[1], p[2] - DRY]); return [MID + d[0], d[1], r.flood!.sea(MID, 0) + d[2]]; };
  return {...v, eye: at([x, y, z]), up: lean(v.up ?? [0, 0, 1]), ...(v.target && {target: at(v.target)}), ...(v.forward && {forward: lean(v.forward)})};
}
// Out on the water one stays over the water while she heaves and rolls (motion.ts).
const view = (): View => r.onSea(placed());
const placed = (): View => {
  if (fixed) return afloat(fixed);
  const d = lean(direction()); return {name: '', eye, target: [eye[0] + d[0], eye[1] + d[1], eye[2] + d[2]], up: up(), fov};
};

function look(v: View) {
  eye = [...v.eye] as Vec3; fov = v.fov ?? 62; moved = [0, 0];
  const f = v.forward ?? [v.target![0] - eye[0], v.target![1] - eye[1], v.target![2] - eye[2]];
  yaw = Math.atan2(f[1], f[0]); pitch = Math.asin(f[2] / Math.hypot(...f));
}
// The look one has chosen: 1 the film, 0 neutral. A view may ask for its own,
// and one that matches a photograph is grey or plain whatever is chosen.
let grade = localStorage.getItem('fresh-look') === 'neutral' ? 0 : 1;
function setTone(t: string) {
  if (t !== 'grey') { grade = t === 'film' ? 1 : 0; localStorage.setItem('fresh-look', t); r.look.grade = grade; }
  r.look.grey = t === 'grey'; r.look.auto = true; sync(); dirty = 90;
}
// Cluster lamps of the holds (ship/trades/hold-lamps.mjs). Dark until somebody throws the
// switch of their plug box, or opens a view that is lit by one. The last on comes first.
let burning: string[] = [];
const plugOf = (at: Vec3) => r.works?.list.find(m => m.kind.startsWith('prop/cargo-plug') && Math.hypot(m.at[0] - at[0], m.at[1] - at[1]) < .3 && Math.abs(m.at[2] - at[2]) < 1);
function burn(ids: string[]) {
  const S = r.pack?.lamps ?? []; burning = ids;
  S.forEach(l => { if (!l.hand) return; const m = plugOf(l.hand.at); if (m) r.works.put(m, m.W.at(ids.includes(l.hand.id) ? m.W.drives.main.to : m.W.drives.main.from)); });
  // The sea over a plug box puts its lamp out.
  const dry = (at: Vec3) => { const w = r.flooding && r.flood ? r.flood.at(...at) : null; return !w || w.top < at[2]; };
  r.burn(ids.map(id => S.findIndex(l => l.hand?.id === id)).filter(i => i >= 0 && dry(S[i].hand!.at))); dirty = Math.max(dirty, 40);
}
// The boxes hang where cargo is worked from the top of the pile, so one may stand well below them.
function throwPlug(): string {
  const d = direction(), long = Math.hypot(d[0], d[1]) || 1, far = (at: Vec3) => { const x = at[0] - eye[0], y = at[1] - eye[1], l = Math.hypot(x, y); return l < 3.2 && Math.abs(at[2] - eye[2]) < 4.5 && (l < 1 || (x * d[0] + y * d[1]) / (l * long) > .5) ? l : Infinity; };
  // Not through a wall or a deck: the place looked for lies a little before the box, on the side of its lamp.
  const seen = (q: {p: Vec3; hand?: {at: Vec3}}) => { const at = q.hand!.at, x = q.p[0] - at[0], y = q.p[1] - at[1], m = Math.hypot(x, y) || 1, v = [at[0] + .16 * x / m - eye[0], at[1] + .16 * y / m - eye[1], at[2] - eye[2]], n = Math.hypot(...v) || 1; return !r.solid.cast(eye, v.map(c => c / n) as Vec3, n, false /* goods do not hide it: one climbs over them */); };
  const l = r.pack.lamps.filter(q => q.hand && far(q.hand.at) < Infinity && seen(q)).sort((a, b) => far(a.hand!.at) - far(b.hand!.at))[0]; if (!l?.hand) return '';
  const id = l.hand.id, on = !burning.includes(id); burn(on ? [id, ...burning] : burning.filter(k => k !== id));
  return `${l.hand.name}: ${!on ? 'switched off' : r.look.lamp > 0 && r.burning.length ? 'switched on' : 'no current'}`;
}
function go(name: string) {
  const v = views[name]; if (!v) return; voyage?.yield(); if (v.hand || fixed?.hand) burn(v.hand ? [v.hand] : []);
  fixed = v; look(v);
  const film = v.grey ? 0 : v.grade ?? grade;
  Object.assign(r.look, {grade: film, sun: v.sun ?? null, mood: v.mood ?? '', auto: film > 0 || v.exposure === undefined,exposure: v.exposure ?? r.look.exposure, day: r.flooding ? .004 : v.day ?? 1, lamp: v.lamp ?? 1, grey: v.grey ?? false, contrast: v.contrast ?? 1.08, haze: v.haze ?? HAZE});
  r.cut(); shownAt = -1; sync(); history.replaceState(null, '', '#' + name); dirty = 60; // the eye is used to the light there at once
}
// The nearest floor of a deck beside a point where there may be none: a shaft, or a gap between the rooms.
function floorBy(d: string, x: number, y: number, z: number): Vec3 | null {
  return beside(walker, [x, y, z], rooms.filter(m => m.shaft && m.d === d).map(m => m.ring)) ? [walker.at[0], walker.at[1], walker.at[2] + EYE] : null;
}
function toRoom(m: Room, [x, y]: number[] = m.at) {
  // The build has found the clearest place to stand in each room. A shaft has none: one stands beside it and looks at it.
  const by = m.shaft && floorBy(m.d, x, y, m.at[2]);
  look({name: m.name, eye: by || m.eye, target: by ? [m.at[0], m.at[1], by[2] - .2] : m.target, fov: WIDE}); stand();
  if (by) say(`${m.name} is a shaft. You are on the nearest floor beside it.`);
  Object.assign(r.look, {auto: true, mood: ''}); r.cut(); sync(); dirty = 60; canvas.focus();
}
function say(t: string) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(saying); saying = window.setTimeout(() => e.classList.remove('on'), 2600); }
let saying = 0, moved: [number, number] = [0, 0];
// Walk from here, or fly where there is no deck to stand on.
function walk(on: boolean) {
  walking = on && walker.place(eye); if (walking) eye = [walker.at[0], walker.at[1], walker.eye];
  $('walk').setAttribute('aria-pressed', String(walking));
  if (on && !walking) say('No deck below, so you are flying. Press V over a deck to walk.');
}
// Leave a set view and take over from where it stood.
let prefer = true;
function free() { if (!fixed) return; fixed = null; walk(prefer); chosen(); sync(); }
function stand() { fixed = null; prefer = true; walk(true); chosen(); }
// A photograph's view keeps its own look only while one stands in it.
function chosen() { if (r.look.grade !== grade || r.look.grey) { r.look.grade = grade; r.look.grey = false; r.look.auto = true; } }
function sync() {
  for (const k of ['exposure', 'day', 'lamp'] as const) $<HTMLInputElement>(k).value = String(k === 'exposure' ? Math.log2(r.look[k]) : r.look[k]);
  $<HTMLSelectElement>('tone').value = r.look.grey ? 'grey' : r.look.grade ? 'film' : 'neutral'; $<HTMLInputElement>('auto').checked = r.look.auto;
  $('night').setAttribute('aria-pressed', String(r.look.day < .1));
  document.querySelectorAll<HTMLButtonElement>('#places button').forEach(b => b.setAttribute('aria-pressed', String(views[b.dataset.view!] === fixed)));
}

function rayAt(x: number, y: number) {
  const w = canvas.clientWidth, h = canvas.clientHeight, c = cameraFor(view(), w, h), V = c.view, P = c.proj;
  const sx = ((x / w * 2 - 1) + P[8]) / P[0], sy = ((1 - y / h * 2) + P[9]) / P[5];
  const d = [0, 1, 2].map(i => V[i * 4] * sx + V[i * 4 + 1] * sy - V[i * 4 + 2]), l = Math.hypot(...d);
  return {o: c.eye, d: d.map(v => v / l) as Vec3};
}
const says: Record<string, string> = {measured: 'Measured from the plans', photograph: 'Read from photographs', sister: 'Known from the sister ship', maker: 'After its maker’s or a purchase record', similar: 'After a similar ship of the time', film: 'After the 1997 film', inferred: 'Inferred', unresolved: 'Unresolved'};
async function tell(x: number, y: number) {
  const {o, d} = rayAt(x, y), hit = r.cast(o, d);
  card.replaceChildren(); card.hidden = !hit;
  if (!hit) return;
  await r.ensureMeta();
  const p = r.pack.parts[hit.part], kind = hit.kind ? r.pack.kinds.parts[r.pack.kinds.list[hit.kind].part] : null, main = kind ?? p, up = kind ? p : r.pack.parts.find(q => q.id === p.parent);
  const add = (tag: string, text: string, cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; card.append(e); };
  add('h2', main.name); add('p', says[main.status] + (main.ship === 'Titanic' ? '' : ` (${main.ship})`), 'status ' + main.status); add('p', main.evidence);
  if (main.note) add('p', main.note);
  if (up) add('p', 'Part of: ' + up.name, 'quiet');
  add('p', o.map((v, i) => (v + d[i] * hit.t).toFixed(2)).join(', ') + ' m', 'quiet');
}

// --- rooms and the deck plan -------------------------------------------------
const planBox = {x0: -12, x1: 262, y: 16.5};
function levelOf(z: number) {
  let best = 'boat', gap = 1e9;
  for (const m of rooms) { const g = z - EYE - m.lo[2]; if (g > -1.7 && g < gap && Math.hypot(m.at[0] - eye[0], m.at[1] - eye[1]) < 45) { gap = g; best = m.d; } }
  return best;
}
function drawPlan() {
  if (!rooms.length || !plan.clientWidth) return;
  const k = devicePixelRatio, w = plan.clientWidth, h = plan.clientHeight, c = plan.getContext('2d')!;
  if (plan.width !== w * k) { plan.width = w * k; plan.height = h * k; }
  c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, w, h);
  const s = w / (planBox.x1 - planBox.x0), X = (x: number) => (x - planBox.x0) * s, Y = (y: number) => h / 2 - y * Math.min(s, h / 2 / planBox.y) * 1;
  const outline = r.pack.plans?.[deck] as [number, number][] | undefined;
  if (outline) { c.beginPath(); outline.forEach(([x, y], i) => i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))); c.closePath(); c.fillStyle = '#ffffff12'; c.fill(); c.strokeStyle = '#ffffff50'; c.lineWidth = 1; c.stroke(); }
  c.lineWidth = .6; c.strokeStyle = '#ece8dd90'; c.fillStyle = '#ece8dd18';
  for (const m of rooms) if (m.d === deck || deck === 'orlop' && m.d === 'lowerOrlop') { c.beginPath(); m.ring.forEach(([x, y], i) => i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = '#e2b65a'; c.strokeStyle = '#e2b65a'; c.lineWidth = 2;
  c.beginPath(); c.arc(X(eye[0]), Y(eye[1]), 4, 0, 7); c.fill();
  c.beginPath(); c.moveTo(X(eye[0]), Y(eye[1])); c.lineTo(X(eye[0]) + 13 * Math.cos(yaw), Y(eye[1]) - 13 * Math.sin(yaw)); c.stroke();
}
function setDeck(d: string) { if (d === deck) return; deck = d; document.querySelectorAll<HTMLButtonElement>('#planHead button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.deck === d))); }
function planPoint(e: PointerEvent) {
  const b = plan.getBoundingClientRect(), s = b.width / (planBox.x1 - planBox.x0);
  return [planBox.x0 + (e.clientX - b.left) / s, (b.height / 2 - (e.clientY - b.top)) / Math.min(s, b.height / 2 / planBox.y)];
}
plan.addEventListener('pointermove', e => { const [x, y] = planPoint(e), m = rooms.find(m => m.d === deck && within(m.ring, x, y)); $('planName').textContent = m ? m.name : ''; });
plan.addEventListener('pointerdown', e => {
  const [x, y] = planPoint(e), m = rooms.find(m => m.d === deck && within(m.ring, x, y));
  if (m) { toRoom(m, [x, y]); return; }
  const any = rooms.filter(m => m.d === deck).sort((a, b) => Math.hypot(a.at[0] - x, a.at[1] - y) - Math.hypot(b.at[0] - x, b.at[1] - y))[0];
  if (any) { eye = floorBy(deck, x, y, any.at[2]) ?? [x, y, any.at[2] + EYE]; pitch = 0; fov = WIDE; stand(); r.look.auto = true; sync(); dirty = 60; }
});
$('find').addEventListener('input', e => {
  const q = (e.target as HTMLInputElement).value.trim().toLowerCase().split(/\s+/).filter(Boolean), out = $('found');
  out.replaceChildren();
  if (!q.length) return;
  for (const m of rooms.filter(m => q.every(t => `${m.name} ${m.purpose} ${SAY[m.d] ?? m.d} deck`.toLowerCase().includes(t))).slice(0, 40)) {
    const b = document.createElement('button'); b.textContent = `${m.name} · ${SAY[m.d] ?? m.d + ' deck'}`; b.onclick = () => toRoom(m); out.append(b);
  }
});

// --- hands -------------------------------------------------------------------
// First person. A click takes the mouse: it looks round, W A S D walk, Esc
// gives it back with the panels. Where the mouse cannot be taken, hold a
// button and move it: right turns right and up looks up, just the same.
const mouse = $<HTMLInputElement>('mouse'); mouse.value = localStorage.getItem('fresh-mouse') ?? '1';
mouse.addEventListener('input', () => localStorage.setItem('fresh-mouse', mouse.value));
// Some browsers, the one inside an editor for instance, do not let a page have
// the mouse. There the view follows the pointer as it moves, no button held.
let refused = false; const edge = [0, 0];
function play(on: boolean) {
  playing = on; zoom = false; edge[0] = edge[1] = 0; keys.clear(); document.body.classList.toggle('playing', on); canvas.style.cursor = on ? 'none' : '';
  if (on) free(); else voyage?.show();
  dirty = 20;
}
function turn(dx: number, dy: number) {
  if (tour?.leads && !tour.nudge(dx, dy)) return;
  free();
  const k = .0022 * +mouse.value * fov / WIDE; yaw -= dx * k; pitch = Math.max(-1.55, Math.min(1.55, pitch - dy * k)); dirty = 40;
}
async function take() {
  canvas.focus();
  // Raw movement, without the speeding up that Windows adds, if it is to be had.
  try { await (canvas.requestPointerLock as any)({unadjustedMovement: true}); }
  catch { try { await canvas.requestPointerLock(); } catch {
    // Browsers make one wait a second after Escape before they give the mouse again.
    if (had) say('Click once more to walk.'); else { refused = true; play(true); }
  } }
}
let had = false;
document.addEventListener('pointerlockchange', () => {
  const on = document.pointerLockElement === canvas; if (on) { had = true; refused = false; } play(on);
});
canvas.addEventListener('mousedown', e => {
  if (playing) { if (e.button === 0) tell(canvas.clientWidth / 2, canvas.clientHeight / 2); return; }
  if (e.button === 0 && !voyage?.holds) void take();
});
let pointer: [number, number] | null = null; // where the mouse last was over the picture
canvas.addEventListener('pointermove', e => { pointer = [e.offsetX, e.offsetY]; });
window.addEventListener('mousemove', e => {
  // A browser now and then reports one huge jump. Nobody turns like that.
  if (!playing) return;
  if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) turn(e.movementX, e.movementY);
  if (refused) { const push = (v: number, n: number) => v < n * .06 ? -1 : v > n * .94 ? 1 : 0; edge[0] = push(e.clientX, innerWidth); edge[1] = push(e.clientY, innerHeight); }
});
document.addEventListener('mouseleave', () => { edge[0] = edge[1] = 0; });
window.addEventListener('blur', () => { keys.clear(); if (refused && playing) play(false); });
canvas.addEventListener('contextmenu', e => e.preventDefault());
// A paper of the purser's office is taken up: the walk stops, and goes on from the same spot.
const takePaper = (id: string) => { keys.clear(); loose(); void read(id, say, () => { keys.clear(); canvas.focus({preventScroll: true}); dirty = Math.max(dirty, 4); }); };
const typing = (e: KeyboardEvent) => reading || (e.target as HTMLElement).matches?.('input[type=search], textarea') || !!notes?.open || !!document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey;
window.addEventListener('keydown', e => {
  if (typing(e)) return;
  if (/^(Arrow|Space)/.test(e.code) && (playing || document.activeElement === canvas || document.activeElement === document.body)) e.preventDefault();
  // A button that has the focus answers Enter itself.
  if (!e.repeat && tour?.on && !(e.code === 'Enter' && (e.target as HTMLElement).tagName === 'BUTTON') && tour.key(e.code)) { e.preventDefault(); dirty = 40; return; }
  if (!tour?.on && voyage?.key(e)) { dirty = Math.max(dirty, 20); return; }
  keys.add(e.code); if (e.repeat) return;
  if (e.code === 'KeyF' && notes) { e.preventDefault(); flag(); return; }
  if (e.code === 'KeyZ') { zoom = true; dirty = 40; }
  if (e.code === 'KeyL') film();
  if (e.code === 'KeyE' && walking) { const p = paperNear(r.pack.stands, eye, direction()); if (p) { e.preventDefault(); takePaper(p.id); return; } }
  if (e.code === 'KeyE' && walking && r.works) { const said = throwPlug(), m = said ? null : r.works.near(eye, direction()); if (said) say(said); else if (m && !m.kind.startsWith('prop/cargo-plug')) say(r.works.next(m)); if (said || m) dirty = Math.max(dirty, 20); }
  if (e.code === 'Escape' && refused && playing) play(false);
});
window.addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyZ') { zoom = false; dirty = 40; } });
function flag() { if (tour.leads && !tour.comparing) tour.free(); notes.start(); }
function film() { const t = r.look.grey || !r.look.grade ? 'film' : 'neutral'; setTone(t); say(t === 'film' ? 'Colours of the film' : 'Neutral colours'); }
window.addEventListener('resize', () => { dirty = 4; });
for (const k of ['exposure', 'day', 'lamp'] as const) $(k).addEventListener('input', e => { const v = +(e.target as HTMLInputElement).value; r.look[k] = k === 'exposure' ? 2 ** v : v; if (k === 'exposure') r.look.auto = false; sync(); dirty = 60; });
$('tone').addEventListener('change', e => setTone((e.target as HTMLSelectElement).value));
$('auto').addEventListener('change', e => { r.look.auto = (e.target as HTMLInputElement).checked; dirty = 60; });
$('walk').onclick = () => { const on = prefer = !walking || !!fixed; fixed = null; walk(on); sync(); dirty = 60; void take(); };
$('night').onclick = () => { const on = r.look.day < .1; r.look.day = on ? 1 : .004; r.look.auto = true; sync(); dirty = 90; };

// --- the night she sank ------------------------------------------------------
// It is played back, so the clock may stop, jump, run fast or go backwards.
let running = false, shownAt = -1; const OUT = new URLSearchParams(location.search).has('lamps') ? Infinity : 9480; // the lamps fail at 02:18
function clock(t: number) { const s = Math.floor(t + 23 * 3600 + 40 * 60) % 86400; return [s / 3600, s / 60 % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':'); }
async function sinking(on: boolean) {
  if (on && !r.flood && r.hasFlood) {
    say('Loading the sinking…');
    await r.ensureFlood();
    if (r.flood) { r.works.sea = t => r.flood!.poseAt(t); r.works.mains = () => r.look.lamp > 0; $<HTMLInputElement>('when').max = String(r.flood.end); }
  }
  if (!r.flood || r.flooding === on) return;
  r.flooding = on; running = on; $('sink').setAttribute('aria-pressed', String(on)); if (on && r.look.day > .1) $('night').click();
  if (!on) { r.doors.flood(r.flood.doors, null); r.works.night(null, wetAt); r.look.lamp = 1; } shownAt = -1; tellTime(); dirty = 60;
}
// When the water comes as high as this point: floats let go by it.
function wetAt(p: Vec3, after: number) {
  const f = r.flood!, was = f.time; let at = Infinity;
  for (f.time = after; f.time <= f.end; f.time += 5) { const w = f.at(...p); if (w && w.top >= p[2]) { at = f.time; break; } }
  f.time = was; return at;
}
function tellTime() {
  const f = r.flood!; $('run').textContent = running ? 'Hold' : 'Run'; if (f.time === shownAt) return;
  shownAt = f.time; $('clock').textContent = clock(f.time); $<HTMLInputElement>('when').value = String(f.time);
  if (r.flooding) { r.doors.flood(f.doors, f.time); r.works.night(f.time, wetAt); r.look.lamp = f.time >= OUT ? 0 : 1; }
  if (burning.length) burn(burning);
}
async function seek(t: number) { if (!r.flood && r.hasFlood) await sinking(true); if (!r.flood) return; await sinking(true); r.flood.seek(t); tellTime(); dirty = 40; }
$('sink').onclick = () => sinking(!r.flooding);
$('run').onclick = () => { if (!r.flooding) sinking(true); else running = !running; tellTime(); dirty = 20; };
$('when').addEventListener('input', e => seek(+(e.target as HTMLInputElement).value));
// Water slows whoever wades in it.
const wading = () => { const w = r.flooding ? r.flood!.at(eye[0], eye[1], eye[2] - EYE + .1) : null, d = w ? w.top - (eye[2] - EYE) : 0; return 1 / (1 + 1.6 * Math.max(0, Math.min(1.6, d - .1))); };

// Keep the picture moving evenly. If frames take too long the picture is drawn
// a little smaller and spread over the window, and grows back when it can.
const SIZES = [1, .85, .72, .6], MOST = 2560 * 1440;
let size = 0, slow = 0, quick = 0, patience = 240, grew = 1e9;
// `gap` is the time since the last picture. The time the card reports comes in
// late when the browser is busy, so only frames really missed count against it.
function pace(gap: number) {
  if (gap > 200) return; // the page was hidden or still
  grew++;
  slow = gap > 21 && r.latency > 15 ? slow + 1 : Math.max(0, slow - .25);
  quick = size && gap < 21 ? quick + 1 : 0;
  // Growing back too early costs a stutter, so wait longer after each failure.
  if (slow > 12 && size < SIZES.length - 1) { size++; if (grew < 300) patience = Math.min(7200, patience * 3); slow = quick = 0; } else if (quick > patience) { size--; grew = 0; slow = quick = 0; }
}
const within3 = (m: Room) => eye[2] > m.lo[2] && eye[2] < m.hi[2] + .4 && eye[0] > m.lo[0] && eye[0] < m.hi[0] && eye[1] > m.lo[1] && eye[1] < m.hi[1] && within(m.ring, eye[0], eye[1]);

// --- the owner's word --------------------------------------------------------
// F and the review tour: notes.ts, tour.ts. Both begin when the ship is there.
let notes!: Notes, tour!: Tour, compare!: Compare, voyage: Voyage | undefined;
const loose = () => { const was = playing; if (document.pointerLockElement === canvas) document.exitPointerLock(); if (was) play(false); return was; };
// The helm of the earlier game (voyage.ts) and what it may do here.
function board() {
  const put = (e?: Vec3, y?: number, p?: number) => { fixed = null; if (e) eye = [...e]; if (y !== undefined) yaw = y; if (p !== undefined) pitch = p; fov = WIDE; moved = [0, 0]; Object.assign(r.look, {auto: true, mood: ''}); chosen(); dirty = 90; };
  voyage = new Voyage({
    r, canvas, views, rooms, rate: $<HTMLSelectElement>('rate'), release: loose, say, flag, film, tour: () => { void tour.start(); },
    here: () => ({eye, yaw, pitch, deck, room: rooms.find(within3), playing, ladder: walking && !!walker.on}),
    stand: (e, y, p) => { put(e, y, p); r.cut(); prefer = true; walk(true); sync(); return walking; },
    fly: (e, y, p) => { put(e, y, p); prefer = false; walk(false); sync(); },
    show: v => { fixed = v; walking = false; dirty = Math.max(dirty, 3); }, toRoom,
    day: on => { if (r.look.day < .1 === on) $('night').click(); },
    running: () => running, run: on => { running = on; tellTime(); dirty = 20; }, seek, intact: () => sinking(false),
    wet: p => wetAt(p, 0), clock, hour: day => r.works.clocks.now(day),
  });
}
function review() {
  compare = new Compare(canvas, v => { fixed = v; walking = false; look(v); r.look.sun = v.sun ?? null; dirty = 40; });
  notes = new Notes({
    r, pack, canvas, view, say,
    aim: () => compare.pair && compare.at ? compare.at : playing || compare.pair || !pointer ? [canvas.clientWidth / 2, canvas.clientHeight / 2] : pointer, ray: rayAt,
    room: () => { const m = rooms.find(within3); return m ? {id: m.id, name: m.name, deck: m.d} : null; },
    pose: () => { const v = placed(), f = v.forward ?? (v.target ?? eye).map((q, i) => q - v.eye[i]); return {eye: v.eye.map(q => +q.toFixed(3)), yaw: +Math.atan2(f[1], f[0]).toFixed(4), pitch: +Math.asin(f[2] / (Math.hypot(...f) || 1)).toFixed(4), fov: +fov.toFixed(1), walking, view: fixed ? Object.keys(views).find(k => views[k] === fixed) : undefined, ...(compare.pair && {photo: {id: compare.pair.id, piece: compare.crop.map(Math.round), way: compare.mode}})}; },
    time: () => r.flooding && r.flood ? r.flood.time : null,
    hold: loose,
    take: () => { void take(); },
    back: n => {
      if (tour.on) tour.end(); voyage?.yield(); const c = n.camera; if (n.look?.sinking != null) seek(n.look.sinking); else if (r.flooding) sinking(false);
      if (c.view && views[c.view]) go(c.view); else { fixed = null; eye = [...c.eye] as Vec3; yaw = c.yaw; pitch = c.pitch; fov = c.fov; walking = false; moved = [0, 0]; prefer = !!c.walking; walk(prefer); }
      if (n.look) Object.assign(r.look, {day: n.look.day, lamp: n.look.lamp ?? 1, auto: true}); sync(); dirty = 90;
    },
  });
  tour = new Tour({
    r, notes, views, compare, say, loose, begin: () => voyage?.yield(), ready: () => r.settled() && !r.busy(),
    put: p => { fixed = null; walking = false; eye = p.eye; yaw = p.yaw; pitch = p.pitch; fov = p.fov; moved = [0, 0]; },
    stand: () => { stand(); sync(); dirty = 60; },
    light: (day, mood, plain) => { if (r.flooding) sinking(false); Object.assign(r.look, {day, lamp: 1, mood, auto: true, grade: plain ? 0 : grade, grey: false, contrast: 1.08, haze: HAZE}); r.cut(); sync(); dirty = 90; },
  });
}
// While others work on the ship, the server tells every open page to load anew.
// Not under the feet of somebody who is looking round, nor in the middle of a word.
const hot = (import.meta as any).hot, stay = () => { if (playing || notes?.open || tour?.on) { say('The page has been improved meanwhile. Reload when it suits you.'); throw Error('not now: somebody is looking round'); } };
hot?.on('vite:beforeFullReload', stay); hot?.on('vite:ws:disconnect', stay);

const wished = askedWay(new URLSearchParams(location.search));
// Does anything of her way through the sea show from here? Not under the water line, but for steam.
const passes = () => { const e = fixed?.eye ?? eye; return (r.ordered > 0 || r.smoke) && (e[2] > 9 || Math.abs(e[1]) > 14.5 || e[0] < -8 || e[0] > 258 || !!r.plume?.names.length); };
let last = 0, planAt = 0;
function tick(now: number) {
  if (!r['taking']) { const w = underWay(wished, fixed); r.ordered = w.knots; r.smoke = w.smoke; } // a finished picture has a way of its own, shot() below, and a clock of its own: the last turn of this loop moved on the sea in the film's first shot
  const gap = now - last, dt = Math.min(.05, gap / 1000); last = now;
  const on = (...k: string[]) => +k.some(v => keys.has(v)), f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), s = on('KeyD') - on('KeyA'), spin = on('ArrowLeft') - on('ArrowRight'), u = on('Space', 'KeyE') - on('KeyC', 'KeyQ') /* E is a lever for one who walks; only a flyer rises by it */, fast = on('ShiftLeft', 'ShiftRight');
  if (tour?.leads && (f || s || spin || u)) tour.free();
  if (!tour?.on) voyage?.step(now, dt);
  // By the clock, not by pictures: on a slow machine the curtain must lift too.
  if (tour?.step(Math.min(1, gap / 1000))) dirty = Math.max(dirty, 3);
  if (f || s || spin) { free(); dirty = 40; }
  if (r.flooding && r.flood) {
    if (running && !notes?.open) { r.flood.seek(r.flood.time + dt * +$<HTMLSelectElement>('rate').value); if (r.flood.time >= r.flood.end) running = false; tellTime(); }
    r.time += dt; dirty = Math.max(dirty, 2);
  } else if (!r['taking'] && (r.stirring || passes())) { r.time += dt; dirty = Math.max(dirty, 1); } // a fire close by burns on, and so does her smoke

  if (spin) yaw += spin * 2 * dt;
  // Machines: G turns the one within reach, H turns it back, with Shift six
  // times as fast as men did; B takes its next lever (above).
  const wind = on('KeyG') - on('KeyH'), it = wind ? r.works.near(eye, direction()) : null;
  if (it) { r.works.turn(it, wind * dt * (fast ? 6 : 1)); say(r.works.says(it)); dirty = Math.max(dirty, 3); }
  if (r.works.step(dt, eye)) dirty = Math.max(dirty, 2);
  // A mouse that is not captured stops at the edge of the window; keep turning there.
  if (playing && refused && (edge[0] || edge[1])) turn(edge[0] * 900 * dt, edge[1] * 500 * dt);
  if (!fixed && !tour?.leads && !notes?.open) { // under a note the picture stands still
    const want = zoom ? 28 : WIDE; if (Math.abs(fov - want) > .05) { fov += (want - fov) * (1 - Math.exp(-dt * 14)); dirty = Math.max(dirty, 3); }
    const c = Math.cos(yaw), q = Math.sin(yaw), n = Math.hypot(f, s) || 1, gx = (c * f + q * s) / n, gy = (q * f - c * s) / n;
    if (walking) {
      const v = (fast ? 5.2 : 2.3) * (f || s ? wading() : 1);
      if (f || s || keys.has('Space') || !walker.still()) {
        const hung = walker.on; walker.step(dt, [gx * v, gy * v], keys.has('Space'), direction()); if (walker.on && !hung) say('Ladder: W and S go up or down by where you look · Space lets go');
        eye = [walker.at[0], walker.at[1], walker.eye]; dirty = Math.max(dirty, 10); }
      moved = [gx, gy];
    } else if (f || s || u) {
      const near = eye[2] < 31 && eye[0] > -8 && eye[0] < 258 && Math.abs(eye[1]) < 14.5, v = (fast ? 4 : 1) * (near ? 3 : 16) * dt, d = direction();
      eye = [eye[0] + (d[0] * f + q * s) * v, eye[1] + (d[1] * f - c * s) * v, eye[2] + (d[2] * f + u) * v]; moved = [gx, gy]; dirty = 40;
    }
    const feet: Vec3 = [eye[0], eye[1], eye[2] - EYE]; if (r.doors.step(dt, feet, moved)) dirty = Math.max(dirty, 3); if (r.works.pass(dt, feet, moved)) dirty = Math.max(dirty, 3);
  }
  // Do not let pictures pile up in front of the card: what one sees would
  // trail behind the hand by as many frames as are waiting.
  if (r.stream?.dirty) dirty = Math.max(dirty, 4);
  if (dirty > 0 && r.waiting <= r.queue) {
    const W = canvas.clientWidth, H = canvas.clientHeight, k = Math.min(devicePixelRatio, 2, Math.sqrt(MOST / Math.max(1, W * H))) * SIZES[size], w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    r.render(cameraFor(view(), w, h), w, h); dirty--; pace(gap);
    if (dirty === 0 && (!r.settled() || r.busy())) dirty = 2;
    if (now - planAt > 160) {
      planAt = now; const m = rooms.find(within3); if (m) setDeck(m.d); else setDeck(levelOf(eye[2]));
      $('where').textContent = [m?.name, eye[2] > 10 || m ? SAY[deck] ? SAY[deck] + (deck === 'boat' ? ' deck' : '') : deck + ' deck' : ''].filter(Boolean).join(' · ');
      if (!reading) hint(walking ? paperNear(r.pack.stands, eye, direction()) : null, say);
      if (!playing) { drawPlan(); if (r.look.auto) $<HTMLInputElement>('exposure').value = String(Math.log2(r.look.exposure)); }
    }
  }
  requestAnimationFrame(tick);
}

(async () => {
  try {
    const watch = new URLSearchParams(location.search).get('crew'), crewed = Renderer.crewed = watch === '1' || watch === 'own'; Renderer.solidMen = watch === 'own'; // people: the watch in boiler room 6 (crew.ts; own: bodies.ts), in place of those on deck
    const initQs = new URLSearchParams(location.search);
    const willOpenTitle = !location.hash.slice(1) && !initQs.has('tour') && !initQs.has('eye') && !initQs.has('t');
    const estMB = willOpenTitle ? 60 : 45;
    const barEl = document.querySelector('#loading progress') as HTMLProgressElement | null;
    const etaEl = document.getElementById('eta');
    const dl = (navigator as any).connection?.downlink as number | undefined;
    if (etaEl && dl && dl > 0) {
      const wag = Math.max(4, Math.round((estMB * 8) / dl + 3));
      etaEl.textContent = `Roughly ~${wag} s on your connection (~${estMB} MB initial download)`;
    }
    const loadT0 = performance.now();
    const onProgress = (frac: number, detail?: string) => {
      if (barEl) barEl.value = Math.max(0.03, Math.min(1, frac));
      if (etaEl) {
        if (detail) etaEl.textContent = detail;
        else if (frac > 0.08 && frac < 0.9) {
          const elapsed = (performance.now() - loadT0) / 1000;
          const rem = Math.max(2, Math.ceil((elapsed / frac) * (1 - frac) + 1.5));
          etaEl.textContent = `About ${rem} s left (~${estMB} MB initial download)`;
        }
      }
    };
    await r.start(canvas, `${assetBase}/${pack}/`, t => { status.textContent = $('stage').textContent = t; }, location.hash.slice(1), onProgress, willOpenTitle);
    walker = new Walker(r.solid);
    const qs = new URLSearchParams(location.search);
    if (crewed) { status.textContent = $('stage').textContent = 'The watch goes below'; await r.watch().catch(e => console.error(e)); }
    else if (qs.has('people')) { const n = qs.get('people'); if (n !== null && n !== '0') { status.textContent = $('stage').textContent = 'The people come aboard'; await r.crowd(Math.min(400, Math.max(1, +n || 160)), pack).catch(e => console.error(e)); } }
    else if (qs.has('folk') && qs.get('folk') !== '0') { await r.folk(t => { status.textContent = $('stage').textContent = t; }).catch(e => console.error(e)); }
    else if (qs.get('folk') !== '0' && !qs.has('nofolk')) {
      // Stream all 2,207 people on by default in the background without delaying first step!
      void r.folk(() => {}).then(() => { dirty = Math.max(dirty, 10); }).catch(e => console.warn('Folk unavailable:', e?.message ?? e));
    }
    const S = r.pack.stuart, P = r.pack.probes;
    views = {
      stuart: {name: 'Stuart photograph', group: 'Outside', eye: S.eye, forward: S.forward, up: S.up, focal: S.focal, size: S.size, crop: S.crop, exposure: 2, lamp: .1, contrast: 1.12, grade: 0},
      ...r.pack.views,
    };
    if (!r.pack.groups.some(g => g.out) && !r.stream?.meta.cells.some(c => c.out)) delete views.stuart;
    rooms = r.pack.rooms ?? [];
    r.works.clocks.day = () => r.look.day; // by it every clock in the ship knows the hour: ship/ships-time.mjs
    if (r.flood || r.hasFlood) { if (r.flood) { r.works.sea = t => r.flood!.poseAt(t); r.works.mains = () => r.look.lamp > 0; } $('sinkBox').hidden = false; $<HTMLInputElement>('when').max = String(r.flood?.end ?? r.floodEnd); }
    const by = new Map<string, HTMLElement>();
    for (const [k, v] of Object.entries(views)) {
      const g = v.group ?? 'Rooms';
      if (!by.has(g)) { const box = document.createElement('div'), h = document.createElement('h3'); h.textContent = g; box.append(h); $('places').append(box); by.set(g, box); }
      const b = document.createElement('button'); b.textContent = v.name; b.dataset.view = k; b.onclick = () => go(k); by.get(g)!.append(b, ' ');
    }
    for (const d of DECKS) { const b = document.createElement('button'); b.textContent = SAY[d] ?? d; b.dataset.deck = d; b.onclick = () => { const m = rooms.filter(m => m.d === d).sort((p, q) => Math.hypot(p.at[0] - eye[0], p.at[1] - eye[1]) - Math.hypot(q.at[0] - eye[0], q.at[1] - eye[1]))[0]; if (m) toRoom(m); }; $('planHead').append(b); }
    const name = document.createElement('span'); name.id = 'planName'; $('planHead').append(name);
    if (!rooms.length) $('planBox').hidden = true;
    void P;
    // Begin on foot on the boat deck, unless the address names a view.
    const asked = location.hash.slice(1), begin = views[asked] ? asked : views.boatdeck ? 'boatdeck' : Object.keys(views)[0];
    go(begin); if (begin !== asked) free();
    // The address may name a place and a moment of the night instead.
    const ask = new URLSearchParams(location.search), spot = (k: string) => { const v = (ask.get(k) ?? '').split(',').map(Number); return v.length === 3 && v.every(Number.isFinite) ? v as Vec3 : null; }, from = spot('eye'), to = spot('look');
    if (from && to) { fixed = null; prefer = false; look({name: '', eye: from, target: to, fov: WIDE}); walk(false); r.look.auto = true; }
    const speed = ask.get('rate'), rate = $<HTMLSelectElement>('rate'); if (speed && +speed > 0) { if (![...rate.options].some(o => o.value === speed)) rate.add(new Option(+speed + '×', speed)); rate.value = speed; }
    r.time = 100; r.shimmer = true; // smoke, as if the page had been open a while; hot air at the fire doors
    if ((r.flood || r.hasFlood) && ask.has('t')) await seek(Math.max(0, Math.min(r.flood?.end ?? r.floodEnd, +ask.get('t')! || 0)));
    sync(); review(); board(); setDeck(levelOf(eye[2]));
    // The title, unless the address already says where to go.
    if (ask.has('tour')) void tour.start(); else if (begin !== asked && !(from && to) && !ask.has('t')) voyage!.open();
    // Paint 2 full frames and wait for the GPU before fading out the loading screen
    // so the ship fades in cleanly instead of popping in after the curtain lifts.
    const W0 = canvas.clientWidth, H0 = canvas.clientHeight, k0 = Math.min(devicePixelRatio, 2, Math.sqrt(MOST / Math.max(1, W0 * H0))) * SIZES[size];
    const w0 = Math.max(2, Math.round(W0 * k0)), h0 = Math.max(2, Math.round(H0 * k0));
    if (canvas.width !== w0 || canvas.height !== h0) { canvas.width = w0; canvas.height = h0; }
    r.render(cameraFor(view(), w0, h0), w0, h0);
    r.render(cameraFor(view(), w0, h0), w0, h0);
    await r.waitReady();
    $('loading').classList.add('gone'); canvas.focus();
    if (ask.has('paper') && papersHere(r.pack.stands)) takePaper(ask.get('paper')!);
    const shipTri = r.stream ? r.stream.meta.cells.reduce((n, c) => n + c.ni / 3, 0) : r.pack.groups.reduce((n, g) => n + g.count / 3, 0);
    const tri = shipTri + r.pack.stands.reduce((n, s) => n + s.count * r.pack.kinds.list[s.kind].ranges.reduce((m, q) => m + q.count / 3, 0), 0);
    status.textContent = `${r.pack.parts.length.toLocaleString()} parts · ${(tri / 1e6).toFixed(1)}M triangles`;
    requestAnimationFrame(tick);
    (window as any).fresh = {r, notes, tour, compare, voyage, walker, go, views, rooms, toRoom, ready: true,seek, hold: () => { running = false; tellTime(); }, at: () => ({eye, yaw, pitch, walking, playing, size: SIZES[size], latency: r.latency}), keys, turn, tick,
      bench: async (w?: number, h?: number, frames?: number, only?: string[]) => (await import('./bench')).bench(r, views, w, h, frames, only),
      set(e: Vec3, t: Vec3, f = 62) { voyage?.yield(); fixed = null; look({name: '', eye: e, target: t, fov: f}); r.look.auto = true; dirty = 60; },
      // Save a finished picture beside the comparison files. `name` is a view,
      // or give a view of your own as the first argument.
      async shot(name: string | View, w = 1920, h = 1080, scale = 1, as = typeof name === 'string' ? name : 'picture', change: Partial<View> = {}) {
        const v = {...(typeof name === 'string' ? views[name] : name), ...change};
        // `night`: seconds since the ship struck. The water, the doors, the machines
        // and the light stand as they did then; the next picture without it is dry.
        if (v.night !== undefined) { if (!r.flood && r.hasFlood) await seek(v.night); if (!r.flood) throw Error('This package has no flood: node fresh/shots.mjs fresh ... --night'); await seek(v.night); running = false; v.day = .004; v.lamp = r.look.lamp; Object.assign(v, afloat(v)); } else if (r.flooding) await sinking(false);
        // A finished picture lies still, without smoke, unless the view or the address asks for them: pictures
        // of different days are laid side by side. Its clock stands too, or no two would be alike.
        const q = v as {smoke?: boolean; heat?: boolean}, was = {...r.look}, {ordered, smoke, shimmer, time} = r; r.ordered = v.knots ?? wished.knots ?? 0; r.smoke = q.smoke ?? wished.smoke ?? false; r.shimmer = q.heat ?? false; r.time = v.clock ?? (r.ordered || r.smoke ? time : 0);
        Object.assign(r.look, {sun: v.sun ?? null, auto: v.exposure === undefined, exposure: v.exposure ?? 1, day: v.day ?? 1, lamp: v.lamp ?? 1, grey: v.grey ?? false, contrast: v.contrast ?? 1.08, haze: v.haze ?? HAZE, grade: v.grade ?? 0, mood: v.mood ?? ''});
        // The film settles by its own key, unless an exposure is asked for here.
        if (v.grade && change.exposure === undefined) r.look.auto = true;
        // Machines stand at rest, or as the view or the clock says, whatever was done to them before.
        const hour = r.works.clocks.hour; r.works.clocks.hour = (v as {hour?: number}).hour ?? null; // a view may name its hour of the ship's day
        const back = r.works.hold(v.works, r.flooding ? r.flood!.time : null);
        const hands = burning; burn(v.hand ? [v.hand] : []);
        const blob = await r.picture(cameraFor(v, w, h), w, h, scale).finally(() => { r.works.clocks.hour = hour; back(); burn(hands); }), used = r.taken.exposure;
        Object.assign(r.look, was); Object.assign(r, {ordered, smoke, shimmer, time}); dirty = 4;
        const a = await fetch('/fresh-save?name=' + encodeURIComponent(as), {method: 'POST', body: blob});
        return `${await a.text()}, exposure ${used.toFixed(3)},${(r.triangles / 1e6).toFixed(2)}M triangles`;
      }};
  } catch (e) { status.textContent = $('stage').textContent = String((e as Error).message ?? e); document.querySelector('#loading progress')?.remove(); console.error(e); }
})();
