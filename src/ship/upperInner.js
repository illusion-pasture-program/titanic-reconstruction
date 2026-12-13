import {centre,side,median,box,testRun} from './accommodation.js';
import {label,mean,join,compartment,state,conveniences} from './hotel.js';

function bank(p,list,a,b,near,far,s){
  const traces=join(list.map(([n])=>({...label(p,n)})));
  traces[0].a=a;traces.at(-1).b=b;
  for(const [j,[n,beds=3,door]] of list.entries()){
    const t=traces[j],shape=box(t.a,t.b,near,far,s);
    const r=state(p,n,shape,beds);
    if(door==='aft'||door==='fore')p.door(r,door,r.y,.75,true);
    else p.door(r,side(s),door===1?r.b-.698:r.a+.698,.758,true);
  }
}
function service(p,id,title,kind,a,b,lo,hi,face,contents){
  return compartment(p,'c-'+id,title,kind,box(a,b,lo,hi),face,{contents});
}
function stack(p,key,a,b,cuts,face,zone){
  for(const [j,[hi,lo]] of cuts.entries()){
    const q=Array.isArray(key)?key[j]:key+(j+1);
    const r=p.space('c-'+q,zone+' bath '+(j+1),'bathroom',box(a,b,lo,hi),{short:'Bath',finish:'tile',
      contents:[{kind:'bath',side:face==='fore'?'aft':'fore',fractions:[.5]}]});
    p.door(r,face,r.y,.695);
  }
}
const additional='additional-middle-forward-baths-observed-bath-';

function forward(p){
  const u=p.enclosure('Uptake 1'),h=u.hi;
  const bath=p.trace('c-'+additional+'2'),tail=p.trace('c-forward-stewards-dressing-room');
  const end=p.trace('c-foremost-gentlemen-s-lavatory');
  const limit=mean(label(p,50).b,p.trace('c-foremost-bath-stack-observed-bath-1').b);
  const far=median([label(p,60).hi,-label(p,53).lo,label(p,50).hi,-label(p,45).lo]);
  const s=bath.a,t=bath.b;
  const q=p.trace('c-forward-service-room-by-first-class-entrance');
  const m=p.trace('c-purser-s-room-beside-c53');
  stack(p,[additional+'2',additional+'3'],s,t,[[far,h],[-h,-far]],'aft','Entrance');
  service(p,'forward-service-room-by-first-class-entrance','Service room','stewards’ service',s,t,0,q.hi,'aft',['cabinet']);
  service(p,'forward-pantry-by-first-class-entrance','Forward pantry','pantry',s,t,-h,0,'aft',['pantry','wash']);
  service(p,'telephone','Telephone','telephone booth',s,t,q.hi,h,'aft',['cabinet']);
  conveniences(p,{id:'c-forward-ladies-lavatory',title:'Ladies’ lavatory · forward',outer:box(t,u.a,-h,h),
    cut:p.trace('c-forward-ladies-lavatory-observed-wc-1').a,wc:'c-forward-ladies-lavatory-observed-wc-',
    num:4,face:'aft',enter:'port',at:centre(t,tail.a),symbol:true});
  service(p,'forward-stewards-dressing-room','Stewardess','staff dressing room',tail.a,u.a,h,far,'port',['wardrobe','wash']);
  service(p,'purser-s-room-beside-c53','Purser’s cabin','purser’s sleeping cabin',tail.a,m.b,-far,-h,'starboard',['bed','wash','desk']);
  bank(p,[[60,1,1],[58,1],[56,1,1],[54,1],[52,1,1],[50,1]],u.a,limit,h,far,1);
  const linen=p.trace('c-foremost-bath-stack-observed-bath-3'),store=label(p,45).b;
  bank(p,[[53,1],[51,1,1],[49,1],[47,1,1],[45,1]],m.b,store,h,far,-1);
  const y=p.trace('c-foremost-bath-stack-observed-bath-1').lo;
  const bathA=end.b,seat=p.trace('c-foremost-gentlemen-lavatory-observed-wc-1');
  conveniences(p,{id:end.id,title:'Gentlemen’s lavatory · forward',outer:box(u.b,bathA,-h,h),
    cut:seat.b,wc:'c-foremost-gentlemen-lavatory-observed-wc-',num:4,enter:'fore',at:y-.447,symbol:true});
  // A short passage between the two baths leads to the lavatory door.
  const l=p.trace('c-foremost-bath-stack-observed-bath-2').lo;
  stack(p,'foremost-bath-stack-observed-bath-',bathA,limit,[[h,y],[y-.89,l],[l,linen.lo]],'fore','Forward');
  service(p,'fore-linen','Forward linen','linen store',store,limit,-far,linen.lo,'starboard',['shelves']);
  const a=label(p,48),c=label(p,43),b=label(p,41);
  const left=mean(a.a,b.a,c.a),right=mean(a.b,b.b,c.b);
  const span=mean(a.lo,-c.hi);
  testRun('C','short cross passage',limit,left,.65);
  for(const [n,lo,hi] of [[48,span,far],[41,-span,span],[43,-far,-span]]){
    const r=state(p,n,box(left,right,lo,hi),n===41?2:3,n===41?
      {note:'Two on NARA. The brochure symbols suggest a possible third place.'}:{});
    p.door(r,'fore',r.y,.774,true);
  }
}

function middle(p){
  const a=p.enclosure('Uptake 3'),b=p.enclosure('Uptake 2');
  const out=median([label(p,128).hi,label(p,112).hi,-label(p,95).lo,-label(p,109).lo]);
  const near=a.hi,left=p.trace('c-gentlemen-s-lavatory-aft-central-block');
  const aft='aft-central-bath-stack-observed-bath-',centreRow='middle-central-bath-stack-observed-bath-';
  const baths=p.trace('c-'+aft+'1'),right=p.trace('c-'+centreRow+'1');
  const store=p.trace('c-linen-room-beside-c115');
  const u=mean(label(p,122).b,label(p,115).b),v=mean(label(p,116).a,label(p,109).a);
  const ladies=p.trace('c-middle-ladies-lavatory'),dressing=p.trace('c-middle-stewards-dressing-room');
  const wash=p.trace('c-'+additional+'1'),corner=centre(right.b,label(p,107).b);
  for(const [i,x,y] of [[1,left.b,baths.a],[2,u,v],[3,corner,ladies.a]])testRun('C','cross passage '+i,x,y,.63);
  conveniences(p,{id:left.id,title:'Gentlemen’s lavatory · amidships',outer:box(a.b,left.b,-near,near),
    wc:'c-central-gentlemen-lavatory-observed-wc-',num:4,cut:p.trace('c-central-gentlemen-lavatory-observed-wc-1').b,
    enter:'fore',at:.13,symbol:true});
  const div=p.trace('c-service-room-beside-c117').b;
  service(p,'service-room-beside-c117','Service room · amidships','stewards’ service',a.b,div,-out,-near,'starboard',['shelves','cabinet']);
  service(p,'pantry-beside-c117','Pantry · amidships','pantry',div,left.b,-out,-near,'starboard',['pantry','wash']);
  bank(p,[[124,1,1],[122,2,'fore']],baths.a,u,near,out,1);
  bank(p,[[115,3,1]],baths.b,u,near,out,-1);
  bank(p,[[120,2,'fore']],baths.b,u,0,near,1);
  bank(p,[[113,2,'fore']],baths.b,u,0,near,-1);
  stack(p,aft,baths.a,baths.b,[[near,near/3],[near/3,-near/3],[-near/3,-near],[-near,store.hi]],'aft','Amidships, aft');
  service(p,'linen-room-beside-c115','Linen · amidships','linen store',baths.a,baths.b,-out,store.hi,'aft',['shelves']);
  bank(p,[[116,2,'aft'],[114,2]],v,corner,b.hi,out,1);
  bank(p,[[109,2,'aft'],[107,2]],v,corner,b.hi,out,-1);
  bank(p,[[118,2,'aft']],v,right.a,0,b.hi,1);
  bank(p,[[111,2,'aft']],v,right.a,0,b.hi,-1);
  const h=b.hi;
  stack(p,centreRow,right.a,corner,[[h,h/3],[h/3,-h/3],[-h/3,-h]],'fore','Amidships, forward');
  service(p,'linen-room-adjoining-middle-ladies-lavatory','Linen · ladies’ lavatory','linen store',ladies.a,wash.a,wash.lo,h,'aft',['shelves']);
  const bath=p.space(wash.id,'Bath · ladies’ lavatory','bathroom',box(wash.a,b.a,wash.lo,h),
    {finish:'tile',contents:['bath','wash']});
  p.door(bath,'port',wash.a+.55,.71,true);
  service(p,'middle-stewards-dressing-room','Stewardess · amidships','staff dressing room',
    ladies.a,dressing.b,dressing.lo,out,'aft',['wardrobe','wash']);
  conveniences(p,{id:ladies.id,title:'Ladies’ lavatory · amidships',outer:box(ladies.a,b.a,-h,wash.lo),
    wc:'c-central-ladies-lavatory-observed-wc-',num:5,cut:ladies.b,face:'aft',enter:'aft',at:-1.25,symbol:true});
  bank(p,[[112,3],[110,3,1],[108,3],[106,3,1],[104,3]],dressing.b,b.b,h,out,1);
  bank(p,[[105,2,1],[103,2,1],[101,3,1],[99,3],[97,2],[95,3]],ladies.a,b.b,h,out,-1);
  return {out,near,left};
}

function engine(p,{out,near,left}){
  const main=p.enclosure('engine casing'),stair=p.hole('stewards-C');
  const serviceEnd=p.enclosure('Uptake 3').a;
  const saloon=p.trace('c-maids'),band=p.trace('c-band-marconi-saloon'),short=label(p,138);
  const first=label(p,136);
  const landing=p.m.report.climbs.find(t=>t.name==='aftGrand'&&t.from==='C');
  const half=Math.max(near,Math.abs(landing.flights.at(-1).finish[1])+.08);
  const aft=saloon.a;
  const bar=p.space('c-barber','Barber’s shop','first-class barber and souvenir shop',
    box(aft,label(p,140).a,half,out),{contents:['armchair','wash','cabinet','shelves','armchair','armchair'],finish:'lino',
      note:'NARA and the 1911 plan mark the barber. Furnished plan leaves this area blank.'});
  p.door(bar,'aft',half+1.44,.841,true);
  bank(p,[[140,3,1],[138,3]],bar.b,short.b,near,out,1);
  bank(p,[[136,3],[134,3,1],[132,3],[130,3,1],[128,3],[126,3,1]],first.a,left.b,near,out,1);
  const room=p.space(saloon.id,'Maids’ and valets’ saloon','dining for passengers’ personal staff',
    box(aft,band.a,-out,-half),{skin:'oak',finish:'lino',source:'NARA 5722336 and White Star Line 1912',view:[.056,.77,-.183,-.155]});
  p.door(room,'aft',-half-.86,.824,true);
  const q=p.space(band.id,'Band and Marconi saloon','musicians’ and wireless operators’ dining room',
    box(band.a,band.b,-out,-near),{contents:['mess','cabinet'],skin:'oak',finish:'lino'});
  p.door(q,'starboard',q.b-.534,.758,true);
  bank(p,[[121,3,1],[119,3],[117,3]],band.b,p.enclosure('Uptake 3').b,near,out,-1);
  const cut=p.space('c-maids-and-valets-pantry','Maids’ and valets’ pantry','pantry',
    box(main.b,serviceEnd,-half,near),{avoid:[{a:stair.a-.12,b:serviceEnd,lo:stair.lo,hi:stair.hi+.68}],
      contents:['pantry','shelves','wash'],note:'The staff stair serves the pantry on both levels.'});
  p.door(cut,'starboard',centre(stair.a,stair.b),.753,true);
  p.door(cut,'port',centre(short.b,first.a),.683,true);
}

function aft(p,start){
  const turbine=p.enclosure('Turbine'),edge=turbine.hi;
  const linen=p.trace('c-aft-linen-store'),ser=p.trace('c-aft-service-room-beside-chief-steward');
  const prefix='aft-service-core-bath-stacks-observed-bath-';
  const bath=p.trace('c-'+prefix+'1'),wash=p.trace('c-aft-gentlemen-lavatory-observed-wc-1');
  const cut=mean(linen.b,ser.b),end=mean(linen.a,ser.a);
  const x=end-.918,y=median([ser.hi,-linen.lo,label(p,148).hi,-label(p,125).lo]);
  service(p,'chief-steward','Chief steward','chief steward’s sleeping cabin',start,x,3.74,y,'fore',['bed','wash','desk']);
  service(p,'restaurant-manager','Restaurant manager','restaurant manager’s sleeping cabin',start,x,0,3.74,'fore',['bed','wash','desk']);
  service(p,'assistant-doctor','Assistant doctor','assistant doctor’s sitting room',start,x,-2.43,0,'fore',['desk','cabinet','armchair']);
  service(p,'medical-bedroom','Doctor’s bedroom','medical staff sleeping cabin',start,x,-4.08,-2.43,'port',['bed','wash']);
  service(p,'doctor','Doctor','surgeon’s sleeping cabin',start,x,-y,-4.08,'starboard',['bed','wash','desk']);
  service(p,'aft-linen-store','Linen · aft','linen store',end,cut,-y,linen.hi,'starboard',['shelves','shelves']);
  service(p,'aft-service-room-beside-chief-steward','Aft service','stewards’ service',end,cut,ser.lo,y,'port',['cabinet','shelves']);
  const middle=p.trace('c-aft-ladies-lavatory').hi;
  for(const [s,name,lo,hi] of [[1,'gentlemen',middle,ser.lo],[-1,'ladies',linen.hi,middle]]){
    const title=(s===1?'Gentlemen’s':'Ladies’')+' lavatory · aft';
    const id='c-aft-'+name+(s>0?'-s':'')+'-lavatory';
    const r=p.space(id,title,'lavatory',box(end,cut,lo,hi),{finish:'tile',contents:['wash','wash']});
    p.door(r,'fore',s*(edge+.427),.673,true);
    const n=s>0?4:3;
    for(let i=0;i<n;i++){
      const prefix='c-aft-'+name+'-lavatory-observed-wc-'+(i+1);
      const step=(edge-middle*s)/n,z=s>0?edge:middle;
      compartment(p,prefix,title+' · WC '+(i+1),'water closet',box(cut,wash.b,z-step*(i+1),z-step*i),
        'aft',{short:'WC',finish:'tile',contents:[{kind:'wc',side:'fore',fractions:[.5]}]});
    }
  }
  const stall=p.trace('c-aft-stewards-dressing-room');
  stack(p,prefix,bath.a,bath.b,[[y,bath.lo],[bath.lo,edge],[-edge,-bath.lo],[-bath.lo,-y]],'aft','Aft');
  service(p,'aft-stewards-dressing-room','Stewards · aft','staff dressing room',bath.b,stall.b,-y,-edge,'starboard',['wardrobe','wash']);
  for(const s of [-1,1])service(p,'engine-tank-'+side(s),(s>0?'Port':'Starboard')+' engine tank','engine water tank enclosure',
    wash.b,turbine.a,Math.min(0,s*edge),Math.max(0,s*edge),null,['tank']);
  const dry=p.trace('c-restaurant-clean-linen-room'),wet=p.trace('c-restaurant-soiled-linen-room');
  const tip=mean(label(p,142).b,label(p,123).b);
  bank(p,[[148,3,1],[146,3],[144,3,1],[142,1]],bath.b,tip,edge,y,1);
  bank(p,[[127,3],[125,3,1],[123,3]],stall.b,tip,edge,y,-1);
  const cross=centre(dry.b,wet.b);
  service(p,'restaurant-soiled-linen-room','Restaurant · soiled linen','linen store',turbine.b,cross,wet.lo,edge,'fore',['shelves']);
  service(p,'restaurant-clean-linen-room','Restaurant · clean linen','linen store',turbine.b,cross,-edge,dry.hi,'fore',['shelves']);
  service(p,'restaurant-fan','Restaurant fan','ventilation machinery',turbine.b,cross,dry.hi,wet.lo,null,['ventilator']);
  service(p,'restaurant-lifts','Restaurant service lifts','food lift enclosure',cross+.97,tip,-edge+.94,edge-.8,null,[]);
}
export function upperInner(p,suites){
  forward(p);
  engine(p,middle(p));
  aft(p,suites.a);
}
