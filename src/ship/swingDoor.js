import {LayoutConflict} from './relativeLayout.js';

// Jamb positions are measured along the host wall. The sign is the
// opening side relative to its left normal, independent of hinge hand.
export function swingDoor({path,start,end,offset,width,hinge,side,z,height,ceiling},degrees){
  const dx=end[0]-start[0],dy=end[1]-start[1],length=Math.hypot(dx,dy);
  if(!(Number.isFinite(length)&&offset>=0&&width>0&&offset+width<=length+1e-7))
    throw new LayoutConflict(path,Math.abs(dx)>=Math.abs(dy)?'X':'Y','Opening outside wall');
  if(!(height>0&&Number.isFinite(z+height)&&z+height<=ceiling))
    throw new LayoutConflict(path,'Z','Opening outside storey');
  if(!['start','end'].includes(hinge)||![1,-1].includes(side)||!(degrees>=0&&degrees<=90))
    throw new LayoutConflict(path,'swing','Check hinge, opening side and angle');
  const along=[dx/length,dy/length],normal=[-along[1]*side,along[0]*side];
  const jambs=[offset,offset+width].map(d=>start.map((v,i)=>v+d*along[i]));
  const pivot=jambs[hinge==='end'?1:0],sign=hinge==='end'?-1:1;
  const tip=t=>pivot.map((v,i)=>v+width*(sign*Math.cos(t)*along[i]+Math.sin(t)*normal[i]));
  const arc=Array.from({length:25},(_,i)=>tip(Math.PI*i/48));
  const endPoint=tip(Math.PI*degrees/180);
  const leaf=[[...pivot,z],[...endPoint,z],[...endPoint,z+height],[...pivot,z+height]];
  return {path,jambs,pivot,endPoint,leaf,arc,width,height,side,hinge};
}