import {shellBreadth} from '../ship/sidelights.js';

// Shared section heights above the sole (negative values below the deckhead).
export const trimBands=[[.082,.145,.054],[.774,.041,.054],[-.091,.071,.065]];

export function liningBreadth(x,z){
  const w=shellBreadth(x,z);
  return w-Math.min(.097,w*.79);
}

// A miter is a plane through the corner, one depth along each wall.
// The caller evaluates the joint independently at every profile vertex,
// including on a flaring shell where the top and foot differ in breadth.
export function trimRun(b,key,at,depth,tall,shade=1){
  const h=tall/2;
  const section=i=>[[.002,-h],[depth,-h],[depth,h],[.002,h]].map(([u,z])=>at(i,u,z));
  const a=section(0),c=section(1);
  const axis=c[0].map((x,i)=>x-a[0][i]);
  b.loft(key,a,c,shade,axis);
  b.face(key,a.slice().reverse(),shade);
  b.face(key,c,shade);
}
