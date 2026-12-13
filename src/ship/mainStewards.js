import {design} from './endFurniture.js';
import {box,centre} from './accommodation.js';

export function mainStewards(p,q,first){
  const {lane,wall,rise,shell,contour,space,bunk,wet,edge,t,keep}=q;
  const low=wall('stewards-washroom-aft-small-group'),wc=t('stewards-wc-aft-small-1').b;
  const mid=wall('stewards-wc-aft-large-1'),right=t('stewards-wc-aft-large-1').b;
  const cut=wall('stewards-washroom-aft-large-group'),start=wall('first-class-cooks-quarters');
  const u=7.61,v=10.023;
  const label='stewards-washroom-aft-';
  const bath='stewards-bath-aft-';
  const wash=['wash','wash','wash','wash'];
  const washroom=(key,g,x,contents=wash)=>space(key,g,'starboard',x,contents,'crew lavatory',{finish:'tile'});
  const width=x=>p.deck.strips.find(t=>t.a<=x&&x<=t.b).width(x);
  // Split the WC groups off from their enclosing observation. The
  // partitions continue out to the side without a second opaque skin.
  const edge1=edge(wc,'small WC return'),edge2=edge(right,'large WC return');
  function seats(prefix,n,a,b,base,face){
    const h=Math.min(width(a),width(b));
    for(let j=1;j<=n;j++){
      const lo=h-(h-base)*j/n,hi=h-(h-base)*(j-1)/n;
      const g=j===1?shell(a,b,lo):box(a,b,lo,hi);
      wet(prefix+j,g,face,centre(lo,hi),'wc',{name:'Stewards · WC '+j});
    }
  }
  seats('stewards-wc-aft-small-',4,low,edge1,v,'fore');
  wet(bath+'small-group',box(low,edge1,lane,u),'fore',6.51,'bath');
  washroom(label+'small-group',contour([[edge1,v],[low,v],[low,u],[edge1,u],[edge1,lane],[mid,lane]]),
    centre(edge1,mid),['wash']);
  seats('stewards-wc-aft-large-',8,mid,edge2,u,'fore');
  wet(bath+'large-group',box(mid,edge2,lane,u),'fore',6.51,'bath');
  keep('stewards-wc-aisle-aft-large-group');
  washroom(label+'large-group',shell(cut,start,lane),centre(cut,start));
  const c=wall('first-class-cooks-quarters',true),neck=t('first-class-stewards-quarters').a;
  const a=wall('assistant-stewards-quarters-aft-group'),ash=wall('midship-ash-place');
  const b=wall('saloon-waiters-quarters-28'),d=wall('saloon-waiters-quarters-aft-38-group');
  const narrow=t('saloon-waiters-quarters-28').b;
  const ledge=12.19;
  const bed=(k,n,g,at)=>bunk(k,n,g,'starboard',at,{symbol:true});
  bed('first-class-cooks-quarters',12,contour([[start,lane],[neck,lane],[neck,ledge],[c,ledge]]),start+1.19);
  bed('first-class-stewards-quarters',24,contour([[c,ledge],[neck,ledge],[neck,lane],[a,lane]]),centre(neck,a));
  bed('assistant-stewards-quarters-aft-group',20,shell(a,ash,lane),ash-1.36);
  space('midship-ash-place',shell(ash,b,7.41),null,null,[],'ash handling');
  space('fan-ash',box(ash,b,lane,7.41),'starboard',centre(ash,b),['ventilator'],'fan trunk',
    {name:'Ash place · fan trunk'});
  bed('saloon-waiters-quarters-28',28,contour([[b,lane],[narrow,lane],[narrow,ledge],[d,ledge]]),b+2.36);
  const wing=p.hole('wing-2'),left=wing.a-1.04,high=wing.hi+.072;
  const e=edge(wing.a,'wing 2'),f=wall('midship-stewards-lavatory-forward-group');
  const g=wall('assistant-stewards-quarters-forward-group');
  bed('saloon-waiters-quarters-aft-38-group',38,
    contour([[d,ledge],[narrow,ledge],[narrow,lane],[left,lane],[left,high],[e,high]]),centre(narrow,left));
  bed('saloon-waiters-quarters-forward-38-group',38,
    contour([[e,high],[wing.b+.06,high],[wing.b+.06,lane],[f,lane]]),wing.b+1.92);
  const wc2=edge(t('midship-stewards-bath-forward-group').a,'midship lavatory');
  washroom('midship-stewards-lavatory-forward-group',shell(f,wc2,lane),wc2-1.08);
  wet('midship-stewards-bath-forward-group',box(wc2,g,lane,7.744),'aft',6.5,'bath');
  seats('midship-stewards-wc-',7,wc2,g,7.744,'aft');
  const grand=rise('beside-grand'),i=wall('second-class-stewards-quarters-16');
  const j=wall('second-class-stewards-quarters-42');
  const k=wall('plate-washers-quarters'),l=wall('forward-stewards-lavatory');
  bed('assistant-stewards-quarters-forward-group',20,shell(g,i,lane),g+1.54);
  bed('second-class-stewards-quarters-16',16,shell(i,j,grand.hi+.08),grand.a-.388);
  bed('second-class-stewards-quarters-42',42,shell(j,k,lane),j+2.49);
  bed('plate-washers-quarters',20,shell(k,l,lane),k+1.94);
  const wing1=p.hole('wing-1'),over=wing1.hi+.099,left1=wing1.a-.06,right1=wing1.b+1.08;
  const m=wall('forward-ash-place'),n=wall('quartermasters-quarters'),r=t('forward-ash-place-adjacent-bath').a;
  const inner=edge(m-1.863,'forward lavatory');
  washroom('forward-stewards-lavatory',contour([[l,lane],[left1,lane],[left1,over],[inner,over]]),centre(l,left1));
  seats('forward-stewards-wc-',7,inner,m,7.59,'aft');
  space('forward-lavatory-end',box(inner,r,over,7.59),'aft',centre(over,7.59),[],'lavatory passage',
    {name:'Bath access',width:.603});
  wet('forward-ash-place-adjacent-bath',box(r,n,lane,7.59),'aft',7.115,'bath');
  space('forward-ash-place',shell(m,n,7.59),null,null,[],'ash handling');

  const R=t('petty-officers-bath').b,S=t('petty-officers-lavatory').b;
  wet('petty-officers-bath',box(n,R,lane,7.182),'fore',6.086,'bath',{contents:[{kind:'bath',side:'port'}]});
  for(const [which,u,v] of [['starboard',7.182,7.92],['port',7.92,8.768]]){
    wet('petty-officers-wc-'+which,box(n,R,u,v),'fore',centre(u,v));
  }
  washroom('petty-officers-lavatory',box(R,S,lane,9.14),centre(R,S),['wash']);
  const U=wall('carpenter-and-joiner-quarters');
  const V=wall('boatswain-and-mates-quarters'),B=wall('forward-staff-unnumbered-six-berth-room');
  const C=wall('forward-staff-unnumbered-six-berth-room',true),front=Math.max(S+.78,t('forward-staff-unnumbered-four-berth-aft').a);
  const gate=t('forward-staff-unnumbered-four-berth-fore').a;
  bunk('quartermasters-quarters',6,contour([[n,8.768],[R,8.768],[R,9.14],[U,9.14]]),'fore',9.61,{symbol:true});
  space('carpenter-and-joiner-quarters',contour([[U,10.065],[front,10.065],[V,11.172]]),
    'aft',10.563,['steerage','cabinet'],'carpenter and joiner’s accommodation');
  const un='forward-staff-unnumbered-';
  const opt={note:'Berth number printed without an occupation.',symbol:true};
  bunk(un+'four-berth-aft',4,box(front,gate,lane,8.915),'aft',7.106,opt);
  bunk(un+'four-berth-fore',4,box(gate,C,lane,7.932),'fore',7.207,opt);
  space('boatswain-and-mates-quarters',contour([[V,11.172],[front,10.065],[front,8.915],[B,8.915]]),
    'starboard',centre(gate,B),['steerage','berth','cabinet'],'boatswain and mates’ accommodation');
  const room=bunk(un+'six-berth-room',6,shell(B,C,8.915),'fore',10.22,{...opt,racks:null});
  const pairs=design(room,'Inferred staff space');
  for(const y of [1.056,3.022])pairs('steerage',.39,y,-1);
  pairs('steerage',room.w-.39,3.022,1);
  const aisle=C+.759;
  const d1=edge(aisle,'final port aisle'),d2=edge(d1+1.84,'port return'),d3=edge(d2+1.83,'port forward');
  const d4=edge(first.b-2.85,'port forward gap'),d5=edge(first.b,'forward landing');
  const add=(num,n,g,face,mid)=>bunk('port-unlabelled-'+num,n,g,face,mid,
    {...opt,racks:null,name:'Unlabelled · '+n+' berths · '+num});
  for(const [i,a,b,face] of [[1,d1,d2,'aft'],[2,d2,d3,'fore']]){
    const q=add(i,4,shell(a,b,8.92),face,10.16);
    const put=design(q,'Inferred paired bunks');
    put('steerage',face==='aft'?q.w-.39:.39,1.164,face==='aft'?1:-1);
    put('steerage',face==='aft'?.39:q.w-.39,2.74,face==='aft'?-1:1);
  }
  const outer=add(3,6,shell(d4,d5,8.92),'aft',10.45);
  outer.racks=3;
  const split=d1+2.081;
  add(4,4,box(d1,split,lane,7.942),'aft',centre(lane,7.942));
  // Keep the E and F paired rows at the linen room free. An inclined
  // return on D is still an unresolved study, so there is no deck cut.
  const trial=p.m.study.cases.find(z=>z.id==='E-D');
  const bankA=first.b+trial.marks[2].p[0]-trial.marks[4].p[0];
  const last=add(5,6,box(split,bankA,lane,7.942),'port',centre(split,bankA));
  last.note='Unlabelled on the drawing. A nearby pair of stairs is unresolved. Keep its full footprint clear.';
  return {start,lane,end:d5};
}
