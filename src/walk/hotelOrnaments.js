import {sweep,moulding} from './curves.js';
import {parisGirder} from './promenadeBeams.js';
import {along} from './batch.js';
import {height} from './structure.js';

// These motifs occur in H&W H1733. The ceiling rosettes sit over a
// diamond grid. The wall frieze is a separate row of intersecting hoops.
export function parisCeiling(b,m,up,r,bays,at){
  const v=r.parisien.beam;
  parisGirder(up,r,at,bays.map(t=>t.x));
  for(const {x,u,centre,lit} of bays){
    const y=r.lo+.039;
    const a=at(x,y,.015),c=at(u,v,.015);
    up.face('lattice',[a,at(x,v,.015),c,at(u,y,.015)],1,[[x,y],[x,v],[u,v],[u,y]]);
    // Seat the stem on the centre medallion rather than the lattice.
    const boss=d=>at(centre,(y+v)/2,d);
    up.rod('white',boss(.015),boss(.06),.087,24,.077,1,true);
    up.rod('cream',boss(.06),boss(lit?.073:.098),.064,20,lit?.06:.016,1,true);
    const pt=(t,rho)=>at((x+u)/2+Math.sin(t)*rho,(y+v)/2+Math.cos(t)*rho,.049);
    for(let k=0;k<32;k++){
      const p=k*Math.PI/16,q=p+Math.PI/16;
      for(const d of [.099,.344])up.beam('white',pt(p,d),pt(q,d),.033,.043);
      if(k%2===0)up.beam('white',pt(p,.105),pt(p,.334),.023,.022);
    }
  }
  // A shelf dresser and open rail are visible beyond the stand.
  for(let j=0;j<4;j++){
    const p=(x,y)=>[x,y,height(m,r.d,x,y)+1.08+.249*j];
    b.beam('fawn',p(r.b-.156,r.y-.861),p(r.b-.156,r.y+.861),.235,.036);
  }
}
export function frieze(b,point,l){
  if(l<.105)return;
  const n=Math.max(1,Math.round(l/.152));
  for(let i=0;i<n;i++){
    const p=j=>point((i+.5+Math.cos(j*Math.PI/7)*.57)/n,-.273+.091*Math.sin(j*Math.PI/7),.059);
    for(let j=0;j<14;j++)b.beam('white',p(j),p(j+1),.014,.013);
  }
  b.beam('white',point(0,-.371),point(1,-.371),.076,.03);
}
export function gardenArch(b,point,a,c,l,base=.821,top=2.27){
  const r=(c-a)*l/2;
  if(r<.107)return;
  for(const d of [0,.112]){
    if(d>r*.71)continue;
    const p=t=>point((a+c)/2+Math.cos(t)*(r-d)/l,top-r+Math.sin(t)*(r-d),.073);
    sweep(b,'white',(t,u,z)=>point((a+c)/2+Math.cos(t)*u/l,top-r+Math.sin(t)*u,.073+z),
      r-d,moulding(.032,.038,.003));
    if(!d&&r>.158)for(let j=1;j<8;j++){
      const t=j*Math.PI/8;
      b.beam('cream',p(t),point((a+c)/2+Math.cos(t)*(r-.112)/l,top-r+Math.sin(t)*(r-.112),.073),.018);
    }
    for(const t of [0,Math.PI]){
      const u=(a+c)/2+Math.cos(t)*(r-d)/l;
      b.beam('white',point(u,base,.073),p(t),.032,.038);
    }
  }
}

// The two panels are shown open in st0282. Keep their projection
// outside the clear opening. The track mechanism is not established.
export function diamonds(b,point,l){
  for(const i of [0,1]){
    const p=(u,z)=>point(i+(2*i-1)*(.081+u*.576)/l,z,-.113);
    b.face('etched',[p(0,.061),p(1,.061),p(1,1.977),p(0,1.977)]);
    const bar=(a,h,c,z,w=.058)=>b.beam('walnut',p(a,h),p(c,z),w,w);
    for(const h of [.056,.838,1.977])bar(0,h,1,h,.085);
    for(const j of [0,1]){
      bar(j,.042,j,1.994,.082);
      bar(.5,1.85,j*.713+.143,1.426);
      bar(j*.713+.143,1.426,.5,.984);
    }
    bar(.5,.051,.5,.995);
    bar(.5,1.851,.5,1.983);
    b.rod('brass',p(.134,.863),along(p(.134,.863),point(i,.863,-.227),.55),.031,12,.033,1,true);
  }
}
export function screen(b,point,left,right,l,outer=false){
  // Grilles under the glazed walk's inner cabin sashes, st0230.
  if((right-left)*l<.438)return;
  const count=outer?Math.max(1,Math.round((right-left)*l/.388)):1;
  for(let i=0;i<count;i++){
    const a=left+(right-left)*i/count+.046/l,c=left+(right-left)*(i+1)/count-.046/l;
    const w=(c-a)*l,h=.546,r=Math.min(w*.3,.128);
    const p=(x,z,d)=>point(a+x/l,.441+z,d);
    // Rounded shoulders leave a wide straight run through each panel.
    const edge=(inset,d)=>Array.from({length:28},(_,j)=>{
      const k=Math.floor(j/7),t=Math.PI*.5*(k+j%7/6);
      return p((k===0||k===3?w-r:r)+(r-inset)*Math.cos(t),
        (k<2?1:-1)*(h/2-r)+(r-inset)*Math.sin(t),d);
    });
    let prior;
    for(const [inset,depth] of [[-.02,.029],[-.02,.055],[-.014,.066],[-.005,.066],[0,.057],[0,.04]]){
      const now=edge(inset,depth);
      if(prior)b.loft('dark',prior,now,.91,[0,0,1]);
      prior=now;
    }
    // Triangulate in panel coordinates. A vertical loop is degenerate
    // in the deck plane.
    const centre=p(w/2,0,.04);
    for(const [j,q] of prior.entries())b.face('wicker',[centre,q,prior[(j+1)%prior.length]],outer?.38:.62);
    for(const s of [0,w])b.beam('dark',p(s,-.31,.035),p(s,.329,.035),.034,.033);
  }
}

// H1733 shows a circular vision light. A similar motif is visible
// in the reception photograph, April 1912 Fig. 4. Model the open pair against the return. Retain the
// clear passage on Fig. 2. No extra route through the service partition.
export function cafeLeaves(b,v,l){
  for(const j of [0,1]){
    const width=l/2-.021;
    const p=(x,z,d=.139)=>v(j+(2*j-1)*(x+.09)/l,z,d);
    const ring=(t,r,d)=>p(width/2+r*Math.cos(t),1.408+r*Math.sin(t),d);
    for(const [a,c] of [[.027,1.122],[1.694,1.983]])
      b.face('lattice',[p(0,a),p(width,a),p(width,c),p(0,c)]);
    sweep(b,'brass',(t,r,d)=>ring(t,r,.139+d),.182,moulding(.025,.045,.004),true);
    for(let i=0;i<32;i++){
      const t=i*Math.PI/16,u=t+Math.PI/16;
      const rect=a=>{
        const co=Math.cos(a),si=Math.sin(a),r=1/Math.max(Math.abs(co),Math.abs(si));
        return p(width/2*(1+r*co),1.408+.286*r*si);
      };
      b.face('cream',[ring(t,.184,.139),rect(t),rect(u),ring(u,.184,.139)]);
      b.face('glass',[p(width/2,1.408),ring(t,.184,.139),ring(u,.184,.139)]);
    }
    for(const x of [0,width])b.beam('cream',p(x,.018),p(x,1.992),.043,.048);
    for(const h of [.038,.744,1.963])b.beam('cream',p(0,h),p(width,h),.058,.056);
  }
}
