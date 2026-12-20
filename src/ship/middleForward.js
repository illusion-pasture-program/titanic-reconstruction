import {toShell} from './shellRooms.js';
import {design} from './endFurniture.js';
import {box,centre} from './accommodation.js';
import {upperDivisions} from './escapeStudy.js';
import {berthRows} from './berthRows.js';

export function middleForward(p,sheet,cross){
  const upper=Object.fromEntries(upperDivisions(p.d,p.frame).map(t=>[t.id,t.x]));
  const {E,D,C,B,A}=upper;
  const section=(key,label)=>berthRows(p,sheet,n=>'f-third-'+key+'-'+n,
    n=>label+' · '+n.replace('f-third-'+key+'-','').replaceAll('-',' '));
  const no3=section('no3','No. 3');
  const court=section('racquet-perimeter','Court');
  const no2=section('forward-no2','No. 2');
  const {body,t,row,j,door}=no3;
  const u=p.hole('Uptake 1'),uptake=p.deck.holes.filter(t=>t.name===u.name).at(-1);
  const low=uptake.hi+.088;
  const id=i=>'f-third-no3-room-'+String(i).padStart(2,'0');
  const line=t(id(1)).a,a=j(line),b=j(a+1.969),c=j(b+.774),d=c+1.96,e=d+1.96;
  const outerMid=j(d),outerEnd=j(e);
  const f=j(e+.782),end=j(Math.max(t(id(4)).b,f+3.889)),g=centre(f,end);
  const innerHigh=5.33,outerLow=6.411,outerHigh=8.681;
  const n=(k,face,l,r,side,indices,heights)=>{
    const ids=indices.map(id);
    const options=Object.fromEntries(ids.map((name,i)=>{
      const bounds=[k,...heights];
      const high=bounds[i+1]??Math.min(no3.width(l),no3.width(r));
      const s=high-bounds[i];
      return [name,{at:side*(bounds[i]+(t(name).places===2?.458:
        t(name).places===6&&s>3.1?1.278:s/2))}];
    }));
    if(face==='port'||face==='starboard')for(const o of Object.values(options))o.at=centre(l,r);
    return row(side,l,r,k,face,ids,heights,options);
  };
  // A.E. panel runs outboard of the first two compartments. A gap
  // around the end of uptake 1 serves the linen and fan-room doors.
  body(id(11),box(E,a,low,innerHigh),'port',centre(E,a));
  body(id(5),box(E,a,outerLow,outerHigh),'starboard',centre(E,a));
  p.space('f-third-no3-port-ae','A.E. · No. 3','equipment enclosure',box(E,a,outerHigh,13.27),{
    contents:['dynamo','ventilator'],source:'Shipbuilder 1911 · Plate V',note:'Abbreviation visible beside the linen room. Machinery assignment uncertain.'});
  // No route is implied through the adjacent stateroom or bulkhead.
  n(low,'starboard',E,a,-1,[17],[5.581]);
  n(6.765,'aft',E+.729,a,-1,[23],[9.271]);
  row(-1,E,a,9.271,'port',[id(29)],[],{[id(29)]:{at:E+.362}});
  for(const [i,l,r,face] of [[0,a,b,'fore'],[1,c,d,'aft'],[2,d,e,'fore'],[3,f,g,'aft'],[4,g,end,'fore']]){
    n(low,face,l,r,1,[12+i],[innerHigh]);
    n(low,face,l,r,-1,[18+i],[5.581]);
    n(outerLow,face,l,r,1,[6+i],[outerHigh]);
    n(6.765,face,l,r,-1,[24+i],[9.274]);
    if(i<3){
      const x=[a,c,outerMid][i],y=[b,outerMid,outerEnd][i];
      n(outerHigh,face,x,y,1,[1+i],[]);
      n(9.274,face,x,y,-1,[30+i],[]);
    }
  }
  const outer=(s,i,h)=>row(s,outerEnd+.806,end,h,'fore',[id(i)],[],{[id(i)]:{racks:5,at:s*(h+1.183)}});
  outer(1,4,outerHigh);outer(-1,33,9.274);
  const fan=p.space('f-third-no3-fan-room','Fans · forward uptake','fan room',box(uptake.b,end,-low,low),
    {contents:['ventilator','ventilator','ventilator','apparatus']});
  door(fan,'fore',2.551);
  // Keep the small L symbols in the comparison. Their full outlines
  // would reduce the width of the accessible cross-passages.
  for(let i=1;i<=7;i++)p.reserve('f-third-no3-linen-cell-0'+i,'Tiny L marks in the alley or under the outer shelf. Function and height uncertain.');
  // The other passage ends at the mail stair. No door from third
  // class into the swimming or linen spaces through E.
  cross('D',5.924,.847);
  const across=court.stair('open-f'),mail=p.hole('mail-f');
  const no=p.hole('No. 3 hatch'),hatch=p.hole('No. 2 hatch');
  const aft=j(Math.max(end+.626,t('f-third-racquet-perimeter-port-aft-upper').a));
  const prefix='f-third-racquet-perimeter-',key=name=>prefix+name;
  const group=(s,x,y,low,face,names,amplitudes=[],opt={})=>court.row(s,x,y,low,face,names.map(key),amplitudes,
    Object.fromEntries(Object.entries(opt).map(([k,v])=>[key(k),v])));
  group(1,aft,D,7.926,'aft',['port-aft-lower','port-aft-upper'],[10.31],{'port-aft-lower':{face:'starboard',at:D-.459}});
  group(-1,aft,D,6.694,'aft',['starboard-aft-upper','starboard-aft-lower'],[9.265],{'starboard-aft-lower':{at:-9.814}});
  const marked=p.space('f-racquet-perimeter-l-labelled-compartment','L · beside court','possible lavatory',box(D-1.283,D,-6.694,-5.288),
    {contents:['wash'],note:'The letter L is legible. The purpose is provisional.'});
  door(marked,'aft',-6.101);
  const seam=j(t(key('port-outer-aft')).b,1),edge=j(across.a-.792,1),left=j(across.a,1);
  const front=j(across.b,1),limit=j(no.b);
  group(1,D,seam,7.99,'starboard',['port-outer-aft'],[],{'port-outer-aft':{at:centre(D,seam)}});
  group(1,seam,edge,8.502,'fore',['port-outer-middle'],[],{'port-outer-middle':{at:9.854}});
  const linen=p.space('f-racquet-perimeter-linen-store','Linen · court','linen store',box(D,t('f-racquet-perimeter-linen-store').b,4.254,5.434),
    {contents:['shelves','shelves','cabinet']});
  door(linen,'fore',4.841);
  group(1,left,front,across.hi+.1,'aft',['port-outer-fore'],[],{'port-outer-fore':{at:8.08}});
  group(1,front,limit,5.131,'fore',['port-fore-lower','port-fore-upper'],[7.405]);
  const outerEdge=j(t(key('starboard-outer-aft-lower')).b,-1),start=j(outerEdge+.783,-1),mid=j(t(key('starboard-outer-middle')).b,-1);
  const wall=j(mail.a-.087,-1),col=j(t('f-mail-clerks-quarters-forward').b,-1);
  const clerks=court.row(-1,D,col,9.193,'port',['f-mail-clerks-quarters-forward'],[],{
    'f-mail-clerks-quarters-forward':{at:D+.479,name:'Forward mail clerks',purpose:'postal staff quarters'}})[0];
  const tiny=key('starboard-unlabelled-inner');
  court.body(tiny,box(D+.946,wall,-7.547,-5.725),'fore',-7.157,
    {berths:2,width:.595,name:'Unlabelled cell · mail passage',note:'Third-class cabin form. Two berths provisionally inferred.'});
  const tandem=key('starboard-tandem');
  court.body(tandem,toShell(p,-1,[[col,9.193],[D+.946,9.193],[D+.946,7.547],[wall,7.547]]),
    'aft',-8.371,{layout:box(D+.946,wall,-9.193,-7.547)});
  group(-1,wall,outerEdge,7.547,'fore',['starboard-outer-aft-upper','starboard-outer-aft-lower'],[9.572]);
  group(-1,start,mid,7.547,'aft',['starboard-outer-middle']);
  group(-1,mid,limit,7.547,'fore',['starboard-outer-fore']);
  const inner3=t(key('starboard-inner-fore')).b+.076;
  for(const [i,x,y,h] of [[0,wall,start,-mail.lo+.135],[1,start,mid,3.332],[2,mid,inner3,3.934]]){
    const name=key('starboard-inner-'+['aft','middle','fore'][i]);
    court.body(name,box(x,y,-6.749,-h),i===2?'fore':'starboard',i===2?-5.341:y-.512);
  }
  // The forward end of the mail landing meets the two-deck court.
  // The drawn berth block stops short of the court lining. Return its
  // aft wall across that residual slot, leaving the actual landing clear.
  const middle=p.ids.get(key('starboard-inner-middle')),courtEdge=p.hole('Squash court');
  if(middle.a>courtEdge.a&&middle.a<courtEdge.b&&middle.hi<courtEdge.lo)
    p.wall(middle,[middle.a,middle.hi],[middle.a,courtEdge.lo]);
  for(const [name,s] of [[id(1),1],[id(32),-1]]){
    const q=p.ids.get(name),put=design(q,'Inferred six-berth arrangement');
    const y=k=>s>0?k:q.h-k;
    put('cot',q.w/2,y(.381),s>0?0:2);
    put('cot',.385,y(1.692),-1);
    put('cot',q.w/2,y(3.104),s>0?2:0);
  }
  for(const part of ['aft','middle','fore']){
    const q=p.ids.get(key('port-outer-'+part));
    const put=design(q,'Inferred eight-berth arrangement');
    if(part==='middle'){
      for(const x of [1.008,q.w-1.008]){
        put('cot',x,.377);
        put('cot',x,2.437,2);
      }
    }else if(part==='fore'){
      for(const [i,y] of [.378,1.601,2.286,3.516].entries())put('cot',q.w-1.004,y,i%2?2:0);
    }else{
      for(const y of [1.014,2.961]){
        put('cot',.384,y,-1);
        put('cot',q.w-.384,y,1);
      }
    }
  }
  return {A,B,C,D,E,limit,clerks,hatch,upper,no2,thresholds:[...no3.compare,...court.compare]};
}
