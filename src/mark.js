// Marking tool: a deck plan, corrected by its control marks (data/controls),
// with the model's openings and the manually marked stairs drawn over it.
// Every plan is shown in the same ship metres, so a stair drawn on two plans
// should lie in the same place on both; the other plans' drawing of each stair
// is laid over this one to show whether it does.
//
// Rectangles drawn here are saved to data/marks/<deck>.json (through the dev
// server): x0..y1 in ship metres under the correction as it was when saved,
// `drawn` the same box on the plan as drawn (which is what stays true when the
// correction changes), `scan` two of its corners in pixels of the original plate.

import { SHIP as S } from './ship/shipDef.js';
import { deckOpenings, levelZ } from './ship/structures.js';
import { deckZ, halfBreadth } from './ship/hull.js';
import { tiedTargets } from './ship/ties.js';
import { solvePlan } from './ship/planSolve.js';
import { warpPicture, invert, mapBox } from './planWarp.js';

const KINDS = {
  stair: '#d66fd6', 'crew stair': '#4fc3d9', 'spiral stair': '#4fc3d9', ladder: '#e8c14f', lift: '#9b6fe0',
  hatch: '#5cb85c', casing: '#d9534f', 'model is wrong here': '#ff7b39', other: '#b0bec5',
};
// Plan names that differ from the model's name for that level, and their labels.
const LEVEL = { lowerOrlop: 'lower orlop' };
const LABEL = { tankTop: 'tank top', lowerOrlop: 'lower orlop' };
const MODEL = { casing: '#d9534f', hatch: '#2e8b2e', stair: '#b03ab0', lift: '#6a3fc0' };
const $ = (id) => document.getElementById(id);
const cv = $('c'), g = cv.getContext('2d');

const index = await (await fetch('/evidence/plans/index.json')).json();
const K = index.pxPerM, X0 = index.x0, YT = index.yTop;
const decks = Object.keys(index.plans).filter((d) => (index.plans[d].plane ?? 'deck') === 'deck'); // whole deck plans only: no profiles, sections or details
let deck = new URLSearchParams(location.search).get('deck') || 'E';
let img = null, marks = [], sel = -1, showModel = false, showGrid = false, corrected = true, showOthers = true;
// Each plan's correction, solved from its control marks as they are now (the
// shared features take their place from the marks on the profile). null for a
// plan with nothing marked: it is shown as drawn.
const getJson = async (u) => { try { const r = await fetch(u); return r.ok ? await r.json() : null; } catch { return null; } };
const FITS = {}, CONTROLS = {};
{
  const onProfile = await getJson('/api/controls/profile');
  await Promise.all(decks.map(async (d) => {
    const m = CONTROLS[d] = await getJson(`/api/controls/${d}`);
    try { FITS[d] = m && Object.keys(m).length ? solvePlan(tiedTargets(d, onProfile), m) : null; } catch { FITS[d] = null; }
  }));
}
const fwd = (x, y) => (FITS[deck] ? FITS[deck].map(x, y) : [x, y]); // as drawn -> ship metres
const inv = (X, Y) => invert(FITS[deck], X, Y); // and back
const r2 = (b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.round(v * 100) / 100]));
// Every deck's marks as they were when the page opened (this deck's own are
// `marks`, kept current), for showing the other decks' stairs over this one.
const ALLMARKS = Object.fromEntries(await Promise.all(decks.map(async (d) => [d, (await getJson(`/api/marks/${d}`)) ?? []])));
const union = (p, b) => (p ? { x0: Math.min(p.x0, b.x0), x1: Math.max(p.x1, b.x1), y0: Math.min(p.y0, b.y0), y1: Math.max(p.y1, b.y1) } : { ...b });
// A mark's box in ship metres on deck d: this deck's as it stands on screen,
// another deck's from where it was drawn, under that deck's correction.
const placeOf = (m, d) => (d === deck || !m.drawn || !FITS[d] ? box(m) : mapBox(m.drawn, (x, y) => FITS[d].map(x, y)));
// `final` is the box of the finalised marks alone.
let placedCache = {};
function placedOn(d) {
  if (d !== deck && placedCache[d]) return placedCache[d];
  const list = d === deck ? marks : ALLMARKS[d] ?? [], out = {};
  for (const m of list) {
    if (!m.stair) continue;
    const b = placeOf(m, d), p = out[m.stair];
    out[m.stair] = { ...union(p, b), final: m.final ? union(p?.final, b) : p?.final };
  }
  if (d !== deck) placedCache[d] = out;
  return out;
}
let view = { s: 0.5, ox: 0, oy: 0 }; // screen = plan px * s + o
let drag = null, saveTimer = 0;

// What is on screen is ship metres while the plan is shown corrected, and the
// plan as drawn while it is not; either way one metre is K pixels of picture.
const toShip = (u, v) => [X0 + u / K, YT - v / K];
const toPlan = (x, y) => [(x - X0) * K, (YT - y) * K];
const toScreen = (x, y) => { const [u, v] = toPlan(x, y); return [u * view.s + view.ox, v * view.s + view.oy]; };
const fromScreen = (sx, sy) => toShip((sx - view.ox) / view.s, (sy - view.oy) / view.s);
const isCorrected = () => corrected && !!FITS[deck];
// A mark's box as it is on screen, and a box on screen put into a mark.
const box = (m) => ({ x0: m.x0, x1: m.x1, y0: m.y0, y1: m.y1 });
const shown = (m) => (isCorrected() ? box(m) : m.drawn);
function put(m, b) {
  if (isCorrected()) { Object.assign(m, b); m.drawn = mapBox(b, inv); }
  else { m.drawn = { ...b }; Object.assign(m, mapBox(b, fwd)); }
}
const toScan = (x, y) => { const [a, b, c, d, e, f] = index.plans[deck].toScan, u = (x - X0) * K, v = (YT - y) * K; return [a * u + b * v + c, d * u + e * v + f].map((n) => Math.round(n * 10) / 10); };

for (const d of decks) {
  const b = document.createElement('button');
  b.textContent = LABEL[d] ?? d;
  b.onclick = () => load(d);
  b.dataset.deck = d;
  $('decks').append(b, ' ');
}
for (const k of Object.keys(KINDS)) $('kind').append(new Option(k, k));

function resize() {
  cv.width = window.innerWidth - 300;
  cv.height = window.innerHeight - 41;
  draw();
}
window.addEventListener('resize', resize);

async function load(d) {
  if (img) ALLMARKS[deck] = marks; // what was marked on the deck being left, for showing over the others
  placedCache = {};
  deck = d;
  history.replaceState(null, '', `?deck=${d}`);
  for (const b of $('decks').children) b.classList.toggle('on', b.dataset.deck === d);
  $('how').textContent = index.plans[d].how;
  sel = -1;
  const loaded = await (await fetch(`/api/marks/${d}`)).json();
  if (deck !== d) return; // another deck was chosen meanwhile
  // A mark is kept where it was drawn on the plan, and placed afresh by the
  // correction as it is now. (One saved before the plans were shown corrected
  // has only its box as drawn.)
  marks = loaded.map((m) => { const drawn = m.drawn ?? box(m); return { ...m, drawn, ...r2(mapBox(drawn, fwd)) }; });
  $('corr').classList.toggle('on', isCorrected());
  $('corr').disabled = !FITS[d];
  // Every plan is in the same ship coordinates, so the view is left alone:
  // the same part of the ship stays on screen at the same zoom on every deck.
  const next = new Image();
  next.onload = () => {
    if (deck !== d) return; // another deck was chosen meanwhile
    const first = !img;
    img = next; img.of = d;
    unwarp();
    if (first) fit();
    draw();
  };
  next.src = `/evidence/plans/${index.plans[d].file}`;
  refresh();
}
function fit() {
  view.s = Math.min(cv.width / img.width, 2);
  view.ox = 0;
  view.oy = (cv.height - img.height * view.s) / 2;
}

function save() {
  clearTimeout(saveTimer);
  $('status').textContent = 'saving';
  saveTimer = setTimeout(async () => {
    const r = await fetch(`/api/marks/${deck}`, { method: 'POST', body: JSON.stringify(marks) });
    $('status').textContent = r.ok ? `saved ${marks.length}` : 'NOT SAVED';
  }, 300);
}

function rectPath(m) {
  const [ax, ay] = toScreen(m.x0, m.y1), [bx, by] = toScreen(m.x1, m.y0);
  return [ax, ay, bx - ax, by - ay];
}
// The picture with the correction applied: made once for each plan, then simply drawn.
let warped = null;
function unwarp() {
  if (warped) warped.canvas.width = warped.canvas.height = 0; // hand its memory back now
  warped = null;
}
function draw() {
  g.fillStyle = '#0b1016';
  g.fillRect(0, 0, cv.width, cv.height);
  if (!img || !img.complete) return;
  g.imageSmoothingEnabled = view.s < 1;
  // (A picture still on screen from the plan before this one is shown as it is.)
  if (isCorrected() && img.of === deck) {
    warped ??= warpPicture(img, FITS[deck], { K, X0, YT });
    g.drawImage(warped.canvas, view.ox - warped.pad * view.s, view.oy - warped.pad * view.s, warped.canvas.width * view.s, warped.canvas.height * view.s);
  } else g.drawImage(img, view.ox, view.oy, img.width * view.s, img.height * view.s);
  if (showGrid) {
    g.lineWidth = 1; g.font = '11px ui-monospace, monospace';
    for (let x = -10; x <= 260; x += 5) {
      const [sx] = toScreen(x, 0);
      g.strokeStyle = x % 50 === 0 ? 'rgba(220,60,60,.7)' : 'rgba(220,60,60,.25)';
      g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx, cv.height); g.stroke();
      if (x % 10 === 0) { g.fillStyle = '#c33'; g.fillText(String(x), sx + 2, 12); }
    }
    for (let y = -15; y <= 15; y += 5) {
      const [, sy] = toScreen(0, y);
      g.strokeStyle = 'rgba(60,60,220,.3)';
      g.beginPath(); g.moveTo(0, sy); g.lineTo(cv.width, sy); g.stroke();
    }
  }
  if (showModel) {
    // The model's hull at this deck, its bulkheads, and what it leaves open.
    // The orlop and lower orlop exist only towards the ends of the ship, so
    // their outline is drawn only where the model has them.
    const name = LEVEL[deck] ?? deck, zAt = (x) => levelZ(name, x);
    {
      g.strokeStyle = 'rgba(40,120,220,.8)'; g.lineWidth = 1.5;
      for (const side of [1, -1]) {
        g.beginPath();
        let pen = false;
        for (let x = -9; x <= 260; x += 0.5) {
          const z = zAt(x);
          if (z === null) { pen = false; continue; }
          const [sx, sy] = toScreen(x, side * halfBreadth(x, z));
          pen ? g.lineTo(sx, sy) : g.moveTo(sx, sy);
          pen = true;
        }
        g.stroke();
      }
      g.setLineDash([2, 4]); g.strokeStyle = 'rgba(230,170,0,.9)';
      for (const b of S.bulkheads) {
        const z = zAt(b.x);
        if (z === null || z > deckZ(b.top, b.x) + 0.1) continue; // no deck here, or above this bulkhead's top
        const hb = halfBreadth(b.x, z), [sx, s0] = toScreen(b.x, hb), [, s1] = toScreen(b.x, -hb);
        g.beginPath(); g.moveTo(sx, s0); g.lineTo(sx, s1); g.stroke();
        g.fillStyle = '#c90'; g.font = 'bold 12px system-ui'; g.fillText(b.id, sx + 3, s0 + 13);
      }
      g.setLineDash([7, 4]); g.lineWidth = 2;
      for (const o of deckOpenings(name)) {
        g.strokeStyle = o.class === 'crew' ? '#1596b0' : MODEL[o.kind];
        if (o.radius) { const [cx, cy] = toScreen((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2); g.beginPath(); g.arc(cx, cy, o.radius * K * view.s, 0, 7); g.stroke(); }
        else g.strokeRect(...rectPath(o));
        const [tx, ty] = toScreen(o.x0, o.y1);
        g.fillStyle = g.strokeStyle; g.font = '11px system-ui'; g.fillText(o.id, tx + 2, ty - 3);
      }
      g.setLineDash([]);
      // The hatches and casings as marked on this plan in the control-point
      // tool, as that tool shows them: on the drawn lines. The dashed outline
      // of the same thing is the model's, so the gap between the two is what
      // the correction leaves between this plan and the model there.
      g.lineWidth = 1.5; g.strokeStyle = '#4fd68a'; g.fillStyle = 'rgba(79,214,138,.12)';
      for (const m of Object.values(CONTROLS[deck] ?? {})) {
        if (m?.type !== 'rect' || !m.img) continue;
        const [a, b] = m.img.map(([x, y]) => (isCorrected() ? fwd(x, y) : [x, y]));
        const r = rectPath({ x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]) });
        g.fillRect(...r); g.strokeRect(...r);
      }
    }
  }
  // Where the other plans draw the stairs this plan draws (and the ones that
  // pass it by): thin dashed boxes lettered with the plan they come from. Only
  // on the corrected plan, where every plan is in the same ship metres.
  if (showOthers && isCorrected()) {
    g.lineWidth = 1.5; g.font = 'bold 11px system-ui';
    const here = placedOn(deck);
    for (const d of decks) {
      if (d === deck) continue;
      for (const [name, b] of Object.entries(placedOn(d))) {
        const r = rectPath(b);
        if (r[0] > cv.width || r[0] + r[2] < 0 || r[1] > cv.height || r[1] + r[3] < 0) continue;
        g.strokeStyle = g.fillStyle = here[name] ? '#0b62c4' : '#7d8794'; // blue: this plan draws the stair too
        g.setLineDash(b.final ? [10, 3] : [4, 3]); // long dashes: finalised on that deck
        g.strokeRect(...r);
        if (view.s > 0.9) g.fillText(`${LABEL[d] ?? d}${b.final ? ' ✓' : ''}`, r[0] + r[2] + 3, r[1] + 10);
      }
    }
    g.setLineDash([]);
  }
  marks.forEach((m, i) => {
    const r = rectPath(shown(m)), c = KINDS[m.kind] || '#fff';
    g.fillStyle = `${c}33`; g.fillRect(...r);
    // Finalised: a heavy outline in the green of a settled stair, and a tick.
    g.strokeStyle = m.final ? '#0c7a35' : c; g.lineWidth = (i === sel ? 3 : 1.5) + (m.final ? 1.5 : 0); g.strokeRect(...r);
    g.fillStyle = m.final ? '#0c7a35' : c; g.font = 'bold 12px system-ui';
    g.fillText(`${m.final ? '✓ ' : ''}${m.label || m.stair || m.kind}`, r[0] + 3, r[1] + r[3] + 13);
    if (i === sel) for (const [hx, hy] of corners(m)) { g.fillStyle = '#fff'; g.fillRect(hx - 4, hy - 4, 8, 8); }
  });
}
const corners = (m) => { const b = shown(m); return [[b.x0, b.y0], [b.x0, b.y1], [b.x1, b.y0], [b.x1, b.y1]].map(([x, y]) => toScreen(x, y)); };

function refresh() {
  const list = $('list');
  list.textContent = '';
  if (!marks.length) list.innerHTML = '<span class="hint">None yet.</span>';
  marks.forEach((m, i) => {
    const d = document.createElement('div');
    d.className = i === sel ? 'sel' : '';
    d.innerHTML = `<span class="k" style="background:${KINDS[m.kind]}"></span>`;
    d.append(`${m.final ? '✓ ' : ''}${m.label || m.stair || m.kind}  (x ${m.x0.toFixed(1)} to ${m.x1.toFixed(1)})`);
    d.onclick = () => { sel = i; centre(m); refresh(); };
    list.append(d);
  });
  const m = marks[sel];
  $('form').style.display = m ? '' : 'none';
  if (m) {
    $('kind').value = m.kind; $('label').value = m.label || ''; $('runs').value = m.runs || ''; $('note').value = m.note || '';
    $('stair').value = m.stair || ''; $('final').checked = !!m.final;
    $('from').textContent = m.find ? `Taken over from the box found by machine (${m.find}).` : '';
    $('dims').textContent = `x ${m.x0.toFixed(2)} to ${m.x1.toFixed(2)} m forward of the AP (${(m.x1 - m.x0).toFixed(2)} m long); ${m.y0.toFixed(2)} to ${m.y1.toFixed(2)} m to port (${(m.y1 - m.y0).toFixed(2)} m wide)`;
  }
  // How far apart the decks have each stair that is finalised on two or more.
  const ties = {};
  for (const d of decks) for (const [name, b] of Object.entries(placedOn(d))) if (b.final) (ties[name] ??= []).push([d, b.final]);
  const rowsOf = Object.entries(ties).filter(([, on]) => on.length > 1);
  $('ties').textContent = '';
  if (!rowsOf.length) $('ties').innerHTML = '<span class="hint">None yet: finalise the same stair, under the same name, on two decks.</span>';
  for (const [name, on] of rowsOf) {
    const cx = on.map(([, b]) => (b.x0 + b.x1) / 2), cy = on.map(([, b]) => (b.y0 + b.y1) / 2), row = document.createElement('div');
    row.textContent = `${name} (${on.map(([d]) => LABEL[d] ?? d).join(', ')}): ${(Math.max(...cx) - Math.min(...cx)).toFixed(2)} m apart along, ${(Math.max(...cy) - Math.min(...cy)).toFixed(2)} m across`;
    row.title = row.textContent;
    $('ties').append(row);
  }
  draw();
}
function centre(mark) {
  const m = shown(mark), [sx, sy] = toScreen((m.x0 + m.x1) / 2, (m.y0 + m.y1) / 2);
  if (sx < 40 || sx > cv.width - 40 || sy < 40 || sy > cv.height - 40) { view.ox += cv.width / 2 - sx; view.oy += cv.height / 2 - sy; }
}
for (const [id, key] of [['kind', 'kind'], ['label', 'label'], ['stair', 'stair'], ['runs', 'runs'], ['note', 'note']]) {
  $(id).addEventListener('input', () => { if (marks[sel]) { marks[sel][key] = $(id).value; save(); refresh(); } });
}
$('final').addEventListener('change', () => { if (marks[sel]) { marks[sel].final = $('final').checked; save(); refresh(); } });
$('del').onclick = () => { if (sel >= 0) { marks.splice(sel, 1); sel = -1; save(); refresh(); } };
$('model').onclick = () => { showModel = !showModel; $('model').classList.toggle('on', showModel); draw(); };
$('fit').onclick = () => { if (img) { fit(); draw(); } };
$('grid').onclick =() => { showGrid = !showGrid; $('grid').classList.toggle('on', showGrid); draw(); };
$('corr').onclick = () => { corrected = !corrected; $('corr').classList.toggle('on', isCorrected()); draw(); };
$('others').onclick = () => { showOthers = !showOthers; $('others').classList.toggle('on', showOthers); draw(); };

const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const hit = (sx, sy) => {
  for (let i = marks.length - 1; i >= 0; i--) { const [x, y, w, h] = rectPath(shown(marks[i])); if (sx >= x && sx <= x + w && sy >= y && sy <= y + h) return i; }
  return -1;
};
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('mousedown', (e) => {
  const [sx, sy] = at(e);
  if (e.button !== 0) { drag = { type: 'pan', sx, sy, ox: view.ox, oy: view.oy }; return; }
  const m = marks[sel];
  if (m) {
    const k = corners(m).findIndex(([hx, hy]) => Math.abs(hx - sx) < 7 && Math.abs(hy - sy) < 7);
    if (k >= 0) { drag = { type: 'corner', xk: k < 2 ? 'x0' : 'x1', yk: k % 2 ? 'y1' : 'y0' }; return; }
  }
  const i = hit(sx, sy);
  if (i >= 0) { sel = i; const [x, y] = fromScreen(sx, sy); drag = { type: 'move', x, y, m: { ...shown(marks[i]) } }; refresh(); return; }
  const [x, y] = fromScreen(sx, sy);
  drag = { type: 'new', x, y };
  sel = -1;
});
window.addEventListener('mousemove', (e) => {
  const [sx, sy] = at(e), [x, y] = fromScreen(sx, sy);
  $('pos').textContent = `x ${x.toFixed(1)} m   ${Math.abs(y).toFixed(1)} m ${y >= 0 ? 'to port' : 'to starboard'}`;
  if (!drag) return;
  if (drag.type === 'pan') { view.ox = drag.ox + sx - drag.sx; view.oy = drag.oy + sy - drag.sy; }
  if (drag.type === 'new' && (Math.abs(x - drag.x) > 0.2 || Math.abs(y - drag.y) > 0.2)) {
    if (!drag.made) { marks.push({ kind: 'stair', label: '', runs: '', note: '', x0: 0, x1: 0, y0: 0, y1: 0 }); sel = marks.length - 1; drag.made = true; }
    put(marks[sel], { x0: Math.min(x, drag.x), x1: Math.max(x, drag.x), y0: Math.min(y, drag.y), y1: Math.max(y, drag.y) });
  }
  if (drag.type === 'move') { const dx = x - drag.x, dy = y - drag.y; put(marks[sel], { x0: drag.m.x0 + dx, x1: drag.m.x1 + dx, y0: drag.m.y0 + dy, y1: drag.m.y1 + dy }); drag.moved = true; }
  if (drag.type === 'corner') { put(marks[sel], { ...shown(marks[sel]), [drag.xk]: x, [drag.yk]: y }); drag.moved = true; }
  draw();
});
window.addEventListener('mouseup', () => {
  if (!drag) return;
  // (A click that only selects a mark moves nothing and saves nothing.)
  const changed = drag.type === 'new' ? !!drag.made : drag.type !== 'pan' && !!drag.moved;
  if (changed) {
    // Keep x0 < x1 and y0 < y1, to the centimetre, both as shown and as drawn.
    const m = marks[sel], b = shown(m);
    put(m, r2({ x0: Math.min(b.x0, b.x1), x1: Math.max(b.x0, b.x1), y0: Math.min(b.y0, b.y1), y1: Math.max(b.y0, b.y1) }));
    Object.assign(m, r2(box(m))); m.drawn = r2(m.drawn);
    m.scan = [toScan(m.drawn.x0, m.drawn.y1), toScan(m.drawn.x1, m.drawn.y0)];
    save();
  }
  drag = null;
  refresh();
});
cv.addEventListener('wheel', (e) => {
  e.preventDefault();
  const [sx, sy] = at(e), f = Math.exp(-e.deltaY * 0.0015), s = Math.min(6, Math.max(0.1, view.s * f));
  view.ox = sx - (sx - view.ox) * (s / view.s); view.oy = sy - (sy - view.oy) * (s / view.s); view.s = s;
  draw();
}, { passive: false });
window.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select')) return;
  if ((e.code === 'Delete' || e.code === 'Backspace') && sel >= 0) { marks.splice(sel, 1); sel = -1; save(); refresh(); }
  if (e.code === 'Escape') { sel = -1; refresh(); }
  // Q and A step up and down through the decks (the list runs top to bottom).
  if (e.code === 'KeyQ' || e.code === 'KeyA') {
    const i = decks.indexOf(deck) + (e.code === 'KeyQ' ? -1 : 1);
    if (i >= 0 && i < decks.length) load(decks[i]);
  }
});

resize();
load(decks.includes(deck) ? deck : 'E');
