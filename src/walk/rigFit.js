// Measurements of the dressed GLBs after normalising to the passenger frame.
// Millimetres from Hips. Magnitudes of front/back at waist and chest,
// half breadth, shoulder crown height & fore/aft centre, sole to ankle.
// Leave room for cloth at the seams. Recheck these when replacing a mesh.
const cuts = {
  crew_officer:   [170,160,133,131,166,507,-22,123],
  crew_deck:      [159,149,164,159,169,543,-44,141],
  crew_stoker:    [139,130,153,167,165,491,-55,129],
  crew_steward:   [139,114,173,184,165,510,-53,124],
  m_1st_overcoat: [180,168,140,140,170,536,-22,133],
  m_2nd_coat:     [144,141,151,163,166,549,-53,124],
  m_3rd_jacket:   [155,143,169,165,167,531,-42,139],
  m_elder:        [211,195,180,180,184,527,-25,124],
  f_1st_coat:     [148,154, 90, 97,138,449,-18,119],
  f_2nd_coat:     [125,118,129,145,145,475,-49,130],
  f_3rd_shawl:    [168,174,171,170,155,439,-49,130],
  c_boy:          [186,170,113,114,149,466,  8,142],
  c_girl:         [152,132,146,176,150,482,-54,139],
};

export const rigFit = Object.fromEntries(Object.entries(cuts).map(([id,mm])=>{
  const [front,chest,back,blades,width,crown,centre,sole]=mm.map(v=>v*.001);
  return [id,{front,chest,back,blades,width,crown,centre,sole}];
}));
