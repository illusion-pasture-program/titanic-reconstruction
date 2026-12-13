import sheet from '../../data/evidence/upper-ends.json' with {type:'json'};
import weather from '../../data/evidence/weather-decks.json' with {type:'json'};
import {sectionCentres,shellBreadth,toElevation} from './sidelights.js';
import {xFwd,PROFILE} from './hull.js';
import {SHIP} from './shipDef.js';
import {LayoutConflict} from './relativeLayout.js';
import {sight} from './bridgePlan.js';

const {foreFrames:frames,stuart}=sheet;
const forward=weather.stuart.find(t=>t.id==='starboard-white-bow-side-round-opening-row');
const fraction=(a,b,i)=>a+(b-a)*i;
const axis=frame=>[
  [95,frame.station('C')],[114,frame.station('B')],[134,frame.station('A')],[157,SHIP.lengthBP]
];
function station(controls,no){
  const k=n=>n===157?12099:frames.at[n-frames.start];
  const j=controls.findIndex(([n])=>n>no);
  if(j<1||!k(no+1))throw new LayoutConflict('C/fore lights','X','No frame at '+no);
  const [a,left]=controls[j-1],[b,right]=controls[j];
  if(!(right>left))throw new LayoutConflict('C/fore lights','X','Forward station order');
  const u=(k(no)+k(no+1))/2;
  return fraction(left,right,(u-k(a))/(k(b)-k(a)));
}

// A straight line on B gives the longitudinal projectivity. On C the
// white plating runs back to the centreline at the stem. A projectivity
// on a plane has two more coefficients for that transverse change. Set
// those at the bridge corner and stem. Roll and change of camera height
// are neglected. Use as a check on frame assignments only.
export function forecastleSight(bridge,frame,corner=stuart.bridgeCorner){
  const [r,s,t]=bridge.filter(v=>v.control);
  const U=r.u,V=s.u,W=t.u,a=r.model,b=s.model,c=t.model;
  const k=(W-V)/(V-U)*(b-a)/(c-b);
  const A=corner,B=stuart.stem;
  const height=x=>frame.level('C',x)+sectionCentres.C;
  const x1=PROFILE.bridgeEnd,x2=xFwd(height(SHIP.lengthBP));
  const breadth=x=>shellBreadth(x,height(x));
  const mid=breadth(SHIP.lengthBP/2);
  const f=(u,x)=>(W-u)*(a-x)+k*(u-U)*(c-x);
  const g=f(A,x1)/(mid-breadth(x1)),h=f(B,x2)/mid;
  return u=>{
    let lo=x1,hi=x2;
    for(let j=0;j<40;j++){
      const x=(lo+hi)/2;
      const diff=f(u,x)-fraction(g,h,(u-A)/(B-A))*(mid-breadth(x));
      if(diff>0)lo=x;else hi=x;
    }
    return (lo+hi)/2;
  };
}
function make(frame,x,u,w,b,kind,row){
  const h=sectionCentres.C,z=frame.level('C',x)+h;
  const y=shellBreadth(x,z);
  const slope=(shellBreadth(x+.08,z)-shellBreadth(x-.08,z))/.16;
  const id='C-photo-'+u,path='C/'+row+'/'+id;
  if(z+b/2+.09>=frame.level('B',x)||y<.5)throw new LayoutConflict(path,'Z','No shell for light');
  const [U,V]=toElevation([x,z]);
  return {id,path,x,y,z,d:'C',h,w,b,rx:w/2/Math.hypot(1,slope),rz:b/2,
    kind,row,u:U,v:V,source:stuart.source,photoU:u};
}

export function endLights(ports,frame,bridge){
  const end=PROFILE.fcStart;
  const retired=ports.filter(q=>q.d==='C'&&(q.x>end||q.x>PROFILE.bridgeStart&&q.x<PROFILE.bridgeStart+84*.3048));
  const keep=ports.filter(t=>!retired.includes(t));
  const fore=forecastleSight(bridge,frame),ties=axis(frame);
  const controls=bridge.filter(q=>q.control);
  const side=sight(...controls.map(q=>q.u),...controls.map(q=>q.model));
  const fitted=[];
  const both=(q,reference)=>{
    for(const sign of [-1,1])fitted.push({...q,side:sign,y:sign*q.y,mirrored:sign>0,
      comparison:sign<0?{station:reference,delta:q.x-reference}:null});
  };
  for(const [i,[u]] of forward.points.entries()){
    const no=frames.lightAfter[i];
    const q=make(frame,station(ties,no),u,12*.0254,12*.0254,'round','forecastle');
    both({...q,afterFrame:no},fore(u));
  }
  // Stuart shows two groups of eight and four tall lights, then
  // two small ones. The sheltered promenade was 84 feet long.
  const plate=retired.filter(q=>q.x<end&&q.side<0);
  if(plate.length!==14)throw new LayoutConflict('C/promenade','X','Missing elevation controls');
  for(const [i,u] of [...stuart.slidingWindows,515,532].entries()){
    const x=i<8?fraction(plate[0].x,plate[7].x,i/7):i<12?
      fraction(plate[8].x,plate[8].x+12*.3048,(i-8)/3):plate[i].x;
    both(make(frame,x,u,i<12?.624:.308,i<12?1.203:.308,i<12?'box':'round','second-class promenade'),side(u));
  }
  return {keep,fitted,retired};
}
