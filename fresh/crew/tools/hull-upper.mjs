// The steel over the high rooms on A and round the halls of the first-class stairs, for
// hull-runs.mjs, which writes it into crew/runs/hull.json with the rest (board #2652, #2676).
//
//   CLOSED        where the boat deck has no beams, though the plan has no opening there:
//                 under the two raised roofs, and round the dome of the after stair
//   upper(tools)  the beams of the raised roofs, and the girders on the columns of the halls
//   upperGroups   what each rests on
import {plan, inside, RAISED, UNDER} from '../../ship/plan.mjs';
import {ROOF_UNDER, sectionUnder} from '../../ship/steel.mjs';

const roof = id => plan.houses.boat.platforms.find(p => p.id === id), rect = (a, b, y) => [[a, -y], [b, -y], [b, y], [a, y]];
export const ROOFS = [
  // The fan room abaft funnel 4 has its floor at the height of the roof it stands in.
  {name: 'smoke', rings: [roof('boat-smoking-room-raised-roof').ring, roof('fan-floor').ring]},
  {name: 'lounge', rings: [roof('boat-lounge-raised-roof').ring], crown: roof('lounge-crown')},
];
// The letters of NARA leave x 87.90 to 94.17 free round the dome. H1579 and the photograph of
// the after hall (Olympic) show the four corners plain (#2590): the beams end inboard of the
// oak girder at y 3.31, which carries their ends.
const DOME = {ring: rect(87.90, 94.17, 3.15)}; // hull-runs.mjs looks each .1: they end by 3.25, on its table
export const CLOSED = [...ROOFS.flatMap(r => r.rings.map(ring => ({d: 'boat', ring}))), {d: 'boat', ...DOME}];

// Girders under the roof of the smoking room, each side over the line of the casing and the block,
// from the fire wall to the block, and the one pillar under each. H1548 and H1549 (Olympic) and
// Fig. 82 show them cased, and no other member under that ceiling.
const SMOKE = {y: 3.17, from: 66.653, to: 76.065, pillar: '64A'};
// The same in the lounge, from the casing abaft the bookcase to the wall of the reading room, each on
// two pillars. H1546 and H1547 (Olympic) show both cased; the places as rooms/lounge-ceiling.mjs draws them.
const LOUNGE = {y: 3.0, from: 121.77, to: 132.93, pillars: [['6A', '6A'], [130.3, '1F2F']]};

export function upper({add, frames, cuts, framed, holds, girder, run, deckZ, at, RIDER}) {
  const deep = sectionUnder('roof').deep, TH = ROOF_UNDER;
  for (const k of [-1, 1]) {
    const y = k * SMOKE.y, side = k < 0 ? 's' : 'p', foot = x => deckZ('boat', x) + RAISED - TH - deep, X = [SMOKE.from, ...frames.filter(f => f.x > SMOKE.from + .01 && f.x < SMOKE.to - .01).map(f => f.x), SMOKE.to], x = at(SMOKE.pillar);
    add(`girder/roof/${side}smoke-0`, 'girder', X.map(x => [x, y, foot(x) - RIDER[1] / 2]), RIDER, {side: [0, 1, 0], g: 'girder-smoke'});
    add(`pillar/A/${SMOKE.pillar}-${side}i`, 'pillar', [[x, y, deckZ('A', x)], [x, y, foot(x) - RIDER[1]]], {d: .145}, {g: 'pillar-smoke'});
  }
  for (const k of [-1, 1]) {
    const y = k * LOUNGE.y, side = k < 0 ? 's' : 'p', foot = x => deckZ('boat', x) + RAISED - TH - deep, X = [LOUNGE.from, ...frames.filter(f => f.x > LOUNGE.from + .01 && f.x < LOUNGE.to - .01).map(f => f.x), LOUNGE.to];
    add(`girder/roof/${side}lounge-0`, 'girder', X.map(x => [x, y, foot(x) - RIDER[1] / 2]), RIDER, {side: [0, 1, 0], g: 'girder-lounge'});
    for (const [p, name] of LOUNGE.pillars) { const x = at(p); add(`pillar/A/${name}-${side}i`, 'pillar', [[x, y, deckZ('A', x)], [x, y, foot(x) - RIDER[1]]], {d: .145}, {g: 'pillar-lounge', ...(name.length > 3 ? {on: `steel/carling/A/post-${name}-${side}`} : {})});
      // Between two frames its foot stands on a carling from beam to beam, under the plank of A.
      if (name.length > 3) { const a = Math.max(...frames.filter(f => f.x < x).map(f => f.x)), b = Math.min(...frames.filter(f => f.x > x).map(f => f.x)), dep = sectionUnder('A').deep, z = X => deckZ('A', X) - UNDER - dep / 2; add(`carling/A/post-${name}-${side}`, 'trunk carling', [[a, y, z(a)], [b, y, z(b)]], [.09, dep], {side: [0, 1, 0], look: k, g: 'carling-post'}); } }
  }
  // A shaft that goes through the boat deck here goes through the roof: its opening is framed there,
  // with a carling each side to the next whole beam, as hull-runs.mjs does it for a deck.
  const own = framed.filter(o => CLOSED.some(c => inside(c.ring, (o.a + o.b) / 2, (o.lo + o.hi) / 2) && c.ring !== DOME.ring));
  const through = (x, y) => own.some(o => holds(o, x, 'boat') && y > o.lo && y < o.hi);
  for (const o of own) for (const [y, look] of [[o.lo, -1], [o.hi, 1]]) {
    const free = frames.filter(f => !own.some(q => holds(q, f.x, 'boat') && y > q.lo - .001 && y < q.hi + .001)).map(f => f.x), a = Math.max(...free.filter(x => x <= o.a)), b = Math.min(...free.filter(x => x >= o.b));
    const z = x => deckZ('boat', x) + RAISED - TH - deep / 2; add(`carling/roof/${o.of[0].replace(/^(air|galley)\//, '').replaceAll('/', '-')}-${look < 0 ? 's' : 'p'}`, 'trunk carling', [[a, y, z(a)], [b, y, z(b)]], [.09, deep], {side: [0, 1, 0], look, g: 'carling-trunk', for: o.of});
  }
  for (const {name, rings, crown} of ROOFS) for (const f of frames) {
    // 0 no roof, 1 roof, 2 crown: a beam ends where that changes.
    const state = y => cuts.some(o => inside(o, f.x, y)) || !rings.some(o => inside(o, f.x, y)) || through(f.x, y) ? 0 : crown && inside(crown.ring, f.x, y) ? 2 : 1, D = .02;
    let from = -10, now = state(from), k = 0;
    for (let i = 1; i <= 20 / D; i++) {
      const y = -10 + i * D, s = state(y); if (s === now) continue;
      if (now && y - from > .3) { const z = deckZ('boat', f.x) + (now === 2 ? crown.rise : RAISED) - TH - deep / 2; add(`beam/roof/${name}-${f.name}${k ? '-' + k : ''}`, 'beam', [[f.x, from, z], [f.x, y, z]], [.09, deep], {side: [1, 0, 0], g: 'beam-roof'}); k++; }
      from = y; now = s;
    }
  }
  // Oak girders of the halls stand on oak columns: BEAMS and COLS of ship/rooms/stairs.mjs.
  // On A the inner columns carry the edge of the well of the hall above.
  girder('boat', 6.24, run(155.62, 165.62), 'h', 'girder-hall');
  girder('A', 6.24, run(155.62, 165.62), 'h', 'girder-hall');
  girder('A', 3.167, run(155.62, 161.64), 'hi', 'girder-hall');
  girder('boat', 3.31, run(85.30, 94.22), 'ha', 'girder-hall');
}

export const upperGroups = {
  'beam-roof': {evidence: 'The Shipbuilder 1911: "12 ft. 3 in." for the lounge, from deck to deck; sale of Olympic, 1935: 11 ft 4 clear in the lounge, 11 ft 6 in the smoking room', status: 'inferred', note: 'No drawing opened shows this framing. A beam of the boat deck\'s section on every frame, under planks and a plate of .057 (steel.mjs, ROOF_UNDER), leaves 3.525 clear under it: .02 for lath and plaster in the smoking room, .07 in the lounge. They end on the walls of the house. Beams under the crown of the lounge stand .442 higher, over the ring of the plan: its height from the roof of Olympic, June 1911, and the plaster under it.'},
  'girder-smoke': {evidence: 'Harland & Wolff H1548 and H1549; Shipbuilder 1911, Fig. 82, all Olympic', status: 'sister', note: 'Two, cased in mahogany, along the line of the bar casing and the light shaft; nothing runs athwart between the girder and the screens. The case ends 3.304 (+-.025) over the floor by two cameras. That the tee of the other decks lies in it is inferred; it would end at 3.41.'},
  'pillar-smoke': {evidence: 'Harland & Wolff H1548 and H1549; Shipbuilder 1911, Fig. 82, all Olympic', status: 'sister', note: 'One cased pillar a side, 71.55 (+-.045) by the cameras and 71.22 by the plate; set on frame 64A, 71.323. What carries its foot under A is unresolved: no girder of A is listed there.'},
  'girder-lounge': {evidence: 'Harland & Wolff H1546 and H1547, both Olympic', status: 'sister', note: 'Two, cased in oak, from the casing abaft the bookcase to the wall of the reading room. The soffit of the case is 3.34 (+-.015) over the floor by two cameras. That the tee of the other decks lies in it is inferred; it ends at 3.41.'},
  'carling-post': {evidence: 'Harland & Wolff H1546 and H1547 for the post over it', status: 'inferred', note: 'A post between two frames needs something to stand on: a carling between the two beams of A, as deep as they are. No drawing shows it.'},
  'pillar-lounge': {evidence: 'Harland & Wolff H1546 and H1547; Shipbuilder 1911, Fig. 80, all Olympic', status: 'sister', note: 'Two cased posts a side, .24 square, 124.20 and 130.30 (+-.05) by the cameras. The after one is set on frame 6A, 124.359; the forward one stands midway between 1F and 2F. That a tube stands in the case is inferred. What carries their feet under A is unresolved: no girder of A is listed there.'},
  'girder-hall': {evidence: 'Sale list of Olympic, 1935, lots 3521, 3525 and 3538: casings to cross members on so many columns; Rau and H1576 to H1579 for the oak girders on their columns', status: 'sister', note: 'Seen cased. That a tee .114 deep lies in the case is inferred from the girders of the other decks; with beam and case it reaches .386 under the boat deck and .412 under A, where the photographs gave .406 before the steel was known. The one athwart in the after hall, x 87.78, cases the beam 46A and needs no girder.'},
};
