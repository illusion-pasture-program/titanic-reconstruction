// Full-sheet pixels, never crop-relative. A plan row is aft, forward,
// port edge, starboard edge. Profile rows are independent deck witnesses.
export const profiles=['profile','profileIII'];
export const level=d=>d.replace(/^nara-(.)$/,(_,s)=>s.toUpperCase());
export const titles={B:'B deck',C:'C deck',D:'D deck',E:'E deck',F:'F deck',G:'G deck',orlop:'Orlop',lowerOrlop:'Lower orlop',tankTop:'Tank top',
  'nara-b':'NARA · B','nara-c':'NARA · C',profile:'NARA · Profile',profileIII:'1911 · Profile'};
const middle=['C','D','E','F','G'];
const check=(id,label,sheet,question,group=id)=>({id,label,sheet,question,group});
const hatch=(i,d,question)=>check('h'+i,'No. '+i,d,question);
const cargo='The marked plan rectangles set the clear envelopes. The NARA plan edges are independent checks. The profile distinguishes continuous sides from separate deck openings. Short upstands, wall gauge and enclosed spans are interpretations. Covers, winches and cargo gear are excluded.';
const stair='Plates IV and V show the stair symbols. NARA C supplies a second view of the top. The profile gives the slope and approximate run. Plan symbols can be shorter, so only their longitudinal centres and side edges constrain the paper. The model shows bank widths and uphill directions. Dividers, riser counts and the precise end of each flight are provisional. No rooms or doors are inferred.';
const stairs=(fore)=>[
  check('upper','Entrance','nara-c',fore?'Do both banks descend from C to D, with the port route ending there?':'Does a 16 ft stair with four lanes fit inside the wider C deck opening?','bank'),
  check('middle','Middle decks','E',fore?'Does just the starboard bank continue down through E to F?':'Should the broad bank carry through D and E, then narrow at F?','bank'),
  check('lower','Lowest rise','G',fore?'Does the last rise sit on the inboard side of the starboard bank?':'Is the narrow G flight centred despite the offset symbol on F?','foot'),
  check('climb','Ascent','profile','Do the four flights climb '+(fore?'aft (left)':'forward (right)')+' as shown in the elevation?','steps')
];
export const reviews={
  'forward-hatches':{
    number:'09',title:'Forward cargo hatches',region:'f',kind:'cargo',
    sheets:['B',...middle,'orlop','lowerOrlop','nara-b','nara-c','profile'],
    path:[hatch(1,'B','Does No. 1 continue from the forecastle through both orlops with an open hold below D?'),
      hatch(2,'C','Does the wide opening sit against C bulkhead and continue down to the orlop as separate rims?'),
      hatch(3,'orlop','Is the bunker hatch aft of C enclosed only below E, with a separate rim above?')],
    scope:cargo+' No. 2 uses the forward side of the orlop step at C. A few centimetres of disagreement at the bulkhead remain in the original marks.',
    boxes:{h1:{'nara-b':[11010,11159,8020,8192],'nara-c':[11004,11153,9597,9788]},h2:{'nara-c':[10310,10520,9561,9814]},h3:{'nara-c':[10048,10201,9561,9814]}},
    heights:{h1:[11000,2967,3084,3212,3322,3429,3521,3626,3725],h2:[10546,3092,3220,3330,3439,3530,3665],h3:[10047,3104,3238,3349,3453,3554,3652]},
    // One flag per interval below the named top.
    sides:{h1:[1,1,0,0,0,0,0],h2:[0,0,0,0,0],h3:[0,0,1,1,1]}
  },
  'aft-hatches':{
    number:'10',title:'After cargo hatches',region:'a',kind:'cargo',
    sheets:[...middle,'orlop','nara-c','profile'],
    path:[hatch(5,'C','Does No. 5 share its forward wall with the stair and end its trunk at F?'),
      hatch(6,'profile','Does No. 6 also open out at F, with a separate G rim?'),
      check('over','Below G','orlop','Keep the orlop intact below both hatches, with a two-door cargo enclosure under No. 5?','bottom')],
    scope:cargo+' Plate V says “No. 5 Hatch (over)” and dashes No. 6. The flat appears unbroken in profile. The two orlop heights are comparisons only. The paired ink lines do not establish an absolute height. The double outline and two door swings under No. 5 suggest access to refrigerated cargo on both sides. Wall build-up and door height are estimates. The proposal leaves the orlop floor intact.',
    boxes:{h5:{'nara-c':[2855,3005,9517,9747]},h6:{'nara-c':[2510,2629,9515,9744]}},
    heights:{h5:[2833,3102,3226,3342,3457,3557],h6:[2474,3095,3218,3334,3446,3548]},
    orlopChecks:{h5:[2833,3674],h6:[2558,3678]},
    sides:{h5:[1,1,1,0,0],h6:[1,1,1,0,0]}
  },
  'wing-hatches':{
    number:'11',title:'No. 4 wing hatches',region:'a',kind:'wings',
    sheets:['B',...middle,'orlop','nara-b','nara-c','profile'],
    path:[check('pair','Pair','nara-b','Do the two small openings belong at equal offsets, just forward of bulkhead N?','wing'),
      check('span','Through decks','E','Do the same two trunks serve C through G, clear of the shell?','sides'),
      check('foot','Lower limit','orlop','End the pair at G? The dashed outlines in the stores below could show the hatches overhead.','bottom')],
    scope:'Plate IV, Plate V and both NARA plans show the pair. The default uses the N station and rounded common offsets from both sides. Rounded corners, a possible opening into the stores and individual doorways are unresolved. The profile is a projection of the wings onto a different cutting plane. It supplies no independent wall measurements.',
    boxes:{
      B:[[2479,2576,652,728],[2485,2582,1314,1393]],C:[[2456,2562,1947,2032],[2467,2572,2612,2708]],
      D:[[2459,2568,3177,3250],[2469,2576,3832,3908]],E:[[2331,2446,4484,4550],[2342,2455,5120,5200]],
      F:[[2174,2277,675,755],[2180,2284,1338,1417]],G:[[2182,2284,1987,2060],[2187,2291,2632,2706]],
      'nara-b':[[3392,3488,7682,7764],[3390,3485,8383,8464]],'nara-c':[[3375,3483,9246,9335],[3375,3483,9947,10053]]
    }
  },
  'forward-third':{
    number:'12',title:'Forward third-class stairs',region:'f',kind:'stairs',sheets:[...middle,'nara-c','profile'],
    path:stairs(true),scope:stair+' D has a port symbol, but E has accommodation in that position. G shows a narrower starboard flight. The centre stair and the short companionways farther aft are separate features.',
    boxes:{C:[[9284,9372,2009,2106],[9282,9372,2467,2558]],D:[[9266,9380,3219,3308],[9270,9386,3656,3750]],
      E:[[9102,9197,4987,5060]],F:[[8968,9074,1176,1274]],G:[[8958,9064,2482,2529]],
      'nara-c':[[10608,10698,9396,9500],[10606,10702,9875,9976]]},
    slopes:[[10588,3092,10732,3217],[10596,3223,10740,3327],[10596,3333,10740,3435],[10596,3437,10732,3531]]
  },
  'aft-third':{
    number:'13',title:'After third-class stairs',region:'a',kind:'stairs',sheets:[...middle,'nara-c','profile'],
    path:stairs(false),scope:stair+' Four D arrows on NARA C identify the descent. The project’s transcription of the British report gives a 16 ft stair. The default places 4.88 m of treads inside the wider plan outline. F has a reduced, offset symbol. Only its centre X is tied. The smaller G symbol supplies the width of the lowest rise, also shown at its upper end on F.',
    boxes:{C:[[1351,1452,2225,2437]],D:[[1311,1439,3440,3652]],E:[[1199,1318,4745,4952]],F:[[1048,1135,1033,1115]],G:[[1072,1172,2315,2364]],'nara-c':[[2215,2320,9517,9741]]},
    slopes:[[2309,3090,2162,3213],[2305,3218,2165,3326],[2318,3334,2175,3430],[2310,3444,2166,3537]]
  },
  'stern-tunnels':{
    number:'14',title:'Stern tunnel divisions',region:'a',kind:'tunnels',sheets:['tankTop','orlop','profile','profileIII'],
    path:[check('fan','Partitions','tankTop','Do the angled partitions bound the narrow centre tunnel and the two wing spaces?','fan'),
      check('end','Aft end','tankTop','Does the centre space close at the short cross line forward of P?','fan'),
      check('step','Flat at O','profile','Keep the sloping watertight flat aft and the higher orlop forward of O?','fan')],
    scope:'Plate V labels three tunnel spaces. Solid oblique lines define the inner boundaries. The dashed contours are not treated as shaft axes. Both profiles show the step at O. Existing bulkheads define the stations. Only the new closure constrains the paper. The paired partitions at O and N are checked against the existing centreline. The two roof traces test the inferred heights independently. The forward flat stays level in the model. Its 6.80 m height is provisional. The short vertical at the aft end falls about 1.25 m forward of P in both scans. Its identity is unresolved and its X position is excluded. The tank top, shell and flats use the existing ship sections. The divisions are inferred to reach the flat. No shaft centre, bearing, watertight door or bulkhead penetration is asserted.',
    // Station, upper and lower ink edges, and centre dashes on Plate V.
    divisions:[[1036,4932,4982,4958],[1469,4892,5024,4956],[2099,4809,5091,4946]],
    // The short cross line starts the drawn slope about 1.25 m forward
    // of P on both plates. It is a height witness, never a station pin.
    slopeStart:1.25,
    // Follow the lower ink edge below the insulation, not the inner floor.
    // Interior witnesses are measured on each plate independently. The
    // short dashes on Plate III have different spacing from NARA.
    flats:{profile:[[2054,3642],[2709,3688],[2709,3672],[3381,3679.5]],profileIII:[[1317,2597],[1926,2641],[1926,2612],[2550,2621]]},
    traces:{
      profile:[
        [[2102,3646.5],[2150,3650.5],[2198,3653.5],[2246,3657.5],[2294,3660.5],[2342,3663.5],[2390,3667],[2438,3670],[2486,3673],[2534,3676.5],[2582,3680.5],[2628,3682.5],[2678,3686]],
        [[2757,3673],[2805,3673.5],[2853,3674.5],[2901,3675.5],[2949,3675.5],[2997,3676.5],[3045,3677],[3093,3677],[3141,3678],[3189,3678.5],[3237,3678.5],[3285,3679],[3333,3680]]
      ],
      profileIII:[
        [[1381,2602],[1429,2605],[1493,2610],[1557,2614],[1621,2619.5],[1653,2621.5],[1701,2624.5],[1765,2629.5],[1829,2633.5],[1861,2636]],
        [[1990,2614],[2022,2613.5],[2070,2615],[2134,2616],[2182,2616],[2230,2617],[2278,2617.5],[2342,2618],[2374,2618.5],[2438,2619.5],[2502,2620.5]]
      ]
    }
  }
};
export const ids=Object.keys(reviews);
export const windowsFor=r=>r.sheets.map(d=>r.region+'-'+d);
