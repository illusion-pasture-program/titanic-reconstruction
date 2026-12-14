// A practice watch, not a reconstruction of 14 April. Nothing advances
// until the shared machine reaches the requested state. The normal controls
// and full model remain available throughout.
import {cylinderCycle} from '../ship/engineMotion.js';
const steady=(w,speed)=>w.rpm===speed&&w.order===speed&&!w.mesh;
const both=(c,speed)=>c.wings.every(w=>steady(w,speed));
export const watchSteps=[
  {
    title:'Take the platform',view:'room',part:'gauge',
    cue:'Ring stop on both engines',orders:[0,0],
    read:'Watch the big telegraph pointer swing to STOP. The smaller revolution counter keeps moving until the engine comes to rest. Steam is still available.',
    wait:'Waiting for both wing shafts to stop',done:'Both shafts stopped',
    check:c=>both(c,0)&&!c.centre.rpm
  },{
    title:'Dead slow ahead',view:'room',part:'reverse',
    cue:'Admit steam to both engines',orders:[12,12],
    read:'Follow the bright drop rod up from the hydraulic ram. It rocks the shaft that sets the four valve links for ahead running.',
    wait:'Moving the gear into ahead',done:'Both engines at 12 rpm',
    check:c=>both(c,12)&&c.wings.every(w=>w.gear===1)
  },{
    title:'Catch the cutoff',view:'engine',part:'c2',
    cue:'Slow the stroke and hold at cutoff',hold:true,
    read:'Watch above the piston. Orange marks admission. The inlet closes before the piston reaches the bottom, and the trapped steam continues to expand. The timing here is illustrative.',
    wait:'Waiting for the next expansion on the downstroke',done:'Inlet shut · expansion begins',
    check:(c,q)=>c.paused&&cylinderCycle(q,c.wings[0]).top.mode==='Expansion'
  },{
    title:'Pass the exhaust on',view:'circuit',part:'expand',
    cue:'Resume at slow ahead',orders:[30,30],
    read:'Follow the path from the small high-pressure cylinder to the intermediate receiver. The second receiver divides the flow between the two large cylinders at the ends.',
    wait:'Gathering speed on the outer shafts',done:'Two shafts driving · centre idle',
    check:c=>both(c,30)&&!c.centre.rpm
  },{
    title:'Bring in the turbine',view:'turbine',part:'gate',
    cue:'Order half ahead',orders:[50,50],
    read:'The two hydraulic rockers move together. In this model the change begins at 50 rpm on both outer shafts. A crew would have made the decision. Watch the centre counter.',
    wait:'Waiting for admission and the centre shaft',done:'Exhaust reaching the turbine',
    check:c=>both(c,50)&&c.change===1&&c.centre.rpm>=109.9
  },{
    title:'Make full revolutions',view:'turbine',part:'blades',
    cue:'Order full ahead',orders:[75,75],
    read:'The rotor is direct-coupled to the middle propeller. Gold rows revolve with the drum. The silver guide rows stay fixed to the casing. Try 1/20× once the counter settles.',
    wait:'Running up the three shafts',done:'75 · 75 · 165 rpm',
    check:c=>both(c,75)&&c.centre.rpm>=164.99
  },{
    title:'Bypass the turbine',view:'circuit',part:'change',
    cue:'Route exhaust to the condensers',orders:[75,75],bypass:true,
    read:'Look for the moving dots to change route. The wing shafts can keep turning while the turbine runs down. Closing the admission valves and stopping the rotor take different amounts of time.',
    wait:'Diverting both exhausts',done:'Direct to condensers · admission shut',
    check:c=>!c.automatic&&c.change===0&&both(c,75)
  },{
    title:'Reverse the port engine',view:'engine',part:'valves',
    cue:'Port slow astern · starboard slow ahead',orders:[-25,30],
    read:'The two shafts take independent orders. Watch the valve linkage cross through mid gear before port picks up in reverse. The port propeller follows the same crankshaft.',
    wait:'Braking, shifting the link, then backing',done:'Port astern · starboard ahead',
    check:c=>steady(c.wings[0],-25)&&steady(c.wings[1],30)&&!c.centre.rpm
  },{
    title:'All stop',view:'room',part:'pumps',
    cue:'Stop both main engines',orders:[0,0],
    read:'Watch the bronze pump rods. The auxiliary steam supply allows them to keep working after the main shafts stop. This demonstration assumes the services are kept on.',
    wait:'Bringing the ship’s machinery to rest',done:'Main propulsion stopped · pumps working',
    check:c=>both(c,0)&&!c.centre.rpm
  },{
    title:'Turn over for inspection',view:'engine',part:'wheel',
    cue:'Engage the port turning engine',barring:true,
    read:'Follow the small toothed pinion as it slides in. The turning engine drives the shaft slowly with the main steam off. A new propulsion order first takes the pinion out of mesh.',
    wait:'Engaging the pinion at rest',done:'Port shaft turning at 1½ rpm',
    check:c=>c.wings[0].barring&&c.wings[0].mesh===1&&c.wings[0].rpm===1.5
  },{
    title:'Hand over the watch',view:'room',part:'aisle',
    cue:'Withdraw the gear and start both',orders:[30,30],
    read:'Look down the aisle as the two engines pick up. You can now walk aboard with the same shaft angles and speeds, or stay here to inspect the moving plant.',
    wait:'Waiting for the pinion to clear and both shafts to pick up',done:'Watch complete · both slow ahead',
    check:c=>both(c,30)&&!c.centre.rpm
  }
];

export function issueStep(c,step){
  c.automatic=!step.bypass;c.paused=false;
  c.rate=step.hold?.25:1;
  if(step.barring){
    c.order(0,-1);
    if(!c.wings[0].barring)c.bar(1);
  }else{
    const [p,s]=step.orders??[12,12];
    c.order(p,1);c.order(s,-1);
  }
}
export function createWatch(clock,bank){
  let index=0,running=false,armed=false,completed=false,previous,started;
  const log=[];
  function start(){
    clock.centre.limit=190;clock.oil.running=true;
    if(clock.feed.filter(p=>p.running).length<2)clock.feed[0].running=clock.feed[2].running=true;
    index=0;log.length=0;running=true;armed=completed=false;
  }
  function send(){
    if(!running)return;
    started=clock.elapsed;armed=true;completed=false;previous=null;
    issueStep(clock,watchSteps[index]);
  }
  function update(){
    if(!running||!armed||completed)return;
    const step=watchSteps[index],hp=bank.stations[2];
    if(step.hold){
      const mode=cylinderCycle(hp,clock.wings[0]).top.mode;
      if(mode==='Expansion'&&previous==='Admission')clock.paused=true;
      previous=mode;
    }
    if(step.check(clock,hp)){
      completed=true;
      log[index]={name:step.title,seconds:clock.elapsed-started,
        rpm:[...clock.wings,clock.centre].map(w=>w.rpm)};
    }
  }
  function next(){
    if(!completed)return;
    if(index===watchSteps.length-1)return stop();
    index++;armed=completed=false;
  }
  function stop(){running=armed=completed=false;}
  return {start,stop,send,next,update,log,get active(){return running;},get index(){return index;},
    get step(){return watchSteps[index];},get armed(){return armed;},get done(){return completed;}};
}
