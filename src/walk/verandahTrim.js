import {along,raise} from './batch.js';
import {inside} from '../ship/partitions.js';
import {halfSteps,roundRail,sweep,moulding} from './curves.js';

// Return an actual jamb, head and curved shoulder in the same section.
// Each path sample provides the outward direction in its own wall plane.
// This also works on a canted facet and on a leaf turned through 90°.
function section(b,key,path,profile){
  let prior;
  for(const point of path){
    const ring=profile.map(([offset,d])=>point(offset,d));
    if(prior)b.loft(key,prior,ring);
    prior=ring;
  }
}
const strip=(u,v,d,h)=>[[u,d],[v,d],[v,h],[u,h]];
const pi=Math.PI;

// Figs. 85 and 86 show a decorated inner face around the sash.
// Project a continuous ribbon in metres around both returns and the arch.
export const courtLining=.173,mirrorStand=.063;
export function courtArch(b,pt,r,z,h,mirror=false){
  r-=.107;
  const edge=(s,t)=>(u,d)=>pt(s*(r+u),t,d);
  const crown=a=>(u,d)=>pt((r+u)*Math.cos(a),h+(r+u)*Math.sin(a),d);
  const count=48;
  const path=[edge(1,z),...Array.from({length:count+1},(_,i)=>crown(pi*i/count)),edge(-1,z)];
  // The border is glazing within the opening. Only the fine leads,
  // not the band itself, occlude the view. A deep white reveal turns
  // from its outer edge into the room with a stepped lip.
  const back=mirror?-.007:-.028;
  section(b,'white',path,strip(-.013,.009,back,.036));
  section(b,'gunmetal',path,strip(.009,.015,-.002,.026));
  section(b,'gunmetal',path,strip(.094,.101,-.002,.026));
  section(b,'white',path,strip(.101,.133,back,.058));
  let u=0;
  for(let j=1;j<path.length;j++){
    const t=u+(j===1||j===path.length-1?h-z:pi*(r+.069)/count);
    const a=path[j-1],c=path[j];
    b.face('courtBorder',[a(.015,.012),c(.015,.012),c(.094,.012),a(.094,.012)],1,
      [[u,0],[t,0],[t,1],[u,1]]);
    u=t;
  }
  // The sash stays on the outer wall. The arch is the exposed inner
  // edge of the thickened lining, with no projecting eyebrow.
  const depth=courtLining-(mirror?mirrorStand:0);
  section(b,'white',path,[[.111,.034],[.111,depth-.019],[.116,depth-.012],
    [.124,depth-.012],[.124,depth+.007],[.147,depth+.007],
    [.152,depth+.003],[.152,depth-.016],[.137,.036]]);
  section(b,'cream',path,strip(.121,.129,depth+.005,depth+.012));
  const rail=(k,a,c,w,d)=>b.beam(k,a,c,w,d);
  for(const [k,y,d,w,t] of [['white',z-.012,depth/2,depth+.033,.062],['cream',z-.059,depth,.069,.029]]){
    rail(k,pt(-r-.164,y,d),pt(r+.164,y,d),w,t);
  }
  const middle=z+(h-z)*.48;
  for(const s of [-1,1])for(const t of [middle,h]){
    const at=d=>pt(s*(r+.054),t,d);
    b.rod('gunmetal',at(.015),at(.023),.027,12,.025,1,true);
    b.rod('cream',at(.023),at(.027),.018,10,.015,1,true);
  }
  // Inboard mirrors show a high straight muntin. Do not invent a
  // glazed opening through the pantry or copy the outer oval onto them.
  const top=mirror?h+r-.022:h;
  rail('white',pt(0,z+.023,.02),pt(0,top,.02),.029,.039);
  for(const t of [middle,h]){
    rail('white',pt(-r,t,.019),pt(r,t,.019),.049,.036);
    rail('cream',pt(-r+.022,t+.007,.045),pt(r-.022,t+.007,.045),.006,.006);
  }
  if(mirror)return;
  // The two lobes return from the springing rail to the sides of
  // the oval, tangent to the glass at its waist.
  const oval=(a,v,d)=>pt(v*Math.cos(a),h+r*.482+v*.458/.466*Math.sin(a),d+.016);
  const curve=(f,n=18)=>Array.from({length:n+1},(_,i)=>f(i/n));
  sweep(b,'white',oval,.466*r,moulding(.042,.044,.006),true);
  for(const s of [-1,1])roundRail(b,'white',curve(t=>{
    const a=pi/2*t;
    return pt(s*r*(.934-.468*Math.sin(a)),h+r*(.482-.461*Math.cos(a)),.016);
  }),.019,8);
}

export function courtWindow(b,p,o){
  const r=o.width/2,z=o.sill,h=z+o.height-r;
  const i=(p[0][1]-p[1][1])/o.width,j=(p[1][0]-p[0][0])/o.width;
  const [x,y]=along(...p,.5);
  const s=inside([x+i*.01,y+j*.01],o.owner.ring)?1:-1;
  const pt=(u,t,d=0)=>{
    const q=raise(along(...p,.5+u/o.width),t);
    return [q[0]+i*d*s,q[1]+j*d*s,q[2]];
  };
  const arc=a=>pt(r*Math.cos(a),h+r*Math.sin(a));
  b.face(o.glass,[pt(-r,z),pt(r,z),pt(r,h),pt(-r,h)]);
  for(let n=0;n<halfSteps;n++)b.face(o.glass,[pt(0,h),arc(n*pi/halfSteps),arc((n+1)*pi/halfSteps)]);
  courtArch(b,pt,r,z,h);
}

// The corner panel belongs to the fixed frame. The open leaf has
// its own glass quadrant, eased shoulder and hinge clearance (st0401).
export const shoulder=.36;
export function easedHead(b,at,w,h,r,leaf){
  const key=leaf?'white':'paint',depth=leaf?.026:.058,t=leaf?.033:.044;
  const path=[(u,d)=>at(-u,leaf?.068:0,d)];
  for(let j=0;j<=32;j++){
    const a=j*pi/64;
    path.push((u,d)=>at(r-(r+u)*Math.cos(a),h-r+(r+u)*Math.sin(a),d));
  }
  path.push((u,d)=>at(w,h+u,d));
  section(b,key,path,strip(-t,t,-depth,depth));
  if(!leaf){
    section(b,'garden',path,strip(-.039,.057,.058,.083));
    section(b,'cream',path,strip(-.019,.038,.083,.091));
    section(b,'garden',path,strip(.058,.076,.043,.073));
  }
  for(let j=1;j<=32;j++){
    const a=path[j](0,0),c=path[j+1](0,0);
    if(leaf)b.face('window',[a,c,at(r,h-r,0)]);
    else{
      const top=x=>at(r*(1-Math.cos(x*pi/64)),h,0);
      b.face(key,j===32?[a,c,top(j-1)]:[a,c,top(j),top(j-1)]);
    }
  }
}
