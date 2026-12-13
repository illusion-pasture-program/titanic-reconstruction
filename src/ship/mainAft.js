import {box,centre,side} from './accommodation.js';
import {shellBox,clearJamb,fullSpan} from './shellRooms.js';
import {passenger} from './passenger.js';
import {design} from './endFurniture.js';
import {LayoutConflict} from './relativeLayout.js';

const source='Shipbuilder 1911 · Plate IV';
const cot={kind:'cot',inset:.053,fractions:[.5,0,1]};
const fit=n=>[...Array(n>>1).fill(cot),'wash'];

export function mainAft(p,s,through){
  const {t,space,bunk,wet}=s;
  const [P,O,N,M]=['P','O','N','M'].map(k=>p.frame.station(k));
  const a=p.hole('No. 6 hatch'),b=p.hole('No. 5 hatch'),c=p.hole('aftSecond');
  const e=p.hole('No. 4 port'),f=p.hole('No. 4 starboard'),stair=p.hole('aft-ef');
  const width=x=>p.deck.strips.find(q=>q.a<=x&&x<=q.b).width(x);
  const j=(x,sign=0)=>clearJamb(p,x,'aft row',sign);
  const W=(k,sign=0)=>j(t(k).a,sign);
  const type=(rank,sign)=>passenger(p,sign,rank,source);
  const short=(k,n)=>({contents:fit(n),note:'Capacity from the compartment numeral. Short six-foot double cots assumed where a full berth will not fit. '+k});
  const lab=n=>'aft row '+n;
  const row=(rank,sign,num,x0,x1,v,face,counts,splits=[],door=[])=>{
    const q=type(rank,sign);
    for(const [i,n] of counts.entries()){
      const id='e-'+rank+(sign===1?'p':'s')+(num+i);
      const u=i?splits[i-1]:v,l=splits[i];
      const opt=short('No historical cabin number implied.',n);
      if(l){
        const delta=n===2?(l-u)/2-.39:0;
        const at=door[i]??centre(u,l)+delta;
        q.cabin(id,n,lab(num+i),x0,x1,u,l,face,sign*at,opt);
      }else{
        const edge=Math.min(width(x0),width(x1));
        const g=shellBox(p,sign,x0,x1,u);
        const r=q.room(id,n,lab(num+i),g.shape,{...g.opt,...opt,layout:box(x0,x1,u,edge,sign)});
        const at=door[i]??(n===2?u+.397:n===6?u+1.124:centre(u,edge));
        p.door(r,face,sign*at,.696,true);
      }
    }
  };
  // No through-opening on P. Keep the store and the four aftermost
  // printed rooms separate from the passenger corridor.
  const peak=W('peak-port-aft'),cross=W('peak-port-fore');
  const g=fullSpan(p,p.deck.strips[0].a+.14,peak);
  space('store-peak',g,null,null,['shelves'],'after store',{name:'After store',note:'Access unresolved.'});
  for(const sign of [-1,1]){
    const third=type(3,sign),key='e-peak-'+side(sign)+'-';
    for(const [k,u,v,h] of [['aft',peak,cross,.67],['fore',cross,P,1.611]]){
      const r=shellBox(p,sign,u,v,h);
      const room=third.room(key+k,4,'after peak · '+k,r.shape,{...r.opt,...short('The opening to the peak is unresolved.',4)});
      p.door(room,side(-sign),centre(u,v),.711);
    }
    if(sign>0)through('O',sign*3.445,.814);
    through('N',sign*3.79,.884);
  }
  const l=j(P+.63),m=j(l+1.949),n=j(m+1.961);
  const u=j(n+.802),v=j(u+1.967),w=j(v+1.95);
  const z=j(w+.805),r=j(z+2.075),h=j(r+1.961),end=j(h+.795);
  const base=4.067;
  space('third-store',shellBox(p,1,l,m,2.765),'fore',3.274,['shelves'],'third-class store',{name:'Third-class store'});
  row(3,1,1,m,n,base,'fore',[2]);
  row(3,1,2,u,v,base,'aft',[4]);
  row(3,1,3,v,w,base,'fore',[6]);
  row(3,1,4,z,r,base,'aft',[2,4],[5.672]);
  row(3,1,6,r,h,base,'fore',[4,4],[6.38]);
  row(3,1,8,end,O,base,'aft',[2,2,4],[5.65,7.227]);
  row(3,-1,1,l,m,3.903,'aft',[2]);
  row(3,-1,2,m,n,base,'fore',[4]);
  row(3,-1,3,u,v,3.812,'aft',[6]);
  row(3,-1,4,v,w,base,'fore',[2,4],[5.763]);
  row(3,-1,6,z,r,base,'aft',[2,4],[6.122]);
  row(3,-1,8,r,h,base,'fore',[2,2,4],[5.697,7.24]);
  row(3,-1,11,end,O,base,'aft',[2,2,6],[5.476,6.884]);
  space('3mid-pantry',box(z,a.a,0,a.hi),'aft',1.603,['pantry','cabinet'],'third-class pantry',{name:'Third-class pantry'});
  type(3,-1).cabin('e-3m1',4,'abaft No. 6',z,a.a,0,a.hi,'aft',null,short('',4));
  for(const sign of [1,-1])type(3,sign).cabin('e-3m'+(sign===1?2:3),4,'forward of No. 6',
    a.b,O,0,a.hi,side(sign),centre(a.b,O),short('',4));

  // Seven banks of fixed-size rooms with four transverse aisles
  // between O and N. The E–F stair takes the inner part of two rows.
  const gap=.701,span=(N-O-4*gap)/7;
  if(span<1.938)throw new LayoutConflict('E/O-N/second','X','Seven six-foot tiers and aisles no longer fit');
  const band=(i,gaps)=>O+i*span+gaps*gap;
  const g1=band(1,0),g3=j(band(2,1),1),g2=g3-span,g4=g3+span,g5=band(3,2);
  const g6=band(4,2),g7=band(4,3),g8=band(5,3),g9=band(6,3),g10=band(6,4);
  const V=4.23,U=4.525,cut=stair.hi+.075;
  row(2,1,1,O,g1,V,'fore',[2,2,4],[6.056,7.713]);
  row(2,1,4,g2,g3,V,'aft',[4,2,4],[6.34,7.963]);
  row(2,1,7,g3,g4,V,'fore',[4,4,4],[6.365,8.53]);
  row(2,1,10,g5,g6,U,'aft',[2,2,2,4],[6.124,7.726,9.298]);
  row(2,1,14,g7,g8,cut,'aft',[2,2,4],[7.987,9.42]);
  row(2,1,17,g8,g9,cut,'fore',[2,2,4],[7.987,9.42]);
  row(2,1,20,g10,N,U,'aft',[2,2,2,4],[6.291,7.881,9.632]);
  for(const key of ['e-3s3','e-3s13']){
    const q=p.ids.get(key),place=design(q,'Six berths in three two-high pairs');
    place('cot',q.w-.982,q.h-.38,2);
    if(key==='e-3s3'){
      place('cot',q.w-.38,q.h-1.673,1);
      place('cot',q.w-.982,q.h-2.969,0);
    }else{
      place('cot',q.w-.982,q.h-1.851,0);
      place('cot',q.w-.982,q.h-2.878,0);
    }
  }
  return {O,N,c,e,f,short,type,j,W,lab};
}
