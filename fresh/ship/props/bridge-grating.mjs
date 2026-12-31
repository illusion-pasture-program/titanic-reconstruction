// Teak grating for the helmsman to stand on: bars let into one another, in a frame, on turned legs.
//
// The one inside stands on four turned legs with rows of square holes, as in the wheelhouse of
// Aquitania, 1914; the one outside is low, as on Olympic's bridge. Sizes by eye. `gap` leaves room
// under it for the casing of the shaft between the wheels. Page: crew/props/bridge-joinery.md.
// Origin on the floor under its middle; x fore and aft, y athwart.
import {place} from '../core.mjs';
import {plank as box} from './_lower.mjs';

const WOOD = 'store/teak-scrubbed', BAR = .030, HOLE = .036;
export default {
  name: 'bridge-grating', label: 'Grating at the wheel', evidence: 'Wheelhouse of Aquitania, 1914 (found/bridge-gear/aq.jpg); Commons, Navigation Bridge of the Olympic', status: 'similar', ship: 'Aquitania', note: 'Sizes by eye; the low one of Olympic is hardly seen', mount: 'floor', budget: 5000, wear: 3, material: WOOD, solid: true,
  options: {form: 'plain', long: .80, wide: 1.30, high: .15, slot: null}, forms: {far: {with: {form: 'far'}, at: 6, budget: 300}}, look: [0, 0, .1], photos: [{file: 'found/bridge-gear/aq.jpg', note: 'Aquitania, wheelhouse', light: 'day'}],
  draw(g, p) {
    // `slot` [a, b]: the frame is cut away below between those y, over something that runs along the deck.
    const {form, long, wide, high, slot} = p.with, far = form === 'far', a = long / 2, w = wide / 2, F = .055, top = high, low = high - .042; g.step = 9; g.mat(WOOD);
    for (const e of [-1, 1]) { box(g, e > 0 ? a - F : -a, -w, low, e > 0 ? a : -a + F, w, top, far ? 0 : .004); box(g, -a + F, e > 0 ? w - F : -w, low, a - F, e > 0 ? w : -w + F, top, far ? 0 : .004); }
    const fit = l => { const n = Math.round((l - HOLE) / (BAR + HOLE)); return [n, (l - n * BAR) / (n + 1)]; };
    if (far) { g.box([-a + F, -w + F, low + .008], [a - F, w - F, top - .003], {step: 9}); }
    else { const [n, h] = fit(long - 2 * F), [m, k] = fit(wide - 2 * F); for (let i = 0; i < n; i++) { const x = -a + F + h + i * (BAR + h); box(g, x, -w + F, low + .010, x + BAR, w - F, top - .001, .0015); } for (let j = 0; j < m; j++) { const y = -w + F + k + j * (BAR + k); box(g, -a + F, y, low + .010, a - F, y + BAR, top, .0015); } }
    if (high > .09) for (const x of [-a + .05, a - .05]) for (const y of [-w + .05, w - .05]) { const y1 = slot && y > slot[0] - .04 && y < slot[1] + .04 ? slot[0] - .05 : y; g.at(place(x, y1, 0), () => g.turn([[0, 0], [.020, 0], [.024, .008], [.018, .020], [.017, low * .45], [.027, low * .62], [.027, low * .74], [.019, low * .86], [.026, low], [0, low]].filter((_, i) => !far || [1, 4, 5, 8].includes(i)), far ? 5 : 18)); }
    else for (const y of [-w + .10, 0, w - .10]) box(g, -a + .02, y - .03, 0, a - .02, y + .03, low, 0);
  },
};
