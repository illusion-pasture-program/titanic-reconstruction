// Computes the hidden steel of the hull as runs. Prints counts; writes one data file, if named:
//   FRESH_RUNS=<copy of crew/runs> node fresh/crew/tools/hull-runs.mjs <copy>/hull.json
// Never into the shared lists: those go in by runs-lock.mjs put.
import {whereTo, writeFileSync} from './runs-lock.mjs';
import {HOLES} from './steel-holes.mjs';
import {CLOSED, upper, upperGroups} from './hull-upper.mjs';
import {edgeHalf, half, keelAt} from 'file:///fresh/ship/sheets.mjs';
import {plan, deckZ, deckHalf, stripsAt, inside, UNDER, DROP} from 'file:///fresh/ship/plan.mjs';
import {entries} from 'file:///fresh/ship/networks.mjs';
import {work} from 'file:///fresh/ship/systems.mjs';
import {COUNTER, FRONT_FRAMING, sectionUnder, stopOf, facing} from 'file:///fresh/ship/steel.mjs';
import {readings} from 'file:///fresh/ship/readings.mjs';
import {POSTS} from 'file:///fresh/ship/third-class.mjs';
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
const OUT = process.argv[2]?.startsWith('--') ? null : process.argv[2]; if (OUT) whereTo(OUT); // stops before the work, not after it
const TH = UNDER; // covering and plate: the beams hang from the under side that the rooms draw (#2497)
// ---- frame stations, read on the NARA profile
const F = new Map(); // name -> x
for (let n = 1; n <= 111; n++) F.set(n + 'A', 129.845 - .9144 * n);
let x = F.get('111A'); for (let n = 112; n <= 119; n++) F.set(n + 'A', x -= .8382); for (let n = 120; n <= 133; n++) F.set(n + 'A', x -= .762); for (let n = 134; n <= 149; n++) F.set(n + 'A', x -= .6858);
for (let n = 1; n <= 95; n++) F.set(n + 'F', 128.931 + .9144 * n);
x = F.get('95F'); for (let n = 96; n <= 109; n++) F.set(n + 'F', x += .8382); for (let n = 110; n <= 114; n++) F.set(n + 'F', x += .762); for (let n = 115; n <= 134; n++) F.set(n + 'F', x += .6858); for (let n = 135; n <= 157; n++) F.set(n + 'F', x += .6096);
console.log('AP', r3(F.get('149A')), 'FP', r3(F.get('157F')), ['133A', '111A', '93A', '72A', '53A', '30A', '18A', '3F', '22F', '41F', '60F', '78F', '95F', '114F', '134F'].map(k => k + ' ' + r3(F.get(k))).join(', '));
const frames = [...F].map(([name, x]) => ({name, x, n: parseInt(name), side: name.at(-1)})).sort((a, b) => a.x - b.x);
// ordinal without a zero: 3A,2A,1A,1F,2F -> -2,-1,0,1,2
for (const f of frames) f.o = f.side === 'A' ? 1 - f.n : f.n;
const at = k => typeof k === 'number' ? k : F.get(k); // a frame by its name, or a place that is no frame
const runs = [], add = (id, what, path, size, more) => runs.push({id: 'steel/' + id, what, path: path.map(p => p.map(r3)), size, ...more});
const cutsOn = {}; for (const c of plan.cuts) (cutsOn[c.deck] ??= []).push(c.outline);
const FLUSH = {sys: 'steel'};
const E = {
  beam: 'Shipbuilder 1911 p0213 text and Fig. 14; British report, Structure; frame offsets sheet 400-1 for frame sizes', girder: 'Shipbuilder 1911 p0213 text, Fig. 14',
};
// Over the cross bunkers G has no beams. Plate VI cuts both bunkers of J and the
// one aft of H: beams stand at F and E, none at G, and the coal space is open
// from the tank top to F but for a hatched cover close over the steam pipe, which
// rises aft with it. Bunkers of E, F, G and D by likeness (inferred).
const bunkers = [...new Map(plan.machinery.bunkers.map(b => [b.t.ref, b.t])).values()];
const overBunker = X => bunkers.some(t => X > t.a - .01 && X < t.b + .01);
// ---- framed openings for the shafts (board #2618, #2632): a trunk or shaft whose place is
// measured, or that is too thick to stand between two beams, went through an opening in the
// deck. The beams it cuts end on a carling along each side of it, which reaches to the next
// whole beam or to the edge of a well. Where a line of girders runs by the side, the beams end
// on that and no carling is needed. Girders and pillars are never cut for a shaft. The places
// come from the lists of runs, so this is run again when one of them moves; the sizes of the
// carlings, as deep as the beams, are inferred: no drawing of these openings is known.
const AIR = .03, BAY = .70; // round the shaft; the widest thing that goes between two beams
const FRAMED = {}, HOLED = new Set();
// The flanges of a beam look one way from its web, which stands on the frame.
const holds = (o, x, d) => { const e = x + facing(x, d) * .09; return Math.min(x, e) < o.b && Math.max(x, e) > o.a; };
for (const e of entries()) {
  if (!e.path || !['air', 'galley'].includes(e.sys) || e.laid === 'links' && !e.framed) continue; const w = work(e), thick = w.sec.d ?? Math.max(w.sec.w, w.sec.h);
  if (e.status !== 'measured' && !e.framed && (w.sec.d ?? Math.min(w.sec.w, w.sec.h)) <= BAY) continue;
  for (const d of ['orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat']) {
    const box = {a: Infinity, b: -Infinity, lo: Infinity, hi: -Infinity}; let up = false;
    for (let i = 1; i < w.line.length; i++) for (let k = 0, n = Math.max(1, Math.ceil(Math.hypot(...w.line[i].map((v, q) => v - w.line[i - 1][q])) / .02)); k <= n; k++) {
      const p = w.line[i - 1].map((v, q) => v + (w.line[i][q] - v) * k / n), Z = w.line[i].map((v, q) => v - w.line[i - 1][q]), l = Math.hypot(...Z), z = deckZ(d, p[0]); if (!l || !stripsAt(d, p[0]).length || p[2] > z || p[2] < z - TH - sectionUnder(d, p[0]).deep) continue;
      if (Math.abs(Z[2]) < .3 * l) continue; up = true; const lean = q => Math.abs(Z[q]) > .01 * l ? l / Math.abs(Z[2]) : 1; // cut level, a leaning shaft is longer // what runs level under the deck needs no opening
      // How far the section reaches along the ship and across it.
      const S = w.sides && w.sides[i - 1], u = Z.map(v => v / l), V = S && [u[1] * S[2] - u[2] * S[1], u[2] * S[0] - u[0] * S[2], u[0] * S[1] - u[1] * S[0]], flat = (a, q) => Math.abs(a[2]) < .01 ? Math.abs(a[q]) : Math.abs(a[q]) / Math.hypot(a[0], a[1]) / Math.abs(u[2]), r = q => S ? flat(S, q) * w.sec.w / 2 + flat(V, q) * w.sec.h / 2 : thick / 2 * lean(q);
      box.a = Math.min(box.a, p[0] - r(0) - AIR); box.b = Math.max(box.b, p[0] + r(0) + AIR); box.lo = Math.min(box.lo, p[1] - r(1) - AIR); box.hi = Math.max(box.hi, p[1] + r(1) + AIR);
    }
    // `hole` of its piercing: the opening is larger than the trunk, or one for two trunks (the fans
    // of the stokeholds, Shipbuilder 1911 Fig. 44: a pair blows down through one).
    const hole = (e.through ?? []).find(t => t.what === `deck ${d}` && t.hole)?.hole; if (hole) { [box.a, box.b, box.lo, box.hi] = [Math.min(box.a, hole[0][0]), Math.max(box.b, hole[0][1]), Math.min(box.lo, hole[1][0]), Math.max(box.hi, hole[1][1])]; HOLED.add(e.id); }
    if (up && frames.some(f => holds(box, f.x, d))) (FRAMED[d] ??= []).push({...box, of: [e.id]});
  }
}
// Stairs and lifts of ship/ways-plan.mjs, marked `framed`: their openings are known, not guessed from a run.
for (const c of plan.cuts) if (c.framed) (FRAMED[c.deck] ??= []).push({a: c.a, b: c.b, lo: c.lo, hi: c.hi, of: ['ways/' + c.name.replaceAll(' ', '-')]});
// Every other opening for a stair, a ladder way, a lift or a round stair cuts beams too, and 430 of their ends hung in
// the air (walk-2, 164). It is framed as a hatchway is: a carling along each side, from the whole beam abaft the opening
// to the whole one before it, on which the half beams end, and a plate across each end that no beam closes. The beams
// stay as the outline of the plan cuts them, and these openings are not run together with those of the shafts: only what
// carries them is added. Cargo hatches have their coamings (ship/hatches.mjs), casings their walls.
const WAYS = ['stairs', 'lift', 'shaft'], OPEN = {};
for (const c of plan.cuts) if (!c.framed && WAYS.includes(c.kind) && !/^Light and air/.test(c.name)) (OPEN[c.deck] ??= []).push({a: c.a, b: c.b, lo: c.lo, hi: c.hi, of: ['ways/' + c.name.replaceAll(' ', '-')]});
const openings = d => [...FRAMED[d] ?? [], ...OPEN[d] ?? []], LEVELS_ = [...new Set([...Object.keys(FRAMED), ...Object.keys(OPEN)])];
// Shafts side by side have one opening.
for (const S of [FRAMED, OPEN]) for (const d in S) for (let grown = true; grown;) { grown = false; const l = S[d]; for (let i = 0; i < l.length && !grown; i++) for (let j = i + 1; j < l.length; j++) { const p = l[i], q = l[j]; if (p.a > q.b + .1 || q.a > p.b + .1 || p.lo > q.hi + .3 || q.lo > p.hi + .3) continue; l[i] = {a: Math.min(p.a, q.a), b: Math.max(p.b, q.b), lo: Math.min(p.lo, q.lo), hi: Math.max(p.hi, q.hi), of: [...p.of, ...q.of]}; l.splice(j, 1); grown = true; break; } }
const framedAt = (d, x, y) => (FRAMED[d] ?? []).find(o => holds(o, x, d) && y > o.lo - .001 && y < o.hi + .001);
// ---- beams: one on every frame under every deck, cut where the plan has an opening
let nb = 0; const per = {};
// Abaft the perpendicular B and C go on over the counter, on the inferred frames of steel.mjs (COUNTER).
for (const d of ['orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat']) for (const f of d === 'B' || d === 'C' ? [...COUNTER, ...frames] : frames) {
  if (d === 'G' && overBunker(f.x)) continue;
  for (const s of stripsAt(d, f.x)) {
    // Those of A and the boat deck reach the plate along the edge of the deck, .55 outside
    // the walls: st0399, Titanic, and P3616, Olympic (runs/steel-read.json).
    const thin = d === 'A' || d === 'boat', h = stopOf(d, f.x) ?? (thin && deckHalf(d, f.x) > 13 ? edgeHalf(f.x) - .03 : Math.min(deckHalf(d, f.x), Math.max(0, half(f.x, deckZ(d, f.x) - (f.x < -.1 ? TH + sectionUnder(d, f.x).deep : 0)) - .05))); if (h < .6) continue; // over the counter the side leans out: the foot of the beam must be within
    const dep = sectionUnder(d, f.x).deep, z = deckZ(d, f.x) - TH - dep / 2;
    // spans clear of openings, sampled each .1 m
    const N = Math.ceil(2 * h / .1); let st = null;
    const free = y => !(cutsOn[d] ?? []).some(o => inside(o, f.x, y)) && !framedAt(d, f.x, y) && !CLOSED.some(o => o.d === d && inside(o.ring, f.x, y));
    // A beam cut for a shaft reaches the very side of the opening.
    const side = y => openings(d).filter(o => holds(o, f.x, d)).flatMap(o => [o.lo, o.hi]).find(v => Math.abs(v - y) < .101) ?? y;
    let k = 0; for (let i = 0; i <= N; i++) {
      const y = -h + 2 * h * i / N, ok = free(y);
      if (ok && st === null) st = y;
      if ((!ok || i === N) && st !== null) { const e = ok ? y : y - 2 * h / N; if (e - st > .3) { add(`beam/${d}/${f.name}${k ? '-' + k : ''}`, 'beam', [[f.x, side(st), z], [f.x, side(e), z]], [.09, dep], {side: [1, 0, 0], g: thin ? 'beam-light' : 'beam'}); k++; nb++; per[d] = (per[d] ?? 0) + 1; } st = null; }
    }
    break;
  }
}
// ---- before the front wall of the house on A: members out from the wall (steel.mjs, FRONT_FRAMING)
{
  const {wall, carlings, arch, post} = FRONT_FRAMING, c = readings.wing.curve, up = X => deckZ('boat', X) - TH;
  // The edge of the boat deck at a distance from the middle line, less .1 as for the beams.
  const edge = y => { for (let i = 1; i < c.length; i++) if ((c[i][1] > y) !== (c[i - 1][1] > y)) { const [p, q] = [c[i - 1], c[i]]; return p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) - .1; } };
  for (const {y, from, to} of carlings) for (const k of y ? [-1, 1] : [1]) { const a = from === 'wall' ? wall : at(from), b = to === 'edge' ? edge(y) : at(to); add(`carling/boat/${y ? k < 0 ? 's' : 'p' : ''}${Math.round(y * 100)}`, 'carling', [[a, k * y, up(a) - .076], [b, k * y, up(b) - .076]], [.09, .152], {side: [0, 1, 0], g: 'front'}); }
  const end = post.x - post.web / 2; for (const k of [-1, 1]) add(`arch/boat/${k < 0 ? 's' : 'p'}`, 'arched web', [[wall, k * arch.y, up(wall)], [end, k * arch.y, up(end)]], [arch.thick, .83], {side: [0, 1, 0], g: 'front'});
  for (const y of [-arch.y, 0, arch.y]) add(`stanchion/A/front-${y < 0 ? 's' : y ? 'p' : 'middle'}`, 'stanchion', [[post.x, y, deckZ('A', post.x)], [post.x, y, up(post.x)]], [post.web, post.table], {side: [1, 0, 0], g: 'front'});
}
// ---- girders and pillars. Lines at 3.0 and 8.48 m from the centre line, on the strakes named in Fig. 14.
const PIL = []; // frames that carry pillars
for (const f of frames) if (f.x > at('71A') && f.x < at('78F')) if (((f.o % 3) + 3) % 3 === ((1 - 11) % 3 + 3) % 3) PIL.push(f); // phase of boiler room 2: 11A, 8A, 5A
console.log('pillar frames', PIL.map(f => f.name).join(' '));
// Under C the lines are those of the saloon's columns: 3.13 on the plan, and outside the line of
// the screens of its recessed bays, which Plate IV draws at 8.88. In H1545 (Olympic) screen, girder
// and columns stand in one line, and its camera wants that line at 8.88 to 8.97 (error .19 to .22,
// against .70 at 8.61, where the columns had been read on the plan inside their round tables, whose
// middles lie at 8.97). It agrees with the decks above and below: 8.85 under B, 8.875 under E (#2762).
const OUTER = 8.88;
const LINES = {B: [3.0, 8.85], C: [3.13, OUTER],D: [3.0, 8.48], E: [3.0, 8.48], F: [3.02, 7.77]};
// Below the beams only the rider hangs, a T .14 deep and .26 broad; the web between them
// is as deep as the beams: H1550 (Olympic) and Fig. 14. Depth .114, that is 4 1/2 in: .111 in
// H1550 and .114 in st0279 by the cameras of 24 December (#2540), .10 to .14 in RMG 20506. It
// was .14 (+-.02), read in H1550 with a camera 4.7 per cent too large. Breadth kept.
const RIDER = [.26, .114];
// Lighter under the poop: .06 to .075 by the camera of RMG 20508 (entrance on C). Its breadth
// was not measured. The rooms abaft it (RMG 20507) were not looked at for this: they keep .114.
const riderOf = g => /entrance/.test(g) ? [.26, .075] : RIDER;
// Where the ship herself shows which frames carry the pillars: {deck they stand on: [from, to, frames, lines]}.
const SHOWN = {
  // From 71A to 62A the outer line of C and D lies at 8.48, clear of the well of the hospital stairs and over
  // the pillars 68A of E and F. Inferred, by steel-runs (#3382); both sides alike.
  D: [['71A', '61A', ['68A', '65A', '62A'], [3.13, 8.48], 'pillar'], ['21A', '15F',['18A', '12A', '9A', '6A', '3A', '1F', '4F', '7F', '10F', '13F'], [3.13, OUTER]], ['20F', '48F', ['24F', '27F', '30F', '33F', '36F'], [5.73]]],
  // Over the reception room, on C, they can stand on nothing but its columns.
  C: [['71A', '61A', ['68A', '65A', '62A'], [3.0, 8.48], 'pillar'], ['20F', '48F', ['24F', '27F', '30F', '33F', '36F'], [5.73], 'pillar']],
  // Swimming bath, st0280 (Titanic). Third-class saloons, RMG 20506 (Olympic): seven posts
  // in one line, two beams to each space, so on every second frame as in the bath. Odd
  // frames as there. The line stands at 9.1 (+-.15), .6 outside that of Fig. 14: by the
  // camera of the picture, set on the casing wall at 6.27, its corner at 137.88 and the
  // fan casing at 3.67 (NARA). A table with four seats a side stands between casing and line.
  // The bath's line: 8.355 (+-.03) in H1550, 8.35 in st0279, by frames and the 14 ft of the tank (#2541).
  // Seen: 49F to 57F, and none between 57F and bulkhead E. Abaft 49F the same step, inferred.
  F: [[167.071, 183.794, ['43F', '45F', '47F', '49F', '51F', '53F', '55F', '57F'], [3.0, 8.355]],
    // Cooling room of the Turkish bath, st0278 (Titanic): two cased posts, two frames apart, half
    // sunk in the outboard wall, which the plan of March 1912 draws at 9.0, in line with the wall
    // of the hot air room. No post stands free inside it. 32F and 34F are read; the same step fore
    // and aft is inferred from the bath and the saloon. The foremost is on 41F, not 40F: a door is
    // drawn at 40F, and beside it a boxed corner of the wall at 166.2 to 166.85, which would case it.
    // The inner line keeps its frames.
    [148.207, 167.071, ['24F', '26F', '28F', '30F', '32F', '34F', '36F', '38F', '41F'], [8.875], 'pillar-turkish'], [148.207, 167.071, ['35F', '38F', '41F'], [3.0], 'pillar'],
    ['14A', '3F', ['12A', '10A', '8A', '6A', '4A', '2A', '1F'], [9.1], 'pillar-third'], ['3F', '22F', ['5F', '7F', '9F', '11F', '13F', '15F', '17F', '19F'], [9.1], 'pillar-third']],
};
// Lines of the third class at the ends of the ship: [under this deck, y, from, to, group].
// General and smoking rooms on C: RMG 20507 (four posts in the outer line, three in the
// inner, the girders run to the after wall) and Fig. 119. Three beams apart. The inner line
// lies along the side of the stair (2.84). On D its foremost post meets the hall of the
// stair, and a girder along the opening takes it. Covered space on D: no picture.
const THIRD = {
  girders: [['B', POSTS.outer.y, '137A', '123A', 'girder-third'], ['B', POSTS.inner.y, '137A', '127A', 'girder-third'], ['B', 0, '126A', '118A', 'girder-entrance'], ['C', POSTS.inner.y, '132A', '120A', 'girder-stair'], ['C', POSTS.outer.y, '135A', '126A', 'girder-stair'], ['C', 8.31, '83F', '107F', 'girder-fore'], ['D', 8.31, '78F', '107F', 'girder-fore']],
  pillars: [['B', POSTS.outer.y, POSTS.outer.frames, 'pillar-social'], ['B', POSTS.inner.y, POSTS.inner.frames, 'pillar-social'], ['B', 0, ['123A', '120A'], 'pillar-entrance'], ['C', 8.31, ['86F', '89F', '92F', '95F', '98F', '101F', '104F'], 'pillar-fore']],
};
// Abaft 71A, where the rooms of the second class show the steel (Olympic). One inner line
// goes up through dining saloon, library and smoking room, in line with the sides of the
// stair (3.05 to 3.17). No plan draws a column: the frames carry on those of the boiler
// rooms by threes, which RMG 20499 bears out: five columns from the trunk of No. 4 hatch.
// The outer line is that of the saloon alone. It had been carried up over library and smoking room by
// likeness; H1601 shows the library's ceiling to 4 m outboard of the inner girder and H1602 the smoking
// room's to 5 m, and there is none. In H1602 four beam spaces lie between the two columns of a line,
// 87A to 83A; in the library three, 86A to 83A (H1601). (#2762)
const AFT = {
  girders: [['C', 7.34, '93A', '72A'], ['C', 3.14, '93A', '81A'], ['B', 3.14, '102A', '75A'], ['A', 3.14, '92A', '75A']],
  pillars: [['C', 7.34, ['89A', '86A', '83A', '80A', '77A']], ['C', 3.14, ['89A', '86A', '83A']], ['B', 3.14, ['89A', '86A', '83A']], ['A', 3.14, ['87A', '83A']]],
};
// Between these the girders of a deck stand on other lines: the reception room on D, and the
// third-class saloons, whose posts carry the outer one of E.
const INSTEAD = {C: [['71A', '62A', [8.48, 3.13], 'girder', 'h'], ['20F', '48F', [5.73]]], B: [['71A', '62A', [8.48, 3.0], 'girder', 'h'], ['20F', '48F', [5.73]]], E: [['14A', 148.207, [9.1, 3.0], 'girder-saloon'], [148.207, 167.071, [8.875, 3.0], 'girder-turkish', 't'], [167.071, 183.794, [8.355, 3.0], 'girder-bath', 'b']]};
const pillarsOn = (b, lines) => {
  const own = SHOWN[b] ?? [], shut = f => own.some(([p, q]) => f.x > at(p) - (p === '20F' ? .01 : 0) && f.x < at(q)), one = own.filter(o => o[4] === 'pillar-third');
  // The inner posts of the third-class saloons stand abreast of the outer ones, whose frames are
  // known: the box of the fan passes between two of them (RMG 20506). Not where that puts one
  // in a wall: 1F, 129.84, is the after wall of the casing between the saloons on the plan of F
  // (129.89 to 132.52), so the pair of 2F stays on its own frame inside the casing, unseen (#2699).
  const walled = x => plan.houses[b].walls.some(({p, q}) => Math.abs(p[0] - q[0]) < .01 && Math.abs(p[0] - x) < .1 && [-1, 1].some(s => s * lines[0] > Math.min(p[1], q[1]) && s * lines[0] < Math.max(p[1], q[1])));
  const abreast = f => one.filter(([p, q]) => f.x > at(p) && f.x < at(q)).map(([, , names]) => names.map(n => frames.find(k => k.name === n)).reduce((m, k) => Math.abs(k.x - f.x) < Math.abs(m.x - f.x) ? k : m)).map(k => walled(k.x) ? f : k)[0];
  return [...PIL.filter(f => !shut(f)).map(f => ({f, lines})), ...PIL.map(abreast).filter(Boolean).map(f => ({f, lines: [lines[0]]})),
    ...own.flatMap(([, , names, ys, g]) => names.map(k => ({f: frames.find(f => f.name === k), lines: ys ?? lines, seen: g ?? 'pillar-seen'})))];
};
const openAt = (d, x, y) => (cutsOn[d] ?? []).some(o => inside(o, x, y));
const deepAt = (d, x) => sectionUnder(d, x).deep; // depth of the beams under it: steel.mjs
// A girder does not go through a watertight bulkhead: it ends there, on a stiffener, with a
// curved bracket (H1550, Olympic, and st0279, Titanic, bulkhead E; the bracket is made in
// structure/joints.mjs). So it is cut at each bulkhead that stands under its deck. It is cut
// too where the deck itself steps, F at 148.207 and at bulkhead E: the after piece ends against
// the plate of the step, the next begins at its foot, each on beams of its own height. For the
// step that is inferred, and so is every bulkhead but E.
const GAP = .03, BELOW = {A: 'B', B: 'C', C: 'D', D: 'E', E: 'F', F: 'G'};
const stopsUnder = (d, y) => [...new Set([...plan.bulkheads.filter(b => b.d === BELOW[d] && Math.abs(b.a[0] - b.b[0]) < .01 && (b.a[1] - y) * (b.b[1] - y) <= 0).map(b => b.a[0]), ...(DROP[d] ? [DROP[d].a, DROP[d].b] : [])])];
const cutAt = (xs, stops) => { for (const s of stops) { const i = xs.findIndex((x, k) => k && x !== null && xs[k - 1] !== null && x > s - GAP && xs[k - 1] < s + GAP); if (i < 0) continue; let a = i, b = i; while (a && xs[a - 1] !== null && xs[a - 1] > s - GAP - .05) a--; while (b < xs.length && xs[b] !== null && xs[b] < s + GAP + .05) b++; xs = [...xs.slice(0, a), s - GAP, null, s + GAP, ...xs.slice(b)]; } return xs; };
// A piece between two stops that no beam crosses carries nothing: left out.
const crossed = seg => frames.some(f => f.x > seg[0][0] - .005 && f.x < seg.at(-1)[0] + .005);
const girder = (d, y0, whole, name, g) => { for (const s of y0 ? [-1, 1] : [1]) {
  const y = s * y0, R = riderOf(g), z = X => deckZ(d, X) - TH - deepAt(d, X) - R[1] / 2, xs = cutAt(whole, stopsUnder(d, y));
  let seg = [], n = 0; const flush = () => { if (seg.length > 1 && seg.at(-1)[0] - seg[0][0] > .3 && crossed(seg)) add(`girder/${d}/${s < 0 ? 's' : 'p'}${name}-${n++}`, 'girder', seg, R, {side: [0, 1, 0], g}); seg = []; };
  for (const X of xs) { if (X === null || openAt(d, X, y) || deckHalf(d, X) < y0 + .5) flush(); else seg.push([X, y, z(X)]); }
  flush();
} };
for (const d of ['B', 'C', 'D', 'E', 'F']) for (const y0 of LINES[d]) {
  // Up to the very frame or bulkhead where another line takes over, so that no beam between is without one.
  const other = INSTEAD[d] ?? [], xs = [], all = []; for (let X = at('71A'); X <= at('78F'); X += .9144 * 3) all.push(X); for (const [p, q] of other) all.push(at(p), at(q));
  for (const X of all.sort((a, b) => a - b)) { if (other.some(([p, q]) => X > at(p) + .01 && X < at(q) - .01)) { if (xs.at(-1) !== null) xs.push(null); } else if (!(X - xs.at(-1) < .05)) xs.push(X); if (other.some(([p]) => Math.abs(X - at(p)) < .01) && xs.at(-1) !== null) xs.push(null); }
  girder(d, y0, xs, y0 > 5 ? 'o' : 'i', 'girder');
}
const run = (p, q) => { const X = frames.filter(f => f.x > at(p) + .01 && f.x < at(q) - .01).map(f => f.x); return [at(p), ...X, at(q)]; };
for (const d in INSTEAD) for (const [p, q, ys, g = 'girder-seen', name = 'r'] of INSTEAD[d]) for (const y0 of ys) girder(d, y0, run(p, q), name + (y0 > 5 ? '' : 'i'), g);
THIRD.girders.forEach(([d, y0, p, q, g]) => girder(d, y0, run(p, q), y0 > 8 ? 'fo' : y0 > 5 ? 'to' : y0 ? 'ti' : 'm', g));
for (const [d, y0, p, q] of AFT.girders) girder(d, y0, run(p, q), y0 > 5 ? 'ao' : 'ai', 'girder-aft');
upper({add, frames, cuts: cutsOn.boat ?? [], framed: FRAMED.boat ?? [], holds, girder, run, deckZ, at, RIDER}); // raised roofs, and halls of the first-class stairs: hull-upper.mjs
const below = {C: 'D', D: 'E', E: 'F', B: 'C', F: 'G', A: 'B'};
for (const [d, y0, names, g = 'pillar-aft'] of [...AFT.pillars, ...THIRD.pillars]) for (const f of frames.filter(f => names.includes(f.name))) for (const s of y0 ? [-1, 1] : [1]) {
  const b = below[d], y = s * y0; add(`pillar/${b}/${f.name}-${y0 ? (s < 0 ? 's' : 'p') + (y0 > 5 ? 'o' : 'i') : 'm'}`, 'pillar', [[f.x, y, deckZ(b, f.x)], [f.x, y, deckZ(d, f.x) - TH - deepAt(d, f.x) - riderOf(g)[1]]], {d: g === 'pillar-social' ? .070 : g === 'pillar-entrance' ? .08 : .145}, {g});   // .065 to .073 by the camera of RMG 20507
}
// Left out where a photograph shows the place without it. 68A to port on D: H1528 (Olympic) looks
// over that very spot at the front of the stores lift and has no post (#3433). It stood here by the
// rhythm of 68A, 65A, 62A only. The front of the shaft (x 66.5) carries the girder there.
const ABSENT = new Set(['D 68A 1 8.48']);
for (const d of ['B', 'C', 'D', 'E', 'F']) for (const {f, lines, seen} of pillarsOn(below[d], LINES[d])) for (const y0 of lines) for (const s of [-1, 1]) {
  const y = s * y0, b = below[d]; if (ABSENT.has(`${b} ${f.name} ${s} ${y0}`)) continue; if (openAt(d, f.x, y) || openAt(b, f.x, y) || deckHalf(b, f.x) < y0 + .3) continue;
  // Beside the engine casing on D the deck below is open: the casing itself carries there.
  if (b === 'D' && !seen && openAt(below[b], f.x, y)) continue;
  // An inferred post that would stand in a shaft stands under the nearest frame clear of it that
  // has the girder too: aft or forward by a beam or two.
  const shaft = x => [b, d].some(k => (FRAMED[k] ?? []).some(o => x > o.a - .08 && x < o.b + .08 && y > o.lo - .08 && y < o.hi + .08)), held = x => runs.some(r => r.what === 'girder' && r.id.startsWith(`steel/girder/${d}/`) && Math.abs(r.path[0][1] - y) < .02 && r.path[0][0] < x + .01 && r.path.at(-1)[0] > x - .01);
  const X = seen || !shaft(f.x) ? f.x : frames.filter(q => Math.abs(q.x - f.x) < 2.8 && !shaft(q.x) && held(q.x) && !openAt(d, q.x, y) && !openAt(b, q.x, y)).sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x))[0]?.x; if (X === undefined) continue;
  add(`pillar/${b}/${f.name}-${s < 0 ? 's' : 'p'}${y0 > 5 ? 'o' : 'i'}`, 'pillar', [[X, y, deckZ(b, X)], [X, y, deckZ(d, X) - TH - deepAt(d, X) - RIDER[1]]], {d: seen === 'pillar-third' ? .12 : seen && seen !== 'pillar' && b === 'F' ? .105 : .145}, {g: seen || 'pillar'});
}
// ---- carlings along the framed openings
for (const d of LEVELS_) for (const o of openings(d)) for (const [y, look] of [[o.lo, -1], [o.hi, 1]]) {
  if (CLOSED.some(c => c.d === d && inside(c.ring, (o.a + o.b) / 2, (o.lo + o.hi) / 2))) continue; // framed in the raised roof: hull-upper.mjs
  if (openAt(d, (o.a + o.b) / 2, y + look * .05)) continue; // the side of a well stands there already
  if (runs.some(r => r.what === 'girder' && r.id.startsWith(`steel/girder/${d}/`) && Math.abs(r.path[0][1] - y) < .22 && r.path[0][0] < o.a + .05 && r.path.at(-1)[0] > o.b - .05)) continue; // the beams end on the girder
  const whole = runs.filter(r => r.what === 'beam' && r.id.startsWith(`steel/beam/${d}/`) && r.path[0][1] < y - .01 && r.path[1][1] > y + .01).map(r => r.path[0][0]);
  const end = (x, s) => { const b = whole.filter(v => (v - x) * s > -.001).sort((p, q) => (p - q) * s)[0]; for (let v = x; Math.abs(v - x) < 2; v += s * .02) { if (b !== undefined && (v - b) * s >= 0) return b; if (openAt(d, v, y + look * .02) /* beside its own opening, not on the edge of it */ || !stripsAt(d, v).length) return v; } return x; };
  // Where a casing or a shaft begins close by, before the next whole beam, the end of the opening is that of the carling too.
  const short = (x, s) => { const e = end(x, s); return (OPEN[d] ?? []).includes(o) && Math.abs(e - x) < .3 && !whole.some(v => Math.abs(v - e) < .02) ? x : e; };
  const a = short(o.a, -1), b = short(o.b, 1), dep = sectionUnder(d, (a + b) / 2).deep, z = X => deckZ(d, X) - TH - dep / 2;
  add(`carling/${d}/${o.of[0].replace(/^(air|galley)\//, '').replaceAll('/', '-')}-${look < 0 ? 's' : 'p'}`, 'trunk carling', [[a, y, z(a)], [b, y, z(b)]], [.09, dep], {side: [0, 1, 0], look, g: 'carling-trunk', for: o.of});
}
// The spindles of windlass and capstans go down midway between two beams (#3506). They carry the
// pull of the cable sideways, so a carling stands on each side of the hole, from beam to beam.
for (const c of plan.cuts) if (/^spindle /.test(c.name)) for (const [y, look] of [[c.lo - .02, -1], [c.hi + .02, 1]]) {
  const X = runs.filter(r => r.what === 'beam' && r.id.startsWith(`steel/beam/${c.deck}/`) && r.path[0][1] < y && r.path.at(-1)[1] > y).map(r => r.path[0][0]), a = Math.max(...X.filter(x => x < c.a)), b = Math.min(...X.filter(x => x > c.b)); if (!(b - a < 1.2)) continue;
  const dep = sectionUnder(c.deck, (a + b) / 2).deep, z = x => deckZ(c.deck, x) - TH - dep / 2;
  add(`carling/${c.deck}/${c.name.replaceAll(/[ /]/g, '-')}-${look < 0 ? 's' : 'p'}`, 'trunk carling', [[a, y, z(a)], [b, y, z(b)]], [.09, dep], {side: [0, 1, 0], look, g: 'carling-spindle'});
}
// Where the opening itself is given (`hole`), a plate as deep as the beams closes each end.
for (const d of LEVELS_) for (const o of openings(d)) if (o.of.some(id => HOLED.has(id) || id.startsWith('ways/'))) for (const [x, end] of [[o.a, 'aft'], [o.b, 'fore']]) {
  if (frames.some(f => (f.x - x) * (end === 'aft' ? -1 : 1) > -.001 && Math.abs(f.x - x) < .1)) continue; // a whole beam is the end of it
  if (openings(d).some(q => q !== o && x > q.a - .05 && x < q.b + .05 && q.lo < o.hi && q.hi > o.lo)) continue; // the shaft that begins there has its own frame
  const dep = sectionUnder(d, x).deep, z = deckZ(d, x) - TH - dep / 2, X = x + (end === 'aft' ? -.006 : .006);
  add(`coaming/${d}/${o.of[0].replace(/^(air|galley)\//, '').replaceAll('/', '-')}-${end}`, 'trunk coaming', [[X, o.lo, z], [X, o.hi, z]], [.0102, dep], {side: [1, 0, 0], g: 'carling-trunk', for: o.of});
}
// ---- boiler rooms: strong beams, pillars, webs, stringers
const BR = [['br1', '30A', '18A', 27, 'A'], ['br2', '18A', '3F', 11, 'A'], ['br3', '3F', '22F'], ['br4', '22F', '41F'], ['br5', '41F', '60F'], ['br6', '60F', '78F']];
const webs = [];
for (const [id, a, b] of BR) for (const f of frames) {
  if (f.x <= at(a) + .5 || f.x >= at(b) - .5) continue;
  const own = id === 'br1' ? f.side === 'A' && f.n % 3 === 1 && f.n > 21 : ((f.o + 10) % 3 + 3) % 3 === 0; if (!own) continue;
  webs.push(f); if (overBunker(f.x)) continue; const zG = deckZ('G', f.x) - TH - .381 / 2, w = half(f.x, zG) - .15;
  add(`strong/${f.name}`, 'strong beam', [[f.x, -w, zG], [f.x, w, zG]], [.10, .381], {side: [1, 0, 0], g: 'strong'});
}
for (const [a, b, step] of [['72A', '53A', 3], ['53A', '30A', 2]]) for (const f of frames) if (f.x > at(a) + .5 && f.x < at(b) - .5 && (f.n - 1) % step === 0) webs.push(f);
for (const f of webs) for (const s of [-1, 1]) {
  const top = deckZ('F', f.x) - TH, p = []; for (let z = 2.2; z < top; z += .9) p.push([f.x, s * (half(f.x, z) - .03 - .381), z]); p.push([f.x, s * (half(f.x, top) - .03 - .381), top]);
  add(`web/${f.name}-${s < 0 ? 's' : 'p'}`, 'web frame', p, [.762, .10], {side: [0, 1, 0], g: 'web'});
}
for (const [k, z] of [['upper', 6.1], ['lower', 3.8]]) for (const s of [-1, 1]) {
  const p = []; for (const f of frames) if (f.x >= at('72A') && f.x <= at('78F') && f.o % 3 === 0) p.push([f.x, s * (half(f.x, z) - .03 - .30), z]);
  add(`stringer/${k}-${s < 0 ? 's' : 'p'}`, 'side stringer', p, [.60, .10], {side: [0, 1, 0], g: 'stringer'});
}
// ---- double bottom
const WT = ['125A', '111A', '93A', '72A', '53A', '40A', '29A', '18A', '3F', '22F', '41F', '60F', '78F', '95F', '112F', '134F', '133A'];
const tt = (X, y) => X < 10.98 ? 1.6 : deckZ('tankTop', Math.min(X, 245), y);
for (const f of frames) {
  if (f.x < at('133A') - .01 || f.x > at('134F') + .01) continue;
  const z0 = keelAt(f.x), z1 = tt(f.x, 0), h = half(f.x, (z0 + z1) / 2) - .1; if (h < .3) continue;
  add(`floor/${f.name}`, WT.includes(f.name) ? 'watertight floor' : 'floor', [[f.x, -h, (z0 + z1) / 2], [f.x, h, (z0 + z1) / 2]], [.02, z1 - z0].map(r3), {side: [1, 0, 0], g: WT.includes(f.name) ? 'floor-wt' : 'floor'});
}
for (const [y0, a, b, wt] of [[0, '133A', '134F', '111A to 112F'], [1.88, '111A', '95F'], [3.69, '93A', '95F'], [5.70, '93A', '78F'], [7.45, '72A', '78F'], [9.144, '72A', '78F', 'throughout'], [11.46, '72A', '60F']]) for (const s of y0 ? [-1, 1] : [1]) {
  let p = [], hs = []; const all = []; for (const f of frames) { if (f.x < at(a) - .01 || f.x > at(b) + .01) continue; const X = f.x; let zb = keelAt(X); while (half(X, zb + .02) < y0 && zb < 1.5) zb += .02; if (zb > 1.4) continue; const zt = tt(X, y0); hs.push(zt - zb); all.push([X, s * y0, (zb + zt) / 2]); }
  p = all.filter((q, i) => i === 0 || i === all.length - 1 || Math.abs(q[2] - (all[i - 1][2] + all[i + 1][2]) / 2) > .002 || i % 20 === 0);
  add(`${y0 ? 'long' : 'keelson'}/${y0 ? (s < 0 ? 's' : 'p') + Math.round(y0 * 100) : 'centre'}`, y0 ? wt ? 'watertight longitudinal' : 'intercostal girder' : 'centre keelson', p, [.02, r3(Math.max(...hs))], {side: [0, 1, 0], g: wt ? 'long-wt' : 'long', ...(wt ? {watertight: wt} : {})});
}
const groups = {
  ...upperGroups,
  beam: {evidence: E.beam, status: 'sister', note: '10 in channel on every frame, B to G and orlop; text and section serve both ships. Flat athwart by decision #13. Spans end at openings of the plan; carlings and beam knees are not entered. Heads .10 under the walking surface, covering and plate together: RMG 20506, Olympic, gives .104 on E; for the other decks inferred. Depth holds amidships; at the ends unresolved.'},
  'beam-light': {evidence: 'Shipbuilder 1911 p0210 (light scantling above B); British report: beams on every frame at all decks from the boat deck down', status: 'sister', note: 'Boat deck 6 in: P3616 and H1542, Olympic, and Fig. 14. A 7 in: Fig. 14 alone. Before 23 December: a guess; no source opened gives it.'},
  front: {evidence: 'st0339, Titanic, from starboard, by the camera front-of-a; Stuart and st0261, Titanic, for the three posts', status: 'measured', note: 'Places, depth and arch are read. Channel and tee as sections, thicknesses and the port ends of the members (after starboard) are inferred. The photograph sets the posts .15 to .2 farther forward than Stuart does, on the broad rail; they stand under the edge of the deck as drawn, and so behind that rail.'},
  'carling-trunk': {evidence: 'The place of the shaft is that of its run (NARA 5722336; Plates IV to VI; crew/runs/ventilation.json, galleys.json); beams on every frame, Shipbuilder 1911 p0213', status: 'inferred', note: 'Sides of the opening in the deck for a trunk or shaft: a beam it cuts ends here. That the openings were framed so, as at a hatch, and that the carling is as deep as the beams, is inferred. `for` names the runs.'},
  'carling-spindle': {evidence: 'The place of the spindle is that of plan.mjs (NARA 5722336, B and C); beams on every frame, Shipbuilder 1911 p0213', status: 'inferred', note: 'No drawing of the framing under capstan or windlass is known: that two carlings as deep as the beams stand there is practice, not observation.'},
  girder: {evidence: E.girder, status: 'inferred', note: 'Four lines are text and drawing. Below the beams hangs a T .114 (+-.01) deep and .26 broad: H1550, Olympic; st0279, Titanic. Cut at watertight bulkheads and at the steps of F. Between the beams a plate as deep as they, with round holes, is not entered. Length from 71A to 78F is inferred.'},
  'pillar-seen': {evidence: 'Titanic plan of D (columns of the saloon and the reception room); st0280, Titanic, and H1550, Olympic (swimming bath)', status: 'measured', note: 'Frames read there. On F the lines across the ship are those of the other pillars.'},
  'girder-seen': {evidence: 'Titanic plan of D: columns of the reception room at 5.73, over the walls of the passages on E', status: 'inferred', note: 'The columns are measured, and no others stand in the room. That the girder over them takes the place of the two of the saloon from 20F to 48F, and that the pillars and girders of the deck above stand over it, is inferred. What carries it from 36F to 48F is unresolved.'},
  'girder-aft': {evidence: 'RMG 20499 (dining saloon), H1601 (library) and H1602 (smoking room), all Olympic', status: 'sister', note: 'The inner girder is seen in all three rooms, along the side of the stair. The outer one is seen in the saloon only, over its columns: the pictures of library and smoking room show the ceiling outboard to 4 and 5 m without one.'},
  'pillar-aft': {evidence: 'RMG 20499 and H1601, Olympic; Fig. 117; Shipbuilder 1911 p0213, 9 ft apart', status: 'sister', note: 'Five columns of the outer line of the saloon are counted in RMG 20499, three of the inner line of the library in H1601, three beams apart, two in the smoking room in H1602, four beams apart. The frames, which carry on those of the boiler rooms, are inferred. No plan of either ship draws one.'},
  'pillar-third': {evidence: 'RMG 20506, Olympic, third-class dining saloon', status: 'sister', note: 'Seven round posts in one line, two beams apart, 9.1 (+-.15) from the middle line by the camera of the picture. Before: 8.48, the line of Fig. 14. That the frames are the odd ones, as in the swimming bath, is inferred, and so is the after saloon, which no picture shows.'},
  'girder-saloon': {evidence: 'RMG 20506, Olympic, third-class dining saloon', status: 'sister', note: 'Outer girder over the posts of the saloon. Abaft and before it the line of Fig. 14, 8.48. Forward the change falls at bulkhead G, where both end; aft, at 14A, how they join is unresolved. The inner line is inferred as elsewhere.'},
  'girder-bath': {evidence: 'H1550, Olympic, and st0279, Titanic: five posts on this line; The Shipbuilder 1911, tank 14 ft wide', status: 'measured', note: 'From bulkhead F to bulkhead E at 8.355 (+-.03); Fig. 14 gives 8.48 for the ship at large. Measured over the bath, frames 49F to 57F; abaft it to bulkhead F inferred, and so is the inner line.'},
  'pillar-turkish': {evidence: 'st0278, Titanic, cooling room of the Turkish bath; plan of March 1912 (redrawn by jmilford-titanic.com) for the wall they stand in', status: 'measured', note: 'Two posts in carved cases, two beams apart, on 32F and 34F (+-.09 m by a camera that is told neither the after wall nor the end wall and finds both where the plan has them), 8.875 (+-.1) from the middle line. The other frames, and the port side, are inferred.'},
  'girder-turkish': {evidence: 'st0278, Titanic: the cased girder along the outboard wall of the cooling room, over its posts', status: 'measured', note: 'From bulkhead G to bulkhead F at 8.875 (+-.1); Fig. 14 gives 8.48 for the ship at large. Seen from 30F to 36F. The rest, the port side and the inner line are inferred.'},
  'girder-third': {evidence: 'RMG 20507, Olympic, third-class smoking room; Shipbuilder 1911 Fig. 119, general room', status: 'sister', note: 'Two girders a room. They stand 4.21 (+-.04) apart in the photograph. Inner one 2.8 and 2.9 in the figure, along the side of the stair (2.84); outer one 7.035 by the camera, 7.04 taken; the figure has 6.7.'},
  'girder-entrance': {evidence: 'RMG 20508, Olympic, third-class entrance on C', status: 'sister', note: 'One girder in the middle of the ship, where the list had none: it stands midway between the ends of the stair rail (2.84 one way, 2.4 to 2.9 the other). Ends on the wall of the general and smoking rooms in a curved bracket. That this wall stands at 126A is inferred from the stair well, the step of .762 and the posts of the rooms abaft; forward it leaves the picture past 119A, so 118A is inferred.'},
  'pillar-entrance': {evidence: 'RMG 20508, Olympic', status: 'sister', note: 'Two posts, on the third and sixth beam from the wall (2.93 and 5.93 by the camera). .08 thick at 120A by the second camera, 22 dots at 2.9 m; .10 was taken before. 123A stands on the beam that closes the well.'},
  'pillar-social': {evidence: 'RMG 20507, Olympic, third-class smoking room; Shipbuilder 1911 Fig. 119, general room', status: 'sister', note: 'Four posts in the outer line and three in the inner, three beams apart by count. In Fig. 119 one of the four is hidden by a post of the inner line. Which frames is inferred, within one. NARA draws none.'},
  'girder-stair': {evidence: 'NARA 5722336, C and D: opening of the third-class stair', status: 'inferred', note: 'Under the posts of the general and smoking rooms, from wall to wall on D. The inner one lies along the side of the opening and takes the foremost post, under which D has no wall. On the outer one the post at 132A comes half a metre from the nearest wall. No source shows either.'},
  'girder-fore': {evidence: 'Shipbuilder 1911 p. 213 and Fig. 14: lines of pillars', status: 'inferred', note: 'The outer line of the ship carried on through No. 3 and No. 2 holds, where the deck is still 18 to 24 m broad. That one stood here, and at 8.31, is inferred.'},
  'pillar-fore': {evidence: 'Shipbuilder 1911 p. 213: pillars 9 ft apart', status: 'inferred', note: 'Covered space on D. A deck that broad needs a line here, and it follows those abaft and below: every third frame, on the girder under D. No source shows them.'},
  pillar: {evidence: E.girder + '; Plate VI plan for the frames in boiler rooms 1 and 2', status: 'inferred', note: 'Lines and 9 ft spacing are evidence. The frames above G are carried up from boiler room 2 (11, 8, 5 aft). The saloon plan stands them one frame off. Diameter .13 inferred. Below G and in engine rooms: see brief.'},
  strong: {evidence: 'Shipbuilder 1911 p0213; Fig. 14; Plate VI for frames', status: 'inferred', note: '15 in deep scaled from Fig. 14. Frames of rooms 3 to 6 carried on at 9 ft from room 2: inferred.'},
  web: {evidence: 'Shipbuilder 1911 p0210; Plate VI for rooms 1 and 2', status: 'inferred', note: '30 in deep; every 3rd frame, every 2nd in the reciprocating engine room: text. Which frames: drawn for rooms 1 and 2 only.'},
  stringer: {evidence: 'Fig. 14', status: 'inferred', note: 'Heights scaled, 6.1 and 3.8. Width .60 and extent inferred.'},
  floor: {evidence: 'Shipbuilder 1911 p0210, Fig. 14; NARA 5722336 profile, a stroke on every frame', status: 'measured', note: 'Pierced by two oval holes in each cell; see brief for sizes. Plate thickness inferred.'},
  'floor-wt': {evidence: 'NARA 5722336 profile, hatched floors; British report: 17 transverse divisions', status: 'measured', note: '125A is the after end of the watertight inner bottom.'},
  long: {evidence: 'Fig. 14', status: 'inferred', note: 'Distances from the centre line measured amidships; how far each runs fore and aft is inferred. Extra girders under the engines are not entered: no drawing opened places them.'},
  'long-wt': {evidence: 'Fig. 14; Shipbuilder p0210 (30 ft); British report (670 ft and 447 ft)', status: 'measured', note: 'Watertight ends found by fitting the lengths to bulkheads.'},
};
// Holes made in one member for one run, each with its reason: steel-holes.mjs.
for (const {steel, ...hole} of HOLES) { const r = runs.find(r => r.id === 'steel/' + steel); if (!r) throw Error(`steel-holes: no ${steel}`); (r.through ??= []).push({...hole, status: 'inferred'}); }
const out = {role: 'hull', sys: 'steel', about: 'Hidden steel for clash. Heights follow ship/plan.mjs, with F and G dropped between 22F and 60F; run hull-runs.mjs again when a deck or an opening moves. No beams of G over the cross bunkers: Plate VI. Each run takes evidence, status, note and hold from its group g.', frames: Object.fromEntries([...F].map(([k, v]) => [k, r3(v)])), groups, runs};
const text = '{\n' + Object.entries(out).filter(([k]) => k !== 'runs').map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + ',\n"runs": [\n' + runs.map(r => JSON.stringify(r)).join(',\n') + '\n]}\n';
const bad = runs.filter(r => r.path.flat().some(v => !Number.isFinite(v)) || r.path.length < 2);
const count = {}; for (const r of runs) count[r.what] = (count[r.what] ?? 0) + 1;
const ids = new Set(runs.map(r => r.id));
console.log(runs.length, 'runs', count, 'beams', per, 'bad', bad.length, 'duplicate ids', runs.length - ids.size, 'bytes', text.length);
if (OUT) writeFileSync(OUT, text);
// pillars that would stand in the way: count those in open rooms and near doors
