import {SHIP} from './shipDef.js';
import {funnels as drawingFunnels} from './structures.js';
import {outerHalfBreadth as drawingBreadth} from './hull.js';

// The drawing and its signed registration remain independently reproducible.
// Shipbuilder June 1911 p.47 and the four photographic projections. The
// dark band is estimated.
export const rimFit={drawingTopZ:SHIP.structures.funnels.topZ,topZ:49.4,blackDepth:5.45};
export function funnels(){
  const {topZ:z1,blackDepth}=rimFit,collar=z1-blackDepth;
  return drawingFunnels().map(q=>({...q,drawingTop:q.z1,z1,collar,band:(collar-q.z0)/(z1-q.z0)}));
}

// Welch H1557, checked against Fig. 17. Flatten only the lower return,
// retaining both the measured jambs and extrema on the NARA profile.
export const aperture={...SHIP.aperture,solePower:4.5};
export function apertureRange(x,ap=aperture){
  const [[a,b],[low,high]]=[ap.x,ap.z];
  const u=Math.abs((2*x-a-b)/(b-a)),mid=(low+high)/2;
  const extent=p=>Math.max(0,1-u**p)**(1/p)*(high-low)/2;
  return [mid-extent(ap.solePower??ap.power),mid+extent(ap.power)];
}
export function inAperture(x,z){
  const [a,b]=aperture.x;
  if(x<=a||x>=b)return false;
  const [lo,hi]=apertureRange(x);
  return z>lo&&z<hi;
}
// Only additional material is cut away from the drawing envelope.
export const outerHalfBreadth=(x,z)=>x<aperture.x[1]&&inAperture(x,z)?0:drawingBreadth(x,z);
