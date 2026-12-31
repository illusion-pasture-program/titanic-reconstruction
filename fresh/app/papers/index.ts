// The reading view: one paper of the ship, close, with its pages, a search and the source of the
// chosen line. Loaded only when a paper is first taken up. Keys: arrows left and right turn pages,
// up and down go from name to name, + and - size, / searches, Escape or E puts it down.
import './papers.css';
import {ids, look, sheet, type Line, type Sheet} from './sheets';

export {ids};
const node = <K extends keyof HTMLElementTagNameMap>(tag: K, o: Record<string, unknown> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); Object.assign(e, o); e.append(...kids); return e; };

export class Papers {
  readonly box = node('dialog', {className: 'papers'});
  private desk = node('div', {className: 'desk', tabIndex: 0}); private pick = node('select', {ariaLabel: 'Paper', title: 'Paper'}); private back = node('button', {textContent: '‹', title: 'Page before (left arrow)', ariaLabel: 'Page before'}); private on = node('button', {textContent: '›', title: 'Next page (right arrow)', ariaLabel: 'Next page'});
  private where = node('output'); private field = node('input', {type: 'search', placeholder: 'Name, cabin or deck', ariaLabel: 'Search this paper by name, cabin or deck'}); private hits = node('output'); private kind = node('span'); private note = node('p', {className: 'note', ariaLive: 'polite'});
  private plain = node('button', {textContent: 'Print', title: 'Show the handwriting in print', ariaPressed: 'false'});
  private s!: Sheet; private n = 0; private grow = 1; private at: Line | null = null; private found: Line[] = []; private stop = new AbortController(); private after: (() => void) | null = null;

  constructor() {
    const less = node('button', {textContent: '−', title: 'Smaller', ariaLabel: 'Smaller'}), more = node('button', {textContent: '+', title: 'Larger', ariaLabel: 'Larger'}), shut = node('button', {textContent: 'Put down', title: 'Escape'});
    for (const id of ids) this.pick.append(node('option', {value: id, textContent: sheet(id).title}));
    this.box.append(this.desk, node('div', {className: 'foot'}, this.pick, this.back, this.where, this.on, this.field, this.hits, node('span', {className: 'grow'}), this.kind, this.plain, less, more, shut, this.note)); this.box.setAttribute('aria-label', 'Papers of the purser’s office'); document.body.append(this.box);
    this.pick.onchange = () => { void this.open(this.pick.value); }; this.back.onclick = () => this.turn(-1); this.on.onclick = () => this.turn(1); less.onclick = () => this.size(1 / 1.25); more.onclick = () => this.size(1.25); shut.onclick = () => this.box.close();
    this.plain.onclick = () => { const p = this.plain.ariaPressed !== 'true'; this.plain.ariaPressed = String(p); this.desk.firstElementChild?.classList.toggle('plain', p); };
    this.field.oninput = () => this.search(); this.field.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); this.step(e.shiftKey ? -1 : 1); } else if (e.key === 'Escape' && this.field.value) { e.preventDefault(); this.field.value = ''; this.search(); } };
    this.desk.onclick = e => { const k = (e.target as HTMLElement).closest<HTMLElement>('[data-key]')?.dataset.key; this.choose(k ? this.s.lines.find(l => l.key === k) ?? null : null); };
    this.box.onkeydown = e => {
      e.stopPropagation(); if (e.target === this.field || e.target === this.pick || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key;
      if (e.code === 'KeyE') { e.preventDefault(); if (!e.repeat) this.box.close(); return; }
      if (k === 'ArrowLeft' || k === 'PageUp') this.turn(-1); else if (k === 'ArrowRight' || k === 'PageDown') this.turn(1); else if (k === 'ArrowDown') this.move(1); else if (k === 'ArrowUp') this.move(-1);
      else if (k === '+' || k === '=') this.size(1.25); else if (k === '-') this.size(1 / 1.25); else if (k === '/') this.field.focus(); else return; e.preventDefault();
    };
    // The wheel moves the sheet; at its edge it turns the page, one for each push.
    let spun = 0; this.desk.addEventListener('wheel', e => {
      if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return; const d = this.desk, down = e.deltaY > 0, more = down ? d.scrollTop + d.clientHeight < d.scrollHeight - 2 : d.scrollTop > 2, now = performance.now(), fresh = now - spun > 260; spun = now;
      if (!more) { e.preventDefault(); if (fresh) this.turn(down ? 1 : -1); }
    }, {passive: false});
    this.box.onclose = () => { this.stop.abort(); this.desk.replaceChildren(); const f = this.after; this.after = null; f?.(); }; // nothing drawn stays behind
    let wait = 0; addEventListener('resize', () => { if (this.box.open) { clearTimeout(wait); wait = window.setTimeout(() => this.lay(), 120); } });
  }

  async open(id: string, after?: () => void) {
    this.s = sheet(id); if (after) this.after = after; this.pick.value = id; this.n = 0; this.at = null; this.found = []; this.field.value = ''; this.hits.textContent = '';
    this.kind.textContent = this.s.kind === 'ours' ? 'Our own making' : 'Text of a genuine sheet'; this.kind.className = this.s.kind === 'ours' ? 'mine' : ''; this.kind.title = this.s.source; this.plain.hidden = !['outward-3', 'cash', 'second', 'third'].includes(id); this.field.hidden = this.hits.hidden = !this.s.lines.length;
    if (!this.box.open) this.box.showModal();
    // Without its type a paper is still read; one that cannot be drawn is put down again, and whoever asked for it is told.
    await Promise.all(['', 'italic ', 'bold '].map(v => document.fonts.load(v + '20px "Old Standard"'))).catch(e => console.error(e)); if (!this.box.open) return;
    try { this.lay(); this.tell(); this.desk.focus({preventScroll: true}); } catch (e) { this.after = null; this.box.close(); throw e; }
  }
  // Draws the page anew at the present size; whatever was still being written stops.
  private lay() {
    this.stop.abort(); this.stop = new AbortController(); const [w, h] = this.s.size, r = this.desk.getBoundingClientRect(), fit = Math.min((r.width - 32) / w, (r.height - 32) / h), wide = (r.width - 32) / w;
    // The whole sheet if its writing can be read so, else as wide as the window lets it be.
    const mm = Math.max(fit, Math.min(wide, 3.9)) * this.grow, el = node('div', {className: 'sheet'}); el.style.setProperty('--mm', `${mm}px`); el.style.setProperty('--w', String(w)); el.style.setProperty('--h', String(h)); el.classList.toggle('plain', this.plain.ariaPressed === 'true');
    this.desk.replaceChildren(el); this.s.draw(this.n, el, mm, this.stop.signal); this.where.textContent = `${this.n + 1} of ${this.s.pages}`; this.back.disabled = this.n === 0; this.on.disabled = this.n === this.s.pages - 1; this.mark();
  }
  private size(k: number) { this.grow = Math.min(4, Math.max(.5, this.grow * k)); this.lay(); }
  private turn(by: number) { const n = this.n + by; if (n < 0 || n >= this.s.pages) return; this.n = n; this.at = null; this.lay(); this.tell(); this.desk.scrollTo(0, 0); }
  private move(by: number) { const l = this.s.lines, here = this.at ? l.indexOf(this.at) : l.findIndex(v => v.page === this.n) - (by > 0 ? 1 : 0), i = Math.min(l.length - 1, Math.max(0, here + by)); this.choose(l[i]); }
  private search() { this.found = look(this.s, this.field.value); const n = this.found.length; if (n) this.choose(this.found[0]); else { this.choose(null); this.hits.textContent = this.field.value.trim() ? 'none' : ''; } }
  private step(by: number) { const n = this.found.length; if (n) this.choose(this.found[(this.found.indexOf(this.at!) + by + n) % n]); }
  private choose(l: Line | null) { this.at = l; if (l && l.page !== this.n) { this.n = l.page; this.lay(); } else this.mark(); const i = l ? this.found.indexOf(l) : -1; if (this.found.length) this.hits.textContent = `${i + 1 || '–'} of ${this.found.length}`; this.tell(); }
  private mark() { let first = true; this.desk.querySelectorAll<HTMLElement>('[data-key]').forEach(e => { const on = !!this.at && e.dataset.key === this.at.key; e.classList.toggle('at', on); if (on && first) { first = false; e.scrollIntoView({block: 'nearest', inline: 'nearest'}); } }); }
  // Beside a chosen line stands what our record holds of it, else what this paper is.
  private tell() {
    const l = this.at; this.note.replaceChildren(); if (!l) { this.note.append(this.s.about, ' ', node('span', {textContent: `Source: ${this.s.source}`})); return; }
    const r = l.record; this.note.append(node('b', {textContent: l.said}), l.cabins.length ? `, ${l.cabins.join(', ')}` : '', '. '); if (l.note) this.note.append(l.note, ' ');
    this.note.append(r?.name ? `In our record: ${r.name}${r.cabin ? `, ${r.cabin} (${r.basis})` : ''}. ` : r?.why ? '' : 'Not matched with certainty to a person of our record. '); if (r?.why) this.note.append(r.why);
  }
}
