// Convert the original NARA pixels with the same approved datum as the master.
import {macroReceipt,interpolate} from '../alignment/profile-datum.mjs';

const {stations,keel,scale}=macroReceipt.calibrated.profile;
const inverse=stations.map(([px,x])=>[x,px]);
export const keelY=px=>interpolate(keel,px);
export const mx=px=>interpolate(stations,px);
export const mz=(px,py)=>(keelY(px)-py)/scale;
export const toPx=(x,z)=>{
  const px=interpolate(inverse,x);
  return [px,keelY(px)-z*scale];
};
export const Z_PX_PER_M=scale;
