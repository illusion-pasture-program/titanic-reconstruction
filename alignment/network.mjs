import {calibratedProjection} from './profile-datum.mjs';
import {resolveGeometry} from './geometry.mjs';
import {meshMap} from './registration.mjs';
// Joint smooth, robust 3D bundle adjustment for multi-sheet ship drawings.
//
// Each drawing is stored in native plate pixels; all equations below use ship
// metres. Every drawing gets ONE globally smooth, fold-free warp:
//
//   W_s(x, y) = [x, y] + affine_s(x - xc, y - yc) + smooth_grid_s(x, y)
//
// solved jointly with explicit canonical 3D feature coordinates (walls, centres,
// radii, stations) under Iteratively Reweighted Least Squares (Cauchy robust
// loss). Smooth paper distortion is absorbed by W_s; localized original drawing
// errors cannot bend the sheet and instead surface cleanly as per-observation
// residuals in `diagnostics.outliers`.

export const axes = (p) =>
  p.plane === 'section' ? ['y', 'z'] : p.plane === 'profile' ? ['x', 'z'] : ['x', 'y'];

export function scan(p, [x, y]) {
  const [a, b, c, d, e, f] = p.toScan;
  const u = (x - p.x0) * p.pxPerM;
  const v = (p.yTop - y) * p.pxPerM;
  return [a * u + b * v + c, d * u + e * v + f];
}

export function metres(p, [x, y]) {
  const [a, b, c, d, e, f] = p.toScan;
  const det = a * e - b * d;
  return [
    p.x0 + ((x - c) * e - (y - f) * b) / det / p.pxPerM,
    p.yTop - (a * (y - f) - d * (x - c)) / det / p.pxPerM,
  ];
}

export const GRID = { nx: 11, ny: 4, affine: 6 };
const NX = GRID.nx;
const NY = GRID.ny;
const AFF = GRID.affine;
const NODE_COUNT = NX * NY;
const SHEET_STRIDE = AFF + NODE_COUNT * 2;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function sheetFrame(plan) {
  const heightM = plan.height / plan.pxPerM;
  const xc = (plan.x0 + plan.x1) / 2;
  const yc = plan.yTop - heightM / 2;
  return { xc, yc, heightM, spanX: Math.max(1e-6, plan.x1 - plan.x0), spanY: Math.max(1e-6, heightM) };
}

function gridWeights(plan, [x, y]) {
  const { spanX, spanY } = sheetFrame(plan);
  const u = clamp(((x - plan.x0) / spanX) * (NX - 1), 0, NX - 1);
  const v = clamp(((plan.yTop - y) / spanY) * (NY - 1), 0, NY - 1);
  const i = Math.min(Math.floor(u), NX - 2);
  const j = Math.min(Math.floor(v), NY - 2);
  const s = u - i;
  const t = v - j;
  const k = i + NX * j;
  return [
    [k, (1 - s) * (1 - t)],
    [k + 1, s * (1 - t)],
    [k + NX, (1 - s) * t],
    [k + NX + 1, s * t],
  ];
}

// Smooth per-sheet warp evaluation: (x, y) in initial sheet metres -> [X, Y] in ship metres.
// Field layout: [tx, exx, exy, ty, eyx, eyy, ...grid(NX*NY*2)] where exx..eyy are dimensionless strains.
export function mapping(plan, field) {
  if (!field || field.length < SHEET_STRIDE) return (x, y) => [x, y];
  const datum=calibratedProjection(plan,scan);
  if(datum)return datum;
  const { xc, yc, spanX, spanY } = sheetFrame(plan);
  const tx = field[0], exx = field[1], exy = field[2];
  const ty = field[3], eyx = field[4], eyy = field[5];
  return (x, y) => {
    const dx = x - xc;
    const dy = y - yc;
    let X = x + tx + exx * dx + exy * dy;
    let Y = y + ty + eyx * dx + eyy * dy;
    const u = clamp(((x - plan.x0) / spanX) * (NX - 1), 0, NX - 1);
    const v = clamp(((plan.yTop - y) / spanY) * (NY - 1), 0, NY - 1);
    const i = Math.min(Math.floor(u), NX - 2);
    const j = Math.min(Math.floor(v), NY - 2);
    const s = u - i;
    const t = v - j;
    const k00 = AFF + 2 * (i + NX * j);
    const k10 = k00 + 2;
    const k01 = k00 + 2 * NX;
    const k11 = k01 + 2;
    const w00 = (1 - s) * (1 - t);
    const w10 = s * (1 - t);
    const w01 = (1 - s) * t;
    const w11 = s * t;
    X += w00 * field[k00] + w10 * field[k10] + w01 * field[k01] + w11 * field[k11];
    Y += w00 * field[k00 + 1] + w10 * field[k10 + 1] + w01 * field[k01 + 1] + w11 * field[k11 + 1];
    return [X, Y];
  };
}

// Compute affine summary and minimum Jacobian determinant (fold check) for a sheet.
function sheetDiagnostics(plan, field) {
  const { xc, yc, spanX, spanY, heightM } = sheetFrame(plan);
  const map = mapping(plan, field);
  const lx = Math.max(1, spanX / 2);
  const ly = Math.max(1, spanY / 2);
  const [ox, oy] = map(xc, yc);
  const [ex, ey] = map(xc + lx, yc);
  const [nx, ny] = map(xc, yc + ly);
  const scaleX = Math.hypot(ex - ox, ey - oy) / lx;
  const scaleY = Math.hypot(nx - ox, ny - oy) / ly;
  const rotDeg = (Math.atan2(ey - oy, ex - ox) * 180) / Math.PI;
  const shearDeg = (Math.atan2(nx - ox, ny - oy) * 180) / Math.PI + rotDeg;

  let minDetJ = Infinity;
  let maxWarp = 0;
  const dx = Math.max(0.5, spanX / (NX * 2));
  const dy = Math.max(0.5, heightM / (NY * 2));
  for (let j = 0; j < NY; j++) {
    const y = plan.yTop - ((j + 0.5) / NY) * heightM;
    for (let i = 0; i < NX; i++) {
      const x = plan.x0 + ((i + 0.5) / NX) * spanX;
      const p0 = map(x, y);
      maxWarp = Math.max(maxWarp, Math.hypot(p0[0] - x, p0[1] - y));
      const px = map(x + dx, y);
      const py = map(x, y + dy);
      const det = ((px[0] - p0[0]) / dx) * ((py[1] - p0[1]) / dy) - ((px[1] - p0[1]) / dx) * ((py[0] - p0[0]) / dy);
      if (det < minDetJ) minDetJ = det;
    }
  }
  return {
    maxWarp,
    minDetJ,
    affine: {
      shiftX: ox - xc,
      shiftY: oy - yc,
      scaleX,
      scaleY,
      rotDeg,
      shearDeg,
    },
  };
}

// Evaluate a point's linear basis terms in the sheet parameter vector.
function pointBasis(plan, raw, base) {
  // A calibrated observation constrains shared model unknowns, never the
  // station or height mapping. Preserve raw for marks and initial error.
  const datum=calibratedProjection(plan,scan);
  if(datum){
    const fixed=datum(...raw);
    return {raw,base,fixed,evalAt:()=>fixed,addTerms(){}};
  }
  const { xc, yc } = sheetFrame(plan);
  const dx = raw[0] - xc;
  const dy = raw[1] - yc;
  const ws = gridWeights(plan, raw);
  return {
    raw,
    base,
    dx,
    dy,
    ws,
    evalAt(vec) {
      let x = raw[0] + vec[base] + vec[base + 1] * dx + vec[base + 2] * dy;
      let y = raw[1] + vec[base + 3] + vec[base + 4] * dx + vec[base + 5] * dy;
      for (const [k, w] of ws) {
        x += w * vec[base + AFF + 2 * k];
        y += w * vec[base + AFF + 2 * k + 1];
      }
      return [x, y];
    },
    addTerms(map, axis, coeff) {
      const off = axis === 0 ? 0 : 3;
      const add = (idx, c) => map.set(idx, (map.get(idx) || 0) + c);
      add(base + off, coeff);
      add(base + off + 1, coeff * dx);
      add(base + off + 2, coeff * dy);
      for (const [k, w] of ws) {
        add(base + AFF + 2 * k + axis, coeff * w);
      }
    },
  };
}

// Fast CSR-backed, diagonally preconditioned Conjugate Gradient least-squares solver.
function minimize(rows, n, warmStart = null, maxSteps = 220) {
  const m = rows.length;
  let nnz = 0;
  for (let r = 0; r < m; r++) nnz += rows[r].terms.length;

  const rowPtr = new Int32Array(m + 1);
  const colIdx = new Int32Array(nnz);
  const colVal = new Float64Array(nnz);
  const targets = new Float64Array(m);
  const weights = new Float64Array(m);

  let ptr = 0;
  for (let r = 0; r < m; r++) {
    rowPtr[r] = ptr;
    const row = rows[r];
    targets[r] = row.target;
    weights[r] = row.w;
    const terms = row.terms;
    for (let t = 0; t < terms.length; t++) {
      colIdx[ptr] = terms[t][0];
      colVal[ptr] = terms[t][1];
      ptr++;
    }
  }
  rowPtr[m] = ptr;

  const x = warmStart ? warmStart.slice() : new Float64Array(n);
  const grad = new Float64Array(n);
  const diag = new Float64Array(n);

  for (let r = 0; r < m; r++) {
    const start = rowPtr[r], end = rowPtr[r + 1];
    let ax = 0;
    for (let k = start; k < end; k++) ax += colVal[k] * x[colIdx[k]];
    const w = weights[r];
    const res = w * (targets[r] - ax);
    for (let k = start; k < end; k++) {
      const idx = colIdx[k], c = colVal[k];
      grad[idx] += c * res;
      diag[idx] += w * c * c;
    }
  }

  const invDiag = new Float64Array(n);
  const z = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    invDiag[i] = diag[i] > 1e-18 ? 1 / diag[i] : 0;
    z[i] = grad[i] * invDiag[i];
  }
  const p = z.slice();
  const ap = new Float64Array(n);

  let rz = 0;
  for (let i = 0; i < n; i++) rz += grad[i] * z[i];
  const tol = Math.max(1e-16, rz * 1e-12);

  for (let step = 0; step < maxSteps && rz > tol; step++) {
    ap.fill(0);
    for (let r = 0; r < m; r++) {
      const start = rowPtr[r], end = rowPtr[r + 1];
      let sum = 0;
      for (let k = start; k < end; k++) sum += colVal[k] * p[colIdx[k]];
      if (sum === 0) continue;
      const ws = weights[r] * sum;
      for (let k = start; k < end; k++) ap[colIdx[k]] += ws * colVal[k];
    }
    let pap = 0;
    for (let i = 0; i < n; i++) pap += p[i] * ap[i];
    if (pap <= 1e-24) break;
    const alpha = rz / pap;
    let next = 0;
    for (let i = 0; i < n; i++) {
      x[i] += alpha * p[i];
      grad[i] -= alpha * ap[i];
      const zi = grad[i] * invDiag[i];
      z[i] = zi;
      next += grad[i] * zi;
    }
    const beta = next / rz;
    for (let i = 0; i < n; i++) p[i] = z[i] + beta * p[i];
    rz = next;
  }
  return x;
}

const radiusTerms = (pts, sign) => {
  const dx = pts[1].at[0] - pts[0].at[0];
  const dy = pts[1].at[1] - pts[0].at[1];
  const r = Math.hypot(dx, dy) || 1;
  return [
    [pts[1], 0, (sign * dx) / r],
    [pts[1], 1, (sign * dy) / r],
    [pts[0], 0, (-sign * dx) / r],
    [pts[0], 1, (-sign * dy) / r],
  ];
};

const ROBUST_SCALE = 0.30; // metres: Cauchy scale separating smooth distortion from drawing error
const OUTLIER_THRESHOLD = 0.25; // metres: residual above this flags a likely original drawing error

function median(values) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export const sharedRules = ['rect', 'straight', 'direction', 'center', 'sym'];
export function applyRules(plans,observations,ruleToEdit,edited){
  function ruleGroup(o, rule) {
    const plane = axes(plans[o.deck]);
    if (rule === 'center' || rule === 'sym') {
      if (!plane.includes('y') || (rule === 'sym' && o.points.length < 2)) return null;
      return JSON.stringify([o.feature, o.kind]);
    }
    if (o.kind !== (rule === 'rect' ? 'box' : 'line')) return null;
    return JSON.stringify([o.feature, o.kind, plane]);
  }
  // Recover existing assertions on load and when a sighting joins a group.
  // An explicit edit, including unchecking a rule, wins for the whole group.
  function shareRule(rule, edited) {
    const values = new Map();
    if (edited) {
      const group = ruleGroup(edited, rule);
      if (!edited.tie || !group) return;
      values.set(group, edited[rule]);
    } else {
      for (const o of observations) {
        const group = ruleGroup(o, rule);
        if (o.tie && !o.hold && !o.pendingMirror && group && o[rule] && !values.has(group)) values.set(group, o[rule]);
      }
    }
    for (const o of observations) {
      const group = ruleGroup(o, rule);
      if (o.tie && values.has(group)) o[rule] = values.get(group);
    }
  }
  if(ruleToEdit)shareRule(ruleToEdit,edited);
  else for(const rule of sharedRules)shareRule(rule);
}

export function solve(plans, observations, sharedWalls=[], registrationPins) {
  const ids = Object.keys(plans);
  const bases = Object.fromEntries(ids.map((d, i) => [d, i * SHEET_STRIDE]));
  const sheetParamCount = ids.length * SHEET_STRIDE;

  const activeObs = observations.filter((o) => !o.pendingMirror && Object.hasOwn(plans, o.deck)).map(o=>({...o}));
  applyRules(plans,activeObs.filter(o=>!o.hold));
  const pairedFeatures = new Set(activeObs.filter((o) => o.pair).map((o) => o.feature));

  const obsMeta = activeObs.map((o) => {
    const plan = plans[o.deck];
    const ax = axes(plan);
    const yIdx = ax.indexOf('y');
    const pts = o.points.map((s) => pointBasis(plan, metres(plan, s), bases[o.deck]));
    const locations = o.kind === 'circle' ? [pts[0]] : pts;
    const rawCenterY = yIdx >= 0 ? locations.reduce((s, p) => s + p.raw[yIdx], 0) / locations.length : 0;
    const side = pairedFeatures.has(o.feature) && yIdx >= 0 ? Math.sign(rawCenterY) : 0;
    return { o, plan, ax, yIdx, pts, locations, side };
  });

  // Discover canonical 3D feature variables for all tied groups.
  const canonicalVars = [];
  const canonicalByKey = new Map();
  const groupMembers = new Map();

  function addGroupMember(key, member) {
    if (!groupMembers.has(key)) groupMembers.set(key, []);
    groupMembers.get(key).push(member);
  }

  for (const meta of obsMeta) {
    const { o, ax, pts, locations, side } = meta;
    if (!o.tie) continue;
    if (o.kind === 'circle' && !o.tieAxis) {
      const rKey = JSON.stringify([o.feature, 'circle', 'r', side]);
      const r0 = Math.hypot(pts[1].raw[0] - pts[0].raw[0], pts[1].raw[1] - pts[0].raw[1]);
      addGroupMember(rKey, { meta, kind: 'radius', rawVal: r0 });
    }
    for (let a = 0; a < 2; a++) {
      const axName = ax[a];
      if (o.tieAxis && o.tieAxis !== axName) continue;
      const latSide = pairedFeatures.has(o.feature) && axName === 'y' ? side : 0;
      if (o.kind === 'box') {
        const sorted = [...pts].sort((p, q) => p.raw[a] - q.raw[a]);
        const walls = [
          ['low', sorted.slice(0, 2)],
          ['high', sorted.slice(-2)],
        ];
        for (const [wName, wPts] of walls) {
          if (o.tieAxis && o.side && o.side !== wName) continue;
          const key = JSON.stringify([o.feature, 'box', axName, wName, latSide]);
          const rawVal = wPts.reduce((s, p) => s + p.raw[a], 0) / wPts.length;
          addGroupMember(key, { meta, kind: 'wall', a, wName, wPts, rawVal });
        }
      } else {
        const key = JSON.stringify([o.feature, o.kind, axName, latSide]);
        const rawVal = locations.reduce((s, p) => s + p.raw[a], 0) / locations.length;
        addGroupMember(key, { meta, kind: 'coord', a, wPts: locations, rawVal });
      }
    }
  }

  for (const [key, members] of groupMembers) {
    const activeMembers = members.filter((m) => !m.meta.o.hold);
    const activeDecks = new Set(activeMembers.map((m) => m.meta.o.deck));
    const allDecks = new Set(members.map((m) => m.meta.o.deck));
    if (allDecks.size < 2 || activeDecks.size < 1) continue;
    const init = median(activeMembers.map((m) => m.rawVal)) ?? 0;
    const entry = {
      key,
      init,
      index: activeDecks.size >= 2 ? sheetParamCount + canonicalVars.length : -1,
      members,
      activeDecks: activeDecks.size,
    };
    if (entry.index >= 0) canonicalVars.push(entry);
    canonicalByKey.set(key, entry);
  }

  const totalSize = sheetParamCount + canonicalVars.length;

  // Permanent smoothness & physical strain regularization rows.
  const baseRows = [];
  const addReg = (terms, w) => baseRows.push({ terms, target: 0, w });

  for (const d of ids) {
    const b = bases[d];
    // Near-free global translation (only breaks floating datum if a sheet has zero anchors)
    addReg([[b + 0, 1]], 1e-5);
    addReg([[b + 3, 1]], 1e-5);
    // Physical dimensionless strain priors:
    // 1% stretch costs 250 * 0.01^2 = 0.025 (tiny), while 50% scale collapse costs 62.5 (prevented!)
    addReg([[b + 1, 1]], 250); // exx (x-scale)
    addReg([[b + 5, 1]], 400); // eyy (y-scale: prevents transverse scale gauge collapse)
    // Rotation (exy - eyx) is cheaper than shear (exy + eyx)
    addReg([[b + 2, 0.5], [b + 4, -0.5]], 60);  // rotation
    addReg([[b + 2, 0.5], [b + 4, 0.5]], 400);  // shear

    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NX; i++) {
        for (let a = 0; a < 2; a++) {
          const k = b + AFF + 2 * (j * NX + i) + a;
          // Mild amplitude prior so affine absorbs global transform, grid absorbs nonlinear warp
          addReg([[k, 1]], 0.04);
          // First-difference stretch penalty (stronger across y to prevent transverse collapse)
          if (i + 1 < NX) addReg([[k, 1], [k + 2, -1]], a === 0 ? 0.6 : 0.8);
          if (j + 1 < NY) addReg([[k, 1], [k + 2 * NX, -1]], a === 1 ? 3.0 : 1.2);
          // Second-difference bending energy (thin-plate smoothness)
          if (i + 2 < NX) addReg([[k, 1], [k + 2, -2], [k + 4, 1]], 10.0);
          if (j + 2 < NY) addReg([[k, 1], [k + 2 * NX, -2], [k + 4 * NX, 1]], 16.0);
          // Mixed twist penalty
          if (i + 1 < NX && j + 1 < NY) {
            addReg(
              [
                [k, 1],
                [k + 2, -1],
                [k + 2 * NX, -1],
                [k + 2 * NX + 2, 1],
              ],
              8.0
            );
          }
        }
      }
    }
  }

  // Canonical box symmetry priors: centred on y = 0 if marked `sym`
  const symCanonicalPairs = [];
  for (const [key, entry] of canonicalByKey) {
    if (entry.index < 0) continue;
    const parsed = JSON.parse(key);
    if (parsed[1] === 'box' && parsed[2] === 'y' && parsed[3] === 'low' && parsed[4] === 0) {
      const highKey = JSON.stringify([parsed[0], 'box', 'y', 'high', 0]);
      const highEntry = canonicalByKey.get(highKey);
      if (highEntry && highEntry.index >= 0) {
        const hasSym = entry.members.some((m) => !m.meta.o.hold && m.meta.o.sym);
        if (hasSym) symCanonicalPairs.push([entry, highEntry]);
      }
    }
  }

  let current = new Float64Array(totalSize);
  const obsRobustW = new Map(activeObs.map((o) => [o.id, 1]));
  const rows = [];
  const checks = [];

  const ITERS = 6;
  for (let iter = 0; iter < ITERS; iter++) {
    rows.length = 0;
    for (let i = 0; i < baseRows.length; i++) rows.push(baseRows[i]);
    checks.length = 0;

    for (const meta of obsMeta) {
      for (const p of meta.pts) p.at = p.evalAt(current);
    }

    function addEquation(pointParts, canonParts, nominal, obsList, baseW, useRobust = true) {
      const coeff = new Map();
      let rhs = nominal;
      for (const [p, a, c] of pointParts) {
        rhs -= (p.fixed??p.raw)[a] * c;
        p.addTerms(coeff, a, c);
      }
      for (const [entry, c] of canonParts) {
        rhs -= entry.init * c;
        coeff.set(entry.index, (coeff.get(entry.index) || 0) + c);
      }
      const terms = [...coeff].filter(([, c]) => Math.abs(c) > 1e-12);
      const rw = useRobust
        ? Math.min(...obsList.map((o) => obsRobustW.get(o.id) ?? 1))
        : 1;
      const w = baseW * rw;
      const row = { terms, target: rhs, w, obs: obsList, pointParts, canonParts, nominal };
      if (!obsList.some((o) => o.hold)) rows.push(row);
      checks.push(row);
    }

    for (const [lo, hi] of symCanonicalPairs) {
      rows.push({
        terms: [
          [lo.index, 0.5],
          [hi.index, 0.5],
        ],
        target: -0.5 * (lo.init + hi.init),
        w: 4.0,
      });
    }

    const partners = new Map();
    for (const meta of obsMeta) {
      const { o, yIdx, pts, locations } = meta;
      const w = o.weight ?? 1;
      const eq = (parts, target = 0, weight = w) => addEquation(parts, [], target, [o], weight);

      if (o.pair && yIdx >= 0) {
        const other = partners.get(o.pair);
        if (other && other.o.deck === o.deck && other.o.kind === o.kind && other.pts.length === pts.length) {
          const wPair = 2 / (1 / w + 1 / (other.o.weight ?? 1));
          for (let i = 0; i < locations.length; i++) {
            for (let a = 0; a < 2; a++) {
              addEquation(
                [
                  [pts[i], a, 1],
                  [other.pts[i], a, a === yIdx ? 1 : -1],
                ],
                [],
                0,
                [o, other.o],
                wPair
              );
            }
          }
          if (o.kind === 'circle') {
            addEquation(
              [...radiusTerms(pts, 1), ...radiusTerms(other.pts, -1)],
              [],
              0,
              [o, other.o],
              wPair
            );
          }
        } else {
          partners.set(o.pair, meta);
        }
      }

      if (o.center && yIdx >= 0) {
        const wPt = w / Math.max(1, locations.length > 4 ? Math.sqrt(locations.length) : 1);
        for (const p of locations) eq([[p, yIdx, 1]], 0, wPt);
      }

      if (o.anchor) {
        const wPt = (w * 2) / Math.max(1, locations.length > 4 ? Math.sqrt(locations.length) : 1);
        for (const p of locations) eq([[p, o.anchor.axis, 1]], o.anchor.value, wPt);
      }

      if (o.sym && yIdx >= 0 && o.kind !== 'circle') {
        const sorted = [...pts].sort((a, b) => a.raw[yIdx] - b.raw[yIdx]);
        for (let i = 0; i < Math.floor(sorted.length / 2); i++) {
          eq([
            [sorted[i], yIdx, 0.5],
            [sorted[sorted.length - 1 - i], yIdx, 0.5],
          ]);
        }
      }

      if (o.kind === 'line' && o.direction) {
        const axis = o.direction === 'h' ? 1 : 0;
        for (const p of pts.slice(1)) eq([[p, axis, 1], [pts[0], axis, -1]]);
      }

      if (o.straight && pts.length >= 3) {
        const start = pts[0];
        const end = pts[pts.length - 1];
        const dx = end.at[0] - start.at[0];
        const dy = end.at[1] - start.at[1];
        const len = Math.hypot(dx, dy);
        if (len > 0.001) {
          for (const p of pts.slice(1, -1)) {
            const t = ((p.at[0] - start.at[0]) * dx + (p.at[1] - start.at[1]) * dy) / (len * len);
            const terms = [];
            for (const [q, c] of [
              [p, 1],
              [start, t - 1],
              [end, -t],
            ]) {
              terms.push([q, 0, (-dy / len) * c], [q, 1, (dx / len) * c]);
            }
            eq(terms);
          }
        }
      }

      if (o.rect && pts.length === 4) {
        const [a, b, c, d] = pts;
        for (let axis = 0; axis < 2; axis++) {
          eq([
            [a, axis, 0.5],
            [c, axis, 0.5],
            [b, axis, -0.5],
            [d, axis, -0.5],
          ]);
        }
        const diag = (p, q) => {
          const v = [p.at[0] - q.at[0], p.at[1] - q.at[1]];
          const len = Math.hypot(v[0], v[1]) || 1;
          return [v[0] / len, v[1] / len];
        };
        const u = diag(a, c);
        const v = diag(b, d);
        eq([
          [a, 0, u[0]],
          [c, 0, -u[0]],
          [b, 0, -v[0]],
          [d, 0, v[0]],
          [a, 1, u[1]],
          [c, 1, -u[1]],
          [b, 1, -v[1]],
          [d, 1, v[1]],
        ]);
      }
    }

    for (const entry of canonicalByKey.values()) {
      if (entry.index >= 0) {
        for (const m of entry.members) {
          const w = (m.meta.o.weight ?? 1) * 1.5;
          if (m.kind === 'radius') {
            addEquation(radiusTerms(m.meta.pts, 1), [[entry, -1]], 0, [m.meta.o], w);
          } else {
            const c = 1 / m.wPts.length;
            addEquation(
              m.wPts.map((p) => [p, m.a, c]),
              [[entry, -1]],
              0,
              [m.meta.o],
              w
            );
          }
        }
      } else {
        const active = entry.members.filter((m) => !m.meta.o.hold);
        const held = entry.members.filter((m) => m.meta.o.hold);
        for (const a of active) {
          for (const h of held) {
            if (a.meta.o.deck === h.meta.o.deck) continue;
            if (a.kind === 'radius') {
              addEquation(
                [...radiusTerms(a.meta.pts, 1), ...radiusTerms(h.meta.pts, -1)],
                [],
                0,
                [a.meta.o, h.meta.o],
                1
              );
            } else {
              const ca = 1 / a.wPts.length;
              const ch = 1 / h.wPts.length;
              addEquation(
                [
                  ...a.wPts.map((p) => [p, a.a, ca]),
                  ...h.wPts.map((p) => [p, h.a, -ch]),
                ],
                [],
                0,
                [a.meta.o, h.meta.o],
                1
              );
            }
          }
        }
      }
    }

    current = minimize(rows, totalSize, iter > 0 ? current : null, iter === 0 ? 250 : 120);

    // IRLS Cauchy robust weight update (after 2 L2 warm-up iterations)
    if (iter >= 1 && iter < ITERS - 1) {
      const obsMaxRes = new Map();
      for (const r of checks) {
        if (r.obs.some((o) => o.hold)) continue;
        let val = 0;
        for (const [idx, c] of r.terms) val += c * current[idx];
        const err = Math.abs(val - r.target);
        for (const o of r.obs) {
          obsMaxRes.set(o.id, Math.max(obsMaxRes.get(o.id) ?? 0, err));
        }
      }
      for (const o of activeObs) {
        const res = obsMaxRes.get(o.id) ?? 0;
        const rw = 1 / (1 + (res / ROBUST_SCALE) ** 2);
        obsRobustW.set(o.id, Math.max(0.02, rw));
      }
    }
  }

  const fields = Object.fromEntries(
    ids.map((d) => [d, current.slice(bases[d], bases[d] + SHEET_STRIDE)])
  );
  const maps = Object.fromEntries(ids.map((d) => [d, mapping(plans[d], fields[d])]));

  const errors = {};
  const before = {};
  const evalPoint = new Map();
  const baseToDeck = new Map(ids.map((d) => [bases[d], d]));
  const getMapped = (p) => {
    if (!evalPoint.has(p)) evalPoint.set(p, maps[baseToDeck.get(p.base)](...p.raw));
    return evalPoint.get(p);
  };

  for (const r of checks) {
    let rawSum = 0;
    let postSum = 0;
    for (const [p, a, c] of r.pointParts) {
      rawSum += c * p.raw[a];
      postSum += c * getMapped(p)[a];
    }
    for (const [entry, c] of r.canonParts) {
      rawSum += c * entry.init;
      postSum += c * (entry.init + current[entry.index]);
    }
    const errBefore = Math.abs(rawSum - r.nominal);
    const errAfter = Math.abs(postSum - r.nominal);
    for (const o of r.obs) {
      if (!o.hold && r.obs.some((other) => other.hold)) continue;
      before[o.id] = Math.max(before[o.id] ?? 0, errBefore);
      errors[o.id] = Math.max(errors[o.id] ?? 0, errAfter);
    }
  }

  const diagnostics = buildDiagnostics(plans, activeObs, fields, before, errors, obsRobustW);
  const {geometry,reconciliation,consensus,wallResults} = resolveGeometry(obsMeta,canonicalVars,current,maps,errors,OUTLIER_THRESHOLD,sharedWalls,registrationPins);

  return {
    fields,
    errors,
    before,
    consensus,
    diagnostics,
    geometry,
    wallResults,
    reconciliation,
  };
}

export function reconciledMapping(plan, field, grid) {
  return grid?.offsets ? (x,y)=>meshMap(grid,x,y) : mapping(plan,field);
}

function buildDiagnostics(plans, activeObs, fields, before, errors, obsRobustW) {
  const perSheet = {};
  const outliers = [];
  const allBefore = [];
  const allAfter = [];
  const foldWarnings = [];

  for (const [d, plan] of Object.entries(plans)) {
    const diag = sheetDiagnostics(plan, fields[d]);
    const sheetObs = activeObs.filter((o) => o.deck === d && !o.hold && errors[o.id] != null);
    const bVals = sheetObs.map((o) => before[o.id] ?? 0);
    const eVals = sheetObs.map((o) => errors[o.id] ?? 0);
    const rms = (arr) => (arr.length ? Math.sqrt(arr.reduce((s, v) => s + v * v, 0) / arr.length) : 0);
    const sheetOutliers = sheetObs.filter((o) => (errors[o.id] ?? 0) > OUTLIER_THRESHOLD);
    perSheet[d] = {
      ...diag,
      observations: sheetObs.length,
      rmsBefore: rms(bVals),
      rmsAfter: rms(eVals),
      maxResidual: eVals.length ? Math.max(...eVals) : 0,
      outlierCount: sheetOutliers.length,
    };
    if (diag.minDetJ < 0.25) {
      foldWarnings.push({ deck: d, minDetJ: diag.minDetJ });
    }
    for (const o of sheetObs) {
      allBefore.push(before[o.id] ?? 0);
      allAfter.push(errors[o.id] ?? 0);
      const res = errors[o.id] ?? 0;
      if (res > OUTLIER_THRESHOLD) {
        outliers.push({
          id: o.id,
          deck: o.deck,
          feature: o.feature,
          kind: o.kind,
          before: before[o.id] ?? 0,
          residual: res,
          robustWeight: obsRobustW.get(o.id) ?? 1,
        });
      }
    }
  }

  outliers.sort((a, b) => b.residual - a.residual);
  const rms = (arr) => (arr.length ? Math.sqrt(arr.reduce((s, v) => s + v * v, 0) / arr.length) : 0);
  return {
    summary: {
      rmsBefore: rms(allBefore),
      rmsAfter: rms(allAfter),
      maxBefore: allBefore.length ? Math.max(...allBefore) : 0,
      maxAfter: allAfter.length ? Math.max(...allAfter) : 0,
      outlierCount: outliers.length,
      outlierThreshold: OUTLIER_THRESHOLD,
      foldWarnings,
    },
    perSheet,
    outliers,
  };
}
