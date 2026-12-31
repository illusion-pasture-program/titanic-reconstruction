// Takes out of the wires of the cabins what no longer fits: node fresh/crew/tools/cabin-wires-prune.mjs [from.json] [to.json]
//
// The ducts and pipes of the other trades still change after cabin-wires-runs.mjs has laid its
// cables, and that takes half an hour. This takes a minute. A cable that touches something, has a
// fault or goes through steel is taken out, with all that hangs on it; its switch, push or heater goes
// from the list too, so that nothing stands there with a wire to nowhere. What went is in `lost`.
// Loads and sizes are worked out again for what stays.
import {readFileSync} from 'node:fs';
import {argv, writeFileSync} from './runs-lock.mjs';
import {LISTS, listOf, overFlights} from '../../ship/networks.mjs';
import {resolve, work} from '../../ship/systems.mjs';
import {clashes} from './runs-clash.mjs';
import {crossings} from './steel-cross.mjs';
import {EACH, FLIGHTS, HEATER, bell, up5, wire} from './cabin-wires-sizes.mjs';
import {CABINS, fittings, onWall} from '../../ship/trades/cabin-wires-rule.mjs';

const OWN = 'electrical-cabins', LIST = new URL(`../runs/${OWN}.json`, import.meta.url), FROM = argv[2] ?? LIST, TO = argv[3] ?? FROM;
const j = JSON.parse(readFileSync(FROM, 'utf8')), others = LISTS.filter(n => n !== OWN).flatMap(n => [...listOf(n).values()]), list = v => v == null ? [] : [v].flat(), r4 = v => +v.toFixed(4);
let own = j.entries; const before = own.length, lost = [];

// A way or line that ends goes from the box or board as well.
const ends = e => e.path ? [e.path[0], e.path.at(-1)] : [], near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < .011;
function tidy() {
  for (let again = true; again;) { again = false; const have = new Set([...others, ...own].map(e => e.id)), feeds = new Set(own.flatMap(e => list(e.from)));
    const stay = own.filter(e => list(e.from).every(id => have.has(id) || id === 'battery') && list(e.to).every(id => have.has(id))
      && !(/^el\/box\//.test(e.id) && !feeds.has(e.id)) && !(['indicator', 'battery'].includes(e.what) && !feeds.has(e.id)) // a battery goes with its board
      // the cable whose own fitting is gone serves only others or nobody
      && !(e.what === 'cable' && /^(signal\/bell\/cable|el\/heater\/cable|el\/switch\/cable)\//.test(e.id) && !feeds.has(e.id)));
    if (stay.length < own.length) { own = stay; again = true; } }
}
// A main that serves a further box has become broader since its bends were set. A flat cable bends
// to half its breadth and .05 (systems.mjs). Whether its legs leave room for that is asked below.
for (const e of own) if (e.path && Array.isArray(e.size)) { const least = r4(Math.max(...e.size) / 2 + .05), wide = b => Array.isArray(b) ? b.map(r => r && Math.max(r, least)) : Math.max(b, least); if (e.bend) e.bend = wide(e.bend); }
// A bed was turned or a wardrobe moved: what stands elsewhere now loses its old wire. Where it only slid
// along its wall, as between other panels, the last leg of the wire slides with it, in the same hollow,
// and so does what branches off that leg. Whether it still goes free of all is asked below.
let followed = 0;
{ const all = [...CABINS.keys()].map(fittings), now = new Map(all.flatMap(f => [...f.switch ? [[`el/switch/${f.id}`, f.switch.at]] : [], ...f.push.map((p, i) => [`signal/bell/push/${f.id}-${i + 1}`, p.at]), ...f.heater ? [[`el/heater/${f.id}`, f.heater.at]] : []])), R = new Map(all.map(f => [f.id, f.R])), ids = new Map(own.map(e => [e.id, e])), move = (p, v) => p.map((c, k) => r4(c + v[k])), eq = (p, q) => Math.hypot(...p.map((v, k) => v - q[k])) < .012;
  for (const e of own) { const to = now.get(e.id), wire = e.joints?.wire; if (!to || !wire || !R.has(e.room)) continue; const v = [to[0] - e.at[0], to[1] - e.at[1], to[2] - e.at[2]], l = Math.hypot(...v); if (l < .002 || l > .3) continue;
    const {b} = onWall(R.get(e.room), to); if (Math.abs(v[0] * b.n[0] + v[1] * b.n[1]) > .004) continue; // off its wall: laid anew
    const c = ids.get(list(e.from)[0]), P = c?.path; if (!P || P.length < 3 || !eq(P.at(-1), wire)) continue;
    const a = P.at(-2), z = P.at(-1), flat = [v[0], v[1], 0], upright = Math.hypot(a[0] - z[0], a[1] - z[1]) < .004; let n = P.length - 1; if (upright) while (n > 1 && Math.hypot(P[n - 1][0] - z[0], P[n - 1][1] - z[1]) < .004) n--;
    const on = q => { for (let i = n + 1; i < P.length; i++) { const s = P[i - 1], t = P[i], w = t.map((x, k) => x - s[k]), L = w.reduce((x, y) => x + y * y, 0) || 1, u = Math.max(0, Math.min(1, q.reduce((x, y, k) => x + (y - s[k]) * w[k], 0) / L)); if (Math.hypot(...q.map((x, k) => x - s[k] - w[k] * u)) < .012) return true; } return false; };
    for (const k of own) if (k.path && list(k.from).includes(c.id) && on(k.path[0])) k.path[0] = move(k.path[0], flat);
    for (let i = n; i < P.length; i++) P[i] = move(P[i], i === P.length - 1 ? v : flat); e.joints.wire = P.at(-1); e.at = to.slice(0, 3).map(r4); followed++; }
  const gone = own.filter(e => /^(el\/switch|el\/heater|signal\/bell\/push)\/(?!cable)/.test(e.id) && !(now.has(e.id) && Math.hypot(...now.get(e.id).slice(0, 3).map((v, k) => v - e.at[k])) < .02)).map(e => e.id);
  for (const id of gone) lost.push(`${id}: it stands elsewhere now`); own = own.filter(e => !gone.includes(e.id)); tidy(); }
// ENDS=<what networks.mjs --part cabin-wires says>: a cable that is drawn to an end in sight goes, where the wall it should run into is not drawn.
if (process.env.ENDS) { const open = [...new Set([...readFileSync(process.env.ENDS, 'utf8').matchAll(/^ *\d+ +(?:open|step) +passages\/cabin-wires\/[\w/]+ +(\S+)/gm)].map(m => m[1]))].filter(id => own.some(e => e.id === id)); for (const id of open) lost.push(`${id}: it ends in sight, no wall is drawn there`); own = own.filter(e => !open.includes(e.id)); tidy(); }
for (let round = 0; round < 12; round++) {
  const ids = new Set(own.map(e => e.id)), all = [...others, ...own], out = new Map(), say = (id, why) => ids.has(id) && !out.has(id) && out.set(id, why);
  for (const t of resolve(all).faults) { const id = t.split(': ')[0]; if (ids.has(id)) say(id, t.slice(id.length + 2)); }
  for (const c of clashes(all, {only: ids})) { const a = ids.has(c.a), b = ids.has(c.b); if (a && b && (out.has(c.a) || out.has(c.b))) continue; say(a ? c.a : c.b, `touches ${a ? c.b : c.a} by ${(c.deep * 1000).toFixed(0)} mm`); }
  for (const c of crossings(own.filter(e => e.path))) say(c.run, 'through ' + c.steel);
  for (const c of overFlights(FLIGHTS, own)) say(c.run, 'in the way on the stair ' + c.flight);
  if (!out.size) break; for (const [id, why] of out) lost.push(`${id}: ${why}`); own = own.filter(e => !out.has(e.id)); tidy();
}
// A cable stays where it lies when a push behind it is gone, but serves one fewer.
const kids = new Map(); for (const e of own) for (const id of list(e.from)) (kids.get(id) ?? kids.set(id, []).get(id)).push(e);
const at = new Map(own.map(e => [e.id, e])), serves = new Map(), count = id => serves.get(id) ?? serves.set(id, (kids.get(id) ?? []).reduce((s, e) => s + (e.what === 'cable' || e.what === 'box' ? count(e.id) : 1), 0)).get(id); // a feeder may go on from one box to the next
for (const e of own) {
  if (/^signal\/bell\/cable\//.test(e.id)) { e.serves = count(e.id); e.size = bell(e.serves); }
  if (/^el\/heater\/cable\//.test(e.id)) { e.serves = count(e.id); e.amps = r4(e.serves * HEATER); e.size = up5(2 * wire(e.amps)); }
  if (/^el\/switch\/cable\//.test(e.id)) { e.serves = count(e.id); e.amps = r4(e.serves * 1.2); e.size = Math.min(.019, up5(2 * wire(Math.max(1, e.amps)))); }
}
for (const e of own) {
  if (/^el\/box\//.test(e.id)) { const own1 = (kids.get(e.id) ?? []).filter(c => !/^el\/feeder\//.test(c.id)); e.heaters = own1.reduce((s, c) => s + count(c.id), 0); e.amps = r4(e.heaters * HEATER); const tops = (kids.get(e.id) ?? []).flatMap(ends); e.joints = Object.fromEntries(Object.entries(e.joints).filter(([k, p]) => k === 'in' || tops.some(q => near(p, q)))); e.ways = Object.keys(e.joints).filter(k => /^way/.test(k)).length; const f = at.get(list(e.from)[0]); if (f) f.amps = r4(count(e.id) * HEATER); }
  if (e.what === 'indicator') { const tops = (kids.get(e.id) ?? []).flatMap(ends); e.windows = count(e.id); e.joints = Object.fromEntries(Object.entries(e.joints).filter(([k, p]) => k === 'battery' || tops.some(q => near(p, q)))); const pushes = own.filter(p => p.what === 'push' && (() => { let q = p; while (q && q.what !== 'indicator') q = at.get(list(q.from)[0]); return q === e; })()); e.rooms = [...new Set(pushes.map(p => p.room))]; if (e.windows > EACH) throw Error(e.id + ' has too many windows'); }
}
const n = re => own.filter(e => re.test(e.id)).length, sum = {pushes: n(/^signal\/bell\/push\//), boards: n(/^signal\/bell\/board\//), switches: n(/^el\/switch\/(?!cable)/), heaters: n(/^el\/heater\/(?!cable)/), 'heater boxes': n(/^el\/box\//), entries: own.length, metres: Math.round(own.filter(e => e.path).reduce((s, e) => s + work(e).length, 0))};
writeFileSync(TO, `{"who":"cabin-wires","note":${JSON.stringify(j.note)},"sum":${JSON.stringify(sum)},"lost":${JSON.stringify([...j.lost, ...lost])},"entries":[\n${own.map(e => JSON.stringify(e)).join(',\n')}\n]}\n`);
console.log(sum, `${followed} fittings slid along their wall, ${before - own.length} entries taken out for ${lost.length} reasons`); console.log(lost.slice(0, 20).join('\n'));
