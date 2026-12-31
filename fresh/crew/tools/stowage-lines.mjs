// What was aboard, as the sources have it: one entry for every line of the
// manifest and of every list of stores. Read by stowage-account.mjs, which packs
// it, puts it in rooms and adds it up. Change a figure here and nowhere else;
// keep the old one in `was` with the date and the reason.

const D = '../titanic-references/stowage/';
export const sources = {
  hearing: {name: 'H.R. 3272 hearing, House Merchant Marine committee, 29 Oct 1985, printed pp. 33-41', file: D + 'hr3272-hearing-1985-10-29.pdf', note: 'A modern retyping by J. W. Hollis of a copy of the manifest said to have come in the Mauretania, 19 April 1912. In the order of a manifest and the fuller of the two, so its counts are used. The stores, ware and linen on pp. 39-41 name no source.'},
  nyt: {name: 'New York Times, 21 April 1912, p. 5, as transcribed by GG Archives', file: D + 'ggarchives-provisions-and-cargo.txt', url: 'https://www.ggarchives.com/OT/Titanic/04-Provisions.html', note: 'The oldest printing. Only a transcription was read: put in the order of the alphabet and with modern glosses, not the printed page.'},
  gga: {name: 'GG Archives, "believed to be the list of supplies"', file: D + 'ggarchives-provisions-and-cargo.txt', url: 'https://www.ggarchives.com/OT/Titanic/04-Provisions.html', note: 'The popular list, without a source: of doubtful origin.'},
  ice: {name: 'Ice and Cold Storage (London), XIV no. 160, July 1911, pp. 159-160, as transcribed by GG Archives', file: D + 'ggarchives-provisions-and-cargo.txt', note: 'An estimate for the class, "3,500 persons daily", nine months before Titanic sailed.'},
  tdn: {name: 'Taranaki Daily News, 24 June 1911, "Floating Islands"', url: 'https://paperspast.natlib.govt.nz/newspapers/TDN19110624.2.77', note: 'Oldest printing found of the popular food list: what the OLYMPIC "will consume on her round trip of three weeks". Read as machine text.'},
  olympic: {name: 'Shipment for Olympic at New York, June 1911: Poverty Bay Herald 16 Aug 1911, Colonist 25 Aug 1911, Mataura Ensign 16 Sep 1911', url: 'https://digitalnz.org', note: 'What the sister really took aboard for one passage.'},
  bot: {name: 'British inquiry, appendix: reports of the Board of Trade officers, 2-12 April 1912', url: 'https://www.titanicinquiry.org/BOTApp/BOTApp03.php'},
  case: {name: 'British inquiry, day 2, opening for the Board of Trade', url: 'https://www.titanicinquiry.org/BOTInq/BOTInq02Header.php'},
  postal: {name: 'National Postal Museum, Fire & Ice, "Mail Ships", 2012, archived copy of 2013', url: 'https://web.archive.org/web/2013/http://postalmuseum.si.edu/fireandice/p5.html', note: 'Read 25 Dec 2026: it gives 3,364 mailbags and names no document. The split by port is known only as a search engine quotes another page of the museum. The Post Office\'s report for 1912 was not found on line.'},
  nara: {name: 'U.S. National Archives, Prologue blog, 7 Feb 2012', url: 'https://prologue.blogs.archives.gov/2012/02/07/rms-titanic-letters-from-a-lost-liner/', note: 'Counts 3,243 sacks at Queenstown, over 2,000 pieces in each.'},
  carter: {name: 'Claim of William E. Carter, schedule A, limitation case, 1913', url: 'https://www.titanicinquiry.org/lol/claims/carter.b14.php'},
  sb: {name: 'The Shipbuilder, June 1911', file: '../cleanTitanic2/evidence/magazine/shipbuilder_pages.jsonl'},
  hw: {name: 'Harland and Wolff weights, after M. Chirnside', file: D + 'titanic-weights-chirnside.jpg', url: 'https://markchirnside.co.uk/?p=1417'},
  halpern: {name: 'S. Halpern, bunker capacities after Harland and Wolff', file: D + 'halpern-015.jpg'},
  barr: {name: 'H. K. Barr, Stowage and Dangerous Cargo, pp. 7-19', file: D + 'barr-stowage-and-dangerous-cargo.txt', url: 'https://distantreader.org/stacks/trust/uc2/uc2_ark+=13960=t9765jn9w.txt', note: 'Cubic feet to the ton of 2,240 lb, broken stowage included. About 1918-20.'},
  eggs: {name: 'New Zealand Herald, 5 March 1912, "Dunedin Eggs in London"', url: 'https://paperspast.natlib.govt.nz/newspapers/NZH19120305.2.120', note: 'Most eggs for London in wood wool in long cases of 1,440. Known as a search engine quotes it.'},
  hibbert: {name: 'Photographs of bottled beer for Titanic, C. G. Hibbert & Co., 1912', file: D + 'hibbert-beer-cases-1912-b.jpg'},
  car: {name: 'Scientific American Handbook of Travel, 1910, pp. 402-406; Harper\'s Weekly, 22 Feb 1908, p. 30', file: D + 'crated-automobile-1910-p406.jpg'},
  maker: {name: 'Worked out here', note: 'An estimate of this account.'},
};

// --- cargo -----------------------------------------------------------------------------
// page | consignee | goods; ...   goods: count, pack, what they are, ~ count in the New
// York Times where it differs (~0: not printed there), ! a remark.
export const manifest = `
33|Wakem & McLaughlin|1 W wine
33|Thorer & Praetorius|3 K skins ~1
33|Carter, W. E.|1 A automobile !The New York Times transcription adds "(parts?)"; the claim names a whole Renault of 35 horse power.
33|Fuchs & Lang|4 D printers' blankets
33|Spaulding, A. G. & Bros.|34 D athletic goods (golf clubs)
33|Park & Tilford|1 S soap: toothpaste; 5 G drug sundries; 1 D brushware
33|Maltus & Ware|8 P orchids
33|Spencerian Pen Co.|4 D pens
33|Sherman Sons & Co.|7 D cottons
33|Claflin, H. B. & Co.|12 D cotton laces
33|Muser Bros.|3 D tissues
33|Isler & Guye|4 KT straw
33|Hydeman & Lassner|1 D tulle
33|Petry, P. H. & Co.|1 D tulle
33|Metzger, A. S.|2 D tulle
33|Mills & Gibb|20 D cottons !Reads like 29 in the retyped list; the New York Times has 20.; 1 D gloves ~0
33|Field, Marshall & Co.|1 D gloves
33|New York Motion Picture Co.|1 D films
33|Thorburn, J. M. & Co.|8 P bulbs ~3
33|Rawstick Trading Co.|28 V sticks
33|DuJardin & Ladnick|10 X2 melons
34|American Express Co.|25 D merchandise
34|Tiffany & Co.|1 O china; 1 D silver goods ~0
34|Lustig Bros.|4 DL straw hats
34|Kuyper, P. C. & Co.|1 D elastic cords; 1 D leather
34|Cohen, M. Bros.|5 K skins
34|Gross, Engel & Co.|1 K skins ~0 !In the New York Times transcription the 61 cases of Wilson stand under this name: a line slipped.
34|Wilson, P. K. & Sons|61 D tulle
34|Gallia Textile Co.|1 D lace goods
34|Calhoun, Robbins & Co.|1 D cotton laces; 1 D brushware !Half a case in both; counted as one package.
34|Victor & Achilles|1 D brushware
34|Baumgarten, Wm. & Co.|3 J furniture
34|Spielman Co.|3 D silk crape
34|Nottingham Lace Works|2 D cottons
34|Naday & Fleischer|1 D laces
34|Rosenthal, Leo J. & Co.|4 D cottons
34|Wakem & McLaughlin|25 Y biscuits; 42 W wines
34|Leeming, T. & Co.|7 Y biscuits
34|Crown Perfume Co.|3 S soap perfumes
34|Meadows, Thomas & Co.|5 B books; 3 Z samples; 1 B parchments
34|Thomas & Pierson|2 M hardware; 2 B books; 2 J furniture
34|American Express Co.|1 D elastics; 1 D gramophones; 4 D hosiery; 5 B books; 1 D canvas; 3 B prints; 1 D rubber goods; 5 D films ~6; 1 D tweed; 1 D fittings !"Sero fittings" in the one, "(? syringe fittings)" in the other: unreadable, kept as one case.; 1 BM oak beams !"A quantity": no count in any source, taken as one lot.; 1 P plants; 1 M speedometer; 1 Z effects; 2 D samples; 8 G paste; 4 B books; 2 D cameras and stands ~3
34|Sheldon, G. W. & Co.|1 M machinery
34|Maltus & Ware|15 M alarm apparatus; 4 P orchids ~11
34|Hempstead & Sons|30 P plants
34|Brasch & Rothenstein|2 D lace collars; 2 B books
34|Isler & Guye|53 KT straw
34|Baring Bros. & Co.|68 R rubber ~63; 10 V galls ~100 !"Suspenders?" or galls in the one, "100 bgd gutta (percha)" in the other: goods and count both in doubt.
34|Altman, B. & Co.|1 D cottons
34|Stern, S.|60 G salt powder
34|Arnold, F. R. & Co.|6 S soap
34|Schieffelin & Co.|17 G wool fat
34|American Motor Co.|1 Z candles
34|Strohmeyer & Arpe|75 F fish
34|National City Bank|11 R rubber
34|Kronfeld, Saunders & Co.|5 G shells
34|Richard, C. B.|1 D films
34|Corbett, M. J. & Co.|2 D hat leather
34|Snow's Express Co.|2 B books ~3
34|Van Ingen, E. H. & Co.|1 D woollens
35|Lippincott, J. B. & Co.|10 B books
35|Lazard Freres|1 K skins
35|Aero Club of America|1 M machinery; 1 B printed matter
35|Whitcombe, McGeachim & Co.|386 L linoleum ~856
35|Wright & Graham Co.|437 E tea
35|Ullmann, J.|4 K skins
35|Arnold & Zeiss|134 R rubber
35|Brown Bros. & Co.|76 G dragon's blood; 2 G gum ~3
35|American Shipping Co.|3 B books ~5
35|Adams Express Co.|95 B books ~35
35|Lasker & Bernstein|117 SP sponges
35|Oelrichs & Co.|2 D pictures
35|Stechert, G. E. & Co.|12 B periodicals
35|Milbank, Leaman & Co.|3 D woollens ~2
35|Vandegrift, F. B. & Co.|53 W champagne ~63
35|Downing, R. F. & Co.|1 D felt; 1 M metal !"Meal" in the one, "metal" in the other.; 8 D tennis balls ~2; 1 D engine packing
35|Dublin, Morris & Kornbluth|2 K skins
35|Herzog, Simon & Co.|4 K skins ~0
35|International Trading Co.|1 D surgical goods; 1 M ironware
35|Pitt & Scott|4 B printed matter; 1 D cloth ~0
35|Davies, Turner & Co.|4 B printed matter ~0; 1 M machinery; 1 D pictures; 1 B books; 1 D merchandise; 1 D notions; 1 D photographs
35|Sheldon, G. W. & Co.|1 D elastics; 2 B books; 1 D golf balls; 5 D instruments
35|American Express Co.|2 Z merchandise
35|Vandegrift, F. B.|1 D merchandise
35|Budd, S.|1 Z merchandise
35|Lemke & Buechner|1 Z merchandise
35|Nicholas, G. S. & Co.|1 D merchandise
35|Walker, G. A.|1 D merchandise ~0
35|Adams Express Co.|4 L linoleum; 1 DL hats; 3 K leather; 5 B books; 6 T confectionery; 1 D tin tubes; 2 S soap; 2 D boots
35|Wells, Fargo & Co.|3 B books ~2; 2 J furniture; 1 B pamphlets; 1 P plants !"Paints" in the one, "plants" in the other.; 1 EG eggs; 1 W whiskey
35|International News Co.|10 B periodicals
35|Van Ingen, E. H. & Co.|1 Z parcel
35|Stearns, R. H. & Co.|1 D cretonne
35|Downing, R. F. & Co.|1 M iron jacks; 1 P bulbs
35|Jacobson, James|1 D hosiery
35|Carbon Machinery Equipment Co.|1 D clothing
35|Sanger, R. & Co.|8 D hair nets ~3
35|Fleitmann & Co.|1 D silk goods
35|Rusch & Co.|1 D tissues ~0
35|New York Merchandise Co.|1 D hair nets
35|Blum, J. A.|2 D silk goods ~3
35|Tiedeman, T. & Sons|3 D silk goods ~2
35|Costa, F.|1 D silk goods
36|Tolson, A. M. & Co.|1 D gloves
36|Matthews, G. T. & Co.|30 E tea ~0; 2 B books and lace
36|Tice & Lynch|5 B books; 1 V frames; 1 D cotton; 2 B stationery
36|United States Express Co.|1 D scientific instruments; 1 D sundries; 3 D test cords; 1 D briar pipes; 1 D sundries; 2 B printed matter
36|Pape, Chas. & Co.|1196 Q potatoes
36|Sauer, J. P. & Co.|318 Q potatoes
36|Rusch & Co.|1 D velvets
36|Mallouk, H.|1 D laces
36|Bardwill Bros.|8 D laces
36|Heyliger, A. V.|1 D velvet
36|Peabody, H. W. & Co.|18 KT straw goods ~13
36|Simon, A. I. & Co.|1 DL raw feathers
36|Wilson, P. K. & Sons|2 D linens
36|Manhattan Shirt Co.|3 D tissues
36|Broadway Trust Co.|3 K coney skins
36|Prost, G.|1 M auto parts
36|Young Bros.|1 DL feathers
36|Wimpfheimer, A. & Co.|3 D leather
36|Brown Bros. & Co.|15 DL rabbit hair
36|Goldster, Morris|11 DL feathers
36|Cobb, G. H.|1 D lace tissue
36|Anderson Refrigerating Machinery Co.|11 M refrigerating apparatus
36|Suter, Alfred|18 M machinery
36|American Express Co.|1 Z packed packages; 3 D tissues; 2 HG mercury; 1 O earth; 2 O glassware; 3 B printed matter; 1 DL straw braids; 1 DL straw hats ~3; 1 X cheese
36|Meadows, Thomas & Co.|3 D hosiery
36|Uchs & Hegnoer|3 D silk goods
36|Cauvigny Brush Co.|1 D brushware
36|Johnson, J. G. & Co.|2 D ribbons
36|Judkins & McCormick|2 DL flowers
36|Spielman Co.|1 D gloves
36|American Express Co.|18 D merchandise
36|Wakem & McLaughlin|6 C cork
36|Acker, Merrall & Condit|75 T anchovies; 1 W liquor; 225 T mustard !"Mussels" in the New York Times: the count agrees, the goods do not.
36|Engs, P. W. & Sons|190 W liquor; 25 W syrups
36|Schall & Co.|25 T preserves
36|New York & Cuba Mail S.S. Co.|12 U butter; 18 W oil; 2 H vinegar; 6 T preserves; 19 W vinegar; 8 T dried fruit; 10 W2 wine (bundles of two cases)
36|DuBois, Geo. C.|16 H wine
36|Hollander, H.|185 W wine; 110 W brandy
36|Van Renssaller, C. A.|10 H wine; 15 W cognac
36|Brown Bros. & Co.|100 N shelled walnuts
36|Bernard, Judas & Co.|70 X cheese
36|American Express Co.|20 X cheese ~30; 2 W cognac
36|Mouquin Wine Co.|1 W liquor; 38 W oil
36|Knauth, Nachod & Kuhne|107 T mushrooms; 1 B pamphlets
37|Lazard Freres|25 T sardines; 8 T preserves ~3
37|Acker, Merrall & Condit|50 W wine
37|DuBois, Geo. F.|6 O vermouth !Casks in the one, cases in the other.; 4 W wine
37|Heidelbach, Ickelheimer & Co.|11 N shelled walnuts
37|Brown Bros. & Co.|100 NB shelled walnuts
37|First National Bank of Chicago|300 N shelled walnuts
37|Bischoff, H. & Co.|35 V rough wood
37|Baumert, F. X. & Co.|50 X cheese
37|Erie Despatch Co.|5 X cheese ~0
37|Galle|50 X cheese ~0
37|Rathenberger & Co.|190 X cheese
37|Haupt & Burgi|50 X cheese
37|Sheldon & Co.|10 X cheese ~40
37|Percival, C.|50 X cheese
37|Stone, C. D. & Co.|30 X cheese ~50
37|Phoenix Cheese Co.|30 X cheese
37|Petry, P. H. & Co.|10 X cheese
37|Reynolds & Dronig|15 X cheese
37|Fougera, E.|41 B filter paper
37|Munroe, J. & Co.|22 T mushrooms; 15 T peas; 8 T beans ~3; 13 T peas ~10; 10 T mixed vegetables; 25 T olives; 12 Z capers (bundles); 10 T fish; 20 D merchandise
37|Austin, Nichols & Co.|25 W olive oil; 14 T mushrooms
37|To order|14 G factice; 18 G gum ~13; 14 O gum (casks); 225 E tea ~285; 3 K skins ~8; 4 OP opium; 3 J window frames; 8 K skins; 8 K skins (packages); 1 K skins (case); 2 DL horse hair; 2 D silk goods; 8 K raw silk; 6 D hair nets ~4; 200 E tea (packages); 246 T sardines; 30 LJ jute bagging; 1961 Q potatoes ~1963; 7 DL raw feathers; 10 DL hatters' fur; 3 D tissues; 1 DL rabbit hair; 31 R crude rubber; 7 T vegetables; 5 T fish; 10 W syrups; 2 W liquors; 150 N shelled walnuts; 15 X cheese; 8 KT buchu leaves; 2 I grandfather clocks; 2 D leather
37|Holders of original bills of lading|19 K goat skins ~79 !Bales in the one; "79 goats skins", no bales, in the other.; 15 G calabashes ~16; 5 KT buchu leaves; 4 G calabash bowls ~0; 3 K sheepskins; 2 D embroidery ~4; 8 O wine (octaves) ~3; 22 DL ostrich feathers ~12; 0 DL feathers ~4 !Only in the New York Times: 4 cases more. Not counted.; 3 K skins; 33 V argols; 3 K sheepskins ~0
`;

// --- packages --------------------------------------------------------------------------
// size: length, breadth, height in metres, outside. barr: cubic feet to the ton, from
// which the weight follows; kg: a weight that is known or worked out otherwise.
// solid: the share of the outer volume no water ever enters (wood, glass, goods, tins).
// soak: hours until water has filled the rest. form: the shape that is drawn.
const p = (name, form, size, load, solid, soak, status, why, pack) => ({name, form, size, ...(typeof load === 'number' ? {barr: load} : load), solid, soak, status, why, pack});
export const packs = {
  // cargo
  D: p('case of dry goods', 'case', [.9, .65, .6], 110, .30, 2, 'estimated', 'Size of a case two men can sling; density of silk in cases, Barr p. 17. The goods hold air for an hour or two behind a tinned or papered lining.'),
  DL: p('case of light goods', 'case', [.9, .65, .6], 275, .13, 2, 'estimated', 'Case as for dry goods; density of straw braid, Barr p. 18. Feathers in bundles are lighter still, 510.'),
  B: p('case of books or paper', 'case', [.7, .5, .45], 70, .46, 6, 'estimated', 'Books near the density of paper in rolls, Barr p. 15; small, because it must be lifted.'),
  W: p('case of twelve bottles', 'smallcase', [.51, .36, .28], 78, .41, .3, 'estimated', 'Twelve quart bottles in straw sleeves; density of wine in boxes, Barr p. 19. A full bottle weighs 1.3 kg and displaces a litre: it sinks.', [12, 'bottle']),
  W2: p('bundle of two cases of wine', 'smallcase', [.51, .36, .56], 78, .41, .3, 'estimated', 'Two cases as W, corded together.', [24, 'bottle']),
  T: p('case of tins or jars', 'smallcase', [.5, .35, .25], 75, .45, .2, 'estimated', 'Density of canned goods, Barr p. 9. The tins stay tight, the case fills at once.'),
  Y: p('case of biscuits', 'case', [.6, .45, .45], 140, .55, 1, 'estimated', 'Density of biscuits, Barr p. 9. Soldered tins inside keep the sea out for hours.'),
  N: p('case of shelled walnuts', 'smallcase', [.5, .35, .28], 70, .55, 2, 'estimated', 'About 25 kg net; density near nuts in cases, Barr p. 15.'),
  NB: p('bale of walnuts', 'bale', [.9, .6, .6], 182, .30, 1, 'estimated', 'Walnuts in bales, Barr p. 19.'),
  R: p('case of raw rubber', 'case', [.6, .6, .55], 65, .60, 24, 'estimated', 'India rubber, Barr p. 13. Rubber itself is lighter than the sea and takes no water: floats for good.'),
  G: p('case of gums, drugs or chemicals', 'smallcase', [.6, .45, .4], 80, .40, 2, 'estimated', 'Middle of the gums and drugs in Barr.'),
  S: p('case of soap', 'smallcase', [.5, .4, .35], 75, .45, 4, 'estimated', 'Toilet soap, Barr p. 18.'),
  SP: p('case of sponges', 'case', [.9, .7, .7], 200, .12, .5, 'estimated', 'Sponges, Barr p. 18.'),
  M: p('case of machinery', 'case', [.9, .7, .7], 80, .15, .2, 'estimated', 'Machinery stows at 65 to 390, Barr p. 14; the heavy end, small parts in a stout case.'),
  P: p('case of plants or bulbs', 'opencrate', [.9, .6, .5], 220, .20, .1, 'estimated', 'Slatted, damp moss inside. No figure found; taken near hops and herbs.'),
  X: p('bundle of cheeses', 'bundle', [.45, .4, .35], 70, .48, 6, 'estimated', 'Several chip boxes corded together, near 32 kg; cheese in boxes, Barr p. 10.'),
  X2: p('box of melons', 'opencrate', [.6, .4, .35], 90, .60, .1, 'estimated', 'As apples in boxes, Barr p. 8.'),
  K: p('bale of skins or leather', 'bale', [.9, .6, .5], 110, .28, 3, 'estimated', 'Between goat skins in bales, 104, and leather in bales, 120, Barr pp. 12, 14.'),
  KT: p('bale of straw goods or leaves', 'bale', [1.0, .6, .6], 275, .11, 1, 'estimated', 'Straw braid, Barr p. 18.'),
  F: p('bale of dried fish', 'bale', [.8, .5, .4], 80, .40, 3, 'estimated', 'The manifest says bales, so dried fish; density as hides, no figure found.'),
  C: p('bale of cork', 'bale', [1.0, .6, .6], 440, .35, 999, 'estimated', 'Cork in bales, Barr p. 11. Never sinks.'),
  Q: p('sack of potatoes', 'sack', [.95, .5, .245], 55, .60, .1, 'estimated', 'Potatoes in bags, Barr p. 16. A sack of 1.5 cwt (168 lb): the common British sack; no source gives the size of these.'),
  V: p('bag of loose goods', 'sack', [.8, .5, .25], 80, .38, .3, 'estimated', 'Gall-nuts, Barr p. 12, for sticks, galls, argols and the rest.'),
  E: p('chest or small cask of tea', 'cask', [.52, .52, .62], 100, .28, 4, 'estimated', 'Tea, Barr p. 18, lined with lead. Both lists say casks for most of it; tea came in chests, so "c/s" may have been misread. Drawn as the lists have it.'),
  L: p('roll of linoleum', 'roll', [1.83, .28, .28], {kg: 62}, .38, 1, 'estimated', 'Two yards wide, twelve long, near 5.5 lb to the square yard. No source gives the size.'),
  LJ: p('roll of jute bagging', 'roll', [1.1, .35, .35], 60, .40, .5, 'estimated', 'Jute cuttings, Barr p. 13.'),
  H: p('hogshead', 'cask', [.75, .75, 1.0], 70, .55, 200, 'estimated', 'About 54 gallons; rum in hogsheads, Barr p. 16. Tight, and wine is a little lighter than the sea: floats awash.', [54, 'gallon']),
  O: p('barrel or cask', 'cask', [.62, .62, .88], 85, .45, 48, 'estimated', 'About 36 gallons; wine in barrels, Barr p. 19. Dry goods in it soak sooner.'),
  HG: p('barrel of mercury', 'cask', [.62, .62, .88], {kg: 420}, .3, 1, 'estimated', 'Flasks of 75 lb, about a dozen to the barrel. A guess: no weight in any source.'),
  Z: p('parcel or small package', 'smallcase', [.5, .4, .3], 110, .35, .5, 'estimated', 'Dry goods in a small case.'),
  J: p('case of furniture', 'case', [1.4, .9, 1.0], 200, .22, 1, 'estimated', 'NBS Circular 77 (1919) p. 44: 12 to 15 lb to the cubic foot, 150 to 187 to the long ton.'),
  I: p('case with a tall clock', 'case', [2.2, .6, .45], 200, .25, 1, 'estimated', 'A clock of 2 m in its box.'),
  A: p('boxed motor car', 'carcase', [4.6, 1.95, 2.1], {kg: 1900}, .072, .1, 'estimated', 'A Renault of 35 h.p. near 1,300 kg and a box of inch deal on a sledge, as in the picture of 1910. Sinks as soon as the boards leak.'),
  U: p('box of butter', 'smallcase', [.36, .36, .33], {kg: 30}, .72, 20, 'derived', 'The 56 lb box of the trade. Butter is lighter than the sea: floats for good.', [56, 'pound']),
  BM: p('lot of oak beams', 'beams', [3.0, .6, .6], 39, .92, 999, 'estimated', 'One sling of twenty; oak, Barr p. 18. Oak hardly floats.'),
  OP: p('chest of opium', 'smallcase', [.7, .5, .45], 96, .34, 8, 'estimated', 'Opium, Barr p. 15.'),
  EG: p('long case of eggs', 'opencrate', [1.2, .55, .42], 95, .44, .1, 'derived', '1,440 eggs in wood wool: 82 kg of eggs and 23 kg of case and packing; eggs in cases, Barr p. 11, gives the same. Fresh eggs sink; the deal and wood wool of the case carry them.', [1440, 'egg']),
  // stores
  BQ: p('quarter of beef', 'meat', [.5, .28, 1.0], {kg: 82}, .55, .01, 'estimated', 'Hung on chains in tiers, as in the hold of Highland Rover, 1911 (RMG G10644); 180 lb. A little heavier than the sea: once off its hook it sinks slowly.', [180, 'pound']),
  MU: p('carcass of mutton', 'meat', [.3, .28, 1.0], {kg: 25.4}, .29, .01, 'estimated', 'Hung; 56 lb.', [56, 'pound']),
  SD: p('side of veal or pork', 'meat', [.4, .25, 1.0], {kg: 36}, .34, .01, 'estimated', 'Hung; 80 lb.', [80, 'pound']),
  PB: p('box of poultry or game', 'opencrate', [.6, .45, .25], {kg: 27}, .45, .1, 'estimated', '50 lb of birds and a slatted box; poultry in cases, Barr p. 16, gives 30.', [50, 'pound']),
  FB: p('box of fish on ice', 'opencrate', [.75, .45, .22], {kg: 38}, .47, .1, 'estimated', '56 lb of fish, ice and the box.', [56, 'pound']),
  FD: p('box of salt or dried fish', 'smallcase', [.6, .4, .25], {kg: 29}, .42, .5, 'estimated', '56 lb net.', [56, 'pound']),
  PV: p('box of provisions', 'smallcase', [.55, .4, .25], {kg: 28}, .46, .3, 'estimated', '50 lb net: sausages, sweetbreads, cooked meats.', [50, 'pound']),
  BH: p('case of bacon and ham', 'case', [.9, .5, .4], {kg: 115}, .58, .5, 'estimated', '224 lb net; bacon, Barr p. 8, gives 99.', [224, 'pound']),
  CH: p('milk churn', 'churn', [.5, .5, .85], {kg: 105}, .40, .01, 'derived', '17 gallons, the churn of the British railways, and 25 kg of steel. Full it displaces 85 litres and sinks; an empty one floats.', [17, 'gallon']),
  CC: p('can of cream', 'churn', [.28, .28, .42], {kg: 17}, .44, .01, 'estimated', '12 quarts and the can.', [12, 'quart']),
  IC: p('tin of ice cream', 'churn', [.24, .24, .32], {kg: 9}, .65, .01, 'estimated', '10 quarts, in the cold room.', [10, 'quart']),
  CM: p('case of condensed milk', 'smallcase', [.5, .35, .25], {kg: 28}, .50, .2, 'estimated', '48 tins of a pound, 13 lb to the gallon: 3.7 gallons.', [3.7, 'gallon']),
  FL: p('barrel of flour', 'cask', [.53, .53, .76], {kg: 99}, .8, 40, 'derived', '196 lb, the barrel of the trade. Wet flour cakes at the staves and keeps the rest dry: floats long.', [196, 'pound']),
  SG: p('bag of sugar', 'sack', [.9, .55, .25], {kg: 102}, .5, .3, 'estimated', '2 cwt.', [224, 'pound']),
  CE: p('bag of cereals, rice or beans', 'sack', [.85, .5, .22], {kg: 64}, .6, 1, 'estimated', '140 lb.', [140, 'pound']),
  CO: p('bag of coffee', 'sack', [.8, .5, .22], {kg: 51}, .5, 1, 'estimated', '1 cwt; coffee, Barr p. 10, gives 40.', [112, 'pound']),
  TC: p('chest of tea', 'smallcase', [.55, .5, .5], {kg: 54}, .28, 4, 'estimated', '100 lb net.', [100, 'pound']),
  PS: p('sack of potatoes, ship\'s own', 'sack', [.95, .5, .245], {kg: 76}, .60, .1, 'estimated', '1.5 cwt, as the cargo.', [168, 'pound']),
  ON: p('crate of onions', 'opencrate', [.75, .4, .35], {kg: 54}, .55, .1, 'estimated', '110 lb; onions in crates, Barr p. 15.', [110, 'pound']),
  VC: p('crate of green vegetables', 'opencrate', [.75, .5, .4], {kg: 32}, .3, .1, 'estimated', '48 lettuces, or 24 bundles of asparagus.', [48, 'head']),
  AS: p('box of asparagus', 'opencrate', [.6, .4, .3], {kg: 22}, .3, .1, 'estimated', '24 bundles.', [24, 'bundle']),
  HB: p('basket of peas or grapes', 'basket', [.5, .4, .3], {kg: 14}, .3, .1, 'estimated', '28 lb of peas.', [28, 'pound']),
  GB: p('basket of grapes', 'basket', [.45, .3, .22], {kg: 7}, .22, .1, 'estimated', '12 lb.', [12, 'pound']),
  TB: p('box of tomatoes', 'opencrate', [.5, .35, .2], {kg: 12}, .4, .1, 'estimated', '20 lb.', [20, 'pound']),
  VB: p('barrel of vegetables', 'cask', [.55, .55, .76], {kg: 72}, .33, .3, 'estimated', 'The barrel the sister took 200 to 220 of.', [1, 'barrel']),
  AB: p('box of apples', 'opencrate', [.52, .3, .29], {kg: 23}, .6, .1, 'derived', '200 apples in the box of the American trade; apples in boxes, Barr p. 8. Apples float for good.', [200, 'apple']),
  OB: p('box of oranges, lemons or grapefruit', 'opencrate', [.67, .36, .3], {kg: 36}, .62, .1, 'derived', 'NBS Circular 77 (1919) p. 65: boxes of 12 by 14 by 26 in, 31 to 37 lb to the cubic foot. They float for good.', [1, 'box']),
  JM: p('case of jam', 'smallcase', [.45, .3, .3], {kg: 34}, .72, .3, 'estimated', '24 jars of 2 lb.', [48, 'pound']),
  BE: p('case of bottled beer', 'beercase', [.58, .4, .27], {kg: 30}, .42, .1, 'photograph', '24 pint bottles. Size from the 1912 photograph, by the man beside the stack: seven cases make about 1.9 m. Hand holes in the ends: fills at once.', [24, 'bottle']),
  MW: p('case of mineral water', 'beercase', [.58, .4, .27], {kg: 26}, .38, .1, 'estimated', '24 bottles, in the case of the beer.', [24, 'bottle']),
  CI: p('case of cigars', 'smallcase', [.6, .45, .4], {kg: 28}, .3, 2, 'estimated', '1,000 in boxes of 50 or 100.', [1000, 'cigar']),
  IB: p('block of ice', 'ice', [.6, .35, .26], {kg: 50.8}, 1, 999, 'estimated', 'A block of 1 cwt. Ice floats, and melts.', [.05, 'ton']),
  // ware and linen
  CR: p('rack of china', 'rack', [.8, .4, .5], {kg: 38}, .1, .01, 'estimated', '100 pieces in a plate rack; near 380 g each.', [100, 'piece']),
  GL: p('rack of glass', 'rack', [.8, .4, .5], {kg: 22}, .06, .01, 'estimated', '100 pieces; near 200 g each.', [100, 'piece']),
  CU: p('drawer of cutlery', 'rack', [.6, .4, .12], {kg: 15}, .1, .01, 'estimated', '200 pieces of plated ware, 65 g each, and the drawer.', [200, 'piece']),
  LB: p('bundle of linen', 'bundle', [.7, .45, .3], {kg: 16}, .13, .5, 'estimated', 'What a steward carries. Pieces to a bundle stand with the line. Floats until wet through.'),
  LK: p('bundle of blankets or quilts', 'bundle', [.75, .5, .4], {kg: 20}, .12, .7, 'estimated', 'Ten blankets of 2 kg.'),
  WB: p('bin of forty bottles', 'bin', [.37, .518, .46], {kg: 58}, .54, .01, 'estimated', 'The plan draws racks for bottles in both wine rooms, 1.48 by .52 by 1.85 m; sixteen bins to a rack is our division, two bottles deep, neck to neck. 1.3 kg to a full bottle, 6 kg of deal. Water fills it at once and the bottles sink.', [40, 'bottle']),
  // mails, baggage, ship
  MO: p('mail sack, open in the sorting frame', 'opensack', [.45, .50, .95], {kg: 12}, .047, .3, 'estimated', 'Half full while the letters are sorted; the paper is as dense as in a full sack. The frame: sea post office of Oceanic, about 1910.'),
  MS: p('mail sack', 'mailsack', [.7, .4, .195], {kg: 25}, .38, 1.5, 'derived', '"Over 2,000 pieces" to the sack (National Archives), 12 g each. The size is estimated: a filled sack pressed flat under others. Floats: Boxhall saw bags afloat (US inquiry, day 3).'),
  TR: p('steamer or wardrobe trunk', 'trunk', [.95, .55, .55], {kg: 50}, .164, .8, 'estimated', 'Trunk of 12 kg, clothing 38.'),
  BX: p('emigrant\'s box or small trunk', 'trunk', [.8, .45, .4], {kg: 32}, .20, .5, 'estimated', 'Deal or tin.'),
  HL: p('bag, valise or bundle in a cabin', 'bag', [.55, .3, .35], {kg: 11}, .16, .3, 'estimated', 'Hand luggage.'),
  LT: p('lot of stores', 'smallcase', [.6, .5, .45], {kg: 80}, .4, .5, 'estimated', 'A round lot of 80 kg: tins, kegs, boxes on racks.', [80, 'kg']),
  HI: p('lot of iron spares', 'smallcase', [.6, .4, .3], {kg: 150}, .25, .01, 'estimated', 'A round lot of 150 kg. Sinks.', [150, 'kg']),
  RO: p('coil of rope', 'coil', [.9, .9, .4], {kg: 90}, .25, 1, 'estimated', 'Rope, Barr p. 16, gives 86.'),
  LV: p('lifebelt', 'bag', [.5, .35, .12], {kg: 2.8}, .6, 999, 'estimated', 'Cork in canvas. Never sinks.'),
  LR: p('lifebuoy', 'bag', [.76, .76, .1], {kg: 6}, .35, 999, 'estimated', 'Cork ring of 30 in.'),
  DC: p('folded deck chair', 'chair', [1.35, .55, .18], {kg: 8.5}, .1, 999, 'estimated', 'Teak or beech and cane; floats: seen among the wreckage (Lord, British inquiry q7031).'),
  RG: p('bundle of steamer rugs', 'bundle', [.75, .5, .4], {kg: 20}, .12, .7, 'estimated', 'Ten rugs.', [10, 'rug']),
  BB: p('tank or box of boats\' biscuit', 'smallcase', [.5, .35, .35], {kg: 25}, .55, 40, 'estimated', 'Soldered.'),
  DG: p('dog', 'none', [.8, .3, .5], {kg: 18}, 1, 1, 'estimated', 'Not drawn as goods.'),
  PP: p('person', 'none', [1.7, .45, .3], {kg: 68}, 1, 1, 'estimated', 'Men, women and children with their clothes: 150 lb, the round figure of the time.'),
  TN: p('ton in bulk', 'none', [1, 1, 1], {kg: 1016}, 1, 999, 'derived', 'Coal, water and ballast are weighed, not packed.', [1, 'ton']),
};

// --- stores, ware, linen, mails, baggage, the ship's own ----------------------------------
// id | group | what | count | unit | pack | pieces to a pack (- as the pack) | rooms | status | source and page | other figures | why
// Rooms are filled in their order; `*` after a room: it takes what is left.
export const stores = `
meat-beef|food|beef|52500|lb|BQ|-|g-beef-aft,g-beef-forward,g-meat-poultry,orlop-refrigerated-port*|derived|hearing p39|All fresh meat 75,000 lb in one figure|Fresh meat 75,000 lb, split 70:20:4:6 as the sister's real shipment of June 1911 (35,000 lb beef, 10,000 mutton, 2,000 veal, 3,000 pork).
meat-mutton|food|mutton and lamb|15000|lb|MU|-|g-mutton,g-meat-poultry,orlop-refrigerated-port*|derived|hearing p39||As the beef.
meat-veal-pork|food|veal and pork|7500|lb|SD|-|g-meat-poultry,orlop-refrigerated-port*|derived|hearing p39||As the beef.
poultry|food|poultry and game|25000|lb|PB|-|g-poultry-game,g-meat-poultry,orlop-refrigerated-port*|listed, source doubtful|hearing p39|ice: 20,000 head poultry, 2,000-3,000 game. tdn: 25,000 lb poultry and 2,500 head game for the round trip|
fish-fresh|food|fresh fish|11000|lb|FB|-|g-fish,g-fish-small*|listed, source doubtful|hearing p39|ice: 10,000|
fish-salt|food|salt and dried fish|4000|lb|FD|-|orlop-grocery*|listed, source doubtful|hearing p39|ice: 7,500|
bacon|food|bacon and ham|7500|lb|BH|-|g-bacon,g-bacon-ham-cheese*|listed, source doubtful|gga list|hearing p39: 6,000|
sausages|food|sausages|2500|lb|PV|-|g-bacon-ham-cheese*|listed, source doubtful|hearing p39||
sweetbreads|food|sweetbreads|1000|lb|PV|-|g-meat-poultry*|listed, source doubtful|hearing p39||The lists give no unit; taken as pounds.
eggs|food|eggs|40000|egg|EG|-|g-eggs-forward,g-eggs-potatoes*|listed, source doubtful|gga list|hearing p39: 35,000; tdn and ice: 35,000; the sister's real shipment: "3,000 eggs", perhaps dozens|
milk|food|fresh milk|1500|gallon|CH|-|g-milk-butter,g-milk-small,g-bacon-ham-cheese*|listed, source doubtful|hearing p39|tdn and ice agree. The sister's real shipment: 8,000 gallons, not believed|
cream|food|fresh cream|1200|quart|CC|-|g-milk-butter,g-milk-small,g-bacon-ham-cheese*|listed, source doubtful|hearing p39|ice: over 1,000|
milk-condensed|food|condensed milk|600|gallon|CM|-|orlop-grocery*|listed, source doubtful|hearing p39||
ice-cream|food|ice cream|1750|quart|IC|-|g-ice-cream*|listed, source doubtful|hearing p39|tdn: 1,500; ice: over 1,000|
butter|food|butter|6000|lb|U|-|g-milk-butter,g-bacon-ham-cheese*|listed, source doubtful|hearing p39|tdn: 5,000; ice: over 5,000|
cheese|food|cheese|2240|lb|X|70|g-bacon-ham-cheese*|estimated|maker||In no list, though there is a room for it. A pound a head.
flour|food|flour|250|barrel|FL|1|g-flour,orlop-bulk-store,orlop-empties*|listed, source doubtful|hearing p39|gga page: 200; the sister's real shipment: 200|
sugar|food|sugar|10000|lb|SG|-|orlop-grocery,orlop-bulk-store*|listed, source doubtful|hearing p39|5 tons there, 10,000 lb in the other|
cereals|food|cereals|10000|lb|CE|-|orlop-grocery,orlop-bulk-store*|listed, source doubtful|hearing p39||
rice-beans|food|rice, dried beans and the like|10000|lb|CE|-|orlop-grocery,orlop-bulk-store*|listed, source doubtful|gga list|Not in the hearing|
potatoes|food|potatoes|89600|lb|PS|-|e-potato-store,e-potato-bin,g-eggs-potatoes,orlop-fruit-vegetable,orlop-refrigerated-port*|listed, source doubtful|hearing p39|40 tons there; ice: about 50 tons; the sister's real shipment: 30-32 tons|
onions|food|onions|3500|lb|ON|-|g-vegetables,orlop-fruit-vegetable*|listed, source doubtful|hearing p39||
lettuce|food|lettuce|7000|head|VC|48|g-vegetables,orlop-fruit-vegetable*|listed, source doubtful|hearing p39||
asparagus|food|asparagus|800|bundle|AS|-|g-vegetables*|listed, source doubtful|hearing p39||
peas|food|green peas|2500|lb|HB|28|g-vegetables*|listed, source doubtful|hearing p39|the modern list: 2,250|
tomatoes|food|tomatoes|3500|lb|TB|-|g-vegetables,orlop-fruit-vegetable*|listed, source doubtful|hearing p39|the modern list: 2.75 tons|
vegetables|food|cabbages, roots and other vegetables|200|barrel|VB|1|orlop-fruit-vegetable,g-vegetables,orlop-refrigerated-port*|estimated|olympic|200 to 220 barrels|No list for Titanic names them; the sister's real shipment had 200 to 220 barrels.
apples|food|apples|36000|apple|AB|200|g-fruit,g-fruit-larder*|listed, source doubtful|hearing p39|180 boxes; ice: 200 boxes|
oranges|food|oranges|36000|orange|OB|200|g-fruit,g-fruit-larder*|listed, source doubtful|hearing p39|180 boxes; tdn: 40,000 oranges; ice: 200 boxes|
lemons|food|lemons|16000|lemon|OB|320|g-fruit,g-fruit-larder*|listed, source doubtful|hearing p39|50 boxes|
grapefruit|food|grapefruit|50|box|OB|1|g-fruit,g-fruit-larder*|listed, source doubtful|hearing p39||
grapes|food|hothouse grapes|1000|lb|GB|-|g-fruit-larder*|listed, source doubtful|hearing p39|tdn and ice: 2,000|
jam|food|jam and marmalade|1120|lb|JM|-|orlop-grocery*|listed, source doubtful|hearing p39||
coffee|food|coffee|2200|lb|CO|-|orlop-grocery*|listed, source doubtful|hearing p39||
tea|food|tea|1000|lb|TC|-|orlop-grocery*|listed, source doubtful|hearing p39|the modern list: 800|
groceries|food|salt, pepper, vinegar, pickles, oil, tinned goods, chocolate|6000|kg|LT|-|g-grocers-bulk,orlop-grocery,orlop-bulk-store*|estimated|maker|The hearing prints "unknown" for salt and pepper|About 2.7 kg a head for the passage and a reserve; the grocers' bulk store has to hold something.
ice|food|ice in blocks|12|ton|IB|.05|g-ice*|estimated|maker||An ice room of 15 m2 with a way through it, stacked as high as a man. Ice is made aboard.
beer|drink|ale and stout, bottled|20000|bottle|BE|-|orlop-bulk-store,orlop-empties,orlop-refrigerated-aft-access*|listed, source doubtful|gga list|hearing p39: 15,000; tdn: number unreadable|The Hibbert photographs of 1912 show some hundreds of cases of it.
minerals|drink|mineral water|15000|bottle|MW|-|orlop-mineral-water,orlop-empties*|listed, source doubtful|gga list|hearing p39: 1,200; ice: 120,000|
wine|drink|wine|1500|bottle|WB|40|orlop-champagne,orlop-wine-spirits*|listed, source doubtful|gga list|hearing p39: 1,000|Far too few for the 1,500 champagne and 2,000 wine glasses of the same lists; kept as printed.
spirits|drink|spirits|850|bottle|WB|40|orlop-wine-spirits*|listed, source doubtful|hearing p39||
cigars|drink|cigars|8000|cigar|CI|-|orlop-wine-spirits*|listed, source doubtful|hearing p39|tdn: 7,500|
restaurant-fish|food|the restaurant's fish|320|kg|LT|-|g-fish-small*|estimated|maker||The restaurant had "a separate set of rooms" in the cold stores (Ice and Cold Storage, July 1911); that the four small ones on G are these is inferred. No list exists.
restaurant-milk|food|the restaurant's milk, cream and butter|320|kg|LT|-|g-milk-small*|estimated|maker||As the fish.
restaurant-ice|food|the restaurant's ice|1.5|ton|IB|.05|g-ice-small*|estimated|maker||As the fish.
restaurant-stores|food|the restaurant's meat, game, groceries and wine|1600|kg|LT|-|b-restaurant-larder,b-restaurant-fish-store,b-chef-s-larder*|estimated|maker||As the fish. About 130 covers for a week.
ware-china|ware|cups, saucers, plates, pots and dishes|0|piece|CR|-|d-china2a,d-china2b,d-pantry1-starboard,d-pantry1-port,d-pantry2,f-third-class-pantry-starboard,f-third-class-pantry-port*|listed, source doubtful|hearing p40||
ware-glass|ware|glasses, bottles, jugs and bowls|0|piece|GL|-|d-glass,d-glass2,d-pantry1-starboard,d-pantry1-port,d-pantry2*|listed, source doubtful|hearing p40||
ware-cutlery|ware|knives, forks, spoons and small plate|0|piece|CU|-|d-pl2,d-pantry1-starboard,d-pantry1-port,d-pantry2*|listed, source doubtful|hearing p40-41|sb p104-105: 10,000 pieces of plate, 21,000 of cutlery and small ware, 3,000 larger|
galley-gear|ware|copper, pans, knives and gear of the galleys|8000|kg|LT|-|d-pantry1-starboard,d-pantry1-port*|estimated|maker||Drawn and counted by galleys; the weight only.
linen|linen|bed and table linen|0|piece|LB|-|f-linen-aft-compartment,f-linen-forward-compartment,b-passage-store-1,b-passage-store--1,f-aft-turbine-port-linen,f-aft-turbine-starboard-linen,cabins*|listed, source doubtful|hearing p41||
bedding|linen|blankets, quilts, covers|0|piece|LK|-|f-linen-aft-compartment,cabins*|listed, source doubtful|hearing p41||
mail|mail|sacks of mail|3152|sack|MS|1|orlop-mail,g-post-office*|quoted, not read|postal|nara: 3,243 at Queenstown|3,364 less the 200 registered and the 12 being sorted. By port 1,758 + 1,412 + 194.
mail-sorting|mail|sacks open in the frame while the clerks sort|12|sack|MO|1|g-post-office*|estimated|postal||Twelve of the 3,364. That five clerks sorted at sea is recorded; how many sacks hung open is not.
mail-registered|mail|sacks of registered mail|200|sack|MS|1|g-registered-letter-room,g-post-office*|quoted, not read|postal|"More than 200" in one account|
baggage-first|baggage|trunks of the first class, baggage room|813|trunk|TR|1|g-baggage,orlop-baggage,orlop-aft-cargo*|estimated|maker|Carter's claim: 10 leather boxes for four people|2.5 a head for 325; British report for the number of people.
baggage-second|baggage|trunks of the second class|285|trunk|TR|1|orlop-baggage,orlop-aft-cargo*|estimated|maker||One a head for 285.
baggage-third|baggage|boxes of the third class|706|box|BX|1|tank-cargo-reserve-coal-port,orlop-aft-cargo*|estimated|maker||One a head for 706. Emigrants' heavy boxes went in the hold.
baggage-cabin|baggage|bags and bundles in the cabins|2632|bag|HL|1|cabins*|estimated|maker||Two for each of 1,316 passengers.
crew-kit|baggage|kit of the crew|892|bag|HL|1|cabins*|estimated|maker||One each.
strong|baggage|valuables in the purser's care|10|lot|Z|1|cabins*|estimated|maker||The Board heard of no bullion; nothing on the manifest is specie. Safes belong to the purser's office.
dogs|animals|dogs|2|dog|DG|1|cabins*|recorded for this voyage|carter|Other owners are named in books; none of their claims has been read|Two claimed at $100 and $200.
stores-deck|ship|rope and wire in coils|60|coil|RO|1|orlop-fore-store,g-fore-store,g-aft-stern-store*|estimated|maker||Hawsers on their reels are the deck's own.
stores-paint|ship|paint, oil and varnish|6000|kg|LT|-|g-paint,f-peak-store,e-fore-store*|estimated|maker||What a room of 10 m2 with racks takes; a new ship needs little.
stores-lamps|ship|lamps, wicks, oil, rockets, flags|1500|kg|LT|-|c-lamp-keeper,e-fore-store*|estimated|maker||One small room with shelves.
stores-bosun|ship|canvas, blocks, tools, cleaning gear|5000|kg|LT|-|d-fore-store,e-store-peak,f-aft-store,e-fore-store*|estimated|maker||A tenth to a quarter of the space in the peaks.
stores-engine|ship|spares and tools of the engineers|45000|kg|HI|-|g-engineers-starboard,g-engineers-port*|estimated|maker||Bearing brasses, valves, bolts, tubes. Large spares stand in the engine room.
stores-oil|ship|lubricating oil|40|barrel|O|1|g-engineers-port,g-engineers-starboard*|estimated|maker||About 1,400 gallons for the round trip; oil in fixed tanks is not counted.
stores-electric|ship|electric spares, lamps, cable|3000|kg|LT|-|e-aft-trunk*|estimated|maker||A tenth of the one room the plan names for it.
stores-stewards|ship|soap, brooms, paper, candles, matches|5000|kg|LT|-|orlop-stewards-work,orlop-bulk-store*|estimated|maker||About 2 kg a head for the round trip.
stores-medical|ship|medical stores|600|kg|LT|-|cabins*|estimated|bot item 8|No quantity given|Inspected and passed on 10 April; the weight is a guess.
stores-shops|ship|barber's shop goods, stationery, menus, books|2500|kg|LT|-|cabins*|estimated|maker||Two small shops, a printer and two libraries.
deck-chairs|ship|deck chairs|600|chair|DC|1|deck-chairs,deck-store,decks*|estimated|maker|Books say 600; no source read|Nearly one for each passenger of the first and second class (610).
rugs|ship|steamer rugs|600|rug|RG|-|deck-chairs,deck-store,cabins*|estimated|maker||One a chair.
lifebelts|ship|lifebelts|3560|belt|LV|1|cabins*|recorded for this voyage|case||
lifebuoys|ship|lifebuoys|48|buoy|LR|1|decks*|recorded for this voyage|case||
boats-biscuit|ship|boats' biscuit|20|tank|BB|1|decks*|derived|case||One for each boat; seen in some, missed in others.
people|people|people|2208|person|PP|1|cabins*|recorded for this voyage|case|1,316 passengers and 892 crew; not agreed figures even then|
coal|coal and water|coal in the bunkers|5892|ton|TN|-|bunkers*|recorded for this voyage|bot item 4|Ismay: about 6,000. The bunkers hold 6,611 (halpern)|Certified 10 April at Southampton.
water-fresh|coal and water|fresh water|923|ton|TN|-|tanks*|derived|bot item 3|206,800 gallons in 7 tanks|206,800 gallons at 10 lb. Certified 3 April at Belfast; topped up or drawn down since, unknown.
galley-coal|coal and water|coal for the galleys|25|ton|TN|-|d-kitchen-coal*|estimated|maker||The coal room is 15.5 m2.
`;
// The single lines of ware and linen, hearing pp. 40-41, count and what: added up into
// the lines above and kept as their parts. Linen: pieces to a bundle after the colon.
export const parts = {
  'ware-china': '4500 breakfast cups, 3000 tea cups, 1500 coffee cups, 3000 beef tea cups, 1000 cream jugs, 2500 breakfast plates, 2000 dessert plates, 4500 soup plates, 1200 pie dishes, 3000 beef tea dishes, 5500 ice cream plates, 12000 dinner plates, 1200 coffee pots, 1200 tea pots, 4500 breakfast saucers, 3000 tea saucers, 1500 coffee saucers, 1500 souffle dishes, 1200 pudding dishes, 400 sugar basins, 400 fruit dishes, 400 butter dishes, 400 vegetable dishes, 400 entree dishes, 400 meat dishes',
  'ware-glass': '8000 cut tumblers, 2500 water bottles, 1500 crystal dishes, 300 celery glasses, 500 flower vases, 2000 wine glasses, 1500 champagne glasses, 1500 cocktail glasses, 1200 liqueur glasses, 300 claret jugs, 2000 salt shakers, 500 salad bowls, 1000 finger bowls',
  'ware-cutlery': '8000 dinner forks, 1500 fruit forks, 1500 fish forks, 1000 oyster forks, 400 butter knives, 400 sugar tongs, 1500 fruit knives, 1500 fish knives, 8000 table and dessert knives, 300 nut crackers, 400 toast racks, 5000 dinner spoons, 3000 dessert spoons, 2000 egg spoons, 6000 tea spoons, 1500 salt spoons, 1500 mustard spoons, 100 grape scissors, 400 asparagus tongs',
  linen: '15000:25 single sheets, 3000:18 double sheets, 15000:100 pillow slips, 7500:30 bath towels, 25000:80 fine towels, 8000:80 lavatory towels, 3500:30 roller towels, 6500:80 pantry towels, 6000:20 tablecloths, 2000:100 glass cloths, 45000:200 table napkins, 3500:80 cooks\' cloths, 4000:60 aprons, 40000:100 miscellaneous',
  bedding: '7500:10 blankets, 800:10 eiderdown quilts, 3000:12 counterpanes, 3600:12 bed covers',
};

// What a line may say of its count, best first. "Recorded for this voyage" is a paper or
// a witness about Titanic in April 1912, even where only a copy was read; "listed, source
// doubtful" is the list of food, ware and linen, a forecast for Olympic's round trip.
export const STATUS = ['recorded for this voyage', 'quoted, not read', 'listed, source doubtful', 'derived', 'estimated'];

// What was changed after the first account of 25 December 2026: nothing is overwritten in silence.
export const changed = [
  {date: '2026-12-25', what: 'status of the count: cargo, coal, people, dogs, lifebelts, lifebuoys', was: 'recorded', now: 'recorded for this voyage', why: 'The lead: one word covered two different things.'},
  {date: '2026-12-25', what: 'status of the count: medical stores, oak beams', was: 'recorded', now: 'estimated', why: 'Both are named for this voyage, but no source gives a quantity.'},
  {date: '2026-12-25', what: 'status of the count: food, drink, ware, linen', was: 'recorded', now: 'listed, source doubtful', why: 'The list is a forecast for Olympic, not a record of Titanic.'},
  {date: '2026-12-25', what: 'status of the count: mail, mail-registered', was: 'recorded', now: 'quoted, not read', why: 'The museum gives the total without naming a document; no paper of 1912 was reached.'},
  {date: '2026-12-25', what: 'the weight of every line', was: 'no status shown beside it', now: 'a status of its own: derived or estimated, only the bunker coal is recorded in tons', why: 'A counted case is not a weighed one.'},
  {date: '2026-12-25', what: 'quarter of beef, carcass of mutton, side of veal or pork: how they take room', was: 'one row, 1.0 m long and .28 high', now: 'upright, 1.0 m high, two tiers on chains', why: 'Counted lying down by mistake. Frozen meat hung in tiers on chains: Highland Rover, 24 August 1911, RMG G10644.'},
  {date: '2026-12-25', what: 'height of a mail sack in the pile', was: '.25 m', now: '.195 m', why: 'At .25 the sacks do not stand in the mail room with its stair and ways free. So the size is fitted to the room, not measured.'},
  {date: '2026-12-25', what: 'rooms of cargo, potatoes, vegetables, flour, mutton', was: 'holds filled to .7 and stores to .6 of their space', now: '.22 to .6, by trial; the rest in No. 3 lower hold, the after orlop, the empties room and the cold cargo rooms', why: 'Set out on the real floors with doors, ways, hatches, pillars and pipes kept clear, more does not stand there. No count was changed.'},
  {date: '2026-12-25', what: 'ice', was: '20 tons, and 4 for the restaurant, in bulk', now: '12 tons and 1.5, in blocks of 1 cwt', why: 'The first guess left no way into the rooms.'},
  {date: '2026-12-25', what: 'wine and spirits: how they are kept', was: '196 closed cases of twelve bottles', now: '60 bins of forty bottles in the racks', why: 'The plan draws six racks for bottles in the two wine rooms and no cases. The bottles are the same 2,350.'},
  {date: '2026-12-25', what: 'mail', was: '3,164 closed sacks', now: '3,152 closed and 12 open in the sorting frame', why: 'Sorting went on at sea. The sum with the registered mail stays 3,364.'},
  {date: '2026-12-25', what: 'stacks of one kind in one room', was: 'all full but the last', now: 'the last but one lower, the last higher by as many', why: 'Goods are taken from the front. No count was changed, nor is any use during the voyage taken off: none is recorded.'},
];

// Figures that were looked at and left out, or could not be had. They stay here.
export const refused = [
  ['cargo-weight-nyt', 'cargo 1,400 tons', 'nyt; hearing p37', 'Not counted: packed and weighed line by line the manifest comes to far less. Tons of 40 cubic feet, as freight was sold, would come nearer. See the sum.'],
  ['cargo-weight-ismay', 'cargo 800 or 900 tons', 'Ismay, US inquiry, day 11', 'Not counted: his own "might have had". Kept as a check.'],
  ['cargo-559', '559 tons of cargo in 11,524 pieces', 'often quoted, no source found', 'Not used. No document for it was found.'],
  ['mummy', 'an Egyptian mummy', 'legend', 'Not on the manifest in either transcription.'],
  ['jewelled-book', 'a jewelled Rubaiyat', 'books of later date', 'Not named on the manifest; it may lie in one of the cases of books. No claim read.'],
  ['gold', 'gold or bullion', 'legend', 'Not on the manifest. The specie room gets the opium, silver and silk.'],
  ['painting', 'a large painting by Blondel', 'claim of Bjornstrom-Steffansson, not read', 'Not counted: the claim itself was not seen.'],
  ['parcels-post', '700 to 800 parcels', 'search text only', 'Not counted: no document seen.'],
  ['poultry-live', 'live cocks and hens', 'claim not read', 'Not counted: no document seen.'],
  ['cardeza', 'Cardeza: 14 trunks, 4 bags, 3 crates', 'claim at the National Archives, seen as a search text', 'Within the estimate for first-class trunks.'],
  ['pianos', 'pianos and furniture of the ship', 'fittings', 'The ship\'s outfit, in her light weight: not stores.'],
];
