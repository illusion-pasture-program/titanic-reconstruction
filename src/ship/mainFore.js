import {design} from './endFurniture.js';
import {box,centre} from './accommodation.js';
import {clearJamb,shellBox,toShell,fullSpan} from './shellRooms.js';
import {upperDivisions} from './escapeStudy.js';
import {passenger} from './passenger.js';

const source='Shipbuilder 1911 · Plate IV';

export function mainFore(p,s){
  const {space,wet,bunk,keep,t,shell,contour,edge}=s;
  const ref=id=>upperDivisions('E',p.frame).find(t=>t.id===id).x;
  const B=ref('B'),A=ref('A'),C=p.frame.station('C');
  const no1=p.hole('No. 1 hatch'),no2=p.hole('No. 2 hatch'),no3=p.hole('No. 3 hatch');
  const star=-1,cut=(x,key)=>clearJamb(p,x,key,star);
  const half=x=>p.deck.strips.find(q=>q.a<=x&&x<=q.b).width(x);
  const across=p.hole('open-f'),stair=p.hole('forward-third starboard');
  const third=sign=>passenger(p,sign,3,source);
  const after=edge(across.a,'Master-at-arms'),aft=cut(across.a,'Bar');
  const barEnd=cut(across.b,'Bar forward end');
  const aftS=across.b+.56;
  space('third-bar',shellBox(p,star,aft,barEnd,7.882),'aft',-8.718,['pantry','cabinet'],'bar',{name:'Third-class bar'});
  const arms=edge(no3.a,'Arms office'),pass=edge(no3.b-1.78,'Third port');
  space('arms',shell(after,arms,7.86),'aft',8.91,['berth','desk'],'master-at-arms accommodation',{name:'Master at arms'});
  const armsSide=third(1).outside('e-port-3-fore',4,'by master at arms',arms,pass,7.86,'starboard',centre(arms,pass));
  const inner=design(armsSide,'Inferred from the printed four');
  inner('steerage',.389,1.793,-1);
  inner('steerage',armsSide.w-.389,1.793,1);
  const group=(sign,key,a,b,h,face,count)=>{
    const high=Math.min(half(a),half(b));
    const span=(high-h)/count;
    for(let j=0;j<count;j++){
      const lo=h+j*span;
      const g=j===count-1?shellBox(p,sign,a,b,lo):box(a,b,lo,lo+span,sign);
      wet(key+'-'+j,g,face,sign*(lo+span/2),'wc',{name:key.split('-')[0]+' · WC '+(j+1),width:Math.min(span-.147,.598)});
    }
  };
  const u=4.591,bank=edge(C-1.76,'Men’s closets'),height=6.704;
  const wash=['wash','wash','wash','wash'];
  const lav=(key,name,g,face,at)=>space(key,g,face,at,wash,'third-class lavatory',{name,finish:'tile',symbol:true});
  group(1,'Men-port',bank,C,u,'aft',7);
  lav('third-mens-port','Men · port',contour([[pass,height],[pass+.842,height],[pass+.842,u],[bank,u]]),
    'starboard',bank-.815);
  wet('third-bath',box(bank-.157,C,no2.hi,u),'aft',no2.hi+.364,'bath',{name:'Port bath',contents:[{kind:'bath',side:'port'}]});
  const left=cut(C-1.875,'Ladies’ closets'),right=cut(C+1.715,'Men’s closets');
  group(star,'Women-starboard',left,C,4.64,'aft',7);
  group(star,'Men-starboard',C,right,4.64,'fore',7);
  lav('third-ladies','Women · starboard',toShell(p,star,[[barEnd,7.883],[aftS,7.883],[aftS,4.64],[left,4.64]]),
    'aft',-8.679);
  const fore=cut(no2.b,'Men’s lavatory');
  lav('third-mens','Men · starboard',toShell(p,star,[[right,4.64],[fore-.78,4.64],[fore-.78,7.27],[fore,7.27]]),
    'fore',-7.93);
  const out=cut(stair.a-.69,'Forward third'),stop=cut(stair.b-.66,'Forward third end');
  const stairSide=third(star).outside('e-third-by-stair',4,'beside forward stair',out,stop,-stair.lo+.08,'fore',stair.lo-.731);
  const outer=design(stairSide,'Inferred from the printed four');
  outer('steerage',1.079,stairSide.h-.392,2);
  outer('steerage',1.079,stairSide.h-1.456,0);

  // The centre rooms have separate entrances facing the two hatches.
  const back=no3.b+.685;
  third(1).cabin('e-fore-1',4,'between hatches',back,C,.317,no2.hi,'aft');
  third(star).cabin('e-fore-2',2,'between hatches · upper',back,C,-.317,1.225,'aft',-.809);
  third(star).cabin('e-fore-3',4,'between hatches · lower',back,C,1.225,3.395,'aft');
  const side=edge(t('seamen-quarters').b,'Seamen'),centreline=.035;
  const tip=side+.442,mid=tip-2.092,room=no2.b+.738;
  const front=t('seamen-wash-place').b,ext=tip+2.224;
  const rear=tip+.868;
  const crew=bunk('seamen-quarters',44,contour([[C,no2.hi],[no2.b+.036,no2.hi],
    [no2.b+.036,centreline],[tip,centreline],[tip,2.056],[side,2.056]]),null,null);
  p.opening(crew,'Y',side,2.585,.718,{status:'symbol'});
  third(star).cabin('e-fore-4',4,'by No. 2 hatch',room,mid,0,3.24,'aft',-2.795);
  for(let i=0;i<2;i++)third(star).cabin('e-fore-'+(i+5),2,'opposite stair '+(i+1),mid,tip,i*1.62,i*1.62+1.62,'fore',-1.204-1.62*i);
  third(1).cabin('e-fore-7',4,'by seamen',tip,ext,.035,2.056,'starboard',centre(tip,ext));
  const last=third(star).room('e-fore-8',4,'adjoining B',
    box(rear,B,-3.26,-.82));
  p.door(last,'aft',-2.077,.72,true);
  const finish=edge(front,'Seamen washroom');
  space('seamen-wash-place',box(side,finish,3.074,5.398),'starboard',side+1.52,wash,'seamen’s washroom');
  space('seamen-water-closets',shell(side,finish,5.398),'starboard',side+1.348,
    ['wc','wc','wc','wc','wc','wc'],'seamen’s water closets');
  // B has no transverse opening. Keep this separate. No intermediate
  // exit is proven on the spiral stairs passing through this level.
  keep('forward-crew-cross-passage');
  const ladder=p.hole('engineer bow stairs port'),fwd=edge(no1.a-.778,'Firemen washroom');
  const bottom=ladder.hi+.468,cell=ladder.a+.667;
  const wc=cut(no1.a-.84,'Firemen closets');
  space('firemen-water-closets',shellBox(p,star,B,wc,3.264),'port',wc-.722,
    ['wc','wc','wc','wc','wc'],'firemen’s water closets');
  space('firemen-washroom',contour([[B,4.78],[cell,4.78],[cell,bottom],[fwd,bottom]]),
    'starboard',fwd-.577,wash,'firemen’s washroom');
  space('firemen-s-labelled-compartment',box(B,cell,bottom,4.78),'fore',bottom+.877,['shelves'],
    'store or service compartment',{name:'Firemen · S',note:'Only the S is legible. Use uncertain.'});
  const first=no1.a,joint=clearJamb(p,t('trimmers-quarters-forward-group').a,'Trimmer watches');
  const gang=.826,passage=no1.b+gang;
  const trimmer={symbol:true,note:'One of three watches of 24 trimmers stated in the inquiry. Arrangement inferred within available floor.'};
  bunk('trimmers-quarters-port-aft-group',24,contour([[first,no1.hi],[no1.b,no1.hi],[no1.b,gang/2],[joint,gang/2]]),
    'aft',3.57,trimmer);
  const afterRoom=bunk('trimmers-quarters-starboard-aft-group',24,
    toShell(p,star,[[first,3.206],[passage,3.206],[passage,gang/2],[joint,gang/2]]),null,null,trimmer);
  p.opening(afterRoom,'X',-3.206,passage-.593,.718,{status:'symbol'});
  const g=fullSpan(p,joint,A);
  bunk('trimmers-quarters-forward-group',24,g,'aft',0,trimmer);
  const stern=p.deck.strips.at(-1).b;
  const store=fullSpan(p,A,stern-.11);
  space('fore-store',store,null,null,['shelves','shelves'],'fore store',
    {note:'No through door on A. Means of access unresolved.'});
  return {A,B,C,first,joint,crew};
}
