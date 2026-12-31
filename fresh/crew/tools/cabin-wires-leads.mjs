// More leads up the trunks, for the electric heaters of the cabins:
//   node fresh/crew/tools/cabin-wires-leads.mjs C-p=2 C-s=1 ... <electrical.json> --as cabin-wires
//
// The Shipbuilder 1911, p. 303: 48 cables leave the feeder board, up to 61/12 S.W.G., and power and
// heating can be run apart from the lighting; p. 304: they go up two trunkways to a master box at each
// deck. It does not say which cable serves what. The ship has 27 of the 48; how many of the rest are for
// heating is inferred here from the load behind each master box (cabin-wires-runs.mjs) over 520 A.
//
// What lies there stays as it is. A new lead takes a place beside the others that is free, and keeps it
// from the mouth of the tray to its end; only the tray from the trunk to the master box is made wider.
// It reads the other lists by FRESH_RUNS, so that everything is tried against one state of the ship.
import {readFileSync} from 'node:fs';
import {argv, writeFileSync} from './runs-lock.mjs';
import {sidesOf} from '../clash-runs.mjs';
import {entries} from '../../ship/networks.mjs';
import {work} from '../../ship/systems.mjs';
import {clashes} from './runs-clash.mjs';
import {crossings} from './steel-cross.mjs';

const args = argv.slice(2).filter((a, i, l) => a !== '--as' && l[i - 1] !== '--as'), FILE = args.find(a => a.endsWith('.json')), want = args.filter(a => a.includes('=')).map(a => a.split('=')).map(([m, n]) => [m, +n]);
if (!FILE || !want.length) throw Error('which list, and how many for which master box?');
const j = JSON.parse(readFileSync(FILE, 'utf8')), byId = new Map(j.entries.map(e => [e.id, e])), others = entries().filter(e => !byId.has(e.id)), D = .0358 /* outside of one, as electrical-runs.mjs has it */, BEND = .0859;
const len = v => Math.hypot(...v), sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0), more = (p, d, k) => p.map((v, q) => v + d[q] * k), unit = v => { const l = len(v) || 1; return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], rnd = (a, n = 4) => +a.toFixed(n), list = v => v == null ? [] : [v].flat();

// The line of a tray moved to a place in its section. `to`: it leaves the last upright leg for this point.
const frame = t => { const Q = t.path, d = Q.slice(1).map((p, i) => unit(sub(p, Q[i]))), W = sidesOf(Q, t.side); return {Q, d, W, H: d.map((q, i) => cross(q, W[i]))}; };
function beside(tray, [a, b], to) {
  const {Q, d, W, H} = frame(tray), off = i => W[i].map((v, k) => v * a + H[i][k] * b); let n = Q.length - 1; if (to) while (n > 1 && Math.abs(d[n - 1][2]) < .99) n--;
  const out = [more(Q[0], off(0), 1)];
  for (let i = 1; i < n; i++) { const A = more(Q[i], off(i - 1), 1), B = more(Q[i], off(i), 1), c = dot(d[i - 1], d[i]); if (c > .9999) { out.push(B); continue; } const w = sub(A, B), E = 1 - c * c, u = (c * dot(d[i], w) - dot(d[i - 1], w)) / E, v = (dot(d[i], w) - c * dot(d[i - 1], w)) / E; out.push(more(more(A, d[i - 1], u), sub(more(B, d[i], v), more(A, d[i - 1], u)), .5)); }
  if (to) { const e = more(Q[n], off(n - 1), 1); out.push([e[0], e[1], to[2]], to); } else out.push(more(Q[n], off(n - 1), 1));
  return out.map(p => p.map(v => rnd(v)));
}
const placeOf = (tray, e) => { const {Q, W, H} = frame(tray), v = sub(e.path[0], Q[0]); return [dot(v, W[0]), dot(v, H[0])]; };
// Free places in a section w by h, on the pitch of what lies there already.
function free(tray, [w, h], pitch, row) {
  const here = [...byId.values()].filter(e => e.inside === tray.id).map(e => placeOf(tray, e)), o = here[0] ?? [0, 0], out = [];
  for (let c = -8; c <= 8; c++) for (let r = -8; r <= 8; r++) { const x = o[0] + c * pitch, y = o[1] + r * row; if (Math.abs(x) + D > w / 2 + 1e-3 || Math.abs(y) + D / 2 > h / 2 + 1e-3 || here.some(q => Math.abs(q[0] - x) < 2 * D - 1e-3 && Math.abs(q[1] - y) < D - 1e-3)) continue; out.push([x, y]); }
  return out.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
}
const SIZES = [[.10, .05], [.16, .05], [.10, .12], [.10, .20], [.20, .06], [.24, .06], [.24, .12], [.24, .16], [.30, .12], [.30, .16]], area = 2 * Math.PI * (D / 2) ** 2, inside = t => [...byId.values()].filter(e => e.inside === t.id).length;
const all = () => [...others, ...byId.values()], boxes = new Map(), boxOf = e => { let b = boxes.get(e); if (!b) { const p = e.path ?? [e.at, ...Object.values(e.joints ?? {})].filter(Array.isArray), r = Math.max(...[e.size ?? 0].flat()) + .3; b = [0, 1, 2].map(k => [Math.min(...p.map(q => q[k])) - r, Math.max(...p.map(q => q[k])) + r]); boxes.set(e, b); } return b; };
// Only what lies near is asked; with it whatever it names, so that a joint is known as one.
const near = (e, set) => { const B = boxOf(e), s = set.filter(o => o !== e && o.id !== e.id && boxOf(o).every(([a, b], k) => a < B[k][1] && b > B[k][0])), ids = new Set(s.map(o => o.id)); for (const o of [e, ...s]) for (const id of [...list(o.from), ...list(o.to), ...list(o.needs), ...list(o.inside)]) if (id !== e.id && !ids.has(id) && byId.has(id)) { ids.add(id); s.push(byId.get(id)); } return [...s, e]; };
const faults = (e, set = all()) => [...work(e).bad, ...clashes(near(e, set), {only: new Set([e.id])}).map(c => `${c.a} and ${c.b}, ${(c.deep * 1000).toFixed(0)} mm at ${c.at.map(v => v.toFixed(2)).join(' ')}`).filter(t => !/cable\/heat-/.test(t))]; // the feeders of the heaters are laid after this
const old = new Set(clashes(all()).map(c => [c.a, c.b].sort().join(' and '))), notes = [];

const EV = 'Shipbuilder 1911, p0303: 48 cables from the feeder board, up to 61/12; heating apart from lighting', NOTE = 'Lead and return side by side. For the electric heaters of this deck: that a cable serves them alone is inferred, as are size and route.';
for (const [m, n] of want) {
  const master = byId.get('el/master/' + m), tray = byId.get('el/lead/cable/' + m), tee = byId.get('el/trunk/tee-' + m), side = m.at(-1), board = byId.get('el/board'), low = byId.get('el/trunk/low-' + side), up = byId.get('el/trunk/up-' + side), foot = byId.get('el/trunk/tee-up-' + side), below = 'GFE'.includes(m[0]); if (!master || !tray || !tee) throw Error('no master box ' + m);
  const joint = (b, id, p) => { (b.joints ??= {at: b.at})[id.slice('el/feeder/cable/'.length)] = p; boxes.delete(b); }, was = tray.size;
  // The best of the ways offered: free of everything, or the one with the least in its way.
  const best = offers => { let got; for (const e of offers) { const f = faults(e); if (!got || f.length < got.f.length) got = {e, f}; if (!f.length) break; } if (!got) throw Error('no place for a cable of ' + m); return got; };
  for (let q = 0; q < n; q++) {
    const k = list(master.from).length + 1, name = t => `el/feeder/cable/${m}-${k}/${t}`, cable = (t, from, to, T, path, extra) => ({id: name(t), sys: 'el', what: 'cable', size: [.0716, D], hold: {by: 'in the tray', every: 0}, fails: ['wet', 'cut'], serves: master.id, evidence: EV, note: NOTE, from: [from], to: [to], inside: T.id, side: T.side, path, bend: BEND, status: 'inferred', under: .1, laid: 'cabin-wires', ...extra});
    let got; // the tray first: the narrowest in which a place is free, and which itself stands in nothing
    for (const s of SIZES.filter(s => s[0] >= tray.size[0] - 1e-9 && s[1] >= tray.size[1] - 1e-9 && k * area / (s[0] * s[1]) <= .55)) {
      const keep = tray.size, P = free(tray, [s[0] - .01, s[1] - .01], 2 * D, D); if (!P.length) continue; tray.size = s; boxes.delete(tray);
      const f = s === keep || `${s}` === `${keep}` ? [] : [...faults(tray, all().filter(e => e.inside !== tray.id)), ...crossings([tray]).map(c => 'steel ' + c.steel)].filter(t => !/cable\/heat-/.test(t)); if (f.length) { notes.push(`${m}: tray ${s}: ${f.slice(0, 3).join('; ')}`); tray.size = keep; boxes.delete(tray); continue; }
      const g = best(P.map(p => cable(below ? 2 : 3, name(below ? 1 : 2), master.id, tray, beside(tray, p), {needs: [tee.id]}))); if (!got || g.f.length < got.f.length) got = {...g, s}; if (!g.f.length) break; tray.size = keep; boxes.delete(tray); // a wider one may do better
    }
    if (got) { tray.size = got.s; boxes.delete(tray); }
    if (!got) { notes.push(`${m}: NO tray wide enough for lead ${k}`); break; }
    const laid = [got], put = g => { byId.set(g.e.id, g.e); return g.e; }, last = put(got); joint(tee, last.id, last.path[0]); joint(master, last.id, last.path.at(-1)); const lowP = () => free(low, [.45, .29], .074, .036), start = e => { joint(board, e.id, e.path[0]); e.through = byId.get(`el/feeder/cable/${m}-1/1`).through?.map(t => ({...t, at: [e.path[0][0], e.path[0][1], t.at[2]]})); };
    if (below) { const g = best(lowP().map(p => cable(1, 'el/board', tee.id, low, beside(low, p, last.path[0])))); laid.push(g); start(put(g)); joint(tee, g.e.id, g.e.path.at(-1)); }
    else {
      const g = best([...free(up, [.39, .21], .074, .04), ...free(up, [.39, .21], .074, .036)].map(p => { const e = cable(2, name(1), tee.id, {...up}, beside({...up, path: cut(up, tee.at[2])}, p, last.path[0]), {needs: [foot.id]}); return e; })); laid.push(g); put(g); joint(tee, g.e.id, g.e.path.at(-1)); joint(foot, g.e.id, g.e.path[0]);
      const h = best(lowP().map(p => cable(1, 'el/board', foot.id, low, beside({...low, path: cut(low, foot.at[2])}, p, g.e.path[0])))); laid.push(h); start(put(h)); joint(foot, h.e.id, h.e.path.at(-1));
    }
    master.from = [...list(master.from), last.id]; for (const g of laid) if (g.f.length) notes.push(`${g.e.id}: ${g.f.slice(0, 4).join('; ')}`);
  }
  Object.assign(tray, {carries: `${inside(tray)} feeders and returns`, fill: rnd(inside(tray) * area / (tray.size[0] * tray.size[1]), 3)}); notes.push(`${m}: ${list(master.from).length} leads, tray ${was} to ${tray.size}`);
}
// A trunk as far as this height on its last, upright leg.
function cut(t, z) { const p = [...t.path], q = p.at(-1); return [...p.slice(0, -1), [q[0], q[1], z]]; }
for (const s of ['p', 's']) { const t = byId.get('el/trunk/low-' + s), u = byId.get('el/trunk/up-' + s); t.carries = `${inside(t)} feeders and returns laid; room for 24`; t.fill = rnd(inside(t) * area / (.45 * .29), 3); u.carries = u.carries.replace(/^\d+/, inside(u)); u.fill = rnd(inside(u) * area / (.39 * .21), 3); }
for (const c of clashes(all())) if (!old.has([c.a, c.b].sort().join(' and '))) notes.push(`new clash: ${c.a} and ${c.b}, ${(c.deep * 1000).toFixed(0)} mm at ${c.at.map(v => v.toFixed(2)).join(' ')}`);
const {entries: rows, ...top} = j; writeFileSync(FILE, `{\n${Object.entries(top).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join('')}"entries": [\n${[...byId.values()].map(e => JSON.stringify(e)).join(',\n')}\n]}\n`);
console.log(notes.join('\n')); console.log(`${[...byId.keys()].filter(i => /^el\/feeder\/cable\/\w+-[ps]-\d+\/1$/.test(i)).length} of 48 cables leave the board, ${rows.length} entries before, ${byId.size} now`);
