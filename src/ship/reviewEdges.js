import legacyPins from '../../data/evidence/engine-note-positions.json' with {type:'json'};
import {mapping} from '../../alignment/network.mjs';
import {registerSheet,meshMap} from '../../alignment/registration.mjs';
import {invert} from '../planWarp.js';
import {deckZ,halfBreadth} from './hull.js';
import {buildBay} from './deckBay.js';

// Review 01, rectified D–G plates at 30 px/m. Outermost continuous stroke,
// sampled port then starboard. The gap to the next stroke is not a thickness.
// Center of the line in each 25 px strip, sampled every 80 px, x 1920–4320.
// Follow the same pair through neighboring spaces, ignoring marginal lettering.
// These are paper observations. L and K limit the 3D cut, never the registration.
const envelope={
  D:[
    [69.5,67.5,66,64.5,62.5,60.5,59.5,58.5,57,56,54.5,53.5,52,51.5,50.5,49.5,49.5,49,48.5,49.5,49.5,50,50.5,50.5,51,51,51.5,51.5,51.5,52,52],
    [896,899,900.5,902,904,905,905.5,907,908.5,910,911,911.5,912,911.5,911,911.5,912,912.5,912.5,911.5,910.5,909.5,908.5,908.5,909,909,909,909,909,909.5,908.5]
  ],
  E:[
    [75.5,72,69,66.5,64.5,62.5,60.5,59,57.5,56,54.5,53.5,52.5,51.5,51.5,50.5,50.5,50.5,50,49.5,49.5,49,49.5,50.5,51,51.5,51.5,51.5,52,51.5,52.5],
    [876.5,879.5,883.5,886,889,890.5,891.5,893,894,895,896,896,895.5,896,896,896,896,895.5,896,896,896,896,897,897,897,896,895.5,895.5,894,894,894]
  ],
  F:[
    [81,77,73.5,71,69,67,66,65.5,65,64,63,62.5,61.5,62.5,62,61.5,62,62,62.5,62,62,61.5,61,61.5,63,63.5,64,63,63,64,65],
    [885,889,893,897,899.5,902.5,904,906.5,908.5,910.5,912,912,914.5,914.5,914,915,915.5,916.5,917,917,917.5,917,917,917,916.5,916.5,916,915,914,913,912.5]
  ],
  G:[
    [96,90,84,79,75.5,72,69.5,67.5,65.5,64,62.5,62.5,63.5,62.5,62.5,63,62,62,62,62,62.5,62.5,63,63,63,63,63,62.5,62.5,62,61.5],
    [873,880,885.5,889,893,896.5,899,901.5,904.5,906.5,908.5,909,910,909.5,910,910,911,911.5,911.5,912.5,912.5,913,913.5,913.5,913.5,913.5,913.5,913.5,913.5,913.5,914]
  ]
};
function edgeTarget(base,point,d,sign){
  const [x,y]=meshMap(base,...point);
  // Use ship x for the hull curve. Blend back to the original sheet outside
  // the 52 m review window with zero slope at each end of the transition.
  const t=Math.max(0,Math.min(1,(point[0]-52)/13,(132-point[0])/13));
  return y+t*t*(3-2*t)*(sign*breadth(d,x)-y);
}
// Two runs interrupted by the stair. Include the two original feedback pins.
const wallD=[
  [[2790,85],[2790,180],[2790.17,301.25],[2790,370]],
  [[2793.3,455],[2793.4,530],[2793.45,611.23],[2793.5,657]]
];

export const rawPoint=(grid,point)=>invert({map:(x,y)=>meshMap(grid,x,y)},...point);
export const breadth=(d,x)=>halfBreadth(x,deckZ(d,x));

function registerEdges(bay,p,r,edits,base){
  const {deck:d,ends:[L,K]}=r;
  if(p.pxPerM!==30||p.x0!==-12||p.yTop!==16)throw Error('Recheck the source plate calibration for '+d);
  const pins=[...bay.pins[d]];
  // Interpolate within each run so the paper cannot bow between samples.
  function trace(points,id,axis,goal){
    points.forEach(([x,y],i)=>{
      const [a,b]=points[i-1]??[x,y];
      const n=Math.max(1,Math.ceil(Math.hypot(x-a,y-b)/30));
      for(let j=1;j<=n;j++){
        const point=[p.x0+(a+(x-a)*j/n)/p.pxPerM,p.yTop-(b+(y-b)*j/n)/p.pxPerM];
        if(axis===1)point[1]+=edits[id]??0;
        pins.push({id,axis,point,target:goal(point),weight:1});
      }
    });
  }
  envelope[d].forEach((ys,i)=>trace(ys.map((y,j)=>[1920+80*j,y]),i?'starboard':'port',1,
    point=>edgeTarget(base,point,d,i?-1:1)));
  if(d==='D')for(const run of wallD)trace(run,'D-L',0,()=>L);
  const adjusted=pins.map(pin=>{
    const {axis,target}=pin;
    if(axis!==0)return pin;
    const key=target===L?'L':target===K?'K':null;
    if(!edits[key])return pin;
    const point=[...pin.point];
    point[axis]+=edits[key];
    return {...pin,point};
  });
  return registerSheet(p,mapping(p,bay.fit.fields[d]),adjusted);
}

// A review draft is relative to one revision. The original ink observations,
// shared wall stations and hull curves stay intact, including during undo.
export function reviewEdges(bay,plans){
  const original={...bay.fit.reconciliation};
  const base=Object.fromEntries(bay.rows.map(r=>[r.deck,{...r}]));
  function apply(r,edits={},register=true){
    const d=r.deck,b=base[d];
    const y1=edits.width??b.y1,x0=d==='D'?(edits.aft??b.x0):b.x0;
    const next={...b,y1,y0:-y1,x0,area:(b.x1-x0)*2*y1};
    const geometry=buildBay(bay.rows.map(row=>row===r?next:row),bay.spec.shoulder);
    if(register)bay.fit.reconciliation[d]=registerEdges(bay,plans[d],b,edits,original[d]);
    next.gap=bay.fit.reconciliation[d].residuals[r.mark];
    Object.assign(r,next);
    bay.geometry=geometry;
  }
  function project(note){
    if(note.view!=='plan'||!note.point)return note;
    const {deck:d,point}=note;
    // Legacy notes were pinned on the original registered plate.
    const raw=note.raw??legacyPins[[d,...point.slice(0,2)].join(',')]??rawPoint(original[d],point);
    const [x,y]=meshMap(bay.fit.reconciliation[d],...raw);
    return {...note,point:[x,y,deckZ(d,x)]};
  }
  return {apply,project};
}
