import {bookmarkTime,structuralFailure} from '../ship/sinkingTimeline.js';
import {eyeHeight} from './navigation.js';
import {approach} from './floodLeaves.js';
import {passageGrid,entryDoor,postal} from './floodGrid.js';
import {floodFlow} from './floodFlow.js';
import {floodSurface} from './floodSurface.js';
import {inside} from '../ship/partitions.js';
import {damageCases} from '../ship/floodHydro.js';
import {calculateFlood} from './floodCalculation.js';
import {shipTrial} from './shipTrial.js';

const $=id=>document.getElementById(id);
const cabinet='cabin-c-102';
const horizon=120;

// Pick a standing place with a clear floor-level sight line to the
// threshold. The named mail views use the stair cut and the leaf centre.
export function watchPoint(g,nav,where){
  const stair=g.mail&&where!=='letters';
  const r=stair?g.rooms[0]:g.focus,t=g.control;
  const x=stair?g.hole.b:t.cx,y=stair?(g.hole.lo+g.hole.hi)/2:t.cy;
  const nx=stair?1:t.nx,ny=stair?0:t.ny;
  let best,score=Infinity;
  for(let i=1;i<g.cells.length;i+=3){
    const c=g.cells[i];
    if(c.room!==r||c.porosity<1)continue;
    const dx=c.x-x,dy=c.y-y,l=Math.hypot(dx,dy),forward=dx*nx+dy*ny;
    const cost=Math.abs(l-2.86)+.8*(l-forward);
    if(cost>=score||forward<.44)continue;
    const p=nav.at(c.x,c.y,g.d);
    if(nav.reason(p))continue;
    let clear=true;
    for(let j=1;j<=16;j++){
      const pt=[x+dx*j/16,y+dy*j/16];
      if(!inside(pt,r.ring)||r.furnishings?.some(f=>f.height>.43&&inside(pt,f.ring))){clear=false;break;}
    }
    if(!clear)continue;
    best={p,heading:Math.atan2(-dy,-dx),pitch:-Math.atan2(1.28,l)};score=cost;
  }
  return best;
}

export function flooding({model,panels,nav,view,open,add,button,notify,sync,room,go,profile,vantage}){
  let pending,active,paused=true,speed=1,remainder=0,history=[];
  const dock=$('waterDock'),run=$('waterRun'),door=$('waterDoor');
  const choices=[['mail','G deck · Sorting office','Watch the water crest the Orlop stair and run toward three doors.'],
    ['letters','G deck · Registered letters','Wait behind the partition for the front to reach your doorway.'],
    [cabinet,'C deck · Cabin C-102','Watch a flooded passage spill over the sill and across a furnished cabin.']];
  function writeQuery(url){
    url.searchParams.delete('morning');
    if(active){
      url.searchParams.set('flood',active.key);
      url.searchParams.set('seconds',active.sim.seconds.toFixed(3));
      if(active.key==='ship'&&view.state.morningWalk&&active.sim.seconds<0&&
        Number.isFinite(active.surface.idleSeconds))
        url.searchParams.set('morning',active.surface.idleSeconds.toFixed(3));
      if(Number.isFinite(active.isolateAt))url.searchParams.set('isolateAt',active.isolateAt);
      if(history.length)url.searchParams.set('doorTicks',history.join(','));
      if(active.moves?.length)url.searchParams.set('swings',active.moves.map(m=>m.join('.')).join(','));
    }
  }
  function saveTime(){
    if(document.body.classList.contains('voyage'))return;
    const url=new URL(location.href);
    for(const key of ['flood','seconds','doorTicks','swings','watch','isolateAt'])url.searchParams.delete(key);
    writeQuery(url);
    window.history.replaceState(null,'',url);
  }
  const busy=$('waterBusy');
  $('cancelWater').onclick=stop;
  function stop(){
    pending?.abort();pending=null;busy.hidden=true;
    if(!active)return;
    if(active.whole)view.propulsion.clock.moored();
    active.surface.dispose();active=null;
    $('waterOther').hidden=true;
    for(const id of ['waterOther','waterTrace','waterAudio'])$(id).onclick=null;
    view.doors.hold(null);dock.hidden=true;
    document.body.classList.remove('flooding','shipFlood');
    saveTime();
  }
  function controls(){
    if(!active)return;
    run.textContent=paused?(active.sim.seconds?'Resume':'Start'):'Pause';
    door.hidden=!!active.whole;
    $('shipReadings').hidden=$('waterSeek').hidden=!active.whole;
    $('waterJump').hidden=!active.hasMail;
    $('waterProfile').hidden=!active.whole||view.state.mode==='outside';
    $('waterSpeed').textContent=speed+'×';
    if(active.whole){
      if(active.sim.seconds>=active.end)run.textContent='Replay';
      $('waterName').textContent=active.name;
      return;
    }
    door.textContent=(active.sim.closed?'Open ':'Shut ')+(active.grid.mail?'letters door':'door');
    $('waterName').textContent=active.grid.mail?'G · Mail rooms':active.grid.focus.name;
  }
  function configure(){
    const {grid,sim}=active;
    active.held=new Map(grid.doors.map(t=>[t,sim.angle(t)]));
    view.doors.hold(active.held);
    controls();saveTime();
  }
  function seek(t,pace){
    active.sim.seek(t);paused=true;
    if(pace)speed=pace;
    controls();saveTime();
  }
  function roomView(grid){
    const at=watchPoint(grid,nav,'mail');
    if(at)go(at);else notify('No clear view of the opening here.');
  }
  async function start(key,options={}){
    const id=key==='letters'?'mail':key;
    try{
      if(Object.hasOwn(damageCases,key)){
        stop();
        if(!options.restore&&!options.inPlace)profile();
        $('modal').close();
        busy.hidden=false;
        const task=pending=new AbortController();
        const isolateAt=key==='ship'&&Number.isFinite(options.isolateAt)?
          Math.max(0,Math.min(structuralFailure,Math.floor(options.isolateAt))):Infinity;
        const calculation=await calculateFlood(model,panels,key,task.signal,text=>{
          busy.firstElementChild.textContent=text;
          options.report?.(text);
        },isolateAt,nav);
        if(task.signal.aborted)return;
        pending=null;busy.hidden=true;
        active=shipTrial({calculation,model,nav,view,key,open,button,add,seek,roomView,room,go,vantage});
        view.propulsion.clock.moored();
        history=[];remainder=0;
        dock.hidden=false;document.body.classList.add('flooding','shipFlood');
        const seconds=Number(options.seconds)||0;
        const target=key==='ship'&&options.restore?bookmarkTime(seconds,calculation.run):seconds;
        seek(target,options.speed??(view.state.mode==='walk'||['muster','boarding','boarding-port'].includes($('vantage').value)?1:60));
        if(Number.isFinite(options.morningElapsed)&&target<0){
          active.surface.idleSeconds=Math.max(0,options.morningElapsed);
          saveTime();
        }
        if(target!==seconds)notify('Earlier replay pin · matched by forward waterline');
        if(options.watch&&!active.jump(options.watch,options.seconds==null?undefined:active.sim.seconds))
          notify('No flood viewpoint here in this run. Press I to trace water on the deck plan.');
        return;
      }
      const grid=passageGrid(model,id),sim=floodFlow(grid);
      const target=options.restore?null:watchPoint(grid,nav,key);
      if(!target&&!options.restore)throw Error('No clear view of the opening here.');
      stop();
      if(target)go(target);
      active={grid,sim,key,moves:[],surface:floodSurface(view,grid,sim)};
      history=[];speed=1;paused=true;remainder=0;
      dock.hidden=false;document.body.classList.add('flooding');
      const until=Math.min(horizon,Math.max(0,Number(options.seconds)||0));
      const changes=Array.isArray(options.changes)?options.changes:[];
      const swings=Array.isArray(options.swings)?options.swings:[];
      let next=0;
      for(let i=0;i<=Math.round(until/grid.dt);i++){
        while(swings[next]?.[0]===i){
          const move=swings[next++],t=grid.doors[move[1]];
          if(sim.positions.has(t)&&Number.isInteger(move[2])&&move[2]>=0&&move[2]<=8){
            active.moves.push(move);sim.positions.set(t,move[2]/8);
          }
        }
        while(history.length<changes.length&&changes[history.length]===i){
          history.push(i);sim.closed=!sim.closed;
        }
        if(i<Math.round(until/grid.dt))sim.step();
      }
      configure();
      // Earlier pins saved only the primary J control. Restore the
      // ordinary leaf at the recorded eye if no swing history exists.
      if(options.restore&&!options.swings&&view.state.mode==='walk'){
        const {x,y,z}=view.camera.position;
        approachDoors({d:view.state.cut,x,y:-z,z:y-eyeHeight});
      }
    }catch(error){
      console.error(error);stop();notify(error.message);
      if($('modal').open)add('p',error.message);
    }
  }
  function restart(){
    if(!active)return;
    const {sim}=active;
    sim.reset();remainder=0;history=sim.closed?[0]:[];paused=false;
    if(active.whole){controls();saveTime();}
    else{active.moves=[];configure();}
  }
  function toggle(){
    if(active.sim.seconds>=(active.end??horizon)){restart();return;}
    paused=!paused;controls();saveTime();
  }
  function switchDoor(){
    const {sim,grid}=active;
    const p=view.camera.position,t=grid.control;
    if(!sim.closed&&Math.hypot(p.x-t.cx,-p.z-t.cy)<.4){notify('Step clear of the threshold.');return;}
    if(sim.heldOpen(t)){notify('Water pressure is holding this door open.');return;}
    sim.closed=!sim.closed;
    const tick=Math.round(sim.seconds/grid.dt);
    if(history.at(-1)===tick)history.pop();else history.push(tick);
    configure();
  }
  function menu(){
    open('What if   /   Flooding','Whole ship');
    if(active){
      if(active.whole){
        button('Sequence & loads',active.sequence);
        active.options();
        if(active.key==='ship'){
          button(view.people.enabled?'Hide people':'Show people',()=>{
            view.people.enabled=!view.people.enabled;
            sync();$('modal').close();
          });
          const restore=Number.isFinite(active.isolateAt);
          button(restore?'Restore historical power settings':'What if · Isolate main dynamos now',()=>{
            const seconds=active.sim.seconds;
            start('ship',{inPlace:true,seconds,isolateAt:restore?Infinity:seconds});
          });
        }
        button('Toggle ship sound',()=>$('waterAudio').click());
        button('Broadside',profile);
      }
      button('End flooding',()=>{stop();$('modal').close();}).className='endFlood';
    }
    if(active?.key!=='ship')button('Start five minutes before impact',()=>start('ship',{watch:'gate-E',seconds:-300}));
    if(active?.key!=='ship')button('Watch the tank-top doors close',()=>start('ship',{watch:'gate-E'})).className='endFlood';
    add('p','Start paused in broadside. Space runs the clock, T changes speed and R restarts. Press I to trace water from your position. Switch decks or walk aboard at any time. The openings and flow rates are estimates.');
    const trials=add('div','');trials.className='floodChoices';
    for(const [key,description] of [['ship','Historical replay from 23:40 to structural failure at 02:18. Compare calculated movement and flooding with the accounts.'],
      ['contained','Compare a shorter opening across holds 1 and 2.'],['aft','See how the same hull responds to flooding aft.']]){
      const b=button('',()=>start(key),trials);
      add('b',damageCases[key].title,b);add('span',description,b);
    }
    if(!active?.hasMail)button('Jump inside · Water reaching the mail stair',()=>start('ship',{watch:'mail'})).className='endFlood';
    add('h3','Local experiments');
    const here=room();
    const grid=add('div','');grid.className='floodChoices';
    const rows=choices.slice();
    if(here&&here.id!==cabinet&&!postal.includes(here.id)&&entryDoor(model,here))
      rows.unshift([here.id,'Here · '+here.name,'Use this room’s own door and floor.']);
    for(const [key,title,description] of rows){
      const b=button('',()=>start(key),grid);
      add('b',title,b);add('span',description,b);
    }
    add('p','Press Space to start or pause. J shuts or opens the cabin or registered letters door. Neighbouring doors open as you approach. Water leaks underneath a shut door and can hold an open one against the wall. R restarts and T changes speed.');
    add('p','This local experiment imposes rising water outside the door or in the Orlop stair. The ship stays level. Rates and door conditions are illustrative, and the clock shows simulated seconds.');
  }
  $('waterMenu').onclick=$('waterName').onclick=menu;
  run.onclick=toggle;door.onclick=switchDoor;$('waterReset').onclick=restart;
  $('waterSpeed').onclick=()=>{
    const rates=active.whole?[1,5,20,60,180,300]:[1,2,.25];
    speed=rates[(rates.indexOf(speed)+1)%rates.length];controls();
  };
  $('waterJump').onclick=()=>active.jump();
  $('waterEvents').onclick=()=>active.sequence();
  $('waterProfile').onclick=profile;
  $('waterSeek').oninput=e=>seek(Number(e.target.value));
  $('waterSeek').onchange=e=>e.target.blur();
  $('waterExit').onclick=stop;
  for(const b of dock.querySelectorAll('button'))b.addEventListener('click',()=>b.blur());
  function key(k){
    if(k==='b'){menu();return true;}
    if(!active)return false;
    if(k==='i'&&active.whole)active.inspect();
    else if(k===' ')toggle();
    else if(k==='r')restart();
    else if(k==='t')$('waterSpeed').click();
    else if(k==='j'&&!active.whole)switchDoor();
    else if(k==='j'&&!$('waterOther').hidden)active.opposite();
    else if(k==='o')notify(active.whole?'Approach a door to open it. Water pressure can hold it open. Watertight doors follow the sequence.':'Use J for the test door.');
    else return false;
    return true;
  }
  // Nearby leaves follow the ordinary walking control. Record only
  // changes in opening, in eighths of a swing, on hydraulic ticks.
  function approachDoors(p){
    const {grid,sim,held,moves}=active;
    if(!sim.positions.size)return;
    const tick=Math.round(sim.seconds/grid.dt);
    const heading=view.camera.rotation.y+Math.PI/2;
    for(const [t,prior] of sim.positions){
      const near=p.d===grid.d&&Math.abs(p.z-t.z)<.72;
      const want=near?approach(t,p.x,p.y,heading):0;
      const angle=sim.swing(t,want);
      if(angle===prior)continue;
      held.set(t,angle);
      const j=grid.doors.indexOf(t);
      const last=moves.findLast(m=>m[0]===tick&&m[1]===j);
      if(last)last[2]=angle*8;else moves.push([tick,j,angle*8]);
    }
  }
  function advance(dt,p,time){
    if(!active)return;
    if(active.whole){
      active.advance(paused?0:dt*speed,p,time);
      if(!paused&&active.sim.seconds>=active.end){paused=true;controls();saveTime();}
      return;
    }
    const {sim,grid}=active;
    if(dt)approachDoors(p);
    if(!paused){
      remainder+=dt*speed;
      while(remainder>=grid.dt&&sim.seconds<horizon){
        sim.step();remainder-=grid.dt;
      }
      if(sim.seconds>=horizon){paused=true;run.textContent='Replay';}
    }
    const i=p.d===grid.d?grid.locate(p.x,p.y):0;
    $('waterTime').textContent=sim.seconds.toFixed(1)+' s';
    const level=active.surface.immersion(view.camera);
    const depth=level>0?Math.max(0,level-p.z):i?sim.depth[i]:null;
    $('waterDepth').textContent=depth==null?'Outside test':Math.round(depth*100)+' cm at feet';
    $('waterRate').textContent=Math.round(Math.abs(sim.rate)*1000)+(sim.rate<-.0005?' L/s out':' L/s in');
  }
  function permits(p,from){
    if(active?.whole)return active.permits(from,p);
    if(!active?.sim.closed)return true;
    const t=active.grid.control,x=p.x-t.cx,y=p.y-t.cy;
    return Math.abs(x*t.dx+y*t.dy)>t.width/2+.05||Math.abs(x*t.nx+y*t.ny)>.17;
  }
  return {start,stop,key,advance,permits,writeQuery,seek,toggle,
    setSpeed(rate){speed=rate;controls();},
    get paused(){return paused;},get speed(){return speed;},get seconds(){return active?.sim.seconds;},
    get whole(){return active?.whole;},get surface(){return active?.surface;},
    get mailView(){return active?.hasMail?watchPoint(active.grid,nav,'mail'):null;},
    snapshot(){if(active)return {key:active.key,seconds:active.sim.seconds,isolateAt:Number.isFinite(active.isolateAt)?active.isolateAt:undefined,changes:history.slice(),swings:active.moves?.map(m=>m.slice())};}};
}
