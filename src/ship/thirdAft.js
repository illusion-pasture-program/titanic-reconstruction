import {side,sides,box,centre} from './accommodation.js';
import {passenger} from './passenger.js';
import {clearJamb,shellBox,toShell} from './shellRooms.js';

const source='Shipbuilder 1911 · Plate IV aft, Table VI';
const ft=.3048;
const counterNote='Six berths printed. The counter rises steeply above the floor. Only bunks supported wholly on the compiled floor are shown. Possible raised berths under the flare remain unresolved.';
const fixtures=n=>Array.from({length:n},()=>({kind:'wash'}));

function stern(p,P){
  const y=1.245,low=1.535,h=3.115;
  // Use the AP and P, recording both readings of the counter. A dark
  // outline in plan is the overhead at C. The dashed line is much closer
  // to D deck at the floor. No artificial horizontal ledge is inserted.
  const tip=1.08,front=clearJamb(p,P-22.25*ft,'Counter');
  const first=clearJamb(p,front+.845,'Aft alley');
  const last=clearJamb(p,P-5.33*ft,'Third-class wing');
  const mid=clearJamb(p,centre(first,last),'Third-class cabins');
  const end=p.space('d3-end','Third class · aftermost centre','third-class stateroom',box(tip,front,-y,y),
    {source,finish:'cork',berths:6,short:'6 berths',contents:[{kind:'steerage',fixed:{side:'aft',fraction:.5}},
        {kind:'steerage',fixed:{side:'starboard',fraction:1}},{kind:'steerage',fixed:{side:'port',fraction:1}}],note:counterNote});
  p.door(end,'fore',0,.719,true);
  for(const s of sides){
    const id='d3-'+side(s)[0]+'-',bed=passenger(p,s,3,source);
    const shell=shellBox(p,s,tip,front,y);
    bed.room(id+'counter',6,'under the counter',shell.shape,{...shell.opt,note:counterNote,
      contents:['steerage','steerage','steerage'],layout:box(tip+.776,front,y,2.61,s)});
    p.door(p.ids.get(id+'counter'),'fore',s*2.366,.713,true);
    for(const [i,[a,b]] of [[first,mid],[mid,last]].entries()){
      const suffix=String(i+1),face=i===0?'aft':'fore';
      bed.cabin(id+'inner'+suffix,2,'inside '+suffix,a,b,low,h,face,s*1.947);
      const q=shellBox(p,s,a,b,h);
      const layout=i===0?box(a,b,h,Math.min(...q.shape.slice(2).map(t=>Math.abs(t[1]))),s):undefined;
      const r=bed.room(id+'wing'+suffix,6,'outside '+suffix,q.shape,{...q.opt,note:counterNote,layout});
      p.door(r,face,s*(i?4.205:4.143),.676,true);
    }
  }
  const service=p.space('d3-stock','Aft service enclosure','unresolved service enclosure',
    box(first+.834,last,-.66,.66),{source,finish:null,
      note:'Short marks cross the centreline. Store, stair or trunk unresolved. No new penetration.'});
  return {tip,first,last,service};
}

export function thirdAft(p,second){
  const P=p.frame.station('P'),step=p.hole('aft-third');
  const aft=stern(p,P);
  const a=P+4.182*.3048,b=second.aft,low=5.112;
  const hall=p.space('d3-saloon','Third-class entrance · aft','third-class entrance and stairs',box(a,b,-low,low),
    {source,skin:'cream',finish:'cork'});
  p.door(hall,'aft',0,1.017,false);
  const rear=aft.last+.834,washStart=aft.last+.864;
  const stallStart=clearJamb(p,step.a-.886,'Aft sanitary block');
  const stallEnd=clearJamb(p,stallStart+3.667,'End of sanitary block');
  const bath=clearJamb(p,b-1.374,'Bath lobby');
  const end=clearJamb(p,b+.819,'Third-class baths');
  for(const s of sides){
    const port=s===1,inner=side(-s),out=side(s),name=(port?'Men’s':'Women’s')+' · ';
    const key='d3-'+out[0]+'-';
    const room=(id,title,purpose,q,contents=[],opt={})=>p.space(key+id,name+title,purpose,q.shape??q,
      {finish:'tile',contents,source,...q.opt,...opt});
    p.door(hall,'fore',s*3.558,.966,true);
    const single=room('bath','After bath','bathroom',box(rear,a,.571,2.383,s),['bath']);
    p.door(single,'aft',s*1.052,.732,true);
    const closet=clearJamb(p,P+.249,'After WCs',s);
    const front=stallStart;
    const back=6.091;
    const lav=room('lav','After lavatory','communal washroom',toShell(p,s,
      [[washStart,2.383],[a,2.383],[a,low],[stallStart,low],[front,back],[closet,back]]),fixtures(4));
    p.door(lav,'aft',s*3.641,.79,true);
    p.opening(lav,'Y',a,s*3.454,.82,{status:'inferred'});
    const toilet=room('wc','After WC','water closets',shellBox(p,s,closet,front,back),
      ['wc','wc']);
    p.door(toilet,inner,centre(closet,front),.678,false);
    // Five repeated WC marks on either side of a narrow cross passage.
    // Preserve one observation of the whole block and expose the inferred
    // stall boundaries in the shared room plan.
    p.reserve(key+'stalls','Rows of WCs separated at the repeated pen strokes');
    const x1=stallStart+1.456,x2=stallEnd-1.456;
    const count=5;
    const limit=8.994;
    for(let j=0;j<count;j++){
      const h=low+(limit-low)*j/count,y=low+(limit-low)*(j+1)/count;
      for(const [k,[u,v,face]] of [[stallStart,x1,'fore'],[x2,stallEnd,'aft']].entries()){
        const n=j+1+k*count;
        const r=room('stall'+n,'WC '+n,'water closet',box(u,v,h,y,s),[
          {kind:'wc',side:k?'fore':'aft',fractions:[.5]}],{status:'Plan interpretation'});
        p.door(r,face,s*centre(h,y),.661,false);
      }
    }
    p.door(hall,out,centre(x1,x2),.674,false);
    // Common washroom and the two B marks on its forward side.
    const split=6.248,line=8.409;
    const fore=room('lav2','Forward lavatory','communal washroom',
      toShell(p,s,[[stallEnd,low],[b,low],[b,split],[bath,split]]),fixtures(2));
    p.door(hall,out,stallEnd+.557,.784,false);
    const near=room('bath2','Forward bath 2','bathroom',box(bath,end,split,line,s),['bath','wash']);
    p.door(near,'aft',s*(split+.68),.737,true);
    const far=room('bath1','Forward bath 1','bathroom',shellBox(p,s,bath,end,line),['bath']);
    p.door(far,'aft',s*(line+.689),.716,true);
  }
  return {hall,aft};
}
