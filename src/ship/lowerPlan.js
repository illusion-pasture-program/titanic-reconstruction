import sheet from '../../data/evidence/lower.json' with {type:'json'};
import {currentFrame} from '../../alignment/published-electric.mjs';
import {accommodation,box,centre,side} from './accommodation.js';
import {fullSpan,shellBox,toShell,assignLights} from './shellRooms.js';
import {upperDivisions} from './escapeStudy.js';
import {berthRows} from './berthRows.js';
import {design} from './endFurniture.js';
import {lowerForward} from './lowerForward.js';
import {postOffice} from './postOffice.js';
import {racquetCourt} from './court.js';
import {lowerStores} from './lowerStores.js';

function aftRooms(p,w,div){
  const {P,O,N}=div;
  const {t,body,row,axis,j,stair,door}=w;
  // The inquiry puts the accommodation between N and P. The two
  // sixes aft of P account exactly for the additional twelve on paper.
  for(const n of [1,2])p.reserve(t(n).id,'Six places in the peak on Plate V. Inquiry pp. 14 and 21 treat this end as a store.');
  for(const k of ['third-stair-landing','second-stair-landing','circulation-01','circulation-02'])
    p.reserve('g-aft-'+k,'Kept clear for access to cabins and stairs.');
  const a=p.deck.strips[0].a+.224;
  const peak=fullSpan(p,a,P);
  p.space('g-aft-stern-store','After peak · lower deck','peak store',peak.shape,
    {...peak.opt,finish:'pine',contents:['shelves','shelves','basket'],
      note:'Treated as a single store to P. No access assumed through the watertight bulkhead.'});
  const one=stair('aft-third'),two=stair('second-g'),three=stair('aft-gf');
  const end=j(t(3).b),mid=axis(6,'b'),stop=axis(7,'b');
  const recess=P+.812,inner=1.368;
  for(const [s,i,k] of [[1,3,1],[-1,4,2]]){
    const [r]=row(s,P,end,inner,'fore',[i],[],{[i]:{at:s*2.107}});
    // Stagger the pairs following the flare. A rectangular layout
    // loses a whole bunk group in the sharp after end.
    const put=design(r,r.source+' · staggered bunks inferred');
    put('cot',1.01,s>0?.379:r.h-.379,s>0?0:2,0);
    put('cot',2.287,s>0?1.751:r.h-1.751,(s>0?2:0)+s*.179,0);
    const tag='g-aft-unexpanded-service-cell-'+k;
    const cell=p.space(tag,'L · after cabins '+side(s),'possible sanitary cell',box(P,recess,0,.784,s),
      {finish:'lino',note:'Small mark beside the two-berth room. Uncertain function and dividing line.'});
    door(cell,side(s),centre(P,recess),.557);
  }
  body(5,box(recess,one.a-1.092,-.784,.784),'fore',.373);
  const run=one.a+.076,bottom=one.hi+.847;
  for(const [s,i] of [[1,6],[-1,8]]){
    row(s,run,mid,bottom,'aft',[i],[],{[i]:{face:side(-s),at:run+.414}});
    row(s,mid,stop,bottom,'fore',[i+1],[],{[i+1]:{at:s*2.678}});
  }
  const hatch=p.hole('No. 6 hatch'),walk=hatch.hi+.821;
  const a0=j(stop+.808),b0=axis(10,'b'),c0=axis(11,'b'),d0=j(c0+.814);
  for(const [s,i,k,u] of [[1,10,15,14],[-1,12,16,17]]){
    row(s,a0,b0,walk,'aft',[i]);
    row(s,b0,c0,walk,'fore',[i+1]);
    row(s,d0,O,walk,'aft',[k,u],[4.955]);
  }
  const left=t(18).a;
  body(18,box(left,hatch.a,1.093,hatch.hi),'port',left+.454);
  body(19,box(left,hatch.a,-1.171,1.093),'aft',.05);
  body(20,box(left,hatch.a,hatch.lo,-1.171),'aft',-1.599);
  for(const s of [1,-1])body(s>0?21:22,box(hatch.b,O,0,hatch.hi,s),side(s),hatch.b+.453);

  const five=p.hole('No. 5 hatch');
  const innerEnd=five.a-.884,outerEnd=j(five.a);
  for(const [s,i,k] of [[1,23,4.809],[-1,28,5.123]]){
    const main=s===1?25:26;
    row(s,O,innerEnd,0,'fore',s>0?[25,24]:[26,27],[2.62,k],{[main]:{at:s*1.037}});
    const q=toShell(p,s,[[O,k],[innerEnd,k],[innerEnd,k+1.755],[outerEnd,k+1.755]]);
    const r=body(i,q,null,null,{layout:box(O,innerEnd,k,8.1,s)});
    p.opening(r,'Y',innerEnd,s*(k+1.239),.686,{status:'symbol',side:'fore'});
  }
  const middle=outerEnd+1.969,front=j(middle+1.964);
  const alley=five.hi+.897;
  for(const [s,k,l,y,z,i] of [[1,32,30,5.178,6.782,29],[-1,34,36,5.719,7.351,38]]){
    row(s,outerEnd,middle,alley,'aft',[k,l],[y,z]);
    row(s,middle,front,alley,'fore',[k+1,l+1],[y,z]);
    const [r]=row(s,outerEnd,front,z,'fore',[i],[],{[i]:{at:s*(z+.421)}});
    if(i===38){
      const put=design(r,r.source+' · staggered bunks inferred');
      put('cot',1.06,r.h-.463,2);
      put('berth',r.w-1.109,r.h-1.514,0);
    }
  }
  const near=j(front+.776),seam=three.a-.073,far=j(t(43).b),last=j(Math.max(far+.786,t(53).a));
  const edge=three.lo-.114;
  row(1,near,seam,3.719,'aft',[42,41],[5.724,edge]);
  row(1,seam,far,4.078,'fore',[43],[edge]);
  const neck=j(t(39).b+.265,1),lip=three.hi+.045;
  const corner=three.a-.368;
  const q=toShell(p,1,[[near,8.775],[corner,8.775],[three.a-.034,lip],[neck,lip]]);
  const outer=body(39,q,'aft',9.151,{width:.583});
  const high=body(40,shellBox(p,1,neck,far+.164,lip),'fore',lip+.364,{width:.583,symbol:false});
  const slope=(w.width(neck)-w.width(near))/(neck-near);
  const put=design(outer,outer.source+' · bunk parallel to shell');
  put('cot',outer.w-1.035,w.width(neck)-outer.lo-.386-1.035*slope,2+Math.atan(slope)*2/Math.PI,0);
  design(high,high.source+' · berth inferred')('cot',high.w/2,1.045,2,0);
  const centreLine=centre(near,far),top=two.lo-.175;
  for(const [a,b,face,num] of [[near,centreLine,'aft',44],[centreLine,far,'fore',45]]){
    body(num,box(a,b,-.936,top),face,.04);
    body(num+2,box(a,b,-2.99,-.936),face,-1.953);
  }
  const aft=near+1.961,midpoint=axis(52,'a',-1),boundary=7.977;
  row(-1,near,aft,3.849,'aft',[48,49],[5.956,boundary]);
  row(-1,aft,far,4.147,'fore',[50],[boundary]);
  row(-1,near,midpoint,boundary,'aft',[51]);
  row(-1,midpoint,far,boundary,'fore',[52]);
  row(1,last,N,0,'aft',[57,56,55,54,53],[2.617,4.704,7.136,8.837]);
  row(-1,last,N,0,'aft',[58,59,60,61,62],[2.848,5.68,7.298,8.853]);
  return {P,O,N,one,two,three,near,front,far,last};
}

export function lowerPlan(m,frame=currentFrame){
  const p=accommodation(m,'G',frame,sheet.marks);
  const div=Object.fromEntries(upperDivisions('G',frame).map(t=>[t.id,t.x]));
  const w=berthRows(p,sheet,n=>'g-aft-room-'+String(n).padStart(3,'0'),n=>'lower row '+n);
  const aft=aftRooms(p,w,div);
  const stores=lowerStores(p,w,div);
  const court=racquetCourt(p,w,div);
  const mail=postOffice(p,w,div,court.court);
  const forward=lowerForward(p,w,div,court,mail);
  const plan={...p.finish(),aft,div,stores,...court,mail,forward,passages:[],thresholds:w.compare};
  const near=assignLights(plan,m.ports);
  plan.lights={near,cut:near.filter(t=>t.clearance<.042)};
  return plan;
}
