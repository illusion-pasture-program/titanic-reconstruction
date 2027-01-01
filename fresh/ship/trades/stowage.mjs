// Cargo, mail, baggage and stores in their rooms: every drawn stack of the account
// (crew/runs/stowage.json) at its place (crew/runs/stowage-places.json), one part for each,
// named stowage/<stack>. So a click gives the stack, the stack its lines, a line its source:
//   node fresh/crew/tools/stowage-account.mjs at <stack>
// Nothing is decided here. Shapes: props/stow.mjs. Evidence: crew/props/stow.md.
//
// Drawn in every build; FRESH_STOWAGE=0 leaves it out. While it had to be asked for, three builds
// and the website went out with empty holds (31 December 2026).
import {readFileSync} from 'node:fs';
import {roomOf, itemsIn, plan, above, deckZ, inside} from '../plan.mjs';
import {place} from '../core.mjs';
import {furnish as fitting} from '../furnish.mjs';
import {take} from '../claims.mjs';
import {STAYS, DUNNAGE as D, tiers} from '../../crew/tools/stowage-place.mjs';
import {listAt} from '../../crew/tools/stowage-account.mjs';
import {columns} from '../props/stow.mjs';

const ON = process.env.FRESH_STOWAGE !== '0', read = n => JSON.parse(readFileSync(listAt(n), 'utf8'));
const seedOf = id => [...id].reduce((v, c) => (v * 31 + c.charCodeAt(0)) % 7, 0) % 3;
const HOLD = {'tank-cargo-reserve-coal-port': 'no3', 'tank-cargo-reserve-coal-starboard': 'no3', 'tank-no2-hold-port': 'no2', 'tank-no2-hold-starboard': 'no2', 'tank-no1-cargo-hold': 'no1'};
const MAIL = {'g-post-office': 'baths/mail/post-office', 'orlop-mail': 'baths/mail/orlop-mail'};
// Rooms whose things on the plan are furniture, not goods: they stay as they are.
const LEAVE = new Set(['g-registered-letter-room', 'orlop-stewards-work', 'orlop-fore-store', 'g-paint']);
const homeOf = id => HOLD[id] ? 'machinery-hold-' + HOLD[id] : MAIL[id] ?? `cabins/${roomOf(id).d}/${id}`;

let account, places; const data = () => { account ??= read('stowage.json'); places ??= read('stowage-places.json'); return account.stacks.filter(s => s.verdict === 'drawn'); };
export function before() {
  if (!ON) return; const ids = [...new Set(data().map(s => s.room))];
  for (const k of new Set(ids.map(i => HOLD[i]).filter(Boolean))) take('stowage', 'machinery-cargo-' + k);
  for (const i of ids) if (MAIL[i]) take('stowage', MAIL[i] + '/fittings'); else if (!HOLD[i] && !LEAVE.has(i) && itemsIn(i).length) take('stowage', homeOf(i) + '#things');
}

// --- marks: letters of straight strokes, as a brush leaves them behind a stencil -----------
// In a box 4 broad and 6 high. Drawn as thin ink on the board, so they are sharp at any distance.
const STROKES = {A: '0,0 2,6 4,0|.8,2 3.2,2', B: '0,0 0,6 3,6 3.7,4.6 3,3.2 0,3.2|3,3.2 4,1.6 3,0 0,0', C: '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1', D: '0,0 0,6 2.6,6 4,4.4 4,1.6 2.6,0 0,0', E: '4,6 0,6 0,0 4,0|0,3 3,3', F: '4,6 0,6 0,0|0,3 3,3', G: '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1 4,2.8 2.4,2.8', H: '0,0 0,6|4,0 4,6|0,3 4,3', I: '2,0 2,6', J: '3.4,6 3.4,1 2.4,0 1,0 .2,1.2', K: '0,0 0,6|4,6 .4,2.8|1.6,3.8 4,0', L: '0,6 0,0 4,0', M: '0,0 0,6 2,2 4,6 4,0', N: '0,0 0,6 4,0 4,6', O: '1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0', P: '0,0 0,6 3,6 4,4.6 3,3 0,3', Q: '1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0|2.4,1.6 4.2,-.4', R: '0,0 0,6 3,6 4,4.6 3,3 0,3|1.8,3 4,0', S: '4,5 3,6 1,6 0,5 0,3.9 4,2.1 4,1 3,0 1,0 0,1', T: '0,6 4,6|2,6 2,0', U: '0,6 0,1 1,0 3,0 4,1 4,6', V: '0,6 2,0 4,6', W: '0,6 1,0 2,4 3,0 4,6', X: '0,0 4,6|0,6 4,0', Y: '0,6 2,3 4,6|2,3 2,0', Z: '0,6 4,6 0,0 4,0', '&': '4,0 .8,4.6 1.6,6 2.6,5.2 0,1.6 1,0 2.4,0 4,2.4',
  0: '1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0', 1: '1,5 2,6 2,0', 2: '0,5 1,6 3,6 4,5 4,3.8 0,0 4,0', 3: '0,6 4,6 2,3.6 4,2.2 4,1 3,0 1,0 0,1', 4: '3,0 3,6 0,1.8 4,1.8', 5: '4,6 .4,6 0,3.4 3,3.4 4,2.4 4,1 3,0 0,0', 6: '3.4,6 1,4.4 0,2 1,0 3,0 4,1 4,2.2 3,3.2 .6,3.2', 7: '0,6 4,6 1.4,0', 8: '1,3.2 0,4.4 1,6 3,6 4,4.4 3,3.2 1,3.2 0,1.6 1,0 3,0 4,1.6 3,3.2', 9: '.6,0 3,1.6 4,4 3,6 1,6 0,5 0,3.8 1,2.8 3.4,2.8'};
const PATHS = Object.fromEntries(Object.entries(STROKES).map(([k, v]) => [k, v.split('|').map(l => l.split(' ').map(p => p.split(',').map(Number)))]));
function brush(g, P, a, b, w) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) return; const e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-e[1] * w / 2, e[0] * w / 2], q = [a[0] - e[0] * w * .3 - n[0], a[1] - e[1] * w * .3 - n[1]], o = P(...q), du = P(q[0] + e[0] * (l + w * .6), q[1] + e[1] * (l + w * .6)).map((v, i) => v - o[i]), dv = P(q[0] + 2 * n[0], q[1] + 2 * n[1]).map((v, i) => v - o[i]); g.quad(o, du, dv, {step: 9}); }
// A line of letters about (x, y), `h` high.
function write(g, P, text, x, y, h) { const k = h / 6, step = 5.6 * k; let u = x - (text.length * step - 1.6 * k) / 2; for (const c of text) { for (const l of PATHS[c] ?? []) for (let i = 1; i < l.length; i++) brush(g, P, [u + l[i - 1][0] * k, y - h / 2 + l[i - 1][1] * k], [u + l[i][0] * k, y - h / 2 + l[i][1] * k], h * .15); u += step; } }
// The mark of a lot. The manifest names consignees but no marks: initials in a diamond is
// how such marks were made (crew/props/stow.md), these ones are by rule.
export const markOf = line => { const w = (line.owner ?? '').replace(/\(.*?\)|["'.,]/g, ' ').split(/\s+/).filter(v => v && !/^(co|and|of|the|bros?|inc|ltd|sons?|company|order|to|for|de|la)$/i.test(v)), t = w.map(v => v === '&' ? '&' : v[0].toUpperCase()).filter(v => PATHS[v]).join('').replace(/^&|&$/g, '').slice(0, 4); return t && !/^order/i.test(line.owner ?? '') ? t : null; };
function mark(g, P, w, h, line, no) {
  const t = markOf(line) ?? line.id.replace(/\D/g, '').replace(/^0+/, ''), k = Math.min(h * .40, w * .30), d = [[0, k * .62], [k, 0], [0, -k * .62], [-k, 0]].map(([x, y]) => [x, y + h * .10]);
  for (let i = 0; i < 4; i++) brush(g, P, d[i], d[(i + 1) % 4], .013); write(g, P, t, 0, h * .10, k * Math.min(.42, 1.35 / t.length)); if (h > .3) write(g, P, 'NEW YORK', 0, -h * .29, Math.min(.05, h * .1)); write(g, P, String(no), w * .30, h * .33, Math.min(.05, h * .12));
}

// Goods behind shut walls: the page draws them only for one who stands in the room or near a
// way into it (`shut` in app/forms.ts). A way: its middle and from how far one sees in by it.
export function closed(room) {
  const r = roomOf(room), [x0, y0, x1, y1] = r.box, f = Math.min(r.floor(x0), r.floor(x1)), top = Math.max(r.floor(x0), r.floor(x1)) + r.height, ways = [], decks = [r.d, above(r.d), ...(r.d === 'tankTop' ? ['orlop'] : [])];
  for (const w of r.walls) for (const o of w.openings ?? []) { const t = (o.a + o.b) / 2 / w.length, x = w.p[0] + (w.q[0] - w.p[0]) * t, y = w.p[1] + (w.q[1] - w.p[1]) * t; ways.push([x, y, r.floor(x) + 1, o.type === 'loading' ? 14 : 7]); }
  for (const c of plan.cuts) if (decks.includes(c.deck) && /cargo|stairs|well/.test(c.kind) && c.b > x0 && c.a < x1 && c.hi > y0 && c.lo < y1) { const x = (c.a + c.b) / 2; ways.push([x, (c.lo + c.hi) / 2, deckZ(c.deck, x) + .5, c.kind === 'stairs' ? 7 : 12]); }
  if (!ways.length) ways.push([(x0 + x1) / 2, (y0 + y1) / 2, f + r.height / 2, 9]); // no way known: from near it is drawn
  // Her side falls outward as it rises, and a hold's outline is that of its floor: over the cargo one stands outside of it.
  const flare = r.d === 'tankTop' ? 1.6 : 0, out = y => Math.abs(y) > 2 ? y + Math.sign(y) * flare : y;
  const v = a => Math.round(a * 1000) / 1000; return {kind: 'prop/stow@', lo: [x0 - .05, out(y0) - .05, f - .2].map(v), hi: [x1 + .05, out(y1) + .05, top + .3].map(v), ring: r.ring.map(([x, y]) => [v(x), v(out(y))]), ways: ways.map(w => w.map(v))};
}

export default function stowage(s) {
  if (!ON) return; const all = data(), kinds = Object.fromEntries(account.kinds.map(k => [k.id, k])), lines = new Map(account.lines.map(l => [l.id, l])), by = Map.groupBy(all, t => t.room), report = {stacks: 0, packages: 0, marks: 0};
  s.part({id: 'stowage', name: 'Cargo, mail, baggage and stores', parent: 'ship', material: 'store/pine', evidence: 'crew/briefs/stowage.md: the manifest as retyped for the hearing on H.R. 3272, 1985, and the lists of stores', status: 'inferred', note: 'The goods are those of the lists. In which room and stack each stood is a rule of ours: no stowage plan is known.'});
  for (const [room, stacks] of by) {
    const r = roomOf(room), home = homeOf(room), region = s.byId.get(home)?.region ?? (HOLD[room] ? 'machinery' : 'cabins-' + r.d), base = 'stowage/' + room, boxes = stacks.map(t => { const [x, y, z, turn, level] = places[t.id], k = kinds[t.pack], l = t.grid[0] * k.size[0] / 2, b = t.grid[1] * k.size[1] / 2; return {t, k, x, y, z, turn, level, hx: Math.abs(Math.sin(turn)) > .5 ? b : l, hy: Math.abs(Math.sin(turn)) > .5 ? l : b, high: tiers(t) * k.size[2]}; });
    (s.shut ??= []).push(closed(room)); const bears = new Set(stacks.map(t => places[t.id][5]).filter(Boolean));
    s.part({id: base, name: `Goods in: ${r.name}`, parent: 'stowage', region, material: 'store/pine-scrubbed', evidence: 'crew/briefs/stowage.md', status: 'inferred', note: 'Battens under the goods and rails for meat: usual practice of the time.'}, g => {
      for (const b of boxes) {
        if (b.k.form === 'meat') { // flat bars under the beams, on which the hooks run
          g.mat('store/iron-scale'); const n = b.t.grid[1], z = b.z + b.high; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * b.k.size[1]; if (b.turn) g.box([b.x - o - .006, b.y - b.hy - .1, z - .01], [b.x - o + .006, b.y + b.hy + .1, z + .04], {step: 9}); else g.box([b.x - b.hx - .1, b.y + o - .006, z - .01], [b.x + b.hx + .1, b.y + o + .006, z + .04], {step: 9}); }
          g.mat('store/pine-scrubbed'); continue;
        }
        if (b.k.form === 'bin' || b.k.form === 'opensack') continue; // on their own feet
        const along = b.hx > b.hy, n = Math.max(2, Math.round(Math.max(b.hx, b.hy) / .4)); // battens across the shorter way
        for (let i = 0; i < n; i++) { const o = (i / (n - 1) - .5) * 2 * ((along ? b.hx : b.hy) - .09); if (along) g.box([b.x + o - .04, b.y - b.hy - .02, b.z - D], [b.x + o + .04, b.y + b.hy + .02, b.z], {step: 9, skip: '-z'}); else g.box([b.x - b.hx - .02, b.y + o - .04, b.z - D], [b.x + b.hx + .02, b.y + o + .04, b.z], {step: 9, skip: '-z'}); }
      }
      // What the plan has here besides goods, and what the old drawing went away with.
      if (!HOLD[room] && !LEAVE.has(room)) for (const i of itemsIn(room)) if (STAYS.test(i.kind) && !/^e-potato/.test(room)) furnish(g, i, r.floor(i.x) + .004, room);
      const car = boxes.find(b => b.k.form === 'carcase'); if (car) lash(g, car);
      // In the holds: ropes over what stands high, and loose dunnage left on top. In the stores: a
      // board or two leaning where men have been at work. Usual practice; no picture, no source for the number.
      for (const [i, b] of boxes.entries()) {
        const flat = b.t.n % (b.t.grid[0] * b.t.grid[1]) === 0 && !b.t.started && !bears.has(b.t.id), boxy = /case|bale|bundle|crate|sack|roll/.test(b.k.form) && b.k.form !== 'carcase';
        if (CARGO.test(room) && boxy && flat) { if (b.high > .9) lash(g, b, true); else if (i % 2) loose(g, b, i); }
        else if (!CARGO.test(room) && b.t.started && !b.level) lean(g, b, boxes, r);
      }
      if (room === 'g-post-office') sorted(g, r); if (room === 'orlop-specie-room') plated(g, r);
    });
    for (const b of boxes) {
      const {t, k} = b, L = t.of.map(([id]) => lines.get(id)), what = [...new Set(L.map(l => l.what))], seed = seedOf(t.id);
      s.part({id: 'stowage/' + t.id, name: `${t.n} x ${k.name}: ${what.slice(0, 4).join(', ')}${what.length > 4 ? ' and other goods' : ''}`, parent: base, region, material: 'store/pine', evidence: [...new Set(L.map(l => `${l.source}, line ${l.id}`))].slice(0, 6).join('; '), status: 'inferred', note: `Stack ${t.id}. Count: ${[...new Set(L.map(l => l.status))].join('; ')}. Weight of one: ${k.weightStatus}. Place in the ship: invented by rule. Marks: by rule, the manifest gives names only.`}, g => {
        g.put('prop/stow', b.x, b.y, b.z, b.turn, {with: {pack: t.pack, grid: t.grid.join('x'), n: t.n, seed, ...(t.started && {started: 1})}}); report.stacks++; report.packages += t.n; report.marks += marks(g, b, boxes, L.length ? id => lines.get(id) : null);
      });
    }
  }
  if (process.env.STOWAGE) console.log(JSON.stringify(report));
}

// One mark on each side of a stack that one can stand before, on a case at the height of the eyes.
function marks(g, b, boxes, line) {
  const {t, k} = b; if (!['case', 'smallcase', 'carcase'].includes(k.form)) return 0; const [nx, ny] = t.grid, per = nx * ny, [L, B, H] = k.size, c = Math.cos(b.turn), s = Math.sin(b.turn); let n = 0;
  if (!t.of.some(([id]) => line(id).group === 'cargo')) return 0; g.mat('store/ink-black');
  for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
    const hx = nx * L / 2, hy = ny * B / 2, out = ax ? [0, sg] : [sg, 0], w = [out[0] * c - out[1] * s, out[0] * s + out[1] * c], reach = ax ? hy : hx, p = [b.x + w[0] * (reach + .3), b.y + w[1] * (reach + .3)];
    if (boxes.some(o => o !== b && Math.abs(p[0] - o.x) < o.hx && Math.abs(p[1] - o.y) < o.hy && o.z < b.z + 1 && o.z + o.high > b.z + .5)) continue;
    const across = ax ? nx : ny, m = across >> 1, i = ax ? m : sg > 0 ? nx - 1 : 0, j = ax ? (sg > 0 ? ny - 1 : 0) : m, tall = columns(t, seedOf(t.id))[j * nx + i], l = Math.min(tall - 1, Math.max(0, Math.round((1.35 - (b.level ? b.high : 0)) / H - .5))), at = (l * per + j * nx + i) % t.n; if (l < 0) continue;
    let q = at; const [id, from] = t.of.find(([, a, z]) => (q -= z - a + 1) < 0) ?? t.of[0], wide = ax ? L : B, u = [-out[1], out[0]], o = (ax ? (i - (nx - 1) / 2) * L : (j - (ny - 1) / 2) * B), base = ax ? [o, sg * (hy + .009)] : [sg * (hx + .009), o];
    const P = (x, y) => { const X = base[0] + u[0] * x, Y = base[1] + u[1] * x; return [b.x + X * c - Y * s, b.y + X * s + Y * c, b.z + l * H + H / 2 + y]; };
    if (k.form === 'carcase') mark(g, P, 1.8, 1.2, line(id), 1); else mark(g, P, wide, H, line(id), from + ((at * 7) % Math.max(1, t.n))); n++;
  }
  return n;
}
const CARGO = /^(tank-|lower-orlop|orlop-cargo|orlop-aft-cargo)/;
// Sawn boards, 25 mm thick: left lying on a low stack, or leaning against one that was started.
function loose(g, b, i) { g.mat('store/pine-scrubbed'); const l = Math.min(1.5, Math.max(b.hx, b.hy) * 1.7) / 2, z = b.z + b.high; for (let k = 0; k <= i % 3; k++) g.at(place(b.x + (k - .5) * .17, b.y + (k - 1) * .12, z + .002 + (k === 2 ? .026 : 0), (b.hx > b.hy ? 0 : Math.PI / 2) + [.05, -.09, .7][k]), () => g.box([-l, -.07, 0], [l, .07, .025], {step: 9})); }
function lean(g, b, boxes, r) {
  for (const [ax, sg] of [[1, 1], [1, -1], [0, 1], [0, -1]]) {
    const reach = ax ? b.hy : b.hx, side = (ax ? b.hx : b.hy) * .45, at = (o, out, z) => ax ? [b.x + o, b.y + sg * (reach + out), z] : [b.x + sg * (reach + out), b.y + o, z], p = at(side, .45, 0), q = at(-side, .45, 0); if (![p, q].every(v => inside(r.ring, v[0], v[1])) || boxes.some(o => o !== b && [p, q].some(v => Math.abs(v[0] - o.x) < o.hx + .1 && Math.abs(v[1] - o.y) < o.hy + .1))) continue;
    const f = r.floor(b.x) + .006, h = Math.min(1.35, b.high * .8); g.mat('store/pine-scrubbed');
    for (const [o, w, out, up] of [[side, .15, .26, h], [side - .19, .11, .20, h * .86]]) { const a = at(o - w / 2, out + .02, f), e = at(o + w / 2, out + .02, f), t = at(o - w / 2, .034, f + up), du = e.map((v, i) => v - a[i]), dv = t.map((v, i) => v - a[i]), n = at(0, .025, 0).map((v, i) => v - at(0, 0, 0)[i]), back = [0, 1, 2].map(i => a[i] - n[i]); slab(g, a, du, dv, n, back); }
    return;
  }
}
function slab(g, a, du, dv, n, back) {
  const cross = du[0] * dv[1] * n[2] - du[1] * dv[0] * n[2] + du[1] * dv[2] * n[0] - du[2] * dv[1] * n[0] + du[2] * dv[0] * n[1] - du[0] * dv[2] * n[1], F = (o, u, v) => g.quad(...(cross > 0 ? [o, u, v] : [o, v, u]), {step: 9}), plus = (...v) => [0, 1, 2].map(i => v.reduce((s, w) => s + w[i], 0)), minus = v => v.map(w => -w);
  F(a, du, dv); F(back, dv, du); F(back, n, dv); F(plus(a, du), minus(n), dv); F(plus(a, dv), du, minus(n)); F(back, du, n);
}
// The specie room was a box of steel: an account of 1912 has plate two inches thick on walls, roof
// and floor in a British liner (The Railway Conductor, September 1912, p. 650). The plate is the
// wall of the room; here its butt straps and the angle at the foot and the head, with one row of rivets.
function plated(g, r) {
  g.mat('rivetsSteel'); const f = r.floor(r.mid[0]) + .006, H = r.height - .03, T = .011, HEADS = 1.3, W = .095, P = .117 /* of the drawn heads */, c = [r.box[0] + r.box[2], r.box[1] + r.box[3]].map(v => v / 2);
  for (const w of r.walls) {
    const e = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], left = (c[0] - w.p[0]) * -e[1] + (c[1] - w.p[1]) * e[0] > 0 ? 1 : -1, n = [-e[1] * left, e[0] * left], ways = w.openings.map(o => [o.a - .1, o.b + .1]), at = (a, z, o) => [w.p[0] + e[0] * a + n[0] * (.05 + o), w.p[1] + e[1] * a + n[1] * (.05 + o), f + z];
    // A bar from (a, z) to (b, y), its face to the room and its two long edges.
    const bar = (a, b, z, y) => { const up = b - a < y - z, l = up ? y - z : b - a, wide = up ? b - a : y - z, uv = (s, t) => [s * HEADS, P / 2 + (t - wide / 2) * HEADS], E = (k, d) => [e[0] * k * d, e[1] * k * d, 0];
      // A face that looks along m, whichever way its two sides are given.
      const face = (o, du, dv, m, opt) => { const s = m[0] * (du[1] * dv[2] - du[2] * dv[1]) + m[1] * (du[2] * dv[0] - du[0] * dv[2]) + m[2] * (du[0] * dv[1] - du[1] * dv[0]); if (s > 0) g.quad(o, du, dv, opt); else g.quad(o.map((v, i) => v + dv[i]), du, dv.map(v => -v), opt.uv ? {...opt, uv: (s, t) => opt.uv(s, wide - t)} : opt); }, out = [n[0] * T, n[1] * T, 0];
      if (up) { face(at(a, z, T), [0, 0, l], E(1, wide), [...n, 0], {step: .8, uv}); face(at(a, z, 0), [0, 0, l], out, E(-1, 1), {step: 9}); face(at(b, z, 0), [0, 0, l], out, E(1, 1), {step: 9}); }
      else { face(at(a, z, T), E(1, l), [0, 0, wide], [...n, 0], {step: .8, uv}); face(at(a, z < 1 ? y : z, 0), E(1, l), out, [0, 0, z < 1 ? 1 : -1], {step: 9}); } };
    const k = Math.max(1, Math.round((w.length - .1) / .93)); for (let i = 0; i <= k; i++) { const m = .05 + W / 2 + .012 + (w.length - .1 - W - .024) * i / k; if (!ways.some(([a, b]) => m > a - W / 2 && m < b + W / 2)) bar(m - W / 2, m + W / 2, W, H - W); }
    let a = .06; for (const [p, q] of [...ways, [w.length - .06, 0]]) { if (p - a > .2) bar(a, p, 0, W); a = q; } bar(.06, w.length - .06, H - W, H);
  }
}
// The sorting under way, after the picture of the sea post office of Oceanic: bundles tied with
// string and loose letters on the staff table and at the foot of the pigeon holes.
function sorted(g, r) {
  const rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
  for (const [q, i] of itemsIn('g-post-office').filter(i => /sorting|staffTable/.test(i.kind)).entries()) {
    const desk = i.kind === 'sorting', L = i.length / 2 - .14, z = r.floor(i.x) + .004 + (desk ? .842 : .802), c = Math.cos(i.angle), s = Math.sin(i.angle), n = desk ? 9 : 16;
    for (let k = 0; k < n; k++) {
      const u = -L + 2 * L * (k + .5) / n + rnd(q, k) * .04, v = desk ? .13 + rnd(k, q) * .10 : rnd(k, q + 9) * .25, heap = (k * 5 + q) % 3 === 0, h = heap ? .05 + .03 * rnd(q + 3, k) : .004 + .008 * (k % 3), turn = i.angle + rnd(q + 7, k) * (heap ? .3 : 1.4);
      g.at(place(i.x + u * c - v * s, i.y + u * s + v * c, z + k * .0004, turn), () => { g.mat(k % 5 === 1 ? 'bathsPaperBlue' : 'store/paper-cream'); g.box([-.075, -.048, 0], [.075, .048, h], {step: 9, skip: '-z'}); if (heap) { g.mat('store/rope-manila'); g.box([-.0765, -.002, 0], [.0765, .002, h + .0015], {step: 9, skip: '-z'}); g.box([-.002, -.0495, 0], [.002, .0495, h + .0015], {step: 9, skip: '-z'}); } });
    }
  }
}
// Four ropes over the boxed car to the deck, and chocks: usual practice, no picture.
function lash(g, b, plain = false) {
  if (plain) { g.mat('store/rope-manila'); const long = b.hx > b.hy, w = long ? b.hy : b.hx, soft = b.k.form === 'sack', o = soft ? .034 : .012, up = soft ? .035 : .012; for (const e of [-.62, .62]) { const P = (v, z) => long ? [b.x + e * b.hx + v * .02, b.y + v, z] : [b.x + v, b.y + e * b.hy + v * .02, z]; g.tube([P(-w - o, b.z - .02), P(-w - o, b.z + b.high - (soft ? .13 : .03)), P(-w * .84, b.z + b.high + (soft ? -.012 : up)), P(-w * .4, b.z + b.high + up), P(w * .4, b.z + b.high + up), P(w * .84, b.z + b.high + (soft ? -.012 : up)), P(w + o, b.z + b.high - (soft ? .13 : .03)), P(w + o, b.z - .02)], .012, 5); } return; }
  g.mat('store/rope-manila'); const long = b.hx > b.hy, h = b.high; for (const e of [-.7, .7]) { const P = (o, z) => long ? [b.x + e * b.hx, b.y + o, z] : [b.x + o, b.y + e * b.hy, z], w = long ? b.hy : b.hx; g.tube([P(-w - .28, b.z - .02), P(-w - .035, b.z + h + .01), P(w + .035, b.z + h + .01), P(w + .28, b.z - .02)], .012, 6); }
  g.mat('store/pine'); for (const e of [-1, 1]) for (const o of [-.6, .6]) { const [x, y] = long ? [b.x + e * (b.hx + .07), b.y + o * b.hy] : [b.x + o * b.hx, b.y + e * (b.hy + .07)]; g.box([x - .06, y - .06, b.z - D], [x + .06, y + .06, b.z + .08], {step: 9}); }
}
// The few pieces of furniture of the stores, in the size of the plan.
function furnish(g, i, z, room) {
  if (MAIL[room]) { const k = {sorting: 'baths/sorting-rack', staffTable: 'baths/mail-table'}[i.kind]; if (k) g.put(k, i.x, i.y, z, i.angle); return; }
  const c = Math.cos(i.angle), s = Math.sin(i.angle), L = i.length / 2, B = i.breadth / 2, box = (a, b) => { const q = [[a[0], a[1]], [b[0], b[1]]].map(([x, y]) => [i.x + x * c - y * s, i.y + x * s + y * c]); g.box([Math.min(q[0][0], q[1][0]), Math.min(q[0][1], q[1][1]), z + a[2]], [Math.max(q[0][0], q[1][0]), Math.max(q[0][1], q[1][1]), z + b[2]], {step: 9}); };
  if (/strongbox|safe/i.test(i.kind)) fitting(g, i, z);        // the ship's own, with its door to the room
  else if (/shelves/i.test(i.kind)) { g.mat('store/pine-scrubbed'); const h = Math.min(1.9, i.height || 1.9); for (const x of [-L, L - .05]) box([x, -B, 0], [x + .05, B, h]); for (let t = .12; t < h; t += .42) box([-L, -B, t], [L, B, t + .025]); }
}

// --- views -----------------------------------------------------------------------------------
// Places to look from that were chosen while a room was empty, and now lie in a stack: the eye goes to
// the nearest open floor of the room, and turns to the longest clear look where its old one is blocked.
// The views of the cargo itself ("Cargo and stores") were set between the stacks and stay.
export function clearViews(views) {
  if (!ON) return []; const moved = [];
  const boxes = data().filter(s => places[s.id]).map(s => { const [x, y, z, turn] = places[s.id], k = kindOf(s.pack), l = s.grid[0] * k.size[0] / 2, b = s.grid[1] * k.size[1] / 2, across = Math.abs(Math.sin(turn)) > .5; return {room: s.room, x, y, z, hx: across ? b : l, hy: across ? l : b, high: s.grid[2] * k.size[2]}; });
  for (const [id, v] of Object.entries(views)) {
    if (v.group === 'Cargo and stores' || !v.eye) continue; const [X, Y, Z] = v.eye, hit = (x, y, z, m, L = boxes) => L.find(b => Math.abs(x - b.x) < b.hx + m && Math.abs(y - b.y) < b.hy + m && z > b.z - m && z < b.z + b.high + m);
    const in_ = hit(X, Y, Z, .05); if (!in_) continue; const L = boxes.filter(b => b.room === in_.room), r = roomOf(in_.room), [x0, y0, x1, y1] = r.box;
    const look = (x, y, u, w) => { let d = 0; while (d < 9 && inside(r.ring, x + u * (d + .1), y + w * (d + .1)) && !hit(x + u * (d + .1), y + w * (d + .1), Z - .3, 0, L)) d += .1; return d; };
    const spots = []; for (let x = x0 + .3; x < x1 - .3; x += .15) for (let y = y0 + .3; y < y1 - .3; y += .15) if (!hit(x, y, Z, .3, L) && [[.3, 0], [-.3, 0], [0, .3], [0, -.3]].every(([a, b]) => inside(r.ring, x + a, y + b))) spots.push({x, y, d: Math.hypot(x - X, y - Y)});
    spots.sort((a, b) => a.d - b.d); const to = v.target, rays = Array.from({length: 36}, (_, i) => [Math.cos(i * Math.PI / 18), Math.sin(i * Math.PI / 18)]);
    for (const s of spots) {
      const far = Math.hypot(to[0] - s.x, to[1] - s.y), old = far > .5 && look(s.x, s.y, (to[0] - s.x) / far, (to[1] - s.y) / far) >= Math.min(far - .2, 2.5), best = rays.map(q => [look(s.x, s.y, ...q), q]).sort((a, b) => b[0] - a[0])[0]; if (!old && best[0] < 2) continue;
      v.eye = [s.x, s.y, Z]; if (!old) v.target = [s.x + best[1][0] * 3, s.y + best[1][1] * 3, Z + (to[2] - Z) * .6]; moved.push(id); break;
    }
  }
  return moved;
}
const kindOf = id => account.kinds.find(k => k.id === id);
const see = (room, name, [x, y, h], [u, v, w], fov = 68) => { const f = roomOf(room).floor; return {name, group: 'Cargo and stores', eye: [x, y, f(x) + h], target: [u, v, f(u) + w], fov}; };
export const views = ON ? {
  'cargo-no1': see('tank-no1-cargo-hold', 'No. 1 hold', [235.89, 1.84, 1.65], [238.8, 1.06, 1.2]),
  'cargo-no1-lower-orlop': see('lower-orlop-cargo', 'No. 1, lower orlop', [244.29, 1.85, 1.6], [241.4, 1.08, 1.2]),
  'cargo-no1-orlop': see('orlop-cargo-forward', 'No. 1, orlop', [242.79, -2.44, 1.6], [239.9, -1.67, 1.2]),
  'cargo-no2': see('tank-no2-hold-starboard', 'No. 2 lower hold, starboard, from the ladder', [230.7, -3.0, 4.5], [220, -3.8, 1.8], 74),
  'cargo-no2-orlop': see('orlop-cargo-motor-cars', 'No. 2, orlop: the boxed motor car, seen over the cargo', [221.6, -4.2, 2.6], [216.8, -5.9, 1.4], 74),
  'cargo-no3': {name: 'No. 3 lower hold, port, by its cargo lamp', group: 'Cargo and stores', eye: [203.42, 9.44, 5.58], target: [203.45, 5.79, 3.95], fov: 74, hand: 'cargo-no3-port'}, // trades/hold-lamps.mjs
  'store-potatoes': see('e-potato-store', 'Potato store', [63.70, 6.60, 1.83], [61.89, 2.24, .2], 84),
  'store-eggs': see('g-eggs-forward', 'Forward egg store', [56.01, 5.49, 1.6], [56.01, 8.49, 1.0], 82),
  'store-meat': see('g-beef-aft', 'Beef, aft', [53.11, -8.58, 1.6], [50.2, -9.35, 1.2], 76),
  'store-wine': see('orlop-champagne', 'Champagne', [61.7, 7.0, 1.6], [58.9, 6.75, .85], 84),
  'store-specie': see('orlop-specie-room', 'Specie room', [213.2, -1.75, 1.65], [215.7, -1.95, .9], 88),
  'store-specie-door': see('orlop-specie-room', 'Specie room, its door and locks from outside', [211.6, -1.9, 1.6], [213.0, -1.4, 1.05], 62),
  'store-mail': see('orlop-mail', 'Mail room', [203.0, -5.12, 1.65], [205.9, -4.34, 1.2], 74),
  'store-post-office': see('g-post-office', 'Post office', [205.1, -8.58, 1.6], [204.3, -5.68, 1.0], 78),
  'store-baggage': see('orlop-baggage', 'First-class baggage', [213.95, 7.7, 1.6], [211.06, 6.92, 1.1], 72),
} : {};
