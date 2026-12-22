import {SHIP} from '../ship/shipDef.js';
import {collisionTime,structuralFailure} from '../ship/sinkingTimeline.js';

import {bergAt,extinction,speed} from '../ship/manoeuvre.js';
export {heading as approachHeading} from '../ship/manoeuvre.js';

// Before the helm order the track is straight.
const distant=bergAt(-60);
export const firstIce=-60+(distant.x-Math.sqrt(extinction**2-distant.z**2-SHIP.draft**2))/speed;
export const departure=firstIce-90;
// The intact walk keeps its own clock. Never seek the flood simulation
// fourteen hours outside its pre-impact interval.
export const morningHour=9.5;
export const morning=morningHour*3600-collisionTime;
export const rates=[.25,1,5,15,30,60,120];

// Eye and aim in ship axes, metres from AP, centreline and keel.
const track=[
  [0,332,-137,16,158,0,20],
  [23,324,-91,14,185,0,21],
  [46,301,-53,19,210,-4,23],
  [62,266,-38,34,213,-8,25],
  [78,200,-10,40,256,-6,25],
  [90,200,-5,39,352,-5,24],
  // Hold a bow reference through the warning. Let the berg move in
  // the frame as the ship turns, then look down into the forewell.
  [-39-departure,199,-4,38,352,-4,24],
  [-18-departure,199,-5,37,337,-7,23],
  [-9-departure,199,-6,36,311,-14,19],
  [-4-departure,199,-7,36,262,-18,20],
  [-departure,199,-7,36,231,-17,22],
  [3-departure,199,-7,36,215,-14,22],
  [6-departure,200,-10,37,212,-20,21],
  [12-departure,207,-20,40,181,-41,18],
  [20-departure,213,-32,41,116,-46,17],
  [178,216,-53,31,111,-25,15],
  [212,243,-161,32,148,-3,18],
  [268,248,-218,25,155,0,18],
  // Hold the entire hull against the horizon as the trim changes.
  [1800,171,-240,23,141,0,18],
  [3900,78,-239,32,125,0,18],
  [6500,-1,-202,30,103,0,17],
  [8100,98,-244,17,126,0,16],
  [structuralFailure-departure,195,-227,13,133,0,16]
];
export function openingView(time,aspect){
  const t=Math.max(0,time-departure);
  const i=Math.max(0,track.findLastIndex(p=>p[0]<=t));
  const a=track[i],b=track[i+1]??a;
  const u=a===b?0:(t-a[0])/(b[0]-a[0]);
  const before=track[i-1]??a,after=track[i+2]??b;
  const coords=a.map((v,j)=>{
    const m=(b[j]-before[j])*(b[0]-a[0])/(b[0]-before[0]||1);
    const n=(after[j]-v)*(b[0]-a[0])/(after[0]-a[0]||1);
    return v+(b[j]-v)*u*u*(3-2*u)+u*(1-u)*((1-u)*m-u*n);
  });
  const eye=coords.slice(1,4),target=coords.slice(4);
  const fit=Math.max(1,1.63/aspect);
  const widen=t<46?(1-t/46)**2:Math.min(1,Math.max(0,(t-162)/54))**2;
  if(widen)for(let j=0;j<2;j++)eye[j]+=(eye[j]-target[j])*(fit-1)*widen;
  return {eye,target};
}
