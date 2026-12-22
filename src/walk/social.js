import {ramp} from '../ship/services.js';

// Wrist offsets from the shoulders in mm, facing +X. The second hand
// stays in its ordinary pose unless keyed. Positive Y is the near hand.
export const socialTakes={
  greet:[[199,44,-348],[239,86,27],[214,42,-12]],
  acknowledge:[[168,10,-401],[213,-20,-95],[209,-51,-164]],
  ask:[[235,13,-336],[319,44,-208],[286,-7,-237]],
  explain:[[254,-77,-240],[364,38,-137],[279,-37,-177]],
  confide:[[222,5,-290],[199,-86,-66],[201,-72,-90]],
  reassure:[[215,18,-299],[327,-9,-202],[302,11,-255]],
  indicate:[[238,-36,-213],[441,100,-127],[378,39,-156]],
  assent:[[193,6,-360],[232,-45,-254],[201,-15,-320]],
  cuff:[[206,-8,-353,213,-15,-320],[270,-166,-269,240,114,-246],[254,-133,-267,234,127,-252]],
  collar:[[179,18,-315],[166,-112,48],[168,-118,14]],
  clasp:[[211,-24,-412,210,20,-428],[239,-182,-387,229,129,-394],[228,-178,-375,223,126,-387]],
  yield:[[135,-18,-501],[194,-48,-375],[155,-36,-447]],
  // The opening move and the answer have different rhythms.
  introduce:[[159,-62,-315],[182,-123,-119],[261,-52,-132],[352,46,-204]],
  welcome:[[198,-18,-271,159,0,-374],[308,85,-173,255,-64,-241],[253,69,-215,211,-47,-253]],
  count:[[178,-64,-303,175,57,-303],[270,-149,-142,293,161,-211],[314,-184,-191,303,171,-228],
    [291,-155,-140,302,174,-222],[307,-212,-185,292,180,-227]],
  consider:[[211,-37,-273],[199,-127,-22],[158,-157,30],[164,-152,17]],
  offer:[[178,-73,-251],[252,-116,-156],[347,34,-167],[328,18,-184]],
  decline:[[188,2,-234],[236,59,11],[243,-35,17],[232,39,8],[190,7,-116]],
  describe:[[187,-52,-251,201,62,-234],[276,-97,-146,291,85,-181],
    [318,103,-129,286,-100,-154],[291,66,-150,295,-57,-191]],
  agree:[[171,-24,-228],[262,-41,-166],[218,-86,-98],[243,-49,-186]],
  caution:[[210,33,-211],[341,54,-91],[357,57,-183],[359,56,-128],[317,38,-202]],
  understood:[[182,-38,-233],[164,-131,-106],[155,-146,-64],[181,-112,-99]],
  wonder:[[164,-13,-251,179,7,-258],[266,88,-124,244,-74,-134],[249,71,-192,234,-59,-176]],
  clarify:[[199,-53,-241],[264,-15,-63],[342,34,-139],[318,-41,-111],[257,-64,-199]],
  // Personal business. Only the brim touch reaches above eye level.
  brim:[[211,26,-257],[240,-33,101],[156,-91,245],[148,-87,229],[192,-65,189]],
  lapels:[[204,-61,-313,205,66,-288],[157,-85,-83,159,88,-92],[184,-72,-144,183,81,-151],
    [171,-85,-225,177,86,-203]],
  warmHands:[[202,-119,-282,187,137,-271],[239,-162,-115,208,177,-141],
    [213,-167,-169,253,175,-137],[245,-161,-108,213,178,-155],[216,-168,-160,244,176,-134]],
  glove:[[187,-45,-336],[286,-78,-150],[251,-92,-88],[277,-87,-132]],
  foldArms:[[189,-64,-281,179,56,-253],[239,-167,-204,211,148,-147],
    [194,-301,-161,199,307,-85],[193,-305,-155,202,303,-92]],
  fidget:[[156,-54,-307,180,44,-334],[185,-171,-294,202,153,-315],[169,-169,-316,197,153,-271],
    [193,-169,-273,168,151,-306],[169,-163,-317,209,154,-294]],
  passingSalute:[[177,2,-264],[219,-22,28],[169,-75,182],[181,-64,135]],
  passingNod:[[126,-8,-438],[194,-52,-241],[172,-66,-203]]
};

export function socialHand(take,act,side,hand){
  const mirror=act.side<0?-1:1,k=side*mirror>0?0:3;
  if(k>=take[0].length)return hand;
  const phase=act.phase*(take.length-1),i=Math.min(take.length-2,Math.floor(phase)),f=ramp(phase-i);
  const at=j=>(take[i][k+j]*(1-f)+take[i+1][k+j]*f)*.001;
  const w=act.amount;
  hand.x+=w*(at(0)-hand.x);
  hand.y+=w*(side*.198+at(1)*mirror-hand.y);
  hand.z+=w*(.49+at(2)-hand.z);
  return hand;
}

const exchanges=[['greet','acknowledge'],['ask','explain'],['confide','reassure'],['indicate','assent'],
  ['introduce','welcome'],['count','consider'],['offer','decline'],['describe','agree'],
  ['caution','understood'],['wonder','clarify']];
const crisisExchanges=[['caution','understood'],['ask','explain'],['confide','reassure'],
  ['indicate','assent'],['wonder','clarify'],['describe','agree']];
const idle=['cuff','collar','clasp','brim','lapels','warmHands','glove','foldArms'];
const crisisIdle=['warmHands','foldArms','collar','clasp','fidget','lapels'];
const young=['fidget','warmHands','clasp','glove'];
const nods=new Set(['acknowledge','agree','understood','assent']);
const pulse=(u,length)=>ramp(u/.64)*ramp((length-u)/.76);
const mod=(a,b)=>((a%b)+b)%b;

// Decide from replay time, never a render frame or the order of visitors.
// Partners share a schedule. Listen through the other person's turn,
// then answer after a short pause. Leave stretches of ordinary quiet.
export function socialMotion(p,q,peer,t,a,motionTime=t){
  if(q.onStair||q.stride||p.carried||p.carrier||t>p.board-10)return;
  const limit=ramp(((p.board??Infinity)-10-t)/1.2);
  if(!limit)return;
  const late=t>3600;
  if(peer&&!peer.q.onStair&&!peer.p.carried&&t<=(peer.p.board??Infinity)-10){
    const {dx,dy,distance:d,p:other,q:otherPose,kin}=peer;
    const forward=dx*Math.cos(q.yaw)+dy*Math.sin(q.yaw);
    const lateral=dy*Math.cos(q.yaw)-dx*Math.sin(q.yaw);
    const side=lateral<0?-1:1,align=Math.cos(q.yaw-otherPose.yaw);
    const gaze=Math.atan2(lateral,forward);
    const hash=Math.imul(Math.min(p.id,other.id),11939)^Math.imul(Math.max(p.id,other.id),3719);
    if(q.walk&&otherPose.walk&&align<-.45&&Math.abs(lateral)>.12){
      // Salute only across a comfortable gap. A close pass always has
      // priority over a greeting, including between ticket companions.
      if(Math.abs(lateral)>.94&&peer.mutual&&(kin||(hash&3)===0)){
        const reply=Number((p.id<other.id)===!!(hash&4));
        const phase=ramp((1.42-.32*reply-forward)/1.65);
        const amount=limit*ramp((1.95-d)/.36)*ramp((Math.abs(lateral)-.94)/.19)*
          ramp(phase/.32)*ramp((1-phase)/.34);
        if(amount)return {clip:reply?'passingNod':'passingSalute',phase,side,amount,
          turn:side*.09*amount,look:side*.65*amount,nod:amount*(reply?.19:.06)};
      }
      const w=limit*ramp((1.42-d)/.65)*ramp((forward+.42)/.52)*ramp((Math.abs(lateral)-.12)/.2);
      if(w)return {clip:'yield',phase:.55,amount:w,side,turn:-side*w*.32,look:gaze*w*.28,nod:.05*w};
    }
    const back=-dx*Math.cos(otherPose.yaw)-dy*Math.sin(otherPose.yaw);
    const strolling=q.walk&&otherPose.walk&&align>.83&&Math.abs(forward)<.78;
    const waiting=!q.walk&&!otherPose.walk;
    if((waiting||strolling)&&forward>-.54*d&&back>-.54*d&&d>.44&&peer.mutual!==false){
      const period=kin?11.2:17.4,clock=motionTime+(hash&1023)*.13;
      const cycle=Math.floor(clock/period),u=mod(clock,period);
      if(u<6.6){
        const reply=Number((p.id<other.id)===!!((cycle+hash)&1));
        const pool=late?crisisExchanges:exchanges;
        const pair=pool[mod(cycle+(hash>>4),pool.length)];
        const first=u-.32,second=u-3.38;
        const local=reply?second:first,phase=Math.max(0,Math.min(1,local/2.88));
        const focus=limit*pulse(u,6.6)*ramp((1.96-d)/.25);
        const speak=pulse(local,2.88)*focus;
        const hear=pulse(reply?first:second,2.88)*focus;
        const clip=pair[reply];
        const turn=focus*gaze*(strolling?.09:.21);
        const room=ramp((d-.44)/.52);
        const beat=speak*Math.sin(phase*Math.PI*4);
        const down=clip==='count'||clip==='consider';
        const nod=hear*(.047+.056*Math.sin(u*6.3))+(nods.has(clip)?.098*beat:down?.14*speak:0);
        const look=gaze*focus*(strolling?.49:.71)+(clip==='decline'?.15*beat:0);
        // Facing speakers keep their preferred hand through small
        // steering corrections. Walkers gesture toward their companion.
        return {clip,phase,side:strolling?side:a.side,turn,focus,amount:speak*(.43+.57*room)*(strolling?.64:1),
          look,nod,lean:hear*.029+speak*(clip==='confide'?.064:clip==='decline'?-.043:.012),
          speech:speak*(.32+.14*Math.sin(u*14)+.11*Math.sin(u*21))};
      }
    }
  }
  if(q.walk)return;
  const period=late?12:17;
  const clock=motionTime*a.cadence+a.beat*1.9,span=mod(clock,period),pool=a.child?young:late?crisisIdle:idle;
  const clip=pool[mod(Math.floor(clock/period)+p.id,pool.length)];
  const length=clip==='brim'?2.7:clip==='foldArms'?6.7:4.2;
  if(span>=length)return;
  const amount=pulse(span,length)*limit;
  const watch=clip==='cuff'||clip==='glove'||clip==='fidget';
  return {clip,amount,phase:span/length,side:a.side,turn:a.side*.049*amount,
    nod:(watch?.28:clip==='brim'?.095:.034)*amount,look:a.side*(watch?.16:.09)*amount};
}
