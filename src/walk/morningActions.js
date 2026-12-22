import * as T from 'three';
import {ramp} from '../ship/services.js';
import {between} from './outings.js';
import {hold} from './grasp.js';

const v=(x,y,z)=>new T.Vector3(x,y,z);
const mix=(a,b,t)=>a+(b-a)*t;
const pivot=(x,y,z,pitch=0,yaw=0)=>new T.Matrix4().makeRotationFromEuler(
  new T.Euler(0,pitch,yaw,'ZYX')).setPosition(x,y,z);

function grip(arm,hand,elbow,aim){
  arm.hand.copy(hand);
  arm.elbow.copy(elbow);
  arm.fingers=aim.normalize();
  arm.plant=1;
}

// Marks at the centre of the mouth_open morph on the seated rigs with
// neutral shoulders, head pitched .11, relative to the seat centre.
export const cupLip={
  m_1st_overcoat:[.18,.615],m_2nd_coat:[.155,.639],m_3rd_jacket:[.156,.625],
  m_elder:[.19,.596],f_1st_coat:[.148,.548],f_2nd_coat:[.131,.566],f_3rd_shawl:[.145,.505]
};
// Wrist offsets in cup space, fitted against the curled finger pads and
// the outside loop of the handle (millimetres). They rotate with the rim.
const handles={
  m_1st_overcoat:[-112,-138,25],m_2nd_coat:[-108,-134,25],m_3rd_jacket:[-124,-134,20],
  m_elder:[-104,-118,30],f_1st_coat:[-108,-130,30],f_2nd_coat:[-108,-126,25],f_3rd_shawl:[-108,-126,20]
};

export function tea(pose,clock=0,w=0,glance=0){
  const [x,z]=cupLip[pose.id]??[.16,.59];
  const t=clock%23.9;
  const sip=w*between(t,4.3,8.2,1.28);
  const tilt=.43*w*between(t,5.44,7.15,.56);
  const see=w*between(t,3.4,8.9,1.06);
  // Pivot the rim against the lips while tipping. Leave clearance for
  // the saucer and the already fitted napkin and glass on the table.
  const rim=v(-.041,0,.061).applyAxisAngle(v(0,1,0),-tilt);
  const cx=mix(.331,x-rim.x,sip)+.039*Math.sin(Math.PI*sip);
  const cy=mix(-.124,0,sip);
  const cz=mix(.365,z-rim.z,sip)+.004*w*(1-sip)*Math.cos(clock*1.84);
  const cup=pivot(cx,cy,cz,-tilt);
  if(!pose.arms)return cup;
  const wrist=v(...(handles[pose.id]??handles.f_2nd_coat)).multiplyScalar(.001);
  grip(pose.arms.right,wrist.applyMatrix4(cup),
    v(.073,-.249,.203+.114*sip),v(.9,.19,.03).transformDirection(cup));
  pose.arms.right.palm=v(0,1,0);
  pose.arms.right.curl=.89;
  grip(pose.arms.left,v(.273,.143,.341),v(.059,.229,.193),v(.92,-.16,-.17));
  pose.arms.left.palm=v(0,0,-1);
  pose.arms.left.curl=.24;
  pose.head=pivot(0,0,0,mix(.13+.03*w*Math.sin(clock),.11,see)-tilt*.36,glance*w*(1-see));
  pose.quiet=see;
  return cup;
}

// Open boards are rotated about the binding. A page leaves the right
// board, arches across and settles onto the left as the hand returns.
export function readBook(pose,clock=0,w=0,glance=0){
  const t=clock%18.6;
  const away=w*between(t,11,15.5,1.3);
  const turn=ramp((t-4.8)/1.48);
  const reach=w*between(t,3.95,7.13,.84);
  const angle=-.21-(Math.PI-.42)*turn;
  const book=pivot(.352+.005*w*Math.cos(clock*1.6),0,
    .394-.041*away+.004*w*Math.sin(clock*1.7),-.69+.21*away);
  if(!pose.arms)return {book,leaf:null};
  const leaf=book.clone().multiply(new T.Matrix4().makeRotationX(angle));
  // Seat four pads below each board and oppose the thumb on the page.
  const {left,right}=pose.arms;
  const board=s=>book.clone().multiply(new T.Matrix4().makeRotationX(s*.21));
  hold(left,'Book',board(1));
  left.elbow.set(.068,.227,.189);
  hold(right,'Book',board(-1),1,null,true);
  right.elbow.set(.059+.045*reach,-.237+.058*reach,.204+.031*reach);
  if(reach){
    // Slip the thumb around the lower corner. Let the page fall once
    // past vertical rather than twisting the wrist through half a turn.
    const home={hand:right.hand.clone(),grasp:right.grasp};
    const fold=book.clone().multiply(new T.Matrix4().makeRotationX(Math.max(-1.77,angle)));
    hold(right,'Page',fold,reach,home);
    const clear=Math.sin(Math.PI*reach);
    right.hand.x-=.05*clear;
    right.hand.z+=.052*clear;
  }
  const scan=.132*Math.sin(clock*2.18)-.06*Math.sin(clock*.49);
  const pitch=pose.id.startsWith('c_')?.13+.21*w:.46;
  pose.head=pivot(0,0,0,pitch*(1-.72*away)+.031*w*Math.cos(clock*.9),mix(scan*w,glance,away));
  return {book,leaf:reach&&turn>0&&turn<1?leaf:null};
}

// A player draws, considers the hand and lays a card back on the baize.
// The rest look from the active player to the card. All four derive the
// turn from table time, even when only one of them is in the camera.
export function cards(pose,game,t=0,w=0){
  const elapsed=t+(game?.start??0);
  const turn=Math.floor(elapsed/6.2)%4,u=elapsed%6.2;
  const active=game?.i===turn;
  const play=active?w:0;
  const draw=play*between(u,.93,4.8,.94);
  const reach=play*(between(u,.05,2.1,.83)+between(u,3.63,5.65,.84));
  const check=play*between(u,1.84,3.87,.6);
  const fan=pivot(.321+.013*check,.021+.058*draw,.413+.021*check,-1.09,.08+.08*draw);
  const x=game?.x??.59,y=game?.y??0,z=game?.z??.326;
  const lift=Math.sin(Math.PI*draw);
  const card=pivot(mix(x,.315,draw),mix(y,-.039,draw)-.08*lift,
    mix(z,.441,draw)+.076*lift,-draw*1.19,-.15*draw);
  if(!pose.arms)return {fan,card};
  const attention=between(u,.15,5.95,.86)*w;
  const yaw=active?.16*check:(game?.players[turn]??0)*attention;
  const watch=between(u,1.29,4.55,.96);
  pose.body.makeRotationY(.105+.205*reach).setPosition(.072*reach,0,.033);
  const {left,right}=pose.arms;
  hold(left,'Card',fan);
  left.elbow.set(.067,.233,.205);
  // Support the free edge of the fan until it is this player's turn.
  hold(right,'Fan',fan,1,null,true);
  // Keep the pinch closed from pickup until the card touches the table.
  const carry=play*between(u,.05,5.65,.83);
  if(carry){
    const home={hand:right.hand.clone(),grasp:right.grasp};
    hold(right,'Deal',card,carry,home);
    const clear=Math.sin(carry*Math.PI);
    right.hand.y-=.074*clear;
    right.hand.z+=.046*clear;
  }
  right.elbow.set(.07+.153*reach,-.243+.058*reach,.207+.061*reach);
  pose.head=pivot(0,0,0,.37+(active?.13*reach:-.35*watch*w),yaw);
  pose.mouth=active?.22*check*(.7+.3*Math.sin(t*14)):0;
  return {fan,card};
}

// The tray stays level in the ship frame through the stride. The same
// placement drives the hands in the live IK and in the baked walking cycle.
export function serve(arms,phase,walk){
  const bob=.009*walk*Math.cos(4*Math.PI*phase);
  const z=1.075+bob;
  if(arms)for(const s of [-1,1]){
    const arm=s>0?arms.left:arms.right;
    grip(arm,v(.299,s*.165,z-.027),v(.048,s*.235,.963+bob),v(.9,-s*.34,-.016));
    arm.palm=v(0,0,1);
  }
  return pivot(.411,0,z);
}
