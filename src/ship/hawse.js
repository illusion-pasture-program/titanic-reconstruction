import {SHIP} from './shipDef.js';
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
  // Vertical wire lead, st0061 at (329,211), st0188 head-on and
  // Stuart around (4665,2082). Estimate from the nearby white band.
  const z=deckZ('C',gear.anchor.tail)-.826;
  if(xFwd(z)-gear.anchor.tail<.38)throw new LayoutConflict('Stem pipe','X','Well at stem');
  return {sides,stem:{z,x:xFwd(z),w:.374,h:.949},checks:bowerReadings()};
}

// St0405, off the starboard bow at Queenstown. The last enlarged link,
// U-shaped fitting and straight dark length above the water are read as
// the shackle and shank with the flukes still submerged. A photographic
// state only. The amount paid out and shank length are estimates.
export function hangingBower(p,draft=SHIP.draft){
  const {x,z,side}=p;
  const y=side*(shellBreadth(x,z)+.228);
  const top=[x,y,z+.13],crown=[x,y,draft-1.28],pin=[x,y,draft+2.23];
  const end=[x,y,pin[2]+.403];
  if(top[2]-end[2]<1.3)throw new LayoutConflict(p.path+'/hanging','Z','No free cable');
  for(let h=crown[2];h<=z-.826;h+=.15)
    if(Math.abs(y)-shellBreadth(x,h)<.173)throw new LayoutConflict(p.path+'/hanging','Y','Cable fouls shell');
  return {top,end,pin,crown};
}
