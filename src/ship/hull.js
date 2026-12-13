// The hull form: where the outside of the ship is.
//
// Pure functions of shipDef, no drawing code. Everything that later has to
// fit inside the ship (bulkheads, decks, casings, rooms) asks these.
// Metres; x forward from the aft perpendicular, z up from the keel.

import { SHIP as S } from './shipDef.js';
import { SECTIONS } from './hullSections.js';

const FT = 0.3048;
const HALF_B = S.beam / 2;
const F = S.form;

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Piecewise-linear lookup in a table of [key, value], held constant past the ends.
function table(rows, k) {
  if (k <= rows[0][0]) return rows[0][1];
  for (let i = 1; i < rows.length; i++) {
    if (k <= rows[i][0]) return lerp(rows[i - 1][1], rows[i][1], (k - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]));
  }
  return rows[rows.length - 1][1];
}

// --- Sheer and decks ---
export function sheer(x) {
  const h = S.sheer;
  if (x >= h.lowAt) return h.fwd * Math.pow((x - h.lowAt) / (S.lengthBP - h.lowAt), h.fwdExp);
  return h.aft * Math.pow((h.lowAt - x) / h.lowAt, h.aftExp);
}
// Pre-calibration curve retained for the historical comparison.
const DECK_NAMES = Object.keys(S.decks);
const LOWER_FROM = DECK_NAMES.indexOf(S.sheer.lowerDecks.from);
function lowerDeckRise(x) {
  const h = S.sheer, e = h.lowerDecks;
  if (x >= h.lowAt) return e.fwd * Math.pow(Math.min(1, (x - h.lowAt) / (S.lengthBP - h.lowAt)), h.fwdExp);
  return e.aft * Math.pow(Math.min(1, (h.lowAt - x) / h.lowAt), h.aftExp);
}
// Height of a deck at the ship's side, at x. The tank top is the top of the
// double bottom, not a deck: it stays level.
export function previousDeckZ(name, x) {
  if (name === 'tankTop') return S.decks.tankTop;
  const i = DECK_NAMES.indexOf(name);
  return S.decks[name] + sheer(x) + (i <= LOWER_FROM ? lowerDeckRise(x) : 0);
}

// Approved end transitions for D through G. The extra rise ends at
// the named bulkheads, leaving the amidships deck spacing intact.
const aftLimit = S.bulkheads.find(b => b.id === 'N').x;
const foreLimit = S.bulkheads.find(b => b.id === 'C').x;
export function deckZ(name, x) {
  if (!['D', 'E', 'F', 'G'].includes(name)) return previousDeckZ(name, x);
  const {aft, fwd} = S.sheer.lowerDecks;
  return S.decks[name] + sheer(x) + aft * smooth(aftLimit, 0, x)
    + fwd * smooth(foreLimit, S.lengthBP, x);
}

// --- Profile: the ends of the hull at each height ---
// The stem head is the top of the forecastle bulwark; the length overall then
// fixes how far aft the taffrail is.
const STEM_HEAD_Z = S.decks.B + sheer(S.lengthBP) + S.profile.bulwark;
const stemAt = (z) => {
  const f = S.stem.forefoot, join = f[f.length - 1][0];
  return z <= join ? table(f, z) : (Math.min(z, STEM_HEAD_Z) - S.stem.perpendicularZ) * S.stem.rake;
};
export const X_BOW = S.lengthBP + stemAt(STEM_HEAD_Z); // foremost point
export const X_STERN = X_BOW - S.lengthOA; // aftmost point (negative)

export function xFwd(z) {
  return S.lengthBP + stemAt(z);
}
export function xAft(z) {
  const st = S.stern;
  if (z <= st.postTop) return 0;
  if (z >= st.top) return X_STERN;
  return table(COUNTER, z);
}
// The counter as marked on the profile, carried on to the taffrail.
const COUNTER = [...S.stern.counter, [S.stern.top, X_STERN]];

// Raised parts of the hull, as x ranges from the stern.
export const PROFILE = (() => {
  const p = S.profile;
  const poopEnd = X_STERN + p.poop * FT;
  const fcStart = X_BOW - p.forecastle * FT;
  // The bridge deck between them: where it was marked on the plans, if it has
  // been; otherwise its documented length, midway.
  if (p.bridgeAt) return { poopEnd, bridgeStart: p.bridgeAt[0], bridgeEnd: p.bridgeAt[1], fcStart };
  const well = (fcStart - poopEnd - p.bridge * FT) / 2; // the two well decks share what is left
  return { poopEnd, bridgeStart: poopEnd + well, bridgeEnd: fcStart - well, fcStart };
})();
// Top edge of the hull plating at x: B deck along the poop, bridge and
// forecastle, C deck in the two wells, plus a bulwark at the open ends.
export function hullTop(x) {
  const P = PROFILE, b = S.profile.bulwark;
  if (x < P.poopEnd) return deckZ('B', x) + b;
  if (x < P.bridgeStart) return deckZ('C', x) + b;
  if (x <= P.bridgeEnd) return deckZ('B', x);
  if (x < P.fcStart) return deckZ('C', x) + b;
  return deckZ('B', x) + b;
}

// --- Midship section: half-breadth at height z, amidships ---
export function midshipHalfBreadth(z) {
  const c = S.section, R = c.bilgeRadius;
  if (z <= 0) return 0;
  const flat = HALF_B - R; // half-width of the flat of bottom
  const zFlat = (c.riseOfFloor * flat) / HALF_B; // bottom height where the bilge starts
  const zc = zFlat + R; // height of the bilge arc's centre
  let y;
  if (z < zFlat) y = (z * HALF_B) / c.riseOfFloor;
  else if (z < zc) y = flat + Math.sqrt(R * R - (zc - z) * (zc - z));
  else y = HALF_B;
  return y - c.tumblehome * smooth(c.tumblehomeFrom, S.decks.C, z);
}

const KEEL_RISE_END = S.stern.keelRise[S.stern.keelRise.length - 1][0];

// Height of the bottom of the hull on the centreline at x: the keel line
// along most of the ship, rising aft to the sternpost and forward up the
// cut-away forefoot.
export function keelZ(x) {
  if (x < KEEL_RISE_END) return table(S.stern.keelRise, x);
  const f = S.stem.forefoot, off = x - S.lengthBP;
  if (off <= f[0][1]) return 0;
  for (let i = 1; i < f.length; i++) {
    if (off <= f[i][1]) return lerp(f[i - 1][0], f[i][0], (off - f[i - 1][1]) / (f[i][1] - f[i - 1][1]));
  }
  return f[f.length - 1][0];
}

// --- The propeller aperture: an opening through the deadwood ---
export function inAperture(x, z) {
  const a = S.aperture;
  const u = (x - (a.x[0] + a.x[1]) / 2) / ((a.x[1] - a.x[0]) / 2);
  const v = (z - (a.z[0] + a.z[1]) / 2) / ((a.z[1] - a.z[0]) / 2);
  return Math.pow(Math.abs(u), a.power) + Math.pow(Math.abs(v), a.power) < 1;
}

// Half-breadth of the bare hull at (x, z). 0 outside the hull. `form` is only
// passed by the fitting tool, to try shapes; everything else uses shipDef's.
export function halfBreadth(x, z, form = F) {
  if (z < 0) return 0;
  const xa = xAft(z), xf = xFwd(z);
  if (x <= xa || x >= xf) return 0;
  if (x < S.aperture.x[1] && inAperture(x, z)) return 0;
  if (x < KEEL_RISE_END && z < table(S.stern.keelRise, x)) return 0; // under the rising keel aft
  let w = 1;
  if (x > form.entranceFrom) {
    const s = (x - form.entranceFrom) / (xf - form.entranceFrom);
    w = Math.pow(1 - Math.pow(s, table(form.entrance, z)), table(form.entranceB, z));
  } else if (x < form.runFrom) {
    const s = (form.runFrom - x) / (form.runFrom - xa);
    w = Math.pow(1 - Math.pow(s, table(form.runA, z)), table(form.runB, z));
  }
  const base = midshipHalfBreadth(z) * w;
  // The formula alone, for the tools that fit it and that measure what it leaves over.
  if (form !== F) return base;
  return clamp(base + sectionCorrection(x, z, xa, xf) * clamp(base / 0.5, 0, 1), 0, midshipHalfBreadth(z));
}
// The formula above gives every level of the hull one smooth shape from a few
// numbers, and cannot follow the builders' sections exactly. What it leaves
// over at each station of Harland & Wolff's body plan is kept as a table
// (hullSections.js: metres of half-breadth to add, by station and height) and
// added back here: straight-line between stations and between heights, and
// run out to nothing at the stem and the stern, whose places the profile
// fixes. Where the formula has next to no breadth (the very ends, the
// aperture, under the rising keel) the correction is faded out with it.
function sectionCorrection(x, z, xa, xf) {
  const { xs, zs, d } = SECTIONS, n = xs.length, m = zs.length;
  if (!n) return 0;
  const fz = clamp((z - zs[0]) / (zs[1] - zs[0]), 0, m - 1 - 1e-9), j = Math.floor(fz), tz = fz - j;
  const at = (i) => lerp(d[i][j], d[i][j + 1], tz);
  if (x <= xs[0]) return at(0) * clamp((x - xa) / Math.max(1e-6, xs[0] - xa), 0, 1);
  if (x >= xs[n - 1]) return at(n - 1) * clamp((xf - x) / Math.max(1e-6, xf - xs[n - 1]), 0, 1);
  let i = 0;
  while (xs[i + 1] < x) i++;
  return lerp(at(i), at(i + 1), (x - xs[i]) / (xs[i + 1] - xs[i]));
}
// The formula's own half-breadth, without the sections' correction.
export const formulaHalfBreadth = (x, z) => halfBreadth(x, z, { ...F });

// --- Shaft bossings ---
// Each wing shaft leaves the hull well forward of its propeller and is
// carried aft in plating swelled out from the hull to enclose it. In section
// that is a rounded fin: thickest where it leaves the hull, closing round the
// shaft at its tip.
//
// Half-breadth of everything a diver would call the hull: plating and bossings.
export function outerHalfBreadth(x, z) {
  const y = halfBreadth(x, z);
  const A = S.appendages, b = A.bossing, w = A.wingPropellers;
  if (x < b.to || x > b.from) return y;
  const u = Math.abs(z - w.z) / b.web;
  if (u >= 1) return y;
  const reach = w.y + b.radius - y; // how far the shaft's casing stands outside the plating here
  if (reach <= 0) return y; // the hull itself is still wider than that
  // Nothing at the forward end, full size nine metres further aft.
  const grow = smooth(b.from, b.from - 9, x);
  return y + reach * grow * Math.pow(1 - u * u, 0.75);
}
