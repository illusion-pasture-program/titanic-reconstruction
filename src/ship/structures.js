// Level 2: the structures that run up through the decks.
//
// Turns shipDef's definitions into plain solids that the decks (level 3) must
// be arranged around. Pure; no drawing code.

import { SHIP as S } from './shipDef.js';
import { deckZ, halfBreadth, keelZ, X_STERN } from './hull.js';

const T = S.structures;

// --- The double bottom ---
const DB = S.doubleBottom;
const bx = (id) => S.bulkheads.find((b) => b.id === id).x;
export const doubleBottomExtent = { x0: bx(DB.from), x1: bx(DB.to), wings: [bx(DB.wings.from), bx(DB.wings.to)] };
// Depth of the double bottom on the centreline at x.
function doubleBottomDepth(x) {
  const e = DB.engineRoom, a = bx(e.from), b = bx(e.to);
  const t = Math.min(1, Math.max(0, Math.min(x - (a - e.ramp), b + e.ramp - x) / e.ramp));
  return DB.depth + (e.depth - DB.depth) * t;
}
// Height of the tank top on the centreline at x. Forward of DB.fore.from it
// climbs straight to DB.fore.height at the fore end, ahead of the rising keel.
function tankTopCentre(x) {
  const f = bx(DB.fore.from), end = bx(DB.to);
  if (x > f) return DB.depth + (DB.fore.height - DB.depth) * Math.min(1, (x - f) / (end - f));
  return keelZ(x) + doubleBottomDepth(x);
}
// How far out from the centreline the tank top reaches at x: to the shell.
export function tankTopHalfBreadth(x) {
  const { wings } = doubleBottomExtent;
  const z = x >= wings[0] && x <= wings[1] ? Math.max(DB.wings.top, tankTopCentre(x)) : tankTopCentre(x);
  return halfBreadth(x, z);
}
// Height of the tank top (the inner skin) at (x, y), or null where there is
// no double bottom: in the peaks, and outside the hull.
export function tankTopZ(x, y = 0) {
  const { x0, x1, wings } = doubleBottomExtent;
  if (x < x0 - 1e-9 || x > x1 + 1e-9) return null;
  const zc = tankTopCentre(x), edge = tankTopHalfBreadth(x), ay = Math.abs(y);
  if (ay > edge + 1e-9) return null;
  const k = tankTopKnuckle(x);
  if (x < wings[0] || x > wings[1] || ay <= k || edge <= k || zc >= DB.wings.top) return zc;
  return zc + (DB.wings.top - zc) * ((ay - k) / (edge - k));
}
// Where the tank top stops being level at x: the knuckle, or the shell where
// the hull has fined away to less than that.
export function tankTopKnuckle(x) {
  return Math.min(DB.wings.knuckle, halfBreadth(x, tankTopCentre(x)));
}
// The watertight girders inside it, as runs along the ship: { y, x0, x1 }.
export function doubleBottomGirders() {
  const { x0, x1, wings } = doubleBottomExtent, k = DB.wings.knuckle;
  return [{ y: 0, x0, x1 }, { y: k, x0: wings[0], x1: wings[1] }, { y: -k, x0: wings[0], x1: wings[1] }];
}

// --- The decks below G deck: the orlop and lower orlop ---
// Each stretch as { id, deck, x0, x1 } between its two bulkheads.
export function flats() {
  const at = (id) => S.bulkheads.find((b) => b.id === id).x;
  return S.flats.map((f) => ({ ...f, x0: at(f.from), x1: at(f.to) }));
}
// Height of the orlop or lower orlop at x, or null where there is none.
export function flatZ(deck, x) {
  const f = flats().find((k) => k.deck === deck && x >= k.x0 && x <= k.x1);
  if (!f) return null;
  if (f.belowG !== undefined) return deckZ('G', x) - f.belowG;
  return Array.isArray(f.z) ? f.z[0] + ((f.z[1] - f.z[0]) * (x - f.x0)) / (f.x1 - f.x0) : f.z;
}
export const isFlat = (level) => S.flats.some((f) => f.deck === level);

// A deck name or a height, as a height at x (null for the orlop or lower
// orlop where the ship has none).
export function levelZ(level, x) {
  if (typeof level === 'number') return level;
  return isFlat(level) ? flatZ(level, x) : deckZ(level, x);
}

// --- Watertight bulkheads and the compartments between them ---
export function bulkhead(id) {
  return S.bulkheads.find((b) => b.id === id);
}
// Where a bulkhead stands along the ship at height z: its documented place,
// or, for one that is stepped, set over by its step from that deck up.
export function bulkheadX(b, z) {
  const s = S.bulkheadSteps[b.id];
  return s && z !== null && z !== undefined && z >= deckZ(s.from, b.x) - 0.05 ? b.x + s.dx : b.x;
}
// Height a bulkhead is watertight to.
export function bulkheadTop(b) {
  return deckZ(b.top, b.x);
}
// Compartments with their extent: { name, use, x0, x1, top (height at mid-length) }.
export function compartments() {
  const fore = [...S.bulkheads].sort((a, b) => a.x - b.x); // stern to bow
  return S.compartments.map((c, i) => {
    const x0 = c.aft ? bulkhead(c.aft).x : X_STERN;
    const x1 = i < fore.length ? fore[i].x : S.lengthBP + 1;
    return { ...c, x0, x1, topZ: levelZ(c.top, (Math.max(x0, 0) + Math.min(x1, S.lengthBP)) / 2) };
  });
}

// --- Casings ---
// A casing as its stages, bottom to top. Each stage runs from one level to the
// next: { z0, z1, lower: [rect], upper: [rect] } with rect = { x0, x1, hb }.
// The walls run straight from each lower rectangle to the upper footprint.
export function casingStages(c) {
  const rect = ([x0, x1, hb]) => ({ x0, x1, hb });
  const xm = (rects) => (Math.min(...rects.map((r) => r[0])) + Math.max(...rects.map((r) => r[1]))) / 2;
  const lv = c.levels.map(([level, rects]) => ({ level, z: levelZ(level, xm(rects)), rects: rects.map(rect) }));
  const out = [];
  for (let i = 0; i < lv.length; i++) {
    const last = i === lv.length - 1;
    // The topmost footprint runs up to the roof of the boat deck house; above
    // that only the trunk itself stands, up to the funnel.
    const roof = levelZ('boat', lv[i].rects[0].x0) + 2.9;
    const z1 = last ? (c.trunk ? roof : casingTop(c)) : lv[i + 1].z;
    out.push({ z0: lv[i].z, z1, lower: lv[i].rects, upper: last ? lv[i].rects : lv[i + 1].rects, level: lv[i].level, l0: lv[i].level, l1: last ? z1 : lv[i + 1].level });
    if (last && c.trunk) {
      const t = [{ x0: c.trunk[0], x1: c.trunk[1], hb: lv[i].rects[0].hb }];
      out.push({ z0: roof, z1: casingTop(c), lower: t, upper: t, level: 'trunk', l0: roof, l1: casingTop(c) });
    }
  }
  return out;
}

// A casing's walls, for drawing: one piece per stage and rectangle, running
// from footprint `a` at z0 to footprint `b` at z1. Where two openings over a
// pair of boiler rooms become one trunk, each leans in to the whole of it.
export function casingLofts(c) {
  const out = [];
  for (const s of casingStages(c)) {
    const all = { x0: Math.min(...s.upper.map((r) => r.x0)), x1: Math.max(...s.upper.map((r) => r.x1)), hb: Math.max(...s.upper.map((r) => r.hb)) };
    s.lower.forEach((r, k) => out.push({ z0: s.z0, z1: s.z1, a: r, b: s.upper.length === s.lower.length ? s.upper[k] : all }));
  }
  return out;
}

// --- Solids ---
// Every through-deck structure as boxes { id, kind, x0, x1, y0, y1, z0, z1 }.
// A casing gives one box per stage and rectangle, standing on its level and
// holding that footprint up to the next: what the deck at its foot leaves open.
export function solids() {
  const out = [];
  for (const c of T.casings) {
    for (const s of casingStages(c)) {
      s.lower.forEach((r, k) => {
        out.push({
          id: c.id, part: `${s.level}${s.lower.length > 1 ? ` ${k + 1}` : ''}`, kind: 'casing', casing: c.id, straddles: c.straddles,
          // Heights at this rectangle's own place: the decks rise towards the ends.
          x0: r.x0, x1: r.x1, y0: -r.hb, y1: r.hb, z0: levelZ(s.l0, (r.x0 + r.x1) / 2), z1: levelZ(s.l1, (r.x0 + r.x1) / 2), from: s.level, split: s.lower.length > 1,
        });
      });
    }
  }
  const add = (kind, d) => {
    const xm = (d.x[0] + d.x[1]) / 2, yc = d.y ?? 0;
    out.push({
      id: d.id, kind, class: d.class, straddles: d.straddles, within: d.within, radius: d.radius,
      x0: d.x[0], x1: d.x[1], y0: yc - d.halfBreadth, y1: yc + d.halfBreadth,
      z0: levelZ(d.from, xm), z1: levelZ(d.to, xm), from: d.from, to: d.to,
    });
  };
  for (const h of T.hatches) add('hatch', h);
  for (const s of T.stairs) add('stair', s);
  for (const l of T.lifts) add('lift', l);
  return out;
}

// Funnels as { id, x, z0, z1, a, b, rake }: an elliptical tube leaning aft from
// (x, z0); z1 is the height of the middle of its top, which is cut square to
// the tube and so stands higher at its forward edge.
export function funnels() {
  const f = T.funnels;
  return f.x.map((x, i) => ({ id: `funnel ${f.x.length - i}`, x, z0: deckZ('boat', x) + f.aboveBoatDeck, z1: f.topZ, a: f.length / 2, b: f.breadth / 2, rake: f.rake }));
}
// Height a casing rises to: its own figure, or the base of the funnel on it.
export function casingTop(c) {
  if (c.top !== 'funnel') return c.top;
  const f = T.funnels;
  return deckZ('boat', f.x[f.x.length - c.funnel]) + f.aboveBoatDeck;
}
// The side view of a funnel: its four corners [x, z], aft base round to forward base.
export function funnelProfile(f) {
  const lean = (f.z1 - f.z0) * f.rake, xt = f.x - lean;
  return [[f.x - f.a, f.z0], [xt - f.a, f.z1 - f.a * f.rake], [xt + f.a, f.z1 + f.a * f.rake], [f.x + f.a, f.z0]];
}

// The openings a deck must leave: every solid that passes through its height
// at that place, as rectangles in plan.
export function deckOpenings(deck) {
  return solids().filter((s) => {
    const z = levelZ(deck, (s.x0 + s.x1) / 2);
    if (z === null) return false; // no such deck here
    // A casing stage starts at the deck at its foot, and that deck is open
    // under it; so is the deck at the foot of a hatch, which opens into the
    // hold below. A stair opens through its top deck and stands on its bottom one.
    if (s.kind === 'casing') return z > s.z0 - 0.05 && z < s.z1 - 0.05;
    return z > s.z0 + (s.kind === 'hatch' ? -0.05 : 0.05) && z < s.z1 + 0.05;
  });
}

// Does a solid fit inside the hull plating over its whole height (up to the
// top of the plating; above that it is in the superstructure)? Returns the
// worst clearance in metres: negative means it pokes through the shell.
export function hullClearance(s, hullTopAt) {
  let worst = Infinity;
  const yMax = Math.max(Math.abs(s.y0), Math.abs(s.y1));
  for (const x of [s.x0, (s.x0 + s.x1) / 2, s.x1]) {
    const top = Math.min(s.z1, hullTopAt(x));
    for (let z = Math.max(s.z0, 0.5); z <= top; z += 0.5) worst = Math.min(worst, halfBreadth(x, z) - yMax);
  }
  return worst;
}
