// Portable cluster of eight lamps by which a hold was worked. Origin: the top of the ring it hangs
// by; the light comes from RING below, just under the bulbs. Drawn from there upwards.
//
// What is told: Urquhart, Electric Ship Lighting, 1892, pp. 216 to 224 and Fig. 64 and 79: the
// reflector of a cargo lantern is of iron enamelled white, with a ring on top to hang it by, rings
// at its sides for guy ropes and a vent for the hot air; clusters hold 3 to 20 lamps, the larger
// for cargo. British report: carbon lamps in cargo spaces and in portables. That The Shipbuilder
// names none for this ship was looked for: no passage found. Eight lamps of 16 candles and all
// measures are inferred.
import {lathe} from '../bridge/shapes.mjs';
import {place} from '../core.mjs';

const UP = [0, 0, 1], PI = Math.PI, N = 8, R = .112;
export const RING = .245, REACH = .235;
export default {
  name: 'cargo-cluster', label: 'Cluster lamp for working cargo, portable', evidence: 'Urquhart, Electric Ship Lighting, 1892, pp. 216 to 224; British report: carbon lamps in portables', status: 'inferred', note: 'Form after the book, measures and number of lamps inferred', mount: 'ceiling', budget: 9000, wear: 1, material: 'store/enamelled-iron',
  forms: {far: {with: {form: 'far'}, at: 4, budget: 900}}, options: {form: 'plain'}, joints: {ring: [0, 0, 0], cable: [0, .069, .150 - RING]}, look: [0, 0, .05 - RING],
  draw(g, p) { g.at(place(0, 0, -RING), () => this.lamp(g, p)); },
  lamp(g, p) {
    const far = p.with?.form === 'far', n = v => far ? Math.max(8, Math.round(v * .3)) : v; g.step = .3;
    if (far) { // dish, cap, ring and eight bulbs, no more
      g.mat('store/enamelled-iron'); lathe(g, [0, 0, 0], UP, [[.0300, .1235], [.1600, .0980], [.2300, .0140], [.2345, .0220], [.1630, .1020], [.0640, .1285]], 16);
      g.mat('store/iron-japanned'); lathe(g, [0, 0, 0], UP, [[.0640, .1270], [.0640, .1900], [0, .2100]], 10); g.box([-.004, -.019, .206], [.004, .019, RING], {step: 1});
      g.mat('store/china'); for (let i = 0; i < N; i++) { const a = (i + .5) * 2 * PI / N; lathe(g, [R * Math.cos(a), R * Math.sin(a), .119], [0, 0, -1], [[.0150, 0], [.0170, .0340], [.0270, .0660], [0, .0975]], 7); }
      return;
    }
    // The dish: white inside and out, its rim rolled over a wire.
    g.mat('store/enamelled-iron');
    lathe(g, [0, 0, 0], UP, [[.0300, .1235], [.0900, .1215], [.1600, .0980], [.2080, .0560], [.2260, .0200], [.2300, .0140], [.2345, .0165], [.2345, .0220], [.2300, .0250], [.2125, .0590], [.1630, .1020], [.0920, .1260], [.0620, .1285]], n(48));
    // Cap over the lampholders with its vent, and the ring on top.
    g.mat('store/iron-japanned');
    lathe(g, [0, 0, 0], UP, [[.0640, .1270], [.0640, .1760], [.0560, .1840], [.0560, .1900], [.0700, .1900], [.0700, .1940], [.0350, .2060], [.0120, .2100], [0, .2100]], n(32));
    const ring = (c, r, a, wire, seg) => g.tube(Array.from({length: seg + 1}, (_, i) => { const t = i / seg * 2 * PI; return [c[0] + a[0] * r * Math.cos(t), c[1] + a[1] * r * Math.cos(t), c[2] + r * Math.sin(t)]; }), wire, far ? 4 : 8);
    ring([0, 0, .228], .0190, [1, 0], .0040, far ? 8 : 24);
    for (const y of [-1, 1]) ring([0, y * .2440, .0190], .0120, [0, 1], .0028, far ? 6 : 16); // for the guy ropes
    if (!far) for (let i = 0; i < 12; i++) { const a = (i + .5) * PI / 6; g.mat('store/black-paint-cast'); lathe(g, [.0635 * Math.cos(a), .0635 * Math.sin(a), .160], [Math.cos(a), Math.sin(a), 0], [[.0050, 0], [.0050, .0010], [0, .0010]], 8); }
    // Eight holders and bulbs, with their tips down.
    for (let i = 0; i < N; i++) {
      const a = (i + .5) * 2 * PI / N, c = [R * Math.cos(a), R * Math.sin(a), 0], z = .1190;
      g.mat('store/brass-satin'); lathe(g, [c[0], c[1], z], [0, 0, -1], [[.0150, -.004], [.0150, .0220], [.0130, .0240], [.0120, .0240]], n(16));
      g.mat('store/china'); lathe(g, [c[0], c[1], z - .024], [0, 0, -1], [[.0120, 0], [.0170, .0100], [.0240, .0260], [.0270, .0420], [.0240, .0580], [.0150, .0690], [.0040, .0735], [0, .0735]], n(20));
    }
    // Gland where the flexible twin lead comes in.
    g.mat('store/brass-satin'); lathe(g, [0, .058, .150], [0, 1, 0], [[.0110, 0], [.0110, .0090], [.0080, .0110], [.0060, .0110]], n(16));
  },
};
