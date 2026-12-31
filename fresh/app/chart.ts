// The paper map and the dial in the corner, and the deck plan one opens with M.
// The design is the earlier game's (its paperMap.js, locator.js and plan.js);
// what is drawn on the paper are the rooms and doors of this ship.
import type {Package, Room} from './renderer';
import type {Vec3} from '../../src/engine/math';

export interface Spot { deck: string; x: number; y: number; yaw: number }
export const LEVELS = ['tankTop', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'];
export const deckName = (d: string) => ({boat: 'Boat deck', tankTop: 'Tank top', orlop: 'Orlop deck', lowerOrlop: 'Lower orlop'} as Record<string, string>)[d] ?? d + ' deck';
type Ring = [number, number][];
type C = CanvasRenderingContext2D;

// The staircase clock of the earlier game, seen from in front.
function dial(canvas: HTMLCanvasElement) {
  const n = canvas.width = canvas.height = 384, base = document.createElement('canvas'); base.width = base.height = n;
  const g = base.getContext('2d')!, ctx = canvas.getContext('2d')!, centre = (c: C) => c.setTransform(n / 40, 0, 0, n / 40, n / 2, n / 2);
  const circle = (c: C, r: number, fill: string | CanvasGradient) => { c.fillStyle = fill; c.beginPath(); c.arc(0, 0, r, 0, 2 * Math.PI); c.fill(); };
  const shade = (v: CanvasGradient, ...stops: string[]) => { stops.forEach((s, i) => v.addColorStop(i / (stops.length - 1), s)); return v; };
  centre(g);
  const gold = shade(g.createConicGradient(.5, 0, 0), '#af7431', '#ffe6a1', '#94521a', '#deb265', '#fff0b0', '#9a5b23', '#af7431'), oak = shade(g.createLinearGradient(-9, -19, 8, 19), '#d5a36a', '#834221', '#4a271c', '#9e6534');
  circle(g, 19.85, '#321d14'); circle(g, 19.55, oak); circle(g, 18.65, '#5c311d'); circle(g, 18.2, gold); circle(g, 17.2, '#382318'); circle(g, 16.6, gold);
  const face = g.createRadialGradient(0, 1, 9, 0, 1, 17.6); face.addColorStop(0, '#fffbed'); face.addColorStop(.63, '#f1f0df'); face.addColorStop(1, '#99886c'); circle(g, 16.1, face);
  g.fillStyle = '#281f19'; g.textAlign = 'center'; g.font = 'bold 5.6px "Times New Roman",serif';
  for (const s of ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']) { g.fillText(s, 0, -9.9, 5.05); g.rotate(Math.PI / 6); }
  circle(g, 6.47, '#875625'); circle(g, 6.22, gold);
  for (let j = 0; j < 12; j++) { g.rotate(Math.PI / 6); g.strokeStyle = '#7f4c21'; g.lineWidth = .2; g.beginPath(); g.moveTo(0, -1.2); g.lineTo(0, -5.8); g.stroke(); g.beginPath(); g.ellipse(0, -4.1, 1, 1.65, 0, 0, Math.PI * 2); g.stroke(); }
  let shown = -1;
  return (minutes: number) => {
    minutes = Math.floor(minutes); if (minutes === shown) return; shown = minutes;
    ctx.resetTransform(); ctx.clearRect(0, 0, n, n); ctx.drawImage(base, 0, 0); centre(ctx);
    for (const [angle, r, w] of [[minutes * Math.PI / 360, 9.5, 1.18], [minutes * Math.PI / 30, 14.45, .64]]) {
      ctx.save(); ctx.rotate(angle); ctx.beginPath(); for (const [x, y] of [[-.34, 1.5], [-.38, -r * .56], [-w, -r * .69], [0, -r], [w, -r * .69], [.38, -r * .56], [.34, 1.5]]) ctx.lineTo(x, y);
      ctx.closePath(); ctx.strokeStyle = '#ffedbd'; ctx.lineWidth = .26; ctx.stroke(); ctx.fillStyle = '#171817'; ctx.fill(); ctx.restore();
    }
    circle(ctx, 1.1, '#292421'); circle(ctx, .48, '#e8be68');
  };
}

// Paper with its folds and the printer's rules, drawn once.
function sheet(w: number, h: number) {
  const s = document.createElement('canvas'); s.width = w; s.height = h; const g = s.getContext('2d')!, wash = g.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, '#fff4d5'); wash.addColorStop(.52, '#f7ebca'); wash.addColorStop(1, '#e7d6b4'); g.fillStyle = wash; g.fillRect(0, 0, w, h);
  for (const x of [w / 3, 2 * w / 3]) {
    const c = g.createLinearGradient(x - 65, 0, x + 65, 0); for (const [u, k] of [[0, '#74421b00'], [.48, '#75472222'], [.5, '#61371343'], [.51, '#fff9cdcc'], [1, '#fffad200']] as [number, string][]) c.addColorStop(u, k);
    g.fillStyle = c; g.fillRect(x - 65, 0, 130, h);
  }
  const t = g.getImageData(0, 0, w, h); for (let i = 0; i < t.data.length; i += 4) { const k = 12 * (Math.random() - .5); for (let j = 0; j < 3; j++) t.data[i + j] += k; } g.putImageData(t, 0, 0);
  g.strokeStyle = '#745233'; g.lineWidth = 3; g.strokeRect(13, 13, w - 26, h - 26); g.lineWidth = 1.6; g.strokeRect(21, 21, w - 42, h - 42); g.strokeRect(21, 98, w - 42, h - 119);
  g.fillStyle = '#61462e'; g.textAlign = 'center'; g.font = 'bold 33px Georgia,serif'; g.fillText('‹  A F T', 110, 71); g.fillText('B O W  ›', w - 110, 71);
  for (const x of [180, 599]) { g.fillRect(x, 59, 85, 2); g.save(); g.translate(x + 42, 60); g.rotate(Math.PI / 4); g.fillRect(-6, -6, 12, 12); g.restore(); }
  return s;
}
export function inside(ring: Ring, x: number, y: number) { let q = false; for (let i = 0; i < ring.length; i++) { const p = ring[i], n = ring[(i + 1) % ring.length]; if ((p[1] > y) !== (n[1] > y) && x < p[0] + (n[0] - p[0]) * (y - p[1]) / (n[1] - p[1])) q = !q; } return q; }

export class Chart {
  private rooms: Room[]; private pack: Package; private cache = new Map<string, {shape: Path2D; fill?: string; stroke?: string; width: number}[]>(); private doors = new Map<string, [Vec3, Vec3][]>();
  private dial; private paper = sheet(864, 536); private ctx: C; private was = '';
  constructor(pack: Package, small: HTMLCanvasElement, clock: HTMLCanvasElement) {
    this.pack = pack; this.rooms = pack.rooms ?? []; small.width = 864; small.height = 536; this.ctx = small.getContext('2d')!; this.dial = dial(clock);
    // A door belongs to the deck whose floor is nearest below its foot.
    for (const l of (pack.leaves ?? []).flat()) {
      let best = '', gap = 1e9; for (const m of this.rooms) { const far = Math.max(0, m.lo[0] - l.a[0], l.a[0] - m.hi[0], m.lo[1] - l.a[1], l.a[1] - m.hi[1]); if (far > 6) continue; const g = Math.abs(m.lo[2] - l.a[2]) + far * .1; if (g < gap) { gap = g; best = m.d; } }
      if (gap < 1.4) { const k = this.key(best), a = this.doors.get(k); if (a) a.push([l.a, l.b]); else this.doors.set(k, [[l.a, l.b]]); }
    }
  }
  private key = (d: string) => d === 'lowerOrlop' ? 'orlop' : d;
  on(d: string) { return this.rooms.filter(m => this.key(m.d) === this.key(d)); }
  at(d: string, x: number, y: number) { return this.on(d).filter(m => inside(m.ring, x, y)).sort((a, b) => (a.hi[0] - a.lo[0]) * (a.hi[1] - a.lo[1]) - (b.hi[0] - b.lo[0]) * (b.hi[1] - b.lo[1]))[0]; }
  // The height of a deck at this place, from the nearest room on it.
  floor(d: string, x: number, y: number) { let z = NaN, gap = 1e9; for (const m of this.on(d)) { const g = Math.hypot(m.at[0] - x, m.at[1] - y); if (g < gap) { gap = g; z = m.lo[2]; } } return z; }
  private bands(d: string) {
    const k = this.key(d); let all = this.cache.get(k); if (all) return all; all = []; this.cache.set(k, all);
    const add = (rings: Ring[], close: boolean, fill: string | undefined, stroke: string | undefined, width: number) => { const shape = new Path2D(); for (const p of rings) { p.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y)); if (close) shape.closePath(); } all!.push({shape, fill, stroke, width}); };
    const out = this.pack.plans?.[k] as Ring | undefined; if (out) add([out], true, '#f4e6c1', '#654527', .19);
    const rooms = this.on(k), dark = rooms.filter(m => /casing|shaft|trunk|void|funnel|hatch/i.test(m.name + ' ' + m.purpose)), wet = rooms.filter(m => /bath|lavator|w\.?c|toilet/i.test(m.purpose));
    if (!out) add(rooms.map(m => m.ring), true, '#f4e6c1', undefined, 0);
    add(dark.map(m => m.ring), true, '#acb9a7', undefined, 0); add(wet.map(m => m.ring), true, '#dfe0cd', undefined, 0);
    add(rooms.map(m => m.ring), true, undefined, '#503720', .17);
    add((this.doors.get(k) ?? []).map(([a, b]) => [[a[0], a[1]], [b[0], b[1]]]), false, undefined, '#f4e6c1', .3); return all;
  }
  draw(ctx: C, d: string) { ctx.lineJoin = 'round'; ctx.lineCap = 'butt'; for (const {shape, fill, stroke, width} of this.bands(d)) { if (fill) { ctx.fillStyle = fill; ctx.fill(shape); } if (stroke) { ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.stroke(shape); } } }

  // The small sheet in the corner: the plan slides under fixed paper.
  small(p: Spot, minutes: number) {
    this.dial(minutes); const key = [p.deck, p.x.toFixed(2), p.y.toFixed(2), p.yaw.toFixed(3)].join('/'); if (key === this.was) return; this.was = key;
    const c = this.ctx, w = 864, h = 536; c.fillStyle = 'white'; c.fillRect(0, 0, w, h); c.fillStyle = '#33251a'; c.font = 'bold 48px Georgia,serif'; c.textAlign = 'center'; c.fillText(deckName(p.deck).toUpperCase(), w / 2, 76, 304);
    c.save(); c.beginPath(); c.rect(23, 100, w - 46, h - 123); c.clip(); c.translate(w / 2, (h + 77) / 2); c.fillStyle = '#bacfd3'; c.fillRect(-w / 2, -h / 2, w, h); c.strokeStyle = '#688b8c65'; c.lineWidth = 1.7;
    for (let i = -216; i <= 216; i += 14) { c.beginPath(); c.moveTo(-w / 2, i); c.lineTo(w / 2, i); c.stroke(); }
    c.save(); c.scale(21, -21); c.translate(-p.x, -p.y); this.draw(c, p.deck); c.restore(); c.rotate(-p.yaw);
    const glow = c.createRadialGradient(0, 0, 18, 0, 0, 135); glow.addColorStop(0, '#ae351764'); glow.addColorStop(1, '#b3351400'); c.fillStyle = glow; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 135, -.62, .62); c.fill();
    c.beginPath(); c.moveTo(43, 0); c.lineTo(-31, 26); c.lineTo(-18, 0); c.lineTo(-31, -26); c.closePath(); c.shadowColor = '#38271e'; c.shadowBlur = 6; c.strokeStyle = '#fffbea'; c.lineWidth = 9; c.stroke(); c.fillStyle = '#a6291c'; c.fill(); c.restore();
    c.save(); c.globalCompositeOperation = 'multiply'; c.drawImage(this.paper, 0, 0); c.restore();
  }

  // The whole plan, in a panel: drag, zoom, click to go. Returns how to end it.
  open(host: HTMLElement, p: Spot, go: (d: string, x: number, y: number, m?: Room) => boolean) {
    const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '') => { const e = document.createElement(tag); e.className = cls; host.append(e); return e; };
    const bar = make('div', 'mapbar'), canvas = make('canvas', 'mapsheet'), hint = make('div', 'maphint'), foot = make('div', 'mapcaption'), ctx = canvas.getContext('2d')!, pick = document.createElement('select');
    let d = this.key(p.deck), at = [p.x, p.y], width = 52, drag: number[] | null = null, scale = 1, w = 1, h = 1; const TEXT = 'Click a floor or room to visit. Drag to pan, scroll to zoom. Q / A change deck.';
    pick.setAttribute('aria-label', 'Deck on plan'); for (const k of [...LEVELS].reverse()) pick.add(new Option(deckName(k), k));
    const button = (t: string, f: () => void) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; bar.append(b); }, change = (k?: string) => { if (!k) return; d = pick.value = k; paint(); };
    pick.value = d; pick.onchange = () => change(pick.value); bar.append(pick);
    button('Whole deck', () => { width = Math.max(284, 30 * 1.075 * canvas.clientWidth / Math.max(1, canvas.clientHeight)); at = [129, 0]; paint(); }); button('Here', () => { at = [p.x, p.y]; width = 52; change(this.key(p.deck)); });
    foot.textContent = 'Port ↑     ·     Bow →     ·     You are on ' + deckName(p.deck); hint.textContent = TEXT;
    const paint = () => {
      w = canvas.clientWidth; h = canvas.clientHeight; if (!w) return; const k = Math.min(devicePixelRatio, 2); canvas.width = w * k; canvas.height = h * k; ctx.scale(k, k); scale = w / width;
      const pos = (x: number, y: number) => [w / 2 + scale * (x - at[0]), h / 2 - scale * (y - at[1])]; ctx.fillStyle = '#a5bbb4'; ctx.fillRect(0, 0, w, h);
      ctx.save(); const [ox, oy] = pos(0, 0); ctx.translate(ox, oy); ctx.scale(scale, -scale); this.draw(ctx, d); ctx.restore(); const [px, py] = pos(p.x, p.y);
      if (scale > 6) { // names that fit into their rooms and do not touch
        const taken: number[][] = []; ctx.font = 'italic 15px Georgia'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = '#f4e6c1'; ctx.fillStyle = '#422810';
        for (const m of this.on(d)) {
          const [x, y] = pos(m.at[0], m.at[1]), wide = (m.hi[0] - m.lo[0]) * scale, half = ctx.measureText(m.name).width / 2 + 6;
          if ((m.hi[1] - m.lo[1]) * scale < 22 || half * 2 > wide || y < 14 || y > h - 14 || x < half || x > w - half || (d === this.key(p.deck) && Math.abs(x - px) < half + 20 && Math.abs(y - py) < 29) || taken.some(a => Math.abs(x - a[0]) < half + a[2] && Math.abs(y - a[1]) < 23)) continue;
          ctx.strokeText(m.name, x, y + 5); ctx.fillText(m.name, x, y + 5); taken.push([x, y, half]);
        }
      }
      ctx.save(); ctx.translate(px, py); ctx.rotate(-p.yaw); ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, 9); ctx.lineTo(-5, 0); ctx.lineTo(-10, -9); ctx.closePath(); ctx.strokeStyle = '#fff9de'; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = d === this.key(p.deck) ? '#a22f20' : '#605a4f'; ctx.fill(); ctx.restore();
    };
    const where = (e: MouseEvent) => [at[0] + (e.offsetX - w / 2) / scale, at[1] - (e.offsetY - h / 2) / scale];
    canvas.addEventListener('wheel', e => { e.preventDefault(); const k = Math.min(300, Math.max(4, width * Math.exp(.0016 * e.deltaY))); at = [at[0] + (e.offsetX - w / 2) * (width - k) / w, at[1] - (e.offsetY - h / 2) * (width - k) / w]; width = k; paint(); }, {passive: false});
    canvas.onpointerdown = e => { drag = [e.clientX, e.clientY, ...at]; canvas.setPointerCapture(e.pointerId); };
    canvas.onpointermove = e => { if (!drag) { const [x, y] = where(e); hint.textContent = this.at(d, x, y)?.name ?? TEXT; return; } at = [drag[2] + (drag[0] - e.clientX) / scale, drag[3] - (drag[1] - e.clientY) / scale]; paint(); };
    canvas.onpointerup = e => { if (!drag) return; const click = Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 5; drag = null; if (click) { const [x, y] = where(e); if (!go(d, x, y, this.at(d, x, y))) hint.textContent = 'No floor to stand on there. Choose a clear spot nearby.'; } };
    canvas.onpointercancel = () => { drag = null; };
    const key = (e: KeyboardEvent) => { if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return; const step = ({KeyQ: 1, PageUp: 1, KeyA: -1, PageDown: -1} as Record<string, number>)[e.code]; if (step) { e.preventDefault(); change(LEVELS[LEVELS.indexOf(d) + step]); } };
    host.addEventListener('keydown', key); canvas.tabIndex = 0; canvas.focus(); const see = new ResizeObserver(paint); see.observe(canvas); paint();
    return () => { see.disconnect(); host.removeEventListener('keydown', key); };
  }
}
