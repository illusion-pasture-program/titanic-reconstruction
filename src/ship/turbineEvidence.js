import {meshMap,registerSheet} from '../../alignment/registration.mjs';
import {deckZ,halfBreadth} from './hull.js';
import {bulkhead} from './structures.js';

const median=values=>{
  const a=values.slice().sort((a,b)=>a-b);
  return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2;
};

// Pixel centres on the rectified sources, BEFORE any turbine-specific
// adjustment. Give each level one vote so extra prints don't outweigh it.
// On A the named opening is inset from the casing enclosure on both prints.
// Keep both readings for comparison, without extrapolating through the inset.
const readings=[
  ['E',2641.5,390,560],['D',2622,390,568],
  ['C',2628.5,392,565],['nara-c',2624.5,413,586],
  ['B',2643.5,428,582],['nara-b',2637.5,418,572],
  ['A',2574.5,417,594],['nara-a',2639,374,555],
  ['A',2594,441,576,true],['nara-a',2659,399,534,true],
  ['profile',2630,1656,1736]
];
const L=bulkhead('L').x;
function paper(plan,u,v){
  if(plan.pxPerM!==30||plan.x0!==-12||plan.yTop!==(plan.plane==='profile'?72:16))
    throw Error('Check turbine source calibration on '+plan.file);
  return [plan.x0+u/30,plan.yTop-v/30];
}
export function measureTurbine(plans,base){
  const map=(d,u,v)=>meshMap(base[d],...paper(plans[d],u,v));
  const sources=readings.map(([d,u,a,b,inset])=>{
    const x=median([a,(a+b)/2,b].map(v=>map(d,u,v)[0]));
    return {d,u,a,b,inset,x,level:d.startsWith('nara-')?d.slice(-1).toUpperCase():d};
  });
  const levels=['E','D','C','B','profile'].map(level=>median(sources.filter(s=>s.level===level).map(s=>s.x)));
  const aft=median(levels);
  const [x,z]=map('profile',2280,1900.8);
  const corner=map('orlop',2350,234);
  return {sources,aft,corner,gRise:deckZ('G',x)-z};
}

// Local adjustments to the drawing only. Never move the hull, deck heights,
// original observations, or previously approved engine-room grids. Keep the
// unadjusted readings above available for comparison in the review.
export function registerTurbine(plans,grids,rows){
  const [g,f,e,d]=rows;
  function register(key,trace){
    const base=grids[key],pins=[];
    const project=(x,y)=>meshMap(base,x,y);
    function line(id,axis,u,v,end,target){
      const start=axis?u:v;
      const n=Math.max(1,Math.ceil(Math.abs(end-start)/12));
      for(let j=0;j<=n;j++){
        const k=start+(end-start)*j/n;
        const point=paper(plans[key],axis?k:u,axis?v:k);
        const value=typeof target==='function'?target(...project(...point)):target;
        pins.push({point,id,axis,target:value,weight:1});
      }
    }
    trace(line);
    const grid=registerSheet(plans[key],project,pins);
    if(!grid.minDet)throw Error('Invalid turbine registration on '+key);
    grids[key]=grid;
  }
  register('D',line=>{
    line('D-aft',0,2622,385,573,d.x0);
    line('D-port',1,2622,384.5,2737,d.y1);
    line('D-starboard',1,2622,573.5,2790,d.y0);
    // Keep the two sides of the small return separate from the main box.
    line('D-L',0,2793.4,455,573,L);
  });
  register('E',line=>{
    line('E-aft',0,2641.5,382,566,e.x0);
    line('E-port',1,2642,381.8,2773,e.y1);
    line('E-starboard',1,2642,565.8,2773,e.y0);
  });
  // Compare the same floor strokes on the fixed master calibration.
  register('profile',line=>{
    // The lower of the two nearby strokes continues across the switchboard.
    // Stop there. There is no floor line through the open engine space.
    line('G-floor',1,2205,1900.8,2303,x=>deckZ('G',x));
    line('F-floor',1,2270,1817.5,2328,x=>deckZ('F',x));
    line('E-floor',1,2270,1738.5,2630,x=>deckZ('E',x));
    line('D-floor',1,2270,1655.5,2630,x=>deckZ('D',x));
    line('G-aft',0,2303.5,1819,1964,g.x0);
    line('F-aft',0,2328,1740,1817,f.x0);
    line('upper-aft',0,2630,1655,1738,e.x0);
    line('M',0,2270,1660,1815,bulkhead('M').x);
  });
}

// Sample the outer ink between the original 80 px control stations.
// At this scan scale one source pixel corresponds to about 33 mm.
const port=[71.5,70.5,69,68,67.5,66.5,65.5,64.5,64,63.5,62.5,63];
const starboard=[897.5,897.5,899,901.5,902,903.5,904.5,905.5,906.5,907.5,908.5,909.5];
export function checkHull(plan,grid,geometry){
  const ink=[port,starboard].flatMap((values,i)=>values.map((v,j)=>{
    const [x,y]=meshMap(grid,...paper(plan,2330+40*j,v));
    return Math.abs(y-(i?-1:1)*halfBreadth(x,deckZ('G',x)));
  }));
  const vertices=geometry.flatMap(g=>g.outer.map(([x,y,z])=>
    Math.max(Math.abs(z-deckZ(g.deck,x)),Math.abs(Math.abs(y)-halfBreadth(x,z)))));
  const scan=Math.max(...ink),join=Math.max(...vertices);
  return {scan,join,samples:ink.length,vertices:vertices.length,ok:scan<=1/plan.pxPerM&&join<1e-6};
}
