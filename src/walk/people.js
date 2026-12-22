// Coordinate passenger poses, contacts, distance tiers and lifeboat occupants for each frame.
import {gait,swingArm} from './promenade.js';
import {actorBatch} from './actorBatch.js';
import * as T from 'three';
import {neighbourhood,passage,railIndex,reaction,traits,wrist,workingFire} from './conduct.js';
import {boardPath} from './boarding.js';
import {dispatchPlan,guideAt,direction,passengerAt,signalHand} from './dispatch.js';
import {closeWalkers} from './locomotion.js';
import {sundayMorning,watchRound} from './sunday.js';
import {accompany,railMoment} from './outings.js';
import {conversation} from './morningTables.js';
import {seatCue,partition} from './companySound.js';
import {courtesy,greet} from './courtesy.js';
import {cards,readBook,serve,tea} from './morningActions.js';
import {visitorSteps,yieldFeet} from './giveWay.js';
import {levelFoot,stairFeet,landingFeet} from './footsteps.js';
import {levels} from '../ship/envelope.js';
import {SHIP} from '../ship/shipDef.js';
import {seating,musterAt,behaviour,approachLength,stroke} from './muster.js';
import {createArchetypePool,pickArchetype,wardrobe} from './archetypes.js';
import {benchPose,lapHand} from './crowdPoses.js';
import {rigFit} from './rigFit.js';
import {createCrowdLODs} from './crowdSkin.js';
const IN_BROWSER=typeof window!=='undefined';
import {longDress,drapePose} from './drapery.js';
import {stockingSpan} from './stockings.js';
import {gestureBlend,easeWrist,easeContact} from './gestureBlend.js';
import {height} from './structure.js';
import {ramp} from '../ship/services.js';
import {launchMinutes} from '../ship/evacuation.js';

const up=new T.Vector3(0,0,1);
const vector=(x,y,z)=>new T.Vector3(x,y,z);
const frame=(x,y,z,yaw=0,lean=0)=>new T.Matrix4()
  .makeRotationFromEuler(new T.Euler(0,lean,yaw,'ZYX')).setPosition(x,y,z);
const child=(parent,x,y,z,yaw,lean)=>frame(x,y,z,yaw,lean).premultiply(parent);
const mix=(x,y,t)=>x+(y-x)*t;

// Two rigid segments and a pole vector. The hands stay at the brake
// through shoulder movement. Knees bend forward during a short step.
function joint(a,b,u,v,pole){
  const d=b.clone().sub(a),l=Math.max(.001,d.length());
  d.divideScalar(l);
  const h=Math.min(u,(u*u-v*v+l*l)/(2*l));
  pole.addScaledVector(d,-pole.dot(d)).normalize();
  return a.clone().addScaledVector(d,h).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-h*h)));
}

// During a high step the ankle can pass almost horizontally behind
// the hip. A fixed forward pole then flips the knee through the body.
// Rotate the bend plane with the hip-to-ankle direction instead.
function boardingPole(thigh,ankle,side){
  const d=ankle.clone().sub(thigh).normalize();
  const s=side*.14;
  const along=d.x+s*d.y;
  const k=along/Math.max(1e-6,1-d.z);
  return vector(1-k*d.x,s-k*d.y,along);
}

export function boardingKnee(thigh,ankle,side){
  return joint(thigh,ankle,.451,.414,boardingPole(thigh,ankle,side));
}

function link(parent,a,b,length,shoes=false){
  const delta=b.clone().sub(a);
  const scale=delta.length()/length;
  const rotation=shoes?new T.Quaternion().setFromEuler(new T.Euler(Math.PI,Math.atan2(-delta.x,-delta.z),0,'YXZ')):
    new T.Quaternion().setFromUnitVectors(up,delta.normalize());
  return new T.Matrix4().compose(a,rotation,vector(1,1,scale)).premultiply(parent);
}

function arms(put,base,shoulder,hand,s,weight,style=0,close=0,resting=null,sit=0){
  const elbow=joint(shoulder,hand,.331,.303,vector(-.63,s*(.18-.26*close),-.92));
  if(resting)elbow.lerp(vector(.062,s*.206,.251).applyMatrix4(resting),ramp(sit));
  put('sleeve',style,link(base,shoulder,elbow,.331),weight);
  put('cuff',style,link(base,elbow,hand,.301),weight);
}

// Articulated palm + curled fingers wrapped around the moving oar shaft
// using the repo's Handcraft palm/digit meshes (figures.js).
function oarGripHand(put,base,elbow,grip,shaft,s,weight){
  const fw=grip.clone().sub(elbow);
  if(fw.lengthSq()<1e-5)return;
  fw.normalize();
  const axis=shaft.clone().normalize().multiplyScalar(s);
  const dorsal=new T.Vector3().crossVectors(fw,axis);
  if(dorsal.lengthSq()<1e-5)dorsal.set(0,0,1);
  else dorsal.normalize();
  if(dorsal.z<0)dorsal.negate();
  const side=new T.Vector3().crossVectors(dorsal,fw).normalize();
  const wristPos=grip.clone().addScaledVector(fw,-.052).addScaledVector(dorsal,.018);
  const handBase=new T.Matrix4().makeBasis(fw,side,dorsal).setPosition(wristPos).premultiply(base);
  put('palm',0,handBase,weight);
  // 4 fingers curling over the top and wrapping under the 2.2 cm oar shaft, plus opposed thumb.
  const r=.024;
  for(let f=0;f<4;f++){
    const fy=(f-1.5)*.020;
    const p0=vector(.055,fy,.014);
    const p1=vector(.078,fy,.004);
    const p2=vector(.072,fy,-r-.005);
    const p3=vector(.046,fy,-r-.002);
    const rad=f===3?.86:1;
    put('digit',0,link(handBase,p0,p1,.03).scale(vector(rad,rad,1)),weight);
    put('digit',0,link(handBase,p1,p2,.03).scale(vector(rad*.92,rad*.92,1)),weight);
    put('digit',0,link(handBase,p2,p3,.03).scale(vector(rad*.84,rad*.84,1)),weight);
  }
  const t0=vector(.028,-s*.032,-.002),t1=vector(.052,-s*.026,-r),t2=vector(.068,-s*.008,-r+.006);
  put('digit',0,link(handBase,t0,t1,.03).scale(vector(1.12,1.12,1)),weight);
  put('digit',0,link(handBase,t1,t2,.03).scale(vector(1.02,1.02,1)),weight);
}

function row(put,base,scale,lock,away,phase,weight,close,contact,root,water,outArms=null){
  const {ready,sweep,vertical,span,lean}=stroke(lock,away,phase);
  const pivot=vector(lock.x,lock.y,lock.z),shaft=vector(sweep,span,vertical);
  // The pivot and blade are in boat metres. Only the arms scale with
  // the rower, otherwise a shorter person pulls the pivot off the rail.
  if(ready){
    const boat=base.clone().scale(vector(1/scale,1/scale,1/scale));
    const edge=up.clone().cross(shaft).normalize();
    const basis=new T.Matrix4().makeBasis(shaft.clone().cross(edge),edge,shaft);
    put('oar',0,basis.setPosition(pivot).premultiply(boat),weight*ready);
    if(contact){
      const tip=pivot.clone().addScaledVector(shaft,3.17).applyMatrix4(boat).applyMatrix4(root.matrix);
      const wet=ramp((SHIP.draft+water.elevation(tip)-tip.y+.012)/.09);
      contact.set(tip.x,tip.z,wet*ready*weight,(away*11)%(2*Math.PI));
    }
  }
  if(!close&&!outArms)return lean;
  for(const s of [-1,1]){
    const shoulder=vector(.49*Math.sin(lean),s*.205,.033+.49*Math.cos(lean));
    const grip=pivot.clone().addScaledVector(shaft,-Math.abs(lock.y)+s*Math.sign(lock.y)*.126*scale).divideScalar(scale);
    const hand=vector(.26,.09*s,.19).lerp(grip,ready);
    if(outArms){
      const elbow=joint(shoulder,hand,.331,.303,vector(-.55,s*.28,-.82));
      // Pull wrist slightly back from the oar shaft so the GLB's own sculpted hand wraps onto the handle.
      const wristTarget=hand.clone();
      if(ready>.05){
        const dir=hand.clone().sub(elbow).normalize();
        wristTarget.addScaledVector(dir,-.042*ready);
      }
      outArms[s>0?'left':'right']={shoulder,elbow,hand:wristTarget,contact:ready,grip:ready};
    }
    if(close)arms(put,base,shoulder,hand,s,weight);
  }
  return lean;
}

function attendant(put,deck,t,beat,phase,weight,travel,g,pose,distance,archetypes=null,crowd=null,arch='crew_deck',seed=0,eye=null){
  const work=(1-ramp(beat.approach*6))*(1-ramp((-beat.remaining-36)/2))*(1-(g?.blend??0));
  const rhythm=t*(beat.lowering?1.72:.64)+phase;
  const angle=(.127+.051*Math.sin(rhythm))*work;
  const swing=g?g.walk*Math.sin(g.stride):0;
  const hip=.93-.056*work*(1+Math.sin(rhythm))-.015*Math.sin(beat.approach*10)**2-.03*swing*swing;
  const torso=frame(0,0,hip,0,angle);
  if(g)torso.multiply(new T.Matrix4().makeRotationFromQuaternion(
    new T.Quaternion().slerp(pose.chest,g.blend)));
  const chest=torso.clone().premultiply(deck);
  const yaw=.19*Math.sin(t*.57+phase),pitch=work*(beat.lowering?.23:.05)+.066*Math.sin(t*.4);
  const headLocal=g
    ?frame(...vector(.025,0,.602).applyMatrix4(torso).toArray(),mix(yaw,pose.yaw,g.blend),mix(pitch,pose.pitch,g.blend))
    :child(torso,.025,0,.602,yaw,pitch);
  const legsOut={},armsOut={};
  for(const s of [-1,1]){
    const stride=.18*s*Math.sin(beat.approach*9.425)*travel;
    const ankle=vector(mix(.083*s,stride,ramp(beat.approach*9)),.143*s,
      Math.max(0,s*Math.sin(beat.approach*18.85))*.057*travel);
    if(g){
      ankle.x=mix(ankle.x,.24*s*Math.sin(g.stride),g.walk);
      ankle.z=.083*g.walk*Math.max(0,s*Math.cos(g.stride));
    }
    const thigh=vector(0,.098*s,hip);
    const knee=joint(thigh,ankle,.473,.464,vector(1,.05*s,0));
    legsOut[s>0?'left':'right']={thigh,knee,ankle,yaw:0,pitch:0};
    const shoulder=vector(0,s*.204,.49).applyMatrix4(torso);
    const grip=.08*Math.sin(rhythm+s*1.57);
    const hand=vector(mix(-stride,.491,work),mix(s*.246,s*.115,work),
      mix(hip-.116,1.21+grip,work));
    let bend,wristPt;
    if(!g){
      bend=joint(shoulder,hand,.331,.303,vector(-.63,s*.18,-.92));
      wristPt=hand;
    }else{
      const active=s===-g.mirror;
      const j=active?12:6;
      bend=shoulder.clone().add(pose.at(j));
      bend.x-=.075*s*swing;
      wristPt=bend.clone().add(pose.at(j+3));
      wristPt.x-=.109*s*swing;
      if(active&&g.point){
        const aim=pose.ledge.clone().sub(shoulder).setLength(.607).add(shoulder);
        wristPt.lerp(aim,g.point);
        bend.lerp(joint(shoulder,wristPt,.33,.295,vector(0,s*.55,-1)),g.point);
      }
      if(g.blend<1){
        wristPt.lerp(hand,1-g.blend);
        bend.lerp(joint(shoulder,wristPt,.331,.303,vector(-.63,s*.18,-.92)),1-g.blend);
      }
    }
    armsOut[s>0?'left':'right']={shoulder,elbow:bend,hand:wristPt};
    if(!IN_BROWSER){
      put('trouser',0,link(deck,thigh,knee,.479),weight);
      put('shin',0,link(deck,knee,ankle,.462,true),weight);
      if(!g){arms(put,deck,shoulder,hand,s,weight);continue;}
      const active=s===-g.mirror;
      put('sleeve',0,link(deck,shoulder,bend,.331),weight);
      if(active&&distance<12&&g.blend===1){
        put('wrist',0,link(deck,bend,wristPt,.269),weight);
        signalHand(put,link,deck,g,pose,bend,wristPt,weight);
      }else put('cuff',0,link(deck,bend,wristPt,.301),weight);
    }
  }
  if(IN_BROWSER){
    if(distance<18&&archetypes?.applyPose({
      id:arch,matrix:deck,seed,role:'deck',lit:1,
      body:torso,head:headLocal,arms:armsOut,legs:legsOut,ankleHeight:0
    }))return;
    const tier=distance<40?'mid':'dist';
    if(!crowd?.putSkinned(tier,arch,deck,seed,(g?.stride??0)/(2*Math.PI),g?.walk??0,1)&&eye){
      const wp=new T.Vector3().setFromMatrixPosition(deck);
      crowd?.putImpostor(arch,wp.x,wp.y,wp.z,0,1,eye,1);
    }
    return;
  }
  put('jacket',0,chest,weight);
  put('head',0,headLocal.clone().premultiply(deck),weight);
}

// The same frame and wardrobe as the lowering crews. Alternate the
// planted foot and swing the opposite arm. At rest turn to look around.
const _bgMat=new T.Matrix4(),_bgJacket=new T.Matrix4(),_bgScale=new T.Vector3();
// Seat origins come from the same chair transforms used by furnish().
// Hands and props are solved together in the seat's frame. At the
// edge of the live rig range both ease into the matching atlas row.
function morningSeat(slot,distance,t,archetypes,crowd,props){
  const {person:p,place,activity,prop,game}=slot;
  const arch=pickArchetype(p),{x,y,z,yaw}=place;
  const base=slot.base??=frame(x,y,z,yaw).scale(vector(p.scale,p.scale,p.scale));
  const clock=t*p.traits.cadence+p.traits.beat+p.id*1.47;
  const w=ramp((9-distance)/2);
  const idle=Math.sin(clock*.62)*(.16+.48*ramp((Math.sin(clock*.48)+.4)*.9));
  const chat=w&&conversation(slot,t);
  const glance=chat?mix(idle,chat.yaw,chat.turn*w):idle;
  const talk=(chat?.talk??0)*w;
  const tier=distance<16?'near':distance<40?'mid':'dist';
  const pose=w?benchPose(arch):null;
  let item,leaf,card;
  if(pose&&prop==='book'){
    ({book:item,leaf}=readBook(pose,clock,w,glance));
  }else if(pose&&prop==='cards'){
    ({fan:item,card}=cards(pose,game,t,w));
  }else if(pose&&prop==='cup'){
    item=tea(pose,clock,w,glance);
    if(chat)pose.head.multiply(frame(0,0,0,0,chat.pitch*(1-pose.quiet)*w));
  }else if(pose){
    const meal=activity==='breakfast';
    const emphasis=talk*(.65+.35*Math.cos(clock*4));
    const body=frame(0,0,.033,.17*glance*w,.105+w*(meal?.033:-.05)+.045*emphasis);
    const {arms}=pose;
    pose.body.copy(body);
    const right=arms.right;
    if(meal){
      for(const s of [-1,1]){
        const arm=s>0?arms.left:right;
        const show=s===1?0:emphasis;
        arm.hand.lerp(vector(.251+.066*show,s*(.142+.024*show),.353+.122*show),w);
        arm.elbow.lerp(vector(.056+.032*show,s*.223,.196+.047*show),w);
        arm.fingers=vector(.87,-s*.21,-.094+.38*show).normalize();
        arm.plant=w;arm.curl=.25*w;
      }
    }else{
      right.hand.z+=.137*emphasis;
      right.hand.x+=.048*emphasis;
    }
    pose.head=frame(0,0,0,glance,(meal?.211-.14*(chat?.turn??0):.025)*w+
      (chat?.pitch??0)*w+.035*Math.sin(clock*1.8)*w);
  }
  const held=pose&&archetypes.applyPose({...pose,matrix:base,seed:p.id,role:p.role,noHat:activity!=='bench',
    lit:.85,traits:p.traits,blink:1-ramp(Math.abs(clock%4.7-2.2)/.1),
    smile:(chat?.nod??0)*w*.72,
    mouth:pose.mouth??talk*(1-(pose.quiet??0))*(.23+.17*Math.sin(clock*14))});
  if(!held){
    if(!crowd.putSkinned(tier,arch,base,p.id,glance,0,.85,true,null,p.role,p.traits,activity!=='bench',prop))return;
    if(!prop)return;
    // Match the baked grips even if a live rig is still loading. These
    // transforms stay fixed for the entire lifetime of a seated actor.
    if(!slot.held){
      const rest={id:arch};
      slot.held=prop==='cards'?cards(rest,game):{fan:prop==='cup'?tea(rest):readBook(rest).book};
    }
    ({fan:item,card}=slot.held);
    leaf=null;
  }
  if(item)props.put(card?'fan':prop,base,item,distance);
  if(leaf)props.put('leaf',base,leaf);
  if(card)props.put('card',base,card,distance);
}

function background(batch,p,q,pose,distance,eye,crowd){
  const {time:t,sx=0,sy=0}=pose;
  const {traits:a,style,scale}=p;
  const {x,y,z,yaw,walk}=q;
  const phase=q.metres/(1.08*scale),belt=t>p.belt;
  const weight=ramp((192-distance)/34);
  const arch=pickArchetype(p);
  if(IN_BROWSER){
    if(distance>=75){
      crowd.putImpostor(arch,x,y,z,yaw,scale,eye,.85);
      return;
    }
    const tier=distance<16?'near':distance<40?'mid':'dist';
    const c=Math.cos(yaw),s=Math.sin(yaw);
    _bgMat.set(c*scale,-s*scale,0,x, s*scale,c*scale,0,y, 0,0,scale,z, 0,0,0,1);
    const jacket=belt?_bgJacket:null;
    if(crowd.putSkinned(tier,arch,_bgMat,p.id,phase,walk,.85,false,jacket,p.role,p.traits,false,q.prop)){
      if(q.prop==='tray')batch.props.put('tray',_bgMat,serve(null,phase,walk),distance);
      if(belt){
        batch.dress(p.id,.85,a);
        batch.put(tier==='near'?'cork':'corkFar',arch,jacket,weight,null,0,.041*walk);
      }
    }else{
      crowd.putImpostor(arch,x,y,z,yaw,scale,eye,.85);
    }
    return;
  }
  if(distance>=80){
    const angle=Math.atan2(eye.y-y,eye.x-x);
    const side=Math.sin(yaw-angle),front=Math.cos(yaw-angle);
    batch.dress(p.id,.85,a,p);
    batch.put('impostor',0,frame(x,y,z,angle).scale(vector(scale,scale,scale)),weight,
      [-walk*Math.sin(2*Math.PI*phase)*side,front,+belt,+longDress(style)]);
    return;
  }
  const mid=distance<30;
  if(mid&&p.carried){
    batch.dress(p.id,.85,a);
    batch.put('bundle',0,child(frame(x,y,z,yaw).scale(vector(scale,scale,scale)),
      .303,.031,1.14,Math.PI*.4,-.82),weight);
  }
  const idle=Math.sin(t*a.cadence+a.beat)*(1-walk);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const roll=sx*s-sy*c+.016*idle,lean=-sx*c-sy*s+.019*idle+(q.onStair?.11:.039*walk);
  const brace=Math.min(.64,Math.hypot(sx,sy)*4+(q.onStair?.14:0));
  batch.dress(p.id,.85,a,{roll,lean,brace:p.carried&&mid?-1:brace});
  batch.put((mid?'middle':'distant')+(belt?'Belt':''),style,
    frame(x,y,z,yaw).scale(vector(scale,scale,scale)),weight,[phase,walk,a.width,.44*idle]);
}

// The old gestures were keyed to small mitten-like cuffs. On a rigged
// mesh there is another hand's length beyond each wrist. Fit the reach
// before easing, so interrupting a gesture cannot snap the hands apart.
export function fitGesture(hand,act,s,fit,belted){
  const front=Math.max(fit.chest,fit.front)+(belted?.05:0);
  const side=s*act.side;
  const weight=ramp((act.amount-.18)/.7);
  if(act.clip==='belt'||act.clip==='cold'){
    const adjusting=act.clip==='belt';
    const z=fit.crown*(adjusting?.49:.36)+side*(adjusting?.025:.014);
    if(side<0)hand.lerp(vector(.087,s*.247,-.107),weight);
    else hand.lerp(vector(front+.038,s*(adjusting?.142:fit.width+.009),z),weight);
  }
  const inward=ramp((fit.width+.076-s*hand.y)/.092)*ramp((hand.z+.115)/.156);
  if(inward>0){
    hand.x+=Math.max(0,front+.043-hand.x)*inward;
    const min=act.clip==='foldArms'?.083:.123;
    hand.y+=s*Math.max(0,min-s*hand.y)*inward;
  }
}

function inhabitant(batch,p,q,t,distance,eye,act,ease,grip,blend=0,drive,kneeIK,archetypes,crowd,shipTime=t){
  const {id,style,scale}=p,{x,y,z,yaw,walk}=q;
  const clearance=Math.hypot(x-eye.x,y-eye.y,Math.max(0,z-eye.z,eye.z-z-1.76*scale));
  const weight=ramp((clearance-.28)/.39)*ramp((192-distance)/34);
  if(!weight)return;
  const gesture=ease(p,t,act);
  const belted=!!q.stride||shipTime>p.belt;
  const arch=pickArchetype(p);
  const swing=walk*Math.sin(q.metres*Math.PI/(.54*scale));
  const breath=Math.sin(t*1.71+id);
  const turn=Math.sin(id+t*.41)*(.13+.27*Math.cos(t*.23+id))*(1-walk);
  const deck=frame(x,y,z,yaw).scale(vector(scale,scale,scale));
  const {put}=batch;
  batch.dress(id,.85,p.traits,act);
  const cycle=gait(q.metres/(1.08*scale),walk*(1-(q.stepWeight??0)));
  const sway=cycle.shift;
  const pelvis=.939+cycle.rise,forward=.041*walk+.017*breath;
  const stairs=q.stride??(q.climber?landingFeet(q,sway,pelvis,forward):q.onStair?stairFeet(p,q):null);
  const left=stairs?.left??levelFoot(q.metres,scale,1,walk);
  const right=stairs?.right??levelFoot(q.metres,scale,-1,walk);
  if(q.yielding)yieldFeet(q.yielding,left,right);
  if(!stairs)for(const foot of [left,right])foot[2]*=1+.76*act.wet+.45*act.stumble;
  const rest=(1-walk)*(stairs?0:1);
  if(rest)for(const foot of [left,right]){
    const side=Math.sign(foot[1]);
    foot[0]+=rest*side*(p.traits.side*(.024+.043*p.traits.nerve)-.044);
    foot[1]+=rest*side*.021*p.traits.colour;
  }
  const shift=(act.space?.shift??0)+act.shift+(stairs?.shift??sway);
  let hip=stairs?.hip??pelvis;
  const lean=(stairs?.lean??forward)+act.lean;
  if(!stairs||blend)for(const [a,b,c] of [left,right]){
    const reach=.075+c+Math.sqrt(Math.max(.36,(.863+.0014*rest)**2-a*a-(Math.abs(b-shift)-.095)**2));
    hip=Math.min(hip,stairs?mix(hip,reach,blend):reach);
  }
  hip-=act.drop;
  const motion=blend&&drive(p,q,t,left,right,hip,shift,lean);
  const twist=mix((stairs?.036*swing:cycle.chest)+turn*.3,stairs?.twist??0,q.sit??0);
  const body=frame(act.rail?.shift??0,shift,hip,twist,lean);
  if(motion)body.makeRotationFromQuaternion(new T.Quaternion().setFromRotationMatrix(body)
    .slerp(motion.chest,stairs?blend:blend*.18)).setPosition(0,shift,hip);
  if(act.turn)body.multiply(new T.Matrix4().makeRotationZ(act.turn));
  body.multiply(new T.Matrix4().makeRotationX(act.roll));
  const chest=body.clone().premultiply(deck);
  const skirt=longDress(style),sit=q.sit??0;
  const width=mix(p.traits.width,1,skirt?sit:0);
  const torso=!skirt&&sit>.96?'rower':belted?'belt':'jacket';
  const target=act.reach??(!p.carried&&(q.onStair||act.wet>.08||act.tilt>.08||p.traits.elder)
    ?grip(q,scale,hip,lean,q.climber??p):null);
  const head=child(body,.021,0,.602,turn+.04*swing,.04+.085*Math.sin(t*.43+id));
  if(motion){
    const position=new T.Vector3().setFromMatrixPosition(head);
    head.makeRotationFromQuaternion(new T.Quaternion().setFromRotationMatrix(head)
      .slerp(motion.head,blend)).setPosition(position);
  }
  head.multiply(frame(0,0,0,act.yaw,act.pitch-(1-blend)*lean*.72));
  const headLocal=head.clone();
  const knees=skirt?vector(0,0,0):null;
  const cut=skirt&&stairs?.boardTime>=-.81&&stairs.boardTime<=3.51?
    {back:-.22,front:.235,width:.207}:null;
  const legsOut={},armsOut={};
  for(const s of [-1,1]){
    const sole=vector(...(s>0?left:right)),stride=sole.x;
    const ankle=sole.clone();ankle.z+=.075;
    const thigh=vector(0,.095*s+shift,hip);
    if(motion){
      thigh.x-=s*.095*Math.sin(motion.yaw)*blend;
      thigh.z+=s*.095*Math.sin(motion.roll)*blend;
    }
    const knee=motion?kneeIK(thigh,ankle,s,new T.Vector3()):
      q.stride?boardingKnee(thigh,ankle,s):joint(thigh,ankle,.451,.414,vector(1,.08*s,0));
    const shoeYaw=s>0?stairs?.leftYaw:stairs?.rightYaw;
    const pitch=stairs?(s>0?stairs.leftPitch:stairs.rightPitch):(s>0?left:right)[3];
    legsOut[s>0?'left':'right']={thigh,knee,ankle,yaw:shoeYaw??s*rest*(.065+.17*p.traits.nerve),pitch:pitch??0};
    if(!IN_BROWSER&&(skirt||!(q.sit>.96))){
      if(!skirt){
        put('trouser',0,link(deck,thigh,knee,.479),weight);
        put('calf',0,link(deck,knee,ankle,.414),weight);
      }
      if(skirt){
        const span=stockingSpan(q,scale,ankle,knee);
        knees.addScaledVector(span?.knee??knee,.5);
        if(cut){
          const top=span?.knee??knee;
          cut.front=Math.max(cut.front,top.x+.132,sole.x+.162);
          cut.back=Math.min(cut.back,top.x-.107,sole.x-.099);
          cut.width=Math.max(cut.width,Math.abs(top.y-shift)+.107,Math.abs(sole.y-shift)+.115);
        }
        if(span)put('stocking',0,link(deck,span.ankle,span.knee,.414),weight);
      }
      put(skirt?'boot':'shoe',0,child(deck,sole.x,sole.y,sole.z,shoeYaw??s*rest*(.065+.17*p.traits.nerve),pitch),weight);
    }
    const hx=mix(.063-stride*.57,.046+.044*p.traits.nerve+.008*s*breath,rest);
    const hy=(.223*width+.019)*s,hz=-.132+.002*breath+.036*walk;
    const hand=wrist(act,s,vector(hx,hy,hz));
    if(IN_BROWSER)fitGesture(hand,act,s,rigFit[arch],belted);
    else if(belted&&act.clip==='belt')
      hand.lerp(vector(.194,s*.047,.318+s*.013),ramp((act.amount-.71)/.29));
    easeWrist(gesture,s,hand,hx,hy,hz);
    if(q.stride&&!p.carried){
      const balance=q.brace*(s===target?.side?.56:1);
      hand.x+=.156*balance;
      hand.z+=.112*balance;
    }
    if(q.sit&&!p.carried){
      const high=style===1||style===4||style===6&&s===1;
      hand.lerp(IN_BROWSER?lapHand(arch,s):vector(.244,s*.081,high?.356:.165),q.sit);
      if(skirt)hand.z+=.115*Math.sin(Math.PI*sit);
    }
    if(p.carried)hand.lerp(vector(.34,s*.116,.168+s*.082),.78);
    const shoulder=vector(0,.198*s*width,.49).applyMatrix4(body);
    hand.applyMatrix4(body);
    const free=stairs||p.carried?0:1-ramp(gesture.amount*3);
    if(free)swingArm(cycle,s,shoulder,hand,null,free);
    else if(motion&&stairs){
      const arm=s>0?motion.leftArm:motion.rightArm;
      hand.lerp(arm.c,blend*(1-ramp(gesture.amount*3))*.78);
    }
    const reach=target?.side===s?target:null;
    if(!q.stride){
      const span=reach?Math.hypot(reach.x-shoulder.x,reach.y-shoulder.y,reach.z-shoulder.z):0;
      easeContact(gesture,s,hand,reach,reach?reach.weight*ramp((.63-span)/.064):0);
    }
    let tight=0;
    if(act.space&&target?.side!==s&&!p.carried){
      const room=s>0?act.space.left:act.space.right;
      tight=ramp((.394-room)/.174)*Math.max(q.walk,gesture.amount);
      hand.y=s*Math.min(s*hand.y,Math.max(.16,room));
      hand.x=mix(hand.x,.174,tight);
      hand.z=mix(hand.z,hip-.047,tight);
    }
    if(q.stride&&reach)hand.lerp(reach,reach.weight);
    let plant=0,fingers;
    const linkArm=(s>0?gesture.left:gesture.right).link;
    if(linkArm){
      hand.lerp(linkArm,linkArm.weight);
      fingers=vector(linkArm.fx,linkArm.fy,linkArm.fz).normalize();
      plant=linkArm.weight;
    }
    if(act.rail){
      const {support,show,gap,high,dir,phase}=act.rail;
      const point=dir===s?show:0;
      const rest=support*(1-point)*ramp((phase-(s>0?.9:1.25))/.84);
      if(rest){
        hand.lerp(vector(gap-.097,s*.225,high+.052),rest);
        fingers=vector(1,-s*.085,-.23).normalize();
        plant=rest;
      }
      if(point){
        const sweep=ramp((phase-6)/1.8);
        hand.lerp(vector(.374+.045*sweep,(.296+.084*sweep)*s,.422+.047*Math.sin(phase*2.1)).applyMatrix4(body),point);
        const aim=vector(.94,s*(.21+.28*sweep),.125-.16*sweep).normalize();
        fingers=fingers?fingers.lerp(aim,point).normalize():aim;
        plant=Math.max(plant,point);
      }
    }
    hand.sub(shoulder).clampLength(.12,.63).add(shoulder);
    const elbow=joint(shoulder,hand,.331,.303,vector(-.63,s*(.18-.26*tight),-.92));
    if(skirt&&sit&&!p.carried)elbow.lerp(vector(.062,s*.206,.251).applyMatrix4(body),ramp(sit));
    if(linkArm?.grasp){
      // Keep a leading adult's elbow low and behind the wrist.
      const pole=p.traits.child?vector(-.24,s*.33,-1):vector(-.48,s*.05,-1);
      elbow.lerp(joint(shoulder,hand,.331,.303,pole),linkArm.weight);
    }
    if(linkArm?.offer)elbow.lerp(vector(-.04,s*.318,1.012),linkArm.weight);
    if(linkArm?.rest)elbow.lerp(vector(-.058,s*.26,1.035),linkArm.weight);
    const curl=linkArm?(linkArm.rest?.32:.43)*linkArm.weight:act.rail?.support?.22*plant:0;
    const palm=act.rail?.support||linkArm?.rest?vector(0,0,-1):null;
    armsOut[s>0?'left':'right']={shoulder,elbow,hand,contact:p.carried?1:reach?.weight,plant,fingers,curl,palm};
    if(linkArm?.grasp)armsOut[s>0?'left':'right'].grasp={...linkArm.grasp,amount:plant*linkArm.grasp.close,blend:plant};
    if(act.greeting?.side===s)greet(armsOut[s>0?'left':'right'],act.greeting,
      p.gender!=='f'&&wardrobe(arch,id,p.traits).hat,headLocal,s);
    if(!IN_BROWSER)arms(put,deck,shoulder,hand,s,weight,style,tight,skirt&&sit&&!p.carried?body:null,sit);
  }
  if(IN_BROWSER){
    const tray=q.prop==='tray'&&serve(armsOut,q.metres/(1.08*scale),walk);
    if(archetypes?.applyPose({
      id:arch,matrix:deck,seed:id,role:p.role,lit:.85,
      body,head:headLocal,arms:armsOut,legs:legsOut,sit,belt:belted?chest:null,
      levelDrop:stairs||sit?undefined:act.drop??0,
      gait:stairs||sit||!walk?null:cycle,
      fineHands:distance<5&&!p.carried&&!q.stride&&!tray&&!q.escort,
      traits:p.traits,blink:act.blink,mouth:act.mouth,strain:act.strain,smile:act.smile
    })){
      if(tray)batch.props.put('tray',deck,tray);
      if(belted)put('cork',arch,chest,weight,null,ramp(sit*1.45),body);
      if(p.carried)archetypes.placeInfant(child(chest,.303,.031,.254,Math.PI*.4,-.82),.85);
      return;
    }
    const phase=sit>.5?act.yaw:q.metres/(1.08*scale);
    if(crowd?.putSkinned('near',arch,deck,id,phase,walk,.85,sit>.5,chest,p.role,p.traits,false,q.prop)){
      if(tray)batch.props.put('tray',deck,tray);
      if(belted)put('cork',arch,chest,weight,null,sit>.5?1:0,sit>.5?.105:.041*walk);
    }
    return;
  }
  put(torso,style,chest.clone().scale(vector(1,width,1)),weight,null,ramp(sit*1.45));
  if(p.carried)put('bundle',0,child(chest,.303,.031,.254,Math.PI*.4,-.82),weight);
  head.scale(vector(1,p.traits.face,1));
  put('head',style,head.premultiply(deck),weight);
  if(!skirt&&q.sit>.96)put('lap',style,deck,weight);
  if(skirt)put('skirt',style,child(deck,0,shift,hip-.94),weight,
    drapePose(q.sit,hip,shift,left,right,knees,stairs,cut));
}

// All transforms are in the ship frame, as are the launch matrices.
// The ship caches its sun shadow until the surroundings change. Baking
// moving passengers into it leaves silhouettes where they used to stand.
// One soft contact per nearby walker follows them between shadow updates.
function deckContacts(group){
  const disk=new T.CircleGeometry(1,16);
  const rgba=new Float32Array(disk.attributes.position.count*4);
  rgba[3]=.37;
  disk.setAttribute('color',new T.BufferAttribute(rgba,4));
  const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const mesh=new T.InstancedMesh(disk,mat,2207),m=new T.Matrix4();
  mesh.frustumCulled=false;
  mesh.name='Moving foot shadows';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(mesh);
  return {
    start(){mesh.count=0;},
    add(q,scale,distance){
      if(q.onStair||q.climbing||q.stride||distance>=33)return;
      const r=scale*ramp((33-distance)/9);
      m.makeScale(.37*r,.34*r,1).setPosition(q.x,q.y,q.z+.016);
      mesh.setMatrixAt(mesh.count++,m);
    },
    finish(){
      mesh.visible=mesh.count>0;
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0,16*mesh.count);
      mesh.instanceMatrix.needsUpdate=true;
    }
  };
}

export function boatCompany(model,launches,nav,rails=[],fires=[]){
  const ease=gestureBlend();
  const grip=railIndex(rails),nearby=neighbourhood(model);
  const group=new T.Group();
  group.name='Ship’s company';
  group.visible=false;
  launches.group.add(group);
  const crowd=createCrowdLODs(group);
  const shadows=IN_BROWSER?deckContacts(group):null;
  const archetypes=createArchetypePool(group,120,crowd.shareNear,crowd.shareHat);
  const batch=actorBatch(group,launches.rigs,archetypes.beltFor);
  const roster=launches.rigs.map(rig=>({rig,seats:seating(rig.p),
    paths:rig.ends.map(end=>approachLength(nav,end.winch,rig.p.side))}));
  const eye=new T.Vector3(),centre=new T.Vector3(),world=new T.Matrix4();
  const frustum=new T.Frustum(),clip=new T.Matrix4(),bounds=new T.Sphere(centre,1.25);
  // The final waypoint is fixed. Include room for steering and the
  // visitor's clearance before asking for a precise, water-aware pose.
  const waiting=new T.Sphere(centre,2.35),boatBounds=new T.Sphere(centre,8.5);
  let rosterSource,candidates,morning;
  const giveWay=visitorSteps(nav);
  const greetings=courtesy(nav);
  const walkers=closeWalkers(),footfalls=[],sounds=[];
  let heard;
  function cue(kind,q,seed,power=1){
    if(!kind||sounds.length>=8||partition(nav,eye,q))return;
    sounds.push({kind,x:q.x,y:q.y,d:q.d,seed,power});
  }
  const clearances=new WeakMap(),crossings=new Map();
  function sleeveRoom(p,q,t){
    if(q.walk||q.onStair)return passage(nav,q,p.scale);
    // People waiting in line may keep the same position for minutes.
    // Stagger rechecks for moving doors and fittings. A new pose or
    // displacement by a pedestrian invalidates the entry immediately.
    const slot=Math.floor(t*4+p.traits.beat),last=clearances.get(p);
    if(last&&last.slot===slot&&last.x===q.x&&last.y===q.y&&last.z===q.z&&last.yaw===q.yaw)
      return last.room;
    const room=passage(nav,q,p.scale);
    clearances.set(p,{slot,x:q.x,y:q.y,z:q.z,yaw:q.yaw,room});
    return room;
  }
  function prepareMorning(){
    if(rosterSource)morning??=sundayMorning(model,rosterSource,nav);
    return morning;
  }
  const api={enabled:true,group,update,prepareMorning,footfalls,sounds,get animated(){return walkers.count;}};
  function update(flood,camera,root,mode,light,cut,water,below=-1,daytime=false,clock=0){
    group.visible=false;
    footfalls.length=0;
    sounds.length=0;
    const contacts=water?.uniforms.oars.value;
    if(contacts)for(const c of contacts)c.z=0;
    let nearest=mode==='outside'?31:0;
    if(!api.enabled||!flood?.collision||mode!=='outside'&&mode!=='walk')return;
    // The intact ship has a running animation clock but no evacuation yet.
    const {pose,company}=flood,t=pose.time;
    const sunday=daytime&&t<0;
    const gestureTime=sunday?flood.idleSeconds??0:t+(flood.idleSeconds||0);
    const previous=heard;
    heard=sunday&&mode==='walk'?gestureTime:undefined;
    if(!company&&t<launchMinutes[7]*60-450)return;
    root.updateMatrix();
    eye.copy(camera.position).applyMatrix4(world.copy(root.matrix).invert());
    const {put}=batch;
    batch.start(light===2,pose.systems?.bus??1);
    batch.props.start();
    archetypes.start(light===2,pose.systems?.bus??1);
    crowd.start(light===2,pose.systems?.bus??1,gestureTime);
    shadows?.start();
    if(company){
      nearby.clear();
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(root.matrix));
      if(rosterSource!==company){
        rosterSource=company;
        morning=null;
        crossings.clear();
        for(const entry of roster){
          const {rig}=entry,seats=company.boats?.get(rig.p.id)??[];
          const ends=[-1,1].filter((end,i)=>entry.paths[i]>=0&&company.stations.has(rig.p.id+'/'+end));
          for(const seat of seats){
            const path=boardPath(model,rig,seat,ends);
            if(path)crossings.set(seat.person,path);
          }
          entry.guides=rig.ends.map((_,i)=>{
            const end=i?1:-1;
            if(ends.includes(end))
              return dispatchPlan(rig.p,end,seats,crossings);
          });
        }
        candidates=company.people.filter(p=>!p.carrier).map(person=>{
          person.traits??=traits(person);
          const {arrive,board,depart,startPoint,endPoint,scale}=person;
          const sz=startPoint?.z,ez=endPoint?.z;
          const zLo=sz!=null&&ez!=null?Math.min(sz,ez):null;
          const zHi=sz!=null&&ez!=null?Math.max(sz,ez):null;
          return {person,round:watchRound(person,nav),arrive,depart:depart??0,board:crossings.get(person)?.enter??board,
            sx:startPoint?.x,sy:startPoint?.y,sz,x:endPoint?.x,y:endPoint?.y,z:ez,zLo,zHi,scale};
        });
      }
      const routine=sunday?prepareMorning():null;
      for(const {person,round,arrive,depart,board,sx,sy,sz,x,y,z,zLo,zHi,scale} of candidates){
        const task=routine?.assignments.get(person);
        if(task?.seat){
          const {place,activity}=task;
          if(activity!=='bench'&&(mode!=='walk'||Math.abs(place.z-eye.z)>4.2))continue;
          centre.set(place.x,place.y,place.z+.43);
          if(place.d===cut&&mode==='walk'&&centre.distanceToSquared(eye)<25&&task.prop)
            cue(seatCue(task,previous,gestureTime),place,person.id);
          if(!frustum.intersectsSphere(bounds))continue;
          const distance=centre.distanceTo(eye);
          if(distance<(activity==='bench'?110:27))morningSeat(task,distance,gestureTime,archetypes,crowd,batch.props);
          continue;
        }
        if(task){
          const d=(task.place??task.track)?.d;
          if(mode==='outside'&&(d==='D'||d==='F'))continue;
        }else if(t>=board)continue;
        else if(t>=arrive&&z!=null){
          if(mode==='walk'?Math.abs(z-eye.z)>10.1:z<15.9)continue;
          centre.set(x,y,z+.92*scale);
          if(!frustum.intersectsSphere(waiting)&&centre.distanceToSquared(eye)>196)continue;
        }else if(t<=depart&&sz!=null&&!(round&&t<0)){
          if(mode==='walk'?Math.abs(sz-eye.z)>10.1:sz<15.9)continue;
          centre.set(sx,sy,sz+.92*scale);
          if(!frustum.intersectsSphere(waiting)&&centre.distanceToSquared(eye)>196)continue;
        }else if(zLo!=null){
          if(mode==='walk'?(zHi<eye.z-10.5||zLo>eye.z+10.5):zHi<15.5)continue;
        }
        let q=task?routine.sample(task,gestureTime):company.sample(person,t);
        if(!sunday&&round&&t<0)q=round(q,t);
        if(!q.d||q.status==='unresolved'||q.status==='handling')continue;
        if(below>=0&&q.d!=='lookout'&&levels.indexOf(q.d)<below-1)continue;
        if(mode==='outside'&&q.z<16||mode==='walk'&&Math.abs(q.z-eye.z)>10)continue;
        if(mode==='walk'&&Math.abs(eye.x-q.x)<3&&Math.abs(eye.y-q.y)<3)
          q=giveWay(person,q,eye,camera.rotation.y+Math.PI/2,clock);
        centre.set(q.x,q.y,q.z+.92*person.scale);
        const visible=frustum.intersectsSphere(bounds);
        const distance=centre.distanceTo(eye);
        if(visible&&mode==='walk'&&q.d===cut)shadows?.add(q,scale,distance);
        if(distance<12)nearby.add(person,q,distance,visible);
        else if(visible&&distance<192)background(batch,person,q,pose,distance,eye,crowd);
      }
      if(sunday&&mode==='walk')greetings.notice(nearby.local,eye,camera.rotation.y+Math.PI/2,cut,gestureTime);
      else greetings.reset();
      function close(p,q,d,w,drive){
        const depth=mode==='walk'&&q.d===cut&&d<9&&flood.water
          ?Math.max(0,flood.water(q.d,q.x,q.y,q.z,q.z+1.7)-q.z)
          :company.depthAt?.(p,q,t)??0;
        const fire=p.role==='engineering'&&q.d==='tankTop'&&t<p.depart?workingFire(q,fires):null;
        if(fire)q={...q,yaw:Math.atan2(fire.y-q.y,fire.x-q.x)};
        const peer=nearby.peer(p,q);
        const act=reaction(p,q,t,pose,depth,peer,fire,gestureTime);
        if(q.climber){
          act.yaw+=Math.max(-.38,Math.min(.38,.23*q.facing));
          if(q.stepWeight)act.pitch+=q.stepWeight*(q.climber.path[4*q.stepIndex+6]<q.climber.path[4*q.stepIndex+2]?.14:-.075);
        }
        if(q.companion)accompany(p,q,peer,gestureTime,ramp((8.5-d)/2),act);
        if(q.atRail)railMoment(p,q,act,ramp((9-d)/1.4));
        // Fade in the detailed performance over the last two metres
        // of the approach from the simpler walking tier.
        if(d>7){
          const detail=ramp((9-d)/2);
          act.yaw*=detail;act.pitch*=detail;act.turn*=detail;
          act.amount*=detail;act.mouth*=detail;
          if(act.reach)act.reach.weight*=detail;
        }
        act.space=sleeveRoom(p,q,t);
        if(sunday&&mode==='walk')greetings.respond(p,q,eye,gestureTime,act);
        inhabitant(batch,p,q,gestureTime,d,eye,act,ease,grip,w,drive,walkers.knee,archetypes,crowd,t);
      }
      nearby.local.sort((a,b)=>a.distance-b.distance);
      for(const {p,q,distance,visible} of nearby.local){
        if(mode==='walk'&&q.d===cut&&q.walk&&distance<5.9){
          const step=(q.onStair?q.segment+q.u:q.metres/(.54*p.scale))+.5;
          const strike=Math.floor(step);
          if(p.lastStep!=null&&strike===p.lastStep+1&&gestureTime>p.lastSeen&&gestureTime-p.lastSeen<.3){
            const side=(strike+(q.onStair?p.id:1))%2?1:-1;
            const stairs=q.onStair?stairFeet(q.climber??p,q):null;
            const [a,b,c]=stairs?(side>0?stairs.left:stairs.right):levelFoot(q.metres,p.scale,side,q.walk);
            const nx=Math.cos(q.yaw),ny=Math.sin(q.yaw);
            footfalls.push({x:q.x+(a*nx-b*ny)*p.scale,y:q.y+(a*ny+b*nx)*p.scale,
              z:q.z+c*p.scale,nx,ny,power:p.scale*q.walk});
            if(sunday&&gestureTime>previous&&gestureTime-previous<.3){
              const hard=!q.onStair&&(['boat','A'].includes(q.d)||Math.abs(q.y)>9);
              cue(hard?'wood':'soft',q,p.id+strike,p.scale*q.walk);
              if(q.prop==='tray'&&strike%7===0)cue('china',q,p.id);
            }
          }
          p.lastStep=strike;p.lastSeen=gestureTime;
        }
        if(!visible)continue;
        if(distance>=9)background(batch,p,q,pose,distance,eye,crowd);
        else if(!walkers.add(p,q,distance))close(p,q,distance);
      }
      walkers.flush(close);
    }
    for(const {rig,seats,paths,guides} of roster){
      const {p,open,state,ends}=rig;
      const beat=musterAt(p,state,t);
      if(!beat)continue;
      const seed=Number(p.id)||p.id.charCodeAt(0);
      if(beat.work>0){
        for(const [i,{winch}] of ends.entries()){
          if(paths[i]<0||company&&!company.stations.has(p.id+'/'+(i?1:-1)))continue;
          const wx=winch[0],wy=winch[1]-p.side*(.49+beat.approach*paths[i]);
          const g=company&&guideAt(guides[i],t,wx,wy);
          const x=g?.x??wx,y=g?.y??wy;
          const z=height(model,'boat',x,y);
          const distance=centre.set(x,y,z+1).distanceTo(eye);
          if(distance>100||company&&!frustum.intersectsSphere(waiting))continue;
          const weight=beat.work*ramp((distance-.32)/.32)*ramp((100-distance)/22);
          if(!weight)continue;
          const yaw=p.side*(Math.PI*.5+Math.PI*ramp((-beat.remaining-38)/4));
          const handler=company?.stations.get(p.id+'/'+(i?1:-1));
          if(g)g.z=z;
          const action=g&&direction(g,t);
          batch.dress(handler?.id??seed+i*1.45,1,handler?.traits,action);
          attendant(put,frame(x,y,z,g?.yaw??yaw),t,beat,seed+i*1.45,weight,paths[i],g,action,distance,
            archetypes,crowd,i===0?'crew_officer':'crew_deck',handler?.id??seed+i*1.45,eye);
        }
      }
      if(beat.loading<=0&&(!company||beat.remaining>215))continue;
      const distance=centre.set(p.x,p.y,p.z+1.5).applyMatrix4(open.matrix).distanceTo(eye);
      if(distance>=186)continue;
      const fade=ramp((186-distance)/35);
      // Limit blade interference to the nearest active pair in sea coordinates.
      const wake=contacts&&state.away>12&&state.away<185&&distance<nearest;
      if(wake)nearest=distance;
      // Oar tips can disturb visible water even with the boat off screen.
      const hidden=company&&!frustum.intersectsSphere(boatBounds);
      if(hidden&&!wake)continue;
      const detailed=distance<=17;
      for(const seat of company?company.boats.get(p.id)??[]:seats){
        // The infant is already in the carrier's arms, including
        // through the turn onto the thwart. Keep both manifest entries.
        if(seat.person?.carrier)continue;
        const path=company&&crossings.get(seat.person);
        if(path&&t<path.end){
          if(t>=path.enter){
            const q=passengerAt(path,t),person=seat.person;
            centre.set(q.x,q.y,q.z+.87*person.scale);
            if(frustum.intersectsSphere(bounds)){
              const d=centre.distanceTo(eye);
              if(IN_BROWSER||d<30){
                const act=reaction(person,q,t,pose,0);
                act.pitch=q.watch;act.yaw=q.look;act.drop=0;act.lean=0;
                act.roll=q.stride.roll;act.shift=0;
                if(!person.carried){
                  act.clip='balance';act.amount=.49*q.brace;act.reach=q.reach;
                }
                if(q.sit){
                  const seated=behaviour(seat,t,beat.loading,state.away);
                  act.pitch=mix(act.pitch,seated.pitch,q.sit);
                  act.yaw=mix(act.yaw,-p.side*seated.yaw,q.sit);
                  q.stride.lean=mix(q.stride.lean,seated.lean,q.sit*q.sit);
                  q.stride.twist=seat.lock?0:-p.side*seated.shoulders;
                }
                inhabitant(batch,person,q,t,d,eye,act,ease,()=>null,0,null,null,archetypes,crowd);
              }else background(batch,person,q,pose,d,eye,crowd);
            }
          }
          continue;
        }
        if(beat.loading<=seat.delay||hidden&&!seat.lock)continue;
        const {kind,x,y,z,facing,scale}=seat;
        const base=child(open.matrix,x,y,z,facing);
        const weight=fade*(path?1:ramp((beat.loading-seat.delay)/1.6));
        batch.dress(seat.seed,1-.56*state.lower-.44*ramp(state.away/42),seat.person?.traits,
          {blink:1-ramp(Math.abs(((t+seat.seed)%4.7)-2.2)/.1),strain:.4});
        base.scale(vector(scale,scale,scale));
        const hasRig=IN_BROWSER||(detailed&&archetypes.has(pickArchetype(seat.person,kind)));
        const rowArms=seat.lock&&IN_BROWSER&&distance<30?{}:null;
        const lock=seat.lock&&state.draft?{...seat.lock,water:p.z+state.draft-z}:seat.lock;
        const lean=lock?row(put,base,scale,lock,state.away,seed,weight,detailed&&!hasRig,
          wake&&contacts[seat.j],root,water,rowArms):null;
        const arch=pickArchetype(seat.person,kind);
        const boatLit=1-.56*state.lower-.44*ramp(state.away/42);
        if(IN_BROWSER){
          const motion=behaviour(seat,t,beat.loading,state.away,state.lower);
          const gaze=-p.side*motion.yaw;
          if(detailed||rowArms){
            const w=rowArms?1:ramp((17-distance)/3);
            const body=frame(0,0,.033,seat.lock?0:-p.side*motion.shoulders*w,mix(.105,lean??motion.lean,w));
            const head=child(body,.023,0,.604,gaze,mix(-.105,motion.pitch,w));
            const belt=new T.Matrix4();
            const tuckFeet=seat.row===0||seat.row===6||Math.abs(seat.y-p.y)>.48?Math.sign((seat.y-p.y)*Math.cos(facing))||1:0;
            if(archetypes.applyPose({
              ...benchPose(arch,body,rowArms,seat.seed,t,!!seat.person?.carried,state,tuckFeet),
              matrix:base,seed:seat.seed,role:seat.person?.role,
              lit:boatLit,head,belt,traits:seat.person?.traits,
              blink:1-ramp(Math.abs(((t+seat.seed)%4.7)-2.2)/.1),strain:motion.strain??.4
            })){
              put('corkSeated',arch,belt,weight,null,0,body);
              if(seat.person?.carried)archetypes.placeInfant(child(belt,.303,.031,.254,Math.PI*.4,-.82),boatLit);
              continue;
            }
          }
          // Pool overflow and the whole zoom range use the same seat
          // origin. The standing sprite has no seated silhouette.
          const belt=new T.Matrix4();
          const tier=distance<25?'near':distance<55?'mid':'dist';
          if(crowd.putSkinned(tier,arch,base,seat.seed,distance<55?gaze:0,0,boatLit,true,belt,seat.person?.role,seat.person?.traits))
            put(tier==='near'?'corkSeated':'corkFarSeated',arch,belt,weight,null,0,.105);
          continue;
        }
        if(!detailed){
          put('far',kind,base,weight);
          continue;
        }
        const motion=behaviour(seat,t,beat.loading,state.away);
        const torso=child(base,0,0,.033,seat.lock?0:-p.side*motion.shoulders,lean??motion.lean);
        put('lap',kind,base,weight);
        put(seat.lock?'rower':'body',kind,torso,weight);
        if(seat.person?.carried)put('bundle',0,child(torso,.303,.031,.254,Math.PI*.4,-.82),weight);
        put('head',kind,child(torso,.023,0,.604,-p.side*motion.yaw,motion.pitch),weight);
      }
    }
    batch.finish();batch.props.finish();archetypes.finish();crowd.finish();shadows?.finish();group.visible=true;
  }
  return api;
}
