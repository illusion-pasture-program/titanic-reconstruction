import sheet from '../../data/evidence/saloon.json' with {type:'json'};
import {sight} from './bridgePlan.js';
import {sectionCentres,shellBreadth,toElevation} from './sidelights.js';
import {assignLights} from './shellRooms.js';
import {LayoutConflict} from './relativeLayout.js';

// Starboard columns read at y 2349..2295 in Stuart's 5000 px photograph.
// The count of openings above one another uses Plate III and Fig. 14.
// Paired and triple groups meet the screen positions. In the fore run the
// adjacent lights at the narrow returns interrupt a two-frame rhythm.
const count=[0,1,4,5,6,9,10,13,14,15,17,18,20,21,22,25,26,29,30,31,34,35];
const cabins=[0,2,4,6,8,9,11,13,15,17,18,20,22,24,26,27,29,31,33];
export function saloonLights(plan,ports,frame){
  const {first,halls}=plan;
  const keep=[],retired=[],fitted=[],columns=[];
  for(const t of ports)(t.d==='D'&&t.x>=halls.a&&t.x<first.b?retired:keep).push(t);
  function row(marks,indices,a,b,n,offset,paired){
    if(indices.length!==marks.length)throw new LayoutConflict('D/sidelights','X','Changed photograph count');
    for(const [i,j] of indices.entries())columns.push({u:marks[i],x:a+(b-a)*(j+offset)/n,paired});
  }
  row(sheet.dining,count,halls.a,halls.b,38,1.5,true);
  row(sheet.reception,[0,2,4,6,9,11,13,15],halls.b,halls.c,18,1.5,true);
  row(sheet.cabins,cabins,first.a,first.b,35,.5,false);
  const ties=[0,24,48];
  const camera=sight(...ties.map(i=>columns[i].u),...ties.map(i=>columns[i].x));
  for(const [i,{u:photoU,x,paired}] of columns.entries()){
    const station=camera(photoU);
    const comparison={station,control:ties.includes(i),delta:x-station};
    const set=paired?[[16,16,sectionCentres.Dhigh],[19,19,sectionCentres.Dlow]]:[[17,22,2.04]];
    for(const [width,depth,h] of set){
      const w=width*.0254,b=depth*.0254,z=frame.level('D',x)+h;
      const slope=(shellBreadth(x+.08,z)-shellBreadth(x-.08,z))/.16;
      const id='D-photo-'+photoU+'-'+width,path='D/'+id;
      const [u,v]=toElevation([x,z]);
      if(z+b/2+.09>=frame.level('C',x))throw new LayoutConflict(path,'Z','No overhead clearance');
      for(const side of [-1,1])fitted.push({
        id,path,d:'D',x,y:side*shellBreadth(x,z),z,u,v,side,h,b,w,rz:b/2,rx:w/2/Math.hypot(1,slope),
        mirrored:side===1,kind:paired?'round':'oval',photoU,source:sheet.photo,comparison:side<0?comparison:null
      });
    }
  }
  const all=keep.concat(fitted).sort((a,b)=>a.d.localeCompare(b.d)||a.x-b.x||a.side-b.side);
  const cut=assignLights(plan,all);
  for(const q of cut)if(q.light.startsWith('D-photo-'))
    throw new LayoutConflict('D/'+q.path,'X','Partition through '+q.light);
  return {all,retired,fitted,cut};
}
