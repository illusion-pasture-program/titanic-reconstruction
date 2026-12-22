// Smooth the result of choosing an action, including interruptions mid-take.
// Each channel is two equal low-pass stages in series. The exact step
// response starts at zero velocity, keeps momentum on retargeting and
// settles without overshoot. Times are replay seconds, never frame counts.
const channels=['yaw','pitch','turn','lean','mouth','roll'];
const arms=channels.length;

export function gestureBlend(){
  const players=new WeakMap();
  return function begin(person,t,act){
    let state=players.get(person);
    if(!state){
      state={a:new Float64Array(arms+9),b:new Float64Array(arms+9),left:{},right:{}};
      players.set(person,state);
    }
    const dt=t-state.time;
    state.time=t;
    // A seek or a return from a distant tier must sample the current pose
    // directly. A paused redraw leaves the filter exactly where it was.
    state.step=dt>=0&&dt<=.35?dt*18:Infinity;
    state.decay=Math.exp(-state.step);
    if(!state.decay){
      state.left.active=state.right.active=false;
      state.left.start=state.right.start=-Infinity;
    }
    for(let i=0;i<channels.length;i++){
      const key=channels[i];
      act[key]=sample(state,i,act[key]);
    }
    state.amount=sample(state,arms,act.amount);
    if(act.link||state.left.link||state.right.link){
      // Avoidance can change the available reach very quickly. Keep the
      // live wrist target while connected, easing only the participation
      // of each arm. On release lower it from its last reachable pose.
      for(const side of [1,-1]){
        const arm=side>0?state.left:state.right;
        const target=act.link?.side===side?act.link:null;
        const w=sample(state,arms+(side>0?7:8),target?.weight??0);
        arm.link=w>.001?target??arm.link:null;
        if(arm.link)arm.link.weight=w;
      }
    }
    return state;
  };
}

function sample({a,b,step,decay},i,x){
  if(!decay)return a[i]=b[i]=x;
  if(!step)return b[i];
  b[i]=x+(b[i]-x+(a[i]-x)*step)*decay;
  a[i]=x+(a[i]-x)*decay;
  return b[i];
}

// Keep the live walking swing underneath the gesture. Only its offset is
// filtered, so neither a planted foot nor the gait cycle is delayed.
export function easeWrist(state,side,hand,x,y,z){
  const i=arms+(side>0?1:4);
  hand.x=x+sample(state,i,hand.x-x);
  hand.y=y+sample(state,i+1,hand.y-y);
  hand.z=z+sample(state,i+2,hand.z-z);
  return hand;
}

// Cross-fade when a support appears, disappears or changes. While gripping,
// follow its live position exactly. Use independent hands so a change of
// rail never pulls one wrist across the chest to the other side.
export function easeContact(state,side,hand,target,weight){
  const arm=side>0?state.left:state.right;
  const active=weight>0;
  // A hand can switch to another person or a different rail segment
  // without ever passing through an unoccupied frame.
  const changed=active&&arm.active&&
    (arm.person!==target.person||Math.hypot(target.x-arm.tx,target.y-arm.ty,target.z-arm.tz)>.16);
  if(active){
    arm.person=target.person;
    arm.tx=target.x;arm.ty=target.y;arm.tz=target.z;
  }
  if(active!==arm.active||changed){
    arm.active=active;
    arm.start=state.decay?state.time:-Infinity;
    arm.x=arm.dx??0;
    arm.y=arm.dy??0;
    arm.z=arm.dz??0;
  }
  const t=Math.min(1,(state.time-arm.start)/.24);
  if(!active&&t>=1){
    arm.dx=arm.dy=arm.dz=0;
    return;
  }
  const f=t*t*(3-2*t);
  arm.dx=(1-f)*arm.x+(active?f*weight*(target.x-hand.x):0);
  arm.dy=(1-f)*arm.y+(active?f*weight*(target.y-hand.y):0);
  arm.dz=(1-f)*arm.z+(active?f*weight*(target.z-hand.z):0);
  hand.x+=arm.dx;
  hand.y+=arm.dy;
  hand.z+=arm.dz;
}
