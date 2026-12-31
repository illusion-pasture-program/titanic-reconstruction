// The title, the helm and its panels: the interface of the earlier game
// (cleanTitanic2, src/walk/voyage.js) over this ship. It says which camera one
// has: on foot, round the ship, free, or led ("Cinematic").
//
// Left out because this draft has nothing behind it yet: people, lifts that
// run, the walking tours, sound and the iceberg.
import type {Package, Renderer, Room, View} from './renderer';
import {Chart, LEVELS, deckName} from './chart';
import type {Vec3} from '../../src/engine/math';
// @ts-ignore: plain JavaScript, shared with the build and the tests
import {BLOW} from '../ship/ships-time.mjs';

export type Lens = 'film' | 'orbit' | 'walk' | 'free';
export interface Helm {
  r: Renderer; canvas: HTMLCanvasElement; views: Record<string, View>; rooms: Room[]; rate: HTMLSelectElement;
  here(): {eye: Vec3; yaw: number; pitch: number; deck: string; room?: Room; playing: boolean; ladder: boolean};
  stand(eye?: Vec3, yaw?: number, pitch?: number): boolean;  // on foot here; false where there is no floor
  fly(eye?: Vec3, yaw?: number, pitch?: number): void;
  show(v: View): void;                                       // the camera is held at this view
  toRoom(m: Room): void;
  release(): void;                                           // give the mouse back to the page
  day(on: boolean): void; film(): void;                      // the light; the look of the film or neutral
  running(): boolean; run(on: boolean): void; seek(t: number): void; intact(): void;
  wet(p: Vec3): number;                                      // when the water stands at this place
  clock(t: number): string; hour(day?: number): number;      // a second of the night in words; the second of the ship's day now, or at another daylight (clocks.ts)
  say(t: string): void; flag(): void; tour(): void;
}
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const RATES = [.25, 1, 5, 15, 30, 60, 120, 300];
const EYE = 1.62;
// Where the led camera is during the night: seconds after the collision, eye and
// what it looks at. The earlier game's, from where its iceberg is out of view.
const TRACK = [[0, 199, -96, 24, 180, 0, 20], [60, 243, -161, 32, 148, -3, 18], [124, 248, -218, 25, 155, 0, 18], [1656, 171, -240, 23, 141, 0, 18], [3756, 78, -239, 32, 125, 0, 18], [6356, -1, -202, 30, 103, 0, 17], [7956, 98, -244, 17, 126, 0, 16], [9480, 195, -227, 13, 133, 0, 16]];
function led(t: number): View {
  const i = Math.max(0, TRACK.findLastIndex(p => p[0] <= t)), a = TRACK[i], b = TRACK[i + 1] ?? a, u = a === b ? 0 : (t - a[0]) / (b[0] - a[0]), w = u * u * (3 - 2 * u), c = a.map((v, j) => v + (b[j] - v) * w);
  return {name: '', eye: c.slice(1, 4) as Vec3, target: c.slice(4) as Vec3, fov: 42};
}
const TITLE: View = {name: '', eye: [322, -137, 16], target: [160, 0, 22], fov: 40};
// Places by the views of the pack. Two of them are only a place to stand.
const PLACES: [string, string][] = [['Bridge', 'room-boat-wheelhouse'], ['Forecastle', 'forecastle'], ['Boat deck', 'boatdeck'], ['A deck promenade', 'promenade'], ['Grand staircase', 'stairs'], ['After grand staircase', 'stairsAft'], ['First-class lounge', 'lounge'], ['Smoking room', 'smoking'],
  ['Dining saloon', 'dining'], ['Café Parisien', 'restaurant-cafe'], ['Parlour B-51', 'restaurant-b51'], ['Stateroom B-58', 'first-b58'], ['Gymnasium', 'gymnasium'], ['Turkish bath', 'turkish-cooling'], ['Swimming bath', 'pool'], ['Marconi room', 'room-boat-marconi'], ['Second-class library', 'second-library'], ['Third-class general room', 'second-general'],
  ['Scotland Road', 'passage-aft'], ['Mail room', 'mail-room'], ['Boiler room 6', 'boiler-room-6'], ['Engine room', 'engines'], ['After well deck', 'aftwell'], ['Poop deck', 'poop']];

export class Voyage {
  camera: Lens = 'walk'; title = false; private g: Helm; private chart: Chart; private map = localStorage.getItem('fresh-map') !== '0'; private end: (() => void) | null = null;
  private touched = 0; private shut = false; private foot: {eye: Vec3; yaw: number; pitch: number} | null = null; private round = {at: [134, 0, 18] as Vec3, yaw: -.75, pitch: .12, far: 230}; private drag: [number, number] | null = null; private mapAt = 0; private drawn = ''; private marks: [number, string][] | null = null;
  private helm = $('helm'); private panel = $<HTMLDialogElement>('sailPanel'); private box = $('sailContent'); private lens = $<HTMLSelectElement>('lens');

  constructor(g: Helm) {
    this.g = g; this.chart = new Chart(g.r.pack as Package, $<HTMLCanvasElement>('nearby'), $<HTMLCanvasElement>('shipDial'));
    const click = (id: string, f: () => void) => { $(id).onclick = f; };
    click('sail', () => this.enter(true)); click('explore', () => this.enter(false)); click('beginHere', () => this.begin(true)); click('playTime', () => this.pause()); click('timeline', () => this.timeline()); click('goPlaces', () => this.places()); click('deckPlan', () => this.plan()); click('localChart', () => this.plan()); click('more', () => this.settings()); click('recall', () => this.reveal());
    const fsBtn = $('fullScreen');
    if (fsBtn) {
      if (!document.fullscreenEnabled) fsBtn.hidden = true;
      else {
        const syncFs = () => {
          const on = !!document.fullscreenElement;
          fsBtn.setAttribute('aria-pressed', String(on));
          fsBtn.textContent = on ? 'Exit full screen' : 'Full screen';
        };
        fsBtn.onclick = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen().catch(() => {}); };
        document.addEventListener('fullscreenchange', syncFs);
        syncFs();
      }
    }
    for (const [id, text] of [['sail', 'Begin in real time as she strikes'], ['explore', 'Walk the decks in daylight']]) { const b = $(id); b.onpointerenter = b.onfocus = () => { $('openingHint').textContent = b.title || text; $('openingTime').textContent = g.clock(id === 'explore' ? g.hour(1) - BLOW : 0).slice(0, 5) + '  ·  Ship time'; }; }
    if (!g.r.flood && !g.r.hasFlood) for (const id of ['sail', 'beginHere']) { const b = $<HTMLButtonElement>(id); b.disabled = true; b.title = 'The water has not been worked out for this build yet'; }
    this.lens.onchange = () => { this.look(this.lens.value as Lens); this.lens.blur(); }; g.rate.addEventListener('change', () => { g.rate.blur(); this.show(); });
    this.panel.querySelector<HTMLButtonElement>('.panelHead button')!.onclick = () => this.panel.close();
    this.panel.onclose = () => { this.end?.(); this.end = null; this.panel.classList.remove('wide'); this.show(); g.canvas.focus({preventScroll: true}); };
    this.panel.addEventListener('click', e => { if (e.target === this.panel) this.panel.close(); });
    this.panel.addEventListener('keydown', e => { if ((e.target as HTMLElement).matches('input[type=search], textarea')) return; if (this.panel.dataset.key === e.code && !e.repeat) { e.preventDefault(); e.stopPropagation(); this.panel.close(); } });
    this.helm.addEventListener('pointermove', () => this.show()); this.helm.addEventListener('focusin', () => this.show()); this.helm.addEventListener('click', e => { if ((e.target as HTMLElement).tagName === 'BUTTON') (e.target as HTMLElement).blur(); });
    const c = g.canvas;
    c.addEventListener('pointerdown', e => {
      if (e.button === 2) { this.reveal(); return; }
      if (!this.outside || e.button) return; if (this.camera === 'film') this.takeOver(); this.drag = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); this.hide();
    });
    c.addEventListener('pointermove', e => { if (!this.drag) return; const q = this.round; q.yaw -= (e.clientX - this.drag[0]) * .005; q.pitch = Math.max(-.6, Math.min(1.5, q.pitch + (e.clientY - this.drag[1]) * .004)); this.drag = [e.clientX, e.clientY]; });
    for (const k of ['pointerup', 'pointercancel'] as const) c.addEventListener(k, () => { this.drag = null; });
    c.addEventListener('wheel', e => { if (!this.outside) return; e.preventDefault(); if (this.camera === 'film') this.takeOver(); this.round.far = Math.max(4, Math.min(900, this.round.far * Math.exp(.0011 * e.deltaY))); }, {passive: false});
  }
  get outside() { return !this.title && (this.camera === 'orbit' || this.camera === 'film'); }
  // True while a click on the picture is not a wish to walk.
  get holds() { return this.title || this.outside; }
  private get live() { return this.g.r.flooding; }

  // --- the title -------------------------------------------------------------
  open() { const h = this.g.here(); this.foot = {eye: [...h.eye] as Vec3, yaw: h.yaw, pitch: h.pitch}; this.title = true; document.body.classList.add('title'); $('embark').hidden = false; this.g.day(false); this.g.show(TITLE); history.replaceState(null, '', location.pathname + location.search); }
  leave() { if (!this.title) return; this.title = false; document.body.classList.remove('title'); $('embark').hidden = true; const f = this.foot!; this.g.stand(f.eye, f.yaw, f.pitch); this.show(); }
  // Somebody else has the camera now: the tour, a note, a set view.
  yield() { this.leave(); this.camera = 'walk'; }
  private enter(sail: boolean) { this.leave(); if (sail) this.begin(false); else this.explore(); this.g.canvas.focus({preventScroll: true}); }
  private begin(keep: boolean) { this.g.rate.value = '1'; this.g.seek(0); this.g.run(true); if (!keep) this.look(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'orbit' : 'film'); this.show(); }
  private explore() { this.g.intact(); this.g.day(true); this.look('walk'); }

  // --- the camera ------------------------------------------------------------
  look(to: Lens) {
    this.g.release(); const h = this.g.here(); if (this.camera === 'walk' || this.camera === 'free') this.foot = {eye: [...h.eye] as Vec3, yaw: h.yaw, pitch: h.pitch};
    const was = this.camera; this.camera = to; const f = this.foot!;
    if (to === 'walk') { if (was === 'free') this.g.stand(); else this.g.stand(f.eye, f.yaw, f.pitch); } else if (to === 'free') { if (was === 'walk') this.g.fly(); else { const v = this.pose(); const d = v.target!.map((q, i) => q - v.eye[i]); this.g.fly(v.eye, Math.atan2(d[1], d[0]), Math.asin(d[2] / Math.hypot(...d))); } }
    else if (to === 'orbit' && was !== 'film') this.round = {at: [134, 0, 18], yaw: -.75, pitch: .12, far: 230};
    this.show();
  }
  // From an exterior view of the pack one can go on round the ship.
  exterior(v: View) { this.look('orbit'); const f = (v.target ? v.target.map((q, i) => q - v.eye[i]) : v.forward!.map(q => q * 120)) as Vec3; let l = Math.hypot(...f); const k = l < 6 ? 60 / l : 1; l *= k; this.round = {at: v.eye.map((q, i) => q + f[i] * k) as Vec3, yaw: Math.atan2(-f[1], -f[0]), pitch: Math.asin(-f[2] * k / l), far: l}; }
  private takeOver() { const v = led(this.live ? this.g.r.flood!.time : 124), f = v.eye.map((q, i) => q - v.target![i]), l = Math.hypot(...f); this.round = {at: v.target!, yaw: Math.atan2(f[1], f[0]), pitch: Math.asin(f[2] / l), far: l}; this.camera = 'orbit'; }
  private pose(): View { const q = this.round, c = Math.cos(q.pitch); return {name: '', eye: [q.at[0] + q.far * c * Math.cos(q.yaw), q.at[1] + q.far * c * Math.sin(q.yaw), q.at[2] + q.far * Math.sin(q.pitch)], target: q.at, fov: 46}; }

  // --- showing and hiding ----------------------------------------------------
  show() { this.shut = false; this.touched = performance.now(); }
  hide() { this.shut = true; }
  reveal() { this.g.release(); this.show(); }
  // Called for every picture.
  step(now: number, dt: number) {
    const g = this.g; if (this.title) return;
    if (this.camera === 'film') { if (this.live) g.show(led(g.r.flood!.time)); else { if (!this.drag) this.round.yaw += dt * .02; g.show(this.pose()); } } else if (this.camera === 'orbit') g.show(this.pose());
    const h = g.here(), quiet = now - this.touched > 5000 && !this.helm.matches(':focus-within, :hover'), away = h.playing || this.shut || quiet; if (this.helm.hidden !== away) this.helm.hidden = away; if ($('recall').hidden === away) $('recall').hidden = !away;
    if (now - this.mapAt < 65) return; this.mapAt = now; const s = g.hour(), t = s - BLOW, box = $('localChart'); if (box.hidden === this.map) box.hidden = !this.map;
    const at = this.outside && this.foot ? {...h, eye: this.foot.eye, yaw: this.foot.yaw} : h; if (this.map) this.chart.small({deck: at.deck || 'boat', x: at.eye[0], y: at.eye[1], yaw: at.yaw}, s / 60 % 720);
    const spot = this.outside ? 'Outside' : [h.room?.name, deckName(h.room?.d || h.deck || 'boat')].filter(Boolean).join(' · '), key = [this.live, g.running(), this.camera, spot, g.clock(t), g.rate.value].join('|'); if (key === this.drawn) return; this.drawn = key;
    this.helm.querySelector('time')!.textContent = g.clock(t); $('voyageSpot').textContent = $('voyageSpot').title = spot; $('beginHere').hidden = this.live; for (const id of ['playTime', 'timeline', 'rate']) $(id).hidden = !this.live;
    $('playTime').textContent = this.over ? 'Restart' : g.running() ? 'Pause' : 'Resume'; this.lens.value = this.camera;
    $('hintLine').textContent = this.camera === 'walk' ? 'WASD to walk   ·   Click to look   ·   F to flag   ·   Right-click for controls' : this.camera === 'free' ? 'WASD to fly   ·   Q / E down and up   ·   Click to look   ·   Right-click for controls' : this.camera === 'film' ? 'Drag to take the camera   ·   Right-click for controls' : 'Drag to orbit   ·   Scroll to zoom   ·   Right-click for controls';
  }
  private get over() { const f = this.g.r.flood; return !!f && this.live && f.time >= f.end; }
  private pause() { if (this.over) this.begin(true); else this.g.run(!this.g.running()); this.show(); }
  private pace(by: number) { const s = this.g.rate, all = [...s.options], i = Math.max(0, Math.min(all.length - 1, s.selectedIndex + by)); s.selectedIndex = i; this.g.say('Time ' + all[i].text); this.show(); }

  // --- keys --------------------------------------------------------------------
  // True if the key was the helm's. Those of walking go through.
  key(e: KeyboardEvent): boolean {
    if (this.title) return true; const c = e.code, fresh = !e.repeat, does = (f: () => void) => { e.preventDefault(); if (fresh) f(); return true; };
    if (/^Key[WASD]$|^Arrow/.test(c)) { if (this.outside) this.look('walk'); this.hide(); return false; }
    if (c === 'F3') return does(() => { document.body.classList.toggle('inspector'); this.g.release(); });
    if (c === 'KeyF' && e.shiftKey) return does(() => this.pins());
    if (c === 'Space') { if (!this.live || this.g.here().ladder) return false; return does(() => this.pause()); }
    switch (c) {
      case 'Escape': return does(() => this.reveal()); case 'KeyH': return this.g.here().playing ? false : does(() => this.helm.hidden ? this.reveal() : this.hide());
      case 'KeyB': return does(() => this.live ? this.timeline() : this.reveal()); case 'KeyM': return does(() => this.plan()); case 'KeyP': return does(() => this.places()); case 'KeyI': return does(() => this.about()); case 'KeyK': return does(() => this.log()); case 'KeyR': return does(() => this.settings());
      case 'KeyN': return does(() => this.watch()); case 'KeyV': return does(() => this.look(this.camera === 'walk' ? 'orbit' : 'walk'));
      case 'BracketLeft': return this.live && does(() => this.pace(-1)); case 'BracketRight': case 'KeyT': return this.live && does(() => this.pace(1));
      case 'PageUp': return does(() => this.level(1)); case 'PageDown': return does(() => this.level(-1));
    }
    return e.key === '?' && does(() => this.settings());
  }
  private watch() { this.map = !this.map; localStorage.setItem('fresh-map', this.map ? '1' : '0'); }
  private level(by: number) {
    if (this.outside) this.look('walk'); const h = this.g.here(), d = LEVELS[LEVELS.indexOf(h.deck === 'lowerOrlop' ? 'orlop' : h.deck) + by]; if (!d) return;
    // Not into a casing or a shaft, where there is a floor but no way out.
    const shut = (m: Room) => /casing|shaft|trunk|void|hatch|beside|behind|lining/i.test(m.name + ' ' + m.purpose) || (m.hi[0] - m.lo[0]) * (m.hi[1] - m.lo[1]) < 3, under = this.chart.at(d, h.eye[0], h.eye[1]);
    if (under && shut(under) || !this.go(d, h.eye[0], h.eye[1])) { const m = this.chart.on(d).filter(m => !shut(m)).sort((a, b) => Math.hypot(a.at[0] - h.eye[0], a.at[1] - h.eye[1]) - Math.hypot(b.at[0] - h.eye[0], b.at[1] - h.eye[1]))[0]; if (m) this.g.toRoom(m); } this.g.say(deckName(d));
  }
  // To this spot of a deck, if one can stand there.
  private go(d: string, x: number, y: number, m?: Room) { const z = m ? m.lo[2] : this.chart.floor(d, x, y); if (!Number.isFinite(z)) return false; this.camera = 'walk'; const ok = this.g.stand([x, y, z + EYE], this.g.here().yaw, 0); if (!ok && m) { this.g.toRoom(m); return true; } return ok; }

  // --- panels ------------------------------------------------------------------
  private make<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', to: HTMLElement = this.box) { const e = document.createElement(tag); e.textContent = text; to.append(e); return e; }
  private sheet(name: string, key = '', wide = false) { this.g.release(); this.end?.(); this.end = null; this.box.replaceChildren(); this.panel.querySelector('h2')!.textContent = name; this.panel.dataset.key = key; this.panel.classList.toggle('wide', wide); if (!this.panel.open) this.panel.showModal(); }
  private act(text: string, f: () => void, to?: HTMLElement) { const b = this.make('button', text, to); b.onclick = () => { this.panel.close(); f(); this.show(); }; return b; }
  private visit(id: string) { const v = this.g.views[id]; if (!v) return; if (v.group === 'Outside') { this.exterior(v); return; } this.camera = 'walk'; const f = v.target ? v.target.map((q, i) => q - v.eye[i]) : v.forward!; if (!this.g.stand([...v.eye] as Vec3, Math.atan2(f[1], f[0]), Math.asin(f[2] / Math.hypot(...f)))) this.g.say('There is no floor just here, so you are flying'); }
  private places() {
    this.sheet('Explore Titanic', 'KeyP'); this.act('Review tour  ·  Beside the photographs  ›', () => this.g.tour()).className = 'gold';
    const grid = this.make('div'); grid.className = 'portList'; for (const [name, id] of PLACES) if (this.g.views[id]) this.act(name, () => this.visit(id), grid);
    this.make('h3', 'From outside'); const out = this.make('div'); out.className = 'portList'; for (const [id, v] of Object.entries(this.g.views)) if (v.group === 'Outside') this.act(v.name, () => this.visit(id), out);
    this.make('button', 'All places  ›').onclick = () => this.directory();
  }
  private directory() {
    this.sheet('All places', '', true); const find = this.make('input'); find.type = 'search'; find.placeholder = 'Search rooms, for example B-52, pool or pantry'; find.setAttribute('aria-label', 'Search rooms'); const list = this.make('div'), {rooms, views} = this.g;
    const fill = () => {
      list.replaceChildren(); const q = find.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const some = (title: string, all: [string, string, () => void][]) => { if (!all.length) return; this.make('h3', title, list); const grid = this.make('div', '', list); grid.className = 'portList'; for (const [name, small, f] of all) { const b = this.act(name, f, grid); if (small) this.make('small', small, b); } };
      if (!q.length) { const by = new Map<string, [string, string, () => void][]>(); for (const [id, v] of Object.entries(views)) { const k = v.group ?? 'Rooms', a = by.get(k) ?? []; a.push([v.name, '', () => this.visit(id)]); by.set(k, a); } by.forEach((a, k) => some(k, a)); return; }
      const hits = rooms.filter(m => q.every(t => `${m.name} ${m.purpose} ${deckName(m.d)}`.toLowerCase().includes(t))); some(`${hits.length} ${hits.length === 1 ? 'room' : 'rooms'}${hits.length > 120 ? ', the first 120 shown' : ''}`, hits.slice(0, 120).map(m => [m.name, deckName(m.d) + ' · ' + m.purpose, () => { this.camera = 'walk'; this.g.toRoom(m); }])); if (!hits.length) this.make('p', 'No room has that name.', list);
    };
    find.oninput = fill; find.onkeydown = e => { if (e.key === 'Enter') list.querySelector<HTMLButtonElement>('button')?.click(); }; fill(); find.focus();
  }
  private plan() { const h = this.g.here(), f = this.outside && this.foot ? this.foot : h; this.sheet('Deck plan', 'KeyM', true); this.end = this.chart.open(this.box, {deck: h.deck || 'boat', x: f.eye[0], y: f.eye[1], yaw: f.yaw}, (d, x, y, m) => { const ok = this.go(d, x, y, m); if (ok) this.panel.close(); return ok; }); }
  // Moments found in the water itself, not in the books.
  private moments() {
    if (this.marks) return this.marks; const g = this.g, end = g.r.flood!.end, all: [number, string][] = [[0, 'Collision'], [1200, 'Midnight'], [9480, 'The lamps fail'], [end, 'End of the calculation']];
    for (const [id, name] of [['mail-room', 'Water in the mail room'], ['boiler-room-6', 'Water on the plates of boiler room 6'], ['post-office', 'Water in the post office'], ['turkish-cooling', 'Water in the Turkish bath'], ['forecastle', 'Forecastle awash'], ['room-boat-wheelhouse', 'Wheelhouse awash'], ['stairsBoat', 'Water at the head of the grand staircase']]) { const v = g.views[id]; if (!v) continue; const t = g.wet([v.eye[0], v.eye[1], v.eye[2] - 1.3]); if (Number.isFinite(t) && t < end) all.push([t, name]); }
    return this.marks = all.sort((a, b) => a[0] - b[0]);
  }
  private timeline() {
    if (!this.live) return; const g = this.g, f = g.r.flood!; this.sheet('Ship time', 'KeyB'); g.run(false);
    const range = this.make('input'); range.type = 'range'; range.min = '0'; range.max = String(f.end); range.step = '1'; range.value = String(f.time); range.setAttribute('aria-label', 'Ship time'); const stamp = this.make('output', g.clock(f.time)), choose = (t: number) => { g.seek(t); g.run(false); stamp.textContent = g.clock(t); range.value = String(t); }; range.oninput = () => choose(+range.value);
    const view = this.make('select'); view.setAttribute('aria-label', 'View at selected time'); view.add(new Option('Stay here', '')); for (const [name, id] of PLACES) if (g.views[id]) view.add(new Option(name, id)); for (const [id, v] of Object.entries(g.views)) if (v.group === 'Outside') view.add(new Option(v.name, id));
    view.onchange = () => { if (view.value) this.visit(view.value); }; for (const [t, name] of this.moments()) { const b = this.act(name, () => choose(t)); b.className = 'timeMark'; this.make('time', g.clock(t), b); }
    this.act('Restart sinking', () => this.begin(false));
  }
  private settings() {
    const g = this.g; this.sheet('On board', 'KeyR'); if (!this.live) this.act(g.r.look.day > .1 ? 'Change to night' : 'Change to daylight', () => g.day(g.r.look.day <= .1));
    this.act(g.r.look.grade ? 'Neutral colours   ·   L' : 'Colours of the film   ·   L', () => g.film()); this.act('Toggle map and clock   ·   N', () => this.watch()); this.act('Reset camera', () => { this.camera = 'walk'; this.look('orbit'); });
    if (this.live) { this.act('Restart sinking', () => this.begin(false)); this.act('Return to the intact ship', () => this.explore()); }
    this.act('Review tour', () => g.tour()); this.act('Report an issue   ·   F', () => g.flag()); this.make('button', 'Your flagged spots   ·   Shift F').onclick = () => this.pins(); this.make('button', 'Room info   ·   I').onclick = () => this.about(); this.make('button', 'Ship log   ·   K').onclick = () => this.log();
    this.act('Full screen', () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())); this.act('Workshop panels: exposure, lamps, views   ·   F3', () => document.body.classList.add('inspector'));
    this.make('p', 'W A S D walk, Shift runs, Space jumps, Z looks closer. Click to look around; click again to ask what a thing is. Right-click or Esc for controls. V changes between walking and the exterior, M opens the plan, P the places, Page Up and Page Down change deck. E pulls the lever of a machine, G and H turn it. In the sinking Space pauses, [ and ] change the speed and B opens the timeline.');
  }
  private pins() { this.sheet('Your flagged spots'); const n = $('notes'), home = n.parentElement!, next = n.nextSibling; this.act('Flag a spot   ·   F', () => this.g.flag()).className = 'gold'; if (!n.childElementCount) this.make('p', 'None yet. Point at something and press F.'); this.box.append(n); this.end = () => home.insertBefore(n, next); n.onclick = e => { if ((e.target as HTMLElement).textContent === 'Go there') { this.leave(); this.camera = 'walk'; this.panel.close(); } }; }
  private about() {
    const m = this.g.here().room; this.sheet(m?.name ?? 'Open deck', 'KeyI'); if (!m) { this.make('p', 'You are not in a room. Click a thing while you walk to ask what it is.'); return; }
    let area = 0; m.ring.forEach((p, i) => { const n = m.ring[(i + 1) % m.ring.length]; area += (p[0] * n[1] - n[0] * p[1]) / 2; }); const lamps = this.g.r.pack.lamps.filter(l => l.p.every((v, i) => v > m.lo[i] && v < m.hi[i])).length, t = this.make('table');
    for (const [a, b] of [['Deck', deckName(m.d)], ['Purpose', m.purpose], ['Floor', Math.abs(area).toFixed(1) + ' m²'], ['Height', (m.hi[2] - m.lo[2]).toFixed(2) + ' m'], ['Lamps', String(lamps)], ['From the after perpendicular', m.at[0].toFixed(1) + ' m']]) { const r = this.make('tr', '', t); this.make('td', a, r); this.make('td', b, r); }
  }
  private log() {
    const p = this.g.r.pack; this.sheet('Ship log', 'KeyK'); this.make('p', 'What this draft is made of, and how well each part is known.'); const table = (all: [string, number][]) => { const t = this.make('table'); for (const [a, n] of all) { const r = this.make('tr', '', t); this.make('td', a, r); this.make('td', n.toLocaleString(), r); } };
    table([['Rooms and passages', this.g.rooms.length], ['Doors that open', p.leaves?.flat().length ?? 0], ['Lamps', p.lamps.length], ['Parts', p.parts.length], ['Kinds of fitting', Object.keys(p.kinds.list).length], ['Fittings in place', p.placed]]);
    const say: Record<string, string> = {measured: 'Measured from the plans', photograph: 'Read from photographs', sister: 'Known from the sister ship', maker: 'After maker’s or purchase records', similar: 'After similar ships', film: 'After the 1997 film', inferred: 'Inferred', unresolved: 'Unresolved'}, count = new Map<string, number>(); for (const q of [...p.parts, ...p.kinds.parts]) count.set(q.status, (count.get(q.status) ?? 0) + 1);
    this.make('h3', 'Parts by evidence'); table(Object.entries(say).map(([k, s]) => [s, count.get(k) ?? 0]));
  }
}
