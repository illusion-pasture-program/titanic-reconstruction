import {LayoutConflict} from './relativeLayout.js';

// Strip coordinates in perimeter order, starting at the aft starboard
// corner. On E the three rail ends are open, with a last tread behind them.
const frames=[
  ['F',[[6416,304],[6498,304],[6498,252],[6416,252],[6416,279],[6498,279]]],
  ['E',[[6413,306.5],[6493,306.5],[6493,251.5],[6413,251.5],[6413,281.5],[6493,281.5]]]
];
const casings=[
  ['nara-boat',[[2637,567],[2804.5,568],[2804.5,431],[2756,431],[2756,382],[2635.5,382]]],
  ['boat',[[2585,577],[2750,577.5],[2749.5,440],[2701,440],[2701,390.5],[2584.5,391]]]
];

// Compare edge midpoints on the normal axis. Keep both registrations
// and the source coordinates. These observations never drive a local fit.
function compare(read,source,model,edges){
  return source.map(([sheet,raw])=>{
    const points=raw.map(p=>read([sheet,...p]));
    const errors=edges.map(([label,i,j,axis])=>{
      const value=key=>(points[i][key][axis]+points[j][key][axis])/2;
      const target=model[i][axis];
      if(target!==model[j][axis])throw new LayoutConflict('Escape study / '+sheet+' / '+label,'XY','Expected a square model edge');
      return {label,axis,target,delta:value('p')-target,prior:value('prior')-target};
    });
    return {sheet,points,errors};
  });
}
export function escapeFits(cases,ship,read,comparisons){
  const stair=cases.find(c=>c.id==='E-D');
  const [start,last]=stair.band,[lo,mid,hi]=stair.ys;
  // Station relative to D. Mean of the F frame end and E rail tips,
  // rounded to cm. The end of the ramp stays at the last E riser.
  const tip=stair.x+4.62;
  if(!(start<last&&last<tip&&lo<mid&&mid<hi))
    throw new LayoutConflict('Escape study / Port bank','XY','Rail frame does not contain the rise');
  const frame=[[start,lo],[tip,lo],[tip,hi],[start,hi],[start,mid],[tip,mid],[last,lo],[last,hi]];
  const bank=compare(read,frames,frame,[
    ['Aft',0,3,0],['Rail tips',1,2,0],['Port rail',2,3,1],['Divider',4,5,1],['Inner rail',0,1,1]
  ]);
  const tread=stair.marks[3];
  bank[1].errors.push({label:'Last tread',axis:0,target:last,delta:tread.p[0]-last,prior:tread.prior[0]-last});
  // Withheld long strokes beside the court. A transverse translation
  // that superimposes the stair symbols must also explain these lines.
  const nearby=[['G',6453,395.5],['F',6455,391.5],['E',6449,384.5]].map(read);
  const turbine=cases.find(c=>c.id==='Turbine');
  const rim=turbine.rings.find(c=>c.deck==='boat').p;
  const tower=compare(read,casings,rim,[
    ['Aft',0,5,0],['Forward',1,2,0],['Pocket aft',3,4,0],['Pocket base',2,3,1],['Port',4,5,1],['Starboard',0,1,1]
  ]);
  const bore=ship.cuts.find(c=>c.name==='steer engineer stair port'&&c.deck==='boat');
  const profile=[read(['profile',2796,1250]),read(['profile',2796,1450])];
  const checks=comparisons.filter(c=>c.sheet.startsWith('nara-')&&c.d!=='boat')
    .map(c=>({deck:c.d,delta:c.errors[1]}));
  return {
    'E-D':{model:frame,readings:bank,overhang:tip-stair.upper,nearby},
    Turbine:{model:rim,readings:tower,profile,checks,profileGap:profile[0].p[0]-rim[1][0],
      clearance:bore.a-rim[3][0],intrusions:tower.map(t=>t.points[3].p[0]-bore.a)}
  };
}
