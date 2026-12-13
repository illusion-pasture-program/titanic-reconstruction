// Each frame is in native pixels of the full-resolution plate, bow right.
export const checks=[
  {id:'casing',title:'Engine casing',
    question:'Which line follows the long wall on G deck?',
    hint:'Start at the tear on the left. Follow the black wall to the right through the gap in each guide.',
    yes:'Teal follows the wall',no:'Keep the orange line',
    detail:'The saved corner sits 41 pixels below the continuous stroke. The trial uses the intact runs on both sides of the engine opening, then centres the opening on the ship. Two other sections test each side. Bulkheads L and K stay fixed. The narrow strip behind L remains the turbine platform.',
    panels:[['G','Published · G deck',3770,2030,490,'old'],['G','Trial · G deck',3770,2030,490,'new']]},
  {id:'landing',title:'Second class',
    question:'Which edge of the short stair on D lines up with bulkhead M?',
    hint:'Trace the wall above and below the small flight. Does it continue along the right edge of the steps?',
    yes:'The right edge',no:'The left edge',
    detail:'The earlier tie puts M on the left of this small flight. The two intact wall runs above and below it put M on the right. The left line still marks the main landing. Accepting this reading separates those two edges and leaves the landing depth to be checked.',
    panels:[['D','D deck · saved landing edge',3194,3538,567,'old'],['D','D deck · wall through the gap',3194,3538,567,'new']]},
  {id:'grand',title:'Forward Grand',
    question:'Is the narrow flight on F drawn farther aft than on E?',
    hint:'Compare the left edge of the dashed steps on E with the left edge of the solid steps on F. Teal marks the same model station. Aft is left.',
    yes:'F is drawn farther left',no:'They line up',
    detail:'The transverse flight sits beside the lifts on E. Both edges on F sit nearly a metre aft of their model positions. The flight widths agree closely. A difference in the drawings is enough to flag this connection for a separate fit. It does not justify bending F or moving the entire staircase.',
    panels:[['E','E deck · dashed steps',6867,4799,420,'ink.grand.E.1'],['F','F deck · solid steps',6733,1036,420,'ink.grand.F.0']]},
  {id:'forward',title:'Forward third class',
    question:'Are both stair symbols aft of their model positions?',
    hint:'Find the two rows of steps on F and the single row on G. Is each midpoint left of the teal model line?',
    yes:'Both centres are left',no:'One or both disagree',
    detail:'The F and G symbols have different widths. They independently repeat the shift toward No. 2 hatch. Its aft edge and the next bulkhead provide a check on the station scale. Keep the discrepancy on the lower flights while we check the landings. The upper pair stays separate.',
    panels:[['F','F deck · two lanes',9056,1225,405,'ink.forward-third.F.0'],['G','G deck · one lane',9044,2506,405,'ink.forward-third.G.0']]}
];
export const crops={G:[3390,1720,1320,650],D:[2690,2910,1040,1240],E:[6310,4360,1110,900],
  F:[6190,480,1090,1080],Fbow:[8520,740,980,940],Gbow:[8490,2020,980,890]};
export const cropKey=([d,,x])=>x>8500?d+'bow':d;
