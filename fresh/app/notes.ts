// Feedback on what one points at. F holds the picture still, names the thing under
// the dot or the pointer, and asks what is wrong with it. The note goes to
// fresh/crew/feedback with the picture, the place and the light it was seen in.
import {cameraFor, type Renderer, type View} from './renderer';
import type {Vec3} from '../../src/engine/math';

export interface Note { id: number; kind: 'note' | 'verdict'; verdict?: 'good' | 'work'; state: string; text: string; about: string[]; answer?: string; stop?: string; pack: string; thing: any; room: any; camera: any; look: any }
export interface Hands {
  r: Renderer; pack: string; canvas: HTMLCanvasElement;
  aim(): [number, number];                              // where the hand points, in the window
  ray(x: number, y: number): {o: Vec3; d: Vec3};
  view(): View;
  room(): {id: string; name: string; deck: string} | null;
  pose(): Record<string, unknown>;                      // eye, yaw, pitch, fov, walking
  time(): number | null;                                // of the sinking, or null
  hold(): boolean;                                      // give the mouse back to the page; true if it was held
  take(): void;                                         // and take it again
  back(n: Note): void;                                  // go where a note was made
  say(t: string): void;
}
const ABOUT = ['Shape', 'Size', 'Place', 'Colour', 'Material', 'Light', 'Missing', 'Good'], DRAFT = 'fresh-note-draft', MY_NOTES = 'fresh-my-notes';
const TURNSTILE_KEY: string = (import.meta as any).env?.VITE_TURNSTILE_SITE_KEY ?? '';
const IS_PUBLIC = typeof location !== 'undefined' && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; return e; };
async function ask(path: string, method = 'GET', body?: unknown) {
  const a = await fetch('/fresh-notes' + path, {method, ...(body !== undefined && {headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})});
  if (!a.ok) throw Error(await a.text() || 'the server refused'); return a.json();
}
// Lazy-load invisible Cloudflare Turnstile only when a public visitor submits a report.
let turnstileLoaded: Promise<any> | null = null;
function loadTurnstile(): Promise<any> {
  if ((window as any).turnstile) return Promise.resolve((window as any).turnstile);
  if (!turnstileLoaded) turnstileLoaded = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.onload = () => resolve((window as any).turnstile);
    s.onerror = () => reject(Error('verification script blocked'));
    document.head.append(s);
  });
  return turnstileLoaded;
}
async function getTurnstileToken(): Promise<string | undefined> {
  if (!TURNSTILE_KEY || !IS_PUBLIC) return undefined;
  const ts = await loadTurnstile();
  let box = document.getElementById('cf-ts-box');
  if (!box) { box = document.createElement('div'); box.id = 'cf-ts-box'; box.style.display = 'none'; document.body.append(box); }
  return new Promise<string>((resolve, reject) => {
    let wid: string;
    const timer = window.setTimeout(() => { try { ts.remove(wid); } catch {} reject(Error('verification timed out')); }, 15000);
    wid = ts.render(box!, {
      sitekey: TURNSTILE_KEY,
      size: 'invisible',
      callback: (token: string) => { clearTimeout(timer); try { ts.remove(wid); } catch {} resolve(token); },
      'error-callback': () => { clearTimeout(timer); try { ts.remove(wid); } catch {} reject(Error('verification failed')); },
    });
  });
}

export class Notes {
  list: Note[] = []; open = false; stop: string | null = null;  // stop: the space of the tour one is in
  changed = () => {};
  private h: Hands; private form = document.getElementById('note') as HTMLFormElement; private ring = document.getElementById('ring')!; private box = document.getElementById('notes')!;
  private words: HTMLTextAreaElement; private title: HTMLElement; private thing: HTMLElement; private wrong: HTMLElement; private about: HTMLElement; private send: HTMLButtonElement;
  private now: {said: any; picture: Promise<string | null>; held: boolean; after?: (saved: boolean) => void} | null = null;

  constructor(h: Hands) {
    this.h = h; const f = this.form;
    this.title = make('h2'); this.thing = make('p', '', 'quiet'); this.about = make('div', '', 'about'); this.words = make('textarea'); this.wrong = make('p', '', 'wrong'); this.wrong.setAttribute('role', 'alert');
    this.words.rows = 4; this.words.setAttribute('aria-label', 'Your feedback'); this.words.placeholder = 'What should change?';
    for (const a of ABOUT) { const b = make('button', a); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); this.words.focus(); }; this.about.append(b); }
    const row = make('div', '', 'row'), no = make('button', 'Cancel (Esc)'); this.send = make('button', 'Save (Enter)', 'main'); this.send.type = 'submit'; no.type = 'button'; no.onclick = () => this.shut(false); row.append(this.send, no);
    f.append(this.title, this.thing, this.about, this.words, this.wrong, row);
    f.addEventListener('submit', e => { e.preventDefault(); void this.save(); });
    // Keys belong to the form while it is open: W must write a w and not walk.
    f.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); this.shut(false); } else if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target === this.words) { e.preventDefault(); void this.save(); } });
    // The page may be loaded anew while one writes. What was written is kept.
    this.words.addEventListener('input', () => localStorage.setItem(DRAFT, this.words.value));
    void this.load();
  }
  async load() {
    if (IS_PUBLIC) {
      try { this.list = JSON.parse(localStorage.getItem(MY_NOTES) ?? '[]'); } catch { this.list = []; }
    } else {
      try { this.list = await ask(''); } catch { this.list = []; }
    }
    this.show(); this.changed();
  }
  private persistMine() { if (IS_PUBLIC) try { localStorage.setItem(MY_NOTES, JSON.stringify(this.list.slice(-50))); } catch {} }

  // What is there, by name, material and place.
  private point(x: number, y: number) {
    const {o, d} = this.h.ray(x, y), r = this.h.r, hit = r.cast(o, d); if (!hit) return null;
    const p = r.pack.parts[hit.part], k = hit.kind ? r.pack.kinds.parts[r.pack.kinds.list[hit.kind].part] : null, m = k ?? p;
    if (!m) return {name: hit.kind ?? `Part #${hit.part}`, part: '', partName: '', object: hit.kind, status: '', evidence: '', material: r.solid.material(hit.kind), at: o.map((v, i) => +(v + d[i] * hit.t).toFixed(3)), away: +hit.t.toFixed(2)};
    return {name: m.name, part: p?.id ?? '', partName: p?.name ?? '', object: hit.kind, status: m.status, evidence: m.evidence, material: r.solid.material(hit.kind), at: o.map((v, i) => +(v + d[i] * hit.t).toFixed(3)), away: +hit.t.toFixed(2)};
  }
  // What stands in the window, as it stands there, with a ring where one points.
  private async take(x: number, y: number, marked: boolean): Promise<string | null> {
    const {r, canvas} = this.h, W = canvas.clientWidth, H = canvas.clientHeight, k = Math.min(1, 1600 / W), w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k)), auto = r.look.auto;
    try {
      r.look.auto = false;                              // as bright as it is seen now
      const png = await r.picture(cameraFor(this.h.view(), w, h), w, h, 1).finally(() => { r.look.auto = auto; });
      const b = await createImageBitmap(png), c = new OffscreenCanvas(w, h), g = c.getContext('2d')!; g.drawImage(b, 0, 0);
      if (marked) for (const [s, q] of [['#000', 5], ['#ffd166', 2.5]] as const) { g.strokeStyle = s; g.lineWidth = q; g.beginPath(); g.arc(x * k, y * k, 20, 0, 7); g.stroke(); }
      const jpg = new Uint8Array(await (await c.convertToBlob({type: 'image/jpeg', quality: .9})).arrayBuffer()); let s = '';
      for (let i = 0; i < jpg.length; i += 32768) s += String.fromCharCode(...jpg.subarray(i, i + 32768)); return btoa(s);
    } catch (e) { console.error('note without a picture', e); return null; }
  }

  // `judge`: a space of the tour is not good enough yet, and one says why.
  async start(judge?: {stop: string; title: string; after: (saved: boolean) => void}) {
    if (this.open) return;
    const h = this.h, [x, y] = judge ? [h.canvas.clientWidth / 2, h.canvas.clientHeight / 2] : h.aim();
    await h.r.ensureMeta().catch(() => {});
    if (TURNSTILE_KEY && IS_PUBLIC) void loadTurnstile().catch(() => {});
    const thing = judge ? null : this.point(x, y), room = h.room(), l = h.r.look;
    const said = {kind: judge ? 'verdict' : 'note', ...(judge && {verdict: 'work'}), stop: judge?.stop ?? this.stop ?? undefined, pack: h.pack, built: (h.r.pack as any).built, thing, room,
      camera: {...h.pose(), aim: [+(x / h.canvas.clientWidth).toFixed(4), +(y / h.canvas.clientHeight).toFixed(4)], size: [h.canvas.clientWidth, h.canvas.clientHeight]}, look: {day: l.day, lamp: l.lamp, grade: l.grade, grey: l.grey, mood: l.mood, exposure: l.exposure, sinking: h.time()}};
    this.open = true; document.body.classList.add('noting');
    this.now = {said, picture: this.take(x, y, !judge), held: h.hold(), after: judge?.after};
    this.title.textContent = judge ? judge.title : thing?.name ?? 'The sea or the sky';
    this.thing.textContent = judge ? 'What should change here? You may leave this empty if your notes already say it.' : [room?.name, thing?.material.replace(/([a-z])([A-Z0-9])/g, '$1 $2').toLowerCase(), thing && (thing.away < 10 ? thing.away.toFixed(1) : Math.round(thing.away)) + ' m away'].filter(Boolean).join(' · ');
    this.about.hidden = !!judge; this.about.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false'));
    this.wrong.textContent = ''; this.words.value = localStorage.getItem(DRAFT) ?? ''; if (this.words.value) this.wrong.textContent = 'This is what you wrote before and had not saved.';
    const b = h.canvas.getBoundingClientRect();         // beside a photograph the picture has only part of the window
    this.ring.hidden = !!judge; this.ring.style.left = b.left + x + 'px'; this.ring.style.top = b.top + y + 'px';
    // Beside the thing and not over it.
    this.form.hidden = false; this.form.classList.toggle('left', b.left + x > innerWidth * .55); this.words.focus();
  }
  private async save() {
    const n = this.now; if (!n || this.send.disabled) return;
    const about = [...this.about.querySelectorAll('button[aria-pressed=true]')].map(b => b.textContent!), text = this.words.value.trim();
    if (!text && !about.length && n.said.kind === 'note') { this.wrong.textContent = 'Write something, or press one of the words above.'; this.words.focus(); return; }
    // Close the modal immediately so the visitor is back in the ship right away; upload in background.
    this.shut(true);
    this.h.say('Sending report…');
    try {
      const [picture, turnstile] = await Promise.all([n.picture, getTurnstileToken()]);
      const note = await ask('', 'POST', {...n.said, about, text, jpg: picture, ...(turnstile && {turnstile})});
      this.list.push(note); this.persistMine(); this.show(); this.changed();
      this.h.say(IS_PUBLIC ? 'Report sent — thank you!' : `Note ${note.id} saved${picture ? '' : ', without a picture'}`);
    } catch (e) {
      this.h.say(`Report failed: ${(e as Error).message}`);
    }
  }
  private shut(saved: boolean) {
    const n = this.now; if (!n) return; this.now = null; this.open = false; localStorage.removeItem(DRAFT); this.words.value = '';
    this.form.hidden = this.ring.hidden = true; document.body.classList.remove('noting'); this.h.canvas.focus();
    if (n.held) this.h.take(); n.after?.(saved);
  }
  // A space of the tour that is good as it is.
  async good(stop: string) {
    const h = this.h, l = h.r.look, note = await ask('', 'POST', {kind: 'verdict', verdict: 'good', stop, pack: h.pack, built: (h.r.pack as any).built, room: h.room(), camera: h.pose(), look: {day: l.day, lamp: l.lamp}});
    this.list.push(note); this.show(); this.changed();
  }
  // The latest word on a space, as it stands in this build.
  verdict(stop: string) { return this.list.filter(n => n.kind === 'verdict' && n.stop === stop && n.pack === this.h.pack && n.state !== 'withdrawn').at(-1)?.verdict; }

  private async turn(n: Note, state: string) {
    if (IS_PUBLIC) { n.state = state; this.persistMine(); this.show(); this.changed(); return; }
    try { Object.assign(n, await ask('/' + n.id, 'PATCH', {state})); this.show(); this.changed(); } catch (e) { this.h.say('Not changed: ' + (e as Error).message); }
  }
  private show() {
    const live = this.list.filter(n => n.state !== 'withdrawn' && n.state !== 'accepted').reverse(), was = new Set([...this.box.querySelectorAll('details[open]')].map(d => (d as HTMLElement).dataset.id));
    document.getElementById('notesHead')!.textContent = live.length ? `Your notes (${live.length})` : 'Your notes: none yet. Point at something and press F';
    this.box.replaceChildren(...live.map(n => {
      const d = make('details'), s = make('summary', `${n.id} · ${n.kind === 'verdict' ? (n.verdict === 'good' ? 'Good: ' : 'Needs work: ') + n.stop : n.thing?.name ?? 'Sea or sky'}${n.state === 'done' ? ' · answered' : ''}`), row = make('div', '', 'row');
      d.dataset.id = String(n.id); d.open = was.has(d.dataset.id); d.append(s); if (n.about.length || n.text) d.append(make('p', [n.about.join(', '), n.text].filter(Boolean).join(': '))); if (n.answer) d.append(make('p', 'Answer: ' + n.answer, 'answer'));
      const button = (t: string, f: () => void) => { const b = make('button', t); b.onclick = f; row.append(b); };
      if (n.camera?.eye) button('Go there', () => this.h.back(n));
      if (n.state === 'done') { button('Accept', () => void this.turn(n, 'accepted')); button('Still wrong', () => void this.turn(n, 'open')); }
      button('Take back', () => void this.turn(n, 'withdrawn')); d.append(row); return d;
    }));
  }
}
