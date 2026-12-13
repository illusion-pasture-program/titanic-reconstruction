import {project} from '../../alignment/deck-fit.mjs';
import {macroReceipt} from '../../alignment/profile-datum.mjs';
import {SHIP} from './shipDef.js';
import {LayoutConflict} from './relativeLayout.js';

const surveyed=macroReceipt.calibrated.profileIII.stations.map(([,x,k])=>({
  x,id:k==='aft perpendicular'?'AP':k==='forward perpendicular'?'FP':k.split(' ')[1]
}));
export function bounds(points){
  const xs=points.map(v=>v[0]),ys=points.map(v=>v[1]);
  const a=Math.min(...xs),b=Math.max(...xs),lo=Math.min(...ys),hi=Math.max(...ys);
  return {a,b,lo,hi,x:(a+b)/2,y:(lo+hi)/2,w:b-a,h:hi-lo};
}
export const rectangle=({a,b,lo,hi})=>[[a,lo],[b,lo],[b,hi],[a,hi]];
export const shift=([x,y],dx,dy)=>[x+dx,y+dy];
export function stationPoint(x){
  let i=1;
  while(i<surveyed.length-1&&x>surveyed[i].x)i++;
  const aft=surveyed[i-1],fore=surveyed[i];
  return {aft:aft.id,fore:fore.id,fraction:(x-aft.x)/(fore.x-aft.x)};
}
export function position(ref,frame,path){
  const station=k=>k==='AP'?0:k==='FP'?SHIP.lengthBP:frame.station(k);
  const a=station(ref.aft),b=station(ref.fore);
  if(!(a<b))throw new LayoutConflict(path,'X','Missing or reversed stations '+ref.aft+'–'+ref.fore);
  return a+ref.fraction*(b-a);
}

// Keep native points, the original strip, the local paper fit and the
// accepted macro axis available side by side. Only the last drives design.
// In particular, pushing a wall into place cannot move the scan behind it.
export function paperPoint(model,sheet,point){
  const {plan,fit}=model.report.sheets[sheet];
  const [a,b,c,d,e,f]=plan.toScan,det=a*e-b*d,u=point[0]-c,v=point[1]-f;
  const pixel=[(e*u-b*v)/det,(a*v-d*u)/det];
  const raw=[plan.x0+pixel[0]/plan.pxPerM,plan.yTop-pixel[1]/plan.pxPerM];
  const local=model.s.maps[sheet].world(pixel);
  const axis=project(fit,point);
  return {point,pixel,raw,local,axis};
}

export function region(model,mark,frame){
  const sheet=mark.sheet??'nara-'+mark.d.toLowerCase();
  const readings=mark.points.map(pt=>paperPoint(model,sheet,pt));
  const at=readings.map(q=>q.axis);
  const refs=at.map(([x])=>stationPoint(x));
  const ring=at.map(([x,y],i)=>[position(refs[i],frame,mark.id),y]);
  return {...mark,mark,sheet,refs,readings,ring,...bounds(ring)};
}
