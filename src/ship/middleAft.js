import {box,centre,side} from './accommodation.js';
import {fullSpan,shellBox} from './shellRooms.js';
import {design} from './endFurniture.js';

export function middleAft(p,w,through){
  const {body,t,row,axis,j,stair,tandem}=w;
  const [P,O,N,M,L]=['P','O','N','M','L'].map(id=>p.frame.station(id));
  const A=p.hole('No. 6 hatch'),C=p.hole('No. 4 port');
  const third=stair('aft-third'),flight=p.hole('aft-gf');
  const start=axis(1),m=axis(3);
  const store=fullSpan(p,p.deck.strips[0].a+.251,start);
  p.space('f-aft-store','Store · after peak','store',store.shape,{...store.opt,contents:['shelves'],note:'No exit assumed through P.'});
  for(const [s,n,k] of [[1,1,3],[-1,2,17]]){
    row(s,start,m,0,'fore',[n],[],{[n]:{at:s*1.104}});
    row(s,m,P,1.474,'fore',[k],[],{[k]:{face:side(-s),at:P-.471}});
  }
  for(const id of ['centre-door-cell','room-028','room-029'])p.reserve('f-aft-'+id,
    'Small marks around the end division. The proposed doors into P disagree with its recorded continuity. Keep as comparison.');
  const l=axis(4),r=axis(5),end=j(r+1.951),u=j(end+.672),v=j(u+1.974),z=j(v+1.95);
  const outerA=j(z+.811),outerB=j(A.a-.111),outerC=j(outerB+2.111),last=j(outerC+.781);
  row(1,l,r,1.417,'aft',[4]);
  row(-1,l,r,1.68,'aft',[18]);
  p.reserve(t(6).id,'Footprint crosses the broad accepted rise and cuts off the landing. Two places pending.');
  row(1,r,end,3.087,'fore',[5],[],{5:{at:3.501}});
  row(-1,r,end,3.091,'fore',[19],[],{19:{at:-3.505}});
  // The print crowds the bottom step. Hold the inner tier back from the
  // accepted three-lane flight to keep the through passenger route open.
  const line=third.hi+.083;
  row(1,u,v,line,'aft',[8,7],[line+1.409],{7:{at:line+2.586},8:{at:line+.415}});
  row(1,v,z,line,'fore',[10,9],[line+2.004],{9:{at:line+3.22}});
  row(-1,u,v,line+.648,'aft',[20]);
  row(-1,v,z,line+.648,'fore',[21]);
  const y=3.792;
  row(1,outerA,outerB,y,'aft',[11]);
  row(-1,outerA,outerB,y,'aft',[22]);
  row(1,outerB,outerC,y,'fore',[13,12],[5.46]);
  row(-1,outerB,outerC,y,'fore',[23,24],[5.46]);
  row(1,last,O,y,'aft',[16,15,14],[5.277,6.738],{14:{at:7.87}});
  row(-1,last,O,y,'aft',[25,26,27],[5.277,6.738],{27:{at:-7.87}});
  for(const [i,lo,hi] of [[30,1.173,A.hi],[31,-1.173,1.173],[32,A.lo,-1.173]]){
    body(i,box(Math.min(outerA,A.a-1.974),A.a,lo,hi),'aft',
      i===30?hi-.419:i===32?lo+.419:0);
  }
  for(const s of [1,-1]){
    body(s>0?33:34,box(A.b,O,0,A.hi,s),side(s),centre(A.b,O));
    if(s>0)through('N',3.846,.837);
  }
  const stop=axis(35,'b'),front=axis(38,'b',1),fore=axis(42,'b',-1);
  tandem(1,O,stop,4.026,6.756,'fore',36,35);
  tandem(-1,O,stop,4.294,6.778,'fore',39,40);
  tandem(1,axis(38,'a',1),front,4.137,7.071,'fore',38,37);
  row(-1,axis(41,'a',-1),fore,4.289,'fore',[41,42],[6.702]);
  const start2=axis(43,'a',1),joint=axis(44,'a',1),gate=axis(44,'b',1);
  row(1,start2,joint,flight.hi+.312,'aft',[43]);
  row(1,joint,gate,flight.hi+.312,'fore',[44]);
  const fore2=axis(45,'a',1);
  row(1,fore2,N,6.973,'aft',[46,45],[9.493]);
  const behind=axis(61,'a',-1),splice=axis(63,'a',-1),ahead=axis(63,'b',-1);
  row(-1,behind,splice,4.456,'aft',[60,61],[7.512]);
  row(-1,splice,ahead,4.456,'fore',[62],[6.624]);
  row(-1,splice,ahead,8.815,'fore',[63]);
  row(-1,axis(65,'a',-1),N,5.183,'aft',[64,65],[8.778]);
  const inner=4.599,high=C.hi+.105;
  const after=j(C.b+.094);
  row(1,N,after,inner,'fore',[48],[C.lo-.07]);
  row(1,N,after,high,'fore',[47]);
  row(-1,N,after,4.329,'fore',[66,67],[5.896,C.lo-.07]);
  row(-1,N,after,high,'fore',[68]);
  for(const k of ['port-lav-above-room048','port-wc-above-room048','starboard-lav-above-room068','starboard-wc-above-room068'])
    p.reserve('f-aft-'+k,'Small WC/lavatory outlines overlie the accepted No. 4 hatch. Kept out of the open shaft.');
  const one=j(Math.max(after+.787,t(49).a),1),two=axis(50,'a',1),three=axis(50,'b',1);
  const four=axis(55,'a',1),five=axis(55,'b',1),six=axis(58,'a',1);
  for(const [a,b,n,face] of [[one,two,49,'aft'],[two,three,50,'fore'],[four,five,55,'fore']]){
    row(1,a,b,inner,face,n===55?[57,56,55]:[n+4,n+2,n],[7.686,9.883]);
  }
  const fs=stair('stores-e'),cut=axis(59,'a',1);
  row(1,six,cut,fs.hi+.12,'aft',[58]);
  row(1,cut,M,fs.hi+.12,'fore',[59],[],{59:{face:'starboard',at:M-.376}});
  const seam=centre(six,M);
  row(1,six,seam,inner,'aft',[84],[7.692]);
  row(1,seam,M,inner,'port',[85],[7.692]);
  const startS=j(Math.max(after+.778,t(69).a),-1),a=axis(73,'a',-1),b=axis(75,'b',-1);
  const mid=b-1.965,l2=axis(78,'a',-1),r2=axis(78,'b',-1),l3=axis(83,'a',-1);
  const vi=4.483,vo=7.647;
  row(-1,startS,a,vi,'aft',[69],[vo]);
  row(-1,startS,a,vo,'aft',[72,74],[10.136]);
  row(-1,a,mid,vi,'port',[70],[vo]);
  row(-1,mid,b,vi,'fore',[71],[vo]);
  tandem(-1,a,b,vo,10.16,'fore',73,75);
  row(-1,l2,centre(l2,r2),vi,'aft',[76],[vo],{76:{at:t(76).y}});
  row(-1,centre(l2,r2),r2,vi,'fore',[77],[vo]);
  tandem(-1,l2,r2,vo,10.16,'fore',78,79);
  row(-1,l3,M,4.135,'aft',[80,81],[5.752,vo]);
  tandem(-1,l3,M,vo,10.16,'aft',82,83);
  through('M',3.621,.833);
  row(1,M,axis(86,'b',1),10.005,'fore',[86]);
  const t1=axis(87,'a',1),t2=axis(88,'a',1),t3=axis(88,'b',1),t4=axis(91,'a',1),t5=axis(91,'b',1);
  row(1,t1,t2,7.732,'aft',[89,87],[10.56]);
  row(1,t2,t3,7.732,'fore',[90,88],[10.56]);
  row(1,t4,t5,7.732,'aft',[92,91],[10.56]);
  const a1=axis(94,'a',-1),a2=axis(95,'a',-1),a3=axis(95,'b',-1),a4=axis(98,'a',-1),a5=axis(98,'b',-1);
  tandem(-1,a1,a2,7.932,10.822,'aft',93,94);
  tandem(-1,a2,a3,7.932,10.822,'fore',95,96);
  row(-1,a4,a5,7.932,'aft',[97,98],[10.822]);
  // Compact U-shaped berth groups. Preserve the mid-aisle even
  // where the flare gives more shoulder room than floor area.
  for(const [key,s] of [[11,1],[22,-1]]){
    const q=p.ids.get(t(key).id),put=design(q,'Aft accommodation · printed capacity');
    const y=u=>s>0?u:q.h-u;
    put('cot',q.w/2,y(.382),s>0?0:2);
    put('cot',q.w-.387,y(1.685),1);
    put('cot',q.w/2,y(2.975),s>0?2:0);
  }
  return {P,O,N,M,L,behind,splice,ahead,fore2,stop,t5,a5};
}
