import {side,box} from './accommodation.js';
import {shellBox,toShell} from './shellRooms.js';

// Use the number actually printed inside the compartment. Local bay and
// row numbers identify the drawing marks, never passenger ticket numbers.
export function passenger(p,s,rank,source){
  const second=rank===2;
  const prefix=second?'Second':'Third';
  const purpose=prefix.toLowerCase()+'-class stateroom';
  const title=prefix+' class · '+side(s)+' · ';
  const room=(id,n,label,shape,opt={})=>{
    const pause=second?['wash','cabinet']:['wash'];
    const contents=[...Array.from({length:n>>1},()=>({kind:second?'bunk':'steerage',inset:.083})),
      ...(n%2?['berth']:[]),...pause];
    return p.space(id,title+label,purpose,shape,{source,skin:'cream',finish:second?'lino':'cork',
      berths:n,short:n+' berths',contents,note:'Berth count from plan. Row and bay names are locators. Bed positions and sizes inferred.',...opt});
  };
  const cabin=(id,n,label,a,b,lo,hi,face,mid,opt={})=>{
    const r=room(id,n,label,box(a,b,lo,hi,s),opt);
    p.door(r,face,mid??(face==='fore'||face==='aft'?r.y:r.x),.71,true);
    return r;
  };
  const outside=(id,n,label,a,b,h,face,mid,opt={})=>{
    const t=shellBox(p,s,a,b,h);
    const end=Math.min(...t.shape.slice(2).map(q=>Math.abs(q[1])));
    const r=room(id,n,label,t.shape,{...t.opt,layout:box(a,b,h,end,s),...opt});
    p.door(r,face,mid,.71,true);
    return r;
  };
  // Tandem pair. Each cabin reaches the side of the ship, although
  // one has only a short neck carrying the window. Both doors open
  // to the same transverse corridor.
  function tandem(a,b,c,base,split,face,outer,inner){
    const aft=face==='aft';
    const l=toShell(p,s,aft?[[b,split],[a,split],[a,base],[c,base]]:
      [[a,base],[c,base],[c,split],[b,split]]);
    const layout=box(a,c,base,split,s);
    const r=room(inner.id,inner.n,inner.label,l.shape,{...l.opt,layout,...inner.opt});
    p.door(r,face,s*(base+.645),.715,true);
    const q=outside(outer.id,outer.n,outer.label,aft?a:b,aft?b:c,split,face,s*(split+(outer.n===4?1.35:.703)),outer.opt);
    return [r,q];
  }
  return {room,cabin,outside,tandem};
}
