import {snapHead} from './plateFasteners.js';
import {bathBays,bathBeam,poolPosts} from '../ship/bathFloors.js';
import {ceilingAt} from './joinery.js';
import {height} from './structure.js';
import {raise,reviewPart} from './batch.js';
import {inside} from '../ship/partitions.js';
import {shellBreadth} from '../ship/sidelights.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

// Fig. 88 looks aft. Three tall fields lie between the entrance and
// the box fronts. The illustration suggests a lining, not another door.
export function bathFields(r,opening){
  const start=Math.max(opening.p[1],opening.q[1])+.115,end=r.hi-.106;
  const pitch=(end-start)/3;
  if(!(pitch>.24))throw new LayoutConflict(r.id+'/aft lining','Y','No room beside entrance');
  return Array.from({length:3},(_,i)=>({x:r.a+.019,y:start+(i+.5)*pitch,width:pitch-.064}));
}
function aftLining(b,m,r){
  const entrance=m.houses.F.openings.find(o=>o.owner===r&&o.type==='door');
  for(const {x,y,width} of bathFields(r,entrance)){
    const z=height(m,r.d,x,y),h=entrance.height;
    b.box('paint',x,y,z+.077,.017,width+.064,h-.077,.76);
    b.box('white',x+.011,y,z+.207,.013,width,h-.268,.86);
    for(const s of [-1,1]){
      b.box('paint',x+.021,y+s*width/2,z+.195,.019,.023,h-.233,.71);
      b.box('white',x+.017,y+s*(width/2-.017),z+.22,.01,.013,h-.307);
    }
    for(const level of [.207,h-.05])
      b.box('paint',x+.021,y,z+level-.012,.019,width,.024,.73);
    b.box('white',x+.022,y,z+.086,.028,width+.064,.044,.74);
  }
}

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
    for(const [q,s] of [[left,-1],[right,1]]){
      b.beam('walnut',v(q,.037,.016),v(q,2.39,.016),.081,.071);
      const px=q+s*.151;
      b.beam('inlay',v(px,.098,.045),v(px,2.39,.045),.119,.111);
      for(const h of [.068,.703,1.768,1.854,2.299])
        b.beam('gold',v(px,h,.046),v(px,h+.024,.046),.147,.137);
      for(const [u,k,r] of [[0,'brass',.084],[.04,'walnut',.096],[.14,'inlay',.131],[.252,'gold',.101]]){
        b.rod(k,v(px,1.868+u,.049),v(px,1.868+u+.123,.049),r,8,r*.97,1,true);
      }
    }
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
// The partitions and dressing-box doors already come from Plate V.
// The empty tank view faces the opposite way to the 1911 illustration.
function poolFront(b,m,r,pool){
  const x=r.b-.057,foot=y=>height(m,r.d,x,y),roof=y=>ceilingAt(m,r,x,y);
  const pitch=.762,first=pool.hi+.133,box=r.poolReturn;
  const limits=[r.hi,...Array.from({length:6},(_,i)=>first-i*pitch),box.hi];
  for(let i=1;i<limits.length;i++){
    const a=limits[i],c=limits[i-1];
    const edge=(y,t)=>[x+.012,y,foot(y)+t*(roof(y)-foot(y))];
    const cuts=[a,a+.081,c-.18,c];
    // The last bay lies in the shade of the projecting casing.
    const s=i===7?[.1,.15,.4,.42]:i===6?[.48,.69,.85,.15]:[.23,1.26,1.14,.052];
    for(let j=0;j<3;j++){
      const l=cuts[j],u=cuts[j+1];
      const lifts=[0,.08,.77,1],values=[.49,1,.93,.31];
      for(let k=0;k<3;k++){
        const lo=lifts[k],hi=lifts[k+1],d=values[k],v=values[k+1];
        b.face('white',[edge(l,lo),edge(u,lo),edge(u,hi),edge(l,hi)],
          [s[j]*d,s[j+1]*d,s[j+1]*v,s[j]*v]);
      }
    }
  }
  for(let j=0;j<6;j++){
    const y=first-j*pitch,z=foot(y),h=roof(y)-z;
    const depth=j===5?.043:.218;
    b.box('paint',x-depth/2,y,z,depth+.028,.022,h,.079);
    b.box('white',x-depth,y,z,.023,.053,h,.29);
    b.box('paint',x+.001,y+.046,z,.023,.092,h,.48);
    // 0280 shows paired horizontal rows low on the plating and at
    // the head, with single rows farther up the lower strake. They
    // cross the broad faces between the webs, not the flanges.
    // Heights and spacing are estimates from the repeated bays.
    const width=y-limits[j+2],count=Math.round(width/.1016);
    for(const level of [.216,.317,.582,.895,h-.326,h-.226]){
      for(let i=0;i<count;i++){
        const v=y-width*(i+.5)/count;
        if(v<limits[j+2]+.098)continue;
        // The heads in the recess share the shadow of the projecting
        // casing. Keep clear of the upper mounting ear.
        if(j===5&&Math.abs(v-(first-5.5*pitch))<.065&&level>h-.34)continue;
        snapHead(b,[x+.012,v,foot(v)+level],[-1,0,0],.017,j===5?.2:j===4?.64:.86);
      }
    }
    if(j===5)continue;
    for(const dir of [-1,1]){
      const p=(d,h)=>[x-depth-d,y+dir*.011,z+h];
      b.face('paint',[p(0,0),p(.187,0),p(0,.326)],.32);
      b.beam('paint',p(.187,0),p(0,.326),.041,.014,.32);
    }
  }
  b=reviewPart(b,'corner casings');
  // Plate V shows a small corner projection. Its depth, the plate
  // joints and the precise way it meets the shell are inferred.
  const at=(u,v,t)=>[u,v,height(m,r.d,u,v)*(1-t)+ceilingAt(m,r,u,v)*t];
  const skin=(u,v,s,t,values)=>b.face('white',[at(u,v,0),at(s,t,0),at(s,t,1),at(u,v,1)],values);
  for(const casing of r.returns){
    const forward=casing===box,sign=forward?-1:1;
    const a=forward?casing.a:casing.b,c=casing.hi,d=.094-shellBreadth(a,roof(c));
    if(r.sidelights.some(t=>t.x+t.rx>casing.a&&t.x-t.rx<casing.b))
      throw new LayoutConflict(r.id+'/return','X','Casing obstructs a side light');
    skin(a,c,a,d,[.77,.62,.99,.84]);
    skin(a,c,forward?x+.012:r.a+.016,c,[.28,.09,.31,.12]);
    b.beam('paint',at(a,c,0),at(a,c,1),.034,.034);
    for(const v of [d+.093,c-.062]){
      b.beam('paint',at(a,v,0),at(a,v,1),.033,.009,.83);
      for(let i=1;i<20;i++)snapHead(b,at(a+sign*.0165,v,i/20),[sign,0,0]);
    }
  }
  b=reviewPart(b,'round wall fitting');
  // Preserve the rim and two mounting ears. No crosshair or
  // invented dial markings. The function of this fitting is unclear.
  const y=first-5.5*pitch,z=foot(y)+(roof(y)-foot(y))*.792;
  const pt=(d,v=0,w=0)=>[x-d,y+v,z+w];
  for(const s of [-1,1]){
    b.rod('iron',pt(-.012,0,s*.231),pt(.044,0,s*.231),.048,20,.039,.61,true);
    snapHead(b,pt(.044,0,s*.244),[-1,0,0]);
  }
  b.rod('iron',pt(-.012),pt(.078),.221,44,.218,.63,true,true);
  b.rod('paint',pt(.078),pt(.09),.201,44,.189,.22,true,true);
  b.rod('paint',pt(.09),pt(.094),.175,44,.175,.52,true);
}
export function bathCeiling(b,up,m,r,lamps){
  const v=(x,y)=>[x,y,ceilingAt(m,r,x,y)-bathBeam.drop];
  if(r.id==='f-swimming'){
    const {pool}=m.baths;
    poolFront(reviewPart(b,'forward bulkhead'),m,r,pool);
    aftLining(reviewPart(b,'aft lining'),m,r);
    b=reviewPart(b,'shell frames');
    up=reviewPart(up,'overhead beams');
    // Longitudinal header over the dressing boxes. The transverse
    // members seat here, with curved brackets only at the shell.
    const head=x=>raise(v(x,r.hi),-.055);
    const inboard=m.houses[r.d].rooms.filter(t=>t.dressingScreen);
    const rear=inboard[0].hi;
    // Continue the transverse members through the ventilated heads.
    // The posts are under a longitudinal beam on their own axis.
    const postLine=poolPosts(pool)[0].y;
    const beam=x=>raise(v(x,postLine),-.127);
    up.beam('white',beam(r.a),beam(r.b),.116,.075);
    // The door heads end below an uninterrupted ventilation gap.
    up.beam('paint',head(r.a),head(r.b),.098,.083,.14);
    for(const x of r.frames){
      const edge=shellBreadth(x,v(x,r.lo)[2]-.106)-.117;
      const boxed=r.returns.find(t=>x>=t.a&&x<=t.b);
      const y=boxed?boxed.hi:Math.max(r.lo+.038,-edge),seat=v(x,y);
      const face=.038+bathBeam.channel,flange=face-.011;
      const at=(h,d)=>[x,d-shellBreadth(x,h),h];
      if(!boxed){
        const base=height(m,r.d,x),top=ceilingAt(m,r,x,y)-.123;
        // The inner lining sits 97 mm inside the skin. The channel
        // continues through it to the inner face of the plating.
        const web=bathBeam.channel-.022,mid=.038+web/2;
        b.beam('paint',at(base,mid),at(top,mid),.028,web,.36);
        b.beam('white',at(base,flange),at(top,flange),.078,.022,.86);
        for(let i=1;i*.125<top-base;i++)
          snapHead(b,at(base+i*.125,face),[0,1,0],.013);
      }
      up.beam('paint',v(x,r.hi),v(x,rear),.098,.21,.095);
      up.beam('white',seat,v(x,r.hi),.096,.21,1.27);
      up.beam('white',raise(seat,-bathBeam.flangeDrop),raise(v(x,r.hi),-bathBeam.flangeDrop),
        bathBeam.width,bathBeam.thickness,1.11);
      for(const side of [-1,1])for(const u of [.16,.274,.388,.502]){
        const p=v(x+side*.048,postLine+u);
        snapHead(up,raise(p,-.065),[side,0,0],.013);
      }
      const drop=.897;
      const toe=boxed?y:at(seat[2]-drop,flange)[1];
      const reach=boxed?.41:.754;
      const arc=a=>[x,toe+reach*(1-Math.cos(a)),seat[2]-drop+(drop-.115)*Math.sin(a)];
      const root=raise(seat,-.091);
      if(!boxed)up.face('paint',[root,[x,y,seat[2]-drop],arc(0)],.83);
      for(let i=0;i<10;i++){
        const p=arc(i*Math.PI/20),q=arc((i+1)*Math.PI/20);
        up.face('white',[root,p,q],1.24,null,[0,1,2]);
        up.beam('white',p,q,.094,.038);
        if(i>0&&i<9){
          const head=p.map((v,j)=>.83*v+.17*root[j]);
          for(const side of [-1,1])snapHead(up,head,[side,0,0],.013);
        }
      }
    }
    // The bulbs stand below the beam flanges in the print, just
    // inside the posts and at the toes of the outboard brackets.
    const bulb=(x,y)=>{
      const mount=ceilingAt(m,r,x,y)+.006;
      lamps.push({x,y,z:mount-.16,mount,d:r.d,r,watts:1.1,fixture:'bareBulb'});
    };
    const pitch=pool.length/bathBays;
    const nearest=x=>r.frames.reduce((a,b)=>Math.abs(x-a)<Math.abs(x-b)?a:b);
    for(const i of [3,6,9,11])
      for(const y of [pool.hi-.143,pool.lo+.155])bulb(nearest(pool.a+pitch*i),y);
    // Two pendant outlines interrupt the horizontal flange above
    // the third and fifth webs in 0280. Beam assignment inferred.
    for(const i of [2,4])bulb(nearest(pool.b+2*pitch),pool.hi+.133-i*pitch);
    return true;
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
    const n=Math.max(2,Math.round(Math.hypot(a[0]-c[0],a[1]-c[1])/.088));
    for(let k=0;k<n;k++){
      const [x,y,z]=a.map((q,i)=>q+(c[i]-q)*(k+.5)/n);
      up.box('brass',x,y,z-.089,.169,.051,.103,.86,a[0]===c[0]?0:Math.PI*.5);
    }
  };
  for(const x of xs)span(v(x,ys[0]),v(x,ys[3]));
  for(const y of ys)span(v(r.a,y),v(r.b,y));
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const a=xs[i],c=xs[i+1],l=ys[j],h=ys[j+1],u=(a+c)/2,w=(h+l)/2;
    up.face('red',[v(a,l),v(c,l),v(c,h),v(a,h)]);
    // Narrow intermediate spans visible between the main girders.
    for(const t of [.25,.75]){
      const y=l+(h-l)*t;
      up.beam('inlay',raise(v(a+.076,y),-.042),raise(v(c-.076,y),-.042),.096,.086);
      for(const k of [-1,1])up.beam('gold',raise(v(a+.076,y+k*.041),-.079),raise(v(c-.076,y+k*.041),-.079),.012,.021);
    }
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
