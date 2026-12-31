// The boats through the night, for an animator. Writes fresh/crew/runs/boats.json.
// Places come from the plan. Run: node fresh/crew/tools/deckgear-boats.mjs
import {writeFileSync} from './runs-lock.mjs';
import {plan, deckZ, deckHalf} from '../../ship/plan.mjs';

const r2 = v => Math.round(v * 100) / 100, min = t => { const [h, m] = t.split(':').map(Number); return ((h * 60 + m) - (23 * 60 + 40) + 1440) % 1440; };
const REP = 'British report, boats (tip/BOTInq/BOTReport/BOTRepBoats.php)', WFB = 'Wormstedt, Fitch and Behe, wormstedt.com/Titanic/lifeboats/lifeboatarticle.htm';

// id: [order, modern study, report, place of loading, aboard by the report crew/men/women and children/total, in charge, what happened, sources]
const N = {
  7: [1, '0:40', '0:45', 'boat deck', [3, 4, 20, 27], 'Hogg, lookout; Murdoch lowering, with Lowe', 'First away. Murdoch lowered one end, Evans the other.', 'Jewell q162; Hogg, US day 7'],
  5: [2, '0:43', '0:55', 'boat deck', [5, 6, 30, 41], 'Pitman; Murdoch, Lowe', 'Swung out in about two minutes by five or six men. First one end dropped, then the other; the after end hung for a time.', 'Pitman, US day 4; Crawford; Gracie'],
  3: [3, '0:55', '1:00', 'boat deck', [15, 10, 25, 50], 'Moore, seaman; Murdoch, Lowe', 'Symons lowered the forward end with the boatswain.', 'Symons q11450; Moore, US day 7'],
  8: [4, '1:00', '1:10', 'boat deck', [4, 0, 35, 39], 'Jones, seaman; Wilde, Lightoller', 'Rowed for a light to port.', 'Jones, US day 7; Crawford'],
  1: [5, '1:05', '1:10', 'boat deck', [7, 3, 2, 12], 'Symons, lookout; Murdoch, Lowe', 'Already hanging outboard. Stopped just under B deck, its gunwale caught by a wire guy; a man on the deck below cut it away. About ten minutes to the water by the modern study.', 'Symons q11445-11467, q11454; F. Evans'],
  6: [6, '1:10', '0:55', 'boat deck', [2, 2, 24, 28], 'Hichens; Lightoller', 'Stopped below the deck for Peuchen, who came down the fall. Lowered in jerks, bow up, then stern up. Hung about two feet off the side. Water spouted from a port on D as it passed.', 'Lightoller q13841-13862; Hichens q1371; Mrs Brown in Gracie'],
  16: [7, '1:20', '1:35', 'boat deck', [6, 0, 50, 56], 'Bailey, master-at-arms; Moody', 'Clear of the ship just before 14.', 'Scarrott q393, q397; Archer'],
  14: [8, '1:25', '1:30', 'boat deck', [8, 2, 53, 63], 'Lowe; Wilde, Lowe', 'Lowe fired shots into the three-foot gap on the way down. The forward end was afloat while the after end hung, by Scarrott ten feet up and near 45 degrees; the after fall was twisted. Lowe let go and she dropped about five feet.', 'Scarrott q383-397; Lowe q15835-15850, US 6760, 6773'],
  12: [9, '1:30', '1:25', 'boat deck', [2, 0, 40, 42], 'Poingdestre; Wilde, Lightoller', 'Lightoller feared for the falls and stopped the loading. The men lowering were hampered by passengers crowding on the falls. Within minutes of 14 and 16.', 'Lowe q15835; Poingdestre q2950-2969, q3131'],
  9: [10, '1:30', '1:20', 'boat deck', [8, 6, 42, 56], 'Haines, boatswain\'s mate; Murdoch, Moody', 'First of the after starboard group. Beesley saw the four go one after another, working aft.', 'Beesley; Wheelton'],
  11: [11, '1:35', '1:25', 'A deck', [9, 1, 60, 70], 'Humphreys; Murdoch', 'Lowered level with A. The pump discharge had to be pushed clear of. The after block was slow to come off.', 'Wheelton, US day 7; Brice, US day 7'],
  13: [12, '1:40', '1:35', 'A deck', [5, 0, 59, 64], 'Barrett took the tiller; Moody', 'Sank by jerks, tilting to one end, then the other. Stopped above the condenser discharge, a hole about 2 ft by 1 ft (Ray); pushed off with two oars. Afloat but still on her falls she drifted aft under 15, which was stopped about two feet over their heads. Both falls cut with knives.', 'Barrett q2156-2174; Ray, US day 9; Beesley'],
  15: [13, '1:41', '1:35', 'A deck', [13, 4, 53, 70], 'Dymond, fireman; Moody', 'Started down about 30 seconds after 13. Stopped short over her until she was clear.', 'Barrett q2170-2174; Ray'],
  2: [14, '1:45', '1:45', 'boat deck', [4, 1, 21, 26], 'Boxhall; Wilde, the captain', 'Already hanging outboard. Boxhall pulled round the stern to starboard.', 'Boxhall, BI day 13'],
  10: [15, '1:50', '1:20', 'boat deck', [5, 0, 50, 55], 'Buley, F. Evans; Murdoch', 'Hung two and a half to three feet off (Evans), a yard and a half (Joughin), from the list to port. A woman fell in the gap, was held by the foot and pulled in on A.', 'Joughin q6233; F. Evans, US 11630; Buley; Burke'],
  4: [16, '1:50', '1:55', 'A deck', [4, 0, 36, 40], 'Perkis; Lightoller', 'First uncovered on the port side, 15 to 20 minutes, then lowered to A by about 0:35 and left: the windows were shut. Tied in to a coaling wire along A. Loaded through the windows later. Only about 20 ft to the sea. Men came down the falls of another davit afterwards.', 'Lightoller q13838-13862; Gracie; Scott; Ranger; Hemming'],
  C: [17, '2:00', '1:40', 'boat deck', [5, 2, 64, 71], 'Rowe; Murdoch, Wilde', 'Hooked on to the falls of boat 1. Rubbed all the way: the strake caught on rivets with six degrees to port. A good five minutes.', 'Rowe q17675-17678 and US; Pearcey; Brown q10516-10524'],
  D: [18, '2:05', '2:05', 'boat deck', [2, 2, 40, 44], 'Bright; Lightoller, Wilde', 'Hooked on to the falls of boat 2. Lowered about ten feet. Two men jumped in from A as she passed.', 'Lightoller q13846; Bright, US day 9; Woolner; Hardy'],
  B: [19, '2:15', null, 'roof, port', null, 'Lightoller, then those on her keel', 'After end under a funnel guy; swung clear, thrown over the edge of the roof to the boat deck, landed upside down in the water there. Never on the falls. Funnel 1 fell within inches and threw her about 20 ft clear.', 'Lightoller q14035-14084'],
  A: [20, '2:15', null, 'roof, starboard', null, 'nobody', 'Slid down two planks, bow first, ten to twelve minutes. Could not be pushed up the slope to the davits; the falls of boat 1 were slackened and hooked. Brown cut the after fall as the bridge went under. Floated off upright, swamped, sides not up.', 'Brown q10526-10544, q10630; Lightoller q14048'],
};
const zSea = 34 * .3048 + 7 * .0254; // mean draught 34 ft 7 in, Shipbuilder and report
const boats = plan.boats.map(b => {
  const [order, study, report, load, n, who, what, src] = N[b.id], z = deckZ('boat', b.x), fold = b.kind === 'collapsible', s = Math.sign(b.y);
  return {
    id: b.id, side: s < 0 ? 'starboard' : 'port', kind: b.kind, order,
    leaves: {study, studyMin: min(study), report, reportMin: report ? min(report) : null, use: 'study', status: 'unresolved', note: 'studyMin: minutes after 23:40, start of lowering.'},
    stowed: {at: [r2(b.x), r2(b.y), r2(b.z)], on: b.id === 'A' || b.id === 'B' ? 'roof of the officers\' quarters' : fold ? 'deck, inboard of the cutter' : b.placement === 'outboard' ? 'swung out all voyage' : 'half chocks on the inboard side, hinged; the falls already hooked on (Poingdestre q3289)', status: 'measured'},
    davits: b.id === 'C' || b.id === 'A' ? 'of boat 1' : b.id === 'D' ? 'of boat 2' : b.id === 'B' ? 'none' : [1, -1].map(e => [r2(b.x + e * .4508 * b.length), r2(s * (deckHalf('boat', b.x) - 1.6)), r2(z)]),
    size: [b.length, b.beam, b.depth], seats: b.seats,
    hang: b.id === 'A' || b.id === 'B' ? null : {y: r2(s * (14.326 + b.beam / 2 + .7)), gap: .7, status: 'inferred', note: 'Keel line when turned out, ship upright: gap of 2 ft (Hichens) to 3 ft (Lowe).'},
    dropUpright: b.id === 'A' || b.id === 'B' ? 0 : r2(z + .3 - zSea), load, ...(n ? {aboardReport: {crew: n[0], men: n[1], womenAndChildren: n[2], total: n[3], note: 'The report calls these figures exaggerated.'}} : {}), who, what, sources: [REP, WFB, src],
  };
}).sort((a, b) => a.order - b.order);

const doc = {
  note: 'Made by fresh/crew/tools/deckgear-boats.mjs. Ship coordinates: x forward, y to port, z up. Times are ship\'s time after the collision at 23:40.',
  clock: {uncover: ['0:05', '0:20'], swingOut: ['0:20', '0:45'], loadOrder: '0:30', evidence: REP + ' for 0:05, 0:20, 0:30; the later ends are inferred', status: 'measured'},
  times: {rule: 'Play the study\'s times. The report\'s own times disagree by up to 30 minutes (boat 10) and it calls them unreliable. Order within a group is firm: 7, 5, 3, 1; 8, 6; 16, 14, 12; 9, 11, 13, 15; C before D.', unsure: ['8 before 6', '2 against 10 and 4', '12 against 9'], status: 'unresolved', readAs: 'The study was read on the web through a page summariser, not checked line by line.'},
  list: {steps: [[0, 'level'], [5, '5 to starboard'], [80, 'level by 1:00'], [110, '2 to 3 to port'], [130, 'near 10 to port'], [145, '10 to port']], source: 'crew ruling, fresh/crew/README; Rowe 6 degrees when C left; do not play a list from here: take it from the flooding', effect: 'Each degree moves a boat hanging 12 m below its davit head .21 m, toward the side on the high side and away on the low side.'},
  davit: {
    type: 'Welin double-acting quadrant, 16 sets; twin frames between neighbouring boats, single ones at the ends of each group', evidence: 'Shipbuilder 1911 p0330, p0331, Fig. 143; st0393, st0394; BI q19383', status: 'photograph',
    works: ['A crank turns a long screw through a swinging pinion. In a twin frame the pinion is thrown over to one screw or the other, so each arm moves alone.', 'The nut on the screw carries the hub of the quadrant. The quadrant rolls on a toothed rack along the foot of the frame, so the arm travels outboard and leans at once.', 'The screw holds the arm wherever it stops. Nothing swings about a post: each arm moves only athwart.'],
    turn: {headStowedY: 12.56, headOutY: 16.4, travel: 3.8, degrees: 70, range: [55, 75], hub: 1.3, arm: 2.2, status: 'inferred', note: 'Fitted: hub 1.3 m over the rack, arm 2.2 m above it, from 5 degrees inboard to 65 outboard. No drawing with figures was found.'},
    seconds: {turnOut: 120, evidence: 'Pitman, US day 4: boat 5 out in about two minutes, five or six men', status: 'measured'}, headOverDeck: {stowed: 3.45, out: 2.3, status: 'inferred'},
  },
  falls: {
    parts: {lifeboat: 6, cutter: 4}, evidence: 'British report: treble and double blocks; Wilding q20929: 12 parts to each boat, each good for 5 to 5 1/2 tons; q20527 manila', lead: 'From the upper block down inboard over the wheel at the inner end of the frame, to a bollard on the deck beside it; paid out by hand round the horns',
    speed: {metresPerSecond: .06, range: [.04, .12], status: 'inferred', note: 'About 18 m in five or six minutes (study). Rowe: C took five minutes for a shorter drop, rubbing all the way. At .06 the rope runs through the hands at .36 m/s from a treble block.'}, motion: 'Jerks of .2 to .5 m, a half to one second apart. Ends differ by up to .5 m, corrected on a shout: "Lower aft", "lower together". Beesley; Mrs Brown.',
    letGo: 'Murray\'s gear: one lever amidships throws both hooks when the boat is afloat. In 13 nobody knew it and the falls were cut.', empty: 'Falls are then overhauled by hand; twisted ones took a quarter of an hour (Wilding q20539 on).',
  },
  men: {
    strip: '15 to 20 minutes a boat: cover off, strongback and stretchers out, falls hauled from the boat and coiled on deck, gripes slacked, chocks thrown down by levers (Boxhall US day 3; Lightoller q13853-13855)',
    turnOut: ['one at each crank, inboard end of the frame', 'one at each fall', 'one or two in the boat to fend off and ship the plug'],
    lower: ['two at each bollard, one slacking, one tailing on', 'an officer at the rail between the davits, looking down', 'two seamen in the boat, one at each block', 'one or two clearing the coils'], number: 'about ten (Lowe, US day 5)', status: 'measured',
  },
  steps: ['cover off', 'falls out', 'gripes and chocks', 'arms out, two minutes', 'lower till the gunwale is level with the deck edge', 'load, 5 to 20 minutes', 'lower, 5 to 6 minutes', 'let go fore and after together', 'oars out, clear of the side'],
  gone: 'After a boat leaves: arms stay out, blocks hang at the water, falls lead slack to the bollards. Chocks lie flat, covers and masts lie on deck.',
  boats,
};
writeFileSync(new URL('../runs/boats.json', import.meta.url), JSON.stringify(doc, null, 1) + '\n');
console.log(boats.length, 'boats');
for (const b of boats) console.log(b.order, b.id, b.side, b.leaves.study, b.leaves.studyMin, b.stowed.at.join(' '), 'hang', b.hang?.y, 'drop', b.dropUpright);
