// The owner's walk of 26 December through the shaft tunnels and the firemen's passage: notes
// 130 to 151, each held by a rule and not for the one place he stood at.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ship, area} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {DECKS, PASSAGE, deckZ, half, inside, plan, roomOf, rooms, stripsAt} from '../fresh/ship/plan.mjs';
import {headAt} from '../fresh/ship/hold-heads.mjs';
import {lines, stiffening} from '../fresh/ship/bulkhead-bars.mjs';
import {between} from '../fresh/ship/steel.mjs';
import {entries} from '../fresh/ship/networks.mjs';
import {DOORS, FLOOR, HOOD, SPIRALS, VESTIBULE, crossings, spiralSteps} from '../fresh/ship/rooms/machinery-passage.mjs';
import {HOLDS, POSTS, WELL, ceilingOf} from '../fresh/ship/rooms/machinery-holds.mjs';
import {FACE, PLATE, strakes} from '../fresh/ship/plate-work.mjs';

const s = new Ship(); s.kinds = new Ship(); await assemble(s, process.env.FRESH_WHOLE === '1' ? {} : {only: ['machinery', 'hull', 'ground-tackle']});
const TANK = 1.6, {half: HALF, head: HEAD, shaft: SHAFT} = PASSAGE, V = i => s.pos.slice(s.idx[i] * 3, s.idx[i] * 3 + 3), kept = new Map();
// Triangles of the parts named, and where a straight line from p to q goes through them, sorted.
const soup = re => { const k = String(re); if (!kept.has(k)) { const T = []; for (const r of s.parts) if (re.test(r.id)) for (let t = r.from; t < r.to; t += 3) { const v = [V(t), V(t + 1), V(t + 2)]; if (v.every(p => p[2] > 13) || v.every(p => p[0] < 16 || p[0] > 46 && p[0] < 196 || p[0] > 246)) continue; T.push({v, lo: [0, 1, 2].map(k => Math.min(...v.map(p => p[k]))), hi: [0, 1, 2].map(k => Math.max(...v.map(p => p[k])))}); } kept.set(k, T); } return kept.get(k); };
// The same by lengths of the ship of .4 m, so that a short line asks few of them.
const BIN = .4, bins = new Map(), near = (re, a, b) => { const k = String(re); if (!bins.has(k)) { const M = new Map(); for (const t of soup(re)) for (let i = Math.floor(t.lo[0] / BIN); i <= Math.floor(t.hi[0] / BIN); i++) (M.get(i) ?? M.set(i, []).get(i)).push(t); bins.set(k, M); } const M = bins.get(k), i = Math.floor(a / BIN), j = Math.floor(b / BIN); return i === j ? M.get(i) ?? [] : new Set(Array.from({length: j - i + 1}, (_, n) => M.get(i + n) ?? []).flat()); };
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function hits(re, p, q) {
  const d = sub(q, p), lo = p.map((v, k) => Math.min(v, q[k]) - 1e-6), hi = p.map((v, k) => Math.max(v, q[k]) + 1e-6), out = [];
  for (const {v: [a, b, c], lo: l, hi: h} of near(re, lo[0], hi[0])) { if ([0, 1, 2].some(k => l[k] > hi[k] || h[k] < lo[k])) continue; const e = sub(b, a), f = sub(c, a), n = cross(d, f), det = dot(e, n); if (Math.abs(det) < 1e-12) continue; const t = sub(p, a), u = dot(t, n) / det; if (u < 0 || u > 1) continue; const w = cross(t, e), v = dot(d, w) / det; if (v < 0 || u + v > 1) continue; const r = dot(f, w) / det; if (r > 0 && r < 1) out.push(r); }
  return out.sort((x, y) => x - y);
}
const steps = (a, b, by) => { const n = Math.max(1, Math.round((b - a) / by)); return Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n); };
const WALLS = /^(hull\/bulkheads|machinery-firemen)/;

test('140, 142, 143: the vestibule, the passage and the trunk are closed on all sides', () => {
  const open = [], must = (what, p, q) => { if (!hits(WALLS, p, q).length) open.push(`${what} at ${p.map((v, k) => ((v + q[k]) / 2).toFixed(2))}`); }, {half: H, head: Z, well: X} = VESTIBULE, top = deckZ('orlop', DOORS.fore) - .1;
  // Bulkhead D from the tank top to its head, but for the door; the after wall likewise, and under its sill.
  for (const x of [DOORS.fore, DOORS.aft]) for (const y of steps(-H + .07, H - .07, .163)) for (const z of steps(TANK + .05, x === DOORS.aft ? Z - .05 : top, .171)) if (Math.abs(y) > .61 || z < 2.36 || z > 4.40) must(`wall at ${x}`, [x - .3, y, z], [x + .3, y, z]);
  for (const q of [-1, 1]) for (const x of steps(DOORS.aft + .05, DOORS.fore - .05, .13)) for (const z of steps(TANK + .05, x > X ? top : Z - .05, .17)) must('side of the vestibule', [x, q * (H - .2), z], [x, q * (H + .2), z]);
  for (const x of steps(DOORS.aft + .05, DOORS.fore - .05, .11)) for (const y of steps(-H + .05, H - .05, .19)) must('its head', [x, y, 4.6], [x, y, deckZ('orlop', DOORS.fore) + .1]);
  for (const x of steps(DOORS.fore + .05, SHAFT.a - .05, .31)) { for (const q of [-1, 1]) for (const z of steps(TANK + .05, HEAD - .05, .19)) must('side of the passage', [x, q * (HALF - .2), z], [x, q * (HALF + .2), z]); for (const y of steps(-HALF + .05, HALF - .05, .2)) must('its roof', [x, y, HEAD - .3], [x, y, HOOD.head + .1]); }
  // The door of D is higher than the roof: what stands over the roof there closes it (HOOD).
  for (const y of steps(-.55, .55, .11)) for (const z of steps(HEAD + .02, 4.38, .06)) must('over the roof at door D', [DOORS.fore - .3, y, z], [DOORS.fore + 4, y, z]);
  for (const x of steps(DOORS.fore + .06, HOOD.end - .04, .13)) { for (const y of steps(-HALF + .05, HALF - .05, .2)) must('head of the hood', [x, y, HEAD], [x, y, 5.2]); for (const q of [-1, 1]) for (const z of steps(HEAD - .1, HOOD.head - .03, .06)) must('side of the hood', [x, q * (HALF - .2), z], [x, q * (HALF + .2), z]); }
  // The double bottom has its top under all of it.
  for (const [a, b, h] of [[DOORS.aft, DOORS.fore, H], [DOORS.fore, SHAFT.a, HALF], [SHAFT.a, SHAFT.b, SHAFT.half]]) for (const x of steps(a + .05, b - .05, .37)) for (const y of steps(-h + .07, h - .07, .31)) must('tank top', [x, y, TANK + .03], [x, y, TANK - .1]);
  const g = deckZ('G', SHAFT.a) - .15; for (const z of steps(TANK + .05, g, .23)) { for (const y of steps(-SHAFT.half + .05, SHAFT.half - .05, .21)) { if (Math.abs(y) > HALF || z > HEAD) must('after side of the trunk', [SHAFT.a - .2, y, z], [SHAFT.a + .2, y, z]); must('bulkhead B', [SHAFT.b - .2, y, z], [SHAFT.b + .2, y, z]); } for (const q of [-1, 1]) for (const x of steps(SHAFT.a + .05, SHAFT.b - .06, .17)) must('side of the trunk', [x, q * (SHAFT.half - .2), z], [x, q * (SHAFT.half + .2), z]); }
  assert.deepEqual(open.slice(0, 12), [], `${open.length} openings`);
});

test('147: the holds are open from side to side over the roof of the passage, and nowhere under it', () => {
  for (const x of [204.3, 209.1, 212.5, 219.6, 224.1, 227.0]) {
    for (const z of [HEAD + .25, 5.2, 6.2]) assert.deepEqual(hits(WALLS, [x, -HALF - .3, z], [x, HALF + .3, z]), [], `x ${x}, z ${z}: something parts the halves`);
    for (const z of [TANK + .2, 3, HEAD - .2]) assert.ok(hits(WALLS, [x, 0, z], [x, HALF + .3, z]).length && hits(WALLS, [x, 0, z], [x, -HALF - .3, z]).length, `x ${x}, z ${z}: the passage is open to the hold`);
  }
});

test('131: ribs of the tunnels and of the passage are bodies, each with its thickness', () => {
  // A line just off the wall, along it: into a rib and out of it again, some millimetres on.
  const along = (re, y, z, x0, x1) => { const h = hits(re, [x0, y, z], [x1, y, z]).map(t => x0 + (x1 - x0) * t); return h; };
  const h = along(/^machinery-firemen$/, HALF - .06, 3.1, 201, 228); assert.ok(h.length >= 2 * 28, `${h.length} faces`); assert.equal(h.length % 2, 0); for (let i = 0; i < h.length; i += 2) assert.ok(h[i + 1] - h[i] > .007 && h[i + 1] - h[i] < .1, `at ${h[i].toFixed(3)}: ${(h[i + 1] - h[i]).toFixed(4)}`);
  // The walls of the centre tunnel run aslant: between N and O, .06 within the plating.
  const [b, c] = ['O', 'N'].map(l => plan.bulkheads.find(q => q.id === `Bulkhead ${l}` && q.d === 'tankTop').a[0]), at = x => 1.706 + (3.64 - 1.706) * (x - b) / (c - b), p = [b + .4, at(b + .4) - .06, 3], q = [c - .4, at(c - .4) - .06, 3], t = hits(/^machinery-tunnels-plating$/, p, q), l = q[0] - p[0];
  assert.ok(t.length >= 20 && t.length % 2 === 0, `${t.length} faces in the shaft tunnel`); for (let i = 0; i < t.length; i += 2) assert.ok((t[i + 1] - t[i]) * l > .007, `at ${(p[0] + t[i] * l).toFixed(2)}`);
});

test('130, 137, 138, 146: no wall is one sheet: landings, butts and rivets on every bare bulkhead', () => {
  // A landing is a true step of one plate, between the outer and the inner strake, on both faces of the bulkhead:
  // its edge is a narrow level face from .019 to .030 off the middle, half a landing over or under the seam. Along
  // the seam runs one row of heads. Strips laid on a flat sheet, as they were, have neither.
  const k = s.parts.findIndex(p => p.id === 'hull/bulkheads'), bulk = s.parts[k], edges = [], heads = s.placed.filter(p => p.part === k && /^plate\/heads-along/.test(p.kind));
  for (let t = bulk.from; t < bulk.to; t += 3) { const v = [V(t), V(t + 1), V(t + 2)], z = v.map(p => p[2]); if (Math.max(...z) - Math.min(...z) > 1e-5 || z[0] > 9) continue; const x = v.map(p => p[0]); if (Math.abs(Math.max(...x) - Math.min(...x) - (FACE.out - FACE.in)) < 1e-5) edges.push([Math.min(...x), Math.max(...x), z[0]]); }
  let n = 0; for (const r of plan.bulkheads.filter(r => r.d === 'tankTop' && /^Bulkhead/.test(r.id) && Math.abs(r.a[0] - r.b[0]) < .01 && Math.abs(r.a[1] - r.b[1]) > 3)) { if (r.h0 - r.z0 < 2.5) continue; for (const z of strakes(r.z0, r.h0 - .05).slice(1, -1).filter(z => z < r.h0 - .5)) for (const q of [-1, 1]) {
    const x = r.a[0], [a, b] = [x + q * FACE.in, x + q * FACE.out].sort((m, o) => m - o); n++;
    assert.ok(edges.some(e => Math.abs(e[0] - a) < 1e-4 && Math.abs(e[1] - b) < 1e-4 && Math.abs(Math.abs(e[2] - z) - .035) < 2e-3), `${r.id}: no step at ${z.toFixed(2)} on side ${q}`);
    assert.ok(heads.some(h => Math.abs(h.p[0] - x - q * FACE.out) < 1e-3 && Math.abs(h.p[2] - z) < 1e-3), `${r.id}: no rivets along ${z.toFixed(2)} on side ${q}`); } } assert.ok(n > 40, `${n} landings`);
  for (const id of ['machinery-tunnels-plating', 'machinery-firemen', 'machinery-firemen-trunk']) { const k = s.parts.findIndex(p => p.id === id); assert.ok(s.placed.filter(p => p.part === k && /^plate\/heads/.test(p.kind)).length > 300, id); }
  // Two strakes side by side differ by the thickness of a plate.
  const y = z => { const t = hits(/^machinery-firemen$/, [205.2, 0, z], [205.2, HALF + .1, z]); return t[0] * (HALF + .1); }; assert.ok(Math.abs(Math.abs(y(2.7) - y(3.6)) - PLATE) < .002, `${y(2.7)} ${y(3.6)}`);
});

test('130: no stiffener of a watertight bulkhead ends in the open: a shaft, pipe or door that cuts one is framed', () => {
  // "The beam is randomly cut for a pipe! the beams are structural!" Measured on what is drawn: webs are faces about .16
  // broad that stand out from the plate. Each upright ends at a floor, a deck, the roof of the passage, the ship's side
  // or on a level header; each header ends at an upright that goes on past it, at a wall or at the ship's side.
  const bulk = s.parts.find(p => p.id === 'hull/bulkheads'), L = lines().map(l => ({l, r: stiffening(l), up: [], level: [], fine: []})).filter(q => q.r.bars.length), loose = [];
  for (let t = bulk.from; t < bulk.to; t += 3) {
    const v = [V(t), V(t + 1), V(t + 2)], lo = [0, 1, 2].map(i => Math.min(...v.map(p => p[i]))), hi = [0, 1, 2].map(i => Math.max(...v.map(p => p[i]))), wide = hi[0] - lo[0]; if (wide < .02 || wide > .18) continue;
    const flat = hi[1] - lo[1] < 1e-5 ? 1 : hi[2] - lo[2] < 1e-5 ? 2 : 0; if (!flat) continue;
    // As far as the bars go: at O, B and E the decks on their side lie at other heights than the plate is parted.
    for (const q of L) { q.span ??= [1, -1].map(k => q.r.bars.find(b => b.k === k)).map(b => b ? [b.floor, b.deck] : [9e9, 0]); const [low, high] = q.span[lo[0] + hi[0] > 2 * q.l.x ? 0 : 1]; if (lo[2] < low - .05 || hi[2] > high + .05 || lo[1] < q.l.lo - .1 || hi[1] > q.l.hi + .1) continue; const list = flat === 1 ? q.up : q.level, at = lo[flat], [a, b] = flat === 1 ? [lo[2], hi[2]] : [lo[1], hi[1]];
      // Where the light needed it a web is cut finer, also across its breadth: those pieces close it, they start none.
      if (wide < .15) { const k = Math.sign(lo[0] + hi[0] - 2 * q.l.x), near = k * ((k > 0 ? lo[0] : hi[0]) - q.l.x); if (near > FACE.in - .003 && near < .2) q.fine.push({k, at, a, b}); continue; }
      const k = [1, -1].find(k => Math.abs((k > 0 ? lo[0] : -hi[0]) - k * q.l.x - FACE.in) < .003); if (!k) continue; const m = list.find(m => m.k === k && Math.abs(m.at - at) < .0005); if (m) m.runs.push([a, b]); else list.push({k, at, runs: [[a, b]]}); }
  }
  const joined = runs => runs.sort((p, q) => p[0] - q[0]).reduce((o, [a, b]) => { if (o.length && a < o.at(-1)[1] + .003) o.at(-1)[1] = Math.max(o.at(-1)[1], b); else o.push([a, b]); return o; }, []);
  let n = 0, landed = 0, headers = 0;
  for (const {l, r, up, level, fine} of L) {
    // Only a gap between two whole faces of one web is closed so, and only where the fine pieces fill all of it.
    for (const m of [...up, ...level]) { const own = joined(m.runs), F = joined(fine.filter(f => f.k === m.k && Math.abs(f.at - m.at) < .0005).map(f => [f.a, f.b])); for (let i = 1; i < own.length; i++) { const gap = [own[i - 1][1], own[i][0]]; if (F.some(([a, b]) => a < gap[0] + .003 && b > gap[1] - .003)) m.runs.push(gap); } }
    // The decks and what else closes the space overhead, on the side of the bars. The height at which the plate is parted does not
    // count: at O the bars ended there, .70 under the deck over them, and the feet of the next ones hung in the air (130, 131).
    const over = k => [...DECKS.filter(d => d !== 'tankTop' && stripsAt(d, l.x + k * .2).length).map(d => deckZ(d, l.x + k * .2)), ...stripsAt('orlop', l.x + k * .2).length || l.d !== 'orlop' ? [] : [l.z0]], shut = k => headAt(l.x + k * .2) ?? -9;
    const U = up.flatMap(m => joined(m.runs).map(([a, b]) => ({k: m.k, at: m.at, a, b}))).filter(m => m.b - m.a > .2).filter((m, i, all) => !all.some(w => w !== m && w.k === m.k && Math.abs(w.at - m.at) < .0125 && w.b - w.a > m.b - m.a + .02 && w.a < m.a + .01 && w.b > m.b - .01) /* the bracket at its foot: a plate .011 thick laid against the web, no upright of its own */), H = level.filter(m => m.at > l.z0 + .02 /* on the floor itself lie the undersides of the feet, no header */).flatMap(m => joined(m.runs).map(([a, b]) => ({k: m.k, at: m.at, a, b}))).filter(m => m.b - m.a > .2), roof = r.openings.find(o => o.roof)?.roof ?? -9, side = (y, z) => half(l.x, z) - Math.abs(y) < .45;
    for (const m of U) for (const z of [m.a, m.b]) { n++; if (H.some(h => h.k === m.k && Math.abs(h.at - z) < .02 && m.at > h.a && m.at < h.b)) { landed++; continue; } if (z === m.a && z < TANK + .06 || over(m.k).some(d => z < d + .03 && z > d - .17) || Math.abs(z - shut(m.k)) < .02 || Math.abs(z - roof) < .03 || z === m.a && side(m.at, z)) continue; loose.push(`${l.id} x ${l.x.toFixed(1)}: upright at y ${m.at.toFixed(2)} ends at z ${z.toFixed(2)}`); }
    for (const h of H) for (const y of [h.a, h.b]) { headers++; if (U.some(m => m.k === h.k && Math.abs(m.at - y) < .02 && m.a < h.at - .1 && m.b > h.at + .1) || side(y, h.at) || [1.706, 3.64].some(w => Math.abs(Math.abs(y) - w) < .02) || Math.abs(y - l.lo) < .02 || Math.abs(y - l.hi) < .02) continue; loose.push(`${l.id} x ${l.x.toFixed(1)}: header at z ${h.at.toFixed(2)} ends at y ${y.toFixed(2)}`); }
    // What goes through has a header over and under it, where there is plate over and under.
    for (const h of r.headers) assert.ok(H.some(q => Math.abs(q.at - h.z) < .013 && q.a < h.y0 + .02 && q.b > h.y1 - .02), `${l.id} x ${l.x.toFixed(1)}: no header drawn at z ${h.z.toFixed(2)} for ${h.what}`);
  }
  assert.ok(n > 800 && landed > 60 && headers > 100, `${n} ends of uprights, ${landed} of them on headers, ${headers} ends of headers`); assert.deepEqual(loose.slice(0, 20), [], `${loose.length} ends in the open`);
});

test('129, 130, 131: every knee is one with its stiffener and with the deck: same plane, same end, riveted', () => {
  // Four short brackets stood under the deck apart from the stiffeners below them. Measured on what is drawn: a knee reaches
  // further out than a web, .163 from the plate. There must be a web beside it, plate on plate, that ends at the same height;
  // rivets go through both; an angle bar with its rivets ties it to the deck. And no stiffener meets a deck without a knee.
  const k = s.parts.findIndex(p => p.id === 'hull/bulkheads'), bulk = s.parts[k], X = [...new Set(lines().filter(l => stiffening(l).bars.length).map(l => l.x))], knees = [], webs = [], heads = new Map(), faults = [];
  for (const p of s.placed) if (p.part === k && /^plate\/heads/.test(p.kind)) { const c = Math.floor(p.p[1] * 4); (heads.get(c) ?? heads.set(c, []).get(c)).push(p.p); }
  for (let t = bulk.from; t < bulk.to; t += 3) {
    const v = [V(t), V(t + 1), V(t + 2)], y = v[0][1]; if (v.some(p => Math.abs(p[1] - y) > 1e-5)) continue; const x = X.find(x => v.every(p => Math.abs(p[0] - x) < .36)); if (x === undefined) continue;
    const far = v.map(p => Math.abs(p[0] - x) - FACE.in), q = Math.sign(v[0][0] + v[1][0] + v[2][0] - 3 * x), z = v.map(p => p[2]), out = Math.max(...far), a = Math.min(...z), b = Math.max(...z);
    const into = (list, same) => { const m = list.find(m => m.x === x && m.q === q && Math.abs(m.y - y) < 1e-4 && a < m.b + .003 && b > m.a - .003 && same(m)); if (m) { m.a = Math.min(m.a, a); m.b = Math.max(m.b, b); m.out = Math.max(m.out, out); } else list.push({x, q, y, a, b, out}); };
    if (Math.min(...far) < .002 && Math.abs(out - .1634) < .003) into(webs, () => true); else if (out > .19 && Math.min(...far) < .002) into(knees, () => true);
  }
  for (const m of knees) {
    const w = webs.filter(w => w.x === m.x && w.q === m.q && Math.abs(w.y - m.y) < .0235 && Math.min(Math.abs(w.a - m.a), Math.abs(w.b - m.b)) < .003), at = `x ${m.x.toFixed(1)}, y ${m.y.toFixed(2)}, z ${m.a.toFixed(2)}`; if (!w.length) { faults.push(`a knee without a stiffener at ${at}`); continue; }
    const up = w.some(w => Math.abs(w.a - m.a) < .003), end = up ? m.a : m.b, near = [-1, 0, 1].flatMap(d => heads.get(Math.floor(m.y * 4) + d) ?? []).filter(p => (p[0] - m.x) * m.q > 0 && Math.abs(p[0] - m.x) < .36 && Math.abs(p[1] - m.y) < .09);
    if (!near.some(p => (d => d > .06 && d < .16)(Math.abs(p[0] - m.x)) && Math.abs(p[1] - m.y) < .026 && (d => d > .04 && d < .35)(up ? p[2] - end : end - p[2]))) faults.push(`no rivet through knee and web at ${at}`);
    if (!near.some(p => Math.abs(p[0] - m.x) > .10 && Math.abs(p[2] - end) < .012 && Math.abs(p[1] - m.y) > .02)) faults.push(`no rivet into the deck at ${at}`);
  }
  let ends = 0; for (const l of lines()) for (const b of stiffening(l).bars) for (const [i, z] of [[0, b.from], [1, b.to]]) if (b.on[i] === 'deck' || b.on[i] === 'floor') { ends++; if (!knees.some(m => m.x === l.x && m.q === b.k && Math.abs(m.y - b.y) < .012 && Math.abs((i ? m.b : m.a) - z) < .003)) faults.push(`no knee at x ${l.x.toFixed(1)}, y ${b.y.toFixed(2)}, z ${z.toFixed(2)}`); }
  assert.ok(ends > 700, `${ends}`); assert.deepEqual(faults.slice(0, 20), [], `${faults.length} faults, ${knees.length} faces of knees, ${webs.length} of webs`);
});

test('138, 139: no edge crosses the wall beside door D where its plate goes on', () => {
  // Each strake is one plate from side to side: only at the landings may a step lie between the frame and the corner.
  const bulk = s.parts.filter(p => /^(hull\/bulkheads|machinery-firemen)$/.test(p.id)), x = DOORS.fore, seam = strakes(TANK, 7.3), steps = [];
  for (const r of bulk) for (let t = r.from; t < r.to; t += 3) { const v = [V(t), V(t + 1), V(t + 2)]; if (v.some(p => p[0] > x - .015 || p[0] < x - .032 || Math.abs(p[1]) > 1.36 || p[2] < 2.5 || p[2] > 7.2)) continue; const z = v.map(p => p[2]), y = v.map(p => p[1]), level = Math.max(...z) - Math.min(...z) < 1e-5, sheer = Math.max(...y) - Math.min(...y) < 1e-5;
    if (level && Math.max(...y.map(Math.abs)) > .73 && !seam.some(q => Math.abs(Math.abs(z[0] - q) - .035) < .003)) steps.push(`level at z ${z[0].toFixed(2)}, y ${y[0].toFixed(2)}`); if (sheer && Math.abs(y[0]) > .721 && Math.abs(y[0]) < 1.3) steps.push(`upright at y ${y[0].toFixed(2)}, z ${z[0].toFixed(2)}`); }
  assert.deepEqual([...new Set(steps)].slice(0, 12), []);
});

test('133: beside every bearing of the middle shaft there is a way for a man, to the end of the tunnel', () => {
  // Free breadth between the foot of the stool and the wall, on the broader side, at three heights. It was .33 m.
  const of = s.placed.filter(p => p.kind === 'machinery/bearing-centre' && p.p[0] < 44.8); assert.ok(of.length >= 3, `${of.length}`);
  for (const {p: [x, y]} of of) { const free = [-1, 1].map(q => Math.min(...[1.75, 2.4, 3.0].map(z => { const L = 6, t = hits(/^machinery-tunnels-plating$/, [x, y, z], [x, y + q * L, z]); return t.length ? t[0] * L : L; })) - .26 * 15 / 7); assert.ok(Math.max(...free) > .42, `${Math.max(...free).toFixed(3)} m free beside the bearing at x ${x.toFixed(1)}`); }
});

test('136: the floor runs flush to the sill of every drop door', async () => {
  // H1471: the floor beside the door lies about 15 mm under the edge of the opening. So a sill stands no more than
  // 25 mm over the plates before it, and no groove is left in the floor at it.
  const o = new Ship(); o.kinds = new Ship(); await assemble(o, {only: ['openings']}); const {DOORS: ALL, SILL} = await import('../fresh/ship/trades/openings.mjs'); assert.equal(ALL.length, 12);
  for (const w of ALL) { const r = o.parts.find(p => p.id === `openings/wt-${w.id}`), z = []; for (let t = r.from; t < r.to; t++) { const p = o.pos.slice(o.idx[t] * 3, o.idx[t] * 3 + 3); if (Math.abs(p[0] - w.x) < .06 && Math.abs(p[1] - w.y) <= w.w / 2 + .001 && p[2] < w.base + .2) z.push(p[2]); } const top = Math.max(...z); assert.ok(Math.abs(top - w.base - (SILL[w.id] ?? 0) - .008) < .002, `${w.id}: sill at ${top}`); }
  for (const [id, floor] of [['O', 1.63], ['N', 1.63], ['D', FLOOR.vestibule], ['D-aft', FLOOR.vestibule]]) { const w = ALL.find(w => w.id === id); assert.ok(Math.abs(w.base + SILL[id] - floor) < .003, id); }
});

test('139: a pipe goes through these plates with a flange, and through the trunk of the stairs not at all', () => {
  const T = soup(/^machinery-firemen-flanges$/), box = [-HALF, TANK, HALF, 4.86], list = [[0, DOORS.fore, box], [0, DOORS.aft, [-2.4, 2.4, 2.4, 4.8]], [2, HEAD, [DOORS.fore, -HALF, SHAFT.a, HALF]]]; let n = 0;
  for (const [axis, c, inn] of list) for (const {id, at, r} of crossings(axis, c, inn)) for (const k of [-1, 1]) { n++; assert.ok(T.some(({v}) => v.some(p => (p[axis] - c) * k > .015 && Math.abs(p[axis] - c) < .12 && Math.hypot(...p.map((q, j) => j === axis ? 0 : q - at[j])) > r + .01 && Math.hypot(...p.map((q, j) => j === axis ? 0 : q - at[j])) < r + .12)), `${id} at ${at.map(v => v.toFixed(2))}`); }
  assert.ok(n >= 16, `${n}`); const top = deckZ('G', SHAFT.a) - .2;
  for (const c of crossings(0, SHAFT.a, [-SHAFT.half, TANK, SHAFT.half, top], .05)) assert.ok(Math.abs(c.at[1]) < HALF && c.at[2] < FLOOR.passage, `${c.id} goes through the trunk at ${c.at}`);
  for (const q of [-1, 1]) assert.deepEqual(crossings(1, q * SHAFT.half, [SHAFT.a, TANK, SHAFT.b, top], .05), []);
  // Nor what is on a pipe: a flange under the orlop deck stood through the after wall.
  const on = soup(/^ground-tackle\/pipes$/); assert.ok(on.length > 100); assert.deepEqual(on.flatMap(({v}) => v).filter(p => p[0] > SHAFT.a - .006 && p[0] < SHAFT.b && Math.abs(p[1]) < SHAFT.half && p[2] > FLOOR.passage && p[2] < top).slice(0, 3), []);
});

test('136, 151: a man walks from boiler room 6 to the foot of the stairs and up to D', () => {
  const ALL = /^(hull\/bulkheads|machinery-)/, way = (x0, x1, floor, w = .28) => { for (const y of [-w, 0, w]) for (const h of [.25, .9, 1.5, 1.8]) { const t = hits(ALL, [x0, y, floor + h], [x1, y, floor + h]); assert.deepEqual(t.map(v => (x0 + (x1 - x0) * v).toFixed(2)), [], `in the way at y ${y}, ${h} over the floor`); } };
  way(196.9, 200.6, FLOOR.vestibule); way(201, SHAFT.b - .3, FLOOR.passage);
  // Steps down are no higher than those of a stair, and there is a floor all along.
  assert.ok(FLOOR.vestibule - FLOOR.step < .23 && FLOOR.step - FLOOR.passage < .23); for (const x of steps(197.6, 231.1, .23)) { const t = hits(ALL, [x, .1, 3], [x, .1, TANK + .1]); assert.ok(t.length, `no floor at x ${x}`); const z = 3 - t[0] * (3 - TANK - .1); assert.ok(z > FLOOR.passage - .01 && z < FLOOR.vestibule + .02, `floor at x ${x.toFixed(2)}: ${z}`); }
  // The run of the pipes too, drawn elsewhere or not: none across the way.
  for (const e of entries()) if (e.path && e.sys !== 'steel') for (let i = 1; i < e.path.length; i++) { const [p, q] = [e.path[i - 1], e.path[i]]; for (const t of steps(0, 1, .02)) { const m = p.map((v, k) => v + (q[k] - v) * t); assert.ok(!(m[0] > DOORS.fore + .4 && m[0] < SHAFT.b - .1 && Math.abs(m[1]) < .5 && m[2] > FLOOR.passage + .02 && m[2] < FLOOR.passage + 1.9), `${e.id} stands in the way at ${m.map(v => v.toFixed(2))}`); } }
  const list = spiralSteps(); let z = SPIRALS.foot; for (const t of list) { assert.ok(t.z - z > .15 && t.z - z < .21, `step ${t.i}: ${(t.z - z).toFixed(3)}`); z = t.z; }
  for (const t of list.filter(t => t.level)) { assert.ok(Math.abs(t.z - deckZ(t.level, SPIRALS.x)) < .002, t.level); assert.ok(Math.abs(((t.turn - SPIRALS.exit) % 360 + 360) % 360) < 1e-6 || Math.abs(((t.turn - SPIRALS.exit) % 360 + 360) % 360 - 360) < 1e-6, `${t.level} is left at ${t.turn % 360}`); }
  // Room for a head: what lies over a step at the same bearing is a turn higher.
  for (const t of list) { const over = list.find(o => o.z > t.z + .3 && Math.abs(((o.turn - t.turn) % 360 + 540) % 360 - 180) < (o.by + t.by) / 2 - 1); if (over) assert.ok(over.z - t.z > 1.9, `step ${t.i} under step ${over.i}: ${(over.z - t.z).toFixed(2)}`); }
});

test('144: no stack of goods in any hold or store stands in a wall', () => {
  const J = n => JSON.parse(readFileSync(new URL(`file:///${(process.env.STOWAGE_RUNS ?? process.env.FRESH_RUNS ?? '').replaceAll('\\', '/')}/${n}`), 'utf8')), live = n => JSON.parse(readFileSync(new URL('../fresh/crew/runs/' + n, import.meta.url), 'utf8')), read = process.env.STOWAGE_RUNS ? J : live;
  const at = read('stowage-places.json'), list = read('stowage.json'), kinds = Object.fromEntries(list.kinds.map(k => [k.id, k])), out = [];
  for (const t of list.stacks) { const p = at[t.id]; if (!p) continue; const k = kinds[t.pack], [x, y, , turn] = p, l = t.grid[0] * k.size[0] / 2 - .005, b = t.grid[1] * k.size[1] / 2 - .005, c = Math.cos(turn), n = Math.sin(turn), r = roomOf(t.room); if (![[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([u, v]) => inside(r.ring, x + u * l * c - v * b * n, y + u * l * n + v * b * c))) out.push(t.id); }
  assert.deepEqual(out, []);
});

test('149, 150: the trunk of the stairs is bare plate, without the boards of a passage', async () => {
  const {survey} = await import('../fresh/ship/cabins.mjs'); for (const d of ['orlop', 'lowerOrlop']) for (const f of survey(d).faces) for (const r of f.runs) { const m = (r.a + r.b) / 2, x = f.base[0] + f.e[0] * m + f.right[0] * f.k * .1, y = f.base[1] + f.e[1] * m + f.right[1] * f.k * .1; assert.ok(!(x > SHAFT.a && x < SHAFT.b && Math.abs(y) < SHAFT.half), `${d}: a wall of ${f.mat} at ${x.toFixed(2)}, ${y.toFixed(2)}`); }
});

test('no pipe of any list hangs before a furnace indicator', () => { // fresh-machinery.test.js asks the same of what machinery draws; the exhaust of the windlass is drawn elsewhere
  const list = s.placed.filter(p => /kilroy-duplex/.test(p.kind)), out = []; assert.ok(list.length > 5, `${list.length}`);
  for (const e of entries()) if (e.path && e.sys === 'steam') for (let i = 1; i < e.path.length; i++) { const [a, b] = [e.path[i - 1], e.path[i]], r = (e.size ?? .1) / 2; for (const t of steps(0, 1, .05 / Math.max(.05, Math.hypot(...sub(b, a))))) { const m = a.map((v, k) => v + (b[k] - v) * t);
    for (const p of list) { if (Math.abs(m[0] - p.p[0]) > 1.2 || Math.abs(m[1] - p.p[1]) > 1.6) continue; const f = Math.cos(p.turn) > 0 ? 1 : -1; for (const q of [-1, 1]) { const o = [p.p[0] + f * .209, p.p[1] + q * .10, p.p[2] - .094], d = sub([p.p[0] + f * .9, p.p[1] + q * 1.5, 2.362 + 1.6], o), u = Math.max(0, Math.min(1, dot(sub(m, o), d) / dot(d, d))), far = Math.hypot(...sub(m, o.map((v, k) => v + d[k] * u))); if (far < r) out.push(`${e.id} before ${p.p.map(v => v.toFixed(2))}`); } } } }
  assert.deepEqual([...new Set(out)], []);
});

// The deckhead of holds 2 and 3 was one sheet from side to side under the hatch: water stood
// under it (the sinking, 26 December) and nobody could have loaded the hold.
const HATCHES = Object.values(plan.cargo.hatches.reduce((m, h) => { (m[h.name] ??= []).push(h); return m; }, {})).map(L => ({name: L[0].name, a: L[0].a, b: L[0].b, lo: L[0].lo, hi: L[0].hi, z0: L[0].a > 200 ? 4.7 : deckZ('orlop', L[0].x) + .3, z1: deckZ(L.find(q => q.upper).d, L[0].x) + .1}));
test('a line straight up through every hatch, from the hold to the weather, meets only its covers', () => {
  // Of the whole ship with FRESH_WHOLE=1 (ten minutes); else of the holds, the steel and the pipes at the bow.
  assert.equal(HATCHES.length, 7); const bad = new Set(), COVER = /hatch/i, P = s.pos, I = s.idx, pts = HATCHES.flatMap(h => [.02, .12, .3, .5, .7, .88, .98].flatMap(u => [.02, .12, .3, .47, .53, .7, .88, .98].map(v => ({...h, x: h.a + (h.b - h.a) * u + .003, y: h.lo + (h.hi - h.lo) * v + .003}))));
  // Named exception, open: the walls of the trunks of 4 to 6 stand on the line of the hatch, and their lining, skirting
  // and the edge of the ceilings beside them come up to .08 inside it (.076 at No. 5 on D). In the middle nothing of these may stand either.
  const EDGE = /^(cabins\/[C-F]\/way-[01]|second-library-ceiling|ceilings\/C\/work-1)$/;
  const cells = new Map(), C = 1, key = (i, j) => i * 1000 + j; for (const p of pts) { const k = key(Math.floor(p.x / C), Math.floor(p.y / C) + 100); (cells.get(k) ?? cells.set(k, []).get(k)).push(p); }
  for (const r of s.parts) { if (COVER.test(r.id) && !/^machinery/.test(r.id)) continue; for (let t = r.from; t < r.to; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, x0 = Math.min(P[a], P[b], P[c]), x1 = Math.max(P[a], P[b], P[c]), y0 = Math.min(P[a + 1], P[b + 1], P[c + 1]), y1 = Math.max(P[a + 1], P[b + 1], P[c + 1]); if (x1 < 23 || x0 > 237 || x0 > 48 && x1 < 209 || y1 < -9.7 || y0 > 9.7) continue;
    const d = (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (P[b + 1] - P[a + 1]); if (Math.abs(d) < 1e-9) continue;
    for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(y0 / C) + 100; j <= Math.floor(y1 / C) + 100; j++) for (const p of cells.get(key(i, j)) ?? []) { const u = ((p.x - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (p.y - P[a + 1])) / d, v = ((P[b] - P[a]) * (p.y - P[a + 1]) - (p.x - P[a]) * (P[b + 1] - P[a + 1])) / d; if (u < 0 || v < 0 || u + v > 1) continue; const z = P[a + 2] + u * (P[b + 2] - P[a + 2]) + v * (P[c + 2] - P[a + 2]); if (z > p.z0 && z < p.z1 && !(EDGE.test(r.id) && Math.min(p.x - p.a, p.b - p.x, p.y - p.lo, p.hi - p.y) < .08)) bad.add(`${p.name}: ${r.id} at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${z.toFixed(2)}`); } } }
  const by = Map.groupBy([...bad], t => t.split(' at ')[0]); assert.deepEqual([...by].map(([k, L]) => `${k}: ${L.length} lines, first at ${L[0].split(' at ')[1]}`), []);
});
test('no pipe, duct or cable of any list crosses a hatch', () => {
  const bad = new Set(); let n = 0; for (const e of entries()) { if (!e.path || e.sys === 'steel') continue; const S = [e.size ?? e.d ?? .03].flat(); for (let i = 1; i < e.path.length; i++) { const [p, q] = [e.path[i - 1], e.path[i]], lo = p.map((v, k) => Math.min(v, q[k])), hi = p.map((v, k) => Math.max(v, q[k])); for (const h of HATCHES) { if (hi[0] < h.a - .4 || lo[0] > h.b + .4 || hi[1] < h.lo - .4 || lo[1] > h.hi + .4) continue; n++;
    // Half its breadth across its way; a duct ends where its path ends.
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), w = S[0] / 2, rx = L ? w * Math.abs(q[1] - p[1]) / L : w, ry = L ? w * Math.abs(q[0] - p[0]) / L : w; for (const t of steps(0, 1, .03 / Math.max(.03, Math.hypot(...sub(q, p))))) { const m = p.map((v, k) => v + (q[k] - v) * t); if (m[0] > h.a - rx && m[0] < h.b + rx && m[1] > h.lo - ry && m[1] < h.hi + ry && m[2] > h.z0 && m[2] < h.z1 - .1) { bad.add(`${h.name}: ${e.id} at ${m.map(v => v.toFixed(2))}`); break; } } } } }
  assert.ok(n > 40, `${n} runs beside the hatches`); assert.deepEqual([...bad], []);
});
test('the wells of holds 1 to 3: carlings that reach the deck, no pillar, lamp or half beam in the square', () => {
  for (const q of HOLDS) { const h = q.hatch, zt = ceilingOf(q), re = new RegExp(`^machinery-hold-${q.key}-hatch$`), all = soup(re).flatMap(t => t.v); assert.ok(all.length > 300, q.key);
    for (const [x, y] of POSTS[q.key]) assert.ok(x < h.a || x > h.b || y < h.lo || y > h.hi, `${q.key}: a pillar at ${x}, ${y}`);
    for (const x of steps(Math.max(h.a, q.a) + .1, h.b - .1, .4)) for (const y of [h.lo, h.hi]) for (const z of [zt - WELL.deep + .02, zt + .02, deckZ(q.over, x) - .006]) assert.ok(hits(re, [x, 0, z], [x, y * 1.03, z]).length, `${q.key}: no plate at ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`);
    // Seen from the hatch the plate shows its face: turned the wrong way it was black.
    for (const [y, s] of [[h.lo, 1], [h.hi, -1]]) { const face = soup(re).filter(({v}) => v.every(p => Math.abs(p[1] - y) < 1e-5) && v.some(p => p[2] > zt + .02)); assert.ok(face.length > 5 && face.every(({v: [a, b, c]}) => cross(sub(b, a), sub(c, a))[1] * s > 0), `${q.key}: the plate at y ${y.toFixed(2)} looks into the wall`); }
    assert.ok(zt < Math.min(...steps(q.a, q.b, .5).map(x => deckZ(q.over, x))) - .1, `${q.key}: its deckhead stands in the deck over it`); }
});

test('a sheet cut to the outline of a room is as large as the room, for every room of the ship', () => { // 24 rooms had up to 4.3 m2 beyond their walls: a ceiling in the trunk of hatch 4
  const bad = []; for (const r of rooms) for (const step of [.42, .5]) { const o = new Ship(); o.part({id: 'x', name: 'x', parent: null, material: 'plaster', evidence: 'test', status: 'inferred'}, g => g.fill(r.ring, ([x, y]) => [x, y, 0], {step})); const P = i => [o.pos[o.idx[i] * 3], o.pos[o.idx[i] * 3 + 1]]; let a = 0; for (let t = 0; t < o.idx.length; t += 3) { const [p, q, w] = [P(t), P(t + 1), P(t + 2)]; a += Math.abs((q[0] - p[0]) * (w[1] - p[1]) - (w[0] - p[0]) * (q[1] - p[1])) / 2; } if (Math.abs(a - Math.abs(area(r.ring))) > .004) bad.push(`${r.id}: ${a.toFixed(3)}`); }
  assert.deepEqual(bad, []);
});
test('the generators of the lists keep the courses laid round these walls', async () => {
  const {HELD, held} = await import('../fresh/crew/tools/held-courses.mjs'); for (const [list, ids] of Object.entries(HELD)) { const live = JSON.parse(readFileSync(new URL(`../fresh/crew/runs/${list}.json`, import.meta.url), 'utf8')).runs, out = held(list, [{id: ids[0], path: []}, {id: 'another'}]);
    assert.equal(out.length, ids.length + 1); for (const id of ids) assert.deepEqual(out.find(e => e.id === id), live.find(e => e.id === id)); assert.ok(readFileSync(new URL(`../fresh/crew/tools/${list}-runs.mjs`, import.meta.url), 'utf8').includes(`held('${list}', all)`), list); }
});

test('no slit between two lengths of a bulkhead where the deck between them has a hole', () => {
  const re = /^(hull\/bulkheads|machinery-)/, open = [], low = plan.bulkheads.filter(b => /^Bulkhead/.test(b.id) && b.z0 > 1.7 && b.a[0] > 16 && b.a[0] < 233 && Math.abs(b.a[0] - b.b[0]) < .01 && Math.abs(b.a[1] - b.b[1]) > .3 && (b.a[0] < 46 || b.a[0] > 196) && b.z0 < 12.5 && ['lowerOrlop', 'orlop', 'G', 'F'].some(d => Math.abs(b.z0 - deckZ(d, b.a[0])) < .06) /* not the piece over a door */); assert.ok(low.length > 4);
  for (const b of low) for (const u of [.2, .5, .8]) { const y = b.a[1] + (b.b[1] - b.a[1]) * u, z = b.z0 - .03; if (Math.abs(y) < 3 && !hits(re, [b.a[0] - .2, y, z], [b.a[0] + .2, y, z]).length) open.push(`${b.id} at y ${y.toFixed(2)}, z ${z.toFixed(2)}`); }
  assert.deepEqual(open, []);
});
void between;
