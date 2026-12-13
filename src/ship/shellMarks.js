import {SHIP} from './shipDef.js';
import {deckZ,X_STERN,xFwd} from './hull.js';
import {fit} from './rudderFit.js';
import {LayoutConflict} from './relativeLayout.js';

const ft=.3048,inch=.0254;
export const paint={name:18*inch,registry:12*inch,digit:6*inch,disc:12*inch,bar:inch,freeboard:ft};
// The native photograph provides horizontal ratios only. Read the local
// scale from neighbouring identified portholes. Do not treat it as a
// station ruler elsewhere on this perspective view.
export function bowStation(ports,u){
  const points=ports.filter(t=>t.side===-1&&t.d==='C'&&t.photoU>=3450).sort((a,b)=>a.photoU-b.photoU);
  const i=points.findIndex(t=>t.photoU>u);
  if(i===0||points.length<2)throw new LayoutConflict('Forecastle name','X','No photographic anchors');
  const j=i<0?points.length-1:i,a=points[j-1],b=points[j];
  if(b.x<=a.x||u>b.photoU+151)throw new LayoutConflict('Forecastle name','X','Outside the short forward run');
  return a.x+(b.x-a.x)*(u-a.photoU)/(b.photoU-a.photoU);
}
export function shellMarks(ports){
  const left=bowStation(ports,3837),right=bowStation(ports,4044);
  if(!(right-left>4&&right-left<5.2))throw new LayoutConflict('Forecastle name','X','Check photograph spacing');
  const bow=(left+right)/2,centre=SHIP.lengthBP*.5;
  return {bow,left,right,centre,draft:SHIP.draft,post:fit.post,
    bowName:{text:'TITANIC',h:paint.name,w:right-left,base:x=>deckZ('C',x)-.043},
    sternName:{text:'TITANIC',h:paint.name,w:4.38,z:deckZ('C',X_STERN)+.144},
    registry:{text:'LIVERPOOL',h:paint.registry,w:3.582,z:deckZ('C',X_STERN)-.34},
    freeboards:['C','D','E','F'].map(d=>({d,x:centre,z:deckZ(d,centre)})),
    bowScale:Array.from({length:30},(_,i)=>({number:i+13,x:xFwd((i+13)*ft)-.357,z:(i+13)*ft})),
    aftScale:Array.from({length:24},(_,i)=>({number:i+17,x:(fit.post.x+fit.post.end)/2,z:(i+17)*ft}))};
}
