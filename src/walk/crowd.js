// Local steering in ship coordinates. Each solve starts at an absolute
// replay tick, so seeking, pausing and camera cuts do not wind back a
// second simulation. The ship schedule owns progress and boarding.
const hz=5,bin=1.85;
const key=(x,y)=>Math.floor(x/bin)*64+Math.floor(y/bin);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const visible=q=>q.d&&q.status!=='unresolved'&&q.status!=='handling'&&q.status!=='carried';

// Do not move someone through a wall, down a tread or through a shut
// watertight gate to clear another person. Keep ladder samples on axis.
function offset(a,dx,dy,nav,blocked,time){
  const len=Math.hypot(dx,dy);
  if(len<.002)return;
  const n=Math.ceil(len/.085),m=Math.min(1,(a.walk?.68:.45)/len);
  dx*=m;dy*=m;
  let x=a.x,y=a.y,z=a.z;
  if(a.d==='lookout'||a.climbing)return;
  if(nav){
    for(let i=1;i<=n;i++){
      const q=nav.next(a,a.x+dx*i/n,a.y+dy*i/n);
      if(!q||q.d!==a.d||q.kind==='step'||Math.abs(q.z-a.z)>.085||blocked?.(a,q,time))break;
      x=q.x;y=q.y;z=q.z;
    }
  }else{x+=dx;y+=dy;}
  a.ox=x-a.x;a.oy=y-a.y;a.oz=z-a.z;
}

// Routes were baked for a visitor with an 18 cm radius. Reserve
// shoulder room for a clothed walker before resolving other people.
// Probe either side of the travel line, including the next half step
// so a doorway or brief gap in the panelling doesn't jerk the hips.
function shoulderRoom(a,nav){
  if(!nav?.blocked||a.climbing)return;
  const speed=Math.hypot(a.vx,a.vy);
  if(speed<.05)return;
  const c=a.vx/speed,s=a.vy/speed,scale=a.p.scale;
  const z=a.z+.76*scale;
  function pressure(side){
    let push=0;
    for(const along of [0,.28,-.28]){
      const x=a.x+c*along,y=a.y+s*along;
      const hit=u=>nav.blocked(x-s*side*u*scale,y+c*side*u*scale,z,0,.16*scale,.7*scale);
      if(!hit(.238))continue;
      let lo=0,hi=.238;
      for(let i=0;i<4;i++){
        const m=(lo+hi)/2;
        if(hit(m))hi=m;else lo=m;
      }
      push=Math.max(push,(.238-hi)*(along?.83:1));
    }
    return push;
  }
  const shift=(pressure(-1)-pressure(1))*scale;
  if(!shift)return;
  a.sx-=s*shift;a.sy+=c*shift;
}

export function pedestrianFlow(people,base,nav,blocked){
  const agents=people.map((p,i)=>({p,i,r:.269*p.scale,pose:{}}));
  const bins=new Map(),active=[],pool=[];
  const intent=new Map(),poses=new Map(),zero=new Float32Array(people.length*3);
  const lastArrival=people.reduce((end,p)=>Math.max(end,p.arrive??Infinity),0);
  function solve(tick,final=true){
    const snapshots=final?poses:intent;
    if(tick>hz*lastArrival+1)return zero;
    if(snapshots.has(tick))return snapshots.get(tick);
    const t=tick/hz;
    const result=new Float32Array(people.length*3);
    snapshots.set(tick,result);
    if(snapshots.size>4)snapshots.delete(snapshots.keys().next().value);
    const before=final&&solve(tick-1,false),now=final&&solve(tick,false),after=final&&solve(tick+1,false);
    bins.clear();active.length=0;
    let used=0;
    for(const a of agents){
      const q=base(a.p,t,a.pose);
      if(!visible(q))continue;
      a.x=q.x;a.y=q.y;a.z=q.z;a.d=q.d;a.walk=q.walk;a.climbing=q.climbing;
      a.vx=q.vx;a.vy=q.vy;
      a.ox=a.oy=a.oz=a.sx=a.sy=0;
      a.bin=key(q.x,q.y);
      let bucket=bins.get(a.bin);
      if(!bucket){
        bucket=pool[used]??=[];used++;
        bucket.length=0;bins.set(a.bin,bucket);
      }
      bucket.push(a);
      if(q.walk)active.push(a);
    }
    function neighbours(a,fn){
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const bucket=bins.get(a.bin+i*64+j);
        if(bucket)for(const b of bucket){
          if(b===a||Math.abs(a.z-b.z)>.56)continue;
          fn(a,b);
        }
      }
    }
    const affected=new Set(active);
    // Predict the closest point on the relative trajectory. A straight
    // encounter keeps the same passing side on approach and departure.
    function anticipate(a,b){
      if(b.walk&&b.i<a.i)return;
      const x=a.x-b.x,y=a.y-b.y,vx=a.vx-b.vx,vy=a.vy-b.vy;
      const v2=vx*vx+vy*vy;
      // Slow overtakes on a promenade can take many seconds. A fixed
      // time horizon would push the two walkers lengthwise, then swap
      // their places in one frame. Preserve a minimum passing distance.
      const passing=a.p.track&&b.p.track&&a.vx*b.vx>0;
      if(v2<(passing?.000001:.025)||x*x+y*y>bin*bin)return;
      const speed=Math.sqrt(v2);
      const tau=-(x*vx+y*vy)/(passing?speed*Math.max(speed,.92):v2);
      if(tau<-.78||tau>1.08)return;
      const nx=vy/speed,ny=-vx/speed;
      const side=x*nx+y*ny;
      const gap=a.r+b.r+.11-Math.abs(side);
      if(gap<=0)return;
      const f=clamp((tau>0?1.08-tau:.78+tau)/.69,0,1);
      const push=gap*(side<-.025?-1:1)*f*f*(3-2*f);
      const share=b.walk?.5:.59;
      a.sx+=nx*push*share;a.sy+=ny*push*share;
      b.sx-=nx*push*(1-share);b.sy-=ny*push*(1-share);
      affected.add(b);
    }
    if(!final){
      for(const a of active){
        shoulderRoom(a,nav);
        neighbours(a,anticipate);
      }
      for(const a of affected){
        const k=a.i*3;
        result[k]=a.sx;result[k+1]=a.sy;
      }
      return result;
    }
    // Smooth the intention before enforcing wall and shoulder clearance.
    // Filtering the final positions would let two people pass through
    // one another in the middle of a turn.
    for(let i=0;i<used;i++)for(const a of pool[i]){
      const k=a.i*3;
      const x=(before[k]+2*now[k]+after[k])*.25;
      const y=(before[k+1]+2*now[k+1]+after[k+1])*.25;
      if(x*x+y*y<.000004)continue;
      affected.add(a);
      offset(a,x,y,nav,blocked,t);
    }
    // Project remaining shoulder overlaps. A neighbour backed against
    // joinery transfers the unused correction to the other person.
    function separate(a,b){
      let x=a.x+a.ox-b.x-b.ox,y=a.y+a.oy-b.y-b.oy;
      const width=a.r+b.r+.012;
      if(x*x+y*y>=width*width)return;
      const d=Math.hypot(x,y);
      if(d<.001){x=0;y=a.i<b.i?-1:1;}
      const amount=(width-d)/(d<.001?1:d);
      const dx=x*amount,dy=y*amount;
      const ox=a.ox,oy=a.oy;
      offset(a,ox+dx*.55,oy+dy*.55,nav,blocked,t);
      offset(b,b.ox-dx+a.ox-ox,b.oy-dy+a.oy-oy,nav,blocked,t);
      affected.add(b);
    }
    for(let pass=0;pass<5;pass++)for(const a of affected)neighbours(a,separate);
    for(const a of affected){
      const k=a.i*3;
      result[k]=a.ox;result[k+1]=a.oy;result[k+2]=a.oz;
    }
    return result;
  }
  // Filter the offset only. The underlying route keeps its original
  // corners, tread heights and activation times.
  let last,prior,timeA,timeB,next,u;
  function sample(p,t,eye,heading){
    if(last!==t){
      const tick=Math.floor(t*hz);
      prior=solve(tick-1);timeA=solve(tick);timeB=solve(tick+1);next=solve(tick+2);u=t*hz-tick;last=t;
    }
    const q=base(p,t);
    if(!visible(q))return q;
    const k=p.index*3;
    const close=eye&&Math.abs(eye.z-q.z-1.6)<.55&&Math.abs(eye.x-q.x)<1.4&&Math.abs(eye.y-q.y)<1.4;
    if(!close&&!timeA[k]&&!timeA[k+1]&&!timeB[k]&&!timeB[k+1]&&
       !prior[k]&&!prior[k+1]&&!next[k]&&!next[k+1])return q;
    // Spread unusually large corrections over the adjacent steps.
    const ax=timeA[k],ay=timeA[k+1],bx=timeB[k],by=timeB[k+1];
    let dx=bx-ax,dy=by-ay,ox=ax,oy=ay;
    if(dx||dy||prior[k]!==ax||prior[k+1]!==ay||next[k]!==bx||next[k+1]!==by){
      const f=clamp((Math.hypot(dx,dy)-.16)*.72,0,.25);
      const w0=f*dx,w1=f*dy;
      const l=clamp((Math.hypot(ax-prior[k],ay-prior[k+1])-.16)*.72,0,.25);
      const r=clamp((Math.hypot(bx-next[k],by-next[k+1])-.16)*.72,0,.25);
      ox+=w0+l*(prior[k]-ax);oy+=w1+l*(prior[k+1]-ay);
      dx=bx-w0+r*(next[k]-bx)-ox;dy=by-w1+r*(next[k+1]-by)-oy;
    }
    ox+=u*dx;oy+=u*dy;
    // Ease a path around the walking visitor, including while the
    // replay is paused. A free exterior camera never moves the crowd.
    if(close){
      const angle=q.walk?q.yaw:(heading??0),nx=Math.sin(angle),ny=-Math.cos(angle);
      const rx=q.x+ox-eye.x,ry=q.y+oy-eye.y,side=rx*nx+ry*ny;
      const along=Math.abs(ry*nx-rx*ny);
      const f=clamp((1.32-along)/.91,0,1);
      const push=Math.max(0,.6-Math.abs(side))*(side<0?-1:1)*f*f*(3-2*f);
      ox+=nx*push;oy+=ny*push;
    }
    // Standing neighbours interpolate between already checked offsets.
    // Moving feet need a fresh clearance check along the route.
    if(close||q.walk&&ox*ox+oy*oy>.000004){
      q.ox=q.oy=q.oz=0;
      offset(q,ox,oy,nav,blocked,t);
      q.x+=q.ox;q.y+=q.oy;q.z+=q.oz;
    }else{
      q.x+=ox;q.y+=oy;
      q.z+=timeA[k+2]+u*(timeB[k+2]-timeA[k+2]);
    }
    if(q.walk&&!q.climbing){
      const vx=q.vx+hz*dx,vy=q.vy+hz*dy;
      const speed=Math.hypot(vx,vy);
      if(speed>.05){
        // Preserve the route's gradual turn across a threshold. Only add
        // the angular change caused by steering around an obstacle.
        // Centre the steering direction on the current instant. A
        // piecewise-constant derivative used to twitch at every 5 Hz tick.
        const drift=j=>.5*hz*((1-u)*(timeB[j]-prior[j])+u*(next[j]-timeA[j]));
        const turn=Math.atan2(q.vy+drift(k+1),q.vx+drift(k))-Math.atan2(q.vy,q.vx);
        q.yaw+=clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-.55,.55);
      }
      q.walk=clamp(speed,0,1);
    }
    return q;
  }
  return sample;
}
