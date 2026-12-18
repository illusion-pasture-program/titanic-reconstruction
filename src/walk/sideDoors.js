// The opening replaces steel on both faces. Outer posts and butt
// straps can be read in st0406. The shapes inside, including lever
// proportions, are a reconstruction. No assumption of an open door.
import {ShapeUtils,Vector2} from 'three';

export function rounded(x,y,w,h,r){
  const p=[];
  for(let i=0;i<4;i++){
    const u=x+(i===1||i===2?-1:1)*(w*.5-r),v=y+(i>=2?-1:1)*(h*.5-r);
    for(let j=0;j<=5;j++){
      const a=(i+j/5)*Math.PI/2;
      p.push([u+r*Math.cos(a),v+r*Math.sin(a)]);
    }
  }
  return p;
}
const corners=(p,gap=0)=>rounded(0,p.h*.5,2*(p.rx+gap),p.h+2*gap,.098+gap);
export const sideContour=(p,depth=0)=>corners(p).map(([x,z])=>p.rim(x,z,depth));

export function closedGangway(b,p){
  const {rx:w,h,hinge:s,rim:P,panes}=p;
  const surface=(path,d)=>path.map(([x,z])=>P(x,z,d));
  const edge=(d,o)=>surface(corners(p,o),d);
  const frame=[[0,0],[.028,.041],[.033,.035],[.033,-.019],[.009,-.029],[-.101,-.029],[-.114,-.016],[-.114,.055],[-.097,0]];
  for(let j=1;j<frame.length;j++)b.loft(['','iron','gunmetal','iron','iron',p.rubber?'rubber':'steel',
    'steel','cream','white'][j],edge(...frame[j-1]),edge(...frame[j]));
  const glass=[];
  for(let j=0;j<panes;j++){
    const cx=(j-(panes-1)/2)*.498;
    const hole=off=>rounded(cx,h-.554,.381+off,.629+off,.062+off*.5);
    const shape=hole(0);
    glass.push(shape);
    for(const [a,c,f] of [[-.065,-.083,'paint'],[.019,.034,'iron']]){
      b.loft(f,surface(hole(.079),a),surface(hole(.058),c));
      b.loft(f,surface(hole(.058),c),surface(shape,c));
    }
    b.loft('brass',surface(shape,-.083),surface(shape,.034));
    const ids=[];
    for(let k=2;k<shape.length;k++)ids.push(0,k-1,k);
    b.face('screenGlass',surface(shape,-.018),1,null,ids);
  }
  const panel=corners(p,-.016);
  const xy=path=>path.map(pt=>new Vector2(...pt));
  const faces=ShapeUtils.triangulateShape(xy(panel),glass.map(xy)).flat();
  const path=panel.concat(...glass);
  b.face('iron',surface(path,.019),1,null,faces);
  b.face('white',surface(path,-.065),1,null,faces);
  b.loft('steel',edge(-.065,-.016),edge(.019,-.016));
  // Knuckles and hinge straps outside. The small throw and outline
  // approximate the dark lugs. Both hinges stay on the same pintle line.
  const rod=(key,a,c,r,n=9)=>b.rod(key,P(...a),P(...c),r,n,r,1,true);
  const pin=(x,z,d,k,material,r)=>rod(material,[x,z,d],[x,z,k],r);
  for(const z of [.288,h-.412]){
    const x=s*(w+.014);
    rod('gunmetal',[x,z-.134,.08],[x,z+.134,.08],.045,13);
    for(const sign of [-1,1]){
      const y=z+sign*.063;
      for(const t of [1,-1]){
        const u=x+s*t*.19;
        b.beam('iron',P(x,y,.071),P(u,y,t===1?.018:.043),.049,.062);
        pin(u,y,t===1?0:.026,t===1?.045:.07,'steel',.019);
      }
      rod('iron',[x,y-.027,.08],[x,y+.027,.08],.054);
    }
    pin(x,z,.072,.127,'steel',.022);
  }
  for(const t of [-1,1]){
    for(let j=0;j<16;j++)pin(t*(w-.08),.134+j*(h-.27)/15,.018,.03,'gunmetal',.014);
    const x=t*(w-.114);
    b.beam('paint',P(x,.131,-.078),P(x,h-.131,-.078),.061,.042);
    for(const z of [.252,h-.252])pin(x,z,-.087,-.121,'iron',.014);
  }
  for(const z of [.11,h-.104])b.beam('paint',P(-w+.137,z,-.081),P(w-.137,z,-.081),.073,.045);
  for(const z of [.373,1.03,h-(panes?.169:.238)]){
    const x=-s*(w-.139);
    pin(x,z,-.064,-.135,'iron',.061);
    pin(x,z,-.128,-.165,'brass',.027);
    const rise=panes&&z>1.5?.04:-.108;
    const lever=u=>[x+s*.27*u,z+rise*u,-.146];
    rod('gunmetal',lever(0),lever(.87),.019);
    rod('brass',lever(.6),lever(1),.025);
    const catchX=-s*(w+.032);
    b.beam('steel',P(x,z,-.126),P(catchX,z,-.123),.026,.052);
    b.beam('gunmetal',P(catchX,z-.052,-.117),P(catchX,z+.052,-.117),.037,.055);
    for(const u of [-.044,.044])pin(catchX,z+u,-.132,-.149,'iron',.008);
  }
  // Projecting lever sockets and the short jamb grabs seen at the
  // edge of the opening in st0407. Their exact use is uncertain.
  for(const z of [.671,1.186]){
    const x=s*(w+.044);
    rod('paint',[x,z,-.18],[x,z+.246,-.18],.014);
    for(const h of [z,z+.246]){
      pin(x,h,-.112,-.18,'paint',.014);
      pin(x,h,-.097,-.12,'steel',.031);
    }
  }
  const sill=p.sill;
  for(const t of [-1,1]){
    const x=t*(w+.049);
    b.beam('white',P(x,.016,-.113),P(x,h-.061,-.113),.035,.046);
    for(let j=0;j<11;j++)pin(x,.17+j*(h-.34)/10,-.132,-.14,'steel',.009);
  }
  b.beam('iron',P(-w-.043,-sill/2,-.143),P(w+.043,-sill/2,-.143),.101,sill+.015);
  b.beam('brass',P(-w-.059,.017,-.147),P(w+.059,.017,-.147),.129,.023);
  for(const dz of [.116,.154,.189])rod('steel',[-w,.03,-dz],[w,.03,-dz],.0035,6);
  return sideContour(p);
}

export function stowedLadder(b,{x,w,z,lo,hi}){
  const span=(u,v,h)=>[x+u,v,z+h];
  const t=w/2,pitch=(hi-lo-.81)/23;
  for(const s of [-1,1]){
    const u=s*t;
    b.beam('oak',span(u,lo,.134),span(u,hi,.134),.067,.221);
    b.beam('brass',span(u,lo,.021),span(u,hi,.021),.056,.012);
    for(const h of [.035,.111])b.rod('iron',span(u,hi-.16,.245+h),span(u,lo+.56,.245+h),.018,9,.018,1,true);
    for(const i of [1,6,12,18,22]){
      const y=lo+.706+i*pitch;
      b.rod('brass',span(u+s*.036,y,.097),span(u-s*.036,y,.097),.024,10,.024,1,true);
    }
  }
  for(let i=0;i<23;i++){
    const y=lo+.785+(i+.5)*pitch;
    b.beam('oak',span(-t+.033,y,.115),span(t-.033,y,.115),pitch*.836,.064,.93);
    b.beam('paint',span(-t+.039,y-.104,.078),span(t-.039,y-.104,.078),.027,.048);
  }
  // Slatted platform folded flat. In st0407 the narrow boards run
  // into the opening, perpendicular to the broad underside battens.
  const width=(w-.088)/9;
  for(let i=0;i<9;i++){
    const x=(i-4)*width;
    b.beam('oak',span(x,lo+.021,.126),span(x,lo+.753,.126),width-.005,.071);
  }
  for(const v of [lo+.094,lo+.643])
    b.beam('paint',span(-t+.033,v,.071),span(t-.033,v,.071),.056,.041);
  b.rod('brass',span(-t-.066,lo+.761,.122),span(t+.066,lo+.761,.122),.039,10,.039,1,true);
  for(let j=0;j<4;j++){
    const v=lo+.412+j*(hi-lo-.793)/3;
    b.beam('white',span(-t-.071,v,0),span(t+.071,v,0),.073,.047);
    for(const s of [-1,1]){
      b.beam('paint',span(s*(t+.059),v,0),span(s*(t+.059),v,.435),.039,.065);
      b.rod('iron',span(s*(t+.061),v,-.03),span(s*(t+.061),v,.007),.026,6,.026,1,true);
    }
  }
}
