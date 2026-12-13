import {interpolate} from '../../alignment/profile-datum.mjs';
import {project} from '../../alignment/deck-fit.mjs';
import {titanicB} from '../ship/titanicB.js';

// Invert precisely the broad station/centre/scale fit used for the room
// readings. The background stays in the original strip pixel frame.
// Switching to the local fit changes projection only.
export function axes(model,key,local=false){
  const {fit,plan}=model.report.sheets[key];
  const file=(key.startsWith('nara-')?'/alignment/':'/evidence/plans/')+plan.file;
  const px=plan.pxPerM;
  if(local){
    const map=model.s.maps[key];
    return {file,px,pixel:p=>map.pixel(p),world:p=>map.world(p)};
  }
  const inverse=fit.stations.map(([u,x])=>[x,u]);
  const [a,b,c,d,e,f]=plan.toScan,det=a*e-b*d;
  const toStrip=([u,v])=>[(e*(u-c)-b*(v-f))/det,(a*(v-f)-d*(u-c))/det];
  const pixel=([x,y])=>{
    const dv=-y*fit.scale,u=interpolate(inverse,x)+dv*fit.skew;
    return toStrip([u,interpolate(fit.centre,u)+dv]);
  };
  const world=([u,v])=>project(fit,[a*u+b*v+c,d*u+e*v+f]);
  return {file,px,pixel,world,toStrip};
}
export function furnishedPlan(model,half){
  if(half==='plant'){
    const {axes}=model.houses.tankTop.drive;
    return {file:'/evidence/magazine/pages_full/p0326.jpg',px:181.1,height:5600,
      x:[0,7861].map(u=>axes.plan([u,2880])[0]),caption:'1911 · Plate VIII · Engine plan · Bores and shaft lines in blue',
      pixel:axes.pixel,world:axes.plan};
  }
  if(half==='br12'){
    const {axes}=model.houses.tankTop.plant.vi;
    return {file:'/evidence/plans/plateVI.png',px:158.6,height:5600,
      x:[0,10710].map(u=>axes.plan.read(u)),caption:'1911 · Plate VI · Boiler rooms 1 and 2 · Look on the right half of the sheet',
      pixel:pt=>axes.pixel(pt,false),world:pt=>axes.world(pt,false).slice(0,2)};
  }
  if(half==='fig76'){
    // The caption says C. The two casing cutouts, side windows and
    // forward stair identify the saloon arrangement at D level.
    // Sight from the two transverse screens. Keep the end walls free.
    const start=model.houses.D.halls.a,dx=3*.3048;
    const px=(1274-627)/(12*dx),sy=(1674-32)/(92*.3048);
    const origin=start+13*dx,station=u=>origin+(u-627)/px;
    return {file:'/evidence/magazine/figures/p0264_fig_76.jpg',px,height:1701,
      x:[station(0),station(3000)],caption:'1911 · Fig. 76 · Olympic · Compare table groups across the two screens',
      pixel:([x,y])=>[627+(x-origin)*px,850-y*sy],world:([u,v])=>[station(u),(850-v)/sy]};
  }
  const t=titanicB(model.ship,model.report)[half];
  return {file:'/'+t.file,height:t.height,px:t.sx,pixel:t.pixel,x:t.x,world:([u,v])=>[t.station(u),(t.centre-v)/t.sy]};
}

export function planSources(model,d){
  const key='nara-'+d.toLowerCase();
  return [['Model',''],['1911',d],...model.report.sheets[key]?[['NARA',key]]:[],
    ...d==='tankTop'?[['Plate VI','br12'],['Plate VIII','plant']]:[],
    ...d==='D'?[['Fig. 76','fig76']]:[],...d==='B'?[['1912 · aft','aft'],['1912 · forward','fore']]:[]];
}
export function focusWidth(r,ratio){
  return r?Math.max(9,r.w*1.46,r.h*ratio*1.4):52;
}
