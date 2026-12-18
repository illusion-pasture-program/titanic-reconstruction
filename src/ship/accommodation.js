import evidence from '../../data/evidence/room-readings.json' with {type:'json'};
import {currentFrame} from '../../alignment/published-electric.mjs';
import {region,bounds,rectangle} from './paperRegions.js';
import {LayoutConflict} from './relativeLayout.js';
import {partitions,sideOf,edges} from './partitions.js';
import {levels} from './envelope.js';

export const sides=[-1,1];
export const centre=(a,b)=>(a+b)/2;
export const side=s=>s>0?'port':'starboard';
export const pair=(a,b,s=1)=>[Math.min(s*a,s*b),Math.max(s*a,s*b)];
export const box=(a,b,u,v,s=1)=>({a,b,lo:pair(u,v,s)[0],hi:pair(u,v,s)[1]});
export const opposite=s=>({port:'starboard',starboard:'port',fore:'aft',aft:'fore'})[s];
export function median(values){
  const q=[...values].sort((a,b)=>a-b);
  return (q[(q.length-1)>>1]+q[q.length>>1])/2;
}
export function survey(m,d,frame=currentFrame,extra=[]){
  return evidence.traces.concat(extra).filter(t=>t.d===d).map(t=>region(m,t,frame));
}
export function accommodation(m,d,frame,extra){
  const top=levels[levels.indexOf(d)+1],deck=m.ship.floors.find(q=>q.d===d);
  const marks=survey(m,d,frame,extra),byId=new Map(marks.map(t=>[t.id,t]));
  const plan=partitions(d);
  const conflicts=[],comparisons=[],reserved=[];
  function trace(id){
    const t=byId.get(id);
    if(!t)throw Error('Missing observation '+id);
    return t;
  }
  function reserve(id,reason){
    reserved.push({observation:trace(id),reason});
  }
  function space(id,name,purpose,shape,opt={}){
    const observation=byId.get(id);
    const room=plan.space(id,name,purpose,shape,{top,observation,source:observation?.source??'NARA 5722336',
      status:observation?'Plan interpretation':'Inferred',...opt});
    if(observation){
      // Extents expose datum shifts. They are not a claim that the traced
      // edges are everywhere rectangular, nor a fit to the same marks.
      const old=observation.readings;
      const extent=k=>old.every(q=>q[k])?bounds(old.map(q=>q[k])):null;
      const delta=q=>q?['a','b','lo','hi'].map(k=>room[k]-q[k]):null;
      const shifts=delta(observation);
      comparisons.push({id,axis:shifts,raw:delta(extent('raw')),local:delta(extent('local')),
        max:Math.max(...shifts.map(Math.abs))});
    }
    return room;
  }
  function hole(name){
    const q=deck.holes.find(t=>t.name===name);
    if(!q)throw new LayoutConflict(d+'/'+name,'XY','No deck opening');
    return q;
  }
  // A casing can project over a ledge in the floor. Size adjoining
  // accommodation to the actual vertical panels above this deck.
  function enclosure(name){
    const q=hole(name);
    const span=m.ship.spans.find(t=>t.from===d&&t.name===name);
    const limits=span?.walls?.flat(1);
    return limits?.length?{...q,...bounds(limits),span}:q;
  }
  const opening=(r,axis,k,at,width,opt={})=>plan.opening(r,axis,k,at,width,'door',opt);
  const door=(r,side,at,width=.8,symbol=false,opt={})=>plan.cut(r,side,at,width,'door',
    {status:symbol?'symbol':'inferred',...opt});
  const glass=(r,side,at,width=.72,opt={})=>plan.cut(r,side,at,width,'window',opt);
  const loading=(r,axis,k,at,width,opt)=>plan.opening(r,axis,k,at,width,'loading',opt);
  const shade=(r,axis,k,at,width=.72,opt={})=>plan.opening(r,axis,k,at,width,'window',opt);
  function finish(){
    const out=plan.finish();
    for(const r of out.rooms){
      const supporting=m.net.cells.filter(c=>c.d===d&&c.x[0]<r.b&&c.x[1]>r.a);
      r.bays=supporting.map(c=>c.id);
      if(!r.bays.length)throw new LayoutConflict(d+'/'+r.id,'X','Outside deck');
    }
    const used=new Set([...out.rooms.map(q=>q.id),...reserved.map(q=>q.observation.id)]);
    const missing=marks.filter(t=>!used.has(t.id));
    return {...out,marks,comparisons,conflicts,reserved,missing,jambs,replacesHouse:true};
  }
  const jambs=[];
  return {...plan,jambs,space,trace,hole,enclosure,door,glass,shade,loading,opening,finish,reserve,marks,conflicts,deck,m,d,top,frame};
}

// Standard equipment requests retain their physical sizes across all decks.
// Bed count follows the chosen reading. It does not assign an occupant.
export function stateroom(b,id,shape,berths=1,opt={}){
  const r=b.trace(id);
  const sleeping=berths>=3?['bed','bunk']:berths===2?['bed','bed']:['bed'];
  return b.space(id,r.name,'first-class stateroom',shape,{
    skin:'cream',berths,finish:'carpet',contents:[...sleeping,'wash','wardrobe',berths===1?'desk':'cabinet'],
    ...opt
  });
}
export const hotelDoor=(p,r,face,offset,span=.78,observed=true)=>{
  const [axis,k,a,b]=sideOf(r,face);
  const at=offset==null?(a+b)/2:offset>=0?a+offset:b+offset;
  return p.door(r,face,at,span,observed);
};
export function cabinet(p,id,title,purpose,shape,contents,face,opt={}){
  const r=p.space(id,title,purpose,shape,{contents,...opt});
  if(face)hotelDoor(p,r,face,null,.62,false);
  return r;
}
export const signed=(ring,s)=>ring.map(([x,y])=>[x,y*s]);
export function testRun(d,key,a,b,min){
  if(!(b-a>=min))throw new LayoutConflict(d+'/'+key,'X','Less than '+min+' m between walls');
}
