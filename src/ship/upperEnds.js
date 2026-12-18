import {centre,side,box,testRun} from './accommodation.js';
import {sides,cap,compartment,mean} from './hotel.js';
import {toShell} from './shellRooms.js';
import {PROFILE} from './hull.js';

const foot=.3048;
const source='NARA 5722336 · C deck and The Shipbuilder, June 1911';
function wing(p,s,id,title,purpose,inner,opt={}){
  const q=toShell(p,s,inner);
  return p.space(id,title,purpose,q.shape,{source,...q.opt,
    note:inner[0][0]>=PROFILE.fcStart?'Compare the dashed deck edge with the broader overhead outline. The floor follows the hull section. Positions of the fittings are estimates.':undefined,...opt});
}

function poop(p){
  const stair=p.hole('aft-third');
  const smoke=p.trace('c-3smoke'),common=p.trace('c-3general'),entry=p.trace('c-3lobby');
  const b=mean(smoke.b,common.b),a=b-36*foot,edge=PROFILE.poopEnd-.066;
  const x=entry.a,y=entry.h/2,cut=stair.hi+.082;
  testRun('C','third-class passage',cut,y,1.15);
  // The paper's transverse wall at the heads of the side passages
  // would cross the aft end of the signed cut. Return it at the cheek
  // of the opening, preserving the full flight and both doors.
  const lobby=p.space(entry.id,'Third class · after entrance','third-class stair lobby',
    [[stair.a,-cut],[x,-cut],[x,-y],[edge,-y],[edge,y],[x,y],[x,cut],[stair.a,cut]],
    {finish:'lino',skin:'white',source,
      note:'The stair opening extends aft of the paper lobby by about 1.1 m. The return at each cheek is inferred.'});
  for(const s of sides){
    const port=s===1,r=wing(p,s,port?smoke.id:common.id,port?'Third-class smoking room':'Third-class general room',
      port?'third-class smoking and social room':'third-class social room',
      [[a,0],[stair.a,0],[stair.a,cut],[x,cut],[x,y],[b,y]],
      {skin:port?'oak':'white',finish:'cork',view:[.14,s>0?.085:.915,s*1.05,-.091],
        note:'36 by 38 ft nominal. Pine and white enamel in the general room, oak in the smoking room. Furniture inferred from Fig. 119.'});
    // Only the outer return of the shallow canopy closes at the
    // break. Keep an open passage on either side of the entrance.
    const sideWidth=p.deck.strips[0].width(edge);
    p.wall(lobby,[edge,s*(sideWidth-1.556)],[edge,s*(sideWidth-.015)],'paint');
    p.opening(r,'Y',x,s*centre(cut,y),.82,{status:'symbol'});
    p.door(lobby,'fore',s*(y-.724),.954,true,{flush:true});
    // The round grilles on the front of the entrance lie on opposite
    // sides of the centre plane in st0257 (+1.31) and st0402 (-1.18).
    p.glass(lobby,'fore',s*1.268,.414,{round:true,barred:true,glass:'window',
      sill:1.384,height:.414,status:'st0257 and st0402'});
    p.door(lobby,side(s),centre(edge,b),1.235,true);
    p.glass(r,'fore',s*(y+1.46),.69,{sill:1.01,height:1.28,glass:'glass'});
    p.glass(r,'fore',s*(y+3.18),.69,{sill:1.01,height:1.28,glass:'glass'});
    const id=port?'c-aft-store':'c-plumber',t=p.trace(id),h=port?t.lo:-t.hi;
    const store=wing(p,s,id,port?'After store':'Plumber’s store',port?'deck store':'plumber and engineer supplies',
      [[t.a,h],[a,h]],{contents:['shelves','cabinet']});
    p.door(store,'aft',s*(h+.568),.708,true);
    if(port)p.door(r,'aft',1.675,.817,true,{note:'Emergency door'});
  }
  const bar=p.trace('c-3bar');
  const counter=wing(p,1,bar.id,'Third-class bar','bar service',[[b,bar.lo],[bar.b+.069,bar.lo]],
    {contents:['pantry','cabinet','shelves'],skin:'oak'});
  p.door(counter,'starboard',counter.x,.792,true);
}

function library(p,start){
  const t=p.trace('c-library'),step=p.hole('aftSecond'),front=p.hole('second');
  const s=p.trace('c-second-aft'),q=p.trace('c-second-entrance');
  const vent=p.m.houses.B.ids.get('b-ventilation');
  const y=29*foot,h=vent.hi,w=p.hole('No. 4 port'),near=w.lo-.155;
  // Rectangular part of the library is nominally 40 ft by 58.
  // The after entry returns around the central door. Compare the two
  // readings of the forward wall rather than adopting a skew quadrangle.
  const b=centre(centre(t.b,q.a),centre(t.a,s.b-.82)+40*foot),a=b-40*foot;
  const door=a+mean(t.ring[13][0]-t.ring[12][0],t.ring[14][0]-t.ring[0][0]);
  const cut=vent.a+.023;
  const r=p.space(t.id,'Second-class library','library, reading and writing',
    [[a,-near],[w.b,-near],[w.b,-y],[b,-y],[b,-h],[cut,-h],[cut,h],[b,h],[b,y],
      [w.b,y],[w.b,near],[a,near],[a,h],[door,h],[door,-h],[a,-h]],
    {source,skin:'cream',finish:'aubusson',view:[.185,.541,.289,-.069],
      note:'40 by 58 feet. Paired windows, mahogany dado, pale upper panels, forward bookcases and a carpet from Figs. 115–116. Seat positions are inferred.'});
  const after=p.m.ship.floors.find(f=>f.d==='B').strips.find(t=>t.name==='Second-class entrance');
  const base=step.a,back=PROFILE.bridgeStart,wide=after.width(back)-.077,heel=after.width(base);
  const hall=p.space(s.id,'Second class · after entrance','second-class entrance hall',
    [[base,-heel],[back,-wide],[back,-near],[a,-near],[a,-h],[door,-h],[door,h],[a,h],[a,near],
      [back,near],[back,wide],[base,heel]],{skin:'oak',finish:'lino',source});
  p.opening(r,'Y',door,0,.978,{status:'symbol'});
  const passage=p.space(q.id,'Second class · forward entrance','second-class entrance hall',
    [[b,-y],[front.a,-y],[front.a,front.lo],[front.b+.091,front.lo],[front.b+.091,front.hi],
      [front.a,front.hi],[front.a,y],[b,y]],{skin:'oak',finish:'lino',source});
  p.space('c-vent','Library ventilators','ventilation trunk',box(cut,b,-h,h),
    {skin:'cream',note:'The forward wall follows the NARA lobby. The after wall aligns to the trunk above.'});
  for(const sign of sides){
    const face=side(sign);
    p.door(hall,face,back+1.386,.933,true);
    p.door(passage,face,b+1.032,.983,true);
    p.door(passage,face,b+3.285,.955,true);
    p.opening(r,'Y',b,sign*(h+.884),.951,{status:'symbol'});
    for(let i=0;i<3;i++){
      const pos=w.b+(b-w.b)*(i+.5)/3;
      for(const j of [-1,1])p.glass(r,face,pos+.517*j,.877,{sill:1.027,height:1.225,glass:'glass'});
    }
    const exit=p.space('c-2-gate-'+side(sign),cap(sign)+' screen','sheltered promenade entrance',
      box(back,back+.149,near,p.deck.strips[0].width(back),sign),{noWalls:true});
    const screen=back+.115;
    p.wall(exit,[screen,sign*near],[screen,sign*p.deck.strips[0].width(screen)]);
    // Panel centred under the ladder. Leave the head against the deck
    // edge and locate the doorway near the shell as drawn on the plan.
    p.opening(exit,'Y',screen,sign*(near+4.26),.982,{status:'symbol'});
    const end=p.space('c-second-front-'+side(sign),cap(sign)+' class division','class boundary',
      box(start-.136,start,7.082,8.38,sign),{noWalls:true});
    const low=p.ids.get('c-chief-steward').hi;
    const high=sign>0?p.ids.get('cabin-c-102').lo:-p.ids.get('c-aft-surgery-beside-c93').hi;
    p.wall(end,[start,sign*low],[start,sign*high]);
    p.opening(end,'Y',start,sign*centre(low,Math.min(8.376,high)),.844,{status:'symbol'});
  }
}

function forecastle(p){
  const a=p.trace('c-fwd-lamp'),cook=p.trace('c-crew-galley'),mess=p.trace('c-seamen');
  const greaser=p.trace('c-greaser'),lamp=p.trace('c-lamp-keeper');
  const up=p.hole('forward-third port'),heat=p.hole('fire-p'),star=p.hole('fire-s');
  const x=mean(a.a,p.trace('c-firemen').a),part=mean(a.b,cook.a),turn=mean(mess.b,greaser.b);
  const tip=mean(lamp.b,p.trace('c-deckmen').b),end=mean(cook.b,mess.a),width=up.hi+.259;
  const inner=mean(cook.lo,-p.trace('c-firemen').hi);
  const over=Math.max(heat.hi,-star.lo)+.188;
  testRun('C','forecastle ladder approach',x,up.a,.85);
  const small=wing(p,1,a.id,'Lamp room','lamp maintenance and storage',[[x,width],[part,width]],
    {contents:['shelves','cabinet','shelves']});
  p.door(small,'aft',width+.79,.788,true);
  // Both stairs have a return around the opening. At the head of the
  // firemen's ladders an internal way between galley and mess keeps
  // access to the aft end clear.
  const clear=up.b+.17,fire=heat.a-.62;
  const galley=wing(p,1,cook.id,'Crew galley','preparing meals for the crew',
    [[part,width],[clear,width],[clear,inner],[fire,inner],[fire,over],[end,over]],
    {finish:'tile'});
  p.opening(galley,'X',inner,centre(clear,fire),.797,{status:'symbol'});
  const feed=wing(p,1,mess.id,'Seamen’s mess','meal room for seamen',
    [[end,over],[heat.b+.061,over],[heat.b+.061,inner],[greaser.a,inner],[greaser.a,mess.ring[3][1]],[turn,mess.ring[3][1]]],
    {finish:'lino'});
  p.opening(feed,'X',inner,heat.b+1.448,.784,{status:'symbol'});
  const crew=wing(p,1,'c-deckmen','Deck hands','two deck hands’ sleeping cabin',[[turn,mess.ring[3][1]],[tip,mess.ring[3][1]]],
    {contents:['bunk','wash','wardrobe'],note:'Provisional reading of the two deck men label.'});
  p.door(crew,'fore',mess.ring[3][1]+.74,.733,true);
  const f=star.a-.562,head=star.b+.132;
  const firemen=wing(p,-1,'c-firemen','Firemen’s mess','meal room for stokers',
    [[x,width],[clear,width],[clear,inner],[f,inner],[f,over],[head,over],[head,inner],[greaser.a,inner]],
    {finish:'lino',view:[.93,.888,-2.672,-.18]});
  p.opening(firemen,'Y',f,centre(star.hi,star.lo),.881,{status:'inferred'});
  for(const at of [centre(clear,f),centre(head,greaser.a)])p.opening(firemen,'X',-inner,at,.772,{status:'symbol'});
  const g=wing(p,-1,greaser.id,'Greasers’ mess','meal room for engine greasers',[[greaser.a,inner],[turn,inner]],
    {finish:'lino',contents:['mess','cabinet']});
  p.door(g,'port',g.x,.781,true);
  const l=wing(p,-1,lamp.id,'Lamp trimmer and storekeeper','crew sleeping cabin',[[turn,-lamp.hi],[tip,-lamp.hi]],
    {contents:['bunk','wash','wardrobe']});
  p.door(l,'port',l.x,.724,true);
  for(const s of sides){
    const y=up.lo-.178;
    const wall=p.space('c-fore-vest-'+side(s),cap(s)+' forward third-class entry','third-class access',
      box(x,clear,y,width,s),{finish:'lino',skin:'white'});
    p.door(wall,'aft',s*centre(y,width),1.236,true,{flush:true});
    p.door(wall,side(-s),centre(x,up.a),.783,true);
  }
  const first=p.hole('No. 1 hatch'),a1=p.trace('c-hospital-p'),a2=p.trace('c-hospital-s');
  const h=first.hi,begin=mean(a1.a,a2.a),line=mean(a1.b,a2.b),mid=p.trace('c-fan-fore');
  for(const [s,id] of [[1,a1.id],[-1,a2.id]]){
    const r=p.space(id,cap(s)+' hospital','isolation cabin',box(begin,line,0,h,s),
      {source,contents:['berth','wash'],finish:'tile'});
    p.door(r,side(s),r.x,.722,true);
  }
  const candy=p.trace('c-candy');
  // Both plans leave a centreline recess in front of the mast. Keep
  // clear of the pole as its centre shifts aft up through this store.
  const mastClear=p.m.poles.fore.r+.103;
  compartment(p,candy.id,'Candy store','confectionery store',box(line,candy.b,mastClear,h),'port',
    {source,contents:['shelves','cabinet'],note:'Name is clearer in the 1911 plan. Contents are inferred.'});
  const surgery=p.space('c-surgery','Forward surgery','medical treatment room',
    box(line,mid.a,-h,p.trace('c-surgery').hi),{source,contents:['cabinet','wash','shelves'],finish:'tile'});
  p.door(surgery,'starboard',surgery.x,.782,true);
  // Reserve the transverse centre stair on both drawings. The accepted
  // structure lacks a floor cut here. Do not introduce a false through route.
  p.space('c-centre-stair','Centre stair · unresolved','unresolved ladder reservation',
    box(candy.b,mid.a,surgery.hi,h),{source,noWalls:true,note:'No verified D opening yet.'});
  const fan=p.space(mid.id,'Forecastle fan','ventilation machinery',box(mid.a,mid.b,-h,h),
    {source,contents:['ventilator']});
  p.door(fan,'starboard',fan.x,.721,true);
  const shop=p.space('c-carpenter','Carpenter’s shop','carpentry workshop',box(mid.b,first.a,-h,h),
    {source,contents:['cabinet','shelves','staffTable']});
  p.door(shop,'port',shop.x,.77,true);
}

export function upperEnds(p,first){
  poop(p);
  library(p,first.a);
  forecastle(p);
}
