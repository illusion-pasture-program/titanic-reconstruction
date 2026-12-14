// Seconds relative to collision. See docs/flooding.md for the inquiry
// passages and the distinction between witness estimates and interpolation.
import {LayoutConflict} from './relativeLayout.js';

export const dropTime=27.5;
const ramp=(t,start,duration)=>Math.max(0,Math.min(1,(t-start)/duration));
const handTime=45;
const windingTime=75;
export const relief=.6096; // Scott, Q 5557, about two feet
export const reliefTime=1800;
const liftAt={K:1500,J:1575,H:1650,G:1725,L:2100,M:2250,N:2400,O:2550};

export function floodLayout(model,panels){
  const tank=model.houses.tankTop;
  const gates=[];
  for(const {door,a,b,z0,z1} of panels){
    if(!door||door.transit)continue;
    const {ref,d,remote,width,height}=door;
    const vertical=d==='tankTop',id=d+' / '+ref+(remote?' aft':'')+(vertical?'':a[1]<0?' stbd':' port');
    if(Math.abs(a[0]-b[0])>.001||Math.abs(b[1]-a[1]-width)>.001)
      throw new LayoutConflict(id,'XY','Door does not span its opening');
    gates.push({id,ref,d,width,height,vertical,x:a[0],y:(a[1]+b[1])/2,
      sill:Math.max(z0,z1)-height,remote:!!remote,
      // The lower D pair leads into an isolated trunk, never into Hold 3.
      trunk:vertical&&ref==='D'});
  }
  if(gates.filter(t=>t.vertical).length!==12)
    throw new LayoutConflict('Flood / tank top','X','Expected twelve sliding doors');
  const throats=tank.throats.map(t=>{
    const gate=gates.find(g=>g.vertical&&g.ref===t.ref&&g.remote);
    if(!gate||Math.abs(gate.x-t.a)>.001||!(t.a<t.x&&t.x<t.b))
      throw new LayoutConflict('Flood / '+t.ref,'X','Door misses bunker passage');
    return {ref:t.ref,x:t.x,a:gate.x,lo:t.lo,hi:t.hi,top:t.top};
  });
  const {q,run,roof,entry}=tank.fire;
  const end=run[5][0],head=run[5][1];
  const shaft=[
    {a:entry,b:q.D,w:q.h,top:roof},
    {a:q.D,b:q.a,w:q.w,top:roof},
    {a:q.a,b:end,w:Math.abs(head),top:tank.runs[0].head[2]}
  ];
  // A transverse wall can also have shoulders (M). Keep their surveyed
  // vertices instead of extending the doorway's station across the ship.
  const shoulders=panels.filter(p=>p.d==='tankTop'&&p.id==='Bulkhead M');
  return {gates,throats,shaft,shoulders};
}

export function doorTimeline(layout,key){
  return (layout?.gates??[]).map(g=>{
    const history=key==='ship';
    const close=g.vertical?0:!history?0:g.d==='orlop'?0:
      g.d==='F'&&['C','D'].includes(g.ref)?1200:900;
    return {...g,close,duration:g.vertical?dropTime:handTime,
      lift:history&&g.vertical?liftAt[g.ref]:undefined,trip:Infinity};
  });
}

// Fraction of clear aperture. One state for drawing, walking, hydraulic
// exchange, arbitrary seeks and pins. Never mutate it from a render frame.
export function clearFraction(g,t){
  let f=1-ramp(t,g.close,g.duration);
  if(g.lift!=null){
    if(g.ref==='O')f=Math.max(f,relief/g.height*ramp(t,reliefTime,35));
    f+= (1-f)*ramp(t,g.lift,windingTime);
    if(t>=g.trip)f=g.atTrip*(1-ramp(t,g.trip,dropTime));
  }
  return f;
}

export function gateBlocks(g,t,from,to){
  if(from.d!==g.d&&to.d!==g.d)return false;
  const open=clearFraction(g,t);
  if(open===1)return false;
  const a=from.x-g.x,b=to.x-g.x;
  if(a===0&&b!==0)return false; // allow stepping clear after a seek
  if(a*b>0&&(Math.abs(b)>.23||Math.abs(b)>=Math.abs(a)))return false;
  const u=a===b?1:Math.min(1,Math.max(0,a/(a-b)));
  const y=from.y+u*(to.y-from.y)-g.y,z=from.z+u*(to.z-from.z);
  if(z>g.sill+g.height||z+1.78<g.sill)return false;
  if(g.vertical)return Math.abs(y)<g.width/2+.18&&z+1.78>g.sill+open*g.height;
  return Math.abs(y-g.width*open)<g.width/2+.18;
}

// The lower water boundary follows the tank-top passage to its sliding
// plate. At the roof, normal transverse subdivision resumes.
export function wallStation(w,y,z,band=y){
  if(w.throat&&band>w.throat.lo&&band<w.throat.hi&&z<w.throat.top)return w.throat.a;
  if(w.shoulders&&z<w.shoulderTop){
    const s=w.shoulders.find(p=>band>=p.a[1]&&band<=p.b[1]);
    if(s)return s.a[0]+(s.b[0]-s.a[0])*(y-s.a[1])/(s.b[1]-s.a[1]);
  }
  return z>=w.step?w.x:w.lower;
}

export function trunkAt(hull,x,y,z){
  return hull.layout?.shaft.some(s=>x>=s.a&&x<s.b&&Math.abs(y)<s.w&&z<s.top);
}
