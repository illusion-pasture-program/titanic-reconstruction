// The place of H1598, built from the makers of the working passage so that they
// can be judged against the photograph. Drawn only in a draft, when the build
// runs with PASSAGE_PHOTO=1. It is not part of the ship.
//
// Place, inferred: Olympic, E deck, starboard door in bulkhead K, looking
// forward. The camera stood 1.77 m aft of the frame: then the cross wall beyond
// falls on x 106.07, where the plan has it, with its door in the right place.
// Focal length 953 pixels of the print of 901 by 1200, horizon at row 795,
// vanishing point at column 585.
import {place} from '../core.mjs';
import {deckZ} from '../plan.mjs';
import {between} from '../steel.mjs';
import {HIGH, steelWall, coverMould, hole, doorFrame, louvredLeaf, boltedFrame, flange, pipe, duct, beam} from './passage-kit.mjs';

const K = 102.413, WALL = 106.07 - .075, AFT = 99.9, EYE = [K - 1.77, -7.89, 1.41], W = 901, HT = 1200, VP = [585, 795], F = 953;
const Z = h => deckZ('E', K) + h;
// The lens was shifted. The page has no shift, so it takes a larger picture
// about the vanishing point, from which the print is a part.
export const PRINT = {wide: 2 * VP[0], high: 2 * VP[1], left: 0, top: 0, w: W, h: HT};
export const views = {'passage-h1598': {name: 'The place of H1598', group: 'Working passage, E deck', eye: [EYE[0], EYE[1], Z(EYE[2])], target: [EYE[0] + 5, EYE[1], Z(EYE[2])], fov: 2 * Math.atan(VP[1] / F) * 180 / Math.PI}};

export default function photo(s) {
  const floor = () => Z(0), look = (x, y, turn) => place(x, y, 0, turn);
  s.part({id: 'passage/photo', name: 'Place of H1598, for comparison only', parent: 'passage', material: 'passagePaint', evidence: 'H1598 (Harland & Wolff), Olympic, May 1911', status: 'sister', ship: 'Olympic', note: 'Not part of the ship: a draft to compare with the photograph.'}, g => {
    g.at(look(K - .035, 0, -Math.PI / 2), () => boltedFrame(g, 7.62, floor(), {deep: .10}));
    // Plate over the frame, up to the deck, with the hole of the pipe.
    g.mat('passagePaint'); g.at(look(K - .034, 0, -Math.PI / 2), () => g.quad([7.0, 0, Z(2.12)], [1.4, 0, 0], [0, 0, .45], {step: .3}));
    // This side: smooth wall on the left, pressed steel on the right.
    g.at(look(0, -7.03, 0), () => g.quad([AFT, 0, Z(0)], [K - AFT, 0, 0], [0, 0, HIGH.plate], {step: .35}));
    g.at(look(0, -8.18, Math.PI), () => { steelWall(g, -K + .16, -K + 1.21, {floor}); g.mat('passagePaint'); for (const [a, b] of [[-K + .035, -K + .16], [-K + 1.21, -AFT]]) g.quad([a, 0, Z(0)], [b - a, 0, 0], [0, 0, HIGH.wall], {step: .3}); coverMould(g, -K + .035, -AFT, floor); });
    g.mat('passageHead'); g.quad([AFT, -8.4, Z(HIGH.beam)], [K - AFT, 0, 0], [0, 1.5, 0], {step: .3, back: true});
    // Beyond: the cross wall with its door, and the passage that goes on.
    g.at(look(WALL, 0, -Math.PI / 2), () => { const H = [hole(7.905, .60, 1.98)]; steelWall(g, 6.85, 9.86, {floor, holes: H, worn: 0}); coverMould(g, 6.85, 9.86, floor); doorFrame(g, 7.905, floor(), .60, {h: 1.98, deep: .05, room: false}); louvredLeaf(g, 7.905, floor(), .60, {h: 1.98, opens: false, y: .006}); g.mat('dark'); g.quad([7.6, .05, Z(0)], [.62, 0, 0], [0, 0, 1.98], {step: 1}); });
    g.at(look(0, -5.772, 0), () => { steelWall(g, K, 119, {floor, worn: 0}); coverMould(g, K, 119, floor); });
    g.at(look(0, -6.85, Math.PI), () => { steelWall(g, -119, -WALL, {floor, worn: 0}); coverMould(g, -119, -WALL, floor); });
    g.mat('passageFloor'); g.quad([AFT, -10, Z(HIGH.foot)], [119 - AFT, 0, 0], [0, 4.3, 0], {step: .5});
    for (const {x} of between(K + .05, 119)) beam(g, x, -10, -5.7, Z(HIGH.plate));
    // Overhead on this side: the flat casing, its end turned up into a trough
    // for two lagged pipes; the flanged pipe through the bulkhead.
    const box = (a, b, m) => { g.mat(m ?? 'passageDuct'); g.box(a, b, {bevel: .003, step: .3}); };
    box([AFT, -7.42, Z(2.09)], [K - .035, -7.03, Z(2.38)]); box([K - .40, -7.745, Z(2.085)], [K - .035, -7.42, Z(2.20)]); box([K - .42, -7.755, Z(2.085)], [K - .035, -7.742, Z(2.36)]);
    pipe(g, [[AFT, -7.50, Z(2.30)], [K, -7.50, Z(2.30)]], .052, {mat: 'passageLag'}); pipe(g, [[AFT, -7.63, Z(2.29)], [K, -7.63, Z(2.29)]], .068, {mat: 'passageLag'}); g.mat('passageBand'); g.box([K - 1.0, -7.71, Z(2.21)], [K - .85, -7.44, Z(2.218)], {});
    pipe(g, [[AFT, -7.875, Z(2.27)], [104.9, -7.875, Z(2.27)], [105.22, -7.83, Z(2.27)], [105.4, -7.68, Z(2.27)], [105.46, -7.45, Z(2.27)], [105.46, -6.2, Z(2.27)]], .070, {n: 16});
    for (const x of [K - .15, K - .052]) flange(g, [x, -7.875, Z(2.27)], 0, 1.24);
    // Beyond the frame: the casing turned toward the middle, the seamed duct.
    g.mat('passageDuct'); const flat = [[[K, -7.16], [K, -7.50]], [[103.3, -7.16], [103.45, -7.50]], [[105.5, -5.95], [105.65, -6.30]]]; g.loft(flat.map(([p, q]) => [[...p, Z(2.38)], [...p, Z(2.09)], [...q, Z(2.09)], [...q, Z(2.38)]]), {closeU: true, creaseCol: [0, 1, 2, 3, 4], creaseRow: [1], flip: false, both: true});
    duct(g, [K, 103.2, 104.0, 104.65], -7.79, -7.52, () => Z(2.385), .19, {seams: .74}); g.mat('passageDuct'); g.box([104.3, -7.75, Z(2.2)], [104.62, -6.6, Z(2.37)], {bevel: .02, step: .3});
    pipe(g, [[102.5, -6.1, Z(2.2)], [118, -6.1, Z(2.2)]], .03, {}); pipe(g, [[105.46, -6.25, Z(2.24)], [118, -6.25, Z(2.24)]], .05, {});
    // Sun came in from the right beyond the frame, and light from behind.
    g.lamp([105.45, -8.75, Z(.30)], [1, .97, .9], 7, .12); g.lamp([100.45, -7.45, Z(.75)], [1, .97, .9], .8, .2); g.lamp([113, -6.3, Z(1.0)], [1, .97, .9], 1.5, .1);
  });
}
