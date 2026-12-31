// Would the main engines run, and give the power they gave? Nothing here draws. It reads
// what main-engines.mjs and the makers' meshes say, and works out the rest by itself.
//
//   node fresh/ship/engine/check.mjs                    all but the clearances
//   node fresh/ship/engine/check.mjs motion|sequence|steam|power|balance|strength|turning
//   node fresh/ship/engine/check.mjs clearance [port|starboard] [near]    about a minute;
//                                                       near: the form for the close view, longer
//   node fresh/ship/engine/check.mjs pipes [port|starboard] [near|plain|far]   thin pipes through metal
//
// Every check gives [{ok, what, says}]. A layman's account with sources: crew/briefs/engine-proof.md.
//
// Axes: u forward, w outboard, z up. The frame of the starboard engine is mirrored, so one
// calculation serves both; that they really are mirrored is a check of its own (`mirrored`).
// `t` is the turn of the crank from where it is drawn, 0 to 1, growing as she goes ahead.
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {availableParallelism} from 'node:os';
import {fileURLToPath} from 'node:url';
import * as E from '../main-engines.mjs';
import {through, along} from '../works.mjs';
import {FULL, links as thrown} from '../engine-log.mjs';

const PI = Math.PI, RAD = PI / 180, TAU = 2 * PI, INCH = .0254, LB = 4.4482216, PSI = LB / INCH ** 2, HP = 745.7;
const {CYL, CHEST, THROW, ROD, PISTON, ZS} = E, SIDES = ['port', 'starboard'];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), f1 = v => v.toFixed(1), mm = v => `${(v * 1e3).toFixed(Math.abs(v) < .001 ? 4 : 1)} mm`, wrap = d => ((d % 360) + 360) % 360;
const item = (ok, what, says) => ({ok: !!ok, what, says});
export const NEAR = .010; // nothing that moves may come nearer than this to what it is not joined to

// ---------------------------------------------------------------- the valve gear, solved again
// The link hangs on three rods. Their lengths and the places of their pins are read from the
// works; where the link then stands is found here, not taken from works.mjs.
export function gearOf(chest, side = 'port') {
  const W = E.valveWorks({side, chest}), h = E.hand(side), flat = p => [h * p[1], p[2]], by = W.parts.link.by, slot = W.links.find(l => l.a === 'link' && l.b === 'spindle');
  const ends = by.map(b => flat(b.a)), pins = by.map(b => flat(b.b)), long = by.map(b => b.long), C = pins[2], own = pins.map(p => [p[0] - C[0], p[1] - C[1]]);
  const weigh = flat(W.parts.weigh.at), heart = flat(slot.pins[0]), die = flat(slot.pins[1]), H = [heart[0] - C[0], heart[1] - C[1]], R = Math.hypot(die[0] - heart[0], die[1] - heart[1]), over = W.drives.reverse.to;
  // Clockwise in (w, z) is top to outboard: the way ahead.
  const spin = (p, a, o = [0, 0]) => { const c = Math.cos(a), s = Math.sin(a), x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + c * x + s * y, o[1] - s * x + c * y]; };
  // t: turns of the crank from rest, g: degrees of the weigh shaft from full ahead.
  const solve = (t, g) => {
    const e = [spin(ends[0], t * TAU), spin(ends[1], t * TAU), spin(ends[2], g * RAD, weigh)]; let w = C[0], z = C[1], q = 0, det = 0, left = 1;
    for (let n = 0; n < 60 && left > 1e-13; n++) {
      const J = own.map((p, i) => { const x = Math.cos(q) * p[0] - Math.sin(q) * p[1], y = Math.sin(q) * p[0] + Math.cos(q) * p[1], d = [w + x - e[i][0], z + y - e[i][1]], l = Math.hypot(...d); return [d[0] / l, d[1] / l, (-d[0] * y + d[1] * x) / l, long[i] - l]; });
      const D = (a, b, c) => J[0][a] * (J[1][b] * J[2][c] - J[2][b] * J[1][c]) - J[1][a] * (J[0][b] * J[2][c] - J[2][b] * J[0][c]) + J[2][a] * (J[0][b] * J[1][c] - J[1][b] * J[0][c]);
      det = D(0, 1, 2); const a = D(3, 1, 2) / det, b = D(0, 3, 2) / det, c = D(0, 1, 3) / det; w += a; z += b; q += c; left = Math.abs(a) + Math.abs(b) + Math.abs(c);
    }
    const c = Math.cos(q), s = Math.sin(q), hw = w + c * H[0] - s * H[1], hz = z + s * H[0] + c * H[1], y = hz + Math.sqrt(R * R - hw * hw);
    // Place of the block along the slot: + toward the outboard end.
    const on = p => Math.atan2(p[0] - hw, p[1] - hz) * R, eye = own.map(p => on([w + c * p[0] - s * p[1], z + s * p[0] + c * p[1]])), mid = eye[2];
    return {w, z, q, y, det: det / Math.abs(own[0][0]), left, slot: on([0, y]) - mid, eyes: [eye[0] - mid, eye[1] - mid], drag: Math.abs(J2(e, [w, z], weigh))};
  };
  // Sine of the angle between arm and drag rod: at 0 the arm could not move the link.
  const J2 = (e, c) => { const a = [e[2][0] - weigh[0], e[2][1] - weigh[1]], b = [c[0] - e[2][0], c[1] - e[2][1]]; return (a[0] * b[1] - a[1] * b[0]) / Math.hypot(...a) / Math.hypot(...b); };
  return {W, h, over, solve, own, R, weigh, turn: CYL[CHEST[chest].of].turn, type: CYL[CHEST[chest].of].type};
}

// ---------------------------------------------------------------- 1. motion, a whole turn by degrees
export function motion({step = 1} = {}) {
  const out = [], worst = () => ({v: 0, at: ''}), up = (o, v, at) => { if (v > o.v) { o.v = v; o.at = at; } };
  for (const side of SIDES) {
    const h = E.hand(side), rod = worst(), pin = worst(), line = worst(), form = worst(); let lo = 1e9, hi = -1e9;
    CYL.forEach((c, cyl) => {
      const W = E.crankWorks({side, cyl}), l = W.links[0], [p, q] = l.pins; up(form, Math.abs(l.long - ROD), 'length of the rod');
      for (let d = 0; d < 360; d += step) {
        const M = W.pose(W.at(d / 360, {time: 0})), P = through(M.shaft, p), Q = through(M.head, q), at = `${c.type} ${cyl}, ${d} deg`;
        up(rod, Math.abs(dist(P, Q) - ROD), at); up(pin, Math.max(dist(P, through(M.rod, p)), dist(Q, through(M.rod, q))), at); up(line, Math.hypot(Q[0], Q[1]), at);
        // The same by plain trigonometry, from the angle of the crank.
        const a = c.turn + d * RAD, y = THROW * Math.cos(a) + Math.sqrt(ROD ** 2 - (THROW * Math.sin(a)) ** 2); up(form, Math.max(Math.abs(y - Q[2]), Math.abs(h * P[1] - THROW * Math.sin(a)), Math.abs(P[2] - THROW * Math.cos(a))), at); lo = Math.min(lo, Q[2]); hi = Math.max(hi, Q[2]);
      }
    });
    out.push(item(rod.v < 1e-7, `${side}: connecting rods keep their length`, `${mm(rod.v)} at most, ${rod.at}`), item(pin.v < 1e-4, `${side}: crank pins and crossheads stay in their brasses`, `${mm(pin.v)} at most`), item(line.v < 1e-9, `${side}: crossheads run straight`, `${mm(line.v)} off the line`), item(form.v < 1e-6, `${side}: works.mjs agrees with plain trigonometry`, `${mm(form.v)} at most`), item(Math.abs(hi - lo - 75 * INCH) < .001, `${side}: stroke is 75 in`, `${f1((hi - lo) / INCH)} in; pin of the crosshead z ${(lo + ZS).toFixed(3)} to ${(hi + ZS).toFixed(3)}`));
    for (let chest = 0; chest < CHEST.length; chest++) {
      const G = gearOf(chest, side), who = `${side}, ${G.type} ${CHEST[chest].of}`, open = worst(), same = worst(), rate = worst(), stray = worst(); let det = 1e9, arm = 1e9, tight = 1e9, far = [1e9, -1e9], tilt = 0;
      for (const g of [0, .25, .5, .75, 1].map(k => k * G.over)) {
        const start = G.W.at(g, {drive: 'reverse'}); let last = null;
        for (let d = 0; d <= 360; d += step) {
          const v = G.W.at(d / 360, {start, time: 0}), M = G.W.pose(v), S = G.solve(d / 360, g), at = `${d} deg, weigh shaft ${f1(g)}`, L = G.W.links[0];
          for (const {o, a, b, long} of G.W.parts.link.by) up(open, Math.abs(dist(through(M[o], a), through(M.link, b)) - long), at);
          for (const n of ['rod-ahead', 'rod-astern', 'drag', 'die']) if (M[n]) for (const [o, p] of G.W.parts[n].pins) up(open, dist(through(M[o], p), through(M[n], p)), at);
          const die = through(M.spindle, L.pins[1]); up(same, Math.abs(die[2] - S.y), at); up(stray, Math.hypot(die[0], die[1]), at);
          if (last !== null) up(rate, Math.abs(S.y - last), at); last = S.y;
          det = Math.min(det, Math.abs(S.det)); arm = Math.min(arm, S.drag); far = [Math.min(far[0], S.slot), Math.max(far[1], S.slot)]; tight = Math.min(tight, S.slot - Math.min(...S.eyes.slice(0, 2)), Math.max(...S.eyes.slice(0, 2)) - S.slot); tilt = Math.max(tilt, Math.abs(S.q));
        }
      }
      out.push(item(open.v < 1e-4, `${who}: every pin of the valve gear stays in its eye`, `${mm(open.v)} at most, ${open.at}`), item(stray.v < 1e-9, `${who}: spindle travels straight`, `${mm(stray.v)} off the line`), item(same.v < 1e-6, `${who}: works.mjs stands where the three rods put it`, `${mm(same.v)} at most`),
        item(det > .5 && arm > .3, `${who}: no dead lock`, `three rods hold the link by ${det.toFixed(2)} (2 is best, 0 a lock); arm and drag rod never nearer than ${(Math.asin(Math.min(1, arm)) / RAD).toFixed(0)} deg to one line`), item(rate.v < .16 * RAD * 1.5 * step + 1e-3, `${who}: no jump`, `valve moves ${mm(rate.v)} in a degree at most`),
        item(true, `${who}: block along the link`, `from ${far.map(v => v.toFixed(3)).join(' to ')} m of its middle; ${mm(tight)} from there to the nearer eye`));
    }
  }
  // One drawing in a mirror: every pin of the starboard engine opposite its fellow.
  const m = worst(); for (let d = 0; d < 360; d += 5) for (const g of [0, 1]) for (let chest = 0; chest < 4; chest++) { const at = SIDES.map(side => { const W = E.valveWorks({side, chest}), v = W.at(d / 360, {start: W.at(g * W.drives.reverse.to, {drive: 'reverse'}), time: 0}), M = W.pose(v); return W.parts.link.by.map(b => through(M.link, b.b)).concat([through(M.spindle, W.links[0].pins[1])]); }); at[0].forEach((p, i) => up(m, dist(p, [at[1][i][0], -at[1][i][1], at[1][i][2]]), `${d} deg`)); }
  out.push(item(m.v < 1e-9, 'the two engines are one another in a mirror', `${mm(m.v)} at most`)); return out;
}
// Reach of the block along the slot, for whoever draws the link.
export const reach = chest => { const G = gearOf(chest); let a = 1e9, b = -1e9, eye = 0; for (let g = 0; g <= 1; g += .125) for (let d = 0; d < 360; d++) { const S = G.solve(d / 360, g * G.over); a = Math.min(a, S.slot); b = Math.max(b, S.slot); eye = Math.max(...S.eyes); } return {from: a, to: b, eye}; };

// ---------------------------------------------------------------- the order of the cranks
// Halpern, "Titanic's Prime Mover": HP, IP, forward LP, after LP follow each other by these degrees.
export const ORDER = [['HP', 0], ['IP', 106], ['forward LP', 206], ['after LP', 260]];
const nameOf = i => CYL[i].type !== 'LP' ? CYL[i].type : CYL[i].u > 0 ? 'forward LP' : 'after LP';
// Going ahead, to which side does the top go? 1 to port, -1 to starboard. The machines of both
// sides are drawn as they stand (starboard mirrored in the drawing itself) and only set down, so
// their second axis points to port on both.
const topGoes = (side, W, part) => Math.sign(along(W.place(W.at(.002, {time: 0}), part), [0, 0, 1])[1]);
export function sequence() {
  const out = [];
  for (const side of SIDES) {
    // When, going ahead, does each crank pin come to its top?
    const top = CYL.map((c, cyl) => { const W = E.crankWorks({side, cyl}), p = W.links[0].pins[0], z = t => through(W.place(W.at(t, {time: 0}), 'shaft'), p)[2]; let best = 0; for (let i = 0; i < 3600; i++) if (z(i / 3600) > z(best)) best = i / 3600; return best * 360; }), hp = top[CYL.findIndex(c => c.type === 'HP')];
    const got = Object.fromEntries(top.map((t, i) => [nameOf(i), wrap(t - hp)])), bad = ORDER.filter(([n, d]) => Math.abs(got[n] - d) > .2);
    out.push(item(!bad.length, `${side}: going ahead the cranks come to the top in Halpern's order`, ORDER.map(([n, d]) => `${n} ${f1(got[n])} (${d})`).join(', ')));
    // Port turns anticlockwise seen looking forward, starboard clockwise: the top goes outboard.
    const ways = [...CYL.map((c, cyl) => topGoes(side, E.crankWorks({side, cyl}), 'shaft')), ...CHEST.map((c, chest) => topGoes(side, E.valveWorks({side, chest}), 'shaft')), topGoes(side, E.shaftWorks({side}), 'shaft'), topGoes(side, E.shaftingWorks({line: side}), 'shaft')], want = side === 'port' ? 1 : -1;
    out.push(item(ways.every(v => v === want), `${side}: engine, valve gear and tunnel shaft all turn with the top going outboard`, ways.every(v => v === want) ? `all ${ways.length}` : ways.join(' ')));
  }
  return out;
}

// ---------------------------------------------------------------- 4. steam
// Piston valves of HP and IP take the steam between their heads, the slide valves of the LPs
// at their ends. A valve with outside steam opens the top of the cylinder when it goes down.
export const INSIDE = {HP: true, IP: true, LP: false};
export const LEAD = .010; // opening at the dead centre, both ends: 3/8 in, within Seaton & Rounthwaite's 1/16 to 1 1/4
const N = 1440;
const travelOf = a => (THROW + ROD - (THROW * Math.cos(a) + Math.sqrt(ROD ** 2 - (THROW * Math.sin(a)) ** 2))) / (2 * THROW); // 0 at the top, 1 at the bottom
// Events for both ends of a cylinder. g: degrees of the weigh shaft from full ahead;
// sense: 1 when the shaft turns ahead. The place of the valve is counted by degrees turned
// from the top dead centre in the direction the shaft turns.
export function events(chest, g, sense, laps = null, middle = null, inside = INSIDE[CYL[CHEST[chest].of].type]) {
  const G = gearOf(chest), y = Array.from({length: N}, (_, i) => G.solve((sense * i / N) - G.turn / TAU, g).y), mid = middle ?? (Math.max(...y) + Math.min(...y)) / 2, k = inside ? 1 : -1, o = y.map(v => k * (v - mid)), at = (a, i) => a[((i % N) + N) % N];
  const s = laps ?? [o[0] - LEAD, -o[N / 2] - LEAD];
  const end = (v, lap, dead) => {
    const steam = i => at(v, i) - lap, out = i => -at(v, i), find = (fn, from, up) => { from = Math.round(from); for (let i = 0; i < N; i++) { const a = fn(from + i), b = fn(from + i + 1); if (up ? a <= 0 && b > 0 : a > 0 && b <= 0) return from + i + a / (a - b); } return NaN; };
    const peak = v.indexOf(Math.max(...v)), adm = find(steam, peak - N / 2, true), cut = find(steam, peak, false), rel = find(out, peak, true), com = find(out, rel + 4, false);
    const near = i => { let d = (i - dead) / N * 360; d -= 360 * Math.round(d / 360); return d; }, part = i => { const x = travelOf((i - 0) / N * TAU); return dead ? 1 - x : x; };
    return {lap, adm: near(adm), cut: part(cut), rel: part(rel), com: 1 - part(com), opens: Math.max(...v) - lap, at: {adm, cut, rel, com}};
  };
  return {G, mid, laps: s, travel: Math.max(...y) - Math.min(...y), top: end(o, s[0], 0), bottom: end(o.map(v => -v), s[1], N / 2)};
}
// The laps that serve this gear best: the lead set by the ahead gear, as the engineers set it.
export const setting = chest => { const a = events(chest, 0, 1); return {mid: a.mid, laps: a.laps}; };
const pct = v => `${(v * 100).toFixed(0)}%`, tell = e => ['top', 'bottom'].map(k => `${k} lap ${(e[k].lap * 1e3).toFixed(0)} mm, opens ${f1(-e[k].adm)} deg before the dead centre, cut-off ${pct(e[k].cut)}, release ${pct(e[k].rel)}, compression ${pct(e[k].com)}, port open ${(e[k].opens * 1e3).toFixed(0)} mm`).join('; ');
export const runs = e => ['top', 'bottom'].every(k => e[k].lap > .02 && e[k].adm < 0 && e[k].adm > -12 && e[k].cut > .3 && e[k].cut < .82 && e[k].rel > e[k].cut && e[k].rel > .7 && e[k].rel < .99 && e[k].opens > .02);
export function steam() {
  const out = [];
  CHEST.forEach((c, chest) => {
    const who = nameOf(c.of), S = setting(chest), G = gearOf(chest), a = events(chest, 0, 1), b = events(chest, G.over, -1, S.laps, S.mid), m = events(chest, G.over / 2, 1, S.laps, S.mid);
    out.push(item(runs(a), `${who}, ahead gear, shaft going ahead: runs`, `valve travel ${(a.travel * 1e3).toFixed(0)} mm; ${tell(a)}`), item(runs(b), `${who}, astern gear, shaft going astern: runs with the same laps`, tell(b)));
    // The proof must be able to fail: in ahead gear she must not run astern, nor the other way.
    const x = events(chest, 0, -1, S.laps, S.mid), z = events(chest, G.over, 1, S.laps, S.mid); out.push(item(!runs(x) && !runs(z) && x.top.adm > 0 | Math.abs(x.top.adm) > 30, `${who}: does not run against its gear`, `ahead gear with the shaft astern would open ${f1(Math.abs(x.top.adm))} deg off the dead centre`));
    out.push(item(m.top.opens < .045 && m.top.cut < .35, `${who}, middle gear: next to no steam`, `port opens ${(m.top.opens * 1e3).toFixed(0)} mm at the top, shut again at ${pct(m.top.cut)}`));
  });
  return out;
}

// ---------------------------------------------------------------- 5. power
// The Shipbuilder 1911: 215 lb at the boilers, about 9 lb absolute to the turbine, 15,000 IHP at 75 turns.
export const STEAM = {boiler: 215 + 14.7, drop: 4 /* Seaton & Rounthwaite 1894 p. 42: take 3 to 5 lb under the boilers */, back: 9, factor: [.55, .70] /* Bragg 1911: triple expansion, merchant, 210 lb */, record: [15000, 16000]};
const area = d => PI / 4 * d * d, HALF = i => area(CYL[i].bore), VOL = {HP: 0, IP: 0, LP: 0}; CYL.forEach((c, i) => { VOL[c.type] += HALF(i); });
const CLEAR = {HP: .17, IP: .13, LP: .09}; // Bragg: spaces at the ends, shares of the stroke volume
const meanCut = (type, g) => { const l = CHEST.map((c, i) => i).filter(i => CYL[CHEST[i].of].type === type).map(i => { const S = setting(i), e = events(i, g, 1, S.laps, S.mid); return (e.top.cut + e.bottom.cut) / 2; }); return l.reduce((a, b) => a + b) / l.length; };
// g: how far the links are drawn in, degrees of the weigh shaft from full ahead.
const known = new Map();
export function plant(g = 0) {
  if (known.has(g)) return known.get(g);
  const cut = {HP: meanCut('HP', g), IP: meanCut('IP', g), LP: meanCut('LP', g)}, p1 = STEAM.boiler - STEAM.drop, r1 = p1 * cut.HP * VOL.HP / (cut.IP * VOL.IP), r2 = r1 * cut.IP * VOL.IP / (cut.LP * VOL.LP), into = {HP: p1, IP: r1, LP: r2}, from = {HP: r1, IP: r2, LP: STEAM.back};
  const R = VOL.LP / (cut.HP * VOL.HP), whole = p1 * (1 + Math.log(R)) / R - STEAM.back, perLb = PSI * VOL.LP * 4 * THROW * FULL / 60 / HP, share = type => (into[type] * cut[type] * (1 - Math.log(cut[type])) - from[type]) * VOL[type] / VOL.LP;
  const parts = Object.fromEntries(['HP', 'IP', 'LP'].map(k => [k, share(k)])), sum = parts.HP + parts.IP + parts.LP, r = {g, cut, into, from, R, whole, perLb, ihp: F => F * whole * perLb, split: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, v / sum])), ideal: sum};
  known.set(g, r); return r;
}
// How far drawn in for a given power with a given factor.
export function notch(ihp, F) { let a = 0, b = gearOf(0).over * .45; if (plant(0).ihp(F) < ihp) return null; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; plant(m).ihp(F) > ihp ? a = m : b = m; } return (a + b) / 2; }
export const SEA = {ihp: 15000, factor: .62};
export function power() {
  const full = plant(0), F = SEA.factor, need = STEAM.record.map(v => v / full.perLb), out = [], g = notch(SEA.ihp, F), sea = g === null ? null : plant(g), say = p => ['HP', 'IP', 'LP'].map(k => `${k} ${pct(p.cut[k])}, ${p.into[k].toFixed(0)} to ${p.from[k].toFixed(0)} lb`).join('; ');
  out.push(item(true, 'what the record asks', `${STEAM.record.join(' to ')} IHP at ${FULL} turns is a mean pressure of ${need.map(f1).join(' to ')} lb on the two LP pistons`));
  out.push(item(full.ihp(STEAM.factor[0]) < STEAM.record[1] && full.ihp(STEAM.factor[1]) > STEAM.record[0], 'full gear gives the recorded power with a usual diagram factor', `cut-offs and pressures ${say(full)}; ${f1(full.R)} expansions; ${full.ihp(.55).toFixed(0)} IHP with .55, ${full.ihp(.70).toFixed(0)} with .70; the record needs ${STEAM.record.map(v => (v / full.ihp(1)).toFixed(2)).join(' to ')}`));
  if (sea) { const e = ['top', 'bottom'].map(k => CHEST.map((c, i) => { const S = setting(i); return events(i, g, 1, S.laps, S.mid); }).every(runs)); out.push(item(e.every(Boolean), `drawn in ${f1(g)} deg she still runs and gives ${SEA.ihp} IHP`, `with a factor of ${F}: ${say(sea)}; ${Object.entries(sea.split).map(([k, v]) => `${k} ${(v * SEA.ihp / (k === 'LP' ? 2 : 1)).toFixed(0)} IHP${k === 'LP' ? ' each' : ''}`).join(', ')}`)); }
  const cr = effort(g ?? 0); out.push(item(cr.min > 0, 'turning effort never fails through the turn', `from ${cr.min.toFixed(2)} to ${cr.max.toFixed(2)} of the mean of ${(cr.mean / 1e3).toFixed(0)} kNm; least at ${cr.minAt} deg, greatest at ${cr.maxAt} deg after the HP's top; work of the diagrams is positive going ahead`));
  return out;
}
// Pressure at each end of each cylinder for a turn, with the real events of the valve and
// the factor taken off the difference, and the torque that comes of it (no inertia).
export function effort(g = 0, sense = 1, F = SEA.factor) {
  const p = plant(sense > 0 ? g : 0), M = 720, T = new Float64Array(M), load = CYL.map(() => 0), work = CYL.map(() => 0);
  CHEST.forEach((c, chest) => {
    const cy = CYL[c.of], S = setting(chest), e = events(chest, sense > 0 ? g : gearOf(chest).over - g, sense, S.laps, S.mid), k = cy.type, cl = CLEAR[k], [pi, pb] = [p.into[k], p.from[k]], A = area(cy.bore);
    const press = (i, ev, dead) => { // i: steps of N from the top dead centre
      const rel = x => (((x - ev.at.adm) % N) + N) % N, V = x => { const v = travelOf(x / N * TAU); return (dead ? 1 - v : v) + cl; }, at = rel(i);
      if (at <= rel(ev.at.cut)) return pi; if (at <= rel(ev.at.rel)) return pi * V(ev.at.cut) / V(i); if (at <= rel(ev.at.com)) return pb; return Math.min(pi, pb * V(ev.at.com) / V(i));
    };
    for (let j = 0; j < M; j++) {
      const i = j / M * N, a = i / N * TAU, dz = (travelOf(a + 1e-4) - travelOf(a - 1e-4)) / 2e-4 * 2 * THROW, net = (press(i, e.top, 0) - press(i, e.bottom, N / 2)) * F * PSI * A; load[c.of] = Math.max(load[c.of], Math.abs(net) / F);
      const q = net * dz; work[c.of] += q * TAU / M; T[(((Math.round((a * sense - cy.turn) * sense / TAU * M)) % M) + M) % M] += q;
    }
  });
  const mean = T.reduce((a, b) => a + b) / M, min = Math.min(...T), max = Math.max(...T); return {mean, min: min / mean, max: max / mean, minAt: T.indexOf(min) / 2, maxAt: T.indexOf(max) / 2, load, work, most: max, T};
}

// ---------------------------------------------------------------- balance, Yarrow, Schlick and Tweedy
// Weights of the moving parts are not known. Which would balance the engine best, for the
// given places and angles, and how much would still be left? Force and couple, up and down.
export function balance() {
  const span = (CYL.at(-1).u - CYL[0].u) / 2, half = (CYL.at(-1).u + CYL[0].u) / 2;
  const best = (turn, n = 1) => {
    const A = [0, 1, 2, 3].map(r => CYL.map((c, i) => (r % 2 ? Math.sin : Math.cos)(n * turn[i]) * (r > 1 ? (c.u - half) / span : 1))), Q = CYL.map((_, i) => CYL.map((_, j) => A.reduce((s, r) => s + r[i] * r[j], 0)));
    // Two LPs alike, two inner ones alike would be usual; here each may differ, but none by nothing.
    let m = [1, 1, 1, 1]; for (let k = 0; k < 20000; k++) { m = m.map((v, i) => Math.max(.3, v - .05 * Q[i].reduce((s, q, j) => s + q * m[j], 0))); const t = m.reduce((a, b) => a + b) / 4; m = m.map(v => v / t); }
    const left = A.map(r => r.reduce((s, v, i) => s + v * m[i], 0)); return {m, force: Math.hypot(left[0], left[1]) / 4, couple: Math.hypot(left[2], left[3]) / 4};
  };
  const ours = CYL.map(c => c.turn), i = CYL.map((c, k) => k).filter(k => CYL[k].type === 'LP'), swap = [...ours]; [swap[i[0]], swap[i[1]]] = [ours[i[1]], ours[i[0]]];
  const second = m => { const n = 2, r = [0, 1].map(k => CYL.reduce((s, c, j) => s + m[j] * (k ? Math.sin : Math.cos)(n * c.turn), 0)); return Math.hypot(...r) / 4 * THROW / ROD; };
  const a = best(ours), b = best(ours.map(v => -v)), c = best(swap), d = best([0, PI, PI / 2, -PI / 2]), say = v => `force ${pct(v.force)}, couple ${pct(v.couple)} left`;
  return [item(a.force + a.couple < .08, 'our places and angles can balance', `${say(a)} of all moving weight, with weights in the proportion ${a.m.map((v, k) => `${nameOf(k)} ${v.toFixed(2)}`).join(', ')}; of the second order ${pct(second(a.m))} left`),
    item(Math.abs(a.force - b.force) + Math.abs(a.couple - b.couple) < 1e-6, 'the order turned round balances just as well', 'so balance cannot tell which way the shaft turns; that rests on Halpern'), item(c.force + c.couple > 2 * (a.force + a.couple), 'the two LPs changed about do not balance', say(c)), item(true, 'plain quarter turns, for comparison', say(d))];
}

// ---------------------------------------------------------------- turning and reversing gear
export function turning() {
  const out = [], G = E.turningGear(), w = E.WHEEL, l = G.links[0], R = w.teeth * w.module / 2, per = G.at(w.teeth).wheel / TAU, gap = w.stands - w.worm - w.module - (R + w.module);
  out.push(item(Math.abs(Math.abs(per) - 1) < 1e-9 && Math.abs(l.apart - l.right) < 1e-6, 'turning gear: worm and wheel fit', `${w.teeth} turns of the worm for one of the shaft, centres ${l.apart.toFixed(3)} m as they must be; wheel ${(2 * (R + w.module)).toFixed(2)} m over the teeth; at 60 turns a minute of the worm one turn of the engine takes ${f1(w.teeth / 60)} minutes`), item(gap > NEAR, 'turning gear: thrown out, the worm is clear of the wheel', mm(gap)));
  for (const side of SIDES) {
    const W = E.reverseWorks({side}), to = W.drives.main.to, L = W.links[0], [e, q] = L.pins, o = W.parts.weigh.at; let sl = 1e9, lo = 1e9, hi = -1e9, off = 0, all = 1e9;
    for (let k = 0; k <= 60; k++) { const v = W.at(to * k / 60), M = W.pose(v), P = through(M.weigh, e), Q = through(M.ram, q), a = [P[1] - o[1], P[2] - o[2]], b = [P[1] - Q[1], P[2] - Q[2]]; sl = Math.min(sl, Math.abs(a[0] * b[1] - a[1] * b[0]) / Math.hypot(...a) / Math.hypot(...b)); lo = Math.min(lo, v.ram); hi = Math.max(hi, v.ram); off = Math.max(off, Math.abs(dist(P, Q) - L.long)); }
    const arm = Math.hypot(e[1] - o[1], e[2] - o[2]); all = Math.asin(sl) / RAD;
    out.push(item(off < 1e-9 && all > 40, `${side}: reversing engine can throw the links the whole way`, `ram travels ${(hi - lo).toFixed(3)} m for ${f1(Math.abs(to))} deg on an arm of ${arm.toFixed(3)} m (chord ${(2 * arm * Math.sin(Math.abs(to) / 2 * RAD)).toFixed(3)}); rod and arm never nearer than ${all.toFixed(0)} deg to one line`));
    const V = E.valveWorks({side, chest: 0}); out.push(item(Math.abs(V.drives.reverse.to - to) < 1e-9 && Math.sign(along(V.pose(V.at(5, {drive: 'reverse'})).weigh, [0, 0, 1])[1]) === Math.sign(along(W.pose(W.at(5)).weigh, [0, 0, 1])[1]), `${side}: valve gear and reversing engine throw the weigh shaft alike`, `${f1(to)} deg`));
  }
  const t = thrown(1), a = t[2][0] - t[1][0], b = t[4][0] - t[3][0]; out.push(item(a >= 5 && a <= 20 && b >= 5 && b <= 20, 'time to throw the links over', `${a} s and ${b} s in the log of the night; Halpern gives 10 to 20 s to stop the engine and begin reversing`)); return out;
}

// ---------------------------------------------------------------- meshes
export async function meshes(side = 'port', form = 'plain') {
  const {Ship} = await import('../core.mjs'), {SETTINGS, loadProps} = await import('../props.mjs'); SETTINGS.mesh = true;
  const props = await loadProps(), s = new Ship(), out = [], broken = []; // what cannot be drawn just now
  const take = (name, u, w) => { let got; try { got = props.make(s, name, {with: {side, form, ...w}}); } catch (error) { got = {error}; } if (got.error) { broken.push(`${name} ${Object.values(w).join()}: ${got.error.message}`); return; } out.push({name, u, ...w, W: got.rec.works, pos: got.mesh.pos, idx: got.mesh.idx, leaf: got.mesh.leaf}); };
  CYL.forEach((c, cyl) => take('main-engine-crank', c.u, {cyl})); CHEST.forEach((c, chest) => take('main-engine-valve', c.u, {chest})); take('main-engine-shaft', 0, {}); take('main-engine-reverser', E.BROWN.u, {}); if (broken.length) console.error(`not drawn and not checked: ${broken.join('; ')}`); return {list: out, props, broken};
}
const partOf = (m, n) => { const k = n === 'frame' ? 0 : m.W.names.indexOf(n) + 1, r = []; for (let i = 0; i < m.idx.length; i += 3) if (m.leaf[m.idx[i]] === k) { const t = []; for (let j = 0; j < 3; j++) { const v = m.idx[i + j] * 3; t.push([m.pos[v], m.pos[v + 1], m.pos[v + 2]]); } r.push(t); } return r; };
// Where a plane across axis k cuts these triangles.
const cutAt = (tris, k, at) => { const r = []; for (const t of tris) for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3], da = a[k] - at, db = b[k] - at; if (da * db <= 0 && da !== db) { const q = da / (da - db); r.push(a.map((v, j) => v + (b[j] - v) * q)); } } return r; };
export async function mirrored() {
  const [a, b] = [await meshes('port'), await meshes('starboard')], out = [];
  a.list.forEach((m, i) => { const n = b.list[i], key = (p, h) => { const l = []; for (let v = 0; v < p.length; v += 3) l.push(`${Math.round(p[v] * 1e4)},${Math.round(h * p[v + 1] * 1e4) + 0},${Math.round(p[v + 2] * 1e4)}`); return new Set(l); }, x = key(m.pos, 1), y = key(n.pos, -1); let miss = 0; for (const k of x) if (!y.has(k)) miss++; const ok = miss <= x.size * .02 && Math.abs(x.size - y.size) <= x.size * .02; if (!ok) out.push(item(false, `${m.name} ${m.cyl ?? m.chest ?? ''}: starboard is not port in a mirror`, `${miss} of ${x.size} points have no fellow`)); });
  return out.length ? out : [item(true, 'the drawn machines of both sides are one another in a mirror', `${a.list.length} machines, point by point`)];
}

// ---------------------------------------------------------------- 2. strength and bearing pressure
// Limits: Seaton & Rounthwaite 1894, table XL and rules 61, 67, 72; Bragg 1911, table VII.
export async function strength(given) {
  const {list} = given ?? await meshes(), out = [], g = notch(SEA.ihp, SEA.factor) ?? 0, load = effort(0).load, sh = list.find(m => m.name === 'main-engine-shaft'), lb = v => (v / LB).toFixed(0), psi = v => v / PSI;
  const crank = list.filter(m => m.name === 'main-engine-crank'), most = Math.max(...load); void g;
  const shaft = partOf(sh, 'shaft'), journal = Math.min(...CYL.flatMap(c => [-1, 1].map(q => Math.max(...cutAt(shaft, 0, c.u + q * (c.type === 'LP' ? 1.29 : 1.44) + .013).map(p => Math.hypot(p[1], p[2])))))), T = Math.max(effort(0).most, effort(0, -1).most), k = 9 / 27; // hole of 9 in in a shaft of 27, The Shipbuilder
  crank.forEach((m, i) => {
    const P = load[i], who = nameOf(i), pin = E.crank(CYL[i].turn), ps = partOf(m, 'shaft'), hd = partOf(m, 'head'), rd = partOf(m, 'rod'), zc = E.crossAt(CYL[i].turn)[2], cross = m.W.links[0].pins[1];
    const r = Math.max(0, ...cutAt(ps, 0, .013).map(p => Math.hypot(p[1] - m.W.links[0].pins[0][1], p[2] - pin[2]))); let from = 0; while (from < 1 && cutAt(ps, 0, from + .0131).every(p => Math.hypot(p[1] - m.W.links[0].pins[0][1], p[2] - pin[2]) < r + .02)) from += .01;
    const long = 2 * from, pc = psi(P / (2 * r * long)); out.push(item(pc > 0 && pc < 500, `${who}: crank pin`, `${(2 * r / INCH).toFixed(1)} in through, ${(long / INCH).toFixed(1)} in long between the webs, ${lb(P)} lb of steam: ${pc.toFixed(0)} lb a sq in (400 to 500 allowed)`));
    const pr = Math.max(0, ...cutAt(hd, 2, zc + 2.2).map(p => Math.hypot(p[0], p[1]))), sr = psi(P / area(2 * pr)), slender = (PISTON + .3) / (pr / 2), euler = PI ** 2 * 2.06e11 * PI / 4 * pr ** 4 / (PISTON ** 2) / P; out.push(item(sr < 7700 && euler > 8, `${who}: piston rod`, `${(2 * pr / INCH).toFixed(1)} in: ${sr.toFixed(0)} lb a sq in (7,700 allowed for steel); would buckle at ${euler.toFixed(0)} times the load, slenderness ${slender.toFixed(0)}`));
    // Slippers: the parts of the crosshead that stand furthest out, as large as they are drawn.
    const all = hd.flat(), wide = Math.max(...all.filter(p => p[2] < zc + 1).map(p => Math.abs(p[1]))), face = hd.filter(t => t.every(p => p[1] > wide - .004 && p[2] < zc + 1)), A = face.reduce((s, t) => { const [a, b, c] = t; return s + Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])) / 2; }, 0) || face.length, z = face.flat().map(p => p[2] - zc), side = P * THROW / Math.sqrt(ROD ** 2 - THROW ** 2), pf = psi(side / A);
    out.push(item(pf < 80, `${who}: slipper`, `${A.toFixed(2)} sq m of face, ${lb(side)} lb sideways: ${pf.toFixed(0)} lb a sq in (60 to 80 allowed)`));
    out.push(item(wide <= .595 && wide > .590, `${who}: slipper lies on its slide`, `face at w ${wide.toFixed(4)}, slide at .595`));
    const low = zc0(-1) + Math.min(...z), high = zc0(1) + Math.max(...z); out.push(item(low > SLIDE[0] && high < SLIDE[1], `${who}: slipper stays on the slide`, `z ${low.toFixed(3)} to ${high.toFixed(3)} on a slide of ${SLIDE.join(' to ')}: ${mm(low - SLIDE[0])} and ${mm(SLIDE[1] - high)} to spare`));
    // Pin of the crosshead: it bears where both pin and rod are cut by a plane across it.
    const round = (l, u) => cutAt(l, 0, u).map(p => Math.hypot(p[1] - cross[1], p[2] - cross[2])).filter(v => v < .245), eye = []; for (let u = .0051; u < .8; u += .01) { const a = round(hd, u), b = round(rd, u); if (a.length && b.length) eye.push(Math.max(...a)); }
    const rp = eye.length ? Math.min(...eye) : 0, lp = 2 * .01 * eye.length, pp = psi(P / (2 * rp * lp)); out.push(item(pp < 1200, `${who}: pins of the crosshead`, `${(2 * rp / INCH).toFixed(1)} in through, ${(lp / INCH).toFixed(1)} in of bearing in all: ${pp.toFixed(0)} lb a sq in (1,000 to 1,200 allowed)`));
  });
  const L = .71, pj = psi(most / 2 / (2 * journal * L)), M = most * 2 * 1.44 / 8, Te = M + Math.hypot(M, T), fs = psi(16 * Te / (PI * (2 * journal) ** 3 * (1 - k ** 4)) / 2);
  out.push(item(pj < 400, 'main bearings', `${(2 * journal / INCH).toFixed(1)} in through, ${(L / INCH).toFixed(0)} in long: ${pj.toFixed(0)} lb a sq in (300 to 400 allowed)`), item(fs < 4000, 'crankshaft', `greatest turning moment ${(T / 1e3).toFixed(0)} kNm with ${(M / 1e3).toFixed(0)} kNm of bending: shear ${fs.toFixed(0)} lb a sq in (8,000 allowed for steel in tension, half of it taken for shear)`)); return out;
}
const SLIDE = [6.51, 9.31], zc0 = q => ZS + ROD + q * THROW;

// ---------------------------------------------------------------- 3. clearance
// All metal of the engine room as triangles in the frame of one engine, and all that moves as
// stiff bodies. Between two sampled angles no point of a body goes further than the corners
// of its box do; the next angle is chosen so that this cannot use up the distance found.
export async function fixedMetal(side = 'port', form = 'plain') {
  const {Ship} = await import('../core.mjs'), {loadProps} = await import('../props.mjs'), {lampKinds} = await import('../rooms/machinery-kit.mjs'), {engines} = await import('../rooms/machinery-engines.mjs'), {pumpKinds} = await import('../rooms/machinery-turbine.mjs');
  const props = await loadProps(), s = new Ship(); s.kinds = new Ship(); s.props = props; s.part({id: 'machinery', name: 'Machinery', parent: 'ship', region: 'machinery', material: 'machPlate', evidence: 'x', status: 'inferred'}); lampKinds(s); pumpKinds(s); engines(s);
  const F = E.frame(E.hand(side)), by = new Map(), add = (id, a) => { const v = []; for (let k = 0; k < 9; k += 3) { const x = a[k] - F.o[0], y = a[k + 1] - F.o[1], z = a[k + 2] - F.o[2]; v.push(F.X[0] * x + F.X[1] * y + F.X[2] * z, F.Y[0] * x + F.Y[1] * y + F.Y[2] * z, F.Z[0] * x + F.Z[1] * y + F.Z[2] * z); }
    if (Math.max(v[0], v[3], v[6]) < -11 || Math.min(v[0], v[3], v[6]) > 11 || Math.max(v[1], v[4], v[7]) < -4.5 || Math.min(v[1], v[4], v[7]) > 3.5 || Math.min(v[2], v[5], v[8]) > 14) return; (by.get(id) ?? by.set(id, []).get(id)).push(...v); };
  const tri = (S, i, m) => [0, 1, 2].flatMap(k => { const v = S.idx[i + k] * 3; return m([S.pos[v], S.pos[v + 1], S.pos[v + 2]]); });
  for (let i = 0; i < s.idx.length; i += 3) add(s.parts[s.vpart[s.idx[i]]].id, tri(s, i, p => p));
  let left = 0; for (const q of s.placed) {
    if (/main-engine-(crank|valve|shaft|reverser)|main-shafting/.test(q.kind) || /form=(far|mid)/.test(q.kind)) continue; const k = s.kinds.byId.get(`kind/${(form === 'near' && props.made.get(q.kind)?.rec?.forms?.near?.kind) || q.kind}`) ?? s.kinds.byId.get(q.kind); if (!k) { left++; continue; } const c = Math.cos(q.turn ?? 0), n = Math.sin(q.turn ?? 0), z = q.scale ?? 1, sc = Array.isArray(z) ? z : [z, z, z];
    for (let i = k.from; i < k.to; i += 3) add(`${q.kind} at ${q.p.map(v => v.toFixed(2)).join(' ')}`, tri(s.kinds, i, ([x, y, h]) => { x *= sc[0]; y *= sc[1]; h *= sc[2]; return [q.p[0] + c * x - n * y, q.p[1] + n * x + c * y, q.p[2] + h]; }));
  }
  if (left) console.error(`${left} placed things have no drawing here and were not checked`);
  return by;
}
// What moves as one piece.
export async function bodies(given) {
  const {list} = given ?? await meshes(), out = new Map();
  for (const m of list) for (const n of m.W.names) {
    const i = m.cyl ?? m.chest, crank = m.name === 'main-engine-crank', valve = m.name === 'main-engine-valve', id = n === 'shaft' ? `crankshaft${crank ? `, crank of ${nameOf(i)}` : valve ? `, eccentrics of ${nameOf(CHEST[i].of)}` : ''}` : n === 'weigh' ? `weigh shaft${valve ? `, arms of ${nameOf(CHEST[i].of)}` : ''}` : crank ? `${n} of ${nameOf(i)}` : valve ? `${n} of the gear of ${nameOf(CHEST[i].of)}` : `${n} of the reversing engine`;
    const b = out.get(id) ?? out.set(id, {id, part: n, kind: n === 'shaft' ? 'shaft' : n === 'weigh' ? 'weigh' : crank ? 'crank' : valve ? 'valve' : 'reverser', i: i ?? null, u: m.u, tris: []}).get(id); for (const t of partOf(m, n)) for (const p of t) b.tris.push(p[0] + m.u, p[1], p[2] + ZS);
  }
  // The long shaft in lengths, between the cylinders, so that several can work on it at once.
  const whole = out.get('crankshaft'); if (whole) { out.delete('crankshaft'); const ends = [-9.4, ...CYL.map(c => c.u), 99], t = whole.tris; for (let i = 0; i < t.length; i += 9) { const u = (t[i] + t[i + 3] + t[i + 6]) / 3, k = ends.findIndex(e => u < e), id = `crankshaft, ${k ? `length ${k}` : 'turning wheel'}`; (out.get(id) ?? out.set(id, {...whole, id, tris: []}).get(id)).tris.push(...t.slice(i, i + 9)); } }
  return [...out.values()].filter(b => b.tris.length);
}
// Where a body stands: a placement in the frame of the engine. g: 0 ahead, 1 astern.
function placer(b) {
  const lift = (m, u) => { const o = [u, 0, ZS], c = along(m, o); return {...m, o: [m.o[0] + o[0] - c[0], m.o[1] + o[1] - c[1], m.o[2] + o[2] - c[2]]}; }, W = b.kind === 'shaft' ? E.shaftWorks({side: 'port'}) : b.kind === 'crank' ? E.crankWorks({side: 'port', cyl: b.i}) : b.kind === 'valve' ? E.valveWorks({side: 'port', chest: b.i}) : E.reverseWorks({side: 'port'});
  if (b.kind === 'weigh' || b.kind === 'reverser') return (t, g) => lift(W.place(W.at(W.drives.main.to * g), b.part), b.u); if (b.kind !== 'valve') return t => lift(W.place(W.at(t, {time: 0}), b.part), b.u);
  const starts = new Map(); return (t, g) => { if (!starts.has(g)) starts.set(g, W.at(W.drives.reverse.to * g, {drive: 'reverse'})); return lift(W.place(W.at(t, {start: starts.get(g), time: 0}), b.part), b.u); };
}
// Where two things are joined, their nearness there is no fault: [who, whom, place, reach along
// the shaft, radius, why]. `place` is a line along the shaft or up, in the pose of the moment.
function joints(at) {
  const J = [], line = (a, b, f, why) => J.push({a, b, f, why}), SHAFT = /^crankshaft/, WEIGH = /^weigh shaft/, axis = (get, r, l = 9) => (p, s) => { const o = get(s); return Math.abs(p[0] - o[0]) < l && Math.hypot(p[1] - o[1], p[2] - o[2]) < r; }, upright = (u, w, r, lo = -99, hi = 99) => p => p[2] > lo && p[2] < hi && Math.hypot(p[0] - u, Math.abs(p[1]) - w) < r;
  const pins = (W, u, part, p) => s => { const m = at(part, s), q = [u, p[1], p[2] + ZS]; return through(m, q); };
  line(SHAFT, /fixed/, p => Math.hypot(p[1], p[2] - ZS) < .352, 'journals in the main bearings');
  line(WEIGH, /fixed/, axis(() => [0, E.GEAR.weigh[0], E.GEAR.weigh[1] + ZS], .19, 99), 'weigh shaft in its bearings');
  CYL.forEach((c, i) => {
    const W = E.crankWorks({side: 'port', cyl: i}), [p, q] = W.links[0].pins, n = nameOf(i);
    line(SHAFT, `rod of ${n}`, axis(pins(W, c.u, 'crankshaft', p), .52, .5), 'big end on its pin'); line(`head of ${n}`, `rod of ${n}`, axis(pins(W, c.u, `head of ${n}`, q), .33, .7), 'crosshead pin in the fork');
    line(`head of ${n}`, /fixed.*column/, p => Math.abs(p[1]) > .5, 'slippers on their slides'); line(`head of ${n}`, /fixed.*cylinder/, p => Math.hypot(p[0] - c.u, p[1]) < .17 || p[2] > 9.95 && Math.hypot(p[0] - c.u, p[1]) < c.bore / 2 + .06, 'piston rod in its stuffing box, piston in its cylinder');
  });
  CHEST.forEach((c, i) => {
    const W = E.valveWorks({side: 'port', chest: i}), n = `of the gear of ${nameOf(c.of)}`, by = W.parts.link.by, own = k => new RegExp(`^${k} ${n}$`), sp = c.n === 2 ? 1 : 0;
    line(SHAFT, own('rod-ahead'), axis(pins(W, c.u, 'crankshaft', by[0].a), .62, .5), 'eccentric in its strap'); line(SHAFT, own('rod-astern'), axis(pins(W, c.u, 'crankshaft', by[1].a), .62, .5), 'eccentric in its strap');
    line(own('link'), own('rod-ahead'), axis(pins(W, c.u, `link ${n}`, by[0].b), .2), 'pin in its eye'); line(own('link'), own('rod-astern'), axis(pins(W, c.u, `link ${n}`, by[1].b), .2), 'pin in its eye'); line(own('link'), own('drag'), axis(pins(W, c.u, `link ${n}`, by[2].b), .2), 'pin in its eye');
    line(WEIGH, own('drag'), axis(pins(W, c.u, 'weigh shaft', by[2].a), .2), 'pin in its eye'); for (const [a, b] of [['link', 'die'], ['spindle', 'die']]) line(own(a), own(b), () => true, 'block in its link');
    line(own('link'), own('spindle'), axis(pins(W, c.u, `spindle ${n}`, W.links[0].pins[1]), .2), 'eye of the spindle in the link');
    line(own('spindle'), /fixed.*(cylinder|valves|main-engine-valve)/, p => Math.abs(p[0] - c.u) < .16 && Math.abs(Math.abs(p[1]) - (sp ? .62 : 0)) < .30 && p[2] > 8.9 || Math.hypot(p[0] - c.u, p[1]) < .16, 'spindle in guide and stuffing box');
  });
  const R = E.reverseWorks({side: 'port'}), [e, q] = R.links[0].pins; line(WEIGH, /^rod of the reversing/, axis(pins(R, E.BROWN.u, 'weigh shaft', e), .22), 'pin in its fork'); line(/^ram of/, /^rod of the reversing/, axis(pins(R, E.BROWN.u, 'ram of the reversing engine', q), .22), 'pin in its fork'); line(/^ram of/, /fixed.*(valves|reverser)/, p => Math.hypot(p[0] - E.BROWN.u, p[1] - q[1]) < .22, 'ram in its cylinder');
  const cross = pins(R, E.BROWN.u, 'ram of the reversing engine', q); line(/^ram of/, /fixed.*reverser/, (p, s) => { const o = cross(s); return Math.abs(p[0] - o[0]) < .35 && Math.abs(Math.abs(p[1] - o[1]) - .266) < .02 && Math.abs(p[2] - o[2]) < .35; }, 'slippers of its crosshead on their slides'); return J;
}

// --- distance between two heaps of triangles, by trees of boxes -------------------------
class Tree {
  constructor(tris) {
    this.src = tris; this.n = tris.length / 9; const n = this.n, c = new Float64Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[i * 3 + k] = (tris[i * 9 + k] + tris[i * 9 + 3 + k] + tris[i * 9 + 6 + k]) / 3;
    this.order = Uint32Array.from({length: n}, (_, i) => i); this.node = []; // [from, to, left, right]
    const make = (a, b) => { const id = this.node.length; this.node.push([a, b, 0, 0]); if (b - a > 4) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = a; i < b; i++) for (let k = 0; k < 3; k++) { const v = c[this.order[i] * 3 + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } const d = hi.map((v, k) => v - lo[k]), k = d.indexOf(Math.max(...d)), m = (a + b) >> 1; this.order.subarray(a, b).sort((x, y) => c[x * 3 + k] - c[y * 3 + k]); this.node[id][2] = make(a, m); this.node[id][3] = make(m, b); } return id; };
    make(0, n); this.at = new Float64Array(n * 9); this.box = new Float64Array(this.node.length * 6); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < tris.length; i++) { const k = i % 3; if (tris[i] < lo[k]) lo[k] = tris[i]; if (tris[i] > hi[k]) hi[k] = tris[i]; } this.corners = Array.from({length: 8}, (_, i) => [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]]); this.pose({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, 0, 0]});
  }
  pose(m) {
    const {X, Y, Z, o} = m, s = this.src, a = this.at; for (let i = 0; i < s.length; i += 3) { const x = s[i], y = s[i + 1], z = s[i + 2]; a[i] = o[0] + X[0] * x + Y[0] * y + Z[0] * z; a[i + 1] = o[1] + X[1] * x + Y[1] * y + Z[1] * z; a[i + 2] = o[2] + X[2] * x + Y[2] * y + Z[2] * z; }
    const B = this.box; for (let id = this.node.length - 1; id >= 0; id--) { const [f, t, l, r] = this.node[id], b = id * 6; if (l) for (let k = 0; k < 3; k++) { B[b + k] = Math.min(B[l * 6 + k], B[r * 6 + k]); B[b + 3 + k] = Math.max(B[l * 6 + 3 + k], B[r * 6 + 3 + k]); } else { for (let k = 0; k < 3; k++) { B[b + k] = 1e9; B[b + 3 + k] = -1e9; } for (let i = f; i < t; i++) { const q = this.order[i] * 9; for (let j = 0; j < 9; j++) { const k = j % 3, v = a[q + j]; if (v < B[b + k]) B[b + k] = v; if (v > B[b + 3 + k]) B[b + 3 + k] = v; } } } }
  }
}
const gap2 = (A, a, B, b) => { let s = 0; for (let k = 0; k < 3; k++) { const d = Math.max(A[a + k] - B[b + 3 + k], B[b + k] - A[a + 3 + k], 0); s += d * d; } return s; };
const hit = {d: 0, p: [0, 0, 0]};
function pointTri(px, py, pz, t, o) { // nearest place on the triangle (Ericson)
  const ax = t[o], ay = t[o + 1], az = t[o + 2], abx = t[o + 3] - ax, aby = t[o + 4] - ay, abz = t[o + 5] - az, acx = t[o + 6] - ax, acy = t[o + 7] - ay, acz = t[o + 8] - az, apx = px - ax, apy = py - ay, apz = pz - az, d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let v = 0, w = 0;
  if (!(d1 <= 0 && d2 <= 0)) { const bpx = apx - abx, bpy = apy - aby, bpz = apz - abz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) v = 1; else { const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) v = d1 / (d1 - d3 || 1); else { const cpx = apx - acx, cpy = apy - acy, cpz = apz - acz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz; if (d6 >= 0 && d5 <= d6) w = 1; else { const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) w = d2 / (d2 - d6 || 1); else { const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + d5 - d6 || 1); v = 1 - w; } else { const n = 1 / (va + vb + vc || 1); v = vb * n; w = vc * n; } } } } } }
  const x = ax + abx * v + acx * w - px, y = ay + aby * v + acy * w - py, z = az + abz * v + acz * w - pz; return x * x + y * y + z * z;
}
function edgeEdge(A, a, a2, B, b, b2) {
  const px = A[a], py = A[a + 1], pz = A[a + 2], d1x = A[a2] - px, d1y = A[a2 + 1] - py, d1z = A[a2 + 2] - pz, qx = B[b], qy = B[b + 1], qz = B[b + 2], d2x = B[b2] - qx, d2y = B[b2 + 1] - qy, d2z = B[b2 + 2] - qz, rx = px - qx, ry = py - qy, rz = pz - qz, aa = d1x * d1x + d1y * d1y + d1z * d1z || 1e-30, e = d2x * d2x + d2y * d2y + d2z * d2z || 1e-30, f = d2x * rx + d2y * ry + d2z * rz, c = d1x * rx + d1y * ry + d1z * rz, bb = d1x * d2x + d1y * d2y + d1z * d2z, den = aa * e - bb * bb; let s = den > 1e-18 ? Math.min(1, Math.max(0, (bb * f - c * e) / den)) : 0, t = (bb * s + f) / e; if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / aa)); } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (bb - c) / aa)); }
  const x = rx + d1x * s - d2x * t, y = ry + d1y * s - d2y * t, z = rz + d1z * s - d2z * t, r = x * x + y * y + z * z; if (r < hit.d) { hit.d = r; hit.p = [px + d1x * s, py + d1y * s, pz + d1z * s]; }
}
function pierces(A, a, a2, B, b) { // does an edge go through the triangle?
  const px = A[a], py = A[a + 1], pz = A[a + 2], dx = A[a2] - px, dy = A[a2 + 1] - py, dz = A[a2 + 2] - pz, e1x = B[b + 3] - B[b], e1y = B[b + 4] - B[b + 1], e1z = B[b + 5] - B[b + 2], e2x = B[b + 6] - B[b], e2y = B[b + 7] - B[b + 1], e2z = B[b + 8] - B[b + 2], hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, k = e1x * hx + e1y * hy + e1z * hz; if (Math.abs(k) < 1e-14) return;
  const sx = px - B[b], sy = py - B[b + 1], sz = pz - B[b + 2], u = (sx * hx + sy * hy + sz * hz) / k; if (u < 0 || u > 1) return; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) / k; if (v < 0 || u + v > 1) return; const t = (e2x * qx + e2y * qy + e2z * qz) / k; if (t >= 0 && t <= 1) { hit.d = 0; hit.p = [px + dx * t, py + dy * t, pz + dz * t]; }
}
function boxes(A, a, B, b) { // the least two triangles can be apart, squared, by the boxes round them
  let s = 0; for (let k = 0; k < 3; k++) { const p = A[a + k], q = A[a + 3 + k], r = A[a + 6 + k], x = B[b + k], y = B[b + 3 + k], z = B[b + 6 + k], lo = p < q ? p < r ? p : r : q < r ? q : r, hi = p > q ? p > r ? p : r : q > r ? q : r, lo2 = x < y ? x < z ? x : z : y < z ? y : z, hi2 = x > y ? x > z ? x : z : y > z ? y : z, d = lo > hi2 ? lo - hi2 : lo2 > hi ? lo2 - hi : 0; s += d * d; } return s;
}
function triTri(A, a, B, b, meet) { // sets hit.d (squared) and hit.p (on or near A); meet: their boxes do, so they may cross
  hit.d = 1e18; for (let i = 0; i < 3; i++) { const p = a + i * 3, d = pointTri(A[p], A[p + 1], A[p + 2], B, b); if (d < hit.d) { hit.d = d; hit.p = [A[p], A[p + 1], A[p + 2]]; } const q = b + i * 3, e = pointTri(B[q], B[q + 1], B[q + 2], A, a); if (e < hit.d) { hit.d = e; hit.p = [B[q], B[q + 1], B[q + 2]]; } }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) edgeEdge(A, a + i * 3, a + (i + 1) % 3 * 3, B, b + j * 3, b + (j + 1) % 3 * 3); if (meet) for (let i = 0; i < 3 && hit.d; i++) { pierces(A, a + i * 3, a + (i + 1) % 3 * 3, B, b); pierces(B, b + i * 3, b + (i + 1) % 3 * 3, A, a); }
}
// Least distance under `cap`; pairs whose nearest place `skip` allows do not count. What could
// be nearer by less than a tenth is not looked for, so `sure` is what the distance is at least.
function nearest(S, T, cap, skip) {
  let best = cap * cap, place = null; const A = S.box, B = T.box, stack = [[0, 0]], corner = skip && ((i) => { for (let k = 0; k < 8; k++) if (!skip([A[i * 6 + (k & 1 ? 3 : 0)], A[i * 6 + (k & 2 ? 4 : 1)], A[i * 6 + (k & 4 ? 5 : 2)]])) return false; return true; }), inside = new Map(), within = i => { if (!corner) return false; if (!inside.has(i)) inside.set(i, corner(i)); return inside.get(i); };
  while (stack.length) {
    const [i, j] = stack.pop(); if (gap2(A, i * 6, B, j * 6) >= (place && best > 4e-4 ? best * .81 : best) || within(i)) continue; const a = S.node[i], b = T.node[j];
    if (!a[2] && !b[2]) { for (let x = a[0]; x < a[1]; x++) for (let y = b[0]; y < b[1]; y++) { const p = S.order[x] * 9, q = T.order[y] * 9, g = boxes(S.at, p, T.at, q); if (g >= best) continue; triTri(S.at, p, T.at, q, g === 0); if (hit.d < best && !(skip && skip(hit.p))) { best = hit.d; place = hit.p; if (best === 0) return {d: 0, p: place}; } } continue; }
    if (!b[2] || a[2] && a[1] - a[0] >= b[1] - b[0]) { const l = a[2], r = a[3]; if (gap2(A, l * 6, B, j * 6) < gap2(A, r * 6, B, j * 6)) stack.push([r, j], [l, j]); else stack.push([l, j], [r, j]); } else { const l = b[2], r = b[3]; if (gap2(A, i * 6, B, l * 6) < gap2(A, i * 6, B, r * 6)) stack.push([i, r], [i, l]); else stack.push([i, l], [i, r]); }
  }
  const d = Math.sqrt(best); return {d, sure: place && d > .02 ? Math.max(.018, d * .9) : d, p: place};
}
const CAP = .16, FINE = .25 / 360;
// One body through one sweep against everything given. what: 'turn' at a gear g, or 'throw' at a crank t.
function sweep(me, others, fixed, J, places, {what, hold}) {
  const pos = x => what === 'turn' ? [x, hold] : [hold, x], end = 1, fine = what === 'turn' ? FINE : 1 / 200, found = [], P = b => (x => places.get(b)(...pos(x)));
  const still = b => what === 'turn' ? b.kind === 'weigh' || b.kind === 'reverser' : b.kind === 'shaft' || b.kind === 'crank', held = new Map(), cache = new Map(), pose = (b, x) => { const c = cache.get(b.id); if (c?.x === x) return c.m; const m = P(b)(x); b.tree.pose(m); cache.set(b.id, {x, m}); return m; };
  // How far a body has gone since the beginning of the sweep, by 360 steps: the furthest corner of its box.
  const ways = new Map(), way = b => { if (ways.has(b)) return ways.get(b); const n = 360, l = new Float64Array(n + 1); if (!still(b)) { let m = P(b)(0); for (let i = 1; i <= n; i++) { const o = P(b)(i / n); let d = 0; for (const c of b.tree.corners) d = Math.max(d, dist(through(m, c), through(o, c))); l[i] = l[i - 1] + d * 1.01; m = o; } } ways.set(b, l); return l; };
  const gone = (b, x) => { const l = way(b), i = Math.min(359, Math.floor(x * 360)); return l[i] + (l[i + 1] - l[i]) * (x * 360 - i); };
  // Box that the whole sweep stays in, a little generous.
  const span = b => { if (b.spans?.has(what + hold)) return b.spans.get(what + hold); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let k = 0; k <= 36; k++) { b.tree.pose(P(b)(k / 36)); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], b.tree.box[i] - .1); hi[i] = Math.max(hi[i], b.tree.box[i + 3] + .1); } } (b.spans ??= new Map()).set(what + hold, [lo, hi]); cache.delete(b.id); return [lo, hi]; };
  const mine = span(me), apart = ([lo, hi], [a, b]) => [0, 1, 2].some(k => lo[k] > b[k] + .05 || a[k] > hi[k] + .05), list = [];
  for (const o of others) if (!(still(me) && still(o)) && !apart(mine, span(o))) list.push({o, name: o.id, x: 0}); if (!still(me)) for (const o of fixed) if (!apart(mine, [o.tree.box.slice(0, 3), o.tree.box.slice(3, 6)])) list.push({o, name: `fixed ${o.id}`, x: 0, fixed: true});
  const m = (r, s) => r instanceof RegExp ? r.test(s) : r === s; for (const q of list) { q.J = J.filter(j => m(j.a, me.id) && m(j.b, q.name) || m(j.b, me.id) && m(j.a, q.name)); q.best = {d: CAP}; }
  while (true) {
    const x = Math.min(2, ...list.map(q => q.x)); if (x > end || x === end && what === 'turn') break; pose(me, x); // a turn ends where it began, a throw does not
    for (const q of list) if (q.x === x) {
      if (!q.fixed) pose(q.o, x); const state = {x, at: b => { const h = held.get(b); if (h?.x === x) return h.m; const m = P(b)(x); held.set(b, {x, m}); return m; }}, skip = q.J.length ? p => q.J.some(j => j.f(p, state)) : null, r = nearest(me.tree, q.o.tree, CAP, skip); if (r.d < q.best.d) q.best = {...r, x};
      // Too near already: look on by coarser steps for the worst place, and no more once they touch.
      if (q.best.d < NEAR) { q.x = q.best.d < 1e-4 || x === end ? 2 : Math.min(end, x + 16 * fine); continue; } if (x === end) { q.x = 2; continue; }
      // As far on as the distance over 10 mm lasts, whatever the two do between.
      const both = v => gone(me, v) + (q.fixed ? 0 : gone(q.o, v)), least = q.J.length && !q.fixed ? 4 * fine : fine, most = both(x) + Math.max(0, r.sure - NEAR); let k = Math.floor(x / least + 1e-9) + 1; while ((k + 1) * least < 1 && both((k + 1) * least) <= most) k++; q.x = Math.min(end, k * least);
    }
  }
  for (const q of list) if (q.best.p) found.push({a: me.id, b: q.name, d: q.best.d, p: q.best.p, x: q.best.x, what, hold}); return found;
}
const JOBS = bs => [...bs.flatMap((b, i) => b.kind === 'shaft' || b.kind === 'crank' ? [{i, what: 'turn', hold: 0}, ...[.5, 1].map(hold => ({i, what: 'turn', hold, gear: true}))] : b.kind === 'valve' ? [0, .5, 1].map(hold => ({i, what: 'turn', hold})) : []), ...bs.flatMap((b, i) => b.kind === 'shaft' || b.kind === 'crank' ? [] : Array.from({length: 8}, (_, k) => ({i, what: 'throw', hold: k / 8})))];
if (!isMainThread && workerData?.engineCheck) {
  const {bs, fixed} = workerData.engineCheck; for (const b of [...bs, ...fixed]) b.tree = new Tree(new Float64Array(b.shared)); const places = new Map(bs.map(b => [b, placer(b)])), byId = new Map(bs.map(b => [b.id, b])), J = joints((id, s) => s.at(id === 'crankshaft' ? bs.find(b => b.kind === 'shaft') : id === 'weigh shaft' ? bs.find(b => b.kind === 'weigh') : byId.get(id)));
  parentPort.on('message', job => { if (!job) { parentPort.close(); return; } const me = bs[job.i], later = bs.filter((b, k) => k > job.i && !(b.kind === me.kind && (b.kind === 'shaft' || b.kind === 'weigh')) && (!job.gear || b.kind === 'valve')); const t = Date.now(), found = sweep(me, later, job.gear ? [] : fixed, J, places, job); parentPort.postMessage({found, secs: (Date.now() - t) / 1e3, name: `${me.id}, ${job.what} at ${job.hold}`}); });
}
export async function clearance(side = 'port', {workers = Math.max(2, Math.min(12, availableParallelism() - 3)), log = false, form = 'plain'} = {}) {
  const t0 = Date.now(), made = await meshes('port', form), bs = await bodies(made), metal = await fixedMetal(side, form); for (const m of made.list) { const t = partOf(m, 'frame').flatMap(t => t.flatMap(p => [p[0] + m.u, p[1], p[2] + ZS])); if (t.length) metal.set(`stand of ${m.name} ${m.cyl ?? m.chest ?? ''}`, t); }
  const share = a => { const s = new SharedArrayBuffer(a.length * 8); new Float64Array(s).set(a); return s; };
  const data = {bs: bs.map(({tris, ...b}) => ({...b, shared: share(tris)})), fixed: [...metal].map(([id, t]) => ({id, shared: share(t)}))}, jobs = JOBS(bs).sort((a, b) => bs[b.i].tris.length - bs[a.i].tris.length), all = jobs.length, found = [];
  if (log) console.error(`${bs.length} moving bodies, ${bs.reduce((s, b) => s + b.tris.length / 9, 0)} triangles; ${metal.size} fixed parts, ${[...metal.values()].reduce((s, t) => s + t.length / 9, 0)} triangles; ${all} sweeps; ${((Date.now() - t0) / 1e3).toFixed(1)} s to read them`);
  await Promise.all(Array.from({length: workers}, () => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), {workerData: {engineCheck: data}}), next = () => w.postMessage(jobs.shift() ?? null); w.on('message', r => { found.push(...r.found); if (log && r.secs > 8) console.error(`${r.secs.toFixed(0)} s for ${r.name}`); next(); }); w.on('error', no); w.on('exit', ok); next(); })));
  // One line for each pair: where it comes nearest.
  const best = new Map(); for (const f of found) { const k = `${f.a}|${f.b}`; if (!best.has(k) || best.get(k).d > f.d) best.set(k, f); }
  return {pairs: [...best.values()].sort((a, b) => a.d - b.d), sweeps: all, secs: (Date.now() - t0) / 1e3};
}
export const tooNear = r => r.pairs.filter(f => f.d < NEAR - 2e-4); // a round flank drawn with flats is .2 mm out
const GEARS = h => h < .01 ? 'ahead' : h > .99 ? 'astern' : 'middle gear';
export const near = f => `${f.a} and ${f.b.replace('fixed ', '')}: ${f.d < 1e-4 ? 'through each other' : mm(f.d)} at u ${f.p[0].toFixed(2)}, w ${f.p[1].toFixed(2)}, z ${f.p[2].toFixed(2)}, ${f.what === 'turn' ? `crank ${(f.x * 360).toFixed(0)} deg from rest, ${GEARS(f.hold)}` : `links ${pct(f.x)} over, crank ${(f.hold * 360).toFixed(0)} deg`}`;

// How far the pistons, as drawn, stay from the floor and the cover of the bore, which nobody sees
// and engine/cylinders.mjs gives in numbers (INSIDE). Seaton & Rounthwaite want about 3/4 in under 60 in of bore, 1 1/4 over 80.
export async function pistons(given, side = 'port') {
  const m = given ?? await meshes('port'), metal = await fixedMetal(side), cyl = [...metal].filter(([id]) => /-cylinders|engine-cylinder/.test(id)).map(([, t]) => t), out = [], {INSIDE: BORE} = await import('./cylinders.mjs');
  CYL.forEach((c, i) => {
    const zc = E.crossAt(CYL[i].turn)[2], head = partOf(m.list.find(q => q.cyl === i), 'head').flat().filter(p => Math.hypot(p[0], p[1]) > c.bore * .2 && p[2] > zc + PISTON - .8), up = Math.max(...head.map(p => p[2])) - zc, low = Math.min(...head.map(p => p[2])) - zc, top = zc0(1) + up, bottom = zc0(-1) + low, b = BORE[i];
    const over = b.head - top, under = bottom - b.floorAtHub, wide = Math.max(...head.map(p => Math.hypot(p[0], p[1]))), dead = (over + under) / 2 / (2 * THROW), need = .02;
    out.push(item(over > need && under > need && over < .25 && under < .25, `${nameOf(i)}: piston clears both covers`, `it runs z ${bottom.toFixed(3)} to ${top.toFixed(3)} in a cylinder open from ${b.floorAtHub.toFixed(3)} to ${b.head.toFixed(3)}: ${mm(under)} over the floor, ${mm(over)} under the cover, ${pct(dead)} of the stroke at each end; handbooks want 20 to 32 mm`));
    out.push(item(wide < b.r && wide > b.r - .03, `${nameOf(i)}: piston fills its bore`, `${mm(b.r - wide)} smaller in radius, for its rings`));
    // The bore must have room in the body that is drawn round it.
    let high = -9, low2 = 99; for (const t of cyl) for (let j = 0; j < t.length; j += 3) if (Math.hypot(t[j] - c.u, t[j + 1]) < .5) { high = Math.max(high, t[j + 2]); low2 = Math.min(low2, t[j + 2]); }
    out.push(item(high > b.head + .02 && low2 < b.floor, `${nameOf(i)}: the bore lies inside the cylinder as drawn`, `metal over the middle from z ${low2.toFixed(2)} to ${high.toFixed(2)}`));
  }); return out;
}

// Has the block room in its link as drawn? Between the bars only the bolts at the ends stand in
// its way: how far in they reach, how long the block is, how far it goes.
export async function slot(given) {
  const {list} = given ?? await meshes(), out = [];
  for (const m of list.filter(m => m.name === 'main-engine-valve')) {
    const [heart, die] = m.W.links[0].pins, C = m.W.parts.link.by[2].b, R = dist(heart, die), a0 = Math.atan2(C[1] - heart[1], C[2] - heart[2]), on = p => (Math.atan2(p[1] - heart[1], p[2] - heart[2]) - a0) * R, r = reach(m.chest);
    const bolts = cutAt(partOf(m, 'link'), 0, .0003).map(on), block = partOf(m, 'die').flat().map(p => on(p) - on(die)), ends = [Math.max(-9, ...bolts.filter(v => v < 0)), Math.min(9, ...bolts.filter(v => v > 0))], room = Math.min(r.from + Math.min(...block) - ends[0], ends[1] - r.to - Math.max(...block)), bars = partOf(m, 'link').flat().map(on);
    out.push(item(bolts.length && room > .003, `${nameOf(CHEST[m.chest].of)}: block stays in the link as drawn`, `block goes ${r.from.toFixed(3)} to ${r.to.toFixed(3)} and is ${(Math.max(...block) - Math.min(...block)).toFixed(3)} long; bolts at the ends reach in to ${ends.map(v => v.toFixed(3)).join(' and ')}, bars ${Math.min(...bars).toFixed(3)} to ${Math.max(...bars).toFixed(3)}: ${mm(room)} to spare`));
  } return out;
}

// ---------------------------------------------------------------- 4. thin pipes
// Every pipe of .062 m across or less, fixed or travelling, against all metal of the engine.
// Nobody lists them: whatever a maker draws as a round thing along a line is seen while it is
// drawn, and is a pipe if it is of copper or lagged, or bent and of brass or bronze. (Of steel it
// would be a rail or a rung as well as a pipe: a pipe of steel must be of the lagging.) It may enter metal at
// its two ends only, where a fitting is; a clip may touch it anywhere.
export const PIPE = {r: .031, gap: .003, sink: .005 /* a chord in the middle and far forms */, enter: .06, clip: .13, cock: .22, reach: .012, main: .16 /* so far from its end it may run in the flange or wall of the large pipe it joins */}, LARGE = /mach(Lag|Bed)/;
const COPPER = /copper|lag/i /* or in lagging */, FITTING = /brass|bronze|gunmetal|copper/i, CASTING = /enamel|paint|iron|sheet|mach(Plate|Cast|Lag)/i, seen = new WeakMap(); // points of a drawing -> what runs along a line in it
function watch(Ship, names) {
  const P = Ship.prototype; if (P.loft.watched) return; const {loft, tube} = P;
  P.loft = function (rows, o = {}) {
    const from = this.idx.length, out = loft.call(this, rows, o); if (!o.closeU || rows.length < 2 || rows[0].length < 4) return out; const line = [], R = [];
    for (const r of rows) { const c = [0, 1, 2].map(k => r.reduce((s, p) => s + p[k], 0) / r.length), d = r.map(p => dist(p, c)), m = Math.max(...d); if (m > PIPE.r || m - Math.min(...d) > m * .02 || m < .002) return out; line.push(c); R.push(m); }
    if (Math.max(...R) - Math.min(...R) > .0005) return out; const world = p => { for (let i = this.stack.length - 1; i >= 0; i--) p = through(this.stack[i], p); return p; };
    (seen.get(this.pos) ?? seen.set(this.pos, []).get(this.pos)).push({line: line.map(world), r: R[0], from, to: this.idx.length, mat: names()[this.material], leaf: this.swing, part: this.current?.id}); return out;
  };
  P.tube = function (...a) { const l = seen.get(this.pos)?.length ?? 0, out = tube.apply(this, a), n = seen.get(this.pos); if (n && n.length > l) n.at(-1).to = this.idx.length; return out; }; // with its caps
  P.loft.watched = true;
}
const lengthOf = l => l.reduce((s, p, i) => i ? s + dist(p, l[i - 1]) : 0, 0);
const bendOf = l => { let s = 0; for (let i = 2; i < l.length; i++) { const a = [0, 1, 2].map(k => l[i - 1][k] - l[i - 2][k]), b = [0, 1, 2].map(k => l[i][k] - l[i - 1][k]), n = Math.hypot(...a) * Math.hypot(...b); if (n > 1e-12) s += Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / n))); } return s / RAD; };
// All metal of one engine by things, each with its triangles, their materials, the pieces that
// hang together, and its pipes. `body` is what moves as one, or null for what stands.
export async function pipework(side = 'port', form = 'near', more = null) {
  const {Ship} = await import('../core.mjs'), {MATERIALS} = await import('../materials.mjs'), {lampKinds} = await import('../rooms/machinery-kit.mjs'), {engines} = await import('../rooms/machinery-engines.mjs'), {pumpKinds} = await import('../rooms/machinery-turbine.mjs');
  let list = null; const names = () => (list?.length === Object.keys(MATERIALS).length ? list : list = Object.keys(MATERIALS)); watch(Ship, names); const made = await meshes('port', form), props = made.props, things = [];
  const thing = (name, body, get, idx, mat, range, pipes, map) => {
    const skip = new Set(), own = pipes.map(q => ({...q, line: q.line.map(map)})).filter(q => COPPER.test(q.mat) || FITTING.test(q.mat) && bendOf(q.line) > 25 && dist(q.line[0], q.line.at(-1)) > .1); for (const q of own) for (let i = q.from; i < q.to; i++) skip.add(i);
    const tris = [], mats = []; for (const i of range) if (!skip.has(i)) { for (let k = 0; k < 3; k++) tris.push(...map(get(idx[i + k]))); mats.push(mat(idx[i])); } if (tris.length || own.length) things.push({name, body, tris, mats, pipes: joined(own)});
  };
  const at = pos => v => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], every = (a, b, ok = () => true) => { const r = []; for (let i = a; i < b; i += 3) if (ok(i)) r.push(i); return r; };
  for (const m of made.list) { const all = seen.get(m.pos) ?? [], who = `${m.name} ${m.cyl !== undefined ? nameOf(m.cyl) : m.chest !== undefined ? nameOf(CHEST[m.chest].of) : ''}`.trim(), mesh = props.made.get([...props.made.keys()].find(k => props.made.get(k).mesh?.pos === m.pos)).mesh;
    ['frame', ...m.W.names].forEach((n, k) => { const mine = all.filter(q => m.leaf[m.idx[q.from]] === k); thing(`${who}, ${n}`, n === 'frame' ? null : {m, n}, at(m.pos), m.idx, v => mesh.mat[v], every(0, m.idx.length, i => m.leaf[m.idx[i]] === k), mine, p => [p[0] + m.u, p[1], p[2] + ZS]); }); }
  const s = new Ship(); s.kinds = new Ship(); s.props = props; s.part({id: 'machinery', name: 'Machinery', parent: 'ship', region: 'machinery', material: 'machPlate', evidence: 'x', status: 'inferred'}); lampKinds(s); pumpKinds(s); engines(s);
  const F = E.frame(E.hand(side)), home = p => { const d = p.map((v, k) => v - F.o[k]); return [F.X, F.Y, F.Z].map(a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]); }, here = p => { const q = home(p); return Math.abs(q[0]) < 11 && q[1] > -5.2 && q[1] < 5.2 && q[2] < 14.2; };
  for (const p of s.parts) { const r = []; for (let i = p.from; i < p.to; i += 3) if (s.vpart[s.idx[i]] === p.index && here(at(s.pos)(s.idx[i]))) r.push(i); if (r.length) thing(p.id, null, at(s.pos), s.idx, v => names()[s.vmat[v]], r, (seen.get(s.pos) ?? []).filter(q => q.part === p.id && q.line.some(here)), home); }
  for (const q of s.placed) {
    if (/main-engine-(crank|valve|shaft|reverser)|main-shafting/.test(q.kind) || /form=(far|mid)/.test(q.kind)) continue; const c = Math.cos(q.turn ?? 0), n = Math.sin(q.turn ?? 0), z = q.scale ?? 1, sc = Array.isArray(z) ? z : [z, z, z], put = ([x, y, h]) => { x *= sc[0]; y *= sc[1]; h *= sc[2]; return [q.p[0] + c * x - n * y, q.p[1] + n * x + c * y, q.p[2] + h]; }; if (!here(q.p)) continue;
    const got = props.made.get(q.kind), use = props.made.get(form !== 'plain' && got?.rec?.forms?.[form]?.kind || q.kind), name = `${q.kind.replace(/^prop\//, '')} at ${home(q.p).map(v => v.toFixed(2)).join(' ')}`;
    if (use?.mesh) thing(name, null, at(use.mesh.pos), use.mesh.idx, v => use.mesh.mat[v], every(0, use.mesh.idx.length), seen.get(use.mesh.pos) ?? [], p => home(put(p))); else { const k = s.kinds.byId.get(`kind/${q.kind}`) ?? s.kinds.byId.get(q.kind); if (k) thing(name, null, at(s.kinds.pos), s.kinds.idx, v => names()[s.kinds.vmat[v]], every(k.from, k.to), (seen.get(s.kinds.pos) ?? []).filter(p => p.from >= k.from && p.to <= k.to), p => home(put(p))); }
  }
  // For the test of this test: something drawn in the frame of the engine besides.
  if (more) { const x = new Ship(); x.part({id: 'x', parent: 'ship', material: 'machPlate', evidence: 'x', status: 'inferred'}, g => more(g)); thing('laid across the engine', null, at(x.pos), x.idx, v => names()[x.vmat[v]], every(0, x.idx.length), seen.get(x.pos) ?? [], p => p); }
  for (const t of things) pieces(t); return {things, side, form};
}
// Lengths drawn one after another, end on end, are one pipe.
function joined(l) {
  const out = []; for (let q of l) { for (let k = out.length - 1; k >= 0; k--) { const o = out[k]; if (Math.abs(o.r - q.r) > .0005 || o.mat !== q.mat) continue; const [a, b, c, d] = [o.line[0], o.line.at(-1), q.line[0], q.line.at(-1)], line = dist(b, c) < .001 ? [...o.line, ...q.line.slice(1)] : dist(d, a) < .001 ? [...q.line, ...o.line.slice(1)] : dist(b, d) < .001 ? [...o.line, ...q.line.slice(0, -1).reverse()] : dist(a, c) < .001 ? [...o.line.slice(1).reverse(), ...q.line] : null; if (line) { q = {...o, line}; out.splice(k, 1); } } out.push(q); } return out;
}
// Which triangles hang together, and how large each piece is.
function pieces(t) {
  const n = t.mats.length, up = Int32Array.from({length: n}, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, at = new Map(); for (let i = 0; i < n * 3; i++) { const k = `${Math.round(t.tris[i * 3] * 2e4)},${Math.round(t.tris[i * 3 + 1] * 2e4)},${Math.round(t.tris[i * 3 + 2] * 2e4)}`, a = (i / 3) | 0; if (at.has(k)) up[top(a)] = top(at.get(k)); else at.set(k, a); }
  const box = new Map(); t.piece = new Array(n); for (let i = 0; i < n; i++) { const r = top(i); if (!box.has(r)) box.set(r, {lo: [9e9, 9e9, 9e9], hi: [-9e9, -9e9, -9e9], mat: t.mats[i]}); const b = box.get(r); t.piece[i] = b; for (let j = 0; j < 9; j++) { const v = t.tris[i * 9 + j], k = j % 3; if (v < b.lo[k]) b.lo[k] = v; if (v > b.hi[k]) b.hi[k] = v; } } for (const b of box.values()) b.size = dist(b.lo, b.hi); t.tree = new Tree(Float64Array.from(t.tris));
}
// The nearest metal to a point: how far, on which side of its face, and what piece it is.
function touch(t, p, cap, ok) {
  const T = t.tree, B = T.box; let best = cap * cap, id = -1, side = 1, flat = 0; const stack = [0];
  while (stack.length) { const i = stack.pop(), [a, b, l, r] = T.node[i]; let g = 0; for (let k = 0; k < 3; k++) { const d = Math.max(B[i * 6 + k] - p[k], p[k] - B[i * 6 + 3 + k], 0); g += d * d; } if (g > best) continue; if (l) { stack.push(l, r); continue; }
    for (let x = a; x < b; x++) { const q = T.order[x]; if (!ok(t.piece[q], t.mats[q])) continue; const o = q * 9, s = T.src, d = pointTri(p[0], p[1], p[2], s, o); if (d > best + 1e-12) continue; const e = [s[o + 3] - s[o], s[o + 4] - s[o + 1], s[o + 5] - s[o + 2]], f = [s[o + 6] - s[o], s[o + 7] - s[o + 1], s[o + 8] - s[o + 2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], h = ((p[0] - s[o]) * n[0] + (p[1] - s[o + 1]) * n[1] + (p[2] - s[o + 2]) * n[2]) / (Math.hypot(...n) || 1); if (d < best - 1e-12 || Math.abs(h) > flat) { best = Math.min(best, d); id = q; side = h < 0 ? -1 : 1; flat = Math.abs(h); } } }
  return id < 0 ? null : {d: Math.sqrt(best), side, piece: t.piece[id], mat: t.mats[id]};
}
// A clip or union: a small piece of its own, or a collar or flange with the pipe through its middle.
const small = (b, mat) => b.size < (FITTING.test(mat) ? PIPE.cock : PIPE.clip) && !CASTING.test(mat), round = (b, q, most = .35 + (q.r > PIPE.r ? 3 * q.r : 0)) => { if (b.size > most) return false; const c = b.lo.map((v, k) => (v + b.hi[k]) / 2); return q.line.some((a, i) => i && pointLine(c, q.line[i - 1], a) < q.r * .5); };
// Judges one pipe where it stands against things: [thing, what takes a point to where that is drawn].
function along1(q, things, form, step = .004, enter = PIPE.enter) {
  const L = lengthOf(q.line), S = []; let run = 0; for (let i = 1; i < q.line.length; i++) { const a = q.line[i - 1], b = q.line[i], l = dist(a, b), n = Math.max(1, Math.ceil(l / step)); for (let k = i === 1 ? 0 : 1; k <= n; k++) S.push({s: run + l * k / n, p: [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * k / n)}); run += l; }
  const least = form === 'near' ? PIPE.gap - 3e-4 /* flats of round things */ : -PIPE.sink, cap = q.r + .02, held = new Map(); for (const c of S) { c.room = 1; for (const [t, m] of things) { const h = touch(t, m ? m(c.p) : c.p, cap, (b, mat) => { if (!held.has(b)) held.set(b, small(b, mat) || round(b, q)); return !held.get(b); }); if (h && (h.d < q.r + .02) && h.side * h.d - q.r < c.room) { c.room = h.side * h.d - q.r; c.hit = {t, ...h}; } } c.near = c.hit && c.hit.d < q.r + Math.max(least, 0) && c.room < least; }
  // Runs of points that are too near: at an end the pipe goes in there, elsewhere it is a fault.
  const out = []; for (let i = 0; i < S.length; i++) { if (!S[i].near) continue; let j = i; while (j + 1 < S.length && (S[j + 1].near || S[j + 2]?.near)) j++; const long = Math.min(S[j].s, L - S[i].s), end = S[i].s < .03 || L - S[j].s < .03; const w = S.slice(i, j + 1).filter(c => c.near).reduce((a, b) => b.room < a.room ? b : a); if (!(end && long <= enter || long <= PIPE.main && LARGE.test(w.hit.mat))) { out.push({p: w.p, room: w.room, long: S[j].s - S[i].s, with: w.hit.t.name, mat: w.hit.mat}); } i = j; } return out;
}
export async function pipes(side = 'port', form = 'near', {more = null, extra = []} = {}) {
  const {things} = await pipework(side, form, more), still = things.filter(t => !t.body && !/-floor$/.test(t.name)) /* floor plates are cut for what goes through them */, all = things.flatMap(t => t.pipes.map(q => ({...q, of: t}))), boxOf = q => [0, 1, 2].map(k => [Math.min(...q.line.map(p => p[k])) - .06, Math.max(...q.line.map(p => p[k])) + .06]), hits = (t, b) => { const B = t.tree.box; return b.every(([lo, hi], k) => B[k] < hi && B[k + 3] > lo); };
  for (const q of all) {
    const b = boxOf(q), rest = (q.of.body ? [q.of] : still).filter(t => hits(t, b)); q.faults = along1(q, rest.map(t => [t, null]), form);
    // Its two ends: a fitting, another pipe, or in the forms for farther off the metal it goes into.
    q.ends = [q.line[0], q.line.at(-1)].map(p => { const far = p === q.line[0] ? q.line : [...q.line].reverse(), last = [p, ...[.012, .024, .036].map(d => { let i = 1; while (i < far.length - 1 && dist(far[i], far[i - 1]) < d) d -= dist(far[i], far[i++ - 1]); const l = dist(far[i], far[i - 1]) || 1; return far[i - 1].map((v, k) => v + (far[i][k] - v) * Math.min(1, d / l)); })];
      if (rest.some(t => last.some(a => touch(t, a, q.r + PIPE.reach, (b, m) => FITTING.test(m) || small(b, m) || round(b, q))))) return 'fitting'; if (all.some(o => o !== q && o.of.body?.n === q.of.body?.n && o.of.body?.m === q.of.body?.m && o.line.some((a, i) => i && pointLine(p, o.line[i - 1], a) < o.r + q.r + .004))) return 'pipe'; const c = rest.map(t => touch(t, p, q.r + PIPE.reach, () => true)).find(h => h); return c ? LARGE.test(c.mat) ? 'pipe' : 'metal' : 'air'; });
    // A travelling pipe also against the rest, at 48 places of the turn and with the links over.
    if (q.of.body) { const me = movesOf(q.of), others = things.filter(t => t.body && t !== q.of), worst = new Map(), half = {...q, line: thin(q.line)}; for (const g of me.kind === 'valve' ? [0, .5, 1] : [0]) for (let k = 0; k < 48; k++) {
      const M = me.at(k / 48, g), line = half.line.map(p => through(M, p)), B = boxOf({line}), near = [...still.filter(t => hits(t, B)).map(t => [t, null]), ...others.map(t => [t, inverse(movesOf(t).at(k / 48, g))]).filter(([t, m]) => hits(t, boxOf({line: line.map(m)})))]; if (!near.length) continue;
      for (const f of along1({...half, line}, near, form, .01)) if (!(worst.get(f.with)?.room <= f.room)) worst.set(f.with, {...f, turn: k * 7.5, g}); } q.faults.push(...worst.values()); }
    // Pipes of the rest of the room answer here only for what they do to the engine.
    q.own = ENGINE.test(q.of.name); if (!q.own) q.faults = q.faults.filter(f => ENGINE.test(f.with));
    q.loose = q.own ? q.ends.map((e, i) => ({e, p: i ? q.line.at(-1) : q.line[0]})).filter(({e}) => e === 'air' || e === 'metal' && form === 'near') : [];
  }
  // The runs of the ship's networks, of any size and whoever draws them, by their own lines: clear
  // of bed, columns, cylinders and chests but where they end, and through the plates only in a collar.
  const N = await import('../networks.mjs'), F = E.frame(E.hand(side)), home = p => { const d = p.map((v, k) => v - F.o[k]); return [F.X, F.Y, F.Z].map(a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]); }, solid = still.filter(t => ENGINE.test(t.name) && !/-pipes$|^laid/.test(t.name)), floor = things.filter(t => /-floor$/.test(t.name)), courses = [], runs = [];
  for (const e of [...N.entries(), ...extra]) { let w; if (!e.path) continue; try { w = e.line ? e : N.lineOf(e.id); } catch { continue; } const r = (w.sec?.d ?? Math.min(w.sec?.w ?? 0, w.sec?.h ?? 0)) / 2; if (r) courses.push({id: e.id, by: e.by, r, line: w.line.map(home)}); }
  for (const q of courses) {
    const l = []; q.line.forEach((p, i) => { const o = q.line[i - 1]; if (!i || dist(p, o) > 1e-6) l.push(p); }); q.line = l; if (l.length < 2) continue; const m = q.r + .06, b = [0, 1, 2].map(k => [Math.min(...l.map(p => p[k])) - m, Math.max(...l.map(p => p[k])) + m]), rest = solid.filter(t => hits(t, b)), plates = floor.filter(t => hits(t, b)); if (!rest.length && !plates.length) continue; runs.push(q); q.faults = along1(q, rest.map(t => [t, null]), form, .01, Math.max(PIPE.enter, q.r * 2.2) /* the neck a large pipe has on a cylinder */);
    q.floors = along1(q, plates.map(t => [t, null]), 'plain', .01, 0).filter(f => { if (!/machCheck/.test(f.mat)) return false; const near = [...still, ...floor]; return !near.some(t => touch(t, f.p, q.r + .05, (b, mat) => !/machCheck/.test(mat) && round(b, q, .35 + 3 * q.r))); });
  }
  const who = f => `${f.toFixed(2)}`, out = [], place = p => `u ${who(p[0])}, w ${who(p[1])}, z ${who(p[2])}`;
  for (const q of all) { for (const f of q.faults) out.push({maker: makerOf(q.own ? q.of.name : f.with), text: `${q.of.name.replace(/ at [-\d. ]+$/, '')}, pipe of ${(q.r * 2e3).toFixed(0)} mm: ${f.room < 0 ? `${(Math.min(-f.room, 2 * q.r) * 1e3).toFixed(0)} mm deep in` : `${(f.room * 1e3).toFixed(1)} mm from`} ${f.with.replace(/ at [-\d. ]+$/, '')} (${f.mat}) for ${(f.long * 1e3).toFixed(0)} mm, ${place(f.p)}${f.turn !== undefined ? `, crank ${f.turn} deg from rest, ${GEARS(f.g)}` : ''}`}); for (const {e, p} of q.loose) out.push({maker: makerOf(q.of.name), text: `${q.of.name.replace(/ at [-\d. ]+$/, '')}, pipe of ${(q.r * 2e3).toFixed(0)} mm: ${e === 'air' ? 'ends in the air' : 'goes into metal without a fitting'}, ${place(p)}`}); }
  const said = all.flatMap(q => q.faults); for (const q of runs) { const what = `run ${q.id} (${q.by}, ${(q.r * 2e3).toFixed(0)} mm)`; const one = new Map(); for (const f of q.faults) { if (said.some(o => o.with === f.with && dist(o.p, f.p) < .1)) continue; const k = f.with, o = one.get(k); one.set(k, {...(o && o.room <= f.room ? o : f), long: (o?.long ?? 0) + f.long, times: (o?.times ?? 0) + 1}); }
    for (const f of one.values()) out.push({maker: `run of ${q.by}`, text: `${what}: ${f.times > 1 ? `${f.times} times, at worst ` : ''}${f.room < 0 ? `${(Math.min(-f.room, 2 * q.r) * 1e3).toFixed(0)} mm deep in` : `${(f.room * 1e3).toFixed(1)} mm from`} ${f.with.replace(/ at [-\d. ]+$/, '')} (${f.mat}) for ${(f.long * 1e3).toFixed(0)} mm, ${place(f.p)}`}); for (const f of q.floors) out.push({maker: `run of ${q.by}`, text: `${what}: through the floor plates without a collar, ${place(f.p)}`}); }
  return {all, runs, faults: out, form, side};
}
const ENGINE = /^(main-engine-|engine-cylinder|machinery-engine-(port|starboard)|laid across)/, makerOf = n => /main-engine-(crank|shaft)/.test(n) ? 'engine-crank' : /main-engine-(valve|reverser)|-valves/.test(n) ? 'engine-valves' : /column/.test(n) ? 'engine-columns' : /cylinder|-pipes/.test(n) ? 'engine-cylinders' : /-bed/.test(n) ? 'engine-bed' : 'lead';
const thin = l => l.filter((p, i) => !i || i === l.length - 1 || dist(p, l[i - 1]) > 1e-6), inverse = M => p => { const d = p.map((v, k) => v - M.o[k]); return [M.X, M.Y, M.Z].map(a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]); };
const movesOf = t => t.moves ??= (({m, n}) => { const b = {kind: n === 'shaft' ? 'shaft' : n === 'weigh' ? 'weigh' : m.cyl !== undefined ? 'crank' : m.chest !== undefined ? 'valve' : 'reverser', i: m.cyl ?? m.chest ?? null, part: n, u: m.u}, at = placer(b); return {kind: b.kind, at}; })(t.body);
const pointLine = (p, a, b) => { const d = b.map((v, k) => v - a[k]), l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / l)) : 0; return dist(p, a.map((v, k) => v + d[k] * t)); };

export const QUICK = {motion, sequence, steam, power, balance, turning, strength, slot, mirrored, pistons};
if (isMainThread && process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].replaceAll('/', '\\').toLowerCase()) {
  const [what = 'all', side = 'port', form = 'plain'] = process.argv.slice(2), show = l => { for (const r of l) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.what}: ${r.says}`); };
  if (what === 'clearance') { const r = await clearance(side, {log: true, form}); const bad = tooNear(r); console.log(`${r.pairs.length} pairs came within ${CAP * 1e3} mm, ${bad.length} of them nearer than ${NEAR * 1e3} mm, ${r.secs.toFixed(0)} s`); for (const f of bad) console.log('FAIL ' + near(f)); for (const f of r.pairs.filter(f => !bad.includes(f)).slice(0, 25)) console.log('ok   ' + near(f)); }
  else if (what === 'pipes') { let n = 0; for (const f of process.argv[4] ? [form] : ['near', 'plain', 'far']) { const r = await pipes(side, f); console.log(`${side}, ${f}: ${r.all.filter(q => q.own).length} thin pipes on the engine, ${r.runs.length} runs of the ship beside it, ${r.faults.length} faults`); for (const x of r.faults.sort((a, b) => a.maker < b.maker ? -1 : 1)) console.log(`FAIL ${x.maker}: ${x.text}`); n += r.faults.length; } if (!n) console.log('ok   all pipes'); }
  else for (const [k, f] of Object.entries(QUICK)) if (what === 'all' || what === k) { console.log(`\n${k}`); show(await f()); }
}
