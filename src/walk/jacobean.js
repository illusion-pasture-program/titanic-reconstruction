import {height} from './structure.js';
import {ceilingAt} from './joinery.js';
import {inside} from '../ship/partitions.js';
import {pitch} from '../ship/saloonHalls.js';
import {turned} from './cabinetry.js';

// Original repeat based on the interlaced compass curves of Plate II.
// Paint the recess and raised edges separately so the ribs catch light.
export function plaster(g,n){
  g.fillStyle='#e4e2d9';g.fillRect(0,0,n,n);
  g.translate(n/2,n/2);
  const mould=draw=>{
    for(const [w,k,dy] of [[19,'#b3aca1',3],[17,'#fdfbed',0],[11,'#cac5b7',0],[7,'#fffef0',-1]]){
      g.lineWidth=w;g.strokeStyle=k;g.save();g.translate(0,dy);g.beginPath();draw();g.stroke();g.restore();
    }
  };
  for(let j=0;j<4;j++){
    g.rotate(Math.PI/2);
    mould(()=>{
      g.moveTo(0,-46);g.bezierCurveTo(49,-132,131,-115,151,-n/2);
      g.moveTo(0,-46);g.bezierCurveTo(-49,-132,-131,-115,-151,-n/2);
    });
    mould(()=>g.arc(-n/2,-n/2,n*.346,0,Math.PI/2));
    for(let i=0;i<10;i++){
      const k=i*Math.PI/10;
      const x=49*Math.cos(k),y=-n/2+33*Math.sin(k);
      g.fillStyle='#bdb5a4';g.beginPath();g.ellipse(x,y,16,7,k,0,Math.PI*2);g.fill();
      g.fillStyle='#fbf8ef';g.beginPath();g.ellipse(x,y-1,14,6,k,0,Math.PI*2);g.fill();
    }
  }
  mould(()=>g.arc(0,0,48,0,Math.PI*2));
}
const signs=[-1,1];
function windowWall(b,m,r,side){
  const ports=r.sidelights.filter(t=>t.side===side&&t.h>2).sort((a,b)=>a.x-b.x);
  const point=(x,z,d)=>[x,side*(r.hi-d),z<0?ceilingAt(m,r,x,0)+z:height(m,r.d,x)+z];
  const line=(x,u,h,d,w,v,k='white')=>b.beam(k,point(x,h,d),point(u,h,d),w,v);
  const post=(x,h,z,d,w)=>b.beam('white',point(x,h,d),point(x,z,d),w,w);
  const panel=(x,u,lo,hi,d,k='cream')=>{
    b.face(k,[point(x,lo,d),point(u,lo,d),point(u,hi,d),point(x,hi,d)],1,[[0,0],[1,0],[1,1],[0,1]]);
  };
  const ends=[r.banks[0].shellSpan[0]+.05,r.banks[0].shellSpan[1]-.05];
  for(let j=0;j<ports.length;j++){
    const x=ports[j].x;
    const a=x-.419,c=x+.419;
    const gap=ports[j+1]?.x-x;
    panel(a,c,.067,.992,.338);
    panel(a+.087,c-.087,.178,.816,.344,'white');
    panel(a,c,1.036,2.647,.324,'leaded');
    panel(a,c,2.647,-.044,.335);
    for(const u of [a,c]){
      post(u,.05,-.076,.372,.079);
      post(u,.116,.847,.411,.046);
    }
    for(const [h,w,d] of [[.096,.173,.38],[.89,.073,.355],[.963,.089,.383],[1.04,.075,.366],
      [2.673,.097,.364],[-.21,.068,.371],[-.093,.13,.379]])line(a,c,h,d,.091,w);
    // Fig. 75. Recessed cupboard and a fluted pilaster in each
    // interval between the inner leaded windows.
    if(j===0)blank(ends[0],a);
    if(gap>1.1||!gap)blank(c,gap?x+gap-.419:ends[1]);
  }
  function blank(u,v){
    const x=(u+v)/2,w=v-u;
    if(w<.043)return;
    panel(u,v,.008,-.016,.249);
    for(const t of [u,v]){
      const at=(d,z)=>point(t,z,d);
      b.face('cream',[at(.235,.01),at(.339,.01),at(.339,-.028),at(.235,-.028)]);
      for(let j=0;j<4;j++)post(t+(j+.16)*(t===u?.031:-.031),1.151,2.716,.32,.016);
    }
    for(const h of [.092,.933,-.18,-.101])line(u,v,h,.265,.057,.091);
    if(w<.51)return;
    const rad=Math.min(.576,w*.368);
    for(let j=0;j<=20;j++){
      const arc=(j,l)=>point(x+l*Math.cos(j*Math.PI/20),2.03+l*Math.sin(j*Math.PI/20),.275);
      if(j)b.beam('white',arc(j-1,rad),arc(j,rad),.048,.051);
      b.beam('white',arc(j,.091),arc(j,rad-.015),.019,.016);
    }
    for(const t of [-1,0,1])post(x+t*rad,1.006,2.043,.283,.041);
    line(x-rad,x+rad,1,.308,.154,.062);
    line(x-rad,x+rad,2.03,.276,.061,.065);
  }
}

// The beam and the capital share the same support datum. Openings in
// the deck above also interrupt all ceilings, ribs and lamp positions.
export function saloonTrim(b,up,m,r,lamps){
  const dining=r.id==='d-dining';
  const holes=m.ship.floors.find(q=>q.d===r.top).holes;
  const ceil=(x,y,h=.013)=>[x,y,ceilingAt(m,r,x,y)-h];
  const posts=r.furnishings.filter(t=>t.kind==='fluted');
  for(const {x,y,z} of posts){
    const h=ceil(x,y,0)[2];
    turned(b,'white',x,y,0,[[z+2.09,.094],[h-.374,.089],[h-.342,.119],[h-.289,.13],[h-.191,.172],[h-.137,.201]],16);
    b.box('cream',x,y,h-.216,.438,.438,.087);
    b.box('white',x,y,h-.147,.477,.477,.046);
  }
  for(const s of signs)windowWall(b,m,r,s);
  const y=posts.at(-1).y;
  for(const v of [-Math.abs(y),Math.abs(y)]){
    const a=dining?r.central[0]:r.a,c=dining?r.central[1]:r.banks[0].shellSpan[1];
    for(const [h,w,d,k] of [[.073,.314,.141,'cream'],[.146,.278,.055,'white'],[.177,.214,.019,'white']])
      up.beam(k,ceil(a,v,h),ceil(c,v,h),w,d);
    if(dining){
      // Build the cove to each side of the main beams.
      for(const s of signs)for(let j=0;j<9;j++){
        const pt=(x,i)=>{
          const t=Math.PI*i/18;
          return ceil(x,v+s*(.16+.386*(1-Math.cos(t))),.029+.32*(1-Math.sin(t)));
        };
        up.face('plaster',[pt(a,j),pt(c,j),pt(c,j+1),pt(a,j+1)],.985);
      }
    }
  }
  // Subdivide on opening returns before deciding whether to lay a
  // field of plaster. Never cover the stair well or lift shafts.
  const cuts=(k,b)=>[...new Set([...r.ring.map(t=>t[k]),...holes.flatMap(q=>b.map(f=>q[f]))])].sort((a,b)=>a-b);
  const xs=cuts(0,['a','b']).filter(x=>x>=r.a&&x<=r.b);
  const ys=cuts(1,['lo','hi']).filter(y=>y>=r.lo&&y<=r.hi);
  const clear=(x,y)=>inside([x,y],r.ring)&&!holes.some(t=>x>=t.a&&x<=t.b&&y>=t.lo&&y<=t.hi);
  for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
    const a=xs[i-1],u=xs[i],lo=ys[j-1],hi=ys[j];
    if(!clear((a+u)/2,(lo+hi)/2)||u-a<.002||hi-lo<.002)continue;
    const v=[ceil(a,lo),ceil(a,hi),ceil(u,hi),ceil(u,lo)];
    up.face('plaster',v,1,v.map(([x,y])=>[(x-r.a)/pitch/3,y/2.873]));
  }
  const n=dining?13:9;
  for(let i=0;i<n;i++)for(let j=-4;j<=4;j++){
    const x=r.a+(i+.5)*r.w/n,y=2.873*j;
    if(!clear(x,y)||holes.some(t=>x>t.a-.34&&x<t.b+.34&&y>t.lo-.34&&y<t.hi+.34))continue;
    if(Math.abs(Math.abs(y)-Math.abs(posts[0].y))<.48)continue;
    const z=ceil(x,y)[2];
    turned(up,'brass',x,y,z,[[-.083,.201],[-.064,.216],[-.041,.189],[-.024,.25],[.006,.27]],8);
    turned(up,'frosted',x,y,z,[[-.184,0],[-.172,.099],[-.145,.143],[-.078,.192]],12);
    up.rod('gold',[x,y,z-.211],[x,y,z-.177],.033,8,.048);
    lamps.push({x,y,z:z-.34,d:r.d,r,watts:dining?3.19:3.44});
  }
}
