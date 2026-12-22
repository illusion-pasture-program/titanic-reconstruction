import * as T from 'three';
import {partition} from './companySound.js';
import {between} from './outings.js';
import {ramp} from '../ship/services.js';

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Only the walker the player is actually looking towards acknowledges
// them. One exchange at a time. Use elapsed play time so pausing freezes
// the gesture, and discard it on a seek or change of deck.
export function courtesy(nav){
  let last,deck,candidate,since,current,next=0,remember=new WeakMap();
  function reset(){
    if(last==null)return;
    candidate=current=last=undefined;
    next=0;remember=new WeakMap();
  }
  function notice(list,eye,heading,d,t){
    if(last!=null&&(t<last||t-last>.5||deck!==d))reset();
    last=t;deck=d;
    if(current&&t-current.start<2.64)return;
    current=null;
    if(t<next)return;
    let choice,score=Infinity;
    for(const {p,q,distance,visible} of list){
      if(!visible||q.d!==d||distance<1.43||distance>4.9||q.climber||q.atRail||
        !q.activity||p.carried||p.carrier||q.onStair||t<(remember.get(p)??0))continue;
      if(Math.abs(eye.z-q.z-1.6)>.58)continue;
      const bearing=Math.atan2(q.y-eye.y,q.x-eye.x);
      const look=Math.abs(wrap(bearing-heading));
      const face=Math.abs(wrap(bearing+Math.PI-q.yaw));
      if(look>.3||face>.94)continue;
      const value=4*look+distance*.2+face*.35-(candidate===p?.21:0);
      if(value>=score||partition(nav,eye,q))continue;
      choice=p;score=value;
    }
    if(choice!==candidate){candidate=choice;since=t;}
    if(!candidate||t-since<.29)return;
    current={person:candidate,start:t};
    remember.set(candidate,t+65);
    next=t+6.7+candidate.traits.nerve*4;
    candidate=null;
  }
  function respond(p,q,eye,t,act){
    if(current?.person!==p)return;
    const u=t-current.start;
    const dx=eye.x-q.x,dy=eye.y-q.y;
    const angle=wrap(Math.atan2(dy,dx)-q.yaw);
    const dist=Math.hypot(dx,dy);
    const focus=between(u,0,2.55,.56)*ramp((1.65-Math.abs(angle))/.85)*ramp((5.5-dist)/1.25);
    if(!focus)return;
    const staff=q.activity==='service'||q.activity==='rounds';
    const bow=between(u,.43,1.48,.49)*focus;
    const tilt=Math.atan2(q.z+1.58*p.scale-eye.z,Math.max(.65,dist));
    act.yaw+=(angle*.83-act.yaw)*focus;
    act.turn+=(angle*.16-act.turn)*focus;
    act.pitch+=(tilt-act.pitch)*focus+(staff?.206:.155)*bow;
    act.lean+=bow*(staff?.088:.036);
    act.amount*=1-focus;
    act.mouth*=1-focus;
    act.smile=focus*(staff?.65:1);
    if(staff||q.yielding||q.atRail||p.carried)return;
    const child=p.traits.child;
    const side=child&&act.link?-act.link.side:-1;
    if(act.reach?.side===side||act.link?.side===side)return;
    const room=side>0?act.space?.left:act.space?.right;
    const clear=room==null?1:ramp((room-.247)/.158);
    const weight=between(u,.18,child?2.1:1.85,.62)*focus*clear*ramp((dist-.71)/.74);
    if(weight)act.greeting={side,child,u,weight};
  }
  return {notice,respond,reset};
}

// Keep the hand outside the coat on the way up and down. Other than
// the raised hand a child can keep holding a companion with the other.
export function greet(arm,beat,hat,head,side){
  if(!beat||side!==beat.side||(!beat.child&&!hat))return;
  const {weight:w,u,child}=beat;
  const wave=Math.sin((u-.6)*9);
  const hand=child?new T.Vector3(.238,side*(.266+.055*wave),1.367):
    new T.Vector3(.17,side*.172,.045).applyMatrix4(head);
  const lift=Math.sin(Math.PI*w);
  arm.hand.lerp(hand,w);
  arm.hand.x+=lift*.191;
  arm.hand.y+=side*lift*.068;
  arm.elbow.lerp(new T.Vector3(.072,.365*side,1.143),w);
  arm.fingers=new T.Vector3(child?.08:-.32,child?.21*wave:-side*.61,1).normalize();
  arm.palm=new T.Vector3(child?1:-.58,-side*.41,0);
  arm.curl=w*(child?.14:.3);
  arm.plant=w;
}
