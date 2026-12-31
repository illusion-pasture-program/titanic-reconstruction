// Cluster lamps by which the holds were worked, one to each hold, with plug box, switch and cable.
//
// A hold was dark at sea. While cargo was handled a portable cluster hung in it, on a flexible lead
// from a plug box (Urquhart, Electric Ship Lighting, 1892; crew/briefs/stowage.md). So the lamp is
// there and dark, until a visitor throws the switch of its box or opens a view that is lit by it.
//
// Each box is fed from a lamp box of G deck by a cable that is drawn from end to end. Its way was
// looked for over the finished ship (along steel, through decks, through no wall, clear of all runs
// in the lists); the lists themselves stay as they are, the runs are entered here.
import {deckZ, roomOf} from '../plan.mjs';
import {listOf} from '../networks.mjs';
import {passes, work} from '../systems.mjs';
import {RING} from '../props/cargo-cluster.mjs';
import {FEED, SOCKET} from '../props/cargo-plug.mjs';

const ON = process.env.FRESH_STOWAGE === '1' || process.env.STOWAGE === '1', BOOK = 'Urquhart, Electric Ship Lighting, 1892, pp. 155 and 216 to 229: portable clusters for cargo, their plug, switch and cut-out', FOV = 74;
const COLOUR = [1, .70, .40], POWER = 24; // carbon lamps; eight of 16 candles, .19 of them told in the unit of the ship's other lamps, and the dish
// lamp: where its light comes from; top: the steel over it; box: plug box on its wall, `out` the way it faces;
// way: the cable from the lamp box, last to first joint; eye, to: the view.
export const HOLDS = [
  {id: 'cargo-no1', room: 'tank-no1-cargo-hold', name: 'No. 1 lower hold', lamp: [238.22, 1.25, 5.49], top: 5.910, sling: 5.63 /* under the beams */, box: [245.03, 1.25, 5.2], out: [-1, 0], from: 'el/box/G-B-A-p', eye: [237.41, .98, 5.29], to: [239.67, -2, 3.86],
    way: [[237.6, .66, 12.963], [237.6, .66, 13.163], [243.5, .66, 13.163], [243.5, .66, 10.8], [243.5, 1.56, 10.8], [244.75, 1.56, 10.8], [244.75, 1.56, 5.65], [244.99, 1.56, 5.65], [244.99, 1.2, 5.65], [244.99, 1.2, 5.35]]},
  {id: 'cargo-no1-lower-orlop', room: 'lower-orlop-cargo', name: 'No. 1, lower orlop', lamp: [242.85, 1.84, 8.04], top: 8.835, box: [245.01, 1.84, 7.75], out: [-1, 0], from: 'el/box/G-B-A-p', eye: [242.12, 1.52, 7.84], to: [239.01, -.59, 6.46],
    way: [[237.6, .66, 12.963], [237.6, .66, 13.263], [244.5, .66, 13.263], [244.5, .66, 10.6], [244.5, 1.79, 10.6], [244.97, 1.79, 10.6], [244.97, 1.79, 7.9]]},
  {id: 'cargo-no1-orlop', room: 'orlop-cargo-forward', name: 'No. 1, orlop', lamp: [237.74, 1.25, 10.33], top: 11.005, box: [236.55, 1.25, 10.2], out: [1, 0], from: 'el/box/G-B-A-p', eye: [238.4, -.15, 10.43], to: [242.2, -.24, 9.19],
    way: [[237.6, .66, 12.963], [237.6, .66, 13.163], [237.6, 1.3, 13.163], [237.6, 1.3, 11.3], [236.99, 1.3, 11.3], [236.99, 1.3, 10.65], [236.59, 1.3, 10.65], [236.59, 1.3, 10.35]]},
  {id: 'cargo-no2-port', room: 'tank-no2-hold-port', name: 'No. 2 lower hold, port', lamp: [220.8, 5.59, 6.07], top: 6.870, box: [215.83, 4.01, 5.6] /* on bulkhead C, between two uprights: the passage it was on ends lower, and the hatch is there */, out: [1, 0], from: 'el/box/G-C-B-p', eye: [224.5, 5.4, 5.6], to: [221.16, 2.06, 3.95],
    way: [[224.1, 4.06, 12.337], [224.1, 4.06, 12.537], [223.5, 4.06, 12.537], [223.5, 4.06, 10.7], [221.75, 4.06, 10.7], [221.75, 4.06, 6.58], [215.87, 4.06, 6.58], [215.87, 4.06, 5.75]]},
  {id: 'cargo-no2-starboard', room: 'tank-no2-hold-starboard', name: 'No. 2 lower hold, starboard', lamp: [221.22, -5.46, 6.10], top: 6.870, box: [215.83, -4.09, 5.6], out: [1, 0], from: 'el/box/G-C-B-s', eye: [221.3, -4.88, 3.9], to: [220.02, -1.34, 2.55],
    way: [[222.5, -4.04, 12.274], [222.5, -4.04, 12.474], [221.88, -4.04, 12.474], [221.88, -4.04, 6.58], [215.87, -4.04, 6.58], [215.87, -4.04, 5.75]]},
  {id: 'cargo-no2-orlop', room: 'orlop-cargo-motor-cars', name: 'No. 2, orlop', lamp: [223.09, 5.44, 9.75], top: 10.334, sling: 10.02 /* under the beams */, box: [220.27, 3.15, 9.6], out: [0, 1], from: 'el/box/G-C-B-p', eye: [222.82, 4.6, 9.85], to: [226.25, 3.28, 8.28],
    way: [[224.1, 4.06, 12.337], [224.1, 4.06, 12.637], [222.87, 4.06, 12.637], [222.87, 4.06, 10.7], [221.87, 4.06, 10.7], [221.87, 4.06, 10.35], [220.22, 4.06, 10.35], [220.22, 4.06, 10.05], [220.22, 3.19, 10.05], [220.22, 3.19, 9.75]]},
  {id: 'cargo-no3-port', room: 'tank-cargo-reserve-coal-port', name: 'No. 3 lower hold, port', lamp: [203.38, 8.60, 6.44], top: 7.258, box: [200.28, 8.67, 6.5], out: [1, 0], from: 'el/box/G-D-C-p', eye: [203.42, 9.44, 5.58], to: [203.45, 5.79, 3.95],
    way: [[202.3, 6.86, 11.685], [202.3, 6.86, 11.885], [202.3, 7.26, 11.885], [202.3, 7.26, 10.1], [200.32, 7.26, 10.1], [200.32, 7.26, 6.95], [200.32, 8.72, 6.95], [200.32, 8.72, 6.65]]},
  {id: 'cargo-no3-starboard', room: 'tank-cargo-reserve-coal-starboard', name: 'No. 3 lower hold, starboard', lamp: [202.26, -4.42, 6.52], top: 7.258, box: [200.28, -3.41, 6.2], out: [1, 0], from: 'el/box/G-D-C-s', eye: [202.4, -5.13, 5.78], to: [203.67, -1.71, 4.15],
    way: [[203.9, -5.84, 11.725], [203.9, -5.84, 11.925], [203.9, -6.19, 11.925], [201.72, -6.19, 11.925], [201.72, -4.94, 11.925], [201.72, -4.94, 7.05], [201.72, -3.36, 7.05], [200.32, -3.36, 7.05], [200.32, -3.36, 6.35]]},
  {id: 'cargo-aft', room: 'orlop-aft-cargo', name: 'After cargo hold, orlop', lamp: [21.2, 3.9, 8.86], top: 9.376, sling: 8.98, box: [28.3, 2.2, 8.5], out: [-1, 0], from: 'el/box/G-P-O-s', eye: [20.25, 2.75, 8.94], to: [23.42, .92, 7.31],
    way: [[21.1, -2.94, 11.326], [21.1, -2.94, 11.526], [21.75, -2.94, 11.526], [21.75, -2.94, 9.6], [27, -2.94, 9.6], [27, -2.94, 8.95], [27, 2.15, 8.95], [28.26, 2.15, 8.95], [28.26, 2.15, 8.65]]},
];
// The lamp boxes and how far, along y, the wall lies behind each: asked of the built ship.
const BOXES = [['el/box/G-B-A-p', .092], ['el/box/G-C-B-p', -.151], ['el/box/G-C-B-s', .131], ['el/box/G-D-C-p', -.122], ['el/box/G-D-C-s', .075], ['el/box/G-P-O-s', .116]];
const turned =([nx, ny], [x, y, z]) => [nx * x - ny * y, ny * x + nx * y, z], add = (a, b) => a.map((v, i) => v + b[i]);
// The flexible lead: a bight under the plug, up to the deckhead, and slung across to the lamp.
export function leadOf(h) {
  const a = add(h.box, turned(h.out, SOCKET)), b = [h.lamp[0], h.lamp[1] + .069, h.lamp[2] + .150], up = h.sling ?? Math.min(h.top - .16, Math.max(h.lamp[2] + .40, h.box[2] + .25)), o = add(a, turned(h.out, [.09, -.12, 0])), P = [a, [a[0], a[1], a[2] - .07], add(a, turned(h.out, [.02, -.03, -.14])), add(a, turned(h.out, [.06, -.09, -.13])), [o[0], o[1], a[2] - .03], [o[0], o[1], (a[2] + up) / 2], [o[0], o[1], up - .06]], n = 14, sag = .10;
  for (let i = 0; i <= n; i++) { const t = i / n, k = Math.min(1, t * 1.12); P.push([o[0] + (b[0] - o[0]) * k, o[1] + (b[1] + .05 - o[1]) * k, up - 4 * sag * t * (1 - t) + (t > .9 ? (b[2] + .05 - up) * (t - .9) * 10 : 0)]); }
  // A flexible lead has no corners: each is cut twice.
  P.push(b); const mid = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), cut = Q => [Q[0], ...Q.slice(1, -1).flatMap((p, i) => [mid(Q[i], p, .75), mid(p, Q[i + 2], .25)]), Q.at(-1)];
  return cut(cut(P)).filter((p, i, Q) => !i || i === Q.length - 1 || i < 34 || i % 3 === 0);
}

// The decks a cable goes down through, in a stuffing gland each. A bulkhead it may not pass.
function decksOf(h) {
  const all = passes(work({path: h.way, size: .014, bend: .085})).filter(c => !c.open), wall = all.find(c => !c.name.startsWith('deck ')); if (wall) throw Error(`${h.id}: its cable goes through ${wall.name}`);
  return all.map(c => ({what: c.name, at: c.p.map(v => +v.toFixed(3)), by: 'gland', d: .04}));
}

export default function lamps(s) {
  if (!ON) return; const lists = listOf('electrical');
  (s.dark ??= []);
  s.part({id: 'hold-lamps', name: 'Lamps for working cargo', parent: 'ship', material: 'store/enamelled-iron', evidence: BOOK, status: 'inferred', note: 'That holds were lit by portable clusters is usual practice. Which Titanic had, and where her plug boxes stood, is not known.'});
  // The lamp boxes on G these cables come from: nobody drew them yet. An iron case .8 high on its
  // wall, a door on it, and the ship's own cable down to it from the deck over it.
  for (const [box, wall] of BOXES) {
    const e = lists.get(box), [x, y, z] = e.at, o = Math.sign(y - (y + wall)), w = y + wall, f = y + o * .055, half = e.size[0] / 2, ceil = deckZ('F', x), feeds = [...lists.values()].filter(c => c.path && c.serves !== 'telegraph' && Math.hypot(...c.path.at(-1).map((v, i) => v - e.at[i])) < .6);
    s.part({id: `hold-lamps/${box.slice(3).replace('/', '-')}`, name: 'Lamp box, with switches and fuses', parent: 'hold-lamps', region: 'cabins-G', material: 'store/iron-japanned', evidence: 'The Shipbuilder 1911, p. 0304 and Fig. 127: fuse boxes, 12 to 14 switched ways to each', status: 'inferred', net: [box, ...feeds.map(c => c.id)], note: 'Place by the list of electrical, the wall is the nearest to it.'}, g => {
      const slab = (p, q, l, r, a, b, bevel) => g.box([l, Math.min(p, q), a], [r, Math.max(p, q), b], {bevel, step: .4});
      g.mat('store/iron-japanned'); slab(w, f, x - half, x + half, z - .8, z, .008); slab(f, f + o * .012, x - half + .03, x + half - .03, z - .77, z - .03, .004); g.mat('store/brass-satin'); for (const k of [-.26, .26]) slab(f + o * .012, f + o * .02, x + k - .012, x + k + .012, z - .43, z - .37, 0);
      g.mat('store/iron-japanned'); for (const c of feeds) { const P = [[...c.path.at(-1).slice(0, 2), z - .03]]; for (let i = c.path.length - 1; i > 0; i--) { const [a, b] = [c.path[i], c.path[i - 1]]; if (b[2] <= ceil) { P.push(b); continue; } if (a[2] < ceil) P.push(a.map((v, k) => v + (b[k] - v) * (ceil - a[2]) / (b[2] - a[2]))); break; } g.tube(P.filter((p, i) => !i || Math.hypot(...p.map((v, k) => v - P[i - 1][k])) > .02), c.size / 2, 6); }
    });
  }
  for (const h of HOLDS) {
    const r = roomOf(h.room), [x0, y0, x1, y1] = r.box, f = Math.min(r.floor(x0), r.floor(x1)), top = Math.max(r.floor(x0), r.floor(x1)) + r.height;
    // No day comes in under closed hatches: build.mjs takes away what leaks round the rims of the bulkheads.
    s.dark.push({lo: [x0 - .2, y0 - .1, f - .3], hi: [x1 + .2, y1 + .1, top]});
    if (!lists.get(h.from)) throw Error(`${h.id}: no lamp box ${h.from}`);
    const id = `el/hold/${h.id}`, plug = `${id}/plug`, cable = `${id}/cable`, same = {evidence: BOOK, status: 'inferred', fails: ['wet', 'cut']}, turn = Math.atan2(h.out[1], h.out[0]), region = h.room.startsWith('tank') ? 'machinery' : 'cabins-' + r.d;
    s.tie({id: cable, sys: 'el', what: 'cable', path: h.way, size: .014, bend: .085, seen: 'all', through: decksOf(h), amps: 5, serves: plug, from: [h.from], to: [plug], hold: {by: 'cleat', every: .6, dir: [0, 0, 1], reach: .4}, ...same, note: `From the lamp box ${h.from}, the nearest. Eight carbon lamps of 16 candles at 100 volts: about 5 amperes. Way and size inferred.`});
    s.tie({id: plug, sys: 'el', what: 'plug box', at: h.box, joints: {feed: h.way.at(-1), lamp: add(h.box, turned(h.out, SOCKET))}, from: [cable], ...same});
    const L = leadOf(h); s.tie({id: `${id}/lead`, sys: 'el', what: 'flexible lead', at: L[0], joints: {plug: L[0], lamp: L.at(-1)}, from: [plug], ...same, note: 'Flexible twin lead, drawn as it hangs: it has no bends of a fixed run.'});
    s.tie({id: `${id}/lamp`, sys: 'el', what: 'lamp', at: L.at(-1), from: [`${id}/lead`], ...same});
    const own = {parent: 'hold-lamps', region, evidence: BOOK, status: 'inferred'};
    s.part({id: `hold-lamps/${h.id}/cable`, name: `Cable of the cargo lamp, ${h.name}`, ...own, material: 'store/iron-japanned', net: [cable], note: `Comes from the lamp box ${h.from} on G.`}, g => { g.mat('store/iron-japanned'); g.show(cable, {segments: 6}); });
    s.part({id: `hold-lamps/${h.id}`, name: `Cluster lamp, ${h.name}`, ...own, material: 'store/enamelled-iron', net: [plug, `${id}/lead`, `${id}/lamp`], note: 'Dark until its switch is thrown.'}, g => {
      g.put('prop/cargo-plug', ...h.box, turn, {net: plug}); g.put('prop/cargo-cluster', h.lamp[0], h.lamp[1], h.lamp[2] + RING, 0, {net: `${id}/lamp`});
      g.step = .5; g.mat('store/iron-japanned'); g.tube(leadOf(h), .0062, 6);
      // Hung by a rope, two parts through the ring, from an eye in the steel over it.
      const [x, y, z] = h.lamp, a = z + RING - .008, e = h.top - .055; g.mat('store/rope-manila'); for (const q of [-.006, .006]) g.tube([[x + q, y, a], [x + q * 1.6, y, (a + e) / 2], [x + q, y, e]], .0055, 6);
      g.mat('store/iron-japanned'); g.box([x - .03, y - .03, h.top - .010], [x + .03, y + .03, h.top + .004], {step: 1}); g.tube(Array.from({length: 13}, (_, i) => [x + .018 * Math.sin(i * Math.PI / 6), y, e + .022 - .022 * Math.cos(i * Math.PI / 6)]), .005, 6);
      const half = 5, lo = [Math.max(x0, x - half) - .1, y0 - 1.2, f - .1], hi = [Math.min(x1, x + half) + .1, y1 + 1.2, top + .1], [L, B, H] = hi.map((v, i) => v - lo[i]), A = 2 * (L * B + L * H + B * H), rho = .35;
      g.lamp(h.lamp, COLOUR, POWER, .1, {feed: `${id}/lamp`, hand: {id: h.id, name: `Cargo lamp, ${h.name}`, at: h.box, lo, hi, back: 2 * Math.PI * rho / (A * (1 - rho))}});
    });
  }
}

export const views = ON ? Object.fromEntries(HOLDS.map(h => [`lit-${h.id}`, {name: `${h.name}, by its cargo lamp`, group: 'Cargo and stores', eye: h.eye, target: h.to, fov: FOV, hand: h.id}])) : {};
