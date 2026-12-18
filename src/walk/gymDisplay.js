import {rideBelt} from './gymDrive.js';
import {gymRegister} from './gymTrim.js';
import {height} from './structure.js';
import {hangingCoat} from './gymWindowSide.js';
import {dialPointers,dialDrive} from './gymRacers.js';

// The case is anchored to the inside face of the inboard wall, with
// three equal stiles. Its two doors are coplanar. The art follows the
// local sheer, as do the two apertures in the reflection pass.
export function pictureFrames(r){
  const {a,b,base,top,face}=r.gym.showcase;
  const mid=(a+b)*.5;
  return [[a,mid,'gymMap'],[mid,b,'section']].map(([l,h,key])=>({
    a:l+.221,b:h-.221,y:r.hi-face,base,top,key
  }));
}
function display(b,m,r){
  const {a,b:end,base,face}=r.gym.showcase,c=(a+end)*.5;
  const at=(x,z,d)=>[x,r.hi-d,height(m,r.d,x,r.hi)+z];
  const rail=(l,h,z,d,w,t,k='gymWood',s=1)=>b.beam(k,at(l,z,d),at(h,z,d),w,t,s);
  const upright=(x,l,h,d,w,t,k='gymWood',s=1)=>b.beam(k,at(x,l,d),at(x,h,d),w,t,s);
  const perimeter=(l,h,z,t,d)=>[at(l,z,d),at(h,z,d),at(h,t,d),at(l,t,d)];
  function field(l,h,z,t,d,w=.046){
    let last;
    for(const [f,q,tone] of [[0,0,1],[.15,.008,1.12],[.26,.005,.84],[.4,-.004,.69],[.59,-.005,.89],[1,.004,.96]]){
      const loop=perimeter(l+f*w,h-f*w,z+f*w,t-f*w,d+q);
      if(last)b.loft('gymWood',last,loop,tone);
      last=loop;
    }
    b.face('gymWood',last,.97,null,null,[1,0,0]);
  }
  // The top and bottom rails are different. The visible register
  // continues along the base, in front of the lower cabinet.
  rail(a,end,1.39,.197,.238,2.519);
  rail(a,end,2.673,.194,.255,.06);
  // Complete both returns between the fascia and the wall. At an
  // oblique angle the reveal beneath the cornice is quite prominent.
  for(const x of [a-.004,end+.004]){
    upright(x,.054,2.657,.186,.012,.282);
    upright(x,.013,.731,.228,.02,.284);
  }
  gymRegister(b,(u,z,d)=>at(u,z,d+.287),a,end,29);
  for(const [z,d,w,t] of [[.184,.348,.078,.014],
    [.69,.331,.058,.028],[.726,.342,.068,.044],[.756,.349,.09,.016],[.789,.322,.025,.053],
    [2.549,.327,.024,.019],[2.59,.342,.053,.023],[2.607,.351,.071,.015],[2.647,.342,.072,.064],
    [2.683,.359,.081,.013],[2.704,.349,.107,.029]])
    rail(a,end,z,d,w,t);
  for(const [z,t,w] of [[.731,.031,.385],[.76,.012,.397],[2.686,.046,.394],[2.714,.011,.412]]){
    // The ends have short, square returns.
    for(const x of [a-.009,end+.009])b.beam('gymWood',at(x,z,.059),at(x,z,w),.018,t);
  }
  for(const x of [a+.087,c,end-.087]){
    upright(x,.013,.686,.32,.174,.065);
    upright(x,.012,.166,.357,.145,.048);
    upright(x,.819,2.572,.326,.171,.042);
    // The dark rectangular returns under the crown pick out the
    // centre stile and ends in the yard print.
    upright(x,2.573,2.659,.364,.189,.04,'gymWood',.39);
    upright(x,2.65,2.67,.369,.207,.044);
    const flute=(u,d,h)=>at(x+u,h,.347+d);
    // Reeded faces to either side and on the centre divider.
    for(let i=-2;i<=2;i++){
      const edge=[[-.013,0],[-.009,.006],[-.006,.009],[0,.008],[.008,.008],[.012,.004],[.013,0]];
      for(let j=1;j<edge.length;j++){
        const p=(k,h)=>flute(i*.026+edge[k][0],edge[k][1],h);
        b.face('gymWood',[p(j-1,.857),p(j,.857),p(j,2.51),p(j-1,2.51)],j===2?.68:1,null,null,[0,0,1]);
      }
    }
    for(const [z,w,d,t] of [[.842,.181,.046,.016],[2.526,.18,.052,.017],
      [2.556,.196,.062,.038],[2.584,.22,.071,.018]])
      upright(x,z-t*.5,z+t*.5,.333,w,d);
  }
  for(const {a:x,b:u,base:z,top:t,key} of pictureFrames(r)){
    // A broad centre field with two smaller panels on either side.
    for(const [i,[l,h]] of [[x,x+.393],[x+.444,u-.444],[u-.393,u]].entries()){
      for(const [bottom,head] of [[.21,.646],[.923,1.156]])field(l,h,bottom,head,.324,i===1?.048:.034);
    }
    b.face(key,perimeter(x,u,z,t,face),1,[[0,0],[1,0],[1,1],[0,1]]);
    let last;
    for(const [pad,d,shade] of [[-.002,.342,1],[.006,.351,.65],[.011,.353,.88],
      [.016,.367,1],[.021,.371,1.14],[.026,.36,.78],[.06,.35,1.06],[.069,.354,.94],
      [.078,.358,1.16],[.086,.354,.84],[.101,.381,1],[.115,.382,1.07],[.12,.373,1],[.12,.309,.8]]){
      const rim=perimeter(x-pad,u+pad,z-pad,t+pad,d);
      if(last)b.loft('gymWood',last,rim,shade);
      last=rim;
    }
    for(const px of [x+.125,u-.125]){
      rail(px-.053,px+.053,t+.126,.356,.008,.023,'brass',.71);
      for(const sign of [-1,1])b.rod('iron',at(px+sign*.038,t+.126,.359),at(px+sign*.038,t+.126,.364),.004,7,.004,1,true);
    }
    for(const px of [x-.112,u+.112]){
      const z0=base-.112;
      b.rod('brass',at(px,z0,.374),at(px,z0,.396),.009,12,.011,1,true);
    }
  }
}

function indicator(m,r){
  const x=r.a+r.w*r.gym.dial,y=r.hi-.134;
  return [x,y,height(m,r.d,x,y)+1.533];
}

export function gymPortrait(b,m,r,racing){
  dialPointers(b,...indicator(m,r),racing);
  if(racing)hangingCoat(b,r.furnishings.find(q=>q.kind==='gymLocker'));
}

export function gymCase(b,m,r,framed){
  display(b,m,r);
  rideBelt(b,m,r);
  const [x,y,z]=indicator(m,r);
  const w=.732;
  b.box('dark',x,y+.036,z-w-.009,w*2+.018,.064,w*2+.018);
  framed(b,'raceDial',[x-w,y,z-w],[x+w,y,z-w],2*w,'iron',.012);
  for(const s of [-1,1])for(const j of [-1,1]){
    const a=x+s*(w-.044),h=z+j*(w-.044);
    b.rod('brass',[a,y,h],[a,y-.008,h],.007,10,.007,1,true);
  }
  dialDrive(b,m,r,x,y,z,(u,v)=>height(m,r.d,u,v));
  // The black run in SFA022806855 has a short dark elbow and a
  // light vertical continuation. Its contents and far end are unseen.
  const wall=r.b-.124,inner=r.hi-.365,outer=r.lo+1.83;
  const top=height(m,r.d,wall,inner)+r.rise-.11,bar=top-.303;
  const p=(v,z)=>[wall,v,z];
  b.rod('iron',p(inner,bar),p(outer,bar),.019,16,.019,1,true,true);
  b.rod('iron',p(inner,bar-.017),p(inner,bar+.057),.025,16,.025,1,true);
  b.rod('white',p(inner,bar+.057),p(inner,top),.022,16,.022,1,true,true);
  b.rod('white',p(inner,top-.027),p(inner,top),.041,20,.041,1,true);
  for(const v of [inner-.7,outer]){
    b.rod('gunmetal',p(v,bar),[wall+.093,v,bar],.011,10);
    b.rod('iron',p(v-.009,bar),p(v+.009,bar),.023,12,.023,1,true);
  }
}
