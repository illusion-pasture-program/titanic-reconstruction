// The store: one shelf of materials for the whole ship, kept by `propmaster`.
// Catalogue, sources and rules: crew/props/STORE.md. Layers: textures/store.py.
//
// A colour is what the stuff is under white light, never what a picture of a
// lamplit room shows. It is written as CIE L*a*b* or, where physics gives it,
// as reflectance in linear red, green, blue. The tint for the card is worked
// out from it and the mean of the layer, so one oak is one oak on any layer.
//
// Names are `store/<substance>-<state>`. `~0` to `~5` after a name is wear, the
// scale of STORE.md; a name without it is ~1, new and a few days used.
import {existsSync, readFileSync} from 'node:fs';

const read = (p, d) => { const u = new URL(p, import.meta.url); return existsSync(u) ? JSON.parse(readFileSync(u, 'utf8')) : d; };
export const LAYERS = read('../../textures/store.json', {});
// The tone of the face of the drawn layers that old names keep: textures/store.py.
const GROUND = read('../../textures/store-ground.json', {});
const MEANS = read('../../../public/fresh/tex/means.json', {});
export const meanOf = tex => LAYERS[tex]?.mean ?? MEANS[tex] ?? [1, 1, 1];

export function lab(L, a, b) {
  const y = (L + 16) / 116, f = t => t > 6 / 29 ? t ** 3 : (t - 16 / 116) / 7.787, X = f(y + a / 500) * .95047, Y = f(y), Z = f(y - b / 200) * 1.08883;
  return [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .2040 * Y + 1.0570 * Z].map(v => Math.min(1, Math.max(.001, v)));
}
export function toLab([r, g, b]) {
  const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((.4124 * r + .3576 * g + .1805 * b) / .95047), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

// Where a number comes from. `basis` is measured (published measurement of this
// substance), derived (measured, then changed by a rule named in STORE.md) or
// inferred (chosen; the reason is given).
const SDB = id => 'Spectral Materials Database ' + id, NK = 'reflectance from n, k: ', PA = 'Peker and Ayata 2024', PB = 'physicallybased.info';
const M = 'measured', D = 'derived', I = 'inferred';

// name: [class, colour, layer, {rough, metal, coat, bump, scale}, basis, source]
const wood = (colour, layer, rough, coat, basis, known, more = {}) => ['wood', colour, layer, {rough, coat, bump: 1, ...more}, basis, known];
const metal = (colour, layer, rough, basis, known, more = {}) => ['metal', colour, layer, {rough, metal: 1, bump: 1, ...more}, basis, known];
const paint = (colour, rough, coat, basis, known, more = {}) => ['paint', colour, 'storePaint', {rough, coat, bump: 1, ...more}, basis, known];
const cloth = (colour, layer, basis, known, more = {}) => ['cloth', colour, layer, {rough: .92, bump: 1, ...more}, basis, known];
const dye = 'No dye of the ship is known; the depth follows the pictures, the hue is chosen';
// Mean of storeWeep over its clean ground, in red, green and blue: read from the drawn layer.
const WEEP = [.981, .976, .969];
const ENAMEL = lab(81, 1.5, 12), ENAMEL_FOOT = [.977, .974, .969]; // paint of the main engines; the same mean of storeEnamelFoot
const BED_FOOT = [.862, .821, .760]; // the same of storeBedFoot
const BED = lab(21, -3, 3), over = (c, k) => c.map((v, i) => v * k[i]);

const SHELF = {
  // --- woods
  'oak': wood(lab(43, 10, 26), 'storeOak', .40, .45, D, `Bare oak 63, 5, 26: ${SDB('00435')}. Polished, to the tone between the lit and the shaded oak of the lounge as it survives (briefs/survivors.md, 4)`),
  'oak-plain': wood(lab(43, 10, 26), 'storeOakPlain', .42, .35, D, 'As oak, sawn plain: furniture and plain cabins'),
  // The same wood in the same polish as the board it is cut from: exactly the
  // colour of oak. Rau, 1911: open faces of six carvings give .85 to 1.03 of the
  // plain wood beside them (crew/oak-tone.py). Hollows are dark by the light alone.
  'oak-carved': wood(lab(43, 10, 26), 'storeOakPlain', .46, 0, D, 'The colour of oak, 1 to 1: Rau 1911, open faces of carvings .85 to 1.03 of the plain wood beside them. No second shine of varnish, as on every drawn carving: on small forms it lay as a grey film with white sparks', {bump: .5}),
  'oak-dark': wood(lab(25, 8, 15), 'storeOak', .40, .45, I, 'Stained oak: tone from Shipbuilder 1911, Plate II and Figs 79, 112'),
  'oak-pale': wood(lab(58, 8, 28), 'storeOakPlain', .48, .20, D, `Waxed only: bare oak, ${SDB('00435')}, darkened by the rule for wax`),
  'mahogany': wood(lab(22, 15.5, 15), 'storeMahogany', .36, .75, D, `Bare mahogany 35, 12, 14: ${PA}. Under polish darker by 13 and redder by the rule, 30 in 100, its middle. Olympic's library dado and smoking-room mirror as they survive: 12 to 19 beside white`),
  'mahogany-dark': wood(lab(16, 12, 10), 'storeMahogany', .36, .75, D, 'As mahogany, stained: smoking room, Fig. 82, and the dado of the library as it survives'),
  'mahogany-dark-oiled': wood(lab(13, 8, 7), 'storeMahogany', .60, .08, D, 'The same board as mahogany-dark, oiled and not polished: third-class berths and washstand in BL24990/053 (Olympic) and H1359 (Laurentic), nearly black on the plate, and no window or basin mirrored in them. The hue is that of mahogany-dark; an orthochromatic plate shows red darker than it was, so the tone lies between the two'),
  'walnut-pale': wood(lab(56, 8, 23), 'storeWalnut', .38, .55, D, `"Delicate light fawn brown": Shipbuilder 1911, p. 72. Bare walnut 47 to 50, 7, 18: ${SDB('00440')}, ${PA}; French walnut is the paler`),
  'walnut': wood(lab(41, 9, 21), 'storeWalnut', .38, .55, D, `Bare walnut 47 to 50, 7, 18: ${SDB('00440')}, ${PA}, polished`),
  'walnut-dark': wood(lab(26, 8, 14), 'storeWalnut', .38, .60, I, 'Walnut stained: Fig. 79'),
  'sycamore': wood(lab(76, 3, 21), 'storeFineWood', .40, .50, I, `Paler than maple, 66, 5, 23: ${SDB('00434')}. The walls that survive are yellowed`),
  'boxwood': wood(lab(68, 7, 29), 'storeFineWood', .36, .50, I, 'Inlaid lines in mahogany, asked for by B-58 (H1728). Between sycamore and satinwood, chosen: no measurement found'),
  'satinwood': wood(lab(58, 11, 36), 'storeFineWood', .36, .60, I, 'Survivor of C-82 and usual colour of the wood'),
  'ash': wood(lab(66, 6, 26), 'storeOakPlain', .44, .35, I, 'Usual colour: oars, handles of shovels'),
  'teak': wood(lab(37, 12, 25), 'storeTeak', .42, .45, I, 'Varnished teak: window frames, rails, Fig. 84; red-brown bare on the windows that survive'),
  'teak-dark': wood(lab(25, 9, 16), 'storeTeak', .42, .40, I, 'Teak stained: turned work and screens of the cooling room'),
  // One wood for benches, chairs and tables of the third class (#2595, #2606).
  'teak-worn': wood(lab(17, 5, 9), 'storeTeak', .36, .55, D, 'Teak of the third-class rooms, near black, polished by use. Teak: Shipbuilder 1911, p. 101. Depth and gloss: RMG 20506 and 20507. Hue inferred'),
  'teak-bare': wood(lab(52, 9, 26), 'storeTeak', .72, 0, I, 'Oiled or bare, not yet weathered'),
  'teak-scrubbed': wood(lab(68, 3, 14), 'storeTeak', .82, 0, I, 'Holystoned: gratings. Deck seats are oak-plain, lot 4233 of 1935. For laid deck the layer `teak` has the seams'),
  'teak-weathered': wood(lab(60, 5, 16), 'storeTeak', .78, 0, D, 'Teak rails out of doors, varnish gone: dull and pale. Broad rail aft on A, st0402, by the plate tool: 2.6 (shade) to 3.2 times (sun) the light of varnished teak (#2694). Hue inferred between bare and scrubbed'),
  'beech-varnished': wood(lab(43, 8, 21), 'storeBeech', .34, .60, D, 'Deck chairs. The chair sold in 2012, its lightest wood (found/deck-chair/rr-2012-1 to 4: 33 to 43, 7.5, 21.5 beside white). On board, in full sun at 4 m, it had 2.2 times the light of lab 31 by the plate tool (#2671, #2694); the .055 to .065 read before beside a white wall (#2029) came from hard prints'),
  'pine': wood(lab(68, 6, 33), 'storePine', .62, 0, M, `${SDB('00432 and 00437')}, bare`),
  'pine-varnished': wood(lab(58, 12, 38), 'storePine', .40, .45, D, 'Bare pine under varnish, by the rule'),
  'pine-scrubbed': wood(lab(74, 3, 20), 'storePine', .82, 0, I, 'Deal tables and forms scrubbed white'),
  'deal-weathered': wood(lab(50, 2, 11), 'storePine', .92, 0, I, 'Hatch boards and dunnage: sawn softwood, never varnished, gone grey with wet and trodden. The usual look of such wood; no picture of a board of the ship is known', {bump: 2}),
  'ebonised': ['wood', lab(9, 0, 0), 'plain', {rough: .30, coat: .6, pales: true}, I, 'Black polished wood: handles, feet'],

  // --- metals
  'brass-polished': metal([.908, .779, .423], 'plain', .17, M, NK + 'brass 70/30, Querry 1985'),
  'brass-lacquered': metal([.86, .70, .345], 'plain', .22, D, 'Brass 70/30 under yellow lacquer', {coat: .25}),
  'brass-satin': metal([.86, .72, .385], 'plain', .34, D, 'Brass 70/30, wiped daily and no longer bright'),
  'brass-dull': metal([.42, .305, .150], 'plain', .48, I, 'Brass left to brown'),
  // Mean tone of the hook in H1728 (74 of 255), with its hard lights (#2131).
  'brass-browned': metal([.42, .305, .150], 'plain', .25, I, 'Browned brass, polished and lacquered: hooks and mounts of the bed in B-58, H1728. Hue inferred'),
  'brass-cast': metal([.80, .66, .36], 'storeCast', .40, D, 'Brass as cast, brushed: brackets, backs'),
  'gunmetal': metal([.86, .665, .425], 'plain', .32, D, NK + 'copper with a tenth of zinc, Querry 1985, nearest to 88/10/2. Valves, cocks'),
  'bronze-dark': metal([.165, .105, .062], 'plain', .42, I, 'Bronze with a brown patina: light fittings of Fig. 82, the cherub'),
  'bronze-propeller': metal([.70, .53, .29], 'storeCast', .40, I, 'Manganese bronze, ground'),
  'gilt-leaf': metal([.94, .672, .335], 'plain', .36, D, NK + 'gold, Johnson and Christy 1972, less a tenth where the ground shows'),
  'ormolu': metal([.95, .68, .335], 'storeCast', .30, D, NK + 'gold, Johnson and Christy 1972. Gilt bronze', {bump: .3}),
  'gilt-dull': metal([.50, .345, .150], 'plain', .50, I, 'Bronze powder and old gold in lines: H1728'),
  'gilt-old': metal([.20, .132, .060], 'plain', .50, I, 'Dark thin lines on the white of B-58: H1728. That they are old gilt is inferred'),
  'silver-plate': metal([.970, .964, .955], 'plain', .13, M, NK + 'silver, Johnson and Christy 1972, less .02'),
  'nickel-plate': metal([.696, .641, .563], 'plain', .16, M, NK + 'nickel, Johnson and Christy 1974. There was no chromium in 1912'),
  'copper-polished': metal([.929, .624, .522], 'plain', .22, M, NK + 'copper, Johnson and Christy 1972'),
  'copper-dull': metal([.43, .235, .155], 'storeRolled', .42, I, 'Copper pipe and pans in use'),
  'steel-turned': metal([.529, .513, .494], 'plain', .22, M, NK + 'iron, Johnson and Christy 1974'),
  'steel-sheet': metal([.48, .466, .449], 'storeRolled', .32, D, NK + 'iron, less a tenth: planished casings of the cylinders, Fig. 54'),
  // The same iron under the thin blue oxide that hammer and rolls close to a dull mirror.
  // In Fig. 54 the strip that faces the skylight is 2.2 times the sheet beside it, and
  // its edge is soft over a hand's breadth: that sets the shine.
  'planished-sheet': metal([.56, .57, .58], 'storePlanished', .24, D, NK + 'iron, polished: bright in Fig. 54, with soft upright reflections. Casing of the cylinders, Fig. 54. Hue inferred, blue-grey as planished sheet is described'),
  'steel-forged': metal([.30, .292, .282], 'storeRolled', .42, D, 'Iron with a skin: forgings, bars'),
  // The running gear of the main engines, a fortnight at work: pins, rods, journals. The oil
  // lies on the metal, so it darkens it. No second shine over it: with `coat` .18 it looked like plaster in the engine room (one trial, 24 December).
  'steel-oiled': metal([.30, .286, .262], 'storeTurned', .13, D, NK + 'iron, less two fifths under brown oil. Figs. 59 and 60 show shaft and rods turned bright, dry, in the works; at work they are nearly black with sharp streaks of light in the film of 1997 (eng-frame-003016). Depth of the oil inferred from that'),
  // Forks, straps, links and arms: forged, filed or planed, never turned bright.
  'steel-dressed': metal([.215, .205, .188], 'storeHammered', .33, D, 'Forged iron, filed and oiled: two thirds of the light of the turned steel beside it. Inferred in hue and depth', {bump: .6}),
  // Great nuts were machined all over: clean flats, brighter than the forging, duller than a journal.
  'steel-nut': metal([.27, .258, .238], 'storeTurned', .24, D, 'Iron under oil, between turned and forged: the great nut seen through the turning wheel in Fig. 54 has clean, bright flats. Depth inferred'),
  // Webs of the crankshaft and other great forgings where no tool passed.
  'steel-rough': metal([.17, .162, .152], 'storeHammered', .46, D, 'Iron with its skin from the press, oiled: the edges of the webs in Fig. 59 stand at about a third of their planed faces'),
  'white-metal': metal([.66, .645, .61], 'storeTurned', .36, D, NK + 'tin, less a sixth: bearing metal of tin, antimony and copper, scraped and oiled', {coat: .12}),
  'bronze-bearing': metal([.62, .44, .235], 'storeTurned', .24, D, 'Gunmetal less a quarter, under brown oil: brasses, oil boxes, collars'),
  'steel-worn': metal([.38, .368, .352], 'storeRolled', .32, D, 'Iron rubbed bright by boots and hands'),
  'iron-scale': ['metal', [.075, .077, .082], 'storeRolled', {rough: .52, metal: .35, bump: 1}, I, 'Mill scale: bare plate, hot surfaces'],
  'iron-cast': metal([.27, .264, .258], 'storeCast', .46, D, 'Iron from the sand, brushed clean'),
  'iron-blackleaded': ['metal', [.085, .085, .088], 'storeCast', {rough: .36, metal: .55, bump: .7}, I, 'Cast iron under graphite: grates, ranges, stoves'],
  'iron-japanned': ['paint', lab(6, 0, 0), 'plain', {rough: .24, coat: .7, pales: true}, I, `Black stoving varnish. Black paint reads .046, of which .04 is shine: ${SDB('00016')}`],
  'galvanised': metal([.56, .58, .585], 'storeSpangle', .40, D, NK + 'zinc, Querry, dulled by a quarter'),
  'zinc': metal([.50, .518, .52], 'storeRolled', .40, D, NK + 'zinc, Querry, dulled by a third: sinks, linings'),
  'tin': metal([.79, .79, .785], 'plain', .26, D, NK + 'tin, Golovashkin'),
  'lead': metal([.30, .303, .32], 'storeRolled', .52, D, NK + 'lead, Mathewson, dulled by half: pipes, cable'),
  'mirror': metal([.92, .925, .915], 'plain', .04, D, 'Silver behind glass, which keeps it from tarnish and hands: no wear', {clean: true}),
  'wire-rope': ['metal', [.10, .096, .09], 'storeRope', {rough: .55, metal: 0, bump: .6, scale: .5}, I, 'Greased steel wire'],

  // --- paints
  'enamel-white': paint(lab(90.5, -.6, 5.5), .30, .40, D, `White paint on walls and doors reads 91 to 92, 0, 5 to 6: ${SDB('00001, 00008, 00015')}. Its shine taken off. First class`),
  'gloss-white': paint(lab(89, -.6, 6.5), .34, .15, D, 'As enamel, a plainer oil white: steel, second and third class, passages, working spaces'),
  'matt-white': paint(lab(90, -.4, 5), .80, 0, D, `White ceilings read 92, 0, 6: ${SDB('00003')}`),
  'ivory-paint': paint(lab(86, .3, 13), .36, .20, I, 'White with yellow: Café Parisien, H1733'),
  'grey-paint': paint(lab(62, -1, 1), .42, .10, I, 'Lockers, machinery'),
  // Paint over iron from the sand: the skin of the casting shows, no brush marks.
  'grey-paint-cast': ['paint', lab(62, -1, 1), 'storeCast', {rough: .42, coat: .10, bump: .5}, I, 'As grey-paint, over cast iron: lugs, frames, gear cases'],
  'black-paint-cast': ['paint', lab(10.5, 0, -.3), 'storeCast', {rough: .68, bump: .8, pales: true}, I, 'Oil black laid thick over iron from the sand, out of doors: bower anchors and hawse lips. Lightness between black-paint (8) and the hull as it reads beside it, st0188. Dull: in the sun of st0074 the brightest twentieth of the lit iron stands 1.19 over its middle; drawn there at .40 it stood 1.30, at .75 1.26. The picture sets no closer figure'],
  'gloss-white-cast': ['paint', lab(89, -.6, 6.5), 'storeCast', {rough: .34, coat: .15, bump: .5}, D, 'As gloss-white, over cast iron'],
  // The main engines: warm cream, thick and glossy over the grain of the sand. `-weep` is the
  // same paint in the metre below a joint, with the oil that comes down it: lay it with v = 1 at
  // the joint, v falling, and end it at v 0 to .3, where it is clean and equals the other. Its
  // colour is divided by the light of its clean ground, so that the two join unseen.
  // `-foot` is the metre over the flange of a foot: v = 0 at the flange, clean from .9.
  'engine-enamel': ['paint', ENAMEL, 'storeEnamel', {rough: .30, coat: .35, bump: 1}, D, 'Castings of the main engines in the film of 1997, 0:30:12: a pale stone cream, taken paler and less yellow than it looks there under warm lamps. The hue has no other source: the photographs of 1911 are grey and show the engines in the shop, in priming'],
  'engine-enamel-foot': ['paint', over(ENAMEL, ENAMEL_FOOT), 'storeEnamelFoot', {rough: .30, coat: .35, bump: 1}, I, 'As engine-enamel, over the flange of a foot: oil and dust in the corner, a thin film and splashes above it'],
  'engine-enamel-weep': ['paint', over(ENAMEL, WEEP), 'storeWeep', {rough: .30, coat: .35, bump: 1}, I, 'As engine-enamel, below a joint: brown oil that weeps out and runs down. Usual in an engine room at work'],
  // Beds of engines and pumps. `-weep` as for the enamel, v = 1 at the joint. `-foot` where the
  // casting goes down into the floor plates: v = 1 is .456 above them. `-wet` lies under oil.
  'engine-bed-paint': ['paint', BED, 'storeEnamel', {rough: .30, coat: .35, bump: 1}, I, 'Dark grey-green oil paint over cast iron. In Fig. 54 the bed is far darker than the columns; the hue is chosen'],
  'engine-bed-weep': ['paint', over(BED, WEEP), 'storeWeep', {rough: .27, coat: .45, bump: 1}, I, 'As engine-bed-paint, with oil that runs down from a joint'],
  'engine-bed-foot': ['paint', over(BED, BED_FOOT), 'storeBedFoot', {rough: .34, coat: .25, bump: 1}, I, 'As engine-bed-paint, with runs of oil, dust and grease over the floor plates'],
  'engine-bed-wet': ['paint', lab(14, -.5, 3), 'storeEnamel', {rough: .16, coat: .8, bump: 1}, I, 'The same paint under a film of dark oil: pits of the cranks'],
  'green-grey-paint': ['paint', lab(52, -4, 3), 'storeCast', {rough: .40, coat: .15, bump: .5}, I, 'Engine castings: tone of Fig. 54'],
  'green-paint': paint(lab(28, -19, 9), .36, .20, I, 'Trellis of the verandahs: green by Shipbuilder 1911, p. 82'),
  'buff-paint': paint(lab(72, 11, 33), .60, 0, I, 'White Star buff. Lightness: Stuart, buff 167 to 178 where white reads 210 to 226, so .60 of white paint. Dull: across the round of a funnel it varies by 3 % and shows no band where the black above mirrors one. The hue is debated and inferred: no sample, no recipe'),
  'mast-paint': paint(lab(54, 9, 24), .42, .10, I, 'Masts, one brown from rail to truck. Lightness: half of the buff in the same light, Stuart and st0395 (#1545). Hue inferred: that of the buff, less strong, as 14, 30 read orange in the sun (#1893). Gloss inferred'),
  'black-paint': paint(lab(8, 0, -.5), .40, .15, D, `Black painted door, shine taken off: ${SDB('00016')}`, {pales: true}),
  'red-paint': paint(lab(33, 44, 30), .34, .25, I, 'Fire gear'),
  'dull-red-paint': paint(lab(27, 24, 15), .55, 0, I, '"Dull red" of the panels of the Turkish bath: Shipbuilder 1911, p. 86. Depth inferred'),
  'brown-paint': paint(lab(29, 12, 17), .40, .20, I, 'Skirtings, rail caps'),
  'underwater-red': paint(lab(31, 26, 18), .70, 0, I, 'Red-brown composition of the bottom'),
  'line-gold': paint(lab(72, 8, 52), .42, 0, I, 'Yellow line at the sheer'),
  'plaster-white': ['paint', lab(91, -.3, 4.5), 'storePlaster', {rough: .92 /* lime has no skin: at this and above the page lets nothing mirror in it, at any wear */, bump: 1}, D, `As the matt white, on plaster: ${SDB('00003')}`],
  'cement': ['stone', lab(59, 0, 4), 'storePlaster', {rough: .85, bump: 1.6, scale: .6}, I, 'Waterways, cement chocks'],

  // --- fired and stone
  'porcelain': ['fired', [.775, .770, .750], 'plain', {rough: .10, coat: .75}, M, `Porcelain basin .81 with its shine: ${SDB('00061')}; .745: ${PB}. Between the two, shine taken off`],
  'enamelled-iron': ['fired', lab(89.5, -.5, 2.5), 'storePaint', {rough: .14, coat: .65, bump: .5}, D, 'A little greyer and less even than porcelain: baths, mugs, plates'],
  'tile-white': ['fired', lab(90, -.4, 1.6), 'storePlaster', {rough: .12, coat: .65, bump: .25, scale: .2}, M, `White glazed wall tile, 92, 0, 1, shine taken off: ${SDB('00705')}`],
  'china': ['fired', [.775, .765, .735], 'plain', {rough: .10, coat: .75}, D, 'As porcelain, a little warmer: table ware'],
  'earthenware': ['fired', lab(50, 18, 24), 'plain', {rough: .8}, D, `Terracotta, ${PB}, darkened: pots`],
  'firebrick': ['fired', lab(62, 9, 22), 'storeCast', {rough: .9, bump: 1.5}, I, 'Furnace lining, new'],
  'marble-white': ['stone', [.80, .775, .745], 'storeMarble', {rough: .20, coat: .45}, D, `Carrara .83, .79, .75: ${PB} after Jensen 2001; with its veins`],
  'marble-grey': ['stone', lab(62, 0, 1), 'storeMarble', {rough: .20, coat: .5}, I, 'Grey with darker veins: lounge chimneypiece as it survives'],
  'marble-rose': ['stone', lab(66, 13, 13), 'storeMarble', {rough: .18, coat: .55}, I, 'Fleur de pêche: Shipbuilder 1911, p. 72'],
  'slate-black': ['stone', lab(11, 0, -1), 'plain', {rough: .28, coat: .4}, I, 'Enamelled slate of switchboards'],

  // --- leather, cloth, cord
  'leather-green': ['leather', lab(19, -11, 6), 'storeLeather', {rough: .44, bump: 1, coat: .15}, I, 'Dark green morocco: Shipbuilder 1911, p. 99'],
  'leather-red': ['leather', lab(27, 25, 16), 'storeLeather', {rough: .44, bump: 1, coat: .15}, I, 'Hue chosen'],
  'leather-brown': ['leather', lab(34, 9, 18), 'storeLeather', {rough: .46, bump: 1, coat: .15}, D, `37, 8, 18: ${SDB('00371')}, shine taken off`],
  'leather-dark': ['leather', lab(18, 6, 7), 'storeLeather', {rough: .44, bump: 1, coat: .2}, D, `Belt 24, 6, 7: ${SDB('00392')}, shine taken off`],
  'leather-black': ['leather', lab(8, 0, 0), 'storeLeather', {rough: .40, bump: 1, coat: .25}, D, `Black hide 25, 0, 0 with its shine: ${SDB('00696, 00816')}`],
  'linen-white': cloth(lab(90, 0, 3), 'storeWeave', I, 'Bleached linen without the blueing of today: sheets, table cloths'),
  'cotton-white': cloth(lab(88, 0, 4), 'storeWeave', I, 'Quilts, towels', {scale: 1.4}),
  'canvas': cloth(lab(78, 1.5, 11), 'storeWeave', I, 'Flax duck, new: covers, hose, life belts', {scale: 2}),
  'canvas-painted': ['cloth', lab(87, -.5, 7), 'storeWeave', {rough: .5, bump: .5, scale: 2.4}, D, 'White oil paint on canvas: lagging'],
  'sacking': cloth(lab(58, 5, 21), 'storeWeave', I, 'Jute, undyed', {scale: 5, bump: 1.2}),
  'velvet-green': cloth(lab(24, -15, 10), 'storePile', I, dye), 'velvet-red': cloth(lab(24, 33, 17), 'storePile', I, dye),
  'velvet-blue': cloth(lab(20, 3, -20), 'storePile', I, dye), 'velvet-rose': cloth(lab(44, 24, 10), 'storePile', I, dye),
  'velvet-brown': cloth(lab(27, 8, 13), 'storePile', I, dye),
  'carpet-red': cloth(lab(25, 28, 15), 'storePile', I, dye, {scale: 1.7}), 'carpet-green': cloth(lab(28, -12, 10), 'storePile', I, dye, {scale: 1.7}),
  'carpet-brown': cloth(lab(24, 10, 7), 'storePile', I, dye, {scale: 1.7}),
  'blanket-white': cloth(lab(84, 1, 11), 'storeWool', I, 'Undyed wool'), 'blanket-red': cloth(lab(32, 33, 18), 'storeWool', I, dye),
  'serge-navy': cloth(lab(13, 1, -9), 'storeWool', I, 'Blue cloth of a seaman: usual practice'), 'baize-green': cloth(lab(34, -21, 11), 'storeWool', I, 'Green of card tables: usual practice'),
  'silk-plain': cloth(lab(71, 4, 21), 'storeWeave', D, 'Fawn silk: Shipbuilder 1911, p. 72. Depth inferred', {rough: .50, bump: .4, scale: .6, silk: true}),
  'silk-dark': cloth(lab(24, 7, 14), 'storeWeave', I, 'Curtains of the second-class library: tone of Fig. 116', {rough: .50, bump: .4, scale: .6, silk: true}),
  'rep-green': cloth(lab(31, -9, 12), 'storeWeave', I, dye, {scale: 2}), 'rep-red': cloth(lab(30, 28, 16), 'storeWeave', I, dye, {scale: 2}),
  'blanket-brown': cloth(lab(33, 9, 14), 'storeWool', I, dye),
  'net-dark': cloth(lab(20, 5, 9), 'storeWeave', I, 'MISREAD, do not use: the net pockets of H1728 are white cord (#2158). Take cord-white', {scale: 2}),
  'cord-white': cloth(lab(88, 0, 4), 'storeRope', I, 'White cotton cord of 3 to 4 mm: net pockets, H1728, H1726, H1729; "string mesh", sale list of 1935. White in all three; the hue is that of cotton-white', {scale: .2, bump: .35}),
  'rope-manila': cloth(lab(64, 4, 20), 'storeRope', I, 'New manila'),
  'rope-manila-heavy': cloth(lab(64, 4, 20), 'storeRope', I, 'New manila of four inches round, the boat falls: strands 34 mm apart, by Rau, 1911 (#1791)', {scale: 1.8}),
  'rope-tarred': cloth(lab(20, 4, 9), 'storeRope', I, 'Tarred hemp'),
  'cane': ['cane', lab(73, 4, 21), 'storeFineWood', {rough: .46, coat: .2, bump: .5, scale: .4}, I, 'Peeled cane, new'],
  'cane-aged': ['cane', lab(42, 7, 18), 'storeFineWood', {rough: .46, coat: .3, bump: .5, scale: .4}, D, 'Cane varnished and darkened: seat of the deck chair sold in 2012 (#2688)'],
  'cane-woven': ['cane', lab(71, 4, 19), 'loungeWeave', {rough: .50, coat: .1, bump: 1, tile: .33}, I, 'As cane, woven close'],

  // --- the rest
  'paper-white': ['paper', lab(90, .3, 5), 'plain', {rough: .88}, I, 'Good rag paper: no brighteners in 1912'],
  'paper-cream': ['paper', lab(85, 1.5, 13), 'plain', {rough: .9}, I, 'Common paper, card'],
  'bookcloth-red': ['paper', lab(27, 25, 14), 'storeWeave', {rough: .65, bump: .5}, I, 'Hue chosen'], 'bookcloth-green': ['paper', lab(28, -10, 8), 'storeWeave', {rough: .65, bump: .5}, I, 'Hue chosen'],
  'bookcloth-tan': ['paper', lab(48, 8, 23), 'storeWeave', {rough: .65, bump: .5}, I, 'Hue chosen'], 'ink-black': ['paper', lab(12, 0, 0), 'plain', {rough: .7}, I, 'Printing ink'],
  // Cut flowers of props/vase-flowers.mjs and of the boxes of the promenades. Fresh each day: no wear.
  'petal-pink': ['paper', lab(66, 34, 6), 'plain', {rough: .8, clean: true}, I, 'Pink carnation: hue chosen, no flower of the ship can be read'],
  'petal-white': ['paper', lab(88, -1, 6), 'plain', {rough: .8, clean: true}, I, 'White carnation: hue chosen'],
  'petal-rose': ['paper', lab(40, 48, 18), 'plain', {rough: .8, clean: true}, I, 'Deep rose carnation: hue chosen'],
  'leaf-carnation': ['paper', lab(45, -13, 9), 'plain', {rough: .6, clean: true}, I, 'Stem and leaf of a carnation, grey-green'],
  'leaf-fern': ['paper', lab(40, -22, 27), 'plain', {rough: .6, clean: true}, I, 'Fern, a fresh green'],
  'rubber-black': ['rubber', [.023, .023, .023], 'plain', {rough: .62}, M, `Tyre: ${PB}`],
  'rubber-red': ['rubber', lab(36, 22, 17), 'plain', {rough: .55}, I, 'Red rubber: hose, washers, plugs'],
  'lino-brown': ['floor', lab(44, 8, 17), 'lino', {rough: .40, coat: .2, bump: .15, tile: 1.2}, I, 'Hue chosen'],
  'lino-red': ['floor', lab(28, 19, 11), 'lino', {rough: .40, coat: .2, bump: .15, tile: 1.2}, I, 'Third-class cabin floor is red in the White Star booklet: board #945. Depth after Byron, nearly black on a plate that saw no red'],
  'litosilo': ['floor', lab(25, 2, 4), 'storeFloor', {rough: .62, bump: 1}, I, 'Dark, dull and mottled, with a low sheen in flecks: H1598. Hue chosen'],
  'coal': ['dust', [.036, .035, .034], 'machineryCoal', {rough: .40, bump: 1.6, tile: 1.5}, I, `Between charcoal .02, ${PB}, and the shine of fresh faces`],
  'soot': ['dust', [.018, .017, .0165], 'storeCast', {rough: .97, bump: .8}, D, `Charcoal .02: ${PB}`],
  'coal-dust': ['dust', [.030, .029, .028], 'storeCast', {rough: .95, bump: 1.6}, I, 'Between soot and coal: lies on every ledge of a stokehold'],
  // The working spaces under steam. They are dirty as they stand, so they take no wear.
  'iron-sooted': ['dust', lab(15, .5, 2), 'storeSoot', {rough: .66, bump: 1}, I, 'Boiler shells, bunker plates, uptakes and frames: dark plates of Shipbuilder 1911, Figs 45 and 46, with soot and oil over them'],
  'iron-scorched': ['dust', lab(18, 1.5, 3), 'storeSoot', {rough: .80, bump: 1.2}, I, 'Furnace and smokebox fronts: paint burnt off, brown scale and ash'],
  'iron-oily': ['dust', lab(10, .3, 1.2), 'storeSoot', {rough: .30, bump: .6, coat: .5}, I, 'Bearings, bed plates, valve gear under oil'],
  'white-sooted': ['dust', lab(50, 1, 7), 'storeSoot', {rough: .60, bump: 1}, I, 'White paint of the working spaces after soot and wiping hands'],
  'lagging-sooted': ['dust', lab(38, 1, 7), 'storeSoot', {rough: .92, bump: 1.4}, I, 'Painted canvas on pipes over the fires'],
  // One iron under one dust: the two lie side by side, plate against plate, so
  // they differ by half, not by three times, and the drawing joins them.
  'tread-bright': ['dust', [.068, .066, .063], 'storeTread', {rough: .62, bump: 1}, I, 'Chequered plates along the fires, where shovels run: more of the tops worn bright, coal dust between'],
  'tread-black': ['dust', [.044, .043, .041], 'storeTread', {rough: .72, bump: 1}, I, 'The same plates out of the way of boots, under coal dust'],
  'ash-grey': ['dust', lab(41, 1, 4), 'machineryAsh', {rough: 1, bump: 1, tile: 1.1}, I, 'Ash and clinker raked out, with small coal in it'],
  'void': ['dust', [.012, .012, .012], 'plain', {rough: .95}, I, 'Unlit recess'],

  // --- glass and light. Warmth and strength of light belong to `look`.
  'glass-clear': ['glass', [.02, .025, .025], 'plain', {rough: .04, kind: 'glass', pass: [.88, .91, .90]}, I, 'Clear plate and crown glass'],
  // spread: the light bakers let it scatter what falls on it, day and lamps; clear and leaded glass one sees through has none.
  'glass-obscured': ['glass', [.93, .94, .92], 'plain', {rough: .5, kind: 'lead', spread: true, pass: [.62, .64, .61], glow: 0}, I, 'Ground or rolled glass, unlit from behind'],
  // Glass one looks into: app/glass.wgsl, and PROPS.md, "Glass". scale is the
  // thickness that takes the tint, bump the rows of facets.
  'glass-cut': ['glass', [.975, .985, .975], 'plain', {rough: .03, scale: .02, bump: 5, coat: .02, kind: 'cut', pass: [.88, .90, .88]}, I, 'Solid cut glass: prisms, stoppers, thick bowls. Clear lead glass, slightly grey-green in depth'],
  'glass-smooth': ['glass', [.975, .985, .975], 'plain', {rough: .03, scale: .02, coat: .02, kind: 'cut', pass: [.88, .90, .88]}, I, 'The same without facets behind: water in a carafe, moulded balls, thick smooth glass'],
  'glass-bead': ['glass', [.985, .99, .98], 'plain', {rough: .04, scale: .01, bump: 5, coat: .02, kind: 'bead', pass: [.90, .91, .90]}, I, 'Cut beads on a string: the lamp of Olympic sold in 2009. Only for g.bead()'],
  'glass-blown': ['glass', [.975, .985, .980], 'plain', {rough: .03, scale: .002, coat: .03, kind: 'blown', pass: [.90, .92, .91]}, I, 'Thin blown glass: tumblers, carafes, unlit globes'],
  'glass-solid': ['glass', [.60, .63, .62], 'plain', {rough: .06, metal: .3, coat: 1}, I, 'Cut glass, carafes, prisms: a solid stand-in, since the page has no refraction'],
  'lamp-glass': ['light', [1, .80, .54], 'plain', {rough: .3, kind: 'lamp'}, I, 'Frosted glass with a lamp in it. Colour of the light: `look`'],
  // The naked wire behind clear glass. It must stand out from a wall it lights at
  // arm's length; at 16 the dead wire shone by day (#2058, #2087).
  'lamp-filament': ['light', [6, 4.6, 2.9], 'plain', {rough: .6, kind: 'lamp'}, I, 'Glowing wire of a lamp in clear glass. Hue of lamp-glass, strength chosen on the bench'],
  // Signal glass over a small lamp behind ground glass: far darker than an open
  // lamp, and each colour lets through its own share of what the white does.
  // Chosen in boiler room 6, plain and graded, and in a bright room: #1317.
  'lamp-white': ['light', [.100, .080, .054], 'plain', {rough: .4, kind: 'lamp'}, I, 'Signal glass, clear, a lamp behind: FULL on the stokehold telegraph'],
  'lamp-red': ['light', [.030, .0004, .0002], 'plain', {rough: .4, kind: 'lamp'}, I, 'Signal glass, red: STOP, Barrett, British inquiry q1860. A twelfth of the white'],
  'lamp-blue': ['light', [.0016, .0065, .030], 'plain', {rough: .4, kind: 'lamp'}, I, 'Signal glass, blue: SLOW, Barrett, British inquiry q1862. A twelfth of the white'],
  'lamp-green': ['light', [.0020, .020, .0058], 'plain', {rough: .4, kind: 'lamp'}, I, 'Signal glass, green: HALF, S. Halpern without source. A fifth of the white'],
  // Side lights of the ship: a strong lamp behind a coloured lens. Measured by night on the page, 26 December, at 3.7 m, 200 m
  // and 1 km. At .06 the glass is 220 102 88 near by and a clear red point at 200 m; at .20 it burns out to pink (226 152 141),
  // green to white (182 237 215). lamp-glass of the masthead light, 1, is white from everywhere.
  'lantern-red': ['light', [.060, .0009, .0004], 'plain', {rough: .3, kind: 'lamp'}, I, 'Lens of the port side light, a strong lamp behind. Strength measured on the page by night'],
  'lantern-green': ['light', [.0052, .050, .0185], 'plain', {rough: .3, kind: 'lamp'}, I, 'Lens of the starboard side light, a strong lamp behind. Strength measured on the page by night'],
  'lamp-shade': ['light', [1, .80, .54], 'plain', {rough: .8, kind: 'lamp', glow: 1}, I, 'Pleated or silk shade, lit. Colour of the light: `look`'],
  // What burns. Hue: black body at that heat (CIE 1931), seen by an eye for which
  // a lamp of 2700 K has the colour of lamp-glass. Brightness is pressed together:
  // 1600 K to 1200 K is truly 150 to 1, here about 15 to 1. Asked for in #1378.
  'fire-white': ['light', [.80, .233, .014], 'plain', {rough: 1, kind: 'lamp'}, I, 'Coal at white heat, 1600 K: the heart of a forced fire'],
  'fire-bright': ['light', [.30, .063, .001], 'plain', {rough: 1, kind: 'lamp'}, I, 'Coal burning bright, 1400 K: most of a furnace bed; stoves and ranges at work'],
  'fire-red': ['light', [.075, .010, .0004], 'plain', {rough: 1, kind: 'lamp'}, I, 'Red coal, 1200 K: a banked fire, clinker, the back of a grate'],
  'fire-dull': ['light', [.013, .0009, .0002], 'plain', {rough: 1, kind: 'lamp'}, I, 'Coal or iron at a dull red, 1000 K'],
};

// What wear does to each class: roughness added, colour kept, coat kept, and
// how strongly the shared masks show, all at wear 5. From 0 to 5 in even steps.
const WEAR = {
  wood: {rough: .12, keep: [.90, .88, .86], coat: .45, mask: .7}, metal: {rough: .20, keep: [.80, .76, .70], coat: .2, mask: 1}, 
  // Gloss paint shows clouds long before wood does: H1598 is clean but for marks
  // where hands and boots come. A fresh coat has no stain at all, and the ship had
  // been painted weeks before: at the usual wear the cloud keeps under one part in a
  // hundred of the tone, which no eye picks out (.168 gave two, and lay on every white
  // wall like plaster where front-of-a and officers-starboard are plain: #2668). Old
  // paint has it as before. Marks of a place belong in the maker's sheet.
  paint: {rough: .12, keep: [.84, .81, .75], coat: .3, from: .035, mask: .24},
  fired: {rough: .08, keep: [.95, .94, .91], coat: .8, mask: .5}, stone: {rough: .12, keep: [.92, .90, .87], coat: .5, mask: .6}, leather: {rough: -.06, keep: [.92, .90, .88], coat: 1, mask: .5},
  cloth: {rough: 0, keep: [.86, .84, .80], coat: 1, mask: .45}, cane: {rough: .05, keep: [.90, .87, .82], coat: .5, mask: .4}, paper: {rough: 0, keep: [.90, .87, .80], coat: 1, mask: .5},
  rubber: {rough: .06, keep: [1.2, 1.2, 1.2], coat: 1, mask: .6}, floor: {rough: .14, keep: [.88, .87, .86], coat: .3, mask: .8},
};
export const TEXTURES = Object.keys(LAYERS);
export const PREFIX = 'store/', WEARS = 5, USUAL = 1;
export const CLASS = Object.fromEntries(Object.entries(SHELF).map(([n, s]) => [n, s[0]]));
// For drawn sheets: linear colour, roughness and the rest by name, at a wear.
export function paintOf(name, wear = USUAL) {
  const s = SHELF[name]; if (!s) throw Error(`Nothing called ${name} in the store. See fresh/crew/props/STORE.md`);
  // Dirt darkens what is pale. What is black pales, with dust and rubbing.
  const [cls, colour, tex, o] = s, w = o.clean ? null : WEAR[cls], t = w ? wear / WEARS : 0, keep = o.pales ? [2.6, 2.5, 2.35] : w?.keep;
  return {colour: w ? colour.map((v, i) => v * (1 + (keep[i] - 1) * t)) : colour, rough: w ? Math.min(1, o.rough + w.rough * t) : o.rough, metal: o.metal ?? 0, coat: (o.coat ?? 0) * (w ? 1 + (w.coat - 1) * t : 1), wear: t ? +((w.from ?? 0) * (1 - t) + w.mask * t).toFixed(3) : 0, tex, cls};
}
export const COLOUR = Object.fromEntries(Object.keys(SHELF).map(n => { const p = paintOf(n); return [n, {colour: p.colour, rough: p.rough, metal: p.metal}]; }));
export const SOURCE = Object.fromEntries(Object.entries(SHELF).map(([n, s]) => [n, {basis: s[4], source: s[5], size: s[3].tile ?? (LAYERS[s[2]]?.tile ?? 1) * (s[3].scale ?? 1), layer: s[2]}]));

function make(name, wear) {
  const o = SHELF[name][3], p = paintOf(name, wear), mean = meanOf(p.tex);
  return {tint: p.colour.map((v, i) => +(v / mean[i]).toFixed(5)), tex: p.tex, size: SOURCE[name].size, rough: +p.rough.toFixed(3), ...(p.metal && {metal: p.metal}), ...(o.bump && {bump: o.bump}), ...(p.coat && {coat: +p.coat.toFixed(3)}),
    ...(o.kind && {kind: o.kind}), ...(o.silk && {silk: true}), ...(o.pass && {pass: o.pass}), ...(o.spread && {spread: true}), ...(o.glow !== undefined && {glow: o.glow}), ...(p.wear && {wear: p.wear}), store: name,
    known: wear === undefined || wear === USUAL ? `${SHELF[name][4]}: ${SHELF[name][5]}` : `As ${PREFIX}${name}, wear ${wear}`};
}
export const MATERIALS = {};
for (const n of Object.keys(SHELF)) {
  MATERIALS[PREFIX + n] = make(n, USUAL);
  if (WEAR[SHELF[n][0]]) for (let w = 0; w <= WEARS; w++) MATERIALS[`${PREFIX}${n}~${w}`] = make(n, w);
}

// --- Old names. Each takes its stuff from the store. Where the layer of the old
// name is a drawing (a panel, a frieze, a figured cloth) it keeps that layer,
// and only colour, shine and wear come from here: these are marked with a star.
// Three wears are used: 1 public rooms and cabins, 3 working passages, 4 and 5
// engine and boiler rooms.
const OLD = {
  'oak': 'oak loungeOak stairsOak bathsGymOak secondOak secondOakField secondSmokeOak secondSmokeField restOak *oakPanel', // restOak: columns and doors of the restaurant reception stand in one tone with the stair, Titanic's own drawing
  'oak-plain': 'firstOak firstOakUp secondBeamOak',
  'oak-carved': 'stairsCarved *stairsLeafRail *stairsLeafBeam *loungeCarved *secondCarved *secondSmokeCarved',
  'oak-dark': 'loungeOakDark stairsOakDark diningOak restTimber secondOakDark jacobeanFoot *diningOakCarved',
  'oak-pale': 'restOakPale',
  'mahogany': 'mahogany restMahogany secondMahogany', 'mahogany-dark': 'mahoganyDark secondTable *carved *burr',
  'walnut-pale': 'restWalnut restWalnutPanel', 'walnut-dark': 'restWalnutDeep loungeWalnut',
  'sycamore': 'secondSycamore *secondSycamoreCarved', 'satinwood': 'loungeSatinwood restSatin', 'ash': 'bathsAsh',
  'teak': 'teakTrim bathsTeak *bathsCarved secondTeak', 'teak-dark': 'bathsTeakDark bathsLattice *bathsHead',
  'pine-varnished': 'pine *pineBoards secondPine', 'pine-scrubbed': 'scrubbed', 'pine~4': 'machWood', 'pine': '*storeBoards',
  'brass-polished': 'brass', 'brass-satin~3': 'passageBrass',
  'gilt-leaf': 'gilt restGilt *restGiltCarved *bathsGiltCarved', 'ormolu': 'loungeGilt', 'gilt-dull': 'stairsGilt bathsGilt', 'gilt-old': 'firstLine',
  'line-gold': 'gold', 'buff-paint': '*buff', 'black-paint~2': '*black *funnelBlack *rivetsBlack','teak-scrubbed': '*teakDeck', 'dull-red-paint': 'bathsRed', 'steel-sheet': 'machJacket',
  'silk-dark': 'secondSilk', 'gloss-white~4': 'machPaint', 'iron-japanned~2': 'stairsIron',
  'bronze-dark': 'bronze loungeBronze stairsBronze', 'bronze-propeller': 'screwBronze',
  'silver-plate': 'silver loungeSilver', 'nickel-plate': 'bathsNickel firstNickel', 'copper-polished': 'copper', 'copper-dull~4': '*machCopper', 'mirror': 'mirror',
  'steel-turned': 'machSteel steelBright', 'steel-forged~3': 'machForged', 'galvanised': 'galvanised', 'zinc': 'secondZinc', 'lead~3': 'passageLead',
  'iron-japanned': 'iron bathsBlack machGloss', 'iron-japanned~3': 'passageIron', 'iron-blackleaded': 'grate secondRange',
  'enamel-white': '*firstPanel firstWhite firstPaint loungeWhite restWhite restCream stairsWhite jacobean bathsGymWhite *jacobeanPanel *jacobeanFrieze *loungeWhiteCarved *restWhiteCarved *restCreamCarved firstEnamel secondWhite *rivetsSecond secondWhiteField *secondPanel',
  'gloss-white': 'white boatWhite *whitePlates *rivetsWhite winePaint steelWhite *rivetsSteel secondBeam bathsRivet *lowerWhite *lowerBoards lowerPaint *thirdBoards bathsLine',
  'gloss-white~3': 'passagePaint passagePlate *passageBoards passageHead passageDuct', 'gloss-white~5': '*machWhite',
  'matt-white': 'deckhead firstCeiling *rivetsMatt', 'plaster-white': 'plaster loungePlaster stairsPlaster jacobeanCeiling *ceilingStrap restPlaster *restGarland *loungeStucco bathsCourt',
  'ivory-paint': 'restIvory restIvoryBoard loungeCream', 'grey-paint': 'steelGrey lowerGrey', 'green-grey-paint~4': '*machCast', 'green-paint': 'loungeTrellis', 'red-paint': 'passageRed', 'red-paint~4': '*machRed',
  'brown-paint': 'brownTrim lowerBase', 'cement': 'cement', 'cement~3': 'passageGutter',
  'enamelled-iron': 'enamel', 'china': 'china', 'tile-white': '*whiteTile *bathsPoolTile', 'marble-white': 'marble', 'marble-grey': 'loungeMarble', 'marble-rose': 'restPeach restBreccia', 'earthenware': 'terracotta',
  'leather-green': 'leather loungeCushion diningHide secondMorocco', 'leather-red': 'leatherRed secondHide', 'leather-brown': 'leatherBrown trunkHide', 'leather-dark': 'bathsHide', 'leather-black': 'lowerBoot',
  'linen-white': 'linen restNapkin *restDamask', 'cotton-white': '*quilt', 'canvas': 'canvas lifeRing bathsSling mailBag', 'canvas~3': 'passageHose', 'canvas-painted~3': 'passageLag', 'canvas-painted~5': '*machLag', 'sacking': 'sacking bathsSack',
  'velvet-green': 'velvetGreen bathsCouch', 'velvet-red': 'velvetRed stairsRose', 'velvet-blue': 'velvetBlue bathsCurtain', 'velvet-rose': 'velvetRose', 'blanket-red': 'blanket', 'serge-navy': 'lowerNavy', 'baize-green': 'restBaize',
  'silk-plain': 'restSilk', 'rope-manila': 'rope', 'cane': 'loungeRim restCaneRod', 'cane-woven': 'restCane wicker loungeCane',
  'paper-white': 'loungePaper', 'paper-cream': 'bathsPaper', 'bookcloth-red': 'book loungeBooks', 'bookcloth-green': 'loungeBooksGreen', 'bookcloth-tan': 'loungeBooksTan',
  'lino-brown': 'lino', 'lino-red': 'linoRed', 'litosilo': 'passageFloor', 'coal': 'machCoal', 'tread-black': 'machCheckDark', 'tread-bright': 'machCheckWorn', 'soot': 'soot', 'void': 'dark stairsShaft', 'glass-clear': 'glass', 'carpet-brown': 'loungePlain',
};
// Older layers that hold no drawing, only a stuff. A name on any other layer keeps its own.
const PLAIN = new Set('plain steel mahogany cloth canvas leather oakGrain pine marble plaster wicker restaurantWalnut loungeWeave lino machineryCoal machineryCheck'.split(' '));
// Cloths, carpets, tiles and panels drawn after a photograph belong to the store
// with their figure, under the name their room gave them: lowerCurtain, loungeChintz.
export const figured = (name, table) => !!table[name] && !/^(store|prop|bench)\//.test(name) && !PLAIN.has(table[name].tex);
export const ALIAS = {};
for (const [to, list] of Object.entries(OLD)) for (const n of list.split(' ')) {
  const name = n.replace('*', ''); if (ALIAS[name]) throw Error(`${name} is given two things from the store`);
  ALIAS[name] = {to: PREFIX + to, own: n.startsWith('*')};
}
// Called once by ship/materials.mjs, with every palette already in the table.
export function supply(table) {
  for (const [name, {to, own}] of Object.entries(ALIAS)) {
    const old = table[name], s = MATERIALS[to]; if (!s) throw Error(`${name} asks the store for ${to}`); if (!old) continue;
    // Whoever gives an old name a drawing of its own keeps it, untouched.
    if (!own && !PLAIN.has(old.tex)) continue;
    // The store gives the stuff. That a cloth hangs in a doorway and gives way (`soft`) is the use of it here.
    if (!own) { table[name] = {...s, ...old.soft && {soft: true}, known: `${old.known}. ${to}: ${s.known}`}; continue; }
    const p = paintOf(...to.slice(PREFIX.length).split('~')), mean = meanOf(old.tex);
    // A drawing with grooves in it is darker on the whole than its paint. The
    // paint is what must match its neighbour, so the face of it counts.
    const top = GROUND[old.tex] ?? mean;
    table[name] = {...s, tint: p.colour.map((v, i) => +(v / top[i]).toFixed(5)), tex: old.tex, size: old.size, bump: old.bump ?? 0, known: `${old.known}. ${to}: ${s.known}`};
  }
  return table;
}
