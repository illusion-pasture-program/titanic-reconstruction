// The four funnels: shell, mouth, foot and guys. What hangs on them is drawn by
// two objects, props/funnel-gear.mjs and props/funnel-whistles.mjs. The frame
// and the sizes are in props/_funnel.mjs; every reading, with its source, in
// crew/briefs/funnels.md.
import {place, mix, add, sub, mul, unit} from './core.mjs';
import {A, B, BUFF, BLACK, TAU, LAPS, STRAKES, GIRTH, funnelOf, skin, round, out} from './props/_funnel.mjs';
import {lineOf} from './networks.mjs';
import {eyeOf, INNER, SIGNAL, WHISTLE, TACKLE, STRAP} from './props/funnel-gear.mjs';

const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const SHELL = 'Stuart; st0386; st0395; The Shipbuilder 1911, p. 66 and Fig. 47 (Olympic) for plates and hoops';

// `pre` keeps the names the rest of the ship knows them by.
export function funnel(s, n, parent) {
  const F = funnelOf(n), pre = n === 1 ? 'front/funnel' : 'upper/funnel-' + n, own = n === 1 ? 'front/funnel-1' : pre;
  s.part({id: own, name: 'Funnel ' + n, parent, material: BUFF, ...(n === 4 ? {net: ['galley/flue/main']} : {}), evidence: SHELL, status: 'photograph', note: `Side by side: fresh/out/stage3/funnels-stuart-${n}.jpg. Number of strakes and heights of the laps from drawings in a modern book, hue of the buff and the inside inferred: crew/briefs/funnels.md.`}, g => {
    g.at(F.frame, () => { shell(g, F); mouth(g, F); });
  });
  s.part({id: pre + '-pipes', name: 'Pipes, whistles and ladder of funnel ' + n, parent: own, material: BUFF, evidence: 'Stuart; st0386; st0393 to st0395; Fig. 71 (Olympic) for the whistles', status: n > 2 ? 'photograph' : 'inferred',
    note: n < 3 ? `The whistles of this funnel were connected. Fore side held against Stuart, fresh/out/stage3/funnels-stuart-${n}.jpg; the after side rests on drawings.` : `The whistles of this funnel were not connected: only those of the two forward funnels worked. Side by side: fresh/out/stage3/funnels-stuart-${n}.jpg and funnels-st0395.jpg.`}, g => {
    g.put('prop/funnel-gear', ...F.rim, 0, {with: {n}});
    g.put('prop/funnel-whistles', ...F.world([A + WHISTLE.off, 0, -WHISTLE.base]), 0);
  });
  s.part({id: pre + '-stays', name: 'Guys of funnel ' + n, parent: own, material: 'store/wire-rope', evidence: 'NARA 5722336, profile, guy by guy; heads on the hoop: Stuart', status: 'measured', note: 'Feet: how far fore and aft from the profile; how far out from st0393, st0394 and Rau, ship/photo-places.mjs. The heads are set on the hoop, up to .16 m along the funnel from the reading. Tackle and eye at the foot from Rau’s plate of Olympic.'}, g => {
    for (const y of F.guys) guy(g, F, y);
  });
  if (n === 4) fourth(s, F, own);
  // In the film every funnel stands in a gold light from its foot by night
  // (2:07:04, 2:07:15). No lamp for it is seen there, nor known on the ship:
  // light without a fitting. The bulb stands low, clear of the shell.
  s.part({id: pre + '-light', name: 'Light at the foot of funnel ' + n, parent: own, material: BUFF, evidence: 'Titanic (1997), 0:29:05, 2:07:04, 2:07:15', status: 'film', note: 'Only the light is made. The owner asked for the light of the film; for lamps here on the real ship there is no evidence.'}, g => {
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const [x, y] = [F.f.x + i * 2.4, j * (B + 2.3)]; g.lamp([x, y, F.roof(x, y) + .8], [1, .7, .38], FOOT_LIGHT, .1); }
  });
}
const FOOT_LIGHT = 3; // set by eye against 2:07:04: gold at the foot, brown at the black

// Six courses of fifteen plates. The foot of a course stands .0045 proud of the
// one below it and its head as much within, and so with the upright seams: a
// fine edge that catches the light, no strap. Each point takes the direction of
// the oval itself, so that a plate is round and not a facet.
function shell(g, F) {
  const edges = [0, ...LAPS.map(d => -d), null], S = 3;
  for (let c = 0; c < edges.length - 1; c++) {
    const hi = edges[c], lo = edges[c + 1], cut = lo !== null && hi > F.line && lo < F.line ? (hi - F.line) / (hi - lo) : null;
    // The lowest course ends within the roof, which is .06 thick. A hand's breadth under it, as
    // it was, its sunlit edge came .01 out below the plate over the boiler casing (note 66).
    const at = (s, k, t) => { const a = round(0, s / STRAKES * GIRTH), p = skin(a, k + mix(-.0045, .0045, t)); return {a, s, p: [p[0], p[1], mix(hi, lo ?? F.foot(p[0], p[1]) - .05, t)]}; };
    // Its head goes up behind the course above; the short row there keeps the
    // shadow of the lap where it belongs.
    const near = .05 / (hi - (lo ?? -18.5)), top = c ? -near : 0, spans = cut ? [[[top, near, cut], BLACK], [[cut, 1], BUFF]] : [[lo === null ? [top, near, .91, 1] : c ? [top, near, 1] : [0, 1], hi > F.line ? BLACK : BUFF]];
    for (const [ts, mat] of spans) {
      g.mat(mat);
      for (let i = 0; i < STRAKES; i++) {
        const V = [...ts].reverse().map(t => range(0, 1, S).map(j => { const q = at(i - .5 + j, mix(.003, -.003, j), t), n = out(q.a); return g.vertex(q.p, [n[0], n[1], 0], [q.s / STRAKES * GIRTH, q.p[2]]); }));
        for (let r = 0; r < V.length - 1; r++) for (let j = 0; j < S; j++) { g.tri(V[r][j], V[r][j + 1], V[r + 1][j + 1]); g.tri(V[r][j], V[r + 1][j + 1], V[r + 1][j]); }
        // The edge of the next plate, .006 high.
        const e = [at(i + .5, -.003, ts.at(-1)), at(i + .5, .003, ts.at(-1)), at(i + .5, .003, ts[0]), at(i + .5, -.003, ts[0])], n = out(e[0].a), w = e.map((q, j) => g.vertex(q.p, [n[1], -n[0], 0], [j % 3 ? .006 : 0, q.p[2]]));
        g.tri(w[0], w[1], w[2]); g.tri(w[0], w[2], w[3]);
      }
    }
  }
  // Half-round hoops: at the rim, and where the colour changes.
  g.mat(BLACK);
  for (const [z, h, out] of [[-.045, .042, .038], [F.line, .038, .036]]) g.loft([[-1, 0], [0, 1], [1, 0]].map(([u, k]) => range(0, 1, 45).slice(0, 45).map(t => [...skin(t * TAU, k * out), z + u * h])), {closeU: true, uv: (i, j) => [j * .43, i * .03]});
}

const ring = (a, b, z, n = 48, t0 = 0, t1 = TAU) => range(t0, t1, n).slice(0, t1 - t0 > 6.28 ? n : n + 1).map(t => [a * Math.cos(t), b * Math.sin(t), typeof z === 'function' ? z(a * Math.cos(t), b * Math.sin(t)) : z]);
// The inside of the plates, on the very corners of the plates outside. A ring with
// corners of its own does not do: between two corners the shell lies .009 within the
// oval, and its head .0045 more, so a lining of 48 even steps .012 inside the oval came
// out through it in long wedges under the rim (owner's note 53, all four funnels).
export const lining = (k, z) => range(0, 3 * STRAKES, 3 * STRAKES).slice(0, 3 * STRAKES).map(i => [...skin(round(0, (i / 3 - .5) / STRAKES * GIRTH), k), z]);
function mouth(g, F) {
  const four = F.n === 4, dark = four ? BLACK : 'store/iron-sooted', deep = -3.2, [ai, bi] = INNER.smoke, IN = .03;
  g.mat(BLACK); g.loft([lining(-.02, 0), lining(.001, 0)], {closeU: true, flip: true});
  g.mat(dark); g.loft([lining(-.02, deep), lining(-.02, 0)], {closeU: true, flip: true});
  if (!four) {
    // The smoke pipe, open to the uptake below, and the floor of the air space round it.
    g.loft([ring(ai, bi, deep, 32), ring(ai, bi, -.12, 32)], {closeU: true});
    g.loft([ring(ai - .010, bi - .010, (x, y) => F.foot(x, y) - .05, 32), ring(ai - .010, bi - .010, -.12, 32), ring(ai, bi, -.12, 32)], {closeU: true, flip: true, creaseRow: [1]});
    g.mat('store/void'); g.loft([ring(ai, bi, deep, 32), ring(A - IN, B - IN, deep, 32)], {closeU: true, flip: true});
    return;
  }
  // The last funnel: a wall across the middle, the after half closed by a plate
  // near the top (Fig. 47), the fore half open to the casing, with the chimney.
  const a = A - INNER.air, b = B - INNER.air, zp = -.42, H = Math.PI / 2;
  g.loft([ring(a, b, -7, 20, H, 3 * H), ring(a, b, -.14, 20, H, 3 * H)], {both: true});
  for (const back of [false, true]) g.quad([0, -B + .015, back ? zp - .02 : -7], [0, 2 * B - .03, 0], [0, 0, back ? -.2 - zp + .02 : 6.8], {back, step: 4}); // abaft, the plate closes all below it
  { const c = [-1.4, 0], r = .235, edge = ring(a - .005, b - .005, zp, 20, H, 3 * H) /* on the corners of the wall round it */, hub = edge.map((p, i) => { const t = mix(H, 3 * H, i / 20); return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), zp]; });
    g.loft([edge, hub], {flip: true}); g.loft([range(-1, 1, 8).map(k => [0, k * (b - .005), zp]), range(-H, H, 8).map(t => [c[0] + r * Math.cos(t), r * Math.sin(t), zp])], {flip: true});
    // The smoking-room flue comes up through that plate.
    g.at(place(c[0], c[1], 0), () => g.turn([[r, zp - .3], [r, -.36], [r - .012, -.36], [r - .012, zp - 1.2]], 12));
  }
  g.mat('store/void'); g.loft([ring(a, b, deep, 20, H, 3 * H), ring(A - IN, B - IN, deep, 20, H, 3 * H)], {flip: true});
  // The galley chimney, up to its bar; below, in the casing, it is a part of its own.
  // Below 11.8 m under the rim nobody sees more of it than the dark: eight sides do there.
  const r = .525;
  g.mat('store/iron-sooted'); g.tube([[1.2, 0, -12], [1.2, 0, -.35]], r, 18); g.tube([F.local([78.4, -.5, 32.3]), [1.2, 0, -11.8]], r, 8);g.loft([[...ring(.515, .515, -.35, 18)].map(p => [p[0] + 1.2, p[1], p[2]]), [...ring(.515, .515, -6, 18)].map(p => [p[0] + 1.2, p[1], p[2]])], {closeU: true});
}

// The wire itself, eye to deck. Its stout ends are in the gear (ends()), which
// has a simpler form for far off.
// It hangs. In three plates guy 1 of funnel 4 lies .45 to .6 m under the straight line at
// its middle, and Rau's shows the curve itself; guys 2 and 3 hang about .3. All are drawn
// as taut as each other, so the depth goes with the square of the distance on the plan.
export const HANG = .0020;
export const hang = (a, b) => HANG * ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2);
function guy(g, F, y) {
  const {p} = eyeOf(F, y), head = F.world(p), v = sub(y.foot, head), l = Math.hypot(...v), d = unit(v), at = k => add(head, mul(d, k)), a = .34, b = l - (y.roof ? STRAP.eye + STRAP.hole + STRAP.ring / 2 + STRAP.served : TACKLE.served[1] + .06), D = hang(head, y.foot);
  // The served eye and the tackle at the ends stay in the straight line.
  // From afar the tackle is not drawn, and the wire goes on to the deck. Two lengths do for a guy that hangs little.
  const n = D > .35 ? 3 : 2;
  g.mat('store/wire-rope'); g.tube([...range(0, 1, n).map(t => add(at(a + (b - a) * t), [0, 0, -(n > 2 ? 4.5 : 4) * D * t * (1 - t)])), ...y.roof ? [] : [y.foot]], TACKLE.wire, 3); // 43 mm thick in Rau's plate, where it was drawn 26
}

// What reaches the last funnel over the roofs.
function fourth(s, F, own) {
  s.part({id: 'upper/funnel-4-flue', name: 'Flue of the smoking-room fire', parent: own, net: ['air/duct/smoking-flue'], material: 'store/canvas-painted', evidence: 'st0393 and st0256: a white lagged pipe over the roof into funnel 4', status: 'inferred', note: 'Its fore end from the two photographs together: middle of the elbow at 73.2, .65, 31.24. It turns down into the casing there and does not enter the funnel in sight. Way abaft it from crew/runs/ventilation.json; .36 across over the lagging.'}, g => {
    // Level from the riser to a round elbow close before the shell. In st0394 its upper
    // edge runs through (3480,780) and (3900,720): so does this line, within 10 dots.
    const {x0, r, end: [x1, y1, z], chocks} = FLUE, low = F.roof(x1, y1), up = range(0, Math.PI / 2, 5).map(a => [x0 + .4 * (1 - Math.cos(a)), 0, z - .4 + .4 * Math.sin(a)]);
    const l = Math.hypot(x1 - x0, y1), d = [(x1 - x0) / l, y1 / l], q = 2 * r /* no photograph gives the radius: one diameter, as every pipe */, down = range(0, Math.PI / 2, 5).map(a => [x1 - d[0] * q * (1 - Math.sin(a)), y1 - d[1] * q * (1 - Math.sin(a)), z - q * (1 - Math.cos(a))]);
    for (const p of up) { p[1] = (p[0] - x0) * d[1]; p[0] = x0 + (p[0] - x0) * d[0]; } // it bends the way the pipe goes on, a little to port
    g.tube([[x0, 0, 28.9], ...up, ...down, [x1, y1, low - .05]], r, 14);
    // Two white chocks, hollowed to the pipe.
    for (const x of chocks) { const y = y1 * (x - x0) / (x1 - x0), t = Math.atan2(d[1], d[0]); g.at(place(x, y, F.roof(x, y), t), () => g.box([-.045, -.15, -.02], [.045, .15, z - F.roof(x, y) - r * .8], {bevel: .01})); }
  });
  s.part({id: 'upper/funnel-4-chimney', name: 'Galley chimney below funnel 4', parent: own, net: ['galley/flue/main'], material: 'store/iron-sooted', evidence: 'crew/runs/galleys.json for its way', status: 'inferred', note: 'From the after wall of the galley on D, where it comes into the casing, up to the foot of the funnel. Not seen in any photograph.'}, g => {
    g.tube([...lineOf('galley/flue/main').line.filter(p => p[0] < 81.4 && p[2] < 32), [78.4, -.5, 32.3]], .525, 18);
  });
  s.part({id: 'upper/funnel-4-ducts', name: 'Air ducts into funnel 4', parent: own, net: ['air/duct/funnel-4/p', 'air/duct/funnel-4/s'], material: 'store/gloss-white', evidence: 'st0393 to starboard and st0394 to port, 11 April 1912; Rau’s Olympic for the rounded end, the blocks and the slits; crew/runs/ventilation.json for what they carry', status: 'photograph', note: 'From the light and air shaft of the galley. The inner side is not seen and is inferred.'}, g => {
    // A closed white box on each side of the casing, on blocks, with dark slits under it.
    // Its after end is round and runs in against the shell, which closes it.
    const {a, b, y0, y1, r, under, top, blocks} = BOXES, low = F.roof(83, 2.5);
    const face = [[b, y0], [b, y1], ...range(0, Math.PI / 2, 8).map(t => [a + r - r * Math.sin(t), y1 - r + r * Math.cos(t)]), [a + r, y0]];
    for (const k of [-1, 1]) {
      const ring = (k > 0 ? face : [...face].reverse()).map(([x, y]) => [x, k * y]), at = z => ring.map(([x, y]) => [x, y, low + z]);
      g.loft([at(under), at(top - .03), at(top)], {closeU: true, creaseCol: k > 0 ? [0, 1, 11] : [0, 10, 11]});
      g.fill(ring, ([x, y]) => [x, y, low + top], {step: .8}); g.fill(ring, ([x, y]) => [x, y, low + under], {step: .8, flip: true});
      for (const x of blocks) g.box([x - .06, Math.min(k * (y0 + .06), k * (y1 - .05)), low - .02], [x + .06, Math.max(k * (y0 + .06), k * (y1 - .05)), low + under + .005], {skip: '-z+z'});
    }
  });
}
// Read with the cameras of the three photographs. Face .6 high at |y| 2.72: 79.0 to
// 85.2 from both sides of Titanic, 78.5 to 86 of Olympic; the roof ends at 85.28.
export const BOXES = {a: 78.9, b: 85.2, y0: 2.02, y1: 2.72, r: .95, under: .14, top: .70, blocks: [80.0, 81.7, 83.4, 85.0]};
export const FLUE = {x0: 66.4, end: [73.2, .65, 31.24], r: .18, chocks: [73.0, 71.4]};
// Where the signal stay to the foremast takes hold of funnel 1: an eye on the
// fore side of the hoop, clear of the exhaust pipe and the ladder. NARA profile
// for the stay; the eye is inferred.
export const signalEye = (() => { const F = funnelOf(1), q = skin(SIGNAL, .085); return F.world([q[0], q[1], F.line]); })();

// The hole a funnel needs in the roofs it goes through: its outline where it
// meets them, whatever their height.
export function opening(n) {
  const F = funnelOf(n);
  return range(0, 1, 72).slice(0, 72).map(t => { const p = skin(t * TAU, .007), w = F.world([p[0], p[1], F.foot(p[0], p[1])]); return [w[0], w[1]]; });
}
