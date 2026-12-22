import * as T from 'three';
import {gait,swingArm} from './promenade.js';
import {levelFoot} from './footsteps.js';
import {rigFit} from './rigFit.js';

const point=(x,y,z)=>new T.Vector3(x,y,z);

// Measured clearance above each archetype's seated skirt/coat lap surface
// (plus ~5-7 cm hand & forearm margin so fingers never clip into dresses or coats).
function lapHeight(id){
  if(id==='f_3rd_shawl')return .245;
  if(id==='f_2nd_coat')return .225;
  if(id==='f_1st_coat')return .215;
  if(id==='m_elder')return .220;
  if(id==='m_1st_overcoat')return .210;
  if(id==='c_girl'||id==='c_boy')return .205;
  if(id==='crew_officer')return .195;
  return .175;
}

// Use the bench as the origin at every distance, including the end
// of the live transfer. The soles come to rest .449 m below it.
export function lapHand(id,s){
  const fit=rigFit[id];
  return point(Math.max(fit.front+.098,.275),s*.132,lapHeight(id));
}

export function benchPose(id,body=new T.Matrix4().makeRotationY(.105).setPosition(0,0,.033),rowArms,seed=null,t=0,carried=false,state=null,tuckFeet=0){
  const arms=rowArms??{},legs={};
  const fit=rigFit[id];
  const lap=lapHeight(id);
  const frontX=Math.max(fit.front+.098,.275);
  const chestX=Math.max(fit.chest,fit.front)+.112;
  const breath=seed!=null?Math.sin(t*1.45+seed)*.007:0;
  const mode=seed!=null?(Math.abs(Math.floor(seed*13.7))%4):-1;
  const flip=seed!=null&&(Math.abs(Math.floor(seed*7.3))%2)?1:-1;
  const lowering=state&&state.lower>0&&!state.away?state.lower:0;
  const afloat=state&&state.away>0?Math.min(1,state.away/6):0;
  const sway=lowering?Math.sin(t*2.7+(seed??0)*.7)*.014:afloat?Math.sin(t*1.35+(seed??0)*.4)*.01:0;

  for(const s of [-1,1]){
    const side=s>0?'left':'right';
    // Tuck knees and feet back under the thwart so toes stay clear of curved lifeboat hulls
    const footLift=tuckFeet?.075:0;
    const footIn=tuckFeet?.028:0;
    legs[side]={thigh:point(0,s*.086,.033),knee:point(.275-footIn,s*.082,.052+footLift*.35),
      ankle:point(.19-footIn,s*.075-.055*tuckFeet,-.449+fit.sole+footLift)};
    if(!rowArms){
      let elbowLocal,handLocal;
      if(carried){
        // Cradling an infant in the lap
        elbowLocal=point(.09,s*.235,.235);
        handLocal=point(.32,s*.112,.255+s*.042+breath);
      }else if(lowering>.05){
        // Bracing while dangling on the davit falls: grip gunwale/thwart or clutch lifebelt straps
        if(mode%2===0){
          elbowLocal=point(.065,s*.255,.225);
          handLocal=point(.215,s*.265,lap+.045+sway*s);
        }else{
          elbowLocal=point(.06,s*.238,.215);
          handLocal=point(chestX,s*.128,.378+s*flip*.015+sway);
        }
      }else if(mode===0){
        // Hands gently folded/clasped over the lap (asymmetric, natural)
        const upper=s===flip;
        elbowLocal=point(.095,s*.242,.225);
        handLocal=point(frontX+(upper?.012:-.006),s*(upper?.082:.102),lap+(upper?.026:.006)+breath+sway*.5);
      }else if(mode===1){
        // Holding cork lifebelt straps / gripping coat lapels
        elbowLocal=point(.065,s*.238,.205);
        handLocal=point(chestX,s*.138,.365+s*flip*.016+breath+sway*.5);
      }else if(mode===2||afloat>.5&&mode===3){
        // Huddled / arms drawn across chest against the North Atlantic cold
        const upper=s===flip;
        const shiver=Math.sin(t*6.2+(seed??0)+s)*(afloat?.005:.003);
        elbowLocal=point(.095,s*.248,.205);
        handLocal=point(chestX+.005,s*(upper?.085:.105),.285+(upper?.032:-.012)+breath+shiver);
      }else if(mode===3){
        // Asymmetric: one hand resting forward on knee, other steadying near thwart/hip
        if(s===flip){
          elbowLocal=point(.105,s*.235,.225);
          handLocal=point(Math.max(frontX+.032,.315),s*.128,lap+.015+breath);
        }else{
          elbowLocal=point(.045,s*.245,.210);
          handLocal=point(.155,s*.218,lap+.008+breath*.5);
        }
      }else{
        // Default deterministic seated pose (used by bone atlas & tests)
        elbowLocal=point(.085,s*.238,.220);
        handLocal=lapHand(id,s);
      }
      arms[side]={
        shoulder:point(0,s*.198,.49).applyMatrix4(body),
        elbow:elbowLocal.applyMatrix4(body),
        hand:handLocal.applyMatrix4(body)
      };
    }
  }
  return {id,body,head:new T.Matrix4(),arms,legs,sit:1};
}

// Same stride length, support foot and opposing arm swing as inhabitant.
// Frame zero is neutral, never a frozen instant of the imported walk.
export function deckPose(id,phase,walk){
  const stride=gait(phase,walk),hip=.939+stride.rise;
  const body=new T.Matrix4().makeRotationFromEuler(new T.Euler(0,.041*walk,stride.chest,'ZYX'))
    .setPosition(0,stride.shift,hip);
  const legs={},arms={};
  for(const s of [-1,1]){
    const side=s>0?'left':'right';
    const [x,y,z,pitch]=levelFoot(phase*1.08,1,s,walk);
    legs[side]={pitch,thigh:point(0,s*.095+stride.shift,hip),ankle:point(x,y,z+.075),
      knee:point(.13+x*.5,y,hip*.51)};
    arms[side]={shoulder:point(0,s*.198,.49).applyMatrix4(body),
      elbow:point(-.06-x*.23,s*.224,.19).applyMatrix4(body),
      hand:point(.063-x*.57,s*.242,-.132+.036*walk).applyMatrix4(body)};
    const arm=arms[side];
    swingArm(stride,s,arm.shoulder,arm.hand,arm.elbow);
  }
  return {id,body,head:new T.Matrix4(),arms,legs,levelDrop:0,gait:walk?stride:null};
}
