import {accessDefinition,compileAccess,macroFrame,LayoutConflict} from './relativeLayout.js';
import {swingDoor} from './swingDoor.js';

const mid=(a,b)=>(a+b)/2;
// Derive size from local spans. The inner wall on the orlop has its
// own surveyed offset from O. The G opening is an independent check.
export function accessSurvey(report){
  const xy=(k,i,j=1)=>report.data[k][i].points[j].xyz;
  const a=xy('aftFace',1)[0],b=xy('foreFace',1)[0];
  const half=(xy('swing',0)[1]-xy('swing',1)[1])/2;
  const gauge=a-mid(xy('walls',0)[0],xy('walls',1)[0]);
  const left=mid(xy('jambs',0,0)[0],xy('jambs',1,0)[0]);
  const right=mid(xy('jambs',0,3)[0],xy('jambs',1,3)[0]);
  const v={...report.access,gauge,door:right-left,shift:mid(left,right)-mid(a,b)};
  return accessDefinition({a,b,lo:-half,hi:half},v,{station:id=>report.levels[id]});
}

export function accessPreview(report,degrees=32,frame=macroFrame()){
  const room=compileAccess(accessSurvey(report),frame);
  const {a,b,lo,hi,left,right,z,top,height,gauge}=room;
  if(a-gauge<frame.station('O')||b+gauge>frame.station('N'))
    throw new LayoutConflict('O-N/h5/access','X','Outer enclosure crosses a bulkhead');
  if(2*(right-left)>hi-lo)throw new LayoutConflict('O-N/h5/access','Y','Opposed swings overlap');
  const doors=[hi,lo].map((y,i)=>swingDoor({path:'O-N/h5/access/'+(i?'starboard':'port'),
    start:[a,y],end:[b,y],offset:left-a,width:right-left,hinge:'end',side:i?1:-1,z,height,ceiling:top},degrees));
  // Shared plan and 3D wall extents. Leave the opening below each header.
  const walls=[[a-gauge,a,lo,hi,z,top],[b,b+gauge,lo,hi,z,top]];
  for(const [u,v] of [[hi,hi+gauge],[lo-gauge,lo]]){
    walls.push([a-gauge,left,u,v,z,top],[right,b+gauge,u,v,z,top],[left,right,u,v,z+height,top]);
  }
  return {...room,doors,walls};
}