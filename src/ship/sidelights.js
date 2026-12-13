import survey from '../../data/evidence/shell-ports.json' with {type:'json'};
import {macroReceipt,interpolate} from '../../alignment/profile-datum.mjs';
import {SHIP} from './shipDef.js';
import {X_STERN,X_BOW,hullTop,outerHalfBreadth} from './hull.js';
import {macroFrame,LayoutConflict} from './relativeLayout.js';

const {stations,keel,scale}=macroReceipt.calibrated.profileIII;
const IN=.0254;
const rev=stations.map(([u,x])=>[x,u]);
const name=label=>label==='aft perpendicular'?'AP':label==='forward perpendicular'?'FP':label.split(' ')[1];
const axis=frame=>stations.map(([u,,label])=>{
  const id=name(label);
  return [u,id==='AP'?0:id==='FP'?SHIP.lengthBP:frame.station(id),id];
});

// Fig 14, p0211_fig_14.jpg, vertical section at the shell. Measure ratios
// within each storey so the scale and tilt of this separate scan divide out.
// Sill centres are fixed offsets from the deck, NOT fractions of live height.
const rise=(a,b,centre,feet)=>(a-centre)/(a-b)*feet*12*IN;
export const sectionCentres={
  C:rise(249,30,107,9),Dhigh:rise(504,249,318,10.5),Dlow:rise(504,249,374,10.5),
  E:rise(722,504,572,9),F:rise(928,722,791,8.5)
};
export function toElevation([x,z]){
  const u=interpolate(rev,x);
  return [u,interpolate(keel,u)-scale*z];
}

// Classify in paper space. The return value is a proposed *clear* size.
// Plate III's strokes are too thick to measure the openings directly.
// In particular, a symbol drawn as a box may instead be a shutter or coaling port.
function family(d,u,v,symbol){
  const box=symbol==='box';
  const form=(row,h,w,b=w,kind=box?'box':'round')=>({row,h,w:w*IN,b:b*IN,kind});
  if(d==='C'){
    // 22 x 17 in oval, Shipbuilder pp. in scans p0285 and p0300.
    if(u>3200&&u<8550)return form('C cabins',sectionCentres.C,17,22,'oval');
    return form('C ends',sectionCentres.C,box?21:12);
  }
  if(d==='D'){
    if(u>4000&&u<7150){
      if(v<2140)return form('D upper',sectionCentres.Dhigh,16);
      return form('D lower',sectionCentres.Dlow,19);
    }
    // The single row rises toward the second-class accommodation, drops to
    // a distinct line again ahead of the first-class reception room.
    if(u<4000)return form('D aft',interpolate([[846,1.68],[1480,1.77],[2550,2.36],[3140,2.47],[4000,2.47]],Math.max(u,846)),12);
    return form('D forward',interpolate([[7415,2.02],[9100,2.11],[10300,1.85]],u),15);
  }
  // The lower aft rows step up relative to the midship section at the
  // after peak (approx. 30 cm on E, 40 on F). Keep that trend separate.
  const end=Math.max(0,Math.min(1,(2552.1-u)/(2552.1-1269.15)));
  if(d==='E')return form('E',sectionCentres.E+.20*end,12);
  if(d==='F')return form('F',sectionCentres.F+.30*end,box?17:12);
  return form('G',u<5000?1.93:1.71,11);
}

export function shellBreadth(x,z){
  const width=outerHalfBreadth(x,z);
  return width+Math.min(.038,width*(x>=0&&x<6?.137:.007));
}

// Side profile is the starboard view. The port repeat is a separate,
// explicitly inferred instance, so a correction to one need not move both.
export function sidelights(frame=macroFrame(),breadth=shellBreadth){
  const controls=axis(frame),list=[];
  for(const [d,marks] of Object.entries(survey.decks)){
    for(const [index,[u,v,symbol]] of marks.entries()){
      const i=Math.max(1,Math.min(controls.length-1,controls.filter(([t])=>u>=t).length));
      const [a,b]=controls.slice(i-1,i+1);
      const bay=a[2]+'–'+b[2],id=d+'-'+String(index+1).padStart(3,'0');
      const path=bay+'/'+d+'/sidelight '+id;
      const fail=(axis,reason)=>{throw new LayoutConflict(path,axis,reason);};
      if(!(b[1]>a[1]))fail('X','Reversed stations');
      const f=family(d,u,v,symbol);
      // The printed pairs wander by up to 4.5 pixels. Both centres vote
      // once for a common column. Keep the isolated square independent.
      const pair=d==='D'&&u>4000&&u<7150&&symbol!=='box'
        ?marks.find(([other,t])=>Math.abs(other-u)<7&&Math.abs(t-v)>20):null;
      const column=pair?(u+pair[0])/2:u;
      const fraction=(column-a[0])/(b[0]-a[0]);
      const x=a[1]+fraction*(b[1]-a[1]),low=frame.level(d,x),z=low+f.h;
      const high=frame.level(String.fromCharCode(d.charCodeAt(0)-1),x);
      if(!(x>X_STERN&&x<X_BOW))fail('X','Beyond ship ends');
      if(!(low<z-f.b/2&&z+f.b/2+.09<high&&z+f.b/2<hullTop(x)))fail('Z','No clear shell between decks');
      const width=breadth(x,z);
      if(!(width>.35))fail('Y','Beyond shell');
      const slope=(breadth(x+.08,z)-breadth(x-.08,z))/.16;
      const rx=f.w/2/Math.hypot(1,slope),rz=f.b/2;
      const ink=[interpolate(stations,u),(interpolate(keel,u)-v)/scale];
      const row={...f,id,path,bay,fraction,d,x,z,rx,rz,u,v,symbol,ink,extrapolated:fraction<0||fraction>1};
      for(const side of [-1,1])list.push({...row,y:side*width,side,mirrored:side>0});
    }
  }
  for(const [j,p] of list.entries()){
    if(p.mirrored)continue;
    for(let i=j+2;i<list.length&&list[i].d===p.d&&list[i].x-p.x<1.3;i+=2){
      const q=list[i];
      if(Math.abs(q.z-p.z)<p.rz+q.rz+.05&&q.x-p.x<p.rx+q.rx+.05)
        throw new LayoutConflict(p.path,'X','Rim overlaps '+q.id);
    }
  }
  return list;
}
