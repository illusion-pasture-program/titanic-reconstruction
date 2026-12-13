import {box,centre,side,testRun} from './accommodation.js';
import {fullSpan,shellBox,toShell} from './shellRooms.js';
import {design} from './endFurniture.js';

const source='British inquiry, pp. 20–21 · capacities only. Compare Plate V, June 1911';
const note='Proposed partitions and berths. The 1911 drawing shows open accommodation. The inquiry gives the compartment totals. This location code is not a shipboard number.';
export function lowerForward(p,w,{D,C,B,A},play,mail){
  const {court,lobby}=play;
  const {j}=w;
  const s=p.m.port;
  const third=[];
  function cabin(group,g,face,n=4,at,opt={}){
    const i=third.filter(t=>t.group===group).length+1;
    const name=group+' · '+i;
    const r=p.space('g-forward-'+group+'-'+i,'Third class · '+name,'third-class stateroom',g.shape??g,{
      source,note,group,finish:'cork',skin:'paint',short:n+' berths',berths:n,...g.opt,...opt,
      status:'Inferred · layout study',contents:[...Array(n/2).fill({kind:'cot',inset:.054,fractions:[.5,0,1,.25,.75]}),'wash']});
    third.push(r);
    w.door(r,face,at,.632,false);
    return r;
  }
  function outer(group,sign,a,b,y,n=4,face=side(-sign),at){
    const layout=box(a,b,y,w.width(b),sign);
    return cabin(group,shellBox(p,sign,a,b,y),face,n,at,{layout});
  }
  // Seven cabins facing a common alley. Leave space for the stair foot
  // and a return passage by the court entrance. The latter is separate.
  const pattern='g-permanent-third-class-open-accommodation-aft-forward-deck-group';
  p.reserve(pattern,'The inquiry places 34 passengers in seven rooms in this compartment. Compare the open berths here.');
  const inner=lobby.hi+2.324,walk=inner+.795,last=s.a-.796;
  testRun('G','Port block',lobby.b,last,3.877);
  const mid=centre(lobby.b,last);
  cabin('DC',box(D,lobby.b,lobby.hi,inner),'port');
  cabin('DC',box(lobby.b,mid,court.hi,inner),'port');
  cabin('DC',box(mid,last,court.hi,inner),'port',6);
  // Guard the inboard edge of the flight. Keep the landing behind it
  // clear. The hatch side of this unlettered pocket has no door symbol.
  p.wall(court,[last,s.lo],[s.b+.06,s.lo],'paint',1.05);
  const reach=mail.ahead-D;
  const cuts=[D,...[.267,.535,.802].map(t=>j(D+reach*t,1)),mail.ahead];
  for(let i=0;i<4;i++)outer('DC',1,cuts[i],cuts[i+1],walk,i===3?2:6);
  const hatch=p.hole('No. 2 hatch'),fore=w.stair('forward-third');
  const innerA=hatch.b+.836,middle=innerA+2.075,star=fore.b+.092,front=star+.826;
  const lastY=3.86,yMid=lastY/2;
  p.reserve('g-forward-third-class-open-berths','Plate V shows permanent open berths. Titanic inquiry specifies 26 cabins here.');
  for(const sign of [1,-1]){
    const reach=j(hatch.b-1.073,sign),cut=j(centre(C,reach),sign);
    const face=side(sign);
    for(const [a,b] of [[C,cut],[cut,reach]]){
      cabin('CB',box(a,b,hatch.hi,5.489,sign),face);
      outer('CB',sign,a,b,6.283);
    }
    for(const [a,b,edge] of [[innerA,middle,'aft'],[middle,star,'fore'],[front,B,'aft']]){
      for(const y of [0,yMid])cabin('CB',box(a,b,y,y+yMid,sign),edge);
    }
    const aft=j(reach+.767,sign),last=j(fore.a-.071,sign);
    outer('CB',sign,aft,last,4.829);
    if(sign>0){
      const split=j(centre(last,B),sign),u=j(centre(last,split)+.523,sign),v=j(centre(split,B)-.523,sign);
      const six=outer('CB',sign,last,u,4.629,6);
      const put=design(six,source+' · crosswise bunk at outer end');
      put('cot',.372,1.015,-1);
      put('cot',six.w-.372,1.015,1);
      put('cot',six.w/2,2.352,2);
      outer('CB',sign,u,v,4.829);
      outer('CB',sign,v,B,4.595);
    }else outer('CB',sign,j(front,sign),B,4.564,4,'aft',-5.578);
  }
  // B–A has a central landing between the two companionways. The
  // recess forward of No. 1 belongs to the greasers, as drawn.
  const one=p.hole('No. 1 hatch'),start=one.a;
  const end=p.m.houses.F.ids.get('f-chain-locker').a;
  const edge=one.hi+.075,nose=one.b+1.21,y=.801;
  const crew=(id,text,g,n)=>{
    const r=p.space('g-'+id+'-quarters',text,'crew sleeping quarters',g.shape,
      {...g.opt,source:'1911 · Plate V & British inquiry p. 20',berths:n,racks:Math.ceil(n/2),finish:'lino',
        note:'The numeral on Plate V agrees with the inquiry. Two-tier rack arrangement inferred.'});
    w.door(r,'aft',id==='greasers'?-2.653:2.679,.738,true);
    return r;
  };
  const lead=crew('leading-firemen','Leading firemen',toShell(p,1,[[start,edge],[nose,edge],[nose,y],[end,y]]),15);
  const grease=crew('greasers','Greasers',toShell(p,-1,[[start,edge],[one.b,edge],[one.b,-edge],[nose,-edge],
    [nose,-y],[end,-y]]),30);
  p.reserve('g-forward-crew-cross-passage','Kept clear beside the spiral companions at No. 1.');
  for(const s of [1,-1]){
    const g=shellBox(p,s,B,start,3.086);
    const q=p.space(s===1?'g-firemen-lavatory-at-g-level':'g-firemen-wash-place-at-g-level',
      s===1?'Firemen’s lavatory':'Firemen’s wash place',s===1?'crew lavatory':'crew washroom',g.shape,
      {...g.opt,finish:'tile',contents:s===1?['wc','wc','wc','wash','wash']:['sink','sink','wash','wash'],
       note:'Plate V shows a wash place and lavatory. Fixtures inferred.'});
    w.door(q,side(-s),one.a-1.477,.77);
  }
  const locker=fullSpan(p,end,A),store=fullSpan(p,A,p.deck.strips.at(-1).b-.224);
  p.space('g-chain-locker','Chain locker','chain stowage',locker.shape,{...locker.opt,source:'1911 · Plate V',
    note:'Aligned with the F locker. Chain travel and service access unresolved.'});
  p.space('g-fore-store','Fore peak · G','store',store.shape,{...store.opt,contents:['boxes','shelves','tubs'],
    note:'No passage assumed through the collision bulkhead.'});
  return {third,lead,grease};
}
