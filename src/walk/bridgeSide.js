import {tube} from './plantParts.js';
import {beamSpans} from './structure.js';
import {along,raise} from './batch.js';
import {bridgeGlass,bridgeShell} from '../ship/bridgeSide.js';
import {rounded} from './sideDoors.js';

// The horizontal painted bead runs under, not through, the windows.
// Attach the plate to the outside of the same partition as the lining.
// Positions in the return are interpolated on the chord of the window.
export function bridgePlate(b,model,w,low,high){
  const {p,q,opening:o}=w,side=Math.sign(p[1]);
  const edge=low.map(([x,k,z])=>[x,bridgeShell(x,k),z+.012]);
  const at=(t,h,d=0)=>{
    const [x,y,z]=along(...edge,t);
    return [x,y+side*d,z+h];
  };
  const stripe=(lo,hi)=>{
    const heights=[lo,lo,hi,hi],points=heights.map((h,j)=>{
      const i=j===0||j===3?0:1;
      return at(i,h??high[i][2]-edge[i][2]+.037);
    });
    b.face('bridgePlate',points,1,points.map(([x,y,z],i)=>[x,z-edge[i===0||i===3?0:1][2]]));
  };
  // Turn down onto the sheer strake and close the ends.
  b.face('ivory',[...edge,low[1],low[0]]);
  const {a,b:end}=model.houses.B.side;
  for(const i of [0,1]){
    if(Math.abs(edge[i][0]-(i?end:a))<.00001)
      b.face('ivory',[low[i],edge[i],at(i,high[i][2]-edge[i][2]),high[i]]);
  }
  b.rod('ivory',at(0,1.069,.009),at(1,1.069,.009),.035,9);
  if(!o){stripe(0,null);return;}
  const {w:span,sill,h,z}=bridgeGlass(o);
  stripe(0,sill);stripe(sill+h,null);
  // The radius is small but distinct at all four corners. Both the
  // outer plate and the inner square timber case have a real return.
  const profile=(r,margin,d,y0=z,H=h)=>{
    const pts=rounded(0,y0,span-2*margin,H-2*margin,r);
    return pts.map(([u,v])=>at(.5+u/span,v,d));
  };
  const rim=profile(.033,0,0);
  const sq=(y0,H,inner)=>rim.map(([x,y,v],j)=>{
    const i=j>=6&&j<18?0:1;
    return [edge[i][0],inner?p[1]:edge[i][1],edge[i][2]+y0+(j<12?H:0)];
  });
  const fill=(key,ring,outer)=>{
    for(let k=0;k<ring.length;k++)if(k%6!==5)b.face(key,[outer[k],ring[k],ring[k+1]]);
  };
  fill('ivory',rim,sq(sill,h,false));
  const stop=profile(.033,0,-.052);
  b.loft('paint',rim,stop);
  const gasket=profile(.029,.016,-.053);
  b.loft('iron',stop,gasket);
  const back=profile(.033,0,-.078);
  b.loft('dark',gasket,back);
  const inside=sq(o.sill,o.height,true);
  for(let i=0;i<back.length;i++){
    const j=(i+1)%back.length;
    b.face('paint',i%6===5?[inside[i],back[i],back[j],inside[j]]:[inside[i],back[i],back[j]]);
  }
  if(o.broadLight){
    b.beam('dark',at(0,z,-.061),at(1,z,-.061),.019,.026);
    // Hanging eyes exposed on the quay side of the promenade.
    const j=Math.round((o.centre-o.owner.a)/1.39);
    if(j%2===1){
      const f=i=>at(.23+.049*Math.cos(i)/span,.97+.031*Math.sin(i),.028);
      b.rod('paint',at(.23,.97),at(.23,.97,.033),.018,6);
      for(let k=0;k<12;k++)b.rod('ivory',f(k*Math.PI/6),f((k+1)*Math.PI/6),.0084,6);
    }
  }
  return gasket;
}

// Two short rows over the broad windows and scattered vertical rivets
// appear in the raking light in st0304. Representative pitches only.
export function bridgeTexture(g,n){
  g.fillStyle='#f5f4f1';g.fillRect(0,0,n,n);
  g.scale(n/3.6576,-n/3.2);g.translate(0,-3.2);
  function head(x,y){
    for(const [dx,dy,r,colour] of [[.004,-.005,.023,'#9f9d98'],[0,0,.022,'#dcdad8'],[-.006,.007,.014,'#fff']]){
      g.fillStyle=colour;g.beginPath();g.arc(x+dx,y+dy,r,0,Math.PI*2);g.fill();
    }
  }
  for(let i=0;i<40;i++){
    head((i+.2)*.09144,2.223);head((i+.72)*.09144,.097);
    if(i%10===0)for(let k=0;k<11;k++)head((i+.2)*.09144,.301+k*.171);
  }
}

// Side plating on the open parts of B. The aft transverse rails, the
// stairs in them, and the front breastwork are handled by the rim walk.
export function openBridgeSides(b,m){
  const strip=m.ship.floors.find(f=>f.d==='B').strips.find(q=>q.name==='Bridge deck');
  const {strips:levels,holes}=m.ship.floors.find(f=>f.d==='A');
  for(const part of m.weather.ends)for(const s of [-1,1]){
    const {dir,front,anchor,h,posts,gates,cover,length,turn}=part;
    const reach=t=>anchor+dir*t;
    const ordinate=u=>{
      const x=reach(u);
      const w=part.width(x);
      const y=part.join;
      return w+(y-part.width(anchor))*Math.max(0,1-u/2.17);
    };
    const seat=(u,d=0)=>[reach(u),s*(ordinate(u)+d)];
    const pos=(u,z,d=0)=>{
      const [x,y]=seat(u,d);
      return [x,y,strip.z(x,y)+z];
    };
    const cap=(u,d=0,drop=.089)=>{
      const [x,y]=seat(u,d);
      const roof=levels.find(v=>v.a<=x+.0001&&v.b>=x-.0001);
      return [x,y,roof.z(x,y)-drop];
    };
    const span=(a,c,z,d)=>[pos(a,z,d),pos(c,z,d)];
    const n=Math.ceil(length/.741);
    const u=Array.from({length:n+1},(_,i)=>i*length/n);
    u.push(...gates.flatMap(k=>[k-.473,k+.473]),turn,cover);
    u.sort((a,c)=>a-c);
    for(let i=0;i<u.length-1;i++){
      const a=u[i],c=u[i+1];
      const gate=gates.some(k=>Math.abs((a+c)/2-k)<.473);
      b.face(gate?'paint':'ivory',[...span(a,c,0),...span(a,c,h).reverse()]);
      b.face('paint',[...span(a,c,0),...span(a,c,.003,-.105).reverse()]);
      b.beam('paint',...span(a,c,.049,-.035),.079,.091);
      if(a>=turn)b.beam('walnut',...span(a,c,h),.118,.061);
      if(c<=cover+.00001){
        const top=t=>cap(t,-.037,.168);
        b.beam('white',top(a),top(c),.093,.179);
        b.beam('paint',cap(a,-.037,.26),cap(c,-.037,.26),.151,.027);
      }
    }
    // A true curved return from the upper edge to the rail (Stuart,
    // st0386), with a radiused outer lip along the exposed cut.
    const arc=t=>{
      const dx=turn*(1-Math.cos(t));
      return along(cap(dx),pos(dx,h),Math.sin(t));
    };
    for(let i=0;i<24;i++){
      const l=i*Math.PI/48,r=(i+1)*Math.PI/48;
      const left=pos(turn*(1-Math.cos(l)),h),right=pos(turn*(1-Math.cos(r)),h);
      b.face('ivory',i===23?[left,right,arc(l)]:[left,right,arc(r),arc(l)]);
      b.rod('white',arc(l),arc(r),.026,8);
    }
    for(const k of gates){
      for(const j of [-1,1]){
        const v=k+j*.473;
        b.beam('iron',pos(v,.03,.003),pos(v,h,.003),.008,.009);
        b.beam('paint',pos(v,.052,-.047),pos(v,h-.031,-.047),.038,.089);
      }
      for(const z of [.22,.79]){
        b.rod('paint',pos(k-.473,z,.029),pos(k-.473,z+.104,.029),.022);
        b.beam('white',...span(k-.583,k-.293,z+.048,.011),.03,.035);
      }
    }
    for(const x of posts){
      const v=(x-anchor)*dir,d=-.082;
      b.rod('white',pos(v,.063,d),cap(v,d,.214),.064,28,.064,1,true,true);
      b.rod('paint',pos(v,h,d),pos(v,h+.122,d),.09,28,.073,1,true,true);
      const w=ordinate(v);
      for(const [lo,hi] of beamSpans(holes,x,s,w-3.999,w+d,.134))
        b.beam('paint',cap(v,lo-w,.199),cap(v,hi-w,.199),.134,.206);
    }
    for(let v=.389;v<length-.1;v+=.915){
      if(gates.some(k=>Math.abs(k-v)<.55))continue;
      const d=-.05;
      b.beam('paint',pos(v,.061,d),pos(v,h-.02,d),.045,.082);
      b.rod('white',pos(v,.062,-.243),pos(v,.714,-.061),.018,7);
    }
    if(front){
      // Rounded return of the pipe below the forward wing in st0391.
      // The bend reaches inboard as it descends. Viewed almost
      // end-on, the offset accounts for its breadth in st0391.
      const v=part.pipe-anchor,r=.236;
      const offset=t=>m.weather.width-.222-ordinate(t);
      const run=t=>cap(t,offset(t),.426);
      // Carry a single section around the elbow. The old three open
      // tubes had different end planes and exposed a dark wedge.
      const pipe=t=>{
        const u=v-r+r*Math.sin(t),f=1-Math.cos(t);
        return cap(u,offset(u)-(offset(v)+.132)*f*f*(3-2*f),.426+r*f);
      };
      tube(b,'paint',[run(.027),...Array.from({length:25},(_,i)=>pipe(i*Math.PI/48)),pos(v,.017,-.132)],.057,24);
      for(const k of [.19,.55,.91]){
        const u=v*k;
        b.rod('white',run(u),cap(u,offset(u),.152),.023,8);
        b.rod('white',run(u-.026),run(u+.026),.075,24,.075,1,true,true);
      }
      // The small two-part dark rectangle is visible on the outer
      // plate in st0345, st0348 and st0386. No hole through the steel.
      if(s<0)for(const z of [.34,.53])
        b.face('dark',[...span(.61,1.36,z,.018),...span(.61,1.36,z+.152,.018).reverse()]);
    }
  }
}
