import {macroReceipt,interpolate} from '../../alignment/profile-datum.mjs';
import {SHIP} from './shipDef.js';
import {X_STERN,xAft} from './hull.js';
import {readings} from './sternReadings.js';

export const stages=[
  {id:'edge',label:'Top lip',sheets:['profileIII','profile'],
    question:'On Plate III, does the top lip stick out past the upright below it?',
    hint:'Look just under the railing on the left. Follow the short upright up to the corner. NARA shows the same area for context.',
    yes:'Yes, it projects',no:'They end together'},
  {id:'post',label:'Rudder post',sheets:['profileIII','profile'],
    question:'Which guide follows the straight post on Plate III?',
    hint:'Look at the solid upright beside the rudder, just left of the dashed line. Compare the guides above and below the gap.',
    yes:'Teal follows it',no:'Orange follows it'},
  {id:'bend',label:'Stern bend',sheets:['profileIII','profile'],
    question:'Which guide comes closer to the bend in both views?',
    hint:'Follow the sloping underside to the corner at the arrow. Both guides show the same hull placed with different rulers.',
    yes:'Teal is closer',no:'Orange is closer'},
  {id:'shoulder',label:'Upper blade',sheets:['profileIII','book'],
    question:'Which curve follows the narrow top of the rudder in both views?',
    hint:'Start at the arrow and follow the black edge up toward the post. The right panel plots measured points from Davies-Garner, p. 41.',
    yes:'Teal is closer',no:'Orange is closer'},
  {id:'blade',label:'Lower blade',sheets:['profileIII','book'],
    question:'Which curve follows the lower edge of the rudder in both views?',
    hint:'Trace the black outer edge as it curves down and to the right. On Plate III the edge is dashed below the waterline.',
    yes:'Teal is closer',no:'Orange is closer'}
];

function lineThrough(points){
  const mean=i=>points.reduce((s,p)=>s+p[i],0)/points.length;
  const u=mean(0),v=mean(1);
  const slope=points.reduce((s,p)=>s+(p[0]-u)*(p[1]-v),0)/points.reduce((s,p)=>s+(p[1]-v)**2,0);
  return y=>u+slope*(y-v);
}

// A local measuring ruler for the stern only. This never replaces either
// master grid. The three pitches start at P, clear of the disputed AP span.
export function ruler(d,r=readings[d]){
  if(d==='book'){
    const pitch=(r.scaleBar[1]-r.scaleBar[0])/10,post=lineThrough(r.front);
    return {pitch,post,read:([u,v])=>[(u-post(v))/pitch,SHIP.draft+(r.waterline-v)/pitch],
      pixel:([x,z])=>{const v=r.waterline+(SHIP.draft-z)*pitch;return [post(v)+x*pitch,v];}};
  }
  const {stations,keel,scale}=macroReceipt.calibrated[d];
  const ticks=['P','O','N','M'].map(id=>stations.find(p=>p[2]==='bulkhead '+id));
  const pitches=ticks.slice(1).map(([u,x],i)=>(u-ticks[i][0])/(x-ticks[i][1]));
  const pitch=pitches.slice().sort((a,b)=>a-b)[1],post=lineThrough(r.post);
  const inverse=stations.map(([u,x])=>[x,u]);
  function read([u,v],local=true){
    return [local?(u-post(v))/pitch:interpolate(stations,u),(interpolate(keel,u)-v)/scale];
  }
  function pixel([x,z],local=true){
    let u=interpolate(inverse,x);
    // The keel is a function of native u, so solve both axes together.
    if(local)for(let k=0;k<5;k++)u=post(interpolate(keel,u)-z*scale)+pitch*x;
    return [u,interpolate(keel,u)-z*scale];
  }
  return {post,pitch,pitches,read,pixel,livePitch:(stations[1][0]-stations[0][0])/(stations[1][1]-stations[0][1])};
}

export const current=SHIP.appendages.rudder.outline;
// Preserve the live mounting edge, vertical limits and thickness. Only
// the trailing outline changes. NARA alone supplies its shape.
export function proposedBlade(){
  const rule=ruler('profile'),top=current[0][1],bottom=current.at(-1)[1];
  const knots=readings.profile.blade.map(p=>rule.read(p)).reverse().map(([x,z])=>[z,x]);
  return [current[0],[interpolate(knots,top),top],
    ...knots.filter(([z])=>z>bottom&&z<top).reverse().map(([z,x])=>[x,z]),
    [interpolate(knots,bottom),bottom],current.at(-1)];
}
export const trial=proposedBlade();
export function bladeX(outline,z){
  if(z>outline[0][1]||z<outline.at(-1)[1])return null;
  return interpolate(outline.slice(1,-1).reverse().map(([x,z])=>[z,x]),z);
}
export function bladeCheck(d,shift=0,part="blade"){
  const rule=ruler(d);
  return readings[d][part].map(p=>{
    const [x,z]=rule.read(p);
    return {p,x:x+shift,z,live:x+shift-bladeX(current,z),trial:x+shift-bladeX(trial,z)};
  });
}
export function sternCheck(d,tip){
  const r=readings[d],rule=ruler(d);
  function gaps(p,where){
    return [false,true].map(local=>{const [x,z]=rule.read(p,local);return x-where(z);});
  }
  return {tip:gaps(tip,()=>X_STERN),face:gaps(r.face,()=>X_STERN),upper:gaps(r.upper,()=>0),bend:gaps(r.bend,xAft)};
}
