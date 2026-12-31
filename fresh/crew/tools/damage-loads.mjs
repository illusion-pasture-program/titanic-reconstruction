// What the baked night puts on things other than the water itself: tilt, heads
// of water on glass, wood and plate, and the state of every lamp circuit.
// Heights come from the plan data and the runs files. Strengths are estimates
// and are marked so. No solver is run.
//
//   node fresh/crew/tools/damage-loads.mjs            print
//   node fresh/crew/tools/damage-loads.mjs circuits   write runs/damage-circuits.json
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {fileURLToPath} from 'node:url';
import {plan, deckZ} from '../../ship/plan.mjs';

const at = p => fileURLToPath(new URL(p, import.meta.url)), json = p => JSON.parse(readFileSync(at(p), 'utf8')), dir = '../../../public/fresh/flood/';
const H = json(dir + 'flood.json'), raw = readFileSync(at(dir + 'flood.bin')), all = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), U = k => new Uint32Array(all, H.at[k][0], H.at[k][1] / 4), F = k => new Float32Array(all, H.at[k][0], H.at[k][1] / 4);
const cells = U('cells'), cf = F('cells'), knots = U('knots'), pose = F('pose'), n = H.count, deg = v => Math.atan(v) * 57.2958;
const clock = t => t === null ? 'never' : (t => `${String(t / 3600 % 24 | 0).padStart(2, 0)}:${String(t / 60 % 60 | 0).padStart(2, 0)}`)(23 * 3600 + 40 * 60 + t);
const poseAt = t => { let a = 0, b = pose.length / 4 - 1; while (b - a > 1) { const m = (a + b) >> 1; if (pose[m * 4] <= t) a = m; else b = m; } const k = Math.max(0, Math.min(1, (t - pose[a * 4]) / Math.max(1e-6, pose[b * 4] - pose[a * 4]))); return [1, 2, 3].map(i => pose[a * 4 + i] + (pose[b * 4 + i] - pose[a * 4 + i]) * k); };
const sea = (x, y, t) => { const [l, a, b] = poseAt(t); return l + a * (x - H.mid) + b * y; };
const first = test => { for (let t = 0; t <= H.end; t += 5) if (test(t)) return t; return null; };
// As in water-times.mjs: the open cell at a place, and when it holds height z.
const cellAt = ([x, y, z]) => { let best = -1, far = 3; for (let c = 0; c < n; c++) { if (z < cf[c * 8] - .15 || z > cf[c * 8 + 1] + .05) continue; const ij = cells[c * 8 + 2], d = Math.hypot(H.x0 + ((ij & 65535) + .5) * H.dx - x, H.y0 + ((ij >>> 16) + .5) * H.dx - y) + (cf[c * 8 + 1] - cf[c * 8] < .5 ? .5 : 0); if (d < far) { far = d; best = c; } } return best; };
const reaches = (c, z) => { const need = Math.max(.015, Math.min(z, cf[c * 8 + 1] - .05) - cf[c * 8]) * 1000, a = cells[c * 8 + 3], b = c + 1 < n ? cells[c * 8 + 11] : knots.length / 2; for (let k = a; k < b; k++) if ((knots[k * 2] >>> 16) >= need) return (knots[k * 2] & 65535) / 4; return null; };

if (process.argv[2] === 'circuits') {
  // A box dies when water stands at its lower edge, or when its feeder does; a
  // feeder dies when water reaches any point of it (rule 9 of electrical).
  const E = json('../runs/electrical.json').entries, id = new Map(E.map(e => [e.id, e])), memo = new Map();
  const wet = p => { const c = cellAt(p); return c < 0 ? null : reaches(c, p[2]); }, low = (a, b) => a === null ? b : b === null ? a : Math.min(a, b);
  const own = e => { if (!e.fails?.includes('wet')) return null; if (e.path) return e.path.reduce((t, p) => low(t, wet(p)), null); return wet([e.at[0], e.at[1], e.at[2] - (e.size?.[2] ?? 0)]); };
  const dies = e => { if (memo.has(e.id)) return memo.get(e.id); memo.set(e.id, {t: null, by: null}); let r = {t: own(e), by: e.id}; const up = (e.from ?? []).map(f => id.get(f)).filter(Boolean).map(dies); if (up.length && up.every(u => u.t !== null)) { const u = up.reduce((a, b) => b.t > a.t ? b : a); if (r.t === null || u.t < r.t) r = u; } if (r.t === null) r.by = null; memo.set(e.id, r); return r; };
  const list = E.filter(e => e.what === 'box' && e.lamps).map(e => { const r = dies(e); return {id: e.id, deck: e.deck, at: e.at, lamps: e.lamps, wet: r.t === null ? null : Math.round(r.t), by: r.by === e.id ? 'itself' : r.by, side: e.at[0] > 98.3 ? 'fore' : 'aft'}; });
  const lamps = list.reduce((a, b) => a + b.lamps, 0), share = t => list.reduce((a, b) => a + (b.wet === null || b.wet > t ? b.lamps : 0), 0) / lamps;
  const doc = {
    note: 'Made by fresh/crew/tools/damage-loads.mjs circuits. State of each lamp box in the night as baked. Seconds after 23:40, model clock. A box burns from 0 to `wet`; `side` tells which half it is on when she parts.',
    rule: 'light of a lamp = burning ? table(volts) : 0. volts below is one curve for all boxes; table in briefs/lights.md.',
    volts: [[0, 1], [8700, 1], [9000, .9], [9240, .75], [9360, .6], [9450, .5]], voltsStatus: 'inferred',
    local: 'in the 120 s before `wet` a box falls from the main volts to .5, so it glows red, then dies',
    fore: 'cut to 0 at once at the break (9450 s, or trim 11 degrees)', aft: 'volts .5 to 0 over 90 s after the break, box by box in order of distance from the board, emergency lamps last',
    burning: Object.fromEntries(Array.from({length: 34}, (_, i) => [clock(i * 300), +share(i * 300).toFixed(3)])), boxes: list,
  };
  writeFileSync(at('../runs/damage-circuits.json'), JSON.stringify(doc, null, 1) + '\n');
  console.log(list.length, 'boxes,', lamps, 'lamps', JSON.stringify(doc.burning)); console.log('by feeder:', list.filter(b => b.by && b.by !== 'itself').length, ' never:', list.filter(b => b.wet === null).length);
  process.exit();
}

console.log('TILT (degrees, model clock)');
for (const m of [5, 10, 20, 30, 45, 60, 80, 100, 110, 120, 130, 140, 145, 150, 155, 157, 160, 165, 168, 170]) { const [l, a, b] = poseAt(m * 60); console.log(`${String(m).padStart(4)} min ${clock(m * 60)}  trim ${deg(a).toFixed(1).padStart(5)}  list ${deg(b).toFixed(1).padStart(5)}  both ${deg(Math.hypot(a, b)).toFixed(1).padStart(5)}  propeller boss dry ${sea(0, 0, m * 60) < 3.6 ? 'yes' : 'no'}`); }

// A thing slides when the tilt passes its angle of friction; it tips when it
// passes atan(half base / height of its middle).
const slope = t => { const [, a, b] = poseAt(t); return deg(Math.hypot(a, b)); }, last = first(t => slope(t) > 0);
console.log('\nTHINGS: friction and shape are estimates');
for (const [what, mu, half, up] of [['castors: piano, trolley', .05, .5, .5], ['ball, bottle or glass lying down', .02, .1, .1], ['china on polished wood', .2, .05, .04], ['china on cloth or a fiddle', .45, .05, .04], ['cane or deck chair on wet teak', .3, .25, .35], ['oak chair on carpet', .4, .22, .42], ['oak chair on linoleum tile', .35, .22, .42], ['trunk on wood', .4, .25, .3], ['wardrobe, not fixed', .4, .25, .95], ['bottle standing', .35, .035, .11], ['coal on steel', .6, 9, 1], ['person on wet teak', .35, .15, .95]]) {
  const slide = deg(mu), tip = Math.atan(half / up) * 57.2958, a = Math.min(slide, tip), t = first(q => slope(q) >= a); console.log(`${what.padEnd(34)} slides ${slide.toFixed(0).padStart(3)}  tips ${tip.toFixed(0).padStart(3)}  first at ${clock(t)}`);
}

// Glass: thin plate, simply held. b is the short side.
const plate = (b, k, thick, s) => s * thick ** 2 / (k * b ** 2) / (1025 * 9.81);
const L = plan.houses.boat.afterLight, hall = plan.houses.boat.roofs.find(r => r.id === 'grand-entrance'), st = plan.funnels.stack, f = i => st.find(q => q.id === 'funnel ' + i);
const cover = deckZ('boat', 161.7) + hall.rise + .05 + .55, room = i => f(i).z0;
console.log('\nGLASS AND WOOD: head it stands, m; 40 MPa for glass is an estimate (20 to 60)');
const strong = [['dome cover pane .75 x 1.4, 6 mm', .75, .6, .006], ['dome pane .3 x .6, 4 mm', .3, .6, .004], ['house window .76 x 1.1, 8 mm', .76, .48, .008], ['promenade screen .9 x 1.2, 10 mm', .9, .42, .010], ['wheelhouse pane .6 x .9, 8 mm', .6, .48, .008]];
for (const [what, b, k, t] of strong) console.log(`${what.padEnd(36)} ${[20, 40, 60].map(s => plate(b, k, t, s * 1e6).toFixed(2)).join('  ')}`);
console.log(`side light .30 round, 19 mm          ${[20, 40, 60].map(s => (s * 1e6 * .019 ** 2 / (1.24 * .15 ** 2) / 10055).toFixed(0)).join('  ')}`);
// A boarded wall, 2.3 m between decks, water to depth h on one side only.
const bend = h => { const S = 2.3, N = 230, q = z => z < h ? 10055 * (h - z) : 0; let R = 0, M = 0; for (let i = 0; i < N; i++) { const z = (i + .5) * S / N; R += q(z) * (S - z) / S * S / N; } for (let i = 0; i < N; i++) { const z = (i + .5) * S / N; let m = R * z; for (let j = 0; j < i; j++) { const w = (j + .5) * S / N; m -= q(w) * (z - w) * S / N; } M = Math.max(M, m); } return M; };
for (const [what, t, s] of [['boarded wall 25 mm, 20 MPa', .025, 20e6], ['boarded wall 25 mm, 50 MPa', .025, 50e6], ['light panelling 19 mm, 18 MPa', .019, 18e6], ['light panelling 19 mm, 45 MPa', .019, 45e6], ['boarded wall 25 mm, 35 MPa', .025, 35e6], ['boarded wall 50 mm, 35 MPa', .05, 35e6], ['light panelling 19 mm, 30 MPa', .019, 30e6]]) { const cap = s * t * t / 6; let h = .1; while (h < 2.3 && bend(h) < cap) h += .02; console.log(`${what.padEnd(36)} water ${h >= 2.3 ? 'to the head' : h.toFixed(2) + ' m deep'} on one side`); }

console.log('\nWHEN THE OPEN SEA REACHES (outside, model clock)');
const when = (what, x, y, z, more = 0) => console.log(`${what.padEnd(44)} x ${x.toFixed(1).padStart(6)} y ${y.toFixed(1).padStart(5)} z ${z.toFixed(2)}  ${clock(first(t => sea(x, y, t) >= z))}${more ? `, head ${more.toFixed(2)} m ${clock(first(t => sea(x, y, t) >= z + more))}` : ''}`);
when('forward well deck, middle', 212, 0, deckZ('C', 212)); when('A deck fore end, port', 192, 9, deckZ('A', 192, 9)); when('boat deck at the bridge, port', 192, 8, deckZ('boat', 192, 8)); when('boat deck at the bridge, middle', 192, 0, deckZ('boat', 192));
when('house windows by the bridge, sill 1 m', 185, 6, deckZ('boat', 185) + 1, plate(.76, .48, .008, 40e6));
when('A deck screen, fore end, port, sill 1 m', 175, 14, deckZ('A', 175, 14) + 1, plate(.9, .42, .010, 40e6)); when('wheelhouse window, sill 1 m', 192, 0, deckZ('boat', 192) + 1, plate(.6, .48, .008, 40e6)); when('funnel 1 foot', f(1).x, 0, room(1), 1); when('dome cover, forward', 161.7, 0, cover, plate(.75, .6, .006, 40e6)); when('boat deck at the grand staircase', 161.7, 0, deckZ('boat', 161.7)); when('funnel 2 foot', f(2).x, 0, room(2)); when('funnel 3 foot', f(3).x, 0, room(3)); when('after dome cover', (L.a + L.b) / 2, 0, deckZ('boat', 91) + .55);
console.log('\nBULKHEADS: sea outside against the deck where each ends');
for (const [b, x, d] of [['D', 200.254, 'D'], ['E', 183.794, 'E'], ['F', 166.421, 'E'], ['G', 149.047, 'E'], ['H', 131.674, 'E'], ['J', 113.386, 'E'], ['K', 102.413, 'D']]) when('bulkhead ' + b + ' head at ' + d, x, 0, deckZ(d, x));

// Funnel 1. Plate thickness is not in the plan: 3/8 in assumed.
const q = f(1), R = Math.sqrt((q.a ** 2 + q.b ** 2) / 2), th = .0095, E = 2e11, h = q.z1 - q.z0, mass = 2 * Math.PI * R * h * th * 7850 / 1000;
console.log(`\nFUNNEL 1  foot z ${q.z0}  height ${h.toFixed(1)} m  shell alone about ${mass.toFixed(0)} t at 9.5 mm; with the inner casing about double`);
console.log(`  crushed by a head of ${(E * (th / R) ** 3 / (4 * .91) / 10055).toFixed(2)} m if the shell has no rings, ${[2, 4, 8].map(s => (.92 * E * (th / R) ** 2.5 / (s / R) / 10055).toFixed(1) + ' m with rings every ' + s).join(', ')} (oval shape takes less)`);
for (const a of [7, 10, 15]) console.log(`  leaning ${a} degrees the guys on the high side share ${(mass * 2 * 9.81 * Math.sin(a / 57.3) * .5 * h / (.7 * h)).toFixed(0)} kN across`);

console.log('\nSTERN OUT: keel height above the sea at the after perpendicular'); for (const m of [120, 140, 150, 157, 160, 165, 170]) console.log(`  ${clock(m * 60)}  ${(-sea(0, 0, m * 60)).toFixed(1)} m; keel leaves the water at x ${(() => { for (let x = 0; x < 260; x++) if (sea(x, 0, m * 60) > 0) return x; })()}`);
