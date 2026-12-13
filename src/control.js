// Control points: mark, on each rectified deck plan, the features whose true
// place in the ship is known (src/ship/controls.js). The plan is re-warped on
// screen as each one is added, so the correction can be watched taking shape.
//
// Saved to data/controls/<deck>.json through the dev server, keyed by feature:
//   { type, img: [[x, y], [x, y]], scan: [[px, py], [px, py]], expect: { x, y } }
// `img` is ship metres under the plan's present two-point placement; `scan` is
// the same two points as pixels of the original plate, which stay valid when
// the plans are re-cut. A feature the plan does not draw is { absent: true }.

import { controlError, planZ, hasHullLine, straightLineTargets, nextStraightLine, STRAIGHT, outlineTargets, nextOutline, OUTLINE } from './ship/controls.js';
import { tiedTargets } from './ship/ties.js';
import { solvePlan, isAcross, quadOf, cornersOf, boxOf, edgesOf, hasEdges } from './ship/planSolve.js';
import { halfBreadth } from './ship/hull.js';

const $ = (id) => document.getElementById(id);
const cv = $('c'), g = cv.getContext('2d');
const LABEL = { tankTop: 'tank top', lowerOrlop: 'lower orlop' };

const index = await (await fetch('/evidence/plans/index.json')).json();
// Each drawing's picture has its own fineness (pixels a metre), its own left
// edge (metres along the page) and its own top edge (height, or distance to
// port). These are the present drawing's, set when it is loaded.
let K = index.pxPerM, X0 = index.x0, YT = index.yTop;
let refit = false; // the next picture to arrive should be shown whole
let planeNow = 'deck'; // which plane the present drawing is in: deck, detail, profile or section
const decks = Object.keys(index.plans);
let deck = new URLSearchParams(location.search).get('deck') || 'E';
let img = null, targets = [], marks = {}, selId = null, corrected = true;
let wantId = null; // the feature being followed from deck to deck
// The features the ship is known to have on this drawing, and the straight
// lines asked for but not yet drawn. `targets` is those plus the straight
// lines the drawing's marks already hold.
let known = [], pending = [];
function setTargets() {
  pending = pending.filter((id) => !marks[id]);
  targets = [...outlineTargets(marks, pending.filter((id) => OUTLINE.test(id))), ...known, ...straightLineTargets(marks, pending.filter((id) => STRAIGHT.test(id)))];
  if (known.frame) targets.frame = known.frame;
  if (known.tie) targets.tie = true; // a whole deck's plan: lined up with the other decks on its features
}
// --- What is being asked for, and notes ---
// data/requests.json lists the features wanted on each drawing and a few
// questions. The tool shows them as a list that jumps to each one, and keeps
// whatever is typed beside a feature (data/notes/<drawing>.json, by feature)
// or in answer to a question (data/notes/general.json, by question id).
let asks = { items: [], questions: [] };
try { asks = await (await fetch('/data/requests.json')).json(); } catch { /* nothing asked for */ }
const askDecks = [...new Set(asks.items.map((i) => i.deck))].filter((d) => index.plans[d]);
const getJson = async (u) => { try { const r = await fetch(u); return r.ok ? await r.json() : {}; } catch { return {}; } };
const allMarks = Object.fromEntries(await Promise.all(askDecks.map(async (d) => [d, await getJson(`/api/controls/${d}`)])));
const allNotes = Object.fromEntries(await Promise.all(askDecks.map(async (d) => [d, await getJson(`/api/notes/${d}`)])));
const general = await getJson('/api/notes/general');
let notes = {}; // this drawing's, by feature
let jump = new URLSearchParams(location.search).get('feature'); // a feature to go to once the drawing is up
const noteTimers = {};
function saveNotes(d, value) {
  clearTimeout(noteTimers[d]);
  $('status').textContent = 'saving';
  noteTimers[d] = setTimeout(async () => {
    const r = await fetch(`/api/notes/${d}`, { method: 'POST', body: JSON.stringify(value) });
    $('status').textContent = r.ok ? 'saved' : 'NOT SAVED';
  }, 400);
}
// A box to type in, bound to one key of a notes object.
function noteBox(store, key, d, placeholder) {
  const ta = document.createElement('textarea');
  ta.placeholder = placeholder; ta.value = store[key] ?? '';
  ta.oninput = () => { if (ta.value.trim()) store[key] = ta.value; else delete store[key]; saveNotes(d, store); };
  ta.onchange = renderAsks; // (when the box is left, not at every key: redrawing the list would take the cursor away)
  return ta;
}
function goTo(d, id) {
  wantId = jump = id;
  if (d === deck) { jump = null; select(id, true); } else load(d);
}
function renderAsks() {
  // Done: marked (or marked "not drawn"). A row of handles only laid on the
  // model's line and none yet moved is not done. A "please check" is done
  // once there is a note about it.
  const marked = (m) => Boolean(m) && (m.absent || !m.placed || m.placed.some(Boolean));
  const box = $('asklist'), isDone = (i) => (i.check ? Boolean(allNotes[i.deck]?.[i.feature]) : marked(allMarks[i.deck]?.[i.feature]));
  if (document.activeElement && box.contains(document.activeElement)) return; // someone is typing in it
  box.textContent = '';
  const left = asks.items.filter((i) => !isDone(i)).length, unanswered = asks.questions.filter((q) => !general[q.id]).length;
  $('asksum').textContent = asks.items.length + asks.questions.length === 0 ? 'Nothing is being asked for'
    : `Asked for: ${left} to mark${asks.questions.length ? `, ${unanswered} to answer` : ''}`;
  for (const d of askDecks) {
    const h = document.createElement('h4');
    h.textContent = `${index.plans[d].label ?? LABEL[d] ?? d}${d === deck ? ' (this drawing)' : ''}`;
    box.append(h);
    for (const i of asks.items.filter((q) => q.deck === d)) {
      const m = allMarks[d]?.[i.feature], row = document.createElement('div');
      row.className = `t${isDone(i) ? (m?.absent ? ' absent' : ' done') : ''}${d === deck && i.feature === selId ? ' sel' : ''}`;
      row.title = i.why;
      row.innerHTML = '<span class="dot"></span><span class="name"></span>';
      row.children[1].textContent = i.feature;
      if (i.check) { const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = isDone(i) ? 'noted' : 'please check'; row.append(tag); }
      else if (m?.absent) { const tag = document.createElement('span'); tag.className = 'err'; tag.textContent = 'not drawn'; row.append(tag); }
      row.onclick = () => goTo(d, i.feature);
      box.append(row);
      if (d === deck && i.feature === selId) { const why = document.createElement('div'); why.className = 'why'; why.textContent = i.why; box.append(why); }
    }
  }
  // Questions: one line each. "Show me" goes to the place and rings it; an
  // answer is one click (click it again to take it back).
  if (asks.questions.length) { const h = document.createElement('h4'); h.textContent = 'Questions'; box.append(h); }
  for (const q of asks.questions) {
    const p = document.createElement('div'), row = document.createElement('div'), show = document.createElement('button');
    p.className = 'q'; p.textContent = q.text;
    row.className = 'row';
    show.textContent = 'show me'; show.onclick = () => showSpot(q);
    row.append(show);
    for (const o of q.options ?? []) {
      const b = document.createElement('button');
      b.textContent = o; b.classList.toggle('on', general[q.id] === o);
      b.onclick = () => { if (general[q.id] === o) delete general[q.id]; else general[q.id] = o; saveNotes('general', general); renderAsks(); };
      row.append(b);
    }
    box.append(p, row);
  }
  const p = document.createElement('div');
  p.className = 'q';
  p.textContent = 'Anything else, about this drawing or the tool:';
  box.append(p, noteBox(notes, '(this drawing)', deck, 'Optional. Saved as you type.'));
}
// A place a question points at: gone to, and ringed until something else is picked.
let spot = null;
function focusSpot() {
  if (!spot || spot.deck !== deck) return;
  view.s = Math.min(8, Math.max(0.1, Math.min(cv.width, cv.height) / (5 * spot.r * K)));
  const [sx, sy] = shipToScreen(spot.x, spot.y);
  view.ox += cv.width / 2 - sx; view.oy += cv.height / 2 - sy;
  draw();
}
function showSpot(q) {
  spot = { deck: q.deck, x: q.at[0], y: q.at[1], r: q.r };
  selId = wantId = jump = null;
  if (q.deck === deck) { refresh(); focusSpot(); } else load(q.deck);
}
let view = { s: 0.5, ox: 0, oy: 0 }; // screen = picture px * s + o
let drag = null, saveTimer = 0;
let prior = '{}', undone = [], redone = []; // undo and redo: see changed()

// --- The correction, solved from the marks ---
let fit = null; // what solve() found: see src/ship/planSolve.js
function solve() {
  fit = solvePlan(targets, marks);
  unwarp(); // the picture has to be corrected afresh
}
// Picture metres -> ship metres, and back.
function fwd(x, y) {
  return fit && corrected ? fit.map(x, y) : [x, y];
}
function inv(X, Y) {
  if (!fit || !corrected) return [X, Y];
  // The map is close to the identity, so stepping by the miss converges fast.
  let x = X, y = Y;
  for (let k = 0; k < 8; k++) { const [fx, fy] = fit.map(x, y); x += X - fx; y += Y - fy; }
  return [x, y];
}
const shipToScreen = (X, Y) => [(X - X0) * K * view.s + view.ox, (YT - Y) * K * view.s + view.oy];
const screenToShip = (sx, sy) => [X0 + (sx - view.ox) / (K * view.s), YT - (sy - view.oy) / (K * view.s)];
const imgToScreen = (x, y) => shipToScreen(...fwd(x, y));
const screenToImg = (sx, sy) => inv(...screenToShip(sx, sy));
const toScan = (x, y) => { const [a, b, c, d, e, f] = index.plans[deck].toScan, u = (x - X0) * K, v = (YT - y) * K; return [a * u + b * v + c, d * u + e * v + f].map((n) => Math.round(n * 10) / 10); };

// --- Decks ---
for (const d of decks) {
  const b = document.createElement('button');
  b.textContent = index.plans[d].label ?? LABEL[d] ?? d;
  b.dataset.deck = d;
  b.onclick = () => load(d);
  $('decks').append(b, ' ');
}
function resize() {
  cv.width = window.innerWidth - 340;
  cv.height = window.innerHeight - 41;
  draw();
}
window.addEventListener('resize', resize);
async function load(d) {
  deck = d;
  history.replaceState(null, '', `?deck=${d}`);
  for (const b of $('decks').children) b.classList.toggle('on', b.dataset.deck === d);
  // The shared features take their place from the marks on the profile, where there are any.
  const [loaded, onProfile, noted] = await Promise.all([`/api/controls/${d}`, '/api/controls/profile', `/api/notes/${d}`].map(async (u) => (await fetch(u)).json()));
  if (deck !== d) return; // another deck was chosen meanwhile
  marks = loaded;
  notes = noted;
  if (d in allNotes) allNotes[d] = notes;
  // Hull lines were first offered a side at a time. The port one carries over
  // as the line for both sides (it is written back under the new name the
  // next time anything on this drawing is saved).
  for (const kind of ['dashed', 'solid']) {
    const old = `hull, ${kind} line, port side`, id = `hull, ${kind} line`;
    if (marks[old] && !marks[id]) marks[id] = marks[old];
    if (marks[id]) { delete marks[old]; delete marks[`hull, ${kind} line, starboard side`]; }
  }
  prior = JSON.stringify(marks); undone = []; redone = [];
  known = tiedTargets(d, onProfile);
  pending = [];
  setTargets();
  $('hullhint').style.display = hasHullLine(d) ? '' : 'none';
  $('profilehint').style.display = index.plans[d].plane === 'profile' ? '' : 'none';
  $('sectionhint').style.display = d === 'section' ? '' : 'none';
  $('bodyhint').style.display = d === 'bodyPlan' ? '' : 'none';
  // Going from one drawing to another, keep the same stretch of ship on
  // screen at the same size, whatever each picture's fineness and edges. If
  // the new drawing does not show that stretch at all (a detail of two boiler
  // rooms; the midship section, whose page runs across the ship), show it whole.
  const P = index.plans[d], was = { plane: planeNow, centre: screenToShip(cv.width / 2, cv.height / 2), perPx: 1 / (K * view.s) };
  K = P.pxPerM ?? index.pxPerM; X0 = P.x0 ?? index.x0; YT = P.yTop ?? index.yTop;
  planeNow = P.plane ?? 'deck';
  view.s = 1 / (was.perPx * K);
  // Up the page means the same thing on both (height, or distance to port):
  // keep it. Otherwise go to the centre line, or to mid-height.
  const tall = (p) => p === 'profile' || p === 'section';
  const [cx, cy] = shipToScreen(was.centre[0], tall(planeNow) === tall(was.plane) ? was.centre[1] : tall(planeNow) ? 20 : 0);
  view.ox += cv.width / 2 - cx; view.oy += cv.height / 2 - cy;
  const x1 = P.x1 ?? 264;
  refit = (planeNow === 'section') !== (was.plane === 'section') || was.centre[0] < X0 || was.centre[0] > x1;
  // Stay on the same feature if this plan has it too, so one feature can be
  // followed down through the decks.
  // A plan without it (the lower orlop has no No. 6 hatch) shows nothing
  // selected, and the feature comes back on the next plan that has it.
  // A straight line belongs to the one drawing it was drawn on: "straight
  // line 1" on the next deck is some other line, so it is not followed.
  if (STRAIGHT.test(wantId ?? '') || OUTLINE.test(wantId ?? '')) wantId = null;
  selId = targets.some((t) => t.id === wantId) ? wantId : null;
  solve();
  const next = new Image();
  next.onload = () => {
    if (deck !== d) return;
    const first = !img;
    img = next; img.of = d;
    unwarp();
    if (first || refit) fitView();
    refit = false;
    // Sent here for one feature (from the "Asked for" list, or a link): go to it.
    if (jump && byId(jump)) { const id = jump; jump = null; select(id, true); return; }
    jump = null;
    if (spot?.deck === d) { focusSpot(); return; } // or for a place a question points at
    draw();
  };
  next.src = `/evidence/plans/${index.plans[d].file}`;
  refresh();
}
function fitView() {
  view.s = Math.min(cv.width / img.width, 2);
  view.ox = 0;
  view.oy = (cv.height - img.height * view.s) / 2;
}
function save() {
  clearTimeout(saveTimer);
  $('status').textContent = 'saving';
  saveTimer = setTimeout(async () => {
    const r = await fetch(`/api/controls/${deck}`, { method: 'POST', body: JSON.stringify(marks) });
    $('status').textContent = r.ok ? 'saved' : 'NOT SAVED';
  }, 300);
}
const round2 = (p) => p.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
// `placed` (a hull line only): for each handle, whether it has been put on the
// drawn line by hand. A handle still where it was laid, on the model's line,
// says nothing about the plan and must never be read as if it did.
// `corners` (a box only): its four corners as put on the drawn ones by hand,
// [after port, forward port, after starboard, forward starboard]. `img` is
// then the rectangle nearest them, so whatever reads a box as two points
// still has one. Without `corners` the box is the rectangle that was dragged.
// `edges` (a box only): points added along its edges by hand, by edge
// ({ port, starboard, after, forward }), for an edge that bows or is torn on
// the paper. A box dragged afresh has none.
function setMark(t, pts, placed, corners, edges) {
  const p = round2(corners ? boxOf(corners) : pts);
  const was = marks[t.id];
  marks[t.id] = { type: t.type, img: p, scan: p.map(([x, y]) => toScan(x, y)), expect: { x: t.x, y: t.y } };
  if (corners) { const c = round2(corners); marks[t.id].corners = c; marks[t.id].cornersScan = c.map(([x, y]) => toScan(x, y)); }
  if (edges && Object.values(edges).some((l) => l.length)) {
    const kept = Object.entries(edges).filter(([, l]) => l.length).map(([e, l]) => [e, round2(l)]);
    marks[t.id].edges = Object.fromEntries(kept);
    marks[t.id].edgesScan = Object.fromEntries(kept.map(([e, l]) => [e, l.map(([x, y]) => toScan(x, y))]));
  }
  if (was?.symmetric === false) marks[t.id].symmetric = false; // said not to be symmetrical: that stays said when it is re-drawn
  if (laid(t)) marks[t.id].placed = placed ?? p.map(() => false);
}

// --- Drawing ---
const SLICE = 96; // picture px along a tile's side (about 3 m of ship: the correction is all but straight over that)
// The picture with the correction applied, made once each time the correction
// changes (solve) and then simply drawn, however often the view moves. Working
// the correction out afresh for every tile on every redraw took a quarter of
// a second with the whole ship in view. { canvas, pad }: `pad` px of margin
// all round, for a picture the correction moves past its own edges.
let warped = null;
function warp() {
  // The picture goes over in small tiles, each with the straight-line version
  // of the correction over its own area. Tiles, not strips the full height of
  // the picture: the correction is not the same all the way across the ship
  // (port and starboard are scaled separately, a straight line moves only its
  // own side, deck heights are corrected level by level), so one strip from
  // side to side would put the picture where the marks are on one side only.
  // The correction is worked out once at each corner where tiles meet.
  const pad = 96, canvas = document.createElement('canvas'), h = canvas.getContext('2d');
  canvas.width = img.width + 2 * pad; canvas.height = img.height + 2 * pad;
  const nx = Math.ceil(img.width / SLICE), ny = Math.ceil(img.height / SLICE), n = (nx + 1) * (ny + 1);
  const P = new Float64Array(n), Q = new Float64Array(n);
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const [X, Y] = fit.map(X0 + Math.min(i * SLICE, img.width) / K, YT - Math.min(j * SLICE, img.height) / K);
      P[j * (nx + 1) + i] = (X - X0) * K + pad; Q[j * (nx + 1) + i] = (YT - Y) * K + pad;
    }
  }
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const p0 = i * SLICE, q0 = j * SLICE, w = Math.min(SLICE, img.width - p0), t = Math.min(SLICE, img.height - q0);
      const k = j * (nx + 1) + i, l = k + nx + 1; // corners k, k + 1 above; l, l + 1 below
      const a = (P[k + 1] - P[k] + P[l + 1] - P[l]) / (2 * w), b = (Q[k + 1] - Q[k] + Q[l + 1] - Q[l]) / (2 * w);
      const c = (P[l] - P[k] + P[l + 1] - P[k + 1]) / (2 * t), d = (Q[l] - Q[k] + Q[l + 1] - Q[k + 1]) / (2 * t);
      const pc = p0 + w / 2, qc = q0 + t / 2, mx = (P[k] + P[k + 1] + P[l] + P[l + 1]) / 4, my = (Q[k] + Q[k + 1] + Q[l] + Q[l + 1]) / 4;
      h.setTransform(a, b, c, d, mx - a * pc - c * qc, my - b * pc - d * qc);
      h.drawImage(img, p0, q0, w + 1, t + 1, p0, q0, w + 1, t + 1);
    }
  }
  return { canvas, pad };
}
function unwarp() {
  if (warped) warped.canvas.width = warped.canvas.height = 0; // hand its memory back now, not whenever
  warped = null;
}
function drawPlan() {
  // (A picture still on screen from the drawing before this one is shown as it is.)
  if (!fit || !corrected || img.of !== deck) { g.setTransform(view.s, 0, 0, view.s, view.ox, view.oy); g.drawImage(img, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); return; }
  warped ??= warp();
  g.setTransform(view.s, 0, 0, view.s, view.ox - warped.pad * view.s, view.oy - warped.pad * view.s);
  g.drawImage(warped.canvas, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
}
function shapePath(t, pts, map) {
  // The outline of a feature through `map` (picture or ship metres -> screen).
  g.beginPath();
  if (t.type === 'rect' && pts.length >= 4) {
    // A box as marked by hand, as the ring of points round it (ringOf): its
    // corners and whatever points were added along its edges.
    const n = 6;
    pts.forEach((a, e) => {
      const b = pts[(e + 1) % pts.length];
      for (let k = e ? 1 : 0; k <= n; k++) { const [sx, sy] = map(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n); e || k ? g.lineTo(sx, sy) : g.moveTo(sx, sy); }
    });
    g.closePath();
  } else if (t.type === 'rect') {
    const [[x0, y0], [x1, y1]] = pts, n = 8;
    const ring = [];
    for (let k = 0; k <= n; k++) ring.push([x0 + ((x1 - x0) * k) / n, y0]);
    for (let k = 0; k <= n; k++) ring.push([x1, y0 + ((y1 - y0) * k) / n]);
    for (let k = 0; k <= n; k++) ring.push([x1 - ((x1 - x0) * k) / n, y1]);
    for (let k = 0; k <= n; k++) ring.push([x0, y1 - ((y1 - y0) * k) / n]);
    ring.forEach(([x, y], i) => { const [sx, sy] = map(x, y); i ? g.lineTo(sx, sy) : g.moveTo(sx, sy); });
    g.closePath();
  } else if (t.hull && pts.length > 2) {
    // The hull as marked: a smooth curve through the handles (each stretch a
    // Bezier whose control points come from the handles either side).
    const s = pts.map((p) => map(...p));
    g.moveTo(...s[0]);
    for (let i = 0; i < s.length - 1; i++) {
      const p0 = s[Math.max(0, i - 1)], p1 = s[i], p2 = s[i + 1], p3 = s[Math.min(s.length - 1, i + 2)];
      g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
  } else if ((two(t) || t.path) && !(pts.length === 1 || t.single)) {
    // A bulkhead has two ends; the centre line runs through all its points.
    pts.forEach((p, i) => { const s = map(...p); i ? g.lineTo(...s) : g.moveTo(...s); });
    if (t.drawn && pts.length > 2) g.closePath(); // an outline drawn freehand closes itself
  } else {
    const [sx, sy] = map(...pts[0]);
    g.moveTo(sx - 9, sy); g.lineTo(sx + 9, sy); g.moveTo(sx, sy - 9); g.lineTo(sx, sy + 9);
  }
}
// A marked box as the ring of points round it, as drawn: after port corner,
// along the port side to the forward port corner, down the forward wall,
// back along the starboard side, and up the after wall. null for a plain
// dragged rectangle.
const EDGE_NAMES = ['port', 'starboard', 'after', 'forward'];
function ringOf(m) {
  if (!quadOf(m) && !hasEdges(m)) return null;
  const [aP, fP, aS, fS] = cornersOf(m), ed = edgesOf(m), by = (k, dir) => (list) => [...list].sort((p, q) => dir * (p[k] - q[k]));
  return [aP, ...by(0, 1)(ed.port), fP, ...by(1, -1)(ed.forward), fS, ...by(0, -1)(ed.starboard), aS, ...by(1, 1)(ed.after)];
}
// The points added along a box's edges, in the order their handles come (after the four corners).
const edgePoints = (m) => { const ed = edgesOf(m); return EDGE_NAMES.flatMap((e) => ed[e].map((p, i) => ({ e, i, p }))); };
// A bulkhead and the centre line are both marked as a line with two ends.
const two = (t) => t.type === 'line' || t.type === 'cline' || t.type === 'xline' || t.type === 'level' || t.type === 'parallel';
// A feature that starts as a row of handles laid on the model's line, each
// counting only once it has been put on the drawn one: a plan's hull line, or
// an outline on the profile.
const laid = (t) => Boolean(t.hull || t.path);
// How far a point is from the stretch between two others, and how far along it (0 to 1, or beyond).
function offStretch([x, y], [ax, ay], [bx, by]) {
  const l2 = (bx - ax) ** 2 + (by - ay) ** 2, u = l2 ? ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2 : 0, c = Math.min(1, Math.max(0, u));
  return [Math.hypot(x - ax - (bx - ax) * c, y - ay - (by - ay) * c), u];
}
// A line of any number of points, each saying only how far across (or how
// high) the line is there: a plan's centre line, the keel, a deck line, or a
// straight line the user has added.
const lev = (t) => t.type === 'cline' || t.type === 'level' || (t.type === 'parallel' && !across(t));
// A straight line that has been drawn across the ship, side to side. It is
// handled like a bulkhead (two free ends), not like the centre line.
const across = (t) => t.type === 'parallel' && Boolean(marks[t.id]?.img) && isAcross(marks[t.id].img);
// Where a straight line should lie, in ship metres: dead level at the mean of
// its marked points as corrected. Nothing until it has been drawn.
function straightGuide(t) {
  const m = marks[t.id];
  if (!m || m.absent) return [];
  const p = m.img.map(([x, y]) => fwd(x, y)), c = p.reduce((s, q) => s + q[1], 0) / p.length;
  if (isAcross(m.img)) {
    // Across the ship: square to the centre line, the same distance either side of it.
    const xm = (p[0][0] + p[1][0]) / 2, half = Math.abs(p[0][1] - p[1][1]) / 2;
    return [[xm, half], [xm, -half]];
  }
  return [[Math.min(...p.map((q) => q[0])), c], [Math.max(...p.map((q) => q[0])), c]];
}
const single = (t) => t.type === 'point' || t.type === 'xpoint' || Boolean(t.single);
// Up the page is height above the keel (a profile, or the midship section),
// not distance to port (a deck plan).
const profile = () => ['profile', 'section'].includes(index.plans[deck].plane);
// Along the page is distance out from the centre line, not along the ship.
const section = () => index.plans[deck].plane === 'section';
const along = () => (section() ? 'out from the centre line' : 'forward of the AP');
const expected = (t) => (t.type === 'parallel' ? straightGuide(t) : t.type === 'rect' && t.yr ? [[t.x[0], t.yr[0]], [t.x[1], t.yr[1]]]
  : t.type === 'rect' ? [[t.x[0], t.y], [t.x[1], -t.y]]
  : t.type === 'cline' ? [[t.x[0], 0], [t.x[1], 0]]
  : t.hull ? Array.from({ length: 121 }, (_, i) => { const X = t.x[0] + ((t.x[1] - t.x[0]) * i) / 120; return [X, t.level(X)]; }) // the model's hull line
  : t.path ? t.line // the model's outline
  : t.type === 'level' ? Array.from({ length: 25 }, (_, i) => { const X = t.x[0] + ((t.x[1] - t.x[0]) * i) / 24; return [X, t.level(X)]; }) // (a deck line curves where it has sheer)
  : t.type === 'xline' ? [[t.x, t.y[0]], [t.x, t.y[1]]]
  : t.type === 'line' ? [[t.x, t.y], [t.x, -t.y]] : [[t.x, t.y]]);
// The other side of the ship from a point of the picture, on screen.
const mirrored = (x, y) => { const [X, Y] = fwd(x, y); return shipToScreen(X, -Y); };
// The feature being worked on: a colour that shows on white paper, on black
// ink and on the dark surround alike. Its handles get a dark rim as well.
const ACTIVE = '#ff3d00';
function knob(hx, hy) {
  g.fillStyle = ACTIVE; g.fillRect(hx - 4, hy - 4, 8, 8);
  g.strokeStyle = '#1a0600'; g.lineWidth = 1; g.strokeRect(hx - 4.5, hy - 4.5, 9, 9);
}
function handles(t, m) {
  // A hull line's handles show on both sides: handle n + i is handle i again, to starboard.
  if (t.hull) return [...m.img.map(([x, y]) => imgToScreen(x, y)), ...m.img.map(([x, y]) => mirrored(x, y))];
  if (lev(t) || t.path) return m.img.map(([x, y]) => imgToScreen(x, y));
  const [[x0, y0], [x1, y1]] = m.img;
  // (A box: its four corners where they were put by hand, else the dragged rectangle's.)
  // (Then the points added along its edges.)
  const pts = t.type === 'rect' ? [...(quadOf(m) ?? [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]), ...edgePoints(m).map((q) => q.p)] : two(t) ? [[x0, y0], [x1, y1]] : [[x0, y0]];
  return pts.map(([x, y]) => imgToScreen(x, y));
}
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#0b1016';
  g.fillRect(0, 0, cv.width, cv.height);
  if (!img) return;
  g.imageSmoothingEnabled = view.s < 1;
  drawPlan();
  // The hull's outline at this level, where the ship should be.
  // The model hull, drawn as the plans draw it: dashed where it meets this
  // deck's floor, solid where it meets the deck above.
  // Only the floor is drawn. The plan's dashed line is the hull at this
  // deck's floor, so that is the one line the model can be held to; the
  // plan's solid outline is at no fixed height and has nothing to be set
  // against. Bold and in colour: where the model is right it lies exactly on
  // the plan's own black dashes, and a thin line would vanish into them.
  // (Not on the profile, which shows heights, not breadths.)
  for (const [zAt, dash, colour] of hasHullLine(deck) ? [[planZ, [9, 6], '#ff2fa0']] : []) {
    g.setLineDash(dash); g.strokeStyle = colour; g.lineWidth = 2.2;
    for (const side of [1, -1]) {
      g.beginPath();
      let pen = false;
      for (let x = -9; x <= 260; x += 0.5) {
        const z = zAt(deck, x), y = z === null ? 0 : halfBreadth(x, z);
        if (z === null || y <= 0) { pen = false; continue; }
        const [sx, sy] = shipToScreen(x, side * y);
        pen ? g.lineTo(sx, sy) : g.moveTo(sx, sy);
        pen = true;
      }
      g.stroke();
    }
  }
  g.setLineDash([]);
  // The ship's own centre line.
  g.setLineDash([14, 5, 3, 5]); g.strokeStyle = 'rgba(40,120,220,.8)'; g.lineWidth = 1;
  // On the midship section the bottom is not level, so height 0 is shown as
  // a short tick at the keel only, not as a line across the drawing.
  g.beginPath(); g.moveTo(...shipToScreen(section() ? -1.2 : -12, 0)); g.lineTo(...shipToScreen(section() ? 1.2 : 264, 0)); g.stroke();
  g.setLineDash([]);
  for (const t of targets) {
    const m = marks[t.id], sel = t.id === selId;
    if (m?.absent) continue;
    if (t.type === 'cline' && !m && !sel && !profile()) continue; // its guide is the blue line above
    // Where it should be: always shown for the selected one, and for any not yet marked.
    if ((sel || (!m && !t.hull)) && expected(t).length) { // (the model's hull is already there in pink)
      g.setLineDash([6, 5]); g.lineWidth = sel ? 2 : 1; g.strokeStyle = sel ? '#ffd866' : 'rgba(255,216,102,.45)';
      shapePath(t, expected(t), shipToScreen); g.stroke();
      if (t.hull) { shapePath(t, expected(t), (X, Y) => shipToScreen(X, -Y)); g.stroke(); }
      g.setLineDash([]);
      if (!m) { const [sx, sy] = shipToScreen(...expected(t)[0]); g.fillStyle = g.strokeStyle; g.font = '11px system-ui'; g.fillText(t.id, sx + 4, sy - 5); }
    }
    if (m) {
      g.lineWidth = sel ? 2.5 : 1.5; g.strokeStyle = sel ? ACTIVE : '#4fd68a';
      shapePath(t, t.type === 'rect' ? ringOf(m) ?? m.img : m.img, imgToScreen); g.stroke();
      if (t.hull) { shapePath(t, m.img, mirrored); g.stroke(); }
      if (t.type === 'rect') { g.fillStyle = 'rgba(79,214,138,.12)'; g.fill(); }
      const [sx, sy] = imgToScreen(...m.img[0]);
      g.fillStyle = sel ? ACTIVE : '#4fd68a'; g.font = 'bold 11px system-ui'; g.fillText(t.id, sx + 4, sy - 5);
      // A hull handle is hollow until it has been pulled onto the drawn line.
      if (sel && laid(t)) handles(t, m).forEach(([hx, hy], i) => (m.placed?.[i % m.img.length] ? knob(hx, hy) : (g.strokeStyle = ACTIVE, g.lineWidth = 2, g.strokeRect(hx - 3.5, hy - 3.5, 7, 7))));
      else if (sel) for (const [hx, hy] of handles(t, m)) knob(hx, hy);
      // A straight line's ends can be taken hold of without selecting it first.
      else if (t.type === 'parallel') for (const [hx, hy] of handles(t, m)) { g.lineWidth = 1.5; g.strokeRect(hx - 3.5, hy - 3.5, 7, 7); }
    }
  }
  if (spot?.deck === deck) {
    // The place a question is about: a ring round it.
    const [sx, sy] = shipToScreen(spot.x, spot.y), rad = spot.r * K * view.s;
    g.beginPath(); g.arc(sx, sy, rad, 0, 2 * Math.PI);
    g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,.55)'; g.stroke();
    g.lineWidth = 3.5; g.strokeStyle = '#ffd400'; g.stroke();
  }
  if (drag?.type === 'new' && drag.pts) {
    g.strokeStyle = ACTIVE; g.lineWidth = 2;
    shapePath(byId(selId), drag.pts, imgToScreen); g.stroke();
  }
}

// --- The list ---
const byId = (id) => targets.find((t) => t.id === id);
const fmt = (v) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}`;
// How far a marked feature is from where it should be: as the plan stands,
// and with the correction applied.
function errors(t) {
  const m = marks[t.id];
  if (!m || m.absent) return null;
  const was = corrected;
  corrected = false; const raw = controlError(t, m.img);
  corrected = true; const left = controlError(t, m.img.map(([x, y]) => fwd(x, y)));
  corrected = was;
  return { raw, left };
}
function refresh() {
  const list = $('list');
  list.textContent = '';
  let group = null, done = 0;
  for (const t of targets) {
    if (t.group !== group) { group = t.group; const h = document.createElement('h3'); h.textContent = group; list.append(h); }
    const m = marks[t.id], e = errors(t), row = document.createElement('div');
    if (m) done++;
    row.className = `t${m?.absent ? ' absent' : m ? ' done' : ''}${t.id === selId ? ' sel' : ''}`;
    // The centre line has no place fore and aft: it shows how far each end is off across the ship.
    if (e && lev(t)) e.left.along = e.left.ends;
    const worst = e ? Math.max(...e.left.along.map(Math.abs)) : 0;
    row.innerHTML = '<span class="dot"></span><span class="name"></span><span class="err"></span>';
    row.children[1].textContent = t.id;
    row.children[2].textContent = m?.absent ? 'not drawn'
      : e && t.drawn ? `${m.img.length} points${notes[t.id] ? '' : ', no note'}`
      : e && t.path ? `${(m.placed ?? []).filter(Boolean).length} of ${m.img.length} placed`
      : e && lev(t) ?`${m.img.length} points, worst ${fmt(e.left.along.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0))}`
      : e ? e.left.along.map(fmt).join('  ') : '';
    if (worst > 0.5) row.children[2].classList.add('big');
    row.onclick = () => { select(t.id, true); };
    list.append(row);
  }
  $('count').textContent = `${done} of ${targets.length} done on this plan. Figures are metres left over fore and aft once the correction is applied (a box gives its after wall, then its forward wall).`;
  // What the solver makes of the marks so far.
  if (!fit) $('solve').textContent = 'Nothing is marked yet, so the plan is shown as it is placed now.';
  else {
    const s = fit.sheet, pc = (v) => `${v >= 0 ? '+' : '−'}${Math.abs(v * 100).toFixed(2)}%`;
    $('solve').textContent = `What the marks say about the sheet as a whole: it sits ${fmt(s.shiftAlong)} m along and ${fmt(s.shiftAcross)} m across from where it was placed; `
      + `its length is out by ${pc(s.scaleAlong - 1)} and its breadth by ${pc(s.scaleAcross - 1)}; it is turned ${fmt(s.turnDeg)}° and skewed ${fmt(s.skewDeg)}°; `
      + `it is drawn ${pc(s.taperAlong)} larger at the bow than at the stern. `
      + (fit.local.on
        ? `On top of that the paper is stretched unevenly by up to ${fit.local.maxAlong.toFixed(2)} m along the ship and ${fit.local.maxAcross.toFixed(2)} m across`
          + (fit.local.twist ? `, and twisted by up to ${fit.local.maxTwist.toFixed(2)} m at the ship's side.` : '. Twist is not solved yet: that needs bulkheads at four or more places.')
        : 'Uneven stretch of the paper is not solved yet: that needs marks at five or more places along the ship.')
      + (fit.straight.across ? ` ${fit.straight.across === 1 ? 'One straight line across the ship is' : `${fit.straight.across} straight lines across the ship are`} made square to the centre line and centred on it.` : '')
      + (fit.straight.n ? ` ${fit.straight.n === 1 ? 'One straight line along the ship is' : `${fit.straight.n} straight lines along the ship are`} then pulled straight, which moves a marked point by as much as ${fit.straight.max.toFixed(2)} m ${profile() ? 'up or down' : 'across the ship'}.` : '')
      + (fit.side.on ? ` The plan's breadth is held to the hull's by ${fit.side.n} handles of its dashed hull line along the middle of the ship, which changes its breadth by up to ${(fit.side.max * 100).toFixed(1)} per cent, the same both sides.` : '')
      + (fit.heights.on ?` Each marked deck is then held to its documented height, which moves one of them by as much as ${fit.heights.max.toFixed(2)} m; heights between decks follow in proportion.` : '');
  }
  const t = byId(selId), now = $('now');
  if (!t) { now.innerHTML = '<span class="hint">Pick a feature from the list below, or press N for the next one not yet marked.</span>'; renderAsks(); draw(); return; }
  const e = errors(t), m = marks[t.id];
  const where = across(t) ? 'square to the centre line, with its two ends the same distance either side of it'
    : t.type === 'parallel' ? `dead straight: ${profile() ? 'level' : 'either square across the ship or parallel to the centre line'}`
    : t.hull ? 'wherever the plan draws it: the dashed yellow line is only where the model has the hull now'
    : t.path || t.free ? 'wherever this drawing has it: the dashed yellow line is only where the model has it now'
    : t.type === 'level' ? `${t.y.toFixed(2)} m above the keel`
    : t.single ? 'at height 0, where the short blue tick crosses the centre line'
    : t.type === 'cline' ? (profile() ? 'the keel line, drawn here in blue dashes' : 'the ship\'s own centre line, drawn here in blue dashes')
    : t.type === 'rect' ? `${t.x[0].toFixed(2)} to ${t.x[1].toFixed(2)} m ${along()}` : `${t.x.toFixed(2)} m ${along()}`;
  const sideways = profile() ? 'in height' : 'across';
  // A straight line is not something the plan might lack: it is removed, not marked "not drawn".
  const own = t.type === 'parallel' || t.drawn; // the user's own addition, not a feature the drawing might lack
  now.innerHTML = `<b></b><div class="hint"></div><div class="hint"></div><div class="row"><button id="clear">${t.drawn ? 'remove this outline' : t.type === 'parallel' ? 'remove this line' : 'clear'}</button><button id="absent"${own ? ' style="display:none"' : ''}>not drawn on this plan</button></div>`;
  now.children[0].textContent = t.id;
  now.children[1].textContent = t.drawn ? t.note : `${t.note} It should be ${where}.`;
  now.children[2].textContent = m?.absent ? 'Marked as not drawn on this plan.' : t.drawn
    ? (m?.img ? `${m.img.length} point${m.img.length === 1 ? '' : 's'}. Click to add the next.` : 'No points yet: click on the drawing to start.')
    : e && t.hull
    ? `${(m.placed ?? []).filter(Boolean).length} of ${m.img.length} handles placed (hollow ones are still on the model's line and count for nothing). On the plan as corrected, the drawn hull is ${e.left.ends.map((v) => fmt(v * Math.sign(t.y || 1))).join(', ')} m outside the model's, stern to bow (+ is wider than the model, − narrower). Drag a handle anywhere between its neighbours; Ctrl-click adds one, or removes the one under the mouse.`
    : e && t.path
    ? `${(m.placed ?? []).filter(Boolean).length} of ${m.img.length} handles placed (hollow ones are still on the model's line and count for nothing). On the drawing as corrected the placed ones are ${e.left.ends.filter((_, i) => m.placed?.[i]).map((v) => v.toFixed(2)).join(', ') || 'nowhere yet'} m from the model's outline, in order. Drag a handle anywhere; Ctrl-click on the line adds one, Ctrl-click a handle removes it.`
    : e && t.free
    ? `${m.img.length} points. On the drawing as corrected the deck is ${m.img.map(([x, y]) => fwd(x, y)[1].toFixed(2)).join(', ')} m above the keel at them, stern to bow. Against the model that is ${e.left.ends.map(fmt).join(', ')} m (+ is higher than the model). Drag a point anywhere between its neighbours; Ctrl-click adds one, or removes the one under the mouse.`
    : e && lev(t)
    ? `${m.img.length} points${t.type === 'parallel' ? `, ${Math.abs(e.left.at).toFixed(2)} m ${profile() ? 'above the keel' : e.left.at >= 0 ? 'to port' : 'to starboard'}` : ''}. As the plan stands they are ${e.raw.ends.map(fmt).join(', ')} m off where they should be, stern to bow (${profile() ? 'too high' : 'to port'} is +). With the correction: worst ${Math.max(...e.left.ends.map(Math.abs)).toFixed(3)} m. `
      + (t.single ? 'Click again to place it afresh, or drag its handle up or down.' : `Ctrl-click adds a point on the line where the mouse is: keep the button down and pull it ${profile() ? 'up or down' : 'across'} to the drawn line. It only ever moves the plan ${profile() ? 'up and down' : 'across the ship'}, never along it. Ctrl-click a point to remove it.`)
    : e && across(t)
    ? `Across the ship, ${e.left.half.toFixed(2)} m either side of the centre line at ${e.left.at.toFixed(1)} m. As the plan stands its port end is ${fmt(e.raw.along[0] - e.raw.along[1])} m forward of its starboard end and its middle is ${fmt(e.raw.across)} m off the centre line. With the correction: ${fmt(e.left.along[0] - e.left.along[1])} m and ${fmt(e.left.across)} m. Drag either end to adjust.`
    : e && t.measure && t.type === 'rect'
    ? `On the drawing as corrected its walls are ${(t.x[0] + e.left.along[0]).toFixed(2)} and ${(t.x[1] + e.left.along[1]).toFixed(2)} m ${along()}. The model has them at ${t.x[0].toFixed(2)} and ${t.x[1].toFixed(2)} m, so they differ by ${e.left.along.map(fmt).join(' and ')} m.${deck === 'profile' ? ' This is now where the deck plans expect it.' : ''}`
    : e && t.measure && lev(t)
    ? `On the drawing as corrected it is ${e.left.ends.map((v) => (t.y + v).toFixed(2)).join(', ')} m above the keel. The model has ${t.y.toFixed(2)} m, so it differs by ${e.left.ends.map(fmt).join(', ')} m.`
    : e && t.measure
    ? `On the drawing as corrected it is ${e.left.along.map((v) => (t.x + v).toFixed(2)).join(' and ')} m ${along()}. The model has ${t.x.toFixed(2)} m, so it differs by ${e.left.along.map(fmt).join(' and ')} m.`
    : e && (t.type === 'xline' || t.type === 'xpoint')
    ? `As the plan stands it is out by ${e.raw.along.map(fmt).join(' and ')} m fore and aft. With the correction: ${e.left.along.map(fmt).join(' and ')} m.`
    : e
    ? `As the plan stands it is out by ${e.raw.along.map(fmt).join(' and ')} m fore and aft and ${fmt(e.raw.across)} m ${sideways}. With the correction: ${e.left.along.map(fmt).join(' and ')} m and ${fmt(e.left.across)} m.`
    : 'Not marked yet.';
  $('clear').onclick = () => {
    // A straight line asked for but never drawn is simply dropped: nothing to save.
    if (!marks[t.id]) { pending = pending.filter((id) => id !== t.id); setTargets(); if (!byId(selId)) selId = wantId = null; refresh(); return; }
    delete marks[t.id]; changed();
  };
  $('absent').onclick = () => { marks[t.id] = { absent: true }; changed(); next(); };
  // A box, once dragged: each corner can be put on the drawn corner, since on
  // paper the thing is often not quite a rectangle. In the ship it is, and the
  // plan is corrected until the four corners make one.
  if (t.type === 'rect' && m && !m.absent && m.img) {
    const tip = document.createElement('div');
    tip.className = 'hint'; tip.style.marginTop = '6px';
    const extra = edgePoints(m).length;
    tip.textContent = `${quadOf(m) ? 'Its four corners are where you put them, and the plan is corrected until they make a rectangle.' : 'Marked as the rectangle you dragged.'}${extra ? ` ${extra} point${extra === 1 ? '' : 's'} added along its edges: each is brought onto the straight edge.` : ''} Drag a corner to put that corner alone on the drawn one; Shift-drag a corner resizes the box as a rectangle; dragging a new box starts again. Where an edge bows or is torn on the paper, Ctrl-click on the edge adds a point there: pull it onto the drawn edge. It only ever moves the plan square to that edge, so where along the edge you put it does not matter. Ctrl-click a point removes it.`;
    now.append(tip);
  }
  // A hatch or casing on a whole deck's plan is assumed symmetrical about the
  // centre line, and the plan is centred on it. Untick it for one that is not
  // (or is drawn so badly that it should not be believed across the ship).
  if (targets.tie && t.type === 'rect' && (!t.measure || t.centred || t.sized) && m && !m.absent) {
    const lab = document.createElement('label'), box = document.createElement('input');
    lab.className = 'hint'; lab.style.display = 'block'; lab.style.marginTop = '6px';
    box.type = 'checkbox'; box.checked = m.symmetric !== false; box.style.width = 'auto'; box.style.marginRight = '6px';
    box.onchange = () => { if (box.checked) delete marks[t.id].symmetric; else marks[t.id].symmetric = false; changed(); };
    lab.append(box, 'Assumed symmetrical over the centre line: the plan is centred on the middle of this.');
    now.append(lab);
  }
  // A note about this feature, kept whether or not it is marked.
  now.append(noteBox(notes, t.id, deck, 'Note about this feature: what the drawing shows, why you marked it this way, anything odd (saved as you type)'));
  renderAsks();
  draw();
}
// Undo and redo, for this drawing since it was opened: the marks as they
// stood before each change (every change to them goes through changed()).
function apply() { setTargets(); if (!byId(selId)) selId = wantId = null; if (deck in allMarks) allMarks[deck] = marks; solve(); save(); refresh(); }
function changed() {
  const now = JSON.stringify(marks);
  if (now !== prior) { undone.push(prior); if (undone.length > 200) undone.shift(); redone = []; prior = now; }
  apply();
}
function step(from, to, what) {
  if (!from.length || drag) return;
  to.push(prior);
  prior = from.pop();
  marks = JSON.parse(prior);
  apply();
  $('status').textContent = `${what}: ${from.length} more`;
}
// A new straight line: it joins the list unmarked and selected, ready to be drawn.
// A new outline: it joins the top of the list, selected, ready to be clicked round.
const newOutline = () => {
  const id = nextOutline(marks, pending);
  pending.push(id);
  setTargets();
  selId = wantId = id; spot = null;
  $('side').scrollTop = 0;
  refresh();
};
$('outline').onclick = newOutline;
$('straight').onclick = () => {
  const id = nextStraightLine(marks, pending);
  pending.push(id);
  setTargets();
  selId = wantId = id;
  refresh();
};
function select(id, go) {
  selId = wantId = id;
  spot = null;
  const t = byId(id);
  if (t && go && t.type !== 'cline' && !t.hull && expected(t).length) { // the centre line (or keel) runs the whole plan, and an undrawn straight line is nowhere yet: stay where we are
    const m = marks[t.id], ex = expected(t);
    // Go to the mark if there is one, else to where the feature is expected.
    const mid = (pts) => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
    const [X, Y0] = m && !m.absent ? fwd(...mid(m.img)) : mid(ex);
    const Y = profile() ? Y0 : 0;
    if (K * view.s < 8) view.s = 12 / K; // close enough to mark
    const [sx, sy] = shipToScreen(X, Y);
    view.ox += cv.width / 2 - sx; view.oy += cv.height / 2 - sy;
  }
  refresh();
}
function next() {
  const i = targets.findIndex((t) => t.id === selId);
  const order = [...targets.slice(i + 1), ...targets.slice(0, i + 1)];
  const t = order.find((k) => !marks[k.id]);
  if (t) select(t.id, true); else { selId = null; refresh(); }
}
$('next').onclick = next;
$('fit').onclick = () => { if (img) { fitView(); draw(); } };
$('corr').onclick = () => { corrected = !corrected; $('corr').classList.toggle('on', corrected); refresh(); };

// The marked feature at a place on the screen, for selecting by a click: a
// line or a point within reach comes first (the nearest), then the smallest
// box the place is inside. Selects it and says whether there was one.
function pick(sx, sy) {
  let best = null; // [rank, measure, id]: lines and points rank 0 by distance, boxes rank 1 by area
  for (const q of targets) {
    const m = marks[q.id];
    if (!m || m.absent || !m.img?.length || q.id === selId) continue;
    if (q.type === 'rect') {
      const ring = (ringOf(m) ?? (() => { const [aP, fP, aS, fS] = cornersOf(m); return [aP, fP, fS, aS]; })()).map(([x, y]) => imgToScreen(x, y));
      let inside = false, area = 0;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > sy) !== (yj > sy) && sx < ((xj - xi) * (sy - yi)) / (yj - yi) + xi) inside = !inside;
        area += xj * yi - xi * yj;
      }
      if (inside && (!best || best[0] > 1 || (best[0] === 1 && Math.abs(area) < best[1]))) best = [1, Math.abs(area), q.id];
      continue;
    }
    const s = m.img.map(([x, y]) => imgToScreen(x, y));
    let d = s.length === 1 || single(q) ? Math.hypot(s[0][0] - sx, s[0][1] - sy) : Infinity;
    for (let i = 1; i < s.length; i++) d = Math.min(d, offStretch([sx, sy], s[i - 1], s[i])[0]);
    if (q.hull) { const o = m.img.map(([x, y]) => mirrored(x, y)); for (let i = 1; i < o.length; i++) d = Math.min(d, offStretch([sx, sy], o[i - 1], o[i])[0]); }
    if (d < 7 && (!best || best[0] > 0 || d < best[1])) best = [0, d, q.id];
  }
  if (!best) return false;
  select(best[2]);
  return true;
}

// --- Mouse ---
const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('mousedown', (e) => {
  const [sx, sy] = pos(e);
  // A straight line can be taken hold of by either end straight off the
  // drawing, whatever is selected: that selects it and starts moving the end.
  // (An end of the feature already selected comes first.)
  if (e.button === 0 && !e.ctrlKey) {
    const hit = (q) => { const m = marks[q.id]; return m && !m.absent && m.img ? handles(q, m).findIndex(([hx, hy]) => Math.abs(hx - sx) < 8 && Math.abs(hy - sy) < 8) : -1; };
    const own = byId(selId);
    if (!own || hit(own) < 0) {
      const line = targets.find((q) => q.type === 'parallel' && q.id !== selId && hit(q) >= 0);
      if (line) {
        const k = hit(line);
        select(line.id);
        drag = { type: 'handle', k, pts: marks[line.id].img.map((p) => [...p]) };
        return;
      }
    }
  }
  const t = byId(selId);
  if (e.button !== 0 || !t) { drag = { type: 'pan', sx, sy, ox: view.ox, oy: view.oy, left: e.button === 0 }; return; }
  const m = marks[t.id];
  // (A hull line's handles come twice over, port then starboard: either is the same handle.)
  const one = (i) => (i >= 0 && t.hull ? i % m.img.length : i);
  // The handle under the mouse: the nearest one, where several are within reach.
  const k = one(m && !m.absent ? handles(t, m).reduce((best, [hx, hy], i) => { const d = Math.max(Math.abs(hx - sx), Math.abs(hy - sy)); return d < 8 && d < best[1] ? [i, d] : best; }, [-1, 9])[0] : -1);
  if (t.path && e.ctrlKey) {
    // Ctrl-click on an outline: on a handle, take it away; anywhere else, put
    // a new one where the mouse is, between the two handles whose stretch of
    // line is nearest (or beyond the first or last, if the mouse is out past
    // it), already held so it can be pulled into place.
    if (!m || m.absent) return;
    const pts = m.img.map((p) => [...p]), placed = [...(m.placed ?? pts.map(() => false))];
    if (k >= 0) {
      if (pts.length > 2 || t.drawn) { pts.splice(k, 1); placed.splice(k, 1); if (pts.length) setMark(t, pts, placed); else { delete marks[t.id]; pending.push(t.id); } changed(); }
      return;
    }
    if (pts.length < 2) return; // nothing to add a point between yet
    const s = handles(t, m);
    let at = 1, best = Infinity, where = 0.5;
    for (let i = 1; i < s.length; i++) { const [d, u] = offStretch([sx, sy], s[i - 1], s[i]); if (d < best) { best = d; at = i; where = u; } }
    const i = at === 1 && where <= 0 ? 0 : at === s.length - 1 && where >= 1 ? s.length : at;
    pts.splice(i, 0, screenToImg(sx, sy)); placed.splice(i, 0, true);
    setMark(t, pts, placed);
    drag = { type: 'handle', k: i, pts, placed };
    draw();
    return;
  }
  if (lev(t) && e.ctrlKey && !t.single) {
    // Ctrl-click on the centre line: on one of its points, take that point
    // away; anywhere else, add a point on the ship's centre line abreast of
    // the mouse, already held so it can be pulled across to the drawn line.
    const pts = m && !m.absent ? m.img.map((p) => [...p]) : [];
    const placed = t.hull ? [...(m?.placed ?? pts.map(() => false))] : undefined;
    if (k >= 0) {
      pts.splice(k, 1); placed?.splice(k, 1);
      if (pts.length) setMark(t, pts, placed); else delete marks[t.id];
      changed();
      return;
    }
    // Abreast of a point that is already there: take hold of that one
    // instead of putting a second on top of it.
    const near = one(m && !m.absent ? handles(t, m).findIndex(([hx]) => Math.abs(hx - sx) < 10) : -1);
    if (near >= 0) { drag = { type: 'handle', k: near, pts, placed }; return; }
    // On the line as it should be: a known level, the centre line, or a straight line's own level.
    const [X] = screenToShip(sx, sy), guide = t.type === 'parallel' ? straightGuide(t) : null;
    if (guide && !guide.length) return; // a straight line is drawn first, then given more points
    const p = inv(X, guide ? guide[0][1] : t.level ? t.level(X) : 0);
    const at = pts.findIndex((q) => q[0] > p[0]), i = at < 0 ? pts.length : at;
    pts.splice(i, 0, p); placed?.splice(i, 0, false);
    setMark(t, pts, placed);
    drag = { type: 'handle', k: i, pts, placed };
    draw();
    return;
  }
  const copyEdges = () => Object.fromEntries(Object.entries(edgesOf(m)).map(([name, l]) => [name, l.map((p) => [...p])]));
  if (t.type === 'rect' && e.ctrlKey && m && !m.absent && m.img) {
    // Ctrl-click on a box: on a point added along an edge, take it away; on an
    // edge, add a point there, already held so it can be pulled onto the
    // drawn edge where that bows or is torn. Corners are not removed.
    const edges = copyEdges(), corners = quadOf(m) ? cornersOf(m).map((p) => [...p]) : undefined;
    if (k >= 4) {
      const q = edgePoints(m)[k - 4];
      edges[q.e].splice(q.i, 1);
      setMark(t, m.img, undefined, corners, edges);
      changed();
      return;
    }
    if (k >= 0) return;
    const [aP, fP, aS, fS] = handles(t, m);
    const near = [['port', aP, fP], ['starboard', aS, fS], ['after', aP, aS], ['forward', fP, fS]].map(([name, a, b]) => [name, ...offStretch([sx, sy], a, b)]).filter(([, d, u]) => d < 14 && u > 0.02 && u < 0.98).sort((p, q) => p[1] - q[1])[0];
    if (!near) return;
    edges[near[0]].push(screenToImg(sx, sy));
    setMark(t, m.img, undefined, corners, edges);
    const at = edgePoints(marks[t.id]).findIndex((q) => q.e === near[0] && q.i === edges[near[0]].length - 1);
    drag = { type: 'handle', k: 4 + at, pts: m.img.map((p) => [...p]), corners: cornersOf(m).map((p) => [...p]), hadQuad: Boolean(corners), edges };
    draw();
    return;
  }
  if (k >= 0) {
    drag = { type: 'handle', k, pts: m.img.map((p) => [...p]), placed: laid(t) ? [...(m.placed ?? m.img.map(() => false))] : undefined };
    // A box's corner moves on its own; with Shift held the box is resized as a rectangle instead.
    // A point added along an edge moves on its own too, and leaves the corners be.
    if (t.type === 'rect') { drag.corners = e.shiftKey && k < 4 ? null : cornersOf(m).map((p) => [...p]); drag.hadQuad = Boolean(quadOf(m)); drag.edges = copyEdges(); }
    return;
  }
  if (t.drawn) {
    // An outline drawn freehand: each click adds the next point, already held
    // so it can be nudged before the button is let go.
    const pts = m?.img ? m.img.map((p) => [...p]) : [], placed = pts.map(() => true);
    pts.push(screenToImg(sx, sy)); placed.push(true);
    setMark(t, pts, placed);
    drag = { type: 'handle', k: pts.length - 1, pts, placed };
    draw();
    return;
  }
  if (t.path && !(m && !m.absent)) {
    // An outline starts as a row of handles evenly spaced along the model's.
    setMark(t, t.seed.map(([X, Y]) => inv(X, Y)));
    changed();
    return;
  }
  if (t.hull && !(m && !m.absent)) {
    // A hull line starts as a row of handles on the model's line, closer
    // together towards the ends where the hull turns in, ready to be pulled
    // onto the drawn line one by one.
    const n = 17, [a, f] = t.x;
    setMark(t, Array.from({ length: n }, (_, i) => { const X = a + ((f - a) * (1 - Math.cos((Math.PI * i) / (n - 1)))) / 2; return inv(X, t.level(X)); }));
    changed();
    return;
  }
  if (laid(t)) return; // a hull line or an outline is adjusted by its handles, not drawn afresh
  drag = { type: 'new', sx, sy, start: screenToImg(sx, sy), pts: null };
});
window.addEventListener('mousemove', (e) => {
  const [sx, sy] = pos(e), [X, Y] = screenToShip(sx, sy);
  $('pos').textContent = section() ? `${X.toFixed(2)} m out from the centre line   ${Y.toFixed(2)} m above the keel` : profile() ? `x ${X.toFixed(1)} m   ${Y.toFixed(1)} m above the keel` : `x ${X.toFixed(1)} m   ${Math.abs(Y).toFixed(1)} m ${Y >= 0 ? 'to port' : 'to starboard'}`;
  if (!drag) return;
  const t = byId(selId);
  if (drag.type === 'pan') { view.ox = drag.ox + sx - drag.sx; view.oy = drag.oy + sy - drag.sy; }
  if (drag.type === 'new' && !single(t) &&Math.hypot(sx - drag.sx, sy - drag.sy) > 4) drag.pts = [drag.start, screenToImg(sx, sy)];
  if (drag.type === 'handle') {
    const [x, y] = screenToImg(sx, sy), p = drag.pts;
    if (t.type === 'rect' && drag.k >= 4) { const q = edgePoints(marks[t.id])[drag.k - 4]; drag.edges[q.e][q.i] = [x, y]; } // a point along an edge, onto the drawn edge
    else if (t.type === 'rect' && drag.corners) { drag.corners[drag.k] = [x, y]; drag.hadQuad = true; } // that corner alone, onto the drawn one
    else if (t.type === 'rect') { p[drag.k % 2][0] = x; p[drag.k < 2 ? 0 : 1][1] = y; }
    else if (t.path) p[drag.k] = [x, y]; // an outline's handle goes anywhere at all
    else if (t.hull || t.free) {
      // A hull handle goes wherever it is put, along the ship as well as in
      // and out (the end ones have to: that is where the outline closes). It
      // takes the mouse's distance from the centre line whichever side it is
      // on, and stays between its two neighbours so the line cannot double back.
      // A point of a deck line at the bow or stern moves the same way.
      const [X, Y] = screenToShip(sx, sy), k = drag.k, gap = 0.05;
      const lo = k > 0 ? fwd(...p[k - 1])[0] + gap : -Infinity, hi = k < p.length - 1 ? fwd(...p[k + 1])[0] - gap : Infinity;
      p[k] = inv(Math.min(hi, Math.max(lo, X)), t.hull ? Math.abs(Y) : Y);
    } else if (lev(t)) p[drag.k][1] = y; // across the ship (or in height) only: where along it is fixed
    else if (two(t)) p[drag.k] = [x, y];
    else { p[0] = [x, y]; p[1] = [x, y]; }
    if (drag.placed) drag.placed[drag.k] = true; // a hull handle, once moved, counts
    setMark(t, p, drag.placed, t.type === 'rect' && drag.hadQuad ? drag.corners ?? undefined : undefined, t.type === 'rect' ? drag.edges : undefined); // shown moving, but the plan is only re-warped on release
  }
  draw();
});
window.addEventListener('mouseup', (e) => {
  if (!drag) return;
  const t = byId(selId), d = drag;
  drag = null;
  // A click that did not drag anything selects the marked feature under it.
  // (Not while a single point is being placed: there a click places it.)
  const [ux, uy] = pos(e), still = Math.hypot(ux - d.sx, uy - d.sy) < 4;
  if (d.type === 'pan') { if (d.left && still) pick(ux, uy); return; }
  if (d.type === 'new' && !d.pts && still && !single(t)) { if (!pick(ux, uy)) draw(); return; }
  if (d.type === 'new') {
    if (t.single) setMark(t, [d.start]); // one point that says only how high (or how far across) it is
    else if (single(t)) setMark(t, [d.start, d.start]);
    else if (d.pts) {
      let [a, b] = d.pts;
      // A bulkhead is kept port end (or top) first; a box as its two opposite corners.
      if ((t.type === 'line' || t.type === 'xline') && a[1] < b[1]) [a, b] = [b, a];
      // A straight line is whichever way it was drawn: across the ship (port end first) or along it (after end first).
      const drawnAcross = t.type === 'parallel' && isAcross([a, b]);
      if (drawnAcross && a[1] < b[1]) [a, b] = [b, a];
      if (!drawnAcross && (lev(t) || t.type === 'parallel') && a[0] > b[0]) [a, b] = [b, a]; // the centre line, keel or deck line, after end first
      if (t.type === 'rect') [a, b] = [[Math.min(a[0], b[0]), Math.max(a[1], b[1])], [Math.max(a[0], b[0]), Math.min(a[1], b[1])]];
      setMark(t, [a, b]);
    } else { draw(); return; }
  }
  if (d.type === 'handle' && t.type === 'rect' && !d.corners) {
    const [[x0, y0], [x1, y1]] = marks[t.id].img;
    setMark(t, [[Math.min(x0, x1), Math.max(y0, y1)], [Math.max(x0, x1), Math.min(y0, y1)]], undefined, undefined, d.edges);
  }
  changed();
  void e;
});
cv.addEventListener('wheel', (e) => {
  e.preventDefault();
  const [sx, sy] = pos(e), f = Math.exp(-e.deltaY * 0.0015), s = Math.min(8, Math.max(0.1, view.s * f));
  view.ox = sx - (sx - view.ox) * (s / view.s); view.oy = sy - (sy - view.oy) * (s / view.s); view.s = s;
  draw();
}, { passive: false });
window.addEventListener('keydown', (e) => {
  // Typing in a note is typing, not a command (and Ctrl+Z there undoes the typing).
  if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
  // Ctrl+Z undoes the last change to this drawing's marks; Ctrl+Y or Ctrl+Shift+Z puts it back.
  if (e.ctrlKey || e.metaKey) {
    if (e.code === 'KeyZ' || e.code === 'KeyY') {
      e.preventDefault();
      if (e.code === 'KeyY' || e.shiftKey) step(redone, undone, 'redone'); else step(undone, redone, 'undone');
    }
    return; // no other key means anything with Ctrl held (Ctrl+C is not "corrected")
  }
  // Q and A step up and down through the decks (the list runs top to bottom).
  if (e.code === 'KeyQ' || e.code === 'KeyA') {
    const i = decks.indexOf(deck) + (e.code === 'KeyQ' ? -1 : 1);
    if (i >= 0 && i < decks.length) load(decks[i]);
  }
  if (e.code === 'KeyN') next();
  if (e.code === 'KeyO') newOutline();
  if (e.code === 'KeyC') $('corr').click();
  if (e.code === 'Escape') { selId = wantId = null; spot = null; refresh(); }
  if ((e.code === 'Delete' || e.code === 'Backspace') && selId && marks[selId]) { delete marks[selId]; changed(); }
});

window.__control = { shipToScreen: (X, Y) => shipToScreen(X, Y) }; // for checking the page from outside
resize();
load(decks.includes(deck) ? deck : 'E');
