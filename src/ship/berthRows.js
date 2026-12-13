import {box,centre} from './accommodation.js';
import {LayoutConflict} from './relativeLayout.js';
import {shellBox,toShell,clearJamb} from './shellRooms.js';
import {paperPoint,bounds} from './paperRegions.js';

// A number in a small compartment normally indicates capacity. Retain
// the work-list identifier independently from both that number and class.
export function berthRows(p,sheet,code,locator){
  const index=n=>typeof n==='string'?n:code(n),t=n=>p.trace(index(n));
  const j=(x,s=0)=>clearJamb(p,x,'berth row',s);
  const axis=(n,k='a',s=0)=>j(t(n)[k],s);
  const width=x=>p.deck.strips.find(q=>q.a<=x&&x<=q.b).width(x);
  const stair=name=>bounds(p.m.report.climbs.find(t=>t.from===p.d&&t.name===name)
    .flights.flatMap(t=>t.treads.flatMap(v=>v.polygon)));
  const depth=g=>Math.min(...g.shape.slice(2).map(t=>Math.abs(t[1])));
  const clear=(a,x,b)=>Math.max(a,Math.min(x,b));
  const compare=[];
  const doorById=new Map();
  for(const o of sheet.doors){
    if(o.a&&!doorById.has(o.a))doorById.set(o.a,o);
    if(o.b&&!doorById.has(o.b))doorById.set(o.b,o);
  }
  function door(r,face,at,span=.693,symbol,options={}){
    const o=doorById.get(r.id);
    const mark=o?.point??r.observation?.door;
    const read=mark&&paperPoint(p.m,p.d,mark);
    const xRun=face==='port'||face==='starboard';
    const l=xRun?r.a:r.lo,h=xRun?r.b:r.hi;
    let pos=at??read?.axis[xRun?0:1]??centre(l,h);
    const half=span/2+.062;
    if(h-l<2*half-.001)throw new LayoutConflict(r.id,xRun?'X':'Y','Not enough room for jambs');
    pos=clear(l+half,pos,h-half);
    const q=p.door(r,face,pos,span,symbol??o?.symbol,options);
    if(read){
      const actual=xRun?[pos,q.k]:[q.k,pos];
      const err=v=>v&&Math.hypot(actual[0]-v[0],actual[1]-v[1]);
      compare.push({id:r.id,read,actual,axis:err(read.axis),raw:err(read.raw),local:err(read.local)});
    }
    return q;
  }
  function body(n,g,face,at,opt={}){
    const trace=t(n),cap=opt.berths??trace.places;
    if(!cap)throw new LayoutConflict(trace.id,'XY','No berth count');
    const second=trace.purpose==='second_class_cabin';
    const label=second?'Second':'Third',rank=label.toLowerCase()+'-class';
    const compact={kind:'cot',inset:.054,fractions:[.5,0,1,.25,.75]};
    const contents=[...Array(cap>>1).fill(compact),...cap%2?['berth']:[],'wash',...second?['cabinet']:[]];
    const r=p.space(trace.id,label+' class · '+locator(n),rank+' stateroom',g.shape??g,
      {short:cap+' berths',skin:'cream',finish:second?'lino':'cork',berths:cap,contents,
        note:'Capacity read from the room numeral. The row reference is a location on the plan. Bed arrangement inferred.',
        ...g.opt,...opt});
    if(face)door(r,face,at,opt.width??.686,opt.symbol);
    return r;
  }
  // One transverse row may have an arbitrary number of rooms. The last
  // bay ends on the shell unless the caller gives a final inner limit.
  function row(s,a,b,v,face,indices,cuts=[],overrides={}){
    let l=v;
    return indices.map((n,i)=>{
      const u=cuts[i];
      const opt=overrides[n]??{};
      const g=u?box(a,b,l,u,s):shellBox(p,s,a,b,l);
      const h=u??depth(g);
      if(h-l<.45)throw new LayoutConflict(t(n).id,'Y','No usable floor at the narrow end');
      const layout=u?null:box(a,b,l,h,s);
      const f=opt.face??face;
      const pos=opt.at!=null?opt.at:['aft','fore'].includes(f)?
        s*(l+(t(n).places===2?.432:t(n).places===6?1.138:(h-l)/2)):undefined;
      const r=body(n,g,f,pos,{layout,...opt});
      l=h;
      return r;
    });
  }
  function tandem(s,a,b,v,h,face,i,k){
    const aft=face==='aft';
    const mid=j(aft?b-.84:a+.84,s);
    const g=toShell(p,s,aft?[[mid,h],[a,h],[a,v],[b,v]]:[[a,v],[b,v],[b,h],[mid,h]]);
    const one=body(i,g,face,s*centre(v,h),{layout:box(a,b,v,h,s)});
    const l=aft?a:mid,u=aft?mid:b,q=shellBox(p,s,l,u,h);
    const y=depth(q);
    const two=body(k,q,face,s*(t(k).places===2?h+.457:centre(h,y)),{layout:box(l,u,h,y,s)});
    return [one,two];
  }
  return {row,body,t,axis,j,door,width,stair,compare,tandem};
}
