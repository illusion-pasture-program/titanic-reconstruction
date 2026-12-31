// Masts and rigging: what the profile, the rigging plan and the photographs settle.
// Readings and sources: fresh/crew/briefs/masts.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {AERIAL, BANDS, DERRICK, NEST, WIRES, axis, radius} from '../fresh/ship/masts.mjs';

// Read in sharp plates with the cameras of crew/photos; the broadside is .15 to .2 high.
test('bands and thickness of the masts are those of the photographs', () => {
  const main = plan.poles.main; for (const [z, d] of [[32, .82], [41, .75], [44, .70], [52, .57], [60, .40], [63, .28]]) assert.ok(Math.abs(2 * radius(main, z) - d) < .05, `mainmast ${(2 * radius(main, z)).toFixed(2)} thick at ${z}, hers ${d}`);
  for (const [m, i, z] of [['fore', 0, 48.62], ['fore', 1, 57.30], ['main', 0, 48.9], ['main', 1, 57.73]]) assert.ok(Math.abs(BANDS[m][i] - z) < .15, `${m} band ${i} at ${BANDS[m][i]}, hers ${z}`);
  assert.ok(Math.abs(2 * AERIAL.half - 5.9) < .3, 'spreaders as long as in st0249'); assert.ok(Math.max(...AERIAL.wires.map(Math.abs)) < AERIAL.half);
  const s = WIRES.filter(w => /mainmast\/backstay 2/.test(w.id)); if (s.length) assert.ok(s.every(w => Math.abs(w.a[2] - BANDS.main[1]) < .3), 'the second backstays hold the middle band');
});
import {plan, deckZ} from '../fresh/ship/plan.mjs';
import {feet} from './rig-feet.mjs';
import {solids} from './solids.mjs';

const ship = new Ship();
await assemble(ship, {only: ['hull', 'front', 'upper']});
const OWN = ['front/foremast', 'front/nest', 'front/mast-stays', 'upper/mainmast', 'upper/rigging', 'upper/fore-rigging', 'upper/aerial', 'upper/derrick', 'upper/ensign-staff'];
const near = (a, b, tol, say) => assert.ok(Math.abs(a - b) <= tol, `${say}: ${a.toFixed(3)}, wanted ${b} within ${tol}`);
const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a);
const corners = (s, p) => { const out = []; for (let i = p.from; i < p.to; i++) { const v = s.idx[i] * 3; out.push([s.pos[v], s.pos[v + 1], s.pos[v + 2]]); } return out; };
const seen = new Map(), part = id => { if (!seen.has(id)) seen.set(id, corners(ship, ship.byId.get(id))); return seen.get(id); };

// All that is solid and not ours; boats and other things set down are met in their places.
const {near: solidNear, hits} = solids(ship, {name: o => `${o.kind} at ${o.p.map(v => v.toFixed(1))}`, skip: id => OWN.includes(id)});
test('the clip of the ensign staff holds the top bar of the rail, whatever the sheer', () => {
  const at = id => part(id).filter(p => p[0] < -9.03 && Math.abs(p[1]) < .06).map(p => p[2]), bar = Math.max(...at('hull/poop-rail')), clip = at('upper/ensign-staff').filter(z => z < bar + .3);
  assert.ok(clip.length); near((Math.min(...clip) + Math.max(...clip)) / 2, bar, .06, 'clip against the top of the rail');
});
const pathOf = w => w.path ?? Array.from({length: 9}, (_, i) => { const t = i / 8; return w.a.map((v, k) => v + (w.b[k] - v) * t - (k === 2 ? 4 * (w.sag ?? 0) * t * (1 - t) : 0)); });
const toLine = (p, a, b) => { const d = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), d) / dot(d, d))); return len(sub(p, a.map((v, i) => v + d[i] * t))); };

test('the nine parts keep their names, and stay near 60,000 triangles', () => {
  let n = 0; for (const id of OWN) { const p = ship.byId.get(id); assert.ok(p, id); n += (p.to - p.from) / 3; }
  assert.ok(n < 67500, `${n} triangles`); // 1,500 more since the masthead light burns: finer.mjs cuts what stands within 1.6 of a lamp
});

test('crow\u2019s nest: floor 35.63 and rim 37.28 over the keel, half-round before the mast', () => {
  near(NEST.rim - NEST.floor, 1.65, .05, 'height in Stuart, 75 of his pixels');
  // Nothing hung inside may come out through the plate.
  assert.ok(Math.max(...part('front/nest').filter(q => q[2] > NEST.floor + .2 && q[2] < NEST.rim - .1 && q[0] > NEST.ends + .02).map(q => Math.hypot(q[0] - NEST.ends, q[1]))) < NEST.half + .012, 'something comes through the plate');
  const p = part('front/nest'), rim = p.filter(q => Math.abs(q[2] - NEST.rim) < .05), floor = p.filter(q => Math.abs(q[2] - NEST.floor) < .02);
  assert.ok(rim.length > 100 && floor.length > 50); near(NEST.floor - deckZ('B', 224), 11.5, .35, 'height over the forecastle deck');
  near(Math.max(...rim.map(q => q[1])), .97, .06, 'half breadth'); near(Math.max(...rim.map(q => q[0])), 223.82, .06, 'front, NARA');
  assert.ok(Math.min(...rim.map(q => q[0])) > axis(plan.poles.fore, NEST.rim)[0], 'the nest does not go round the mast');
  assert.ok(NEST.hole.lo > NEST.floor && NEST.hole.hi < NEST.rim, 'opening between floor and rim');
});

test('two shrouds a side on each mast, with ratlines .35 apart', () => {
  for (const m of ['foremast', 'mainmast']) for (const side of ['port', 'starboard']) {
    const w = WIRES.filter(t => t.id.startsWith(`${m}/shroud ${side}`)); assert.equal(w.length, 2, `${m} ${side}`);
    for (const t of w) { near(t.a[2], BANDS[m === 'foremast' ? 'fore' : 'main'][0], .12, 'head at the lower band'); assert.ok(side === 'port' ? t.b[1] > 10 : t.b[1] < -10, 'foot at the ship\u2019s side'); }
  }
});

test('heads: every wire that begins at a mast begins on it, and no name comes twice', () => {
  assert.equal(new Set(WIRES.map(w => w.id)).size, WIRES.length);
  for (const w of WIRES.filter(t => /^(fore|main)mast\/(shroud|lower|inner|outer|head|after|signal stay|fore|backstay|flag)/.test(t.id))) {
    const m = w.id.startsWith('fore') ? plan.poles.fore : plan.poles.main, c = axis(m, w.a[2]); near(Math.hypot(w.a[0] - c[0], w.a[1]), radius(m, w.a[2]) + .06, .08, w.id);
  }
});

test('no wire ends in the air', () => {
  for (const w of WIRES) for (const [end, p] of [['b', w.b], ['a', w.a]]) {
    // On something solid, on another wire, or on a part of ours that is no wire.
    const below = Math.min(1, ...[[0, 0, -.35], [.35, 0, 0], [-.35, 0, 0], [0, .35, 0], [0, -.35, 0]].flatMap(d => hits(p, p.map((v, i) => v + d[i])).map(h => h.t))) * .35;
    if (below < .30) continue;
    const other = Math.min(...WIRES.filter(t => t !== w).flatMap(t => { const q = pathOf(t); return q.slice(1).map((v, i) => toLine(p, q[i], v)); })); if (other < .30) continue;
    const m = [plan.poles.fore, plan.poles.main].some(k => { const c = axis(k, p[2]); return p[2] < k.top && Math.hypot(p[0] - c[0], p[1]) < radius(k, p[2]) + .16; }); if (m) continue;
    const own = ['upper/derrick', 'upper/aerial', 'upper/ensign-staff', 'upper/fore-rigging', 'upper/rigging', 'front/mast-stays'].some(id => part(id).filter(q => len(sub(q, p)) < .12).length > 12 && w.on !== 'aerial');
    assert.ok(own || w.on === 'aerial', `${w.id} ends in the air at ${p.map(v => v.toFixed(2))} (${end})`);
  }
});

test('every eyeplate lies on a deck or a roof as they are drawn', () => {
  for (const w of WIRES.filter(t => t.end === 'screw' && t.on !== 'stem')) { const h = hits([w.b[0], w.b[1], w.b[2] + .05], [w.b[0], w.b[1], w.b[2] - .5])[0]; assert.ok(h, w.id + ' stands on nothing'); near(h.t * .55 - .05, .09, .05, `${w.id}: pin over ${h.id}`); }
});

// Owner's note 97. Every stay, guy, halyard and lead, not only the six he pointed at. FEET=1 prints the list.
test('the lower end of every wire stands on what is under it: none floats, none is buried', () => {
  const ends = feet(WIRES, (lo, hi) => solidNear(lo, hi).filter(t => !/funnel-\d-(stays|guys)/.test(t.id)));
  if (process.env.FEET) for (const e of ends) console.log(`${e.id} | ${e.on} ${e.end} | ${e.p.map(v => v.toFixed(2))} | over ${e.over.toFixed(3)} ${e.what} | off ${e.off.toFixed(3)} ${e.near}`);
  assert.ok(ends.length > 130, `${ends.length} ends`);
  const own = p => ['upper/derrick', 'upper/ensign-staff', 'upper/fore-rigging', 'upper/rigging', 'upper/mainmast', 'front/foremast', 'front/mast-stays'].reduce((n, id) => n + (ship.byId.has(id) ? part(id).filter(q => len(sub(q, p)) < .10).length : 0), 0), bad = [];
  for (const e of ends) {
    // Pin of an eyeplate or cleat, .10 over deck or roof, and nothing else between them; a guy is made fast on the deck itself.
    if (e.on === 'guy') { if (e.off > .012) bad.push([e.id, e.off]); }
    else if (/^(deck|bridge roof|roof)/.test(e.on) || e.on === 'cleat' && !/^ensign/.test(e.id)) { if (e.over < .07 || e.over > .115 || e.off < .07 || !/^(deck\/|front\/|upper\/roofs)/.test(e.what)) bad.push([e.id, e.over, e.what]); }
    else if (e.on === 'winch' || e.on === 'stem') { if (e.off > .025) bad.push([e.id, e.off]); }
    else if (e.on === 'funnel 1') { if (e.off > .03) bad.push([e.id, e.off]); }
    else if (/^(pin|cleat)$/.test(e.on)) { if (own(e.p) < 60) bad.push([e.id, own(e.p), 'points of pin or cleat at its end']); } // on the rail at the shrouds, on the staff
    else if (e.on === 'trunk') { if (Math.abs(e.over - .36) > .03) bad.push([e.id, e.over]); } // head of the ebonite sleeve
    else assert.match(String(e.on), /^(spreader|aerial|ring|block|knot)$/, e.id + ': an end nobody has judged'); // aloft: on another wire, the test above
  }
  assert.deepEqual(bad, []);
});

test('no wire goes through a funnel, a house, a boat or the deck', () => {
  const bad = [];
  for (const w of WIRES) { const p = pathOf(w), L = len(sub(w.b, w.a)); let gone = 0;
    for (let i = 1; i < p.length; i++) { const l = len(sub(p[i], p[i - 1])); for (const h of hits(p[i - 1], p[i])) { const s = gone + h.t * l;
      // The anchor crane at the bow is of the wrong shape and stands in the stays: deckgear, #427. The stays are measured.
      if (h.id === 'upper/spare-anchor') continue;
      if (s > .35 && s < L - (w.on === 'funnel 1' ? .6 : .35)) bad.push(`${w.id} through ${h.id} at ${p[i - 1].map((v, k) => (v + (p[i][k] - v) * h.t).toFixed(2))}`); } gone += l; } }
  assert.deepEqual([...new Set(bad)], []);
});

test('the aerial: four wires in lengths that end where the ship broke', () => {
  const w = WIRES.filter(t => /^aerial\/wire/.test(t.id)); assert.equal(new Set(w.map(t => t.id.split('/')[1])).size, 4);
  for (const x of AERIAL.breaks) assert.equal(w.filter(t => Math.abs(t.b[0] - x) < .01).length, 4, `ends at ${x}`);
  for (const t of w) if (t.a[0] > 180) assert.ok(Math.min(...t.path.map(p => p[2])) > 56, 'clear of the funnels');
});

test('derrick: stowed up the mast, clear of it, 64 feet long', () => {
  near(len(sub(DERRICK.head, DERRICK.heel)), 64 * .3048, .15, 'length');
  for (const p of [DERRICK.heel, DERRICK.head]) { const c = axis(plan.poles.fore, p[2]), off = Math.hypot(c[0] - p[0], p[1]); assert.ok(p[0] < c[0] && off > radius(plan.poles.fore, p[2]) + .15 && off < .9, 'abaft the mast'); }
});
