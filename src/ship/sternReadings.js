// All coordinates refer to native plate pixels except the identified book figure.
export const windows={
  profile:{source:'naraProfile',origin:[850,2680],size:[1330,1390]},
  profileIII:{source:'plateIII',origin:[190,1680],size:[1250,1310]}
};

// Lower portions of the straight post only. Reserve its upper part, the
// knuckle and the aft face for checks. Keep the original tip mark separate.
export const readings={
  profile:{
    name:'NARA · Titanic',
    post:[[1561,3450],[1562,3580],[1562.5,3610],[1563,3670],[1564,3770],[1564,3830]],
    upper:[1559.5,3270],face:[1190,2980],bend:[1280.8,3091.6],
    blade:[[1533,3213],[1528.5,3240],[1521.5,3270],[1506,3300],[1481.5,3340],
      [1457.5,3380],[1429.5,3420],[1413.5,3450],[1402,3475],[1390.5,3507],[1385,3520],
      [1374.5,3580],[1372,3610],[1376,3670],[1380,3695],[1386.5,3720],[1396,3745],
      [1407.5,3770],[1418.5,3790],[1439,3820],[1447,3830],[1467.5,3850],[1479.5,3860],
      [1492.5,3870],[1507,3880],[1517.5,3885],[1527.5,3890]]
  },
  profileIII:{
    name:'1911 · Plate III',
    post:[[865,2435],[865.5,2540],[867,2570],[868,2630],[869,2750],[870,2810]],
    upper:[862,2230],face:[514,1970],bend:[600.4,2080.3],
    shoulder:[[835.5,2200],[828,2230],[818.5,2260],[801,2300],[777.5,2340],[750,2380],[730.5,2410],[715,2435]],
    blade:[[681,2558],[685,2630],[696.5,2673],[719,2720],[742.5,2756],[780,2800],[791.5,2810]]
  },
  book:{
    name:"Davies-Garner · p. 41 · data plot",
    // 10 m bar and LWL in Davies-Garner, p. 41. Front edges of hinge blocks used as
    // the tentative station reference. Test a half-boss shift separately.
    scaleBar:[631,1256],waterline:710,front:[[591,542],[594,1252]],
    shoulder:[[548.5,275],[540.5,310],[523.5,360],[495,420],[466,470],[446.5,500],[393.5,580],[368.5,620],[350.5,655]],
    blade:[[303.5,900],[304.5,980],[310,1040],[324.5,1110],[349.5,1170],[385,1220],[424.5,1255],[469.5,1280]]
  }
};
