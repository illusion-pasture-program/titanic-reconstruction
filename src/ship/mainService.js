import {box,centre} from './accommodation.js';
import {shellBox} from './shellRooms.js';
import {design} from './endFurniture.js';

// Service compartments between the accommodation and the long machinery
// casings. Plate IV for purpose, passenger plan for the sanitary groups.
export function mainService(p,s,x){
  const {space,wet}=s;
  const cabin=n=>p.ids.get('cabin-e-'+n);
  const origin='White Star Line · E deck, sheets 2 and 4';
  const after=x(-91),end=cabin(82).a;
  const opening=p.hole('second');
  const bar=space('barber',box(after,end,cabin(82).lo,cabin(82).hi),'aft',-5.818,[],
    'second-class barber shop',{name:'Second-class barber shop',symbol:true});
  const put=design(bar,'Barber fittings inferred from purpose');
  for(const a of [1.12,2.981]){
    put('wash',a,bar.h-.33,2);
    put('morocco',a,bar.h-1.496,2);
  }
  put('settee',bar.w-1.109,.519);
  put('shelves',bar.w-.379,bar.h-1.172,1);
  space('second-steward',box(opening.a+.172,x(-93),-5.608,-3.182),'aft',-4.247,
    ['desk','cabinet'],'second-class steward’s office',{name:'Second-class steward'});
  const bath=(key,a,b,l,h,face,at,wall='port')=>wet('bath-'+key,box(a,b,l,h),face,at,'bath',
    {name:'Bath · '+key,source:origin,contents:[{kind:'bath',side:wall}]});
  const wc=(key,a,b,l,h,face,other)=>wet('wc-'+key,box(a,b,l,h),face,centre(l,h),'wc',
    {name:'WC · '+key,source:origin,contents:[{kind:'wc',side:other,fractions:[.5]}]});
  const lav=(key,a,b,l,h,face,at)=>space('lavatory-'+key,box(a,b,l,h),face,at,['wash','wash'],'lavatory',
    {name:'Lavatory · '+key,source:origin,finish:'tile'});
  const cubicles=(key,u,v,l,h,count,face)=>{
    for(let j=0;j<count;j++)wc(key+' '+(j+1),u,v,l+(h-l)*j/count,l+(h-l)*(j+1)/count,face,face==='fore'?'aft':'fore');
  };
  // Aft bathrooms around the auxiliary passage alongside the turbine.
  const turbine=p.hole('Turbine'),entry=x(-90),gents=entry+3.064;
  const split=entry+1.524;
  for(let i=0;i<2;i++){
    const a=i?split:entry,b=i?gents:split;
    wet('aft-inboard-'+i,box(a,b,1.08,3.168),'starboard',a+.39,'bath',
      {name:'Gentlemen · bath '+(i+1),contents:[{kind:'bath',side:'fore'}],source:origin});
  }
  bath('aft 3',entry,gents,-3.168,-1.08,'aft',-1.987,'starboard');
  const closet=x(-82.81);
  lav('after gentlemen',gents,closet-1.642,-3.168,3.168,'aft',.041);
  cubicles('after gentlemen',closet-1.642,closet,-3.168,1.041,5,'aft');
  space('aft-trunk',box(closet,turbine.a,-3.056,3.056),null,null,[],'electrical trunk and store',
    {name:'Electrical trunk and store'});
  const left=cabin(69).b,right=x(-51),gate=x(-55),beyond=x(-54);
  for(let j=0;j<3;j++){
    const h=-8.34-j*1.835,l=h-1.835;
    if(j<2)bath('side '+(j+1),left,gate,l,h,'fore',h-.435,'starboard');
    else wet('side-3',shellBox(p,-1,left,gate,-h),'fore',h-.465,'bath',
      {name:'Bath · side 3',source:origin,contents:[{kind:'bath',side:'starboard'}]});
  }
  const gap=right-1.653;
  space('aft-ladies',[[beyond,-8.34],[right,-8.34],[right,-9.948],[gap,-9.948],[gap,-13.984],[beyond,-13.984]],
    'aft',-9.291,['wash'],'ladies’ lavatory',{name:'Ladies · aft',finish:'tile',source:origin});
  cubicles('ladies aft',gap,right,-13.984,-9.948,4,'aft');
  const single=cabin(68);
  space('side-cell',box(single.a,single.b,single.hi,-8.34),'fore',-8.973,['shelves'],'store or service compartment',
    {name:'Service compartment · S',note:'Subdivision present in both drawings. Use uncertain.'});
  space('ash-starboard',shellBox(p,-1,x(-38),cabin(55).a,6.99),null,null,[],'ash handling',
    {name:'Starboard ash place'});

  const aft=p.hole('Uptake 3'),mid=p.hole('Uptake 2'),fore=p.hole('Uptake 1');
  const pantry=(key,name,a,b,l,h,face,at)=>space(key,box(a,b,l,h),face,at,
    ['pantry','cabinet'],'service pantry',{name});
  pantry('stewards-pantry','Stewards’ pantry',x(-51),x(-48.42),-3.106,0,'fore',-2.283);
  for(const [i,l] of [[1,0],[2,2.26]]){
    space('steward-'+i,box(x(-51),x(-48.82),l,l+2.26),'fore',l+1.13,['cot','cot'],
      'stewards’ quarters',{name:'Stewards · four · '+i,berths:4,contents:fitFour()});
  }
  const H=cabin(48).a,stop=cabin(47).b,trunk=stop+.832,start=cabin(57).b;
  const low=5.71;
  const ladies=start+1.93,body=trunk+1.995;
  bath('ladies 1',start,ladies,-low,-3.096,'fore',-3.71,'starboard');
  bath('ladies 2',start,ladies,-3.096,-1.247,'fore',-1.69,'starboard');
  cubicles('ladies',start,ladies,-1.247,2.114,4,'fore');
  lav('ladies',ladies,H,-1.247,aft.hi,'starboard',centre(ladies,H));
  // Leave the entire 20 ft stair study and both of its landings open.
  const area=cabin(42).a;
  bath('gentlemen 1',trunk,body,-low,-3.18,'fore',-3.75,'starboard');
  bath('gentlemen 2',body+.85,area,-low,-3.18,'aft',-3.75,'starboard');
  const main=area-3.51;
  bath('gentlemen 3',main,area-1.73,-.991,1.311,'aft',.81,'starboard');
  bath('gentlemen 4',area-1.73,area,-.991,1.311,'port',area-.386,'aft');
  lav('gentlemen',main,area,1.311,mid.hi,'aft',2.026);
  const inside=cabin(38).b;
  space('aft-stewardess',box(inside,inside+1.446,-5.756,-3.19),'starboard',inside+.73,['berth','wash'],
    'stewardess’s cabin',{name:'Stewardess · midships'});
  pantry('mid-pantry','Pantry · midships',inside+1.446,mid.b,-5.756,-3.19,'starboard',mid.b-.651);

  const first=cabin(15).a,edge=fore.a-1.893;
  const aisle=edge-.854;
  const lower=-5.875;
  bath('forward ladies 1',aisle-1.887,aisle,lower,-3.201,'fore',-3.76,'starboard');
  bath('forward ladies 2',edge,fore.a,lower,-3.201,'aft',-3.76,'starboard');
  cubicles('forward ladies',edge,fore.a,-3.08,3.08,7,'aft');
  lav('forward ladies',aisle-1.887,edge,-3.201,3.08,'starboard',centre(aisle,edge));
  space('forward-stewardess',box(fore.a,first,lower,-3.201),'starboard',fore.a+.571,['berth','wash','wardrobe'],
    'stewardess’s cabin',{name:'Stewardess · forward'});
  space('linen-forward',box(cabin(11).b,fore.b,lower,-3.26),'starboard',fore.b-.651,['shelves'],
    'linen storage',{name:'Linen · forward'});
  const foot=s.rise('service-fwd'),finish=cabin(203).a;
  const ea=foot.a-.78;
  cubicles('forward gentlemen',fore.b,ea,-1.122,3.078,5,'fore');
  bath('forward gentlemen 1',fore.b,ea,-3.541,-1.122,'fore',-1.861,'starboard');
  bath('forward gentlemen 2',fore.b,ea,lower,-3.541,'fore',-4.152,'starboard');
  bath('forward gentlemen 3',foot.a,finish,foot.hi+.041,-2.807,'aft',-3.346,'starboard');
  lav('forward gentlemen',ea,finish,-2.807,3.078,'starboard',centre(foot.a,ea));
  const court=p.hole('court-side');
  pantry('court-pantry','Squash court pantry',court.a,firstEnd(p),lower,court.lo-.031,'starboard',court.a+1.552);
  return {bar};
}

function fitFour(){
  return Array.from({length:2},()=>({kind:'cot',inset:.054,fractions:[.5]}));
}
const firstEnd=p=>p.ids.get('cabin-e-201').b;
