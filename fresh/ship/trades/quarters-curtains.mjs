// The curtains of the officers' quarters: at each window that opens into a room somebody lives in, and along
// each bed there (the owner's question of 26 December, note 81).
//
// Who had them: the officers, by the sale list of Olympic of 1935 (props/curtain-officers.mjs has the lots). The
// staterooms beside theirs, which the plan leaves without a number, get the same by likeness. The captain's two
// rooms had printed cotton (lot 76) and get no red ones here. Of the crew's bunks the same list names no curtain in
// any room, so they have none.
//
// Nothing has a place of its own here: a rail hangs over the window that deck-windows.mjs sets, and beside the
// bed that the trade of the cabins has put down.
import {deckZ, headAt, roomAt, rooms} from '../plan.mjs';
import {FRENCH_FOOT, OFFICER_FOOT, french, officers} from '../props/_deck-window.mjs';
import {OUT} from '../props/curtain-officers.mjs';
import {LONG} from '../props/bed-scroll.mjs';
import {frenchWindows, officerWindows} from './deck-windows.mjs';
import {shape} from './lower-kit.mjs';

export const LIVED = /^boat-(unnumbered-stateroom-|(chief|first|second|third|fourth|fifth|sixth)-officer$|officers-smoking$|pilot$)/;
const W = officers(1), CASING = .05, SHELF = 2.02;      // SHELF: height of the rail along a bed
const inside = (R, x, y) => { let on = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > y !== R[j][1] > y && x < (R[j][0] - R[i][0]) * (y - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) on = !on; return on; };

// How much of a rail along `dir` from `at` is free of furniture, and down to what height: `boxes` are what stands in the room, each as it was drawn.
const boxesOf = s => s.placed.flatMap(p => { const k = /^(prop|furnish|lower|cabins?|lifebelts)\//.test(p.kind) && !/curtain|bedding|lamp|bulb|window/.test(p.kind) && p.p[2] > deckZ('A', p.p[0]) - .1 /* A and the boat deck, whatever the sheer: at `over 26` the wardrobes of A abaft x 190 were not seen, and three stood in a curtain */ && s.kinds.byId.get('kind/' + p.kind); return k && /* no furniture: a thing of the ship itself, whose box is mostly air */ Math.max(k.hi[0] - k.lo[0], k.hi[1] - k.lo[1]) < 3 ? [{p, lo: k.lo.map((v, i) => v * (p.scale?.[i] ?? 1)), hi: k.hi.map((v, i) => v * (p.scale?.[i] ?? 1))}] : []; });
const topAt = (B, x, y, z0, z1, air, not) => Math.max(-Infinity, ...B.filter(b => { if (b.p === not || b.p.p[2] + b.hi[2] < z0 || b.p.p[2] + b.lo[2] > z1) return false; const dx = x - b.p.p[0], dy = y - b.p.p[1], c = Math.cos(b.p.turn), n = Math.sin(b.p.turn), u = dx * c + dy * n, v = dy * c - dx * n; return u > b.lo[0] - air && u < b.hi[0] + air && v > b.lo[1] - air && v < b.hi[1] + air; }).map(b => b.p.p[2] + b.hi[2]));

// Every rail: {id, on, at: [x, y, z], turn, with}. `s.placed`: what has been set down so far.
export function rails(s) {
  const out = [], placed = s.placed, B = boxesOf(s);
  // The staterooms at the fore end of A. Stuart looks straight at the front: behind the panes of 1 and 3 hangs something
  // pale at each side, dark between, and the third window, of a linen store by the plan, is black all over (owner's note 4).
  for (const w of frenchWindows()) {
    const n = {fore: [-1, 0], starboard: [0, 1], port: [0, -1]}[w.face], r = roomAt('A', w.x + n[0] * .4, w.y + n[1] * .4); if (!r || !/stateroom/.test(r.purpose ?? '')) continue;
    const R = shape(r.id), F = french(1), p = [w.x + n[0] * .07, w.y + n[1] * .07], b = R.edges.map(b => ({b, s: (b.q[0] - p[0]) * b.e[0] + (b.q[1] - p[1]) * b.e[1], off: Math.abs((p[0] - b.q[0]) * b.n[0] + (p[1] - b.q[1]) * b.n[1])})).filter(q => q.b.n[0] * n[0] + q.b.n[1] * n[1] > .9 && q.s > 0 && q.s < q.b.l && q.off < .25).sort((p, q) => p.off - q.off)[0]; if (!b) continue;
    const most = +(2 * Math.min(F.w / 2 + CASING + .06, b.s - .045, b.b.l - b.s - .045)).toFixed(2), top = FRENCH_FOOT + F.h + CASING + .035, full = top - FRENCH_FOOT + CASING + .06;
    // Shorter over what stands below the window; none where that comes up to the panes. The rail draws in first beside a
    // tall thing: the washstand between the two windows of A-3 took .05 of it, and they had no curtains at all.
    const EACH = .27, span = (a, b) => Array.from({length: 9}, (_, i) => a + (b - a) * i / 8), room = (at, low) => { const over = Math.max(...at.map(u => { const q = b.b.at(b.s + u, top, b.b.skin + OUT); return topAt(B, q[0], q[1], q[2] - low, q[2] + .03, .02) - q[2]; })); return Math.floor(Math.min(full, -over - .02) * 100) / 100; };
    let wide = most, drop = 0, hand = 0; for (; wide >= F.w + .02; wide = +(wide - .02).toFixed(2)) {
      drop = room(span(-wide / 2, wide / 2), full); if (drop >= .6) break;
    }
    if (drop < .6) for (wide = most; wide >= F.w + .02; wide = +(wide - .02).toFixed(2)) {
      // Only where no shorter rail has room for both, for behind the panes of A-1 and A-3 there is something pale at each side. Where a wardrobe stands before one half of the window, the one curtain hangs on the other, as with the officers; the rail goes by over the wardrobe.
      const side = room(span(-wide / 2 - .035, wide / 2 + .035), .05) < .05 ? undefined : [1, -1].map(k => ({k, drop: room(span(k * (wide / 2 - .055 - EACH - .01), k * (wide / 2 + .035)), full)})).filter(q => q.drop >= .6).sort((p, q) => q.drop - p.drop)[0];
      if (side) { ({drop, k: hand} = side); break; }
    }
    if (drop < .6 || wide < F.w + .02) continue;
    out.push({id: r.id, on: 'front', at: b.b.at(b.s, top, b.b.skin + .001), turn: Math.atan2(b.b.n[1], b.b.n[0]), with: {on: 'window', wide, drop, ...hand && {hand}, cloth: 'store/silk-plain', each: EACH}});
  }
  for (const r of rooms) {
    if (r.d !== 'boat' || !LIVED.test(r.id)) continue; const R = shape(r.id);
    for (const w of officerWindows()) {
      const y = w.side * 6.72, b = R.edges.filter(b => Math.abs(b.n[1]) > .9 && Math.sign(b.n[1]) === -w.side).map(b => ({b, s: (b.q[0] - w.x) * b.e[0] + (b.q[1] - y) * b.e[1], off: Math.abs((w.x - b.q[0]) * b.n[0] + (y - b.q[1]) * b.n[1])})).filter(q => q.s > 0 && q.s < q.b.l && q.off < .25).sort((p, q) => p.off - q.off)[0]; if (!b) continue;
      // As broad as the casing of the window with .06 to each side, and no broader than the wall.
      const top = OFFICER_FOOT + W.h + CASING + .035, sill = top - OFFICER_FOOT + CASING + .06;
      // To each side the rail is shorter where a wardrobe stands or a rack hangs, and the cloth shorter over the head of a bed. Where a
      // side has no room for cloth at all, the one curtain hangs on the other. Everything is cleared by a finger's breadth.
      const high = (u, low, air) => { const p = b.b.at(b.s + u, top, b.b.skin + OUT); return topAt(B, p[0], p[1], p[2] - low, p[2] + .03, air) - p[2]; }, least = W.w / 2 - .02;
      const [L, Rt] = [-1, 1].map(k => { const most = Math.min(W.w / 2 + CASING + .06, (k < 0 ? b.s : b.b.l - b.s) - .045); let end = null;
        for (let e = most; e >= least; e -= .02) { const v = Math.max(...[-.04, .03, .10, .17].map(q => high(k * (e - q), sill, .035))); if (v < -.75) return {e, drop: Math.min(sill, -v - .02), cloth: true}; if (end === null && high(k * (e + .035), .04, .02) === -Infinity) end = e; } return end === null ? null : {e: end, cloth: false}; });
      if (!L || !Rt || !L.cloth && !Rt.cloth) continue; const drop = Math.min(...[L, Rt].filter(q => q.cloth).map(q => q.drop)), hand = L.cloth && Rt.cloth ? 0 : L.cloth ? -1 : 1;
      out.push({id: r.id, on: 'window', at: b.b.at(b.s + (Rt.e - L.e) / 2, top, b.b.skin + .001), turn: Math.atan2(b.b.n[1], b.b.n[0]), with: {on: 'window', wide: +(L.e + Rt.e).toFixed(2), hand, drop: Math.floor(drop * 100) / 100}});
    }
    for (const q of placed) {
      if (!/^(prop\/bed-(scroll|lattice)|furnish\/(bed|berth)$)/.test(q.kind) || /* the head of each is at its -x */ !inside(R.ring, q.p[0], q.p[1]) || Math.abs(q.p[2] - R.floor(q.p[0])) > .3) continue;
      // The open side is the one with more room before the next wall. The rail hangs .07 outside it, from .02 before the
      // wall behind the pillow, on a flange there, or on a stay at both ends when no wall is near.
      const u = [Math.cos(q.turn), Math.sin(q.turn)], v = [-u[1], u[0]], far = (p, d) => { let t = 0; while (t < 4 && inside(R.ring, p[0] + d[0] * t, p[1] + d[1] * t)) t += .01; return t; }, half = +(q.kind.match(/wide=([\d.]+)/)?.[1] ?? ({'furnish/bed': .84, 'furnish/berth': .72}[q.kind] ?? .864) * (q.scale?.[1] ?? 1)) / 2;
      const side = far(q.p, v) > far(q.p, v.map(c => -c)) ? 1 : -1, off = side * (half + .07), m = [q.p[0] + v[0] * off, q.p[1] + v[1] * off]; if (!inside(R.ring, m[0] + v[0] * side * .06, m[1] + v[1] * side * .06)) continue;
      // Where a window with its own curtain is in the wall at either end, the rail stops before that and hangs on a stay
      // there: it ran on through the red cloth and the rail of the window (owner's note 81). `before`: how far along `d`
      // from the middle of the bed one gets to CLEAR from the cloth, which hangs from OUT and swings .04 about it.
      const CLEAR = .09, before = d => Math.min(Infinity, ...out.filter(w => w.id === r.id && w.on === 'window').map(w => { const n = [Math.cos(w.turn), Math.sin(w.turn)], off = (m[0] - w.at[0]) * n[0] + (m[1] - w.at[1]) * n[1], beside = Math.abs((m[1] - w.at[1]) * n[0] - (m[0] - w.at[0]) * n[1]); return d[0] * n[0] + d[1] * n[1] < -.9 && beside < w.with.wide / 2 + .04 + CLEAR ? off - OUT - .04 - CLEAR : Infinity; }));
      const skin = d => Math.max(0, ...R.edges.filter(b => b.n[0] * d[0] + b.n[1] * d[1] < -.9).map(b => b.skin)), back = u.map(c => -c), stop = before(back), head = far(m, back) - skin(back), foot = Math.min(far(m, u) - skin(u), before(u) + .06), wall = head < LONG / 2 + .35 && stop > head, a = wall ? head - .002 : Math.min(LONG / 2, stop), zr = R.floor(m[0]) + SHELF;
      // The rail ends before a wardrobe at the foot; where something stands by the pillow, in the place of the cloth, there is none.
      const taken = (t, low) => topAt(B, m[0] + u[0] * t, m[1] + u[1] * t, zr - low, zr + .04, .04, q) > -Infinity; if ([.06, .2, .36].some(v => taken(v - a, 1.42))) continue;
      let e = Math.min(foot - .06, LONG / 2 + .02); for (let t = .5 - a; t < e; t += .02) if (taken(t, .05)) { e = t - .05; break; } if (a + e < 1) continue; const len = Math.floor((a + e) * 100) / 100, c = [m[0] + u[0] * (len / 2 - a), m[1] + u[1] * (len / 2 - a)];
      const z = R.floor(c[0]) + SHELF, end = [c[0] + u[0] * (len / 2 - .02), c[1]];
      // y of the rail runs to the pillow, so x of the prop is square to it.
      out.push({id: r.id, on: 'bed', at: [...c, z], turn: Math.atan2(-u[1], -u[0]) - Math.PI / 2, with: {on: 'bed', wide: len, drop: 1.42, hand: 1, stem: +(headAt('boat', end[0]) - z).toFixed(2), ...!wall && {free: true}}, bed: q});
    }
  }
  return out;
}
export let hung = [];
export default s => {
  hung = rails(s); if (!s.props || !hung.length) return;
  s.part({id: 'quarters-curtains', name: 'Curtains of the officers’ quarters', parent: 'ship', region: 'cabins-boat', material: 'store/rep-red', evidence: 'Sale list of Olympic, 1935, lots 91, 92, 100, 106, 112, 119, 141, 169', status: 'sister', ship: 'Olympic', note: 'Red repp on mahogany rails, at window and bed. The same in the staterooms without a number is inferred.'}, g => { for (const r of hung) if (r.on !== 'front') g.put('prop/curtain-officers', ...r.at, r.turn, {with: r.with}); });
  s.part({id: 'quarters-curtains/a-staterooms', name: 'Curtains of the staterooms forward on A', parent: 'quarters-curtains', region: 'out-deck-windows' /* with the panes they hang behind: what belongs to the cabins is not drawn from the sea */, material: 'store/silk-plain', evidence: 'Stuart, 10 April 1912 (Titanic): pale cloth at both sides behind the front windows of A-1 and A-3', status: 'photograph', note: 'Rail, stuff and colour inferred; those of the side windows and to port by likeness.'}, g => { for (const r of hung) if (r.on === 'front') g.put('prop/curtain-officers', ...r.at, r.turn, {with: r.with}); });
};
export const views = {};
void OUT;
