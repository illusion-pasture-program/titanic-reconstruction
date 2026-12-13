import {ceilingAt} from './joinery.js';
import {height} from './structure.js';
import {raise} from './batch.js';
import {inside} from '../ship/partitions.js';
import {shellBreadth} from '../ship/sidelights.js';

function flower(g,x,y,s,n=8){
  g.save();g.translate(x,y);g.scale(s,s);
  g.lineWidth=.026;g.strokeStyle='#12384a';
  for(let i=0;i<n;i++){
    g.rotate(2*Math.PI/n);
    g.fillStyle=i%2?'#49759d':'#24716f';
    g.beginPath();g.moveTo(0,0);
    g.bezierCurveTo(-.25,.31,-.39,.67,0,1);
    g.bezierCurveTo(.39,.67,.25,.31,0,0);
    g.fill();g.stroke();
    g.fillStyle=i%2?'#d7d89e':'#83ae9b';
    g.beginPath();g.ellipse(0,.48,.077,.245,0,0,2*Math.PI);g.fill();
  }
  for(const [r,c] of [[.276,'#c8aa54'],[.196,'#e9e7ce'],[.14,'#25446a']]){
    g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.fill();g.stroke();
  }
  g.restore();
}
function ground(g,n,ink){
  g.scale(n/512,n/512);
  g.fillStyle=ink;g.fillRect(0,0,512,512);
}
function pattern(g,n){
  ground(g,n,'#e9e5c9');
  for(let j=0;j<4;j++){
    g.translate(512,0);g.rotate(Math.PI/2);
    g.beginPath();g.moveTo(259,256);g.bezierCurveTo(222,167,53,64,106,14);
    g.bezierCurveTo(125,-12,192,16,194,57);g.bezierCurveTo(204,174,22,145,6,79);
    g.lineWidth=8;g.strokeStyle='#164864';g.stroke();
    g.lineWidth=3;g.strokeStyle='#4a9b88';g.stroke();
    flower(g,132,134,51);
    flower(g,256,0,81,12);
    flower(g,0,0,92);
    for(let i=0;i<3;i++){
      g.fillStyle='#437d63';g.beginPath();
      g.ellipse(45+i*65,183+i*13,34-i*5,10,.16+i*.09,0,2*Math.PI);g.fill();
    }
  }
  flower(g,256,256,91,12);
  g.fillStyle='#242e3144';
  for(let i=0;i<4;i++){
    g.fillRect(i*128,0,2,512);g.fillRect(0,i*128,512,2);
  }
}

function shellPattern(g,n){
  ground(g,n,'#57321f');
  for(let j=0;j<4;j++){
    g.translate(512,0);g.rotate(Math.PI/2);
    for(const [w,c] of [[34,'#26190f'],[27,'#f9d791'],[15,'#a87543']]){
      g.strokeStyle=c;g.lineWidth=w;
      g.beginPath();g.moveTo(256,-15);g.lineTo(436,256);g.lineTo(256,527);g.stroke();
    }
    flower(g,0,0,113);
  }
  flower(g,256,256,136,8);
}
function floor(g,n){
  ground(g,n,'#a09681');
  for(let x=0;x<2;x++)for(let y=0;y<2;y++){
    g.save();g.translate(128+256*x,128+256*y);
    const alt=(x+y)%2;
    g.fillStyle=alt?'#74644c':'#e0cf9e';g.fillRect(-127,-127,254,254);
    g.fillStyle=alt?'#d6b980':'#976b50';
    for(let j=0;j<4;j++){
      g.rotate(Math.PI/2);
      g.beginPath();g.arc(0,-51,61,0,Math.PI*2);g.fill();
      g.fillRect(91,91,28,28);
    }
    g.fillStyle=alt?'#614d3e':'#edd4a2';g.beginPath();
    for(let i=0;i<16;i++){
      const t=i*Math.PI/8,r=i%2?34:66;
      g.lineTo(r*Math.cos(t),r*Math.sin(t));
    }
    g.fill();g.restore();
  }
}

export function bathPalette(mat,tile){
  const inlay=tile(512,.162,.162,shellPattern);
  const enamel=tile(512,.676,.676,pattern);
  const paving=tile(512,.957,.957,floor);
  return {inlay:mat(0xffffff,.4,.071,inlay),faience:mat(0xffffff,.29,.09,enamel,{bumpMap:enamel,bumpScale:.0014}),
    quatrefoil:mat(0xffffff,.5,.031,paving,{bumpMap:paving,bumpScale:.0011})};
}

// Facing applied only inside the actual partition. The two hull lights
// remain cut through the wall, with pierced screens on the room side.
function facing(b,length,point,low,high){
  const a=point(0,low),c=point(length,low),u=point(0,high),v=point(length,high);
  if(length<.08)return;
  b.face('faience',[a,c,v,u],1,[[0,0],[length,0],[length,high-low],[0,high-low]]);
  const boundary=Math.min(.113,length*.14);
  for(const x of [0,length-boundary]){
    b.face('inlay',[point(x,low,.005),point(x+boundary,low,.005),point(x+boundary,high,.005),point(x,high,.005)]);
    b.beam('dark',point(x+boundary/2,low,.005),point(x+boundary/2,high,.005),.025,.019);
    b.beam('gold',point(x+boundary/2,low,.015),point(x+boundary/2,high,.015),.01);
  }
  const dado=(h,k,depth=.004)=>b.beam(k,point(0,h,depth),point(length,h,depth),.056,.049);
  b.face('walnut',[point(0,.031),point(length,.031),c,a]);
  dado(.072,'dark');dado(low,'walnut');dado(low+.041,'gold');dado(high,'gold');
  for(let x=.085;x<length;x+=.492)b.beam('dark',point(x,.053),point(x,low),.046,.033);
}

export function coolingWall(b,m,w,r){
  if(w.opening||!w.axis)return;
  const [x,y]=w.p,dx=w.q[0]-x,dy=w.q[1]-y,n=Math.hypot(dx,dy);
  const s=inside([x+dx*.5-dy*.04/n,y+dy*.5+dx*.04/n],r.ring)?1:-1;
  const point=(v,z,h=0)=>{
    const X=x+(dx*v-s*dy*(.044+h))/n,Y=y+(dy*v+s*dx*(.044+h))/n;
    return [X,Y,height(m,r.d,X,Y)+z];
  };
  facing(b,n,point,.778,2.382);
}
function screens(b,m,r){
  let start=r.a;
  const v=(x,h,d=0)=>{
    const z=height(m,r.d,x)+h;
    return [x,-shellBreadth(x,z)+.133+d,z];
  };
  for(const t of r.sidelights){
    const x=t.x,left=x-.405,right=x+.405;
    facing(b,left-start,(u,h,d)=>v(start+u,h,d),.778,2.382);
    for(const q of [left,right])b.beam('walnut',v(q,.037,.016),v(q,2.39,.016),.081,.071);
    const top=u=>1.786+.437*Math.sqrt(Math.max(0,1-((u-x)/.405)**2));
    for(let i=0;i<18;i++){
      const u=left+i*.045,c=u+.045;
      b.face('dark',[v(u,top(u)),v(c,top(c)),v(c,2.39),v(u,2.39)]);
      b.beam('gold',v(u,top(u),.03),v(c,top(c),.03),.021);
      b.rod('dark',v(u,1.28,.009),v(u,top(u),.009),.009,5);
    }
    for(let i=0;i<16;i++){
      const z=1.28+.058*i;
      const span=.401*Math.sqrt(1-(Math.max(0,z-1.786)/.437)**2);
      b.beam('dark',v(x-span,z,.011),v(x+span,z,.011),.017);
    }
    facing(b,.81,(u,h,d)=>v(left+u,h,d),.778,1.28);
    start=right;
  }
  facing(b,r.b-start,(u,h,d)=>v(start+u,h,d),.778,2.382);
}

function lantern(b,lamps,r,x,y,z){
  const point=h=>[x,y,z-h];
  for(const [a,c,r1,r2,k] of [[.021,.074,.075,.03,'brass'],[.074,.126,.019,.018,'iron'],
    [.124,.179,.047,.112,'brass'],[.18,.324,.081,.089,'light'],[.322,.367,.116,.066,'brass'],[.367,.418,.052,.009,'brass']])
    b.rod(k,point(a),point(c),r1,8,r2,1,true);
  for(let j=0;j<8;j++){
    const dx=.091*Math.cos(j*Math.PI/4),dy=.091*Math.sin(j*Math.PI/4);
    b.rod('iron',[x+dx,y+dy,z-.179],[x+dx,y+dy,z-.328],.008,5);
  }
  lamps.push({d:r.d,r,x,y,z:z-.349,watts:2.737});
}
export function bathCeiling(b,up,m,r,lamps){
  const v=(x,y)=>[x,y,ceilingAt(m,r,x,y)-.028];
  if(r.id==='f-swimming'){
    const {pool}=m.baths;
    for(let j=-8;j<=8;j++){
      const x=pool.x+.762*j;
      const edge=shellBreadth(x,v(x,r.lo)[2]-.106)-.117;
      up.beam('white',v(x,Math.max(r.lo+.038,-edge)),v(x,r.hi),.098,.21);
    }
    return false;
  }
  if(r.id!=='f-turkish-cooling')return false;
  screens(b,m,r);
  for(const {x,y,z} of r.furnishings.filter(t=>t.kind==='arabesque')){
    const top=v(x,y)[2];
    b.box('inlay',x,y,z+2.234,.152,.152,top-z-2.234);
    for(let i=0;i<4;i++)b.box(i%2?'gold':'walnut',x,y,top-.178+i*.034,.19+i*.043,.19+i*.043,.042);
  }
  const xs=[r.a,r.a+1.803,r.b-1.793,r.b];
  const outboard=Math.max(r.lo,...xs.map(x=>.186-shellBreadth(x,v(x,r.lo)[2]-.106)));
  const ys=[outboard,r.lo+2.888,r.lo+5.572,r.ring[0][1]];
  const span=(a,c)=>{
    up.beam('gold',a,c,.15,.188);
    up.beam('inlay',raise(a,-.091),raise(c,-.091),.098,.026);
    up.beam('brass',raise(a,-.108),raise(c,-.108),.039,.013);
  };
  for(const x of xs)span(v(x,ys[0]),v(x,ys[3]));
  for(const y of ys)span(v(r.a,y),v(r.b,y));
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const a=xs[i],c=xs[i+1],l=ys[j],h=ys[j+1],u=(a+c)/2,w=(h+l)/2;
    up.face('red',[v(a,l),v(c,l),v(c,h),v(a,h)]);
    for(const d of [.13,.191]){
      const edge=[v(a+d,l+d),v(c-d,l+d),v(c-d,h-d),v(a+d,h-d)];
      for(let k=0;k<4;k++)up.beam('gold',raise(edge[k],-.009),raise(edge[(k+1)%4],-.009),.018);
    }
    lantern(up,lamps,r,u,w,v(u,w)[2]);
  }
  const [x,y]=r.ring[2],edge=r.ring[1][1];
  up.face('red',[v(x,y),v(r.b,y),v(r.b,edge),v(x,edge)]);
  lantern(up,lamps,r,(x+r.b)/2,(y+edge)/2,v(x,y)[2]);
  return true;
}
