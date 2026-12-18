import {oakSuite,tandem,suiteOutfit,wardrobeSpan} from './suiteBedrooms.js';
import {LayoutConflict} from './relativeLayout.js';
import {side,box,centre,hotelDoor,median,testRun} from './accommodation.js';
import {sides,cap,row,label,paired,join,state,outsideWindows,compartment,
  conveniences,bathroomRow,fixed} from './hotel.js';
// Named rooms from NARA 5722336. Beds and service arrangements compared
// with the April 1912 Shipbuilder Fig. 2. Single-berth cells have a
// dressing table and sofa symbol. Keep the narrow returns open to the
// room as drawn. They are not separate corridors.
const letter=s=>s===1?0:1;
function wing(p,s,limits){
  const {head,a,b,c,h,j,k,w,inside,tier,outer,spine,half}=limits;
  const sign=letter(s),out=side(s),aisle=side(-s);
  const cabin=(n,shape,berths=1,opt)=>state(p,n+sign,shape,berths,opt);
  const rect=(a,b,l,h)=>box(a,b,l,h,s);
  const z=cabin(48,rect(a,b,tier,w),3);
  const y=cabin(46,rect(a,b,half,tier),3);
  hotelDoor(p,z,'fore',s*.94);hotelDoor(p,y,'fore',s*.9);
  outsideWindows(p,z,s,z.a,z.b,1);
  const fore=cabin(44,rect(c,h,tier,w),3);
  const inboard=cabin(42,row(s,[c,half],[j,half],[j,w],[h,w],[h,tier],[c,tier]),3);
  hotelDoor(p,fore,'aft',s*.91);
  hotelDoor(p,inboard,'aft',s*.83);
  const closet=compartment(p,s===1?'b-port-forward-wardrobe':'b-wardrobe-room-beside-forward-starboard-cross-passage',
    cap(s)+' wardrobe room','wardrobe room',rect(limits.bathA,j,inside,half),null,
    {contents:['wardrobe'],short:'Wardrobe'});
  p.door(closet,out,closet.b-.53,.68,true);
  outsideWindows(p,fore,s,fore.a,fore.b,1);
  p.glass(inboard,out,centre(h,j),.396,{glass:'etched',sill:1.08,height:1.043,outer:true});
  const trunk=compartment(p,'b-forward-trunk-'+s,cap(s)+' service recess','service recess',
    rect(j,k,half,w),aisle,{note:'Narrow bay with a threshold on NARA and a blind return in Fig. 2. Use inferred.'});
  const numbers=[[40,38,36],[34,32,30],[28,26,24],[22,20,18],[16,14,12]];
  for(const [i,[ot,md,inn]] of numbers.entries()){
    const [left,right]=spine[i],ends=i%2===0;
    const l=left.a,r=left.b,U=ends?'fore':'aft';
    const m=inn+sign-(s<0&&inn===12?2:0);
    const innerRoom=state(p,m,rect(l,r,inside,outer));
    const midRoom=cabin(md,ends?row(s,[l,outer],[r,outer],[r,tier],[right.a,tier],[right.a,w],[l,w]):
      row(s,[l,outer],[r,outer],[r,w],[right.b,w],[right.b,tier],[l,tier]));
    const outRoom=cabin(ot,rect(right.a,right.b,tier,w),3);
    tandem(innerRoom,U,s,'inner',outer-inside);
    tandem(midRoom,U,s,'middle',tier-outer);
    if([22,34,40].includes(ot))tandem(outRoom,U,s,'outer',w-tier);
    for(const [q,offset] of [[innerRoom,.93],[midRoom,1.07]])hotelDoor(p,q,U,s*offset);
    hotelDoor(p,outRoom,U,s*1.025);
    outsideWindows(p,outRoom,s,outRoom.a,outRoom.b,1);
    const a1=ends?l:right.b,b1=ends?right.a:r;
    p.glass(midRoom,out,centre(a1,b1),.397,{glass:'glass',sill:.98,height:1.13,outer:true});
  }
  const corner=limits.elbow;
  // The double-ended branch corridors reach window bays. Without
  // the return at the shell the cross passages lead straight to sea.
  for(const [i,[x,y]] of [[b,c],[spine[0][0].b,spine[1][0].a],[spine[2][0].b,spine[3][0].a]].entries()){
    const t=p.space('b-cross-'+s+'-'+i,cap(s)+' branch '+(i+1),'cabin access',
      rect(x,y,i===0?half:inside,w),{finish:'carpet',noWalls:true});
    p.wall(t,[x,s*w],[y,s*w]);
    p.glass(t,out,t.x,.398,{glass:'glass',sill:.998,height:1.09,outer:true});
  }
  const short=state(p,10-sign,rect(corner.a,corner.b,outer,tier));
  hotelDoor(p,short,'aft',s*1.02);
  outsideWindows(p,short,s,short.a,short.b,1);
  const point=state(p,8-sign,row(s,[corner.a,inside],[corner.c,inside],[corner.c,tier],[corner.b,tier],[corner.b,outer],[corner.a,outer]));
  hotelDoor(p,point,'aft',s*1.03);
  p.glass(point,out,centre(corner.b,corner.c),.41,{glass:'glass',height:1.08,sill:1.038,outer:true});
  const two=state(p,6-sign,rect(corner.c,head,corner.hi,tier),2);
  const one=state(p,4-sign,rect(corner.d,head,inside,corner.hi));
  hotelDoor(p,two,aisle,.5);
  hotelDoor(p,one,'aft',s*1.09);
  outsideWindows(p,two,s,two.a,two.b,2,{sill:1.047});
  // Six dark rectangles and a round light in each of the two exits
  // in st0261. Sills, opening size and precise offsets are estimates.
  const front={glass:'window',sill:1.082,height:.995,outer:true,plain:true,wellLight:true,source:'st0261'};
  p.glass(two,'fore',two.y,.637,front);
  p.glass(one,'fore',one.y,.637,front);
  const face=state(p,2-sign,rect(limits.fore,head,0,limits.core),2);
  hotelDoor(p,face,'aft',s*1.36);
  p.glass(face,'fore',face.y+s*.257,.637,front);
  const escape=p.space('b-fore-door-'+s,cap(s)+' forward exit','forward bridge deck access',
    rect(corner.d,head,limits.core,inside),{skin:'oak',finish:'lino'});
  p.door(escape,'fore',escape.y,.884,true,{wellDoor:true,flush:true,note:'Round light falls on NARA exit axis. st0261.'});
  p.door(escape,'aft',escape.y,1.076);
  const step=spine.at(-1)[0];
  // Sole exterior threshold of this lateral corridor between the triple
  // bank and B9/10. The return is on the shorter wall.
  const end=p.space('b-forward-passage-'+s,cap(s)+' ladder passage','transverse passage',rect(step.b,corner.a,inside,tier),
    {finish:'lino',skin:'cream'});
  p.door(end,out,end.x,.7,true);
  p.door(end,aisle,end.x,.706);
}
export function bridgeForward(p){
  const {trace,hole}=p;
  const lifts=hole('bow elevator'),u=hole('Uptake 1'),g=hole('grand');
  const skin=p.deck.strips.find(t=>t.name==='Bridge deck');
  const bathKey='b-bath-stack-forward-of-first-class-staircase-observed-bath-';
  const baths=trace(bathKey+1),foreKey='b-foremost-bath-stack-observed-bath-';
  const block=paired(p,48,49),next=paired(p,44,45),right=paired(p,42,43);
  const elbow=paired(p,10,9),two=paired(p,6,5),one=paired(p,4,3);
  const tail=paired(p,2,1);
  elbow.c=two.a;elbow.d=one.a;elbow.hi=two.lo;
  const labels=[[36,37,40],[30,31,34],[24,25,28],[18,19,22],[12,11,16]];
  const inner=join(labels.map(([n,k])=>paired(p,n,k)),[1,3]);
  const spine=inner.map((q,i)=>{
    const n=labels[i][2],r=paired(p,n,n+1);
    if(i%2)r.a=q.a;else if(i<4)r.b=q.b;else r.b=elbow.a;
    return [q,r];
  });
  const j=centre(baths.b,right.b),k=inner[0].a;
  const head=centre(two.b,tail.b);
  const w=Math.min(13.78,skin.width(elbow.a)-.018);
  const limits={a:lifts.a,b:block.b,c:next.a,h:next.b,j,k,w,head,spine,elbow,
    fore:tail.a,bathA:baths.a,core:u.hi,half:right.lo,inside:median(inner.map(t=>t.lo)),
    tier:median([...spine.map(t=>t[1].lo),two.hi,next.lo]),outer:median(inner.map(t=>t.hi))};
  for(const [i,[a,b]] of [[block.b,next.a],[j,k],[inner[0].b,inner[1].a],[inner[2].b,inner[3].a],[inner[4].b,elbow.a]].entries())
    testRun('B','Branch '+(i+1),a,b,.65);
  for(const s of sides)wing(p,s,limits);
  const aft=hole('Uptake 2');
  const hall=p.space('b-first-entrance','Grand Staircase · B deck','entrance hall',
    box(aft.b,lifts.a,-8.455,8.455),{skin:'oak',finish:'stars'});
  for(const s of sides){
    const lobby=p.space('b-glazed-'+s,cap(s)+' window lobby','enclosed first-class promenade',
      box(hall.a,hall.b,hall.hi,w,s),{finish:'teak',skin:'white',
        note:'Five broad lights. Compare Stuart and st0386 starboard with st0357 and st0232 port.'});
    const locations=[.054,.192,.33,.606,.882];
    for(const f of locations)p.glass(lobby,side(s),lobby.a+f*lobby.w,.84,
      {height:1.324,sill:.916,broadLight:true,glass:'glass',outer:true,plain:true});
    p.door(hall,'fore',s*4.29,2.14);
    p.door(hall,'aft',s*3.79,1.184,true);
    p.door(hall,side(s),g.a+2.91,1.52,true);
    p.door(hall,side(s),g.a-2.63,1.48,true);
    outsideWindows(p,hall,s,hall.a+3.03,hall.b-3.4,2,{height:1.39,sill:.81});
  }
  bathroomRow(p,bathKey,1,baths.a,j,u.hi,'fore','Forward');
  const b50=label(p,50);
  const lady='b-ladies-lavatory-forward-service-core';
  const ladies=trace(lady),wc='b-forward-ladies-lavatory-observed-wc-';
  const single=state(p,50,box(b50.a,u.a,ladies.hi,u.hi));
  hotelDoor(p,single,'port',.861);
  conveniences(p,{id:lady,title:'Ladies’ lavatory · forward',outer:box(b50.a,u.a,u.lo,ladies.hi),
    cut:trace(wc+1).a,wc,num:3,face:'aft',enter:'aft',at:.015,symbol:true});
  const men='b-gentlemen-s-lavatory-foremost-service-core',ref=trace(men),wcs='b-foremost-gentlemen-lavatory-observed-wc-';
  conveniences(p,{id:men,title:'Gentlemen’s lavatory · forward',outer:box(u.b,ref.b,ref.lo,u.hi),
    cut:trace(wcs+1).b,wc:wcs,num:3,enter:'fore',at:.52,symbol:true});
  const pantry=trace('b-foremost-pantry');
  compartment(p,'b-stewards-dressing-room-foremost-service-core','Forward stewards’ dressing room','staff changing room',
    box(u.b,pantry.a,u.lo,ref.lo),'starboard',{contents:['wardrobe']});
  compartment(p,pantry.id,'Forward pantry','pantry',box(pantry.a,ref.b,u.lo,ref.lo),'starboard',{contents:['pantry']});
  const f=trace(foreKey+1);
  bathroomRow(p,foreKey,1,f.a,f.b,u.hi,'fore','Foremost');
  return limits;
}

function facilities(p){
  const u=p.hole('Uptake 3'),aft=p.trace('b-gentlemen-s-lavatory-aft-service-core');
  const wc='b-aft-gentlemen-lavatory-observed-wc-';
  const service=p.trace('b-aft-service-room');
  const h=u.hi;
  // The square service corner is stepped at the partition between the
  // lavatory and pantry. The pantry trace and lobby overlap on the old
  // rectangle, so make the common wall correspond to the lobby step.
  const cut=p.trace(wc+1).b;
  const split=service.hi;
  const ref=p.trace('b-aft-pantry');
  const wash=p.space(aft.id,'Gentlemen’s lavatory · amidships','lavatory',
    [[cut,h],[aft.b,h],[aft.b,aft.lo],[cut,aft.lo]],
    {contents:[fixed('wash','fore',.09),'wash'],finish:'tile'});
  p.door(wash,'fore',1.17,.792,true);
  for(let i=0;i<4;i++){
    const t=p.trace(wc+(i+1));
    const at=j=>h-j*(h-split)/4;
    compartment(p,t.id,'Gentlemen’s WC · '+(i+1),'water closet',box(u.b,cut,at(i+1),at(i)),'fore',
      {short:'WC',contents:[fixed('wc','aft')]});
  }
  compartment(p,service.id,'Midship service room','housekeeping',box(u.b,service.b,-h,split),'starboard',{contents:['shelves']});
  const pantry=p.space(ref.id,'Midship pantry','pantry',[[service.b,-h],[aft.b,-h],[aft.b,aft.lo],
    [cut,aft.lo],[cut,split],[service.b,split]],{contents:['pantry','cabinet']});
  p.door(pantry,'starboard',pantry.x,.72,true);
  const key='b-central-bath-stacks-observed-bath-';
  const first=p.trace(key+1),second=p.trace(key+4);
  const mid=paired(p,100),fore=paired(p,102);
  const a=centre(mid.a,first.b),b=centre(fore.b,second.a);
  bathroomRow(p,key,1,first.a,a,h,'aft','Midships aft');
  bathroomRow(p,key,4,b,second.b,h,'fore','Midships forward');
  for(const s of sides){
    const t=state(p,s===1?100:99,box(a,mid.b,0,h,s),3);
    const q=state(p,s===1?102:101,box(fore.a,b,0,h,s),3);
    hotelDoor(p,t,'fore',s*1.55);
    hotelDoor(p,q,'aft',s*1.55);
  }
  const staff=p.trace('b-stewards-dressing-room-middle-service-core');
  const lady='b-ladies-lavatory-middle-service-core',wcs='b-middle-ladies-lavatory-observed-wc-';
  const vent=p.hole('Uptake 2');
  compartment(p,staff.id,'Stewards’ dressing room · midships','staff changing room',
    box(staff.a,staff.b,staff.lo,h),'port',{contents:['wardrobe','settee']});
  conveniences(p,{id:lady,title:'Ladies’ lavatory · midships',outer:box(staff.a,staff.b,-h,staff.lo),
    cut:p.trace(wcs+1).a,wc:wcs,num:3,face:'aft',enter:'aft',at:.017,symbol:true});
  // The narrow return between the two ink edges is less than a door.
  if(vent.a<staff.b)throw new LayoutConflict('B/Ladies','X','Uptake in lobby');
  const st=p.hole('stewards-B'),engine=p.hole('engine casing');
  const trunk=p.space('b-stewards-lobby','Stewards’ stairs','service staircase',
    box(st.a-.79,u.a,-h,h),{skin:'paint',finish:'lino'});
  p.door(trunk,'aft',1.99,.718,true);
  p.door(trunk,'starboard',trunk.x,.8);
  p.door(trunk,'port',trunk.x,.8);
  for(let i=0;i<3;i++){
    const a=h*(2*i/3-1),b=h*(2*(i+1)/3-1);
    compartment(p,'b-ditch-locker-'+i,'Service locker '+(i+1),'linen storage',
      box(engine.b,engine.b+1.01,a,b),'fore',{short:'L'});
  }
}

const aftNumbers=[90,88,84,82,78,76,72,70,66,64,60,58];
function suites(p,s,shared,w,inner){
  const k=side(s),n=letter(s),face=side(-s);
  for(const [i,{a,b}] of shared.entries()){
    const num=aftNumbers[i]-n,title='B-'+num;
    const wardrobe='b-'+k+'-cabin-block-aft-of-private-promenade-observed-wrr-'+(i+1);
    const obs=p.trace(wardrobe);
    const end=centre(obs.b,b-.808);
    const val=i%2;
    const bathNo=(i+1)/2;
    // Place all doors and the main access leg from the same two
    // perpendicular partitions. The bath pair is never scaled to fit.
    const deep=8.697,middle=7.492,wing=6.235;
    const r=state(p,num,row(s,[a,w],[b,w],[b,wing],[end,wing],[end,deep],[a,deep]),2,
      {skin:'cream'});
    suiteOutfit(r,num,s,deep,w);
    // NARA 5722336. Door arcs occur at EVERY joint of the ten-room
    // run. No opening through the linen store between 83/84 and 87/88.
    // H1724, H1725, H1728, st0227–9. Use the same high joinery
    // in the six photographed bedrooms. Keep the passage doors independent.
    const high=!!r.photoFit.finish;
    if(i>0&&i!==2){
      const connection=p.door(r,'aft',s*10.54,.735,true,high?{height:oakSuite.opening}:{});
      // H1729 has hinge knuckles at the left jamb, lock on the right.
      if(num===64)connection.hinge=1;
      // The companion view H1726 shows the pale reverse of the
      // opening leaf at left and B-64's closed door beyond it.
      if(num===60){
        connection.hinge=1;
        connection.photoPose={room:r.id,fraction:1};
      }
      // In H1728 the pale edge projects over the headboard. The
      // dark reverse of the connecting leaf faces the photographer.
      // The hand is inferred and still has to pass the swing test.
      if(num===58){
        connection.hinge=1;
        connection.photoPose={room:r.id,fraction:.846};
      }
    }
    if(b-end<.635)throw new LayoutConflict('B/'+title+'/access','X','Narrow suite entrance');
    p.door(r,face,centre(end,b),Math.min(.724,b-end-.069),true);
    outsideWindows(p,r,s,a,b,2,{sill:1.094});
    const closet=p.space(wardrobe,title+' · wardrobe','wardrobe room',
      box(a,end,middle,deep,s),{contents:[fixed('wardrobe','aft')],short:'Wardrobe'});
    const {span,offset}=wardrobeSpan(closet.w,r.id);
    const wardrobeDoor=hotelDoor(p,closet,k,offset,span);
    if(high)wardrobeDoor.height=oakSuite.opening;
    if(num===58){
      // H1728 has a narrower hinge jamb. The opening and opposite
      // stop stay fixed. Recompute the full leaf sweep from this pin.
      wardrobeDoor.hingeSetback=.062;
      wardrobeDoor.photoPose={room:r.id,fraction:.79};
      // H1728 has a loose chair partly across the approach to the
      // wardrobe. The leaf swings away into the wardrobe. Retain a
      // continuous strip for the .36 m walker on the bedroom side.
      wardrobeDoor.approach={room:r.id,depth:.42};
    }
    if(!val){
      const adjacent=state(p,num+2,box(a,end,inner,middle,s));
      hotelDoor(p,adjacent,'fore',s*1.076,.74);
    }else{
      const key='b-aft-'+k+'-suite-cabin-block-observed-';
      const wc=p.trace(key+'wc-'+bathNo),bath=p.trace(key+'bath-'+bathNo);
      const stub=wc.x<bath.x;
      const v=stub?a+.863:end-.863;
      const split=6.58,step=6.264;
      compartment(p,bath.id,title+' · bath','private bathroom',box(stub?v:a,stub?end:v,inner,split,s),
        k,{contents:[{kind:'bath',side:face,fractions:[.5]}],short:'Bath'});
      compartment(p,wc.id,title+' · WC','water closet',box(stub?a:v,stub?v:end,inner,step,s),
        k,{contents:[fixed('wc',face)],short:'WC'});
      const t=p.space('b-service-vestibule-'+k+'-'+bathNo,title+' · vestibule','suite circulation',
        row(s,[a,middle],[end,middle],[end,stub?split:step],[v,stub?split:step],
          [v,stub?step:split],[a,stub?step:split]),{finish:'lino',short:'Lobby'});
      p.door(t,'aft',s*centre(split,middle),.709,true);
      p.door(t,'fore',s*centre(split,middle),.709,true);

    }
  }
  const gap=shared[1].b,head=shared[2].a;
  compartment(p,'b-passage-store-'+s,cap(s)+' linen store','service store',
    box(gap,head,5.44,w,s),face,{contents:['shelves'],note:'The door symbol is visible. Storage is inferred.'});
}

function parlour(p,s,a,w,inner,end){
  const n=letter(s),out=side(s),hall=side(-s),dir=cap(s);
  // The same division appears in the 1912 Fig. 2 and the White Star
  // passenger plan. The NARA three-room suite has equal forward rooms
  // instead of the larger sitting room in both furnished drawings.
  const partition=u=>a+(end-a)*(u-299)/(885-299);
  const x=partition(435),u=partition(550),b=partition(689),outer=10.044;
  const suite={source:'The Shipbuilder VI, April 1912, Fig. 2 and White Star accommodation plan',
    status:'Revised suite arrangement'};
  const last=state(p,56-n,box(a,x,inner,outer,s),2,{...suite,skin:'oak'});
  const next=state(p,54-n,box(u,b,inner,outer,s),2,{...suite,skin:'oak'});
  suiteOutfit(last,56-n,s,inner,outer,true);
  suiteOutfit(next,54-n,s,inner,outer,true);
  for(const r of [last,next]){
    hotelDoor(p,r,hall,-.89,.815);
    // Fig. 2, forward leaf. Two tight pairs onto the private promenade.
    // They are internal lights and are independent of the exterior row.
    for(const u of r===last?[358,389]:[606,634])
      p.glass(r,out,partition(u),.576,{sill:1.086,height:1.12,glass:'glass',
        plain:true,status:'1912 Fig. 2 paired cabin lights'});
  }
  const sitting=label(p,52-n);
  const saloon=p.space(sitting.id,'B-'+(52-n)+' · parlour','private sitting room',
    box(b,end,inner,outer,s),{...suite,skin:s<0?'cream':'walnut',panelling:s<0?'white':'oak',finish:'carpet',rug:{inset:.38},
      note:'Sitting room in the private promenade suite. The table, hearth and seating are interpreted from 1912 Fig. 2.'});
  hotelDoor(p,saloon,hall,1.455,.85);
  p.door(saloon,'aft',s*(inner+1.021),.812,true);
  p.door(saloon,out,saloon.x-.279,.912,true);
  for(const sign of [-1,1])p.glass(saloon,out,saloon.x+sign*1.439,.59,{glass:'glass',height:1.36,sill:.903});
  const privateId='b-'+out+'-private-promenade-by-'+(s>0?'b52-b54-b56':'b51-b53-b55');
  const prom=p.space(privateId,dir+' private promenade','private enclosed promenade',
    box(a,end,outer,w,s),{skin:'white',panelling:'dark',finish:'teak',note:'Furnished 1912 plan, Fig. 2 and private promenade photo, Fig. 1.'});
  p.door(prom,'fore',prom.y,1.22,true,{promenadePair:true});
  // Only starboard skips the second bay from aft (Stuart, st0386).
  // st0232 and st0357 independently resolve the extra light on port.
  for(let bay=1;bay<=10;bay++){
    if(s<0&&bay===2)continue;
    p.glass(prom,out,a+bay*prom.w/10.82,.838,{height:1.36,sill:.916,broadLight:true,outer:true,plain:true,glass:'glass'});
  }
  const div=centre(x,u),rear=8.522,top=7.419;
  for(const t of [0,1]){
    const key='b-service-'+(197+n*2+t);
    const c=p.space(key,'B-'+((t===0?56:54)-n)+' · wardrobe','wardrobe room',box(t?div:x,t?u:div,rear,outer,s),
      {...suite,contents:[fixed('wardrobe',t?'aft':'fore')],short:'Wardrobe'});
    p.door(c,t?'fore':'aft',c.y,.637,true);
  }
  // Both NARA halves and Fig. 2 show a step in the dividing wall.
  // Keep that return in the passage. A straight line would add 66 cm
  // to the length of the WC and shorten its approach.
  const cut=u-.934,step=top-.663;
  const vestibule=p.space('b-service-vestibule-suite-'+out,dir+' suite passage','suite circulation',row(s,
      [x,rear],[u,rear],[u,step],[cut,step],[cut,top],[x,top]),
    {...suite,skin:'oak',short:'Lobby',finish:'lino'});
  for(const k of ['fore','aft'])p.door(vestibule,k,s*centre(top,rear),.697,true);
  const key='b-private-promenade-suites-observed-';
  compartment(p,key+'bath-'+(n+1),dir+' suite bathroom','private bathroom',box(x,cut,inner,top,s),out,
    {...suite,contents:['bath','wash'],finish:'tile'});
  compartment(p,key+'wc-'+(n+1),dir+' suite WC','water closet',box(cut,u,inner,step,s),out,
    {...suite,contents:[fixed('wc',hall)],finish:'tile'});
  return {prom,saloon};
}

function endCabins(p,s,start,w,inner){
  const n=letter(s),out=side(s),hall=side(-s);
  const a=paired(p,98),b=paired(p,96),c=paired(p,94);
  const x=centre(b.b,c.a),end=centre(b.a,a.a+2.79);
  const h=10.052,y=8.61;
  const r=state(p,98-n,row(s,[a.a,y],[a.b,y],[a.b,h],[end,h],[end,w],[a.a,w]),3,
    // White Star sheet 2. The 1/2 pair is inboard against the
    // reception room, leaving the glass clear above the single No. 3.
    {contents:[fixed('bunk',hall,0,.09),fixed('bed',out,.064,.091),'wash','wardrobe']});
  p.door(r,'fore',s*centre(y,h),.779,true);
  outsideWindows(p,r,s,a.a,end,1,{sill:1.08});
  for(const [j,k,t] of [[end,x,96],[x,start,94]]){
    const q=state(p,t-n,box(j,k,h,w,s),2);
    hotelDoor(p,q,hall,-.65);
    outsideWindows(p,q,s,j,k,1,{sill:1.089});
  }
  return {a:a.a,b:a.b,wall:y,edge:h};
}

export function bridgeSuites(p){
  facilities(p);
  const shared=join(aftNumbers.map(n=>paired(p,n)),[2]);
  const w=13.78,inner=4.512;
  const a=shared[0].a,b=shared.at(-1).b;
  const end=p.hole('Uptake 2').b;
  const edges=[];
  for(const s of sides){
    suites(p,s,shared,w,inner);
    const back=endCabins(p,s,a,w,inner);
    const fore=parlour(p,s,b,w,inner,end);
    edges.push({s,back,fore});
  }
  return {w,edges,a,b};
}
