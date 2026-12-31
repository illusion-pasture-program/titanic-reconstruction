// Period handwriting for the papers of the ship. See crew/props/hand.md.
//
// A paper is a list of entries. While it lies far off or closed, nothing here
// runs: it wears the small picture from `bake`. Opened, `paint` draws it over
// a few frames as sharp as the canvas is fine, and `layer` lays the real text
// over it for search and screen readers, or in print for who cannot read it.
import {clerk, draw, writing, type Order, type Writing} from './write.ts';
import {office} from './office.ts';
import {civil} from './civil.ts';
import {pencil} from './pencil.ts';

export * from './write.ts';
export {office, civil, pencil};
export const hands = {office, civil, pencil};
export type HandName = keyof typeof hands;
export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Entry = Omit<Order, 'hand'> & {text: string; hand: HandName};

// One entry, straight onto a canvas whose unit is the millimetre. Returns the
// width used.
export function write(ctx: Ctx, text: string, o: Omit<Order, 'hand'> & {hand: HandName}): number {
  const w = writing(text, {...o, hand: hands[o.hand]}); draw(ctx, w); return w.width;
}

// A whole paper, worked out once. `name` is its seed.
export const page = (name: string, entries: Entry[]): Writing[] => entries.map(e => writing(e.text, {page: name, ...e, hand: hands[e.hand]}));

// Draws a paper without holding up the game: at most `ms` in one frame. Takes
// entries (then the strokes are worked out on the way) or a page. Resolves to
// false when `stop` was called for before the end.
export async function paint(ctx: Ctx, name: string, list: (Entry | Writing)[], o: {ms?: number; stop?: AbortSignal; frame?: () => Promise<unknown>} = {}): Promise<boolean> {
  const next = o.frame ?? (() => new Promise(r => requestAnimationFrame(r))); let t = performance.now();
  for (const e of list) {
    if (performance.now() - t > (o.ms ?? 5)) { await next(); if (o.stop?.aborted) return false; t = performance.now(); }
    draw(ctx, 'lines' in e ? e : writing(e.text, {page: name, ...e, hand: hands[e.hand]}));
  }
  return !o.stop?.aborted;
}

// The small picture for a paper seen from afar: ink only, to lay on the paper.
export function bake(name: string, entries: Entry[], width: number, height: number, pixels = 512): OffscreenCanvas {
  const k = pixels / Math.max(width, height), c = new OffscreenCanvas(Math.max(1, Math.round(width * k)), Math.max(1, Math.round(height * k))), g = c.getContext('2d')!;
  g.scale(k, k); for (const w of page(name, entries)) draw(g, w); return c;
}

// The words themselves, in the places where they are written. Unseen, but there
// for search, copying and screen readers; `print(true)` shows them instead.
// `scale` is CSS pixels to the millimetre.
export function layer(entries: Entry[], scale: number): {element: HTMLElement; print(on: boolean): void} {
  const element = document.createElement('div'); element.className = 'hand-text'; element.style.cssText = 'position:absolute;inset:0;overflow:hidden;color:transparent';
  for (const e of entries) {
    const said = SAID[e.text.trim()] ?? e.text.replace(/[\^_]\{([^}]*)\}/g, '$1'), s = document.createElement(e.strike ? 's' : 'span'), size = (e.size ?? hands[e.hand].size) * 1.75 * scale;
    s.textContent = e.insert ? said.split(' ').toSpliced(e.insert[0], 0, e.insert[1]).join(' ') : said;
    s.style.cssText = `position:absolute;white-space:pre;line-height:1;text-decoration-color:currentColor;font:${size}px Georgia,serif;top:${e.y * scale - size}px;` + (e.align === 'right' && e.width ? `right:calc(100% - ${(e.x + e.width) * scale}px)` : e.align === 'centre' && e.width ? `left:${(e.x + e.width / 2) * scale}px;transform:translateX(-50%)` : `left:${e.x * scale}px`);
    element.append(s, ' ');
  }
  return {element, print: on => { element.style.color = on ? '#1b1b22' : 'transparent'; }};
}
const SAID: Record<string, string> = {'\u2032': 'ditto', '\u2033': 'ditto', '✓': 'ticked'};

// Every letter of these texts that no hand can write: for tests and new papers.
export const missing = (texts: string[], hand: HandName = 'office', accents: Order['accents'] = 'clerk') => [...new Set(texts.flatMap(t => writing(t, {x: 0, y: 0, hand: hands[hand], accents}).missing))];
export {clerk as asWritten};
