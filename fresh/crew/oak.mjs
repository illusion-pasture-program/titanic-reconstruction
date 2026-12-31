// Is the wood of several objects one wood? The propmaster's, beside the gate.
//
//   node fresh/crew/oak.mjs <name> ... [--wood oak]
//
// The gate sees to it that every stuff comes from the store. It cannot see how
// the stuff is laid on, and that is where a carving made from a height map goes
// wrong: its coordinates come from the picture, so the grain is magnified,
// squeezed, or runs across. For each object this tells
//
//   stuffs   which woods, and the area of each. Another wood is a fault.
//   scale    metres of wood to one unit of the sheet: 1 is true. The middle
//            value and the range of the middle four fifths. A slope cut into a
//            board stretches a little, as in real wood.
//   grain    how much of the area has its grain along x (out), y, z (up).
//   wear     the step of wear the object is made in. All should have the same.
//
// Ends with 1 when any object has a fault.
import {pathToFileURL} from 'node:url';
import {Ship} from '../ship/core.mjs';
import {SETTINGS, loadProps} from '../ship/props.mjs';
import {grained, names} from './grain.mjs';

const FAMILY = {oak: ['oak', 'oak-carved', 'oak-plain', 'oak-dark']};
const bare = m => m.replace(/^store\//, '').replace(/~\d+$/, '');

// A ship with one thing in it -> Map material -> {area, scale: [lo, mid, hi], along: [x, y, z]}
export function laid(ship) {
  const NAMES = names();
  const {pos, uv, idx, vmat} = ship, by = new Map();
  for (let t = 0; t < idx.length; t += 3) {
    const [i, j, k] = [idx[t], idx[t + 1], idx[t + 2]], m = NAMES[vmat[i]]; if (!m || !grained(m)) continue;
    const e1 = [0, 1, 2].map(q => pos[j * 3 + q] - pos[i * 3 + q]), e2 = [0, 1, 2].map(q => pos[k * 3 + q] - pos[i * 3 + q]);
    const a = Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]) / 2; if (a < 1e-10) continue;
    const u1 = uv[j * 2] - uv[i * 2], v1 = uv[j * 2 + 1] - uv[i * 2 + 1], u2 = uv[k * 2] - uv[i * 2], v2 = uv[k * 2 + 1] - uv[i * 2 + 1], d = u1 * v2 - u2 * v1;
    const row = by.get(m) ?? by.set(m, {area: 0, none: 0, list: [], along: [0, 0, 0]}).get(m); row.area += a;
    if (Math.abs(d) < 1e-14) { row.none += a; continue; }
    const g = e1.map((v, q) => (e2[q] * u1 - v * u2) / d), l = Math.hypot(...g), w = g.map(Math.abs);
    row.list.push([l, a]); row.along[w.indexOf(Math.max(...w))] += a;
  }
  for (const r of by.values()) {
    r.list.sort((a, b) => a[0] - b[0]); const all = r.list.reduce((s, q) => s + q[1], 0) || 1;
    r.scale = [.1, .5, .9].map(p => { let s = 0; for (const [l, a] of r.list) if ((s += a) >= p * all) return l; return NaN; });
    r.along = r.along.map(v => v / all); delete r.list;
  }
  return by;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2), w = args.indexOf('--wood'), wood = w >= 0 ? args.splice(w, 2)[1] : 'oak', family = FAMILY[wood] ?? [wood];
  SETTINGS.mesh = true; SETTINGS.sheets = 'own';
  const props = await loadProps(), wears = new Map(); let red = 0;
  for (const name of args) {
    const e = props.found.get(name); if (!e || e.error) { console.log(`${name}: ${e ? 'broken. ' + e.error.message : 'not there yet'}`); continue; }
    const ship = new Ship(), made = props.make(ship, name); if (made.error) { console.log(`${name}: broken. ${made.error.message}`); red++; continue; }
    const rows = laid(ship.kinds?.idx?.length ? ship.kinds : ship); wears.set(name, e.def.wear ?? 1);
    console.log(`${name}: wear ${e.def.wear ?? 'as given'}${rows.size ? '' : ', no wood'}`);
    for (const [m, r] of rows) {
      const bad = [];
      if (!family.includes(bare(m))) bad.push(`is not ${wood}`);
      if (r.scale[1] < .8 || r.scale[1] > 1.25) bad.push(`grain ${r.scale[1] > 1 ? 'magnified' : 'squeezed'} ${(r.scale[1] > 1 ? r.scale[1] : 1 / r.scale[1]).toFixed(1)} times`);
      if (r.none > .02 * r.area) bad.push(`${(r.none / r.area * 100).toFixed(0)} % without coordinates`);
      if (bad.length) red++;
      console.log(`  ${m.padEnd(22)} ${r.area.toFixed(3)} m2  scale ${r.scale.map(v => v.toFixed(2)).join(' / ')}  grain x ${(r.along[0] * 100).toFixed(0)} y ${(r.along[1] * 100).toFixed(0)} z ${(r.along[2] * 100).toFixed(0)} %${bad.length ? '  FAULT: ' + bad.join('; ') : ''}`);
    }
  }
  if (new Set(wears.values()).size > 1) { red++; console.log(`FAULT: not one wear: ${[...wears].map(([n, v]) => `${n} ${v}`).join(', ')}`); }
  process.exit(red ? 1 : 0);
}
