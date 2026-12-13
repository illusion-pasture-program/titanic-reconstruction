import {deckZ,xFwd} from './hull.js';
import {shellBreadth} from './sidelights.js';
import {LayoutConflict} from './relativeLayout.js';
import {macroReceipt,interpolate} from '../../alignment/profile-datum.mjs';

// Centres of the anchor symbols. The drawings depict the same stowed
// attitude. They are checks, never controls for another profile warp.
export function bowerReadings(){
  return [['profile',11882.6,3095],['profileIII',10523,2019]].map(([id,u,v])=>{
    const t=macroReceipt.calibrated[id];
    return {id,u,v,x:interpolate(t.stations,u),z:(interpolate(t.keel,u)-v)/t.scale};
  });
}

export function groundTackle(gear,ports){
  const upper=gear.items.filter(q=>q.kind==='hawse');
  if(upper.length!==2||upper[0].s===upper[1].s)
    throw new LayoutConflict('B/Chain races','Y','Require opposite hawse pipes');
  // Body width from ~117/1.32 px at NARA scale, checked by ~107/1.33
  // px on Plate III. Mouth aspect and casting are reconstructions.
  const sides=upper.map(p=>{
    const side=p.s,x=p.x+.316,z=deckZ('C',x)-.954;
    const path=p.id+'/bower';
    const crown=[x+.211,side*(shellBreadth(x+.211,z-.619)+.347),z-.619];
    const axis=[p.x,p.y,p.z];
    const rim=(scale=1,depth=0)=>Array.from({length:32},(_,i)=>{
      const u=scale*Math.cos(i*Math.PI/16),v=scale*Math.sin(i*Math.PI/16);
      const a=x+.402*u-.288*v,h=z+.119*u+.661*v;
      return [a,side*(shellBreadth(a,h)+depth),h];
    });
    if(ports.some(q=>q.side===side&&Math.abs(q.z-z)<1.23&&Math.abs(q.x-x)<1.47))
      throw new LayoutConflict(path,'X','Bower eclipses a light');
    if(rim(1.22).some(([a,y,h])=>Math.abs(y)<1.24||xFwd(h)-a<1.55))
      throw new LayoutConflict(path,'Y','Insufficient spread for the casting');
    if(rim(1.16).some(([a,,h])=>h>deckZ('C',a)-.036||h<deckZ('D',a)+.05)||p.z-z<2.67)
      throw new LayoutConflict(path,'Z','No stowage below pipe');
    return {d:'D',x,z,side,rx:.52,rz:.73,kind:'hawse',axis,crown,rim,path};
  });
  const z=deckZ('C',gear.anchor.tail)+.059;
  if(xFwd(z)-gear.anchor.tail<.38)throw new LayoutConflict('Stem pipe','X','Well at stem');
  return {sides,stem:{z,x:xFwd(z),r:.492},checks:bowerReadings()};
}
