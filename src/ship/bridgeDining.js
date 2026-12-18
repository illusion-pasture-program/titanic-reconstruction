import {side,box,centre} from './accommodation.js';
import {sides,cap,row,outsideWindows,compartment,fixed} from './hotel.js';

function secondClass(p,stop){
  const t=p.trace('b-second-smoke'),a=p.hole('aftSecond');
  const steps=p.hole('second'),entrance=p.deck.strips.find(s=>s.name==='Second-class entrance');
  const A=p.m.ship.floors.find(s=>s.d==='A').strips;
  const end=A[0].b;
  const low=entrance.a+.06,wide=A[0].width(end-.01);
  const aft=p.space('b-second-aft','Second class · after stairs','second-class entrance hall',
    box(low,end,-wide,wide),{skin:'oak',finish:'lino'});
  p.door(aft,'fore',0,.89,true);
  for(const s of sides){
    p.door(aft,side(s),a.b+1.932,.898,true);
    outsideWindows(p,aft,s,a.b+.337,a.b+1.215,1);
    p.glass(aft,side(s),aft.a+1.166,.784,{sill:.963,height:1.218,
      entranceEnd:true,glass:'window',status:s<0?'st0402':'st0257'});
  }

  const hatch=p.hole('No. 4 port'),after=p.trace('b-second-class-smoking-room-bar');
  const wash=p.trace('b-second-class-smoking-room-lavatory');
  const start=t.b-36*.3048,h=31*.3048;
  const cut=centre(after.lo,-wash.hi),y=8.402;
  const barEnd=centre(after.a,wash.a);
  const port=p.trace('b-service-smoke-port-vest');
  const star=p.trace('b-service-smoke-starboard-vest');
  const r=centre(port.a,star.a),b=centre(port.b,star.b);
  const v=p.m.houses.A.ids.get('a-after-vent-1'),u=v.hi;
  const ventilation=v.b;
  // The ventilating trunk occupies the centre of the forward wall,
  // between the two doors on both the 1911 and NARA drawings.
  const x=ventilation-1.73;
  const path=[[start,-cut],[hatch.b,-cut],[hatch.b,-h],[r,-h],[r,-u],[x,-u],[x,u],
    [r,u],[r,h],[hatch.b,h],[hatch.b,cut],[start,cut]];
  const smoking=p.space(t.id,'Second-class smoking room','smoking and card room',path,
    {skin:'oak',panelling:'oak',finish:'lino',view:[.563,.501,2.013,-.068],
      note:'The Shipbuilder, June 1911 gives 36 by 62 feet, carved oak, dark green morocco and linoleum tile. Fig. 117 is an Olympic-era view.'});
  p.space('b-ventilation','After ventilators','ventilation trunk',box(x,ventilation,-u,u),{skin:'oak'});
  p.door(smoking,'aft',0,.882,true);
  const vestibule=p.space('b-second-main','Second class · main entrance','second-class entrance hall',
    [[b,-y],[stop,-y],[stop,steps.lo],[steps.b,steps.lo],[steps.b,steps.hi],[stop,steps.hi],[stop,y],[b,y],
      [b,6.578],[r,6.578],[r,u],[ventilation,u],[ventilation,-u],[r,-u],[r,-6.578],[b,-6.578]],
    {skin:'oak',finish:'lino'});
  for(const s of sides){
    p.opening(smoking,'Y',r,s*4.088,.877,{status:'symbol'});
    const floor=s===1?after:wash;
    const annex=p.space(floor.id,s===1?'Second-class bar':'Smoking room lavatory',s===1?'bar':'lavatory',
      box(barEnd,hatch.b,cut,hatch.lo,s),{skin:'oak',finish:s===1?'cork':'tile',
        contents:s===1?['pantry','cabinet','shelves']:['wc','wash','wash']});
    p.door(annex,side(-s),start+.879,.757,true);
    const id=s===1?port.id:star.id;
    const outer=side(s);
    const vest=compartment(p,id,cap(s)+' entrance vestibule','draught lobby',box(r,b,6.578,y,s),
      null,{skin:'oak',finish:'lino'});
    p.door(vest,outer,vest.x,.832,true);
    p.door(vest,side(-s),vest.x,.832,true);
    p.door(vestibule,outer,b+1.127,.896,true);
    outsideWindows(p,vestibule,s,b+1.912,stop,1);
    outsideWindows(p,smoking,s,hatch.b+.346,r-.364,5,{sill:.981,glass:'etched'});
    p.glass(annex,'aft',annex.y,.588,{glass:'etched'});
  }
  return {smoking,vestibule};
}

function stores(p,r,back,w){
  const obs=short=>p.trace('b-restaurant-'+short);
  const pantry=obs('pantry'),galley=obs('galley'),confectionery=obs('confectionery');
  const office=obs('chef-s-office'),larder=obs('larder'),scullery=obs('scullery'),fish=obs('fish-store');
  const turbine=p.enclosure('Turbine'),shaft=p.hole('steer engineer stair port');
  const a=r.b,b=centre(pantry.b,galley.a),c=centre(galley.b,larder.a);
  const g=centre(scullery.lo,confectionery.hi),f=centre(larder.lo,fish.hi);
  const x=centre(scullery.b,office.a);
  const low=galley.lo;
  const s=p.space(pantry.id,'Restaurant pantry','restaurant pantry',box(a,b,turbine.hi,w),
    {finish:'tile',contents:[fixed('pantry','aft',.396),fixed('shelves','fore',.83),fixed('pantry','aft',.76),'cabinet','shelves','wash']});
  for(const y of [3.624,4.607])p.door(s,'aft',y,.848,true);
  outsideWindows(p,s,1,s.a,s.b,2,{sill:1.251,glass:'etched'});
  // Follow the indent at the spiral stair, the casing, and the
  // confectioner's room. Keep the entire casing out of the galley.
  const cook=p.space(galley.id,'À la carte galley','restaurant kitchen',
    [[c,g],[c,low],[turbine.b,low],[turbine.b,shaft.hi+.092],
      [b,shaft.hi+.092],[b,confectionery.lo],[confectionery.b,confectionery.lo],[confectionery.b,g]],
    {skin:'paint',finish:'tile',contents:[fixed('pantry','fore',.43),fixed('pantry','fore',.565),
      fixed('pantry','fore',.68),fixed('shelves','fore',.141),'shelves','cabinet','wash','wash'],
    note:'Casing and spiral are protected. Service counters are illustrative. Specific ranges and plumbing remain unresolved.'});
  p.door(s,'fore',4.594,.833,true);
  compartment(p,confectionery.id,'Confectionery','pastry workroom',
    box(b,confectionery.b,confectionery.lo,g),'fore',{finish:'tile',contents:['pantry','cabinet']});
  const sink=compartment(p,scullery.id,'Restaurant scullery','washing up',box(b,x,g,w),
    null,{finish:'tile',contents:['wash','wash','pantry']});
  p.door(sink,'aft',g+1.185,.709);
  const chef=compartment(p,office.id,'Chef’s office','kitchen administration',box(x,c,g,w),
    'starboard',{contents:['desk','shelves']});
  const store=compartment(p,larder.id,'Restaurant larder','cold provisions',box(c,back.a,f,w),'aft',
    {contents:['shelves','shelves']});
  compartment(p,fish.id,'Fish store','fish store',box(c,back.a,back.wall,f),'aft',
    {contents:['shelves']});
  for(const t of [sink,chef,store])outsideWindows(p,t,1,t.a,t.b,t.w>3?2:1,{sill:1.208,glass:'etched'});
  const coat=p.trace('b-service-51'),wine=obs('wine-room'),fruit=obs('fruit-and-flowers-room');
  const l=p.trace('b-chef-s-larder'),along=centre(coat.lo,wine.lo);
  const cut=centre(coat.b,wine.a),k=centre(wine.b,fruit.a),h=centre(fruit.b,l.a);
  const cloak=p.space(coat.id,'Coat and hat store','coat storage',box(coat.a,cut,along,coat.hi),
    {contents:['wardrobe'],note:'NARA label abbreviated. The adjoining recess also carries the coat and hat legend.'});
  p.door(cloak,'port',cloak.x,.716,true);
  compartment(p,wine.id,'Wine room','wine store',box(cut,k,along,coat.hi),
    'port',{contents:['shelves','shelves']});
  compartment(p,fruit.id,'Fruit and flowers','restaurant floral and fruit store',box(k,h,along,low),
    'port',{contents:['shelves']});
  compartment(p,l.id,'Chef’s larder','cold provisions',box(h,c,along,low),'fore',{contents:['shelves']});
  return {x:c,low,along,pantry:s,cook};
}

export function bridgeDining(p,mid){
  const obs=p.trace('b-restaurant'),reference=p.trace('b-service-early-restaurant-promenade');
  const old=p.trace('b-reception'),throat=p.hole('second'),engine=p.hole('engine casing');
  const {w,a:head}=mid,back=mid.edges[0].back;
  const a=throat.a,b=centre(obs.b,p.trace('b-restaurant-pantry').a);
  const extra=secondClass(p,a);
  const wall=back.wall;
  const sy=throat.hi;
  const edge=w;
  const rear=a+(b-a)*.473,span=2.385;
  const arc=Array.from({length:13},(_,j)=>{
    const k=j/6-1;
    return [rear+k*span,-wall-.9*(1-k*k)];
  });
  const jamb=old.a,shoulder=centre(p.trace('b-service-51').lo,p.trace('b-restaurant-wine-room').lo);
  const dining=p.space(obs.id,'À la carte restaurant','first-class à la carte dining',
    [[a,-sy],[a,-wall],...arc,[jamb,-wall],[jamb,shoulder],[b,shoulder],[b,edge],[a,edge],[a,sy],[throat.b,sy],[throat.b,-sy]],
    {skin:'fawn',panelling:'oak',finish:'aubusson',view:[.261,.459,1.664,-.068],
      note:'Titanic, The Shipbuilder, April 1912, Fig. 2. The port wing is the enlarged restaurant. The starboard bay projects into the café.'});
  const service=stores(p,dining,back,w);
  // The narrow return under the casing leads to the store doors. It
  // is an actual corridor, not another part of the kitchen.
  const {x,along,low}=service;
  const forward=centre(old.b,engine.a);
  const wallEnd=centre(mid.edges[0].back.b,mid.edges[1].back.b);
  const coat=p.trace('b-service-51'),fruit=p.trace('b-restaurant-fruit-and-flowers-room');
  const k=centre(p.trace('b-restaurant-wine-room').b,fruit.a);
  const passage=p.space('b-restaurant-passage','Restaurant service passage','restaurant stores passage',
    [[b,low],[k,low],[k,coat.hi],[coat.a,coat.hi],[coat.a,along],[b,along]],
    {finish:'lino',skin:'oak'});
  p.door(passage,'aft',-4.145,.843,true);
  p.door(passage,'starboard',centre(b,coat.a),.81,true);
  p.door(service.cook,'fore',-2.31,.774);
  const hall=p.space(old.id,'Restaurant reception','first-class restaurant reception',
    [[jamb,-wall],[forward,-wall],[forward,wall],[x,wall],[x,along],[jamb,along]],
    {skin:'cream',panelling:'white',finish:'tile',
      view:[.545,.322,1.289,-.052],note:'NARA shows the cross passage to the cloakrooms. Seating and the café doorway follow the April 1912 plan.'});
  p.door(hall,'aft',centre(-wall,along),1.263,true);
  p.door(hall,'starboard',x+1.11,1.43,true);
  for(const s of sides){
    p.door(hall,'fore',s*4.032,1.689,true);
    const link=p.space('b-end-passage-'+s,cap(s)+' suite passage','cabin corridor',
      row(s,[wallEnd,wall],[forward,wall],[forward,5.27],[head,5.27],[head,back.edge],[wallEnd,back.edge]),
      {finish:'carpet'});
    p.opening(link,'X',s*5.27,centre(forward,head),Math.min(.737,head-forward-.058));
  }
  p.reserve(reference.id,'The open promenade on the earlier NARA diagram is enclosed as the Café Parisien in Titanic Fig. 2.');
  const cafe=p.space('b-cafe','Café Parisien','first-class café',
    [[a,-edge],[back.a,-w],[back.a,-wall],...arc.slice().reverse(),[a,-wall]],
    {skin:'white',panelling:'cream',finish:'matting',
      source:'The Shipbuilder VI, April 1912, Figs. 2–3',status:'Plan interpretation',view:[.09,.473,-.014,-.063],
      note:'The open promenade in the earlier NARA plan is superseded here by the Titanic plan and photo.'});
  // Fig. 2 (left leaf, 3000 px wide): openings either side of the bow
  // at x ~55–165, 400–504. H1733 resolves the curved group as 1 + 3 + 1.
  const opt={sill:.946,height:1.241,glass:'glass',plain:true,
    status:'The Shipbuilder VI, Fig. 2 and H1733 · café sashes'};
  for(const [x0,x1] of [[arc[0][0]-3.027,arc[0][0]-.153],[jamb-2.903,jamb-.171]]){
    const pitch=(x1-x0)/3;
    for(let i=0;i<3;i++)p.glass(cafe,'port',x0+(i+.5)*pitch,pitch-.126,
      {...opt,sash:{left:true,right:true,bars:i===1?[.333,.667]:[.5]}});
  }
  for(let j=3;j<=8;j++)p.glazedFacet(dining,arc[j],arc[j+1],{...opt,
    sash:{left:[3,4,8].includes(j),right:[3,7,8].includes(j),bars:j===5?[1/3]:j===6?[2/3]:[]}});
  cafe.parisien={beam:cafe.lo+.55*cafe.h,bay:rear};
  outsideWindows(p,dining,1,a+.421,b-.416,10,{sill:.914,height:1.418});
  outsideWindows(p,cafe,-1,a+.75,back.a-1.875,17,{sill:.911,height:1.38});
  return {dining,cafe,hall,...extra,service};
}
