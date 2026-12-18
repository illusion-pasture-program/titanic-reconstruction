import photo from '../../data/evidence/upper-lights.json' with {type:'json'};
import {sight} from './bridgePlan.js';
import {sectionCentres,shellBreadth,toElevation} from './sidelights.js';
import {currentFrame} from '../../alignment/published-electric.mjs';
import {LayoutConflict} from './relativeLayout.js';
import {centre} from './accommodation.js';
import {assignLights} from './shellRooms.js';

// Two oblongs in the special staterooms (1911, p0284). Ahead of
// the offices the 1912 White Star plan instead shows one per cabin,
// including the inner one, and one at the end of each cross passage.
// Derive the open ends from both jambs. They have lining but no extra
// room polygon, threshold or watertight boundary.
function rowOwners(plan,sign){
  const rooms=plan.rooms.filter(r=>r.upperLights&&r.shellSide===sign)
    .sort((a,b)=>a.shellSpan[0]-b.shellSpan[0]);
  return rooms.flatMap((r,i)=>{
    if(!r.crossPassage)return [r];
    const shellSpan=[rooms[i-1].shellSpan[1],r.shellSpan[0]];
    const id='alley-aft-of-'+r.id;
    const end={id,d:plan.d,top:r.top,rise:null,x:centre(...shellSpan),shellSide:sign,shellSpan,
      upperLights:1,purpose:'open cross passage',skin:'white'};
    plan.alleyEnds.push(end);
    return [end,r];
  });
}
export function upperLights(plan,ports,frame=currentFrame){
  const src=photo.firstClass;
  const retired=[],keep=[];
  for(const t of ports)(t.d==='C'&&t.x>=plan.first.a&&t.x<=plan.first.b?retired:keep).push(t);
  const fitted=[];
  plan.alleyEnds=[];
  for(const sign of [-1,1]){
    const rooms=rowOwners(plan,sign);
    const row=[];
    for(const r of rooms){
      const [a,b]=r.shellSpan,m=centre(a,b),pair=r.upperLights===2;
      const gap=pair?Math.min(6*.3048,b-a-.926):0;
      if(pair&&gap<.73)throw new LayoutConflict('C/'+r.id,'X','Too narrow for two lights');
      for(const x of pair?[m-gap/2,m+gap/2]:[m])row.push({x,owner:r.id});
    }
    if(row.length!==src.length)throw new LayoutConflict('C/'+sign,'X','Unmatched departure photograph');
    const centreAt=(arr,i)=>centre(arr[i],arr[i+1]);
    const ties=[0,32,80]; // surgery, C71, alley + C7. Compare the 38 other pairs.
    const station=sight(...ties.map(i=>centreAt(src,i)),...ties.map(i=>centreAt(row.map(p=>p.x),i)));
    for(const [i,{x,owner}] of row.entries()){
      const u=src[i],small=photo.small.includes(u),w=(small?10.5:17)*.0254,b=small?w:22*.0254;
      const h=sectionCentres.C,z=frame.level('C',x)+h;
      const y=sign*shellBreadth(x,z);
      const slope=(shellBreadth(x+.08,z)-shellBreadth(x-.08,z))/.16;
      const id='C-photo-'+u,path='C/'+owner+'/'+id;
      if(z+b/2+.09>=frame.level('B',x))throw new LayoutConflict(path,'Z','No overhead clearance');
      const [U,V]=toElevation([x,z]);
      fitted.push({id,path,owner,x,y,z,d:'C',h,w,b,rx:w/2/Math.hypot(1,slope),rz:b/2,
        side:sign,mirrored:sign>0,kind:small?'round':'oval',row:'Upper deck',u:U,v:V,
        source:photo.source,photoU:u,uncertain:photo.uncertain.includes(u),
        comparison:sign<0?{station:station(u),delta:x-station(u),control:ties.includes(i-i%2)}:null});
    }
  }
  const all=keep.concat(fitted).sort((a,b)=>a.d.localeCompare(b.d)||a.x-b.x||a.side-b.side);
  const cut=assignLights(plan,all);
  for(const q of cut)if(q.light.startsWith('C-photo-'))
    throw new LayoutConflict('C/'+q.path,'X','Partition through '+q.light);
  return {all,retired,fitted,cut};
}
