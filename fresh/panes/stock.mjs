// Every pane of glass that water can meet, with its place: the side lights from the plan, all else from the
// glass that is drawn (drawn.mjs). A pane knows its middle, its breadth and height, which way is out, its kind
// (glass.mjs), and how it stood that night.
//
//   node fresh/panes/stock.mjs [folder of drawn.json]      counts by kind
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {plan, deckZ} from '../ship/plan.mjs';
import {KINDS, lot} from './glass.mjs';

const OUT = fileURLToPath(new URL('../out/panes/', import.meta.url));
// Which drawn glass is which kind. First that fits. null: not a pane water presses on (glasses on a washstand,
// gratings that borrow the material, lamps, cases, bookcases, ice).
const RULES = [
  [/^(stowage|machinery|ways\/|hull\/ports|purser\/(case|divide|things)|lounge\/bookcase|front\/(morse|roof-lamps)|cabins\/.*obscured)/, null],
  [/^stairs\/aft\/dome|^stairs\/boat\/dome/, 'dome'], [/^upper\/(grand|after)-dome-light|^upper\/.*skylight|^front\/roof-gear|^upper\/fore-skylight/, 'skylight'],
  [/^front\/a-screen|^upper\/a-screen|^front\/a-end-screen/, 'screen-a'], [/^front\/b-side/, 'side-b'], [/^front\/(bridge|cabs)/, 'bridge'],
  [/^front\/quarters|^deck-windows\/(officers|french)/, 'house-cast'],
  [/^front\/entrance-house|^stairs\/(boat|A)\b/, 'hall'],
  [/^(dining\/(sides|reception)|lounge\/windows|smoke\/windows)/, 'room'],
  [/^(front\/b-house|houses\/|deck-windows\/verandas|baths\/gym|lounge\/|smoke\/(after-window|lunettes)|restaurant\/(cafe-walls|promenade)|second-library-walls|second-smoking-walls|deck-walls\/)/, 'room'],
  [/^(stairs\/|dining\/|second-|restaurant\/|baths\/court|baths\/electric)/, 'inner'],
];
const LEADED = /LeadGlass|loungeLead|loungeOval|smokeGlass|smokeDay|artGlass|diningGlass/;

/** The panes. `drawn`: list of drawn.mjs. */
export function stock(drawn = JSON.parse(readFileSync(OUT + 'drawn.json', 'utf8'))) {
  const out = [];
  // Side lights. The glass is smaller than the hole by its ring: _side-light.mjs has .026 all round.
  for (const p of plan.ports) {
    if (p.kind === 'box' && p.d !== 'C') continue; // the coal shoots of F are plate
    const long = p.kind === 'oval', tall = p.kind === 'box', w = p.w - .052, h = long ? .507 : tall ? 2 * p.rz - .06 : p.w - .052, kind = tall ? 'light-tall' : long ? 'light-oval' : p.w > .33 ? 'light-large' : 'light-small';
    out.push({id: 'light ' + p.id, kind, deck: p.d, x: p.x, y: p.y, z: p.z, w, h, round: !long && !tall, axis: 'y', out: p.side, hull: true, open: 0});
  }
  // The rest. Both faces of a thick pane are drawn, and some walls have a sheet to each side: one pane.
  const seen = [];
  for (const s of drawn) {
    const name = s.part + ' ' + s.mat; if (/portInside|portOutside|portDrawn/.test(s.mat)) continue;
    const rule = RULES.find(r => r[0].test(name)); let kind = rule?.[1]; if (!kind) continue; if (LEADED.test(s.mat)) kind = 'leaded';
    const d = [0, 1, 2].map(k => s.hi[k] - s.lo[k]), m = [0, 1, 2].map(k => (s.hi[k] + s.lo[k]) / 2), n = s.n.map(Math.abs), axis = n[2] > .7 || kind === 'dome' ? 'z' : n[0] > n[1] ? 'x' : 'y', across = axis === 'z' ? [d[0], d[1]] : [axis === 'x' ? d[1] : d[0], d[2]];
    if (s.area < .05 || Math.min(...across) < .12) continue;
    if (seen.some(q => q.kind === kind && q.axis === axis && Math.hypot(q.m[0] - m[0], q.m[1] - m[1], q.m[2] - m[2]) < .12)) continue; seen.push({m, kind, axis});
    const sign = axis === 'z' ? 1 : axis === 'x' ? Math.sign(m[0] - 150) || 1 : Math.sign(m[1]) || 1;
    out.push({id: `${s.part.split('/').slice(0, 3).join('/')} ${m.map(v => v.toFixed(2)).join(' ')}`, kind, deck: '', x: m[0], y: m[1], z: m[2], w: across[0], h: across[1], round: false, axis, out: sign, hull: false, open: 0, thin: d[axis === 'x' ? 0 : axis === 'y' ? 1 : 2]});
  }
  // Windows of the plan whose glass is not drawn as a sheet of its own (missed.mjs): in the slice they are holes.
  for (const d in plan.houses) for (const w of plan.houses[d].walls ?? []) {
    const o = w.opening; if (o?.type !== 'window' || o.glass === 'void') continue; const x = (w.p[0] + w.q[0]) / 2, y = (w.p[1] + w.q[1]) / 2, z = deckZ(d, x) + o.sill + o.height / 2, along = Math.abs(w.p[0] - w.q[0]) > Math.abs(w.p[1] - w.q[1]), b = o.end - o.start;
    if (out.some(p => Math.hypot(p.x - x, p.y - y) < .6 && Math.abs(p.z - z) < 1)) continue;
    const cast = o.fitted === 'officers' || o.fitted === 'french' || (d === 'boat' && x > 166 && b < .55) || (d === 'A' && b < .61), kind = d === 'B' && Math.abs(y) > 13 ? 'side-b' : d === 'C' ? 'inner' : cast ? 'house-cast' : 'room';
    out.push({id: `${d}/${w.room} window ${x.toFixed(2)} ${y.toFixed(2)}`, kind, deck: d, x, y, z, w: b - (cast ? .10 : .06), h: o.height - (cast ? .12 : .06), round: false, axis: along ? 'y' : 'x', out: along ? Math.sign(y) || 1 : Math.sign(x - 150), hull: kind === 'side-b', open: 0, plan: true});
  }
  // Boat 4 was filled through the windows of A under it, let down for the ladies (Lightoller; Gracie; Mrs Ryerson).
  const four = plan.boats.find(b => b.id === '4'); if (four) for (const p of out) if (p.kind === 'screen-a' && p.out > 0 && Math.abs(p.x - four.x) < 2.2) p.open = 4800;
  for (const p of out) { p.glass = lot(p.id, 1); p.frame = lot(p.id, 2); }
  return out;
}
if (import.meta.filename === process.argv[1]) {
  const all = stock(process.argv[2] ? JSON.parse(readFileSync(process.argv[2] + '/drawn.json', 'utf8')) : undefined), by = new Map();
  for (const p of all) { const k = `${p.kind} ${p.w.toFixed(2)} x ${p.h.toFixed(2)}`, g = by.get(k) ?? {n: 0, z: [99, -9], x: [999, -9]}; g.n++; g.z = [Math.min(g.z[0], p.z), Math.max(g.z[1], p.z)]; g.x = [Math.min(g.x[0], p.x), Math.max(g.x[1], p.x)]; by.set(k, g); }
  for (const kind of Object.keys(KINDS)) { const mine = [...by].filter(([k]) => k.startsWith(kind + ' ')); console.log(`${kind}: ${mine.reduce((s, [, g]) => s + g.n, 0)}`); for (const [k, g] of mine.sort((a, b) => b[1].n - a[1].n).slice(0, 6)) console.log(`     ${k.slice(kind.length + 1)} m  ${g.n}  x ${g.x.map(v => v.toFixed(0)).join('..')}  z ${g.z.map(v => v.toFixed(1)).join('..')}`); }
  console.log(`${all.length} panes, ${all.filter(p => p.open).length} let down in the night`);
}
