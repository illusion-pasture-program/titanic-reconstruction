import {height} from './structure.js';
import {ceilingAt} from './joinery.js';
import {inside} from '../ship/partitions.js';
import {pitch} from '../ship/saloonHalls.js';
import {LayoutConflict} from '../ship/relativeLayout.js';
import {turned} from './cabinetry.js';

// Original repeat based on the interlaced compass curves of Plate II.
// Paint the recess and raised edges separately so the ribs catch light.
export function plaster(g,n){
  g.fillStyle='#e4e2d9';g.fillRect(0,0,n,n);
  g.translate(n/2,n/2);
  const mould=draw=>{
    for(const [w,k,dy] of [[19,'#958f85',4],[17,'#fdfbed',0],[11,'#b0a89b',0],[7,'#fffef0',-1]]){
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
// Fig. 75, D Deck. Keep the lattice and small circular centres separate
// from the elliptical A Deck lights and the painted landscapes.
export function saloonGlass(g,n){
  g.scale(n/256,n/512);
  g.fillStyle='#ece8d9';g.fillRect(0,0,256,512);
  function lead(path){
    for(const [w,k] of [[4,'#514333'],[1.35,'#c5ab80']]){
      g.lineWidth=w;g.strokeStyle=k;g.beginPath();path();g.stroke();
    }
  }
  const ring=(x,y,r)=>lead(()=>g.arc(x,y,r,0,2*Math.PI));
  const tile=(x,y,r)=>lead(()=>{
    g.moveTo(x-r,y);g.lineTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.closePath();
  });
  g.save();g.beginPath();g.rect(24,24,208,464);g.clip();
  for(let j=-4;j<=4;j++)for(let i=-2;i<=2;i++){
    const x=128+i*64,y=256+j*64;
    tile(x,y,32);tile(x,y,23);tile(x+32,y,11);
    ring(x+32,y+32,5);
  }
  for(const y of [94,256,418]){
    for(const r of [53,44,19])ring(128,y,r);
    for(let i=0;i<8;i++)ring(128+32*Math.cos(i*Math.PI/4),y+32*Math.sin(i*Math.PI/4),9);
  }
  g.restore();
  for(const w of [3,21,25])lead(()=>g.rect(w,w,256-2*w,512-2*w));
  for(const x of [12,244])for(let j=0;j<25;j++)tile(x,16+j*20,8);
  for(const y of [12,500])for(let j=0;j<11;j++)tile(28+j*20,y,8);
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
    panel(a,c,1.036,2.647,.324,'saloonGlass');
    panel(a,c,2.647,-.044,.335);
    line(a,c,.05,.368,.104,.099,'dark');
    for(const h of [1.078,2.603])line(a,c,h,.341,.039,.031,'cream');
    for(const h of [.167,.827])line(a+.065,c-.065,h,.36,.033,.031);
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
      if(w<.51)continue;
      const axis=t+(t===u?1:-1)*Math.min(.115,w*.104);
      panel(axis-.076,axis+.076,.108,2.69,.336);
      for(let j=-2;j<=2;j++)post(axis+j*.031,1.316,2.672,.349,.019);
      for(const h of [.14,.946,1.296,2.677,2.738])line(axis-.094,axis+.094,h,.349,.073,.05);
      for(const s of signs){
        post(axis+s*.063,.158,.911,.356,.023);
        b.beam('white',point(axis+s*.053,1.096,.36),point(axis,1.254,.372),.028,.033);
        b.beam('white',point(axis+s*.053,1.096,.36),point(axis,.982,.372),.028,.033);
      }
    }
    for(const h of [.092,.933,-.18,-.101])line(u,v,h,.265,.057,.091);
    if(w<.51)return;
    const rad=Math.min(.576,w*.34);
    line(x-rad,x+rad,.91,.362,.19,.053);
    b.beam('cream',point(x,.643,.264),point(x,.909,.412),.095,.087);
    line(x-rad,x+rad,.18,.275,.035,.043);
    for(const s of signs)post(x+s*rad,.18,.897,.275,.039);
    for(let j=0;j<=20;j++){
      const arc=(j,l)=>point(x+l*Math.cos(j*Math.PI/20),2.03+l*Math.sin(j*Math.PI/20),.275);
      if(j)b.beam('white',arc(j-1,rad),arc(j,rad),.048,.051);
      b.beam('white',arc(j,.091),arc(j,rad-.015),.019,.016);
    }
    // Paired raised panels below the fan and the stock under its ledge.
    for(const dir of signs){
      const start=x+dir*.04,end=x+dir*(rad-.036);
      panel(start,end,1.058,1.998,.265,'white');
      if(rad>.17){
        const a=start+dir*.035,c=end-dir*.035;
        for(const h of [1.122,1.933])line(a,c,h,.281,.021,.036);
        for(const u of [a,c])post(u,1.122,1.933,.281,.029);
        panel(a,c,1.126,1.926,.269);
      }
    }
    line(u,v,.055,.283,.077,.11,'dark');
    for(const t of [-1,0,1])post(x+t*rad,1.006,2.043,.283,.041);
    line(x-rad,x+rad,1,.308,.154,.062);
    line(x-rad,x+rad,2.03,.276,.061,.065);
  }
}

// Browne st0377 shows curved knees framing the aisle. The rib
// springs from a necking, flares out and dies into the beam soffit.
function knee(up,ceil,x,y,dir,max){
  const r=Math.min(.438,max-.127);
  if(r<.075)return;
  const p=(i,off,l=0)=>{
    const t=i*Math.PI/28;
    return ceil(x+dir*(.118+r*(1-Math.cos(t))),y+off,.281+(.302-.29*Math.sin(t))+l);
  };
  const soffit=(i,off)=>ceil(p(i,off)[0],y+off,.247);
  for(let i=0;i<14;i++){
    for(const s of signs){
      const off=.074*s;
      up.face('cream',[p(i,off),p(i+1,off),soffit(i+1,off),soffit(i,off)]);
      up.beam('white',p(i,off,.009),p(i+1,off,.009),.024,.021);
    }
    up.face('white',[p(i,-.074),p(i+1,-.074),p(i+1,.074),p(i,.074)]);
    up.beam('cream',p(i,0,.008),p(i+1,0,.008),.026,.028);
  }
  up.face('cream',[p(0,-.074),p(0,.074),soffit(0,.074),soffit(0,-.074)]);
}

// Two cusps per nine-foot bay. Lay the moulding on the curved surface
// itself. The centre fillet projects past both bevels, including on the
// turn where a straight beam would cut through the plaster.
export function cove(up,ceil,origin,a,c,v,s){
  if(!(c-a>.068))throw new LayoutConflict('D/dining/cove','X','No room for the rib section');
  const halfBay=1.5*pitch;
  const point=(x,t,h=0)=>{
    const theta=t*Math.PI/2;
    return ceil(x,v+s*(.159+.49*(1-Math.cos(theta))+h*Math.cos(theta)),
      .013+.216*(1-Math.sin(theta))+h*Math.sin(theta));
  };
  for(let j=0;j<12;j++){
    up.face('cream',[point(a,j/12),point(c,j/12),point(c,(j+1)/12),point(a,(j+1)/12)],
      [.58+.36*j/12,.58+.36*j/12,.58+.36*(j+1)/12,.58+.36*(j+1)/12]);
  }
  const rib=path=>{
    let prev;
    for(let j=0;j<=16;j++){
      const [x,t]=path(j/16);
      const [u,q]=path((j+.01)/16);
      const angle=Math.atan2(.58*(q-t),u-x);
      const row=[[-.034,-.002],[-.019,.025],[.019,.025],[.034,-.002]].map(([w,h])=>
        point(Math.max(a,Math.min(c,x-w*Math.sin(angle))),t+w*Math.cos(angle)/.58,h));
      if(prev&&x>=a&&x<=c)for(let i=0;i<3;i++)
        up.face('white',[prev[i],prev[i+1],row[i+1],row[i]],[.43,1,.68][i]);
      prev=row;
    }
  };
  const start=origin+Math.floor((a-origin)/halfBay)*halfBay;
  for(let x=start;x<c;x+=halfBay){
    for(const dir of signs){
      // Bow out from the spring, cross the adjoining rib and close
      // at the crown. A second, lower arc returns to the next cusp.
      rib(t=>[x+halfBay*(.5+dir*(.5*Math.cos(Math.PI*t/2)-.32*Math.sin(Math.PI*t))),.04+.89*Math.sin(t*Math.PI/2)]);
      rib(t=>[x+halfBay*(.5+dir*.5*Math.cos(t*Math.PI/2)),.04+.655*Math.sin(t*Math.PI/2)]);
    }
  }
}

// Applied console seen edge-on in Plate II and face-on in st0377.
function consoleBlock(up,ceil,x,y,s){
  let prev;
  for(const [h,d,w] of [[.586,.145,.046],[.53,.164,.065],[.485,.189,.051],
    [.41,.218,.042],[.34,.234,.057],[.282,.236,.069],[.232,.215,.074],[.21,.18,.077]]){
    const row=[[-w,.12],[-w,d],[-w*.58,d+.009],[0,d+.023],[w*.58,d+.009],[w,d],[w,.12]]
      .map(([u,v])=>ceil(x+u,y+s*v,h));
    if(prev)up.loft('white',prev,row,.89);
    prev=row;
  }
  up.rod('cream',ceil(x-.063,y+s*.201,.295),ceil(x+.063,y+s*.201,.295),.041,12,.041,.84,true);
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
    turned(b,'white',x,y,0,[[z+2.09,.094],[h-.718,.089],[h-.692,.113],[h-.658,.093],
      [h-.63,.111],[h-.611,.132],[h-.591,.123],[h-.553,.134],[h-.317,.13],[h-.191,.151]],24);
    b.box('cream',x,y,h-.592,.277,.277,.045);
    b.box('white',x,y,h-.544,.284,.286,.03);
    // Continue the twelve reeds from the shaft through its upper joint.
    for(let j=0;j<12;j++){
      const u=Math.sin(Math.PI*j/6),v=Math.cos(Math.PI*j/6);
      b.rod('white',[x+u*.093,y+v*.093,z+2.098],[x+u*.089,y+v*.089,h-.704],.009,5,.009);
    }
    if(dining)for(const s of signs)consoleBlock(up,ceil,x,y,s);
    const row=r.girders.find(t=>Math.abs(Math.abs(y)-t.y)<.001);
    for(const s of signs)knee(up,ceil,x,y,s,Math.abs(x-row.limits[s<0?0:1]));
  }
  for(const s of signs)windowWall(b,m,r,s);
  for(const {y,limits:[a,c]} of r.girders)for(const v of [-y,y]){
    for(const [h,w,d,k] of [[.117,.334,.231,'cream'],[.231,.371,.047,'white'],[.263,.325,.022,'white'],[.281,.29,.019,'cream']])
      up.beam(k,ceil(a,v,h),ceil(c,v,h),w,d);
    if(dining)for(const s of signs)cove(up,ceil,r.a+pitch,a,c,v,s);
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
    const edge=.372;
    if(!clear(x,y)||!signs.every(i=>signs.every(j=>clear(x+i*edge,y+j*edge)))||holes.some(t=>x>t.a-edge&&x<t.b+edge&&y>t.lo-edge&&y<t.hi+edge))continue;
    if(r.girders.some(row=>Math.abs(Math.abs(y)-row.y)<.48&&x>=row.limits[0]&&x<=row.limits[1]))continue;
    const z=ceil(x,y)[2];
    // Lay the boss concentrically with the suspended bowl, independent
    // of the phase of the plaster repeat on either side of the stair.
    turned(up,'cream',x,y,z,[[-.046,.197],[-.047,.299],[-.028,.318],[-.027,.358],[.003,.371]],24);
    for(let j=0;j<16;j++){
      const p=(u,d,h)=>[x+d*Math.cos((j+u)*Math.PI/8),y+d*Math.sin((j+u)*Math.PI/8),z-h];
      for(const s of signs)up.face('white',[p(0,.255,.049),p(s*.42,.299,.043),p(0,.356,.026),p(0,.298,.064)],s<0?.82:1);
    }
    turned(up,'brass',x,y,z,[[-.083,.201],[-.064,.216],[-.041,.189],[-.024,.25],[.006,.27]],8);
    turned(up,'frosted',x,y,z,[[-.184,0],[-.172,.099],[-.145,.143],[-.078,.192]],12);
    up.rod('gold',[x,y,z-.211],[x,y,z-.177],.033,8,.048);
    lamps.push({x,y,z:z-.34,d:r.d,r,watts:dining?3.19:3.44});
  }
}
