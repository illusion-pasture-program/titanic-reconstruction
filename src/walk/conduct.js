// Interpret the route in ship coordinates. Reactions are hypotheses,
// sampled from replay time. They never alter the hydraulic run or boarding.
import {treadStep} from './footsteps.js';
import gestures from './gestures.json' with {type:'json'};
import {socialMotion,socialHand,socialTakes} from './social.js';
import {ramp} from '../ship/services.js';
import {warning,helmOrder} from '../ship/manoeuvre.js';

const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const key=(x,y)=>Math.floor(x/2)*64+Math.floor(y/2);
function noise(id){
  let n=Math.imul(id^id>>>16,0x45d9f3b);
  n=Math.imul(n^n>>>16,0x45d9f3b);
  return ((n^n>>>16)>>>0)/4294967296;
}
export function traits(p){
  const n=k=>noise(p.id*43+k);
  const child=p.age!=null&&p.age<15,elder=p.age>=60;
  return {child,elder,side:n(1)<.5?1:-1,beat:n(2)*31,
    width:(child?.92:1)*(.89+.21*n(3)),face:.91+.19*n(4),
    colour:n(5),skin:n(6),hair:elder?.85+.15*n(7):n(7)*.63,
    nerve:n(8),cadence:.82+n(9)*.38};
}

// Shoulder-relative reach in metres. Reverse the take on release and
// mirror unilateral gestures for the other hand. The final few cm of
// a grip depend on the position of the passenger, rail or bundle.
export function wrist(act,side,hand){
  const social=socialTakes[act.clip];
  if(social)return socialHand(social,act,side,hand);
  const path=gestures[act.clip];
  if(!path||!act.amount)return hand;
  const mirror=act.side<0?-1:1;
  const k=side*mirror>0?0:3;
  const frame=clamp(act.amount,0,1)*(path.length-1),i=Math.floor(frame);
  const a=path[i],b=path[Math.min(i+1,path.length-1)];
  const read=j=>(a[k+j]+(frame-i)*(b[k+j]-a[k+j]))*.001;
  const w=ramp(act.amount*3);
  const angle=act.clip==='point'&&side===act.side?(act.point??0)*act.amount:0;
  const c=Math.cos(angle),s=Math.sin(angle);
  hand.x+=w*(read(0)*c-mirror*read(1)*s-hand.x);
  hand.y+=w*(side*.198+mirror*read(1)*c+read(0)*s-hand.y);
  hand.z+=w*(.49+read(2)-hand.z);
  return hand;
}

// Index the same polylines that produce the visible crowns, including
// gaps at stair heads. Heights, not deck labels, select a sloping rail.
export function railIndex(paths){
  const bins=new Map();
  for(const path of paths)for(let i=1;i<path.length;i++){
    const [x,y,z]=path[i-1],[a,b,c]=path[i];
    const u=a-x,v=b-y,w=c-z,l=u*u+v*v+w*w;
    if(l<1e-8)continue;
    const rail={x,y,z,u,v,w,l};
    for(let j=Math.floor((Math.min(x,a)-1)/2);j<=Math.floor((Math.max(x,a)+1)/2);j++)
      for(let k=Math.floor((Math.min(y,b)-1)/2);k<=Math.floor((Math.max(y,b)+1)/2);k++){
        const cell=j*64+k;
        if(!bins.has(cell))bins.set(cell,[]);
        bins.get(cell).push(rail);
      }
  }
  // Resolve ambiguous parallel rails once per flight, from the route
  // itself. A seek into the middle must choose the same hand as a walk.
  const flights=new WeakMap();
  function flight(p,i){
    const last=flights.get(p);
    if(last&&i>=last.first&&i<=last.end)return last;
    const {path,scale}=p;
    let first=i,end=i;
    while(treadStep(path,first-1))first--;
    while(treadStep(path,end+1))end++;
    const k=4*Math.floor((first+end)/2);
    const centre={onStair:true,x:path[k]/1000,y:path[k+1]/1000,z:path[k+2]/1000,
      yaw:Math.atan2(path[k+5]-path[k+1],path[k+4]-path[k])};
    const rail=find(centre,scale,.85,.08,0,p.traits?.side);
    const value={first,end,side:rail?.side??p.traits?.side};
    flights.set(p,value);
    return value;
  }
  function find(q,scale,hip,lean,only,prefer){
    const bin=bins.get(key(q.x,q.y));
    if(!bin)return;
    const c=Math.cos(q.yaw),s=Math.sin(q.yaw);
    let best=Infinity,hit;
    for(const r of bin){
      const dx=r.x-q.x,dy=r.y-q.y,dz=r.z-q.z;
      // Project a steady hand position onto the whole polyline. Ranking
      // segments by arm length instead favours the high endpoint of
      // each successive segment and makes the wrist saw up and down.
      const ahead=q.onStair?.10:.24,high=q.onStair?1.035:hip-.005;
      const t=clamp(((ahead*scale*c-dx)*r.u+(ahead*scale*s-dy)*r.v+(high*scale-dz)*r.w)/r.l,0,1);
      const x=((dx+r.u*t)*c+(dy+r.v*t)*s)/scale;
      const y=((dy+r.v*t)*c-(dx+r.u*t)*s)/scale,z=(dz+r.w*t)/scale;
      if(x<-.24||x>.58||Math.abs(y)<.19||z<.63||z>1.24)continue;
      const length=Math.hypot(x-.49*Math.sin(lean),Math.abs(y)-.2,z-hip-.49*Math.cos(lean));
      const side=Math.sign(y);
      const score=Math.hypot(x-ahead,y,z-high)-(side===prefer?.055:0);
      if(length>=.625||score>=best||only&&side!==only)continue;
      best=score;
      hit={side,x,y,z,weight:ramp((.625-length)/.075)*ramp((x+.24)/.15)*ramp((.58-x)/.18)};
    }
    return hit;
  }
  return (q,scale,hip,lean,p)=>{
    if(!q.onStair||!p?.path||q.segment==null)return find(q,scale,hip,lean);
    const {first,end,side}=flight(p,q.segment);
    const hit=find(q,scale,hip,lean,side);
    if(hit)hit.weight*=ramp((q.segment+q.u-first)/1.4)*ramp((end+1-q.segment-q.u)/1.4);
    return hit;
  };
}

// Time windows are staggered per person. The same pause plays identically
// after a seek. Never randomise inside a frame.
function pulse(t,period,length){
  const u=((t%period)+period)%period;
  return ramp(u/.88)*ramp((length-u)/.92);
}

// Only a hot bank on the worker's side of the boiler can be tended.
export function workingFire(q,fires){
  let best=2.1,found;
  for(const f of fires){
    if(!(f.hot>.08)||f.s*(q.x-f.x)<.25)continue;
    const distance=Math.hypot(q.x-f.x,q.y-f.y)-.42*f.open;
    if(distance<best){best=distance;found=f;}
  }
  return found;
}

// Follow the next stretch of the passenger's route. A repeated point
// represents a wait at assembly. Never direct someone through a stop.
function direction(peer,q){
  const {p,q:other}=peer;
  for(let i=other.waypoint+1;i<p.at?.length&&i<other.waypoint+8;i++){
    const x=p.path[i*4]/1000-other.x,y=p.path[i*4+1]/1000-other.y;
    if(x*x+y*y<.20)continue;
    return wrap(Math.atan2(y,x)-q.yaw);
  }
}

export function reaction(p,q,t,pose,depth,peer,fire,motionTime=t){
  const a=p.traits??traits(p),clock=motionTime*a.cadence+a.beat;
  const c=Math.cos(q.yaw),s=Math.sin(q.yaw);
  // Free surface slopes in ship axes. Lean uphill and flex the knees.
  const x=pose.sx??0,y=pose.sy??0;
  const ahead=x*c+y*s,across=y*c-x*s;
  const wet=ramp(depth/(.46*p.scale)),tilt=ramp((Math.hypot(x,y)-.018)/.13);
  const weight=clamp(wet+.72*tilt,0,1);
  const strain=clamp(.18*ramp(t/4200)+wet*.5+tilt*.42+(p.blocked?.17:0),0,1);
  const shiver=wet*pulse(clock,7.3,2.8)*(1-q.walk);
  const check=peer?pulse(clock,7.1,4.4):0;
  const pause=Number.isFinite(p.board)?ramp((t-p.board+5)/2)*ramp((p.board-t)/1.5):0;
  const scan=pulse(clock,15.6,4.25)*(q.walk?.35:1);
  const stumble=q.walk&&!q.onStair?weight*pulse(clock,19+8*a.nerve,1.42)*1.9:0;
  const gaze=peer?clamp(wrap(Math.atan2(peer.dy,peer.dx)-q.yaw),-1.1,1.1):0;
  let yaw=gaze*check+a.side*(scan*.67+pause*.42);
  // Watch the next tread, with short glances up along the flight.
  const glance=pulse(clock,4.8,2.2);
  if(q.walk)yaw+=.055*Math.sin(clock*1.44)+a.side*.10*glance;
  let pitch=(q.onStair?.235-.155*glance:.032)+wet*.16+pause*.23+.29*stumble;
  if(peer)pitch+=check*clamp((p.scale-peer.p.scale)*1.45,-.36,.48);
  let clip,amount=0,reach;
  const crew=p.role==='deck'||p.role==='victualling';
  const guide=crew&&peer?.p.passenger&&t>600&&!q.onStair?direction(peer,q):undefined;
  let side=a.side,point=0;
  const beat=(start,len)=>ramp((t-start)/.64)*ramp((start+len-t)/.84);
  if(q.yielding){
    const {weight,glance,side:step}=q.yielding;
    clip='yield';side=step>0?-1:1;amount=.8*weight;
    yaw+=clamp(glance,-.82,.82)*weight;pitch+=.08*weight;
  }else if(q.activity==='service'&&!q.walk){
    clip='cuff';amount=pulse(clock,7.1,3.2);pitch+=.16+.15*amount;
  }else if(q.activity==='rail'&&!peer){
    pitch+=.12+.14*Math.sin(.51*clock);
  }else if(p.role==='deck'&&q.d==='boat'&&!q.walk&&!p.room&&(q.status==='crew'||q.status==='rounds')){
    // An open-deck watch scans the horizon, checks the rail and turns
    // towards the warning. Keep both feet at the assigned station.
    const rail=pulse(clock,13.3,4.5);
    const look=beat(warning+.4+a.nerve*2,46);
    const bearing=wrap(-.35-q.yaw);
    yaw=(.68*Math.sin(clock*.48)+.28*rail)*(1-look)+clamp(bearing,-1,1)*look;
    pitch+=.41*rail*(1-look)+.14*look;
    clip='brim';amount=.74*pulse(clock,18.6,3.1)*(1-look);
  }
  if(q.d==='lookout'&&!q.walk&&t<p.depart){
    const call=p.id===1332;
    clip=call?'call':'point';side=-1;
    amount=beat(warning+(call?1:.2),call?5:3.8);
    yaw=.14*Math.sin(clock*.47)-.31*beat(-9,24);
    pitch+=.36*beat(-6,17);
  }
  if(q.d==='C'&&q.x>207&&q.x<223&&q.y<0&&t>2&&t<450){
    const glance=ramp((8-Math.hypot(q.x-216,q.y+9))/5)*beat(2,448);
    yaw+=glance*clamp(wrap(Math.atan2(-9-q.y,216-q.x)-q.yaw),-.74,.74);
    pitch+=.41*glance;
  }
  // Look ahead on watch, then check the starboard side and call
  // across the bridge. Individual timing avoids a synchronised salute.
  if(q.status==='crew'&&!q.walk&&t<p.depart&&
      (p.room==='navigation-bridge'||p.room==='boat-wheelhouse')){
    const end=ramp((p.depart-t)/2);
    const check=pulse(clock,17.8,6.2),alert=ramp((t-warning)/5)*ramp((115-t)/28);
    yaw+=end*(.48*Math.sin(clock*.52)-.59*alert);
    pitch+=.21*check*end;
    clip=p.room==='navigation-bridge'&&alert>.1?'call':'point';
    side=-1;point=-.36;
    const delay=.26*(p.id%5);
    amount=end*Math.max(check*(.38+.42*alert),beat(helmOrder+delay,3.1),beat(delay,3.6));
  }
  const tending=fire&&p.role==='engineering'&&q.d==='tankTop'&&!q.walk&&depth<.37&&t<p.depart;
  const support=!a.child&&peer&&(peer.kin||crew)&&(peer.p.traits?.child||peer.p.traits?.elder||peer.q.onStair&&tilt>.15);
  if(!clip&&p.carried){
    clip='hold';amount=1;pitch+=.35*pulse(clock,10,3.8);
  }else if(!clip&&support&&peer.distance<1.03&&peer.distance>.42){
    const forward=(peer.dx*c+peer.dy*s)/p.scale;
    const side=(peer.dy*c-peer.dx*s)/p.scale;
    const target=peer.p.scale/p.scale;
    const z=(peer.q.z-q.z)/p.scale+1.28*target;
    const x=forward,y=side-Math.sign(side)*.195*target;
    const l=Math.hypot(x,Math.abs(y)-.2,z-1.36);
    if(x>-.07&&Math.abs(y)>.18&&l<.59){
      amount=ramp((.59-l)/.09)*ramp((t+1)/2);
      reach={x,y,z,side:Math.sign(y),weight:amount,person:peer.p.id};
      yaw+=gaze*.33;clip='help';
    }
  }
  if(!clip&&weight>.24&&q.walk){clip='balance';amount=clamp(.12*wet+.31*tilt+stumble,0,1);}
  if(!clip&&Math.abs(guide)<1.35){
    clip='point';amount=pulse(clock,11.3,4.1);
    side=guide<0?-1:1;point=guide-side*.19;
    yaw+=(.67*guide-yaw)*amount;
  }
  if(!clip&&tending){
    clip='haul';amount=pulse(clock,fire.open>.5?5.2:12.6,4.8)*ramp((p.depart-t)/1.1);
    pitch+=.28*amount;
  }
  if(!clip&&t>p.belt&&(t-p.belt<5.4||pulse(clock,34,4.4)>0)){
    clip='belt';amount=t-p.belt<5.4?pulse(t-p.belt,6,5.4):pulse(clock,34,4.4);pitch+=.3*amount;
  }
  if(!clip&&pause){clip='hold';amount=pause;}
  if(!clip&&!q.walk&&wet>.12){clip='cold';amount=wet*(.75+.25*shiver);}
  if(!clip&&!q.walk&&t>900&&(q.d==='boat'||q.d==='A')&&!peer?.kin&&a.nerve<.67){
    const huddle=pulse(clock,27+13*a.colour,4.3+2.4*a.nerve);
    if(huddle){clip='cold';amount=huddle;pitch+=.15*huddle;}
  }
  if(!clip&&!q.walk&&t>600&&scan&&a.nerve<.45){
    clip=peer?'call':'brim';amount=.63*scan;
  }
  let speech=0;
  const social=!clip&&wet<.075&&tilt<.46&&socialMotion(p,q,peer,t,a,motionTime);
  if(social){
    ({clip,amount,side}=social);
    speech=social.speech??0;
    yaw=yaw*(1-.68*(social.focus??amount))+social.look;
    pitch+=social.nod;
  }else if(peer?.kin&&!q.walk&&!peer.q.walk&&wet<.3&&!clip&&t>4200){
    // The later, subdued family conversation takes over as the earlier
    // exchanges fade. Do not start a second conversation in their pauses.
    const hush=ramp((t-4200)/2000);
    const phase=t+.39*p.ticket+(p.id>peer.p.id?5.7:0);
    const talk=hush*pulse(phase,11.4,4.8),listen=hush*pulse(phase+5.7,11.4,4.8);
    yaw+=(gaze-yaw)*(.89*talk+.72*listen);
    pitch+=.058*listen*Math.sin(phase*5.4);
    speech=talk*(.35+.19*Math.sin(phase*13)+.15*Math.sin(phase*21));
  }
  // Subtle collective skyward glance when distress rockets fire on the boat/promenade decks
  const rocketWindow=!q.walk&&(q.d==='boat'||q.d==='A')&&t>3900&&t<7000;
  const rocketLook=rocketWindow?pulse((t-3904+a.beat*.3),42,5.5):0;
  if(rocketLook){
    yaw+=(-0.38*a.side-yaw)*rocketLook*.55;
    pitch-=0.32*rocketLook;
  }
  const baseTurn=!q.walk&&peer&&peer.distance<1.98?clamp(gaze,-.85,.85)*(peer.kin?.52:.26):0;
  const blink=1-ramp(Math.abs(((clock%4.73+4.73)%4.73)-2.2)/.115);
  const bob=.007*Math.sin(clock*(1.3+.8*strain));
  const roll=clamp(across,-.16,.16)*.81+.014*Math.sin(clock)+.018*shiver*Math.sin(t*46);
  return {clip,amount,reach,point,side,wet,tilt,strain,blink,stumble,
    phase:social?.phase??(clip==='brim'?amount*.5:clip==='yield'||clip==='cuff'?.55:undefined),
    turn:clamp((social?.turn??0)+baseTurn,-.95,.95),
    yaw:clamp(yaw,-1.18,1.18),pitch:clamp(pitch,-.38,.69),roll,
    lean:clamp(-ahead*.82,-.17,.15)+.24*stumble+.09*wet+.07*pause+bob+(clip==='haul'?.21*amount:0)+(social?.lean??0),
    drop:.044*wet+.032*ramp((tilt-.52)/.48)+.083*stumble+.024*pause,
    shift:(1-q.walk)*(.038*Math.sin(clock*.68)+.025*across),
    mouth:clip==='call'||clip==='point'?amount*(.56+.42*Math.sin(clock*12)):speech+strain*.3};
}

// Keep nearby off-camera partners in the same neighbourhood as visible
// people. A shared ticket is evidence of a party, not proof of kinship.
export function neighbourhood(model){
  const cells=new Map(),local=[],wallsByDeck=new Map(),matches=new Map();
  function partitions(d,bin){
    if(!wallsByDeck.has(d)){
      const index=new Map();
      for(const {p:u,q:v} of model.houses?.[d]?.walls??[]){
        if(!u||!v)continue;
        for(let i=Math.floor(Math.min(u[0],v[0])/2)-1;i<=Math.floor(Math.max(u[0],v[0])/2)+1;i++)
          for(let j=Math.floor(Math.min(u[1],v[1])/2)-1;j<=Math.floor(Math.max(u[1],v[1])/2)+1;j++){
            const k=64*i+j;
            if(!index.has(k))index.set(k,[]);
            index.get(k).push({u,v});
          }
      }
      wallsByDeck.set(d,index);
    }
    return wallsByDeck.get(d).get(bin);
  }
  function clear(){cells.clear();local.length=0;matches.clear();}
  function add(p,q,distance,visible){
    if(matches.size)matches.clear();
    const a={p,q,distance,visible};
    local.push(a);
    const bin=key(q.x,q.y);
    if(!cells.has(bin))cells.set(bin,[]);
    cells.get(bin).push(a);
  }
  function closest(p,q){
    if(matches.has(p))return matches.get(p);
    let result,best=Infinity;
    const bin=key(q.x,q.y);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const list=cells.get(bin+64*i+j);
      if(!list)continue;
      for(const a of list){
        if(a.p===p||a.q.d!==q.d||Math.abs(q.z-a.q.z)>.48)continue;
        const dx=a.q.x-q.x,dy=a.q.y-q.y,distance=Math.hypot(dx,dy);
        if(distance>1.98||distance<.08)continue;
        const kin=p.ticket>0&&p.ticket===a.p.ticket;
        const score=distance-(q.companion===a.p?4:kin?2:0);
        if(score>=best)continue;
        const walls=partitions(q.d,bin);
        if(walls&&walls.some(({u,v})=>{
          const x=u[0]-q.x,y=u[1]-q.y,h=v[0]-u[0],k=v[1]-u[1];
          const det=dx*k-dy*h;
          if(Math.abs(det)<1e-7)return false;
          const t=(x*k-y*h)/det,r=(x*dy-y*dx)/det;
          return t>0&&t<1&&r>=0&&r<=1;
        }))continue;
        best=score;result={p:a.p,q:a.q,kin,dx,dy,distance};
      }
    }
    matches.set(p,result);
    return result;
  }
  function peer(p,q){
    const match=closest(p,q);
    if(match)match.mutual=closest(match.p,match.q)?.p===p;
    return match;
  }
  return {clear,add,peer,local};
}

// The navigation capsule clears the feet. At the same position an
// outstretched sleeve can still hit joinery. Probe at elbow height on
// both sides and make room with the torso before solving the arms.
export function passage(nav,q,scale){
  if(!nav?.blocked||q.onStair)return;
  const x=-Math.sin(q.yaw)*scale,y=Math.cos(q.yaw)*scale;
  function space(side){
    const blocked=offset=>{
      const a=q.x+x*offset*side,b=q.y+y*offset*side,z=q.z+.74*scale;
      return nav.blocked(a,b,z,0,.135*scale,.67*scale)||
        q.walk&&(nav.blocked(a+y*.205,b-x*.205,z,0,.135*scale,.67*scale)||
          nav.blocked(a-y*.18,b+x*.18,z,0,.135*scale,.67*scale));
    };
    for(let i=1;i<=5;i++){
      let b=.135*i;
      if(!blocked(b))continue;
      let a=b-.135;
      for(let j=0;j<4;j++){
        const mid=(a+b)*.5;
        if(blocked(mid))b=mid;
        else a=mid;
      }
      return a+.04;
    }
    return .82;
  }
  const left=space(1),right=space(-1);
  if(Math.min(left,right)>.65)return;
  const shift=clamp(.265-left,0,.092)-clamp(.265-right,0,.092);
  return {left,right,shift:-shift};
}
