// Air for the stokeholds, from the boat deck to the bunker faces. Owner's note 40:
// "where does this go?" A trunk stood under the deckhead and stopped there.
//
// The Shipbuilder 1911, Plate VI and Fig. 44. Two Sirocco fans to a boiler room stand
// amidships on F, before or abaft the boiler casing. The shaft that feeds them comes down
// inside the casing from the boat deck. From each fan a trunk goes down through F, turns
// outboard close under it, over the open well of G, and drops at both ends of the boiler
// room, where it spreads into a flat box on the bunker face. So it never enters the rooms
// above. Lines: fresh/crew/runs/ventilation.json, groups 0, 2 and 3, moved by less than
// half a metre where the opening in G or a ladder wants it.
import {mix, add, sub, mul, unit, len, cross} from '../core.mjs';
import {deckZ, plan} from '../plan.mjs';
import {facing, nearest} from '../steel.mjs';
import {FIG, PLATE, side, strongs, top, wells} from './machinery-kit.mjs';
import {note} from './machinery-joints.mjs';
import {named, RUNS_AT} from '../networks.mjs';
import {MOUTH, PAIRED, fans, head, inner, mouthOf, openOf, pairOf} from './stokehold-room.mjs';
import {SIZES} from '../props/stokehold-fans.mjs';
import {readFileSync} from 'node:fs';

const RUNS = JSON.parse(readFileSync(new URL('ventilation.json', RUNS_AT), 'utf8')).groups;
// One line for both sides, or where they differ (room 6) the one of that side.
const find = (k, id, side = 'p') => RUNS[k].entries.find(e => e.id === `air/duct/${id}` || e.id === `air/duct/${id}/${side}`);
const BUNKER = .037, BACK = .105, FRONT = .385; // the box stands on the stiffeners of the bunker
export const LIP = 5.70;                        // its lower edge, 3.3 m over the plates
// To port in room 6 a ladder comes up at each end, and the trunk is narrow and stands clear
// of the climber: outboard of the one forward, inboard of the one aft, over the shoulder of
// the uptake. `neck` is where it enters the flat box, past the main steam pipe.
const PORT6 = {fore: {y: 5.34, w: .29}, aft: {y: 4.73, w: .28, neck: 5.02}};

// Four corners round p for a trunk that runs along d: half `w` along W, half `h` across.
const ring = (p, d, W, w, h, k = 1) => { const V = cross(d, W); return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => add(p, add(mul(W, a * w), mul(V, b * h * k)))); };
// Angle bars round a joint of the plating, on the ring q, `along` the trunk.
function collar(g, q, along, out = .045) {
  const c = q.reduce((s, p) => add(s, mul(p, .25)), [0, 0, 0]), wide = q.map((p, i) => add(p, mul(add(unit(sub(p, q[(i + 1) % 4])), unit(sub(p, q[(i + 3) % 4]))), out))), t = mul(unit(along), .022); void c;
  g.loft([q.map(p => sub(p, t)), wide.map(p => sub(p, t)), wide.map(p => add(p, t)), q.map(p => add(p, t))], {closeU: true, creaseCol: [0, 1, 2, 3, 4], creaseRow: [1, 2]});
}
// Trunk of plate through `pts`, which lie in one plane across W. Mitred at the bends.
function trunk(g, pts, W, w, h, {caps = [0, 0], every = 2.4, line = pts} = {}) {
  const dir = pts.slice(1).map((p, i) => unit(sub(p, pts[i]))), rows = [];
  pts.forEach((p, i) => {
    const a = dir[i - 1] ?? dir[0], b = dir[i] ?? dir.at(-1), va = cross(a, W), vb = cross(b, W), dot = va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2], V = mul(add(va, vb), 1 / (1 + dot));
    rows.push([[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => add(p, add(mul(W, x * w), mul(V, y * h)))));
  });
  for (let i = 1; i < rows.length; i++) {
    const L = len(sub(pts[i], pts[i - 1])), n = Math.max(1, Math.ceil(L / .9)); g.loft(Array.from({length: n + 1}, (_, k) => rows[i - 1].map((p, c) => [0, 1, 2].map(q => mix(p[q], rows[i][c][q], k / n)))), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
    const m = Math.max(1, Math.round(L / every)); if (L > .9) for (let k = 0; k <= m; k++) { const t = mix(Math.min(.45, h * 1.15 / L), 1 - Math.min(.45, h * 1.15 / L), k / m); collar(g, ring([0, 1, 2].map(q => mix(pts[i - 1][q], pts[i][q], t)), dir[i - 1], W, w, h), dir[i - 1]); }
  }
  for (const [k, q, d] of [[0, rows[0], -1], [1, rows.at(-1), 1]]) if (caps[k]) { const c = d > 0 ? q : [...q].reverse(); g.quad(c[0], sub(c[1], c[0]), sub(c[3], c[0]), {step: .6}); }
  note(g, 'trunk', line, {w, h});
}

export function air(s, extents) {
  const X = [1, 0, 0], Y = [0, 1, 0];
  for (let n = 1; n <= 6; n++) {
    const [a, e] = extents[n], hole = wells('G', a, e)[0], six = n === 6;
    s.part({id: `machinery-br${n}-air/duct`, name: `Air trunks, boiler room ${n}`, parent: `machinery-br${n}`, material: 'machPlate', net: named('ventilation', new RegExp(`^air/duct/stoke-${n}/(head|cross|aft|fore)`)), evidence: `${PLATE('VI')} and ${FIG(44)}: from the fans on F across under that deck and down at both ends of the room, where they spread into a flat box on the bunker face`, status: n < 3 ? 'sister' : 'inferred', ...(n < 3 ? {ship: 'Olympic'} : {}), note: n < 3 ? 'Joints of the plating and hangers inferred' : `Carried over from rooms 1 and 2.${six ? ' To port the trunk goes round abaft the stair from F to G, and is narrower beside the ladder: inferred' : ''}`}, g => {
      for (const q of [1, -1]) {
        const own = q > 0 ? 'p' : 's', line = find(2, `stoke-${n}/cross`, own).path, drops = ['aft', 'fore'].map(k => [k, find(3, `stoke-${n}/${k}`, own)]).filter(([, d]) => d).map(([k, d]) => ({x: d.path.at(-1)[0], fore: k === 'fore'}));
        const yo = Math.min(Math.abs(line.at(-1)[1]), hole[3] - .16 - .51), F = top('F', line[0][0]), z = Math.min(line[1][2], F - .394 - .03 - (six && q > 0 ? .21 : .35)) /* under the webs of the girders of F */, xc = PAIRED ? line.at(-1)[0] : line[0][0], port6 = six && q > 0, fall = z - F;
        g.mat('machPlate');
        const across = port6 ? 193.32 : xc, z6 = port6 ? F - .86 /* its own height, not one step under the list, which is made from it */ : z, h = port6 ? .27 : .35, wx = port6 ? .34 : .5;
        // Its head, as wide as the flange of the fan and beside the middle line (stokehold-room.mjs). The line of the list begins .02 over the deck, in the mouth of the fan.
        if (PAIRED) {
          const pair = pairOf(n), {size, x: xf} = pair, open = openOf(pair), out = SIZES[size].out, ym = (out + .012) / 2, wy = (out - .012) / 2, mouth = [xf, q * ym, F + .02];
          if (port6) { // no room to swing out before the stair: drawn in under the flange, aft, and then across
            const at = (d, a, z0) => ring([xf, q * ym, F - z0], [0, 0, 1], X, a, d); g.loft([at(wy, open, 0), at(wy, h, .34)], {closeU: true, both: true, creaseCol: [0, 1, 2, 3, 4]}); collar(g, at(wy, open, .024), [0, 0, 1], .08);
            trunk(g, [[xf, q * ym, F - .34], [xf, q * ym, z6], [across - .34, q * ym, z6]], Y, wy, h, {caps: [0, 1], line: [mouth, [xf, q * ym, z6], [across - .34, q * ym, z6]]}); trunk(g, [[across, q * out, z6], [across, q * (PORT6.fore.y + PORT6.fore.w), z6]], X, wx, h, {caps: [0, 1], line: [[across, q * ym, z6], [across, q * PORT6.fore.y, z6]]}); // closed at the far wall of the leg it feeds
          } else { const y1 = Math.min(2.6, yo - .9); head(g, {q, xc: xf, xe: xc, size, open, F, z, h: .35, w: .49, y1, collar}); trunk(g, [[xc, q * y1, z], [xc, q * (yo - .51), z]], X, .49, .35, {line: [mouth, [xf, q * ym, z], ...(xf !== xc ? [[xc, q * ym, z]] : []), [xc, q * (yo - .51), z]]}); }
          note(g, 'outlet', [mouth], {to: `air/fan/stoke-${n}`});
        } else {
        if (port6) { trunk(g, [[xc, q * 1.4, F], [xc, q * 1.4, z6], [across - .34, q * 1.4, z6]], Y, .35, h, {caps: [0, 1]}); trunk(g, [[across, q * 1.75, z6], [across, q * (PORT6.fore.y + PORT6.fore.w), z6]], X, wx, h, {caps: [0, 1], line: [[across, q * 1.4, z6], [across, q * PORT6.fore.y, z6]]}); } // closed at the far wall of the leg it feeds
        else trunk(g, [[xc, q * 1.4, F], [xc, q * 1.4, z], [xc, q * (yo - .51), z]], X, .49, .35);
        // Where it comes through F: an angle round it, bolted to the deck.
        collar(g, ring([xc, q * 1.4, F - .024], [0, 0, 1], X, port6 ? .27 : .5, .35), [0, 0, 1], .10);
        note(g, 'outlet', [[xc, q * 1.4, F]], {to: `air/fan/stoke-${n}`});
        }
        // Along the ship, and down at the ends.
        // A strong beam of G that crosses the well there is passed, on the side that is nearer.
        const half = six && q > 0 ? .30 : .37, clear = (x, lo, hi) => { let best = x, far = Infinity; for (let v = lo; v <= hi + 1e-9; v += .01) if (!strongs(a, e).some(s => Math.abs(v - s) < half + .11) && Math.abs(v - x) < far) { far = Math.abs(v - x); best = v; } return best; };
        const px = d => clear(d.fore ? Math.min(hole[2] - .51, e - .40) : Math.max(hole[0] + .51, a + .40), hole[0] + half, hole[2] - half), ends = drops.map(d => ({...d, x: px(d), wall: d.fore ? e - BUNKER : a + BUNKER, f: d.fore ? -1 : 1}));
        const leg = d => port6 ? PORT6[d.fore ? 'fore' : 'aft'] : {y: yo, w: .51}, low = d => (d.fore && six ? top('G', (a + e) / 2) : top('G', (a + e) / 2)) - .5;
        if (port6) for (const d of ends) { const {y, w} = leg(d); trunk(g, [[d.fore ? across + wx - .01 : across - wx + .01, q * y, z6], [d.x, q * y, z6], [d.x, q * y, low(d)]], Y, w, h - .015); }
        else if (ends.length > 1) trunk(g, [[ends[0].x, q * yo, low(ends[0])], [ends[0].x, q * yo, z], [ends[1].x, q * yo, z], [ends[1].x, q * yo, low(ends[1])]], Y, .51, .35);
        else trunk(g, [[xc - .5, q * yo, z], [ends[0].x, q * yo, z], [ends[0].x, q * yo, low(ends[0])]], Y, .51, .35, {caps: [1, 0]});
        // It lies in straps from the beams of F.
        const straps = (x, y, w) => { const f = nearest(x), u = top('F', f.x) - .252, x0 = facing(f.x) > 0 ? f.x + .02 : f.x - .07 /* under the flange */; g.mat('machPlate'); for (const k of [-1, 1]) g.box([x0, q * y + k * (w + .008) - .006, z6 - h - .012], [x0 + .05, q * y + k * (w + .008) + .006, u], {step: .8}); g.box([x0, q * y - w - .014, z6 - h - .012], [x0 + .05, q * y + w + .014, z6 - h], {step: .8}); };
        const xs = [...ends.map(d => d.x), port6 ? across : xc], x0 = Math.min(...xs) + .9, x1 = Math.max(...xs) - .9; for (let k = 0, m = Math.max(1, Math.round((x1 - x0) / 2.7)); k <= m; k++) { const x = mix(x0, x1, k / m); if (Math.abs(x - (port6 ? across : xc)) > .75) { const {y, w} = leg({fore: x > across}); straps(x, y, w); } }
        // The flat box on the bunker face.
        for (const d of ends) {
          const {w, y, neck = y} = leg(d), z0 = low(d), hx = port6 ? h : .35, f = d.f, near = d.wall + f * (BACK - BUNKER), far = d.wall + f * (FRONT - BUNKER), out = Math.min(12.7, side(d.wall, LIP) - .35), inn = six && d.fore ? 5.06 : 4.7;
          const at = (z, p, r, i, o) => { const [xa, xb] = [p, r].sort((m, k) => m - k), [ya, yb] = [q * i, q * o].sort((m, k) => m - k); return [[xb, yb, z], [xa, yb, z], [xa, ya, z], [xb, ya, z]]; };
          const rows = [at(z0, d.x - hx, d.x + hx, y - w, y + w), at(z0 - .85, near, far, neck - w, neck + w), at(6.02, near, far, inn, out), at(LIP, near, far, inn, out)];
          g.mat('machPlate'); for (let i = 1; i < 4; i++) { const m = i === 2 ? 3 : i === 1 ? 2 : 1; g.loft(Array.from({length: m + 1}, (_, k) => rows[i - 1].map((p, c) => [0, 1, 2].map(v => mix(p[v], rows[i][c][v], k / m)))), {closeU: true, flip: true, creaseCol: [0, 1, 2, 3, 4]}); }
          for (const i of [0, 1, 2]) collar(g, [...rows[i]].reverse(), [0, 0, 1], i > 0 ? .02 : .045);
          // Its open mouth: a lip of half-round and the dark within, over upright stays.
          g.tube([...rows[3], rows[3][0]], .012, 6); for (let k = 1, m = Math.round((out - inn) / 1.1); k < m; k++) { const v = q * mix(inn, out, k / m); g.quad([Math.min(near, far), v, LIP], [Math.abs(far - near), 0, 0], [0, 0, .2], {step: 1}); g.quad([Math.min(near, far), v, LIP], [Math.abs(far - near), 0, 0], [0, 0, .2], {step: 1, back: true}); }
          g.mat('soot'); { const [r1, , r3] = rows[3]; g.quad([r3[0], r3[1], LIP + .2], [r1[0] - r3[0], 0, 0], [0, r1[1] - r3[1], 0], {step: 1.2, back: true}); }
          note(g, 'mouth', [[(near + far) / 2, q * (inn + out) / 2, LIP], [d.x, q * y, z0]]); // the mouth, and the ring where the box takes the trunk
        }
        void fall;
      }
    });
  }
  // The shafts that bring the air down, inside the boiler casings, to the fan rooms.
  s.part({id: 'machinery-air-shafts/duct', name: 'Air shafts to the stokehold fans', parent: 'machinery', material: 'machPlate', net: named('ventilation', /^air\/duct\/stoke-\d\/trunk$/), evidence: 'National Archives (NARA) plans of the boat deck to C, The Shipbuilder 1911 plans of D and E: FAN TRUNK in an end of each boiler casing; Wilding, British inquiry 19919; Plate VI', status: 'sister', ship: 'Olympic', note: 'The slope below C is drawn for room 2, inferred for 3 to 6. Joints of the plating inferred'}, g => {
    for (const r of RUNS[0].entries) { const [l, w] = r.size, pts = r.path.map((p, i) => i ? p : [p[0], p[1], top('boat', p[0]) - .02]); g.mat('machPlate'); const x = MOUTH.wall[r.id.match(/stoke-(\d)/)[1]]; const room = r.id.match(/stoke-(\d)/)[1], m = x && mouthOf(room, deckZ); shaft(g, pts, ...inner([l, w]), x && {x, lo: m[1], hi: m[3]}); note(g, 'outlet', [pts[0]], {to: 'the head on the boat deck'}); note(g, 'outlet', [pts.at(-1)], {to: r.to}); }
  });
  fans(s); void plan;
}
// Level sections, so that the trunk keeps its length along the ship where it leans.
// `mouth`: the upright opening in the wall of the fan room in which its last stretch ends (Plate VI).
// One looks into it from the fan room. Without, in the casing, it is sooty; within, where clean air
// comes down, painted like the ducts of H1598 (inferred).
function twice(g, rows) { const o = {closeU: true, creaseCol: [0, 1, 2, 3, 4]}; g.mat('machPlate'); g.loft(rows, {...o, flip: true}); g.mat('passageDuct'); g.loft(rows, o); g.mat('machPlate'); }
function shaft(g, pts, l, w, mouth) {
  const at = p => [[l, w], [-l, w], [-l, -w], [l, -w]].map(([x, y]) => [p[0] + x, p[1] + y, p[2]]);
  if (mouth) {
    const from = at(pts.at(-2)), way = Math.sign(pts.at(-1)[0] - pts.at(-2)[0]), to = [[1, w], [-1, w], [-1, -w], [1, -w]].map(([s, y]) => [mouth.x, y, s === way ? mouth.hi : mouth.lo]), part = t => from.map((p, k) => p.map((v, q) => mix(v, to[k][q], t)));
    twice(g, [0, .25, .5, .75, .97, 1].map(part)); note(g, 'trunk', pts.slice(-2), {w, h: l}); pts = pts.slice(0, -1);
  }
  for (let i = 1; i < pts.length; i++) { const L = Math.abs(pts[i][2] - pts[i - 1][2]), n = Math.max(1, Math.ceil(L / 1.6)); twice(g, Array.from({length: n + 1}, (_, k) => at([0, 1, 2].map(q => mix(pts[i - 1][q], pts[i][q], k / n))))); for (let k = 0; k < Math.max(1, Math.round(L / 2.7)); k++) collar(g, [...at([0, 1, 2].map(q => mix(pts[i - 1][q], pts[i][q], (k + .5) / Math.max(1, Math.round(L / 2.7)))))].reverse(), [0, 0, 1], .05); }
  note(g, 'trunk', pts, {w, h: l});
}
