// Start the walk and connect navigation, voyage, machinery, reviews and rendering.
import {voyageTitle,$,el,modal,host,add,button,pressed,notify,frame,stage,yawName} from './walkUi.js';
import {flights} from './flights.js';
import {windingPath} from './crewWindings.js';
import {walkEdge} from './reach.js';
import {loadNetwork,tours,itinerary} from './journey.js';
import {ladderView} from './rigging.js';
import {compileWalk,roomAt} from './assembly.js';
import {levels} from '../ship/envelope.js';
import {eyeHeight} from './navigation.js';
import {destinations,floorTitle,climbTitle} from './places.js';
import {createScene} from './scene.js';
import {directory,describeRoom,highlights} from './directory.js';
import {inventory,shipLog} from './shipLog.js';
import {openPlan} from './plan.js';
import {nearby} from './locator.js';
import {nearbyLift} from './lifts.js';
import {walkInput} from './walkInput.js';
import {mountVoyage} from './voyage.js';
import {departure,morning,openingView} from './voyageTime.js';
import {watch,actionName} from './watch.js';
import {reviewPins} from './pins.js';
import {flooding} from './floodWalk.js';
import {engineSound} from '../engines/sound.js';
import {inspectPlant} from '../engines/identify.js';
import {stations as inspections} from '../engines/stations.js';
import {serviceOrders} from '../ship/engineMotion.js';
import {initWasmAccel,wasmActive} from './wasmAccel.js';

let release,input;
function open(eyebrow,title,wide=false){
  input.release();
  release?.();release=null;
  $('eyebrow').textContent=eyebrow;$('title').textContent=title;
  modal.classList.toggle('wide',wide);host.replaceChildren();
  if(!modal.open)modal.showModal();
  input.refresh();modal.scrollTop=0;
}
modal.onclose=()=>{release?.();release=null;};

async function boot(){
  const params=new URLSearchParams(location.search);
  // Keep film, review pins, engineering studies and existing bookmarks direct.
  const player=!['pin','mode','at','place','station','transfer','lift','flood','watch','view','tour','log','inspect','rpm','inspector','light','perf','morning'].some(k=>params.has(k));
  let voyage;
  if(player)voyageTitle();
  const bootStart=performance.now();
  const [spec]=await Promise.all([
    fetch('./data/evidence/reconcile-spec.json').then(r=>r.json()),
    initWasmAccel()
  ]);
  const tCompile0=performance.now();
  const {model,nav,panels}=await compileWalk(spec,stage);
  const compileMs=Math.round(performance.now()-tCompile0);
  const list=destinations(model,nav);
  const byId=id=>list.find(t=>t.id===id);
  await stage(60,'Building the hull, decks and stairs…');
  const view=createScene(el,model,panels,nav);
  await stage(88,'Lighting the ship…');
  view.people.enabled=player||params.get('people')!=='0';
  const machinery=view.propulsion.clock;
  const plant=model.houses.tankTop.drive,space=plant.room,soundPlant=engineSound(machinery,plant);
  if(params.has('rpm')){
    const speeds=params.get('rpm').split(',').map(Number);
    machinery.order(speeds[0],1);machinery.order(speeds[1]??speeds[0],-1);
    for(const w of machinery.wings){w.rpm=w.order;w.gear=Math.sign(w.order);}
    machinery.draft=machinery.wings.reduce((a,w)=>a+Math.min(1,Math.abs(w.rpm/75)**3),0)/2;
    machinery.way=machinery.wings.reduce((a,w)=>a+w.rpm,0)*11.3/150;
    machinery.cutIn=machinery.wings.every(w=>w.rpm>=50);
    machinery.change=+machinery.cutIn;
    machinery.centre.rpm=machinery.cutIn?machinery.wings.reduce((v,w)=>v+w.rpm*1.1,0):0;
  }
  let locator=params.has('locator')?params.get('locator')!=='0':player;
  const drawNearby=nearby(model,panels,$('nearby'),$('shipDial'));
  $('localChart').onclick=()=>$('map').click();
  $('local').onclick=()=>{
    locator=!locator;
    pressed($('local'),locator);
    if(!player){
      const url=new URL(location.href);
      url.searchParams.set('locator',locator?'1':'0');history.replaceState(null,'',url);
    }
  };
  const vantage=$('vantage');
  if([...vantage.options].some(o=>o.value===params.get('view')))vantage.value=params.get('view');
  vantage.onchange=()=>{change('outside');vantage.blur();};
  let stop=byId(params.get('place'))??byId('boat'),p=stop.p,heading=stop.heading,pitch=stop.pitch;
  let climb=null,ride=null;
  let mode,eye=p.z+eyeHeight,prev=0,keys=new Set(),lastInfo=0,clean=false;
  const modes=['outside','dock','slice','walk'];
  for(const d of levels.slice().reverse())$('deck').add(new Option(floorTitle(d),d));
  $('deck').add(new Option('Crow’s nest','lookout'));
  const spiralStops=list.filter(t=>t.winder);
  const fidleyStops=list.filter(t=>t.fidley);
  const nearFidley=()=>fidleyStops.find(q=>p.d===q.d&&Math.abs(p.z-q.p.z)<.14&&Math.hypot(p.x-q.p.x,Math.max(0,p.y-q.p.y,(q.down?0:-.942)+q.p.y-p.y))<.541);
  const nearSpiral=()=>spiralStops.find(q=>p.d===q.d&&Math.abs(p.z-q.p.z)<.22&&Math.hypot(p.x-q.p.x,p.y-q.p.y)<.79);
  function position(){
    $('periodAction').hidden=true;
    const ready=mode==='walk'&&!guide&&!climb&&!ride&&nearbyLift(model.lifts,p);
    $('lift').disabled=!!ride;
    $('lift').textContent=ride?'In transit':ready?'V · Ride lift':'Lifts';
    if(ride){
      $('overline').textContent=ride.bank.label+' lift';
      $('where').textContent=floorTitle(ride.at.d)+' → '+floorTitle(ride.to.d);
      $('position').textContent='Esc to return to the starting landing';
      $('room').hidden=true;
      return;
    }
    pressed($('lift'),!!ready);
    const aboard=mode!=='outside'&&mode!=='dock',info=p.kind==='floor'?null:flights(model).find(c=>c.name===p.id&&c.from===p.from&&c.to===p.to);
    const nest=p.id==='lookout',fidley=nearFidley();
    const entrance=byId('ladder').p,spiral=nearSpiral();
    $('ladder').hidden=mode!=='walk'||!!guide||!!climb||!(fidley||spiral||nest||p.d==='C'&&Math.hypot(p.x-entrance.x,p.y-entrance.y)<.57);
    $('ladder').textContent=fidley?'L · Trial to '+floorTitle(fidley.to):spiral?'L · Choose landing':nest?'L · Down to C':'L · Climb to lookout';
    $('overline').textContent=nest&&mode==='walk'?'Foremast   /   '+p.z.toFixed(1)+' m above keel':!aboard?'White Star Line  /  1912':info?floorTitle(info.from)+' → '+floorTitle(info.to):floorTitle(p.d);
    const room=mode==='walk'&&p.kind==='floor'?roomAt(model,p.d,p.x,p.y):null;
    if(room?.period&&!guide&&!ride&&!climb&&!clean){
      $('periodAction').hidden=false;
      $('periodAction').textContent='E  ·  '+actionName(room);
    }
    $('room').hidden=!room;
    $('where').textContent=!aboard?'RMS Titanic':info?climbTitle(info,model):room?.name??stop?.name??(mode==='slice'?'Deck section':'On board');
    if(mode==='walk'&&$('where').textContent===$('overline').textContent)$('overline').textContent='Free walk';
    if(guide?.assist){
      const t=guide.trip.look(guide.time);
      $('where').textContent=t.via?.name??'Climbing';
      $('overline').textContent=t.z.toFixed(1)+' m above keel';
    }
    const bay=model.net.cells.find(c=>c.d===p.d&&c.x[0]<=p.x&&p.x<=c.x[1]);
    $('position').textContent=aboard?[bay?.bay,p.x.toFixed(1)+' m from AP',mode==='walk'?yawName(heading):'Drag to orbit'].filter(Boolean).join('   ·   '):
      '269 m overall   ·   11 levels   ·   Working reconstruction';
    if(mode==='outside'&&vantage.value){
      $('where').textContent=vantage.selectedOptions[0].text;
      $('position').textContent=({load:'Board of Trade   ·   34 ft 7 in load draught   ·   Position inferred',
        bowname:'18 in letters   ·   Located by the 1912 departure photograph',
        docking:'Poop deck   ·   Raised steering platform and access stair',
        sternname:'18 in name   ·   12 in home port   ·   Spacing inferred'})[vantage.value]??'RMS Titanic   ·   Drag to orbit';
    }
    if(mode==='dock'){
      $('where').textContent='Three screws';
      $('overline').textContent='Stern   /   Water hidden';
      $('position').textContent='17 ft centre   ·   23 ft 6 in wings   ·   Blade shapes inferred';
    }
    $('map').hidden=mode==='dock'||nest&&mode==='walk';
    $('deck').value=nest&&mode==='walk'?'lookout':p.d;
    $('down').disabled=p.d===levels[0];$('up').disabled=p.d===levels.at(-1);
  }
  function sync(){
    if(player)return;
    const url=new URL(location.href);
    url.search='';
    if(mode==='outside')url.searchParams.set(vantage.value?'view':'mode',vantage.value||'outside');
    if(mode==='dock')url.searchParams.set('mode','dock');
    else if(mode!=='outside'){
      url.searchParams.set('mode',mode);
      const atStop=stop&&(mode!=='walk'||p.id==='lookout'||p===stop.p&&heading===stop.heading&&pitch===stop.pitch);
      if(atStop)url.searchParams.set('place',stop.id);
      else{
        url.searchParams.set('deck',p.d);
        url.searchParams.set('at',[p.x,p.y,heading,pitch].map(v=>v.toFixed(3)).join(','));
        if(p.kind==='step'&&p.d==='tankTop')url.searchParams.set('z',p.z.toFixed(4));
      }
    }
    if(view.state.time)url.searchParams.set('light',String(view.state.time));
    if(!view.people.enabled)url.searchParams.set('people','0');
    if(machinery.wings.some(w=>w.order))url.searchParams.set('rpm',machinery.wings.map(w=>w.order).join(','));
    flood.writeQuery(url);
    if(locator!=null)url.searchParams.set('locator',locator?'1':'0');
    history.replaceState(null,'',url);
  }
  const walkHelp='WASD move  ·  Mouse look  ·  E inspect machinery  ·  F flag spot  ·  Shift+F pins  ·  Right-click for controls  ·  Esc for menu';
  function change(next){
    if(!flood.whole)flood.stop();
    if(ride){view.lifts.move(ride.car,ride.at.z);ride=null;}
    stopTour(false);
    if(modal.open)modal.close();
    climb=null;mode=next;keys.clear();
    clean=false;document.body.classList.remove('clean');
    input.setWalk(mode==='walk');
    if(mode==='slice'&&p.id==='lookout'){stop=byId('ladder');p=stop.p;}
    $('help').textContent=mode==='walk'?walkHelp:
      'Drag to orbit  ·  Right drag to pan  ·  Scroll to zoom  ·  Q / A change deck  ·  H hide controls';
    if(mode==='dock')$('help').textContent='Drag to orbit  ·  Right drag to pan  ·  Scroll to zoom  ·  ? for sources';
    $('detail').hidden=!view.state.enhanced||mode==='outside';
    $('local').hidden=mode!=='walk';
    $('levelSelect').hidden=mode==='outside'||mode==='dock';
    for(const id of modes)pressed($(id),id===mode);
    for(const b of $('stops').children)pressed(b,stop?.id===b.dataset.id&&mode!=='outside');
    vantage.hidden=mode!=='outside';
    view.setMode(mode,p.d,p,vantage.value);eye=p.z+eyeHeight;
    if(mode==='walk')view.look(p,heading,pitch);
    voyage?.sync(mode==='walk'?'walk':'orbit');
    position();sync();
  }
  function visit(t,kind='walk'){
    if(!t)return;
    stop=t;p=t.p;heading=t.heading;pitch=t.pitch;
    change(kind);
  }
  const stations=[
    ['Starting platform',space.aft+.708,.723,space.start,.409,-.065],
    ['Crank floor',space.L+1.035,-.33,space.bottom,.49,.273],
    ['Guide gallery',space.banks[0].stations[1].x+2.266,1.902,space.mid,2.173,.061],
    ['Upper gallery',space.fwd-.102,-.763,space.upper,3.333,.046],
    ['Feed pumps',space.aft+1.032,10.613,null,1.024,-.05],
    ['Refrigeration',plant.chill[0].x-.853,plant.chill[0].lo-.781,null,1.106,-.306],
    ['Auxiliary condenser',plant.pumps.find(q=>q.key==='auxCondenser').x-.981,-10.17,null,-1.055,-.196],
    ['Turbine casing',plant.turbine.body.b+.917,3.282,null,-2.627,.51],
    ['Air pumps',plant.turbine.body.b-.928,3.304,null,2.732,-.079],
    ['Thrust bearings',plant.thrust[0].x+1.84,2.58,null,2.225,.263],
    ['Turning engine',space.L+.371,2.035,null,1.434,.094]
  ];
  function station(i){
    const [name,x,y,z,yaw,tilt]=stations[i]??stations[0];
    const point=nav.supports(x,y,'tankTop').find(q=>(z==null||Math.abs(q.z-z)<.02)&&!nav.reason(q));
    if(!point)return notify(name+' is blocked.');
    stopTour(false);stop=null;p=point;heading=yaw;pitch=tilt;change('walk');
  }
  function studyLink(label,part){
    const link=add('a',label),url=new URL('./engines.html',location.href);
    url.searchParams.set('transfer','1');
    if(part){
      url.searchParams.set('view',part.view);url.searchParams.set('part',part.id);
      if(part.cyl!=null)url.searchParams.set('cyl',part.cyl);
      if(part.side<0)url.searchParams.set('side','starboard');
    }
    link.href=url.href;link.style.color='#91e4d1';
    link.onclick=()=>{
      sessionStorage.setItem('plant-transfer',machinery.record());
      if(mode==='walk'&&p.d==='tankTop'&&!flood.surface){
        const spot=new URL('./walk.html',location.href);
        spot.search=new URLSearchParams({mode:'walk',deck:p.d,at:[p.x,p.y,heading,pitch].join(','),z:p.z,
          light:view.state.time,transfer:1});
        sessionStorage.setItem('plant-position',spot.search);
      }else sessionStorage.removeItem('plant-position');
    };
  }
  function inspectMachinery(){
    const part=inspectPlant(view.propulsion.assembly,plant,view.camera);
    if(!part)return notify('Centre a machine or pipe in your view and press E.');
    const f=inspections(model.houses.tankTop,part.side,part.cyl)[part.view].find(t=>t.id===part.id);
    if(!f)return;
    open(part.caption||'Machinery  /  '+part.distance.toFixed(1)+' m',f.title);
    add('p',f.description);
    for(const [t,value] of f.facts)add('p',t+'   ·   '+value);
    studyLink('Inspect in 3D with the drawings ↗',part);
    const commands=add('div','');commands.className='mapbar';
    button('Engine orders',()=>$('engines').click(),commands);
    button('Return',()=>modal.close(),commands);
  }
  $('engines').onclick=()=>{
    if(ride||climb)return;
    open('Propulsion   /   R','Engine orders');
    if(flood.whole)add('p','The screws are stopped during this flooding trial. End the trial to give engine orders.');
    const live=add('p','');
    const row=()=>{const el=add('div','');el.className='mapbar';return el;};
    const orders=row();
    const speeds=serviceOrders.map(([label,v])=>button(label,()=>{machinery.order(v);machinery.paused=false;sync();},orders));
    const sliders=machinery.wings.map(w=>{
      const name=w.s>0?'Port':'Starboard';
      const label=add('label',name);
      const el=add('input','',label);el.type='range';el.min=-75;el.max=83;el.value=w.order;
      el.oninput=()=>{machinery.order(Number(el.value),w.s);machinery.paused=false;};
      el.onchange=sync;return el;
    });
    const edit=row(),pause=button('Pause',()=>machinery.paused=!machinery.paused,edit);
    const jog=button('Turn 5°',()=>machinery.jog(5),edit);
    if(flood.whole)for(const el of [...speeds,...sliders,jog])el.disabled=true;
    const slow=button('Slow motion',()=>machinery.rate=machinery.rate===1?.15:1,edit);
    const audio=button('Machinery sound',async()=>pressed(audio,await soundPlant.toggle()),edit);
    pressed(audio,soundPlant.enabled);
    const firing=row();
    button('Firing aisle',()=>visit(byId('boiler-room-6')),firing);
    const showFunnels=()=>{vantage.value='funnels';change('outside');};
    button('Funnels',showFunnels,firing);
    button('Whistles',()=>{machinery.whistle=machinery.elapsed;machinery.paused=false;showFunnels();},firing);
    button('Release steam',()=>{machinery.vent=12;machinery.paused=false;showFunnels();},firing);
    add('p','Banked fires keep steam up at Stop. A sharp drop in demand can lift the safety valves. Release steam shows a 12-second trial at the escape pipes. Enable machinery sound to hear the two forward whistles.');
    add('h3','Visit the machinery');
    const places=row();
    stations.forEach(([label],i)=>button(label,()=>station(i),places));
    button('Turbine',()=>{stopTour(false);visit(byId('turbine-engine-room'));},places);
    button('Propellers',()=>{stopTour(false);change('dock');},places);
    studyLink('Open the engine study ↗');
    add('p','Face a machine or pipe and press E to identify it and open its study.');
    add('p','While walking, use [ and ] to step both engine orders down or up. The centre shaft runs on exhaust steam from half ahead. Engine orders are independent of flooding and ship motion.');
    function refresh(){
      live.textContent=['Port','Starboard','Centre'].map((s,i)=>s+' '+(machinery.wings[i]??machinery.centre).rpm.toFixed(1)+' rpm').join('   ·   ');
      sliders.forEach((el,i)=>{
        const v=machinery.wings[i].order;
        el.value=v;el.parentNode.firstChild.textContent=(i?'Starboard':'Port')+
          (machinery.wings[i].tripped?' governor tripped · coasting to stop':' order   '+v+' rpm');
      });
      speeds.forEach((el,i)=>pressed(el,machinery.wings.every(w=>w.order===serviceOrders[i][1])));
      pause.textContent=machinery.paused?'Run':'Pause';pressed(slow,machinery.rate!==1);
    }
    refresh();const timer=setInterval(refresh,120);release=()=>clearInterval(timer);
  };
  function jump(d,x,y,limit=.82,kind='walk'){
    const target=nav.nearest(d,x,y,limit);
    if(!target)return false;
    stop=null;p=target;change(kind);return true;
  }
  function liftLobby(bank,q,away=false){
    stop=null;p=q.p;heading=(bank.sign===1)!==away?Math.PI:0;pitch=-.075;
    if(away&&bank.id==='first')heading=p.y>0?Math.PI/2:-Math.PI/2;
    change('walk');
  }
  $('lift').onclick=()=>{
    if(ride||climb)return;
    const near=mode==='walk'&&!guide&&nearbyLift(model.lifts,p);
    open('Passenger elevators',near?near.bank.label+' · '+floorTitle(p.d):'Visit a lift lobby');
    function selectBank(){
      host.replaceChildren();$('title').textContent='Visit a lift lobby';
      for(const bank of model.lifts){
        add('h3',bank.label+(bank.n===3?' · Forward Grand Staircase':' · Second-class staircase'));
        const row=add('div','');row.className='mapbar';
        const car=bank.cars[Math.floor(bank.n/2)];
        for(const q of car.landings.slice().reverse())
          button(floorTitle(q.d),()=>liftLobby(bank,q),row);
      }
      add('p','Select a lobby, then press V at the gate to ride. The three first-class cars stop at A. The second-class car continues to the Boat deck.');
    }
    if(!near){selectBank();return;}
    const {bank,car,at}=near;
    add('p','Choose a destination. The gates open automatically. Press Escape during the ride to return to this landing.');
    const row=add('div','');row.className='mapbar';
    for(const q of car.landings.slice().reverse()){
      const b=button(floorTitle(q.d)+(q.trial?' *':''),()=>{
        modal.close();keys.clear();
        if(matchMedia('(prefers-reduced-motion: reduce)').matches){
          view.lifts.move(car,q.z);liftLobby(bank,q,true);return;
        }
        ride={bank,car,at,to:q,start:performance.now(),duration:1.6+Math.abs(at.z-q.z)*.35};
        input.play(false);
        view.lifts.move(car,at.z);position();
        notify('Going '+(q.z>at.z?'up':'down')+' to '+floorTitle(q.d));
      },row);
      b.disabled=q===at;pressed(b,q===at);
    }
    if(bank.n===1)add('p','* Intermediate calls are provisional. The inquiry gives the two endpoints. The 1911 description counts six stops on seven levels.');
    button('Other lift lobbies',selectBank,add('div',''));
  };
  function rideFrame(t){
    const {bank,car,at,to,start,duration}=ride;
    const time=(t-start)/1000,sign=bank.sign;
    const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
    const u=ease((time-3.75)/duration),leave=time-3.75-duration;
    const z=at.z+(to.z-at.z)*u;
    const opening=ease(time/.82)-ease((time-2.86)/.83)+ease(leave/.84)-ease((leave-2.32)/.84);
    view.lifts.move(car,z,time<3.75?at:to,opening);
    const inside=bank.front-sign*1.21;
    const enter=ease((time-.82)/1.55),exit=ease((leave-.82)/1.5);
    const x=p.x+(inside-p.x)*enter+(to.p.x-inside)*exit;
    const y=p.y+(car.y-p.y)*ease(time/.78)+(to.p.y-car.y)*exit;
    const inward=sign>0?Math.PI:0;
    const delta=Math.atan2(Math.sin(inward-heading),Math.cos(inward-heading));
    const turn=bank.id==='first'?(to.p.y>0?1:-1)*Math.PI/2:0;
    const angle=heading+delta*ease(time/.78)+Math.PI*ease((time-2.04)/1.52)+turn*ease((leave-2.14)/1.06);
    view.look({x,y,d:u<.5?at.d:to.d},angle,pitch+(-.075-pitch)*ease(time/.78),z+eyeHeight+.03);
    if(leave>=3.2){ride=null;view.lifts.move(car,to.z);liftLobby(bank,to,true);}
  }
  function deck(d){
    if(!d)return;
    if(d==='lookout'){visit(byId(d));return;}
    if(!jump(d,p.x,p.y,3,mode==='walk'?'walk':'slice')){
      const place=byId('level-'+d);
      if(place)visit(place,'slice');
      notify('No deck at that position. Showing '+floorTitle(d)+' in section.');
    }
  }
  $('deck').onchange=()=>{deck($('deck').value);$('deck').blur();};
  $('down').onclick=()=>p.id==='lookout'?visit(byId('ladder')):deck(levels[levels.indexOf(p.d)-1]);
  $('up').onclick=()=>deck(levels[levels.indexOf(p.d)+1]);
  $('ladder').onclick=()=>{
    if(climb||mode!=='walk'||$('ladder').hidden)return;
    const fidley=nearFidley();
    if(fidley){
      const target=byId(fidley.fidley.id+(fidley.down?'':'-boat'));
      if(matchMedia('(prefers-reduced-motion: reduce)').matches){visit(target);return;}
      if(Math.hypot(p.x-fidley.p.x,p.y-fidley.p.y)>.002){
        if(!walkEdge(nav,p,fidley.p)){notify('Stand by the centre of the opening');return;}
      }
      journey(null,target,fidley);return;
    }
    const spiral=nearSpiral();
    if(spiral){
      if(!walkEdge(nav,p,spiral.p)){notify('Stand by the opening');return;}
      const r=spiral.winder;
      open('Firemen’s spiral   /   '+(r.s>0?'Port':'Starboard'),'Choose a landing');
      add('p','You are on '+floorTitle(p.d)+'. The stair is documented. The exits on E, F and G are inferred from the accommodation and ladderway evidence.');
      const row=add('div','');row.className='mapbar';
      for(const t of spiralStops.filter(q=>q.winder===r).sort((a,b)=>b.p.z-a.p.z)){
        if(t===spiral)continue;
        const reverse=t.p.z<p.z;
        const label=t.d==='tankTop'?'Firemen’s passage':floorTitle(t.d);
        button((reverse?'↓ ':'↑ ')+label,()=>{
          if(matchMedia('(prefers-reduced-motion: reduce)').matches){visit(t);return;}
          const path=reverse?windingPath(r,t.d,spiral.d):windingPath(r,spiral.d,t.d);
          journey(null,t,{p:spiral.p,via:{kind:'spiral',name:'Firemen’s spiral',route:{id:r.id,path},reverse}});
        },row);
      }
      return;
    }
    const down=p.id==='lookout';
    const target=byId(down?'ladder':'lookout');
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){visit(target);return;}
    climb={down,target,start:performance.now()};
    input.release();input.play(false);
    keys.clear();$('ladder').hidden=true;
    $('where').textContent=down?'Descending to C deck':'Climbing to the lookout';
    $('help').textContent='Inside the foremast   ·   L to skip the climb';
  };
  $('reset').onclick=()=>stop?visit(stop,mode):change(mode);
  for(const id of modes)$(id).onclick=()=>{
    if(id==='walk'&&mode==='walk'){input.play();return;}
    change(id);
    if(id==='walk')input.play();
  };
  $('detail').onclick=()=>pressed($('detail'),view.quality());
  $('sun').onclick=()=>{$('sun').textContent=view.lighting(view.state.time+1);sync();};
  $('full').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
    catch{notify('Use H to hide the controls.');}
  };
  let guide,loadingRoutes,planRequest=0,rate=1;
  function stopTour(reset=true){
    ++planRequest;
    if(!guide)return;
    guide=null;$('tourbar').hidden=true;input.refresh();
    $('help').textContent=walkHelp;
    if(reset){
      stop=null;
      if(p.id==='lookout')stop=byId('lookout');
      if(p.kind!=='floor'&&p.kind!=='landing')notify('Walking controls active');
      position();sync();
    }
  }
  function pauseTour(paused){
    if(!guide)return;
    guide.paused=paused;$('pause').textContent=paused?'Resume tour':'Pause tour';
  }
  $('pause').onclick=()=>{if(guide)pauseTour(!guide.paused);};
  $('leave').onclick=()=>stopTour();
  $('pace').onclick=()=>{
    rate=rate===1?2:rate===2?4:rate===4?.5:1;$('pace').textContent=rate+'×';
  };
  $('tours').onclick=()=>{
    open('Continuous walks   /   1912 reconstruction','Walk through Titanic');
    add('p','Choose a starting scene. The camera follows the floors and stairs. Press Space to pause, M to see the path or WASD to take over.');
    const g=add('div','');g.className='grid tourmenu';
    for(const item of tours){
      const [id,title,text,start]=item;
      const b=button('',()=>journey(item),g);
      b.dataset.tour=id;
      add('small',floorTitle(byId(start).d)+'   /   '+(item.length-3)+' stops',b);
      b.append(document.createTextNode(title));
      add('span',text,b);
    }
  };
  async function journey(item,target,direct){
    const from=item?byId(item[3]).p:p;
    const todo=item?item.slice(4).map(byId):[target];
    const request=++planRequest;
    open('On foot   /   '+floorTitle(from.d),item?.[1]??target.name);
    const progress=add('p','Checking passages and stair landings…');
    release=()=>{if(request===planRequest)planRequest++;};
    await frame();
    try{
      if(!direct)loadingRoutes??=loadNetwork(model,nav,list,d=>{
        if(progress.isConnected)progress.textContent='Rebuilding paths on '+floorTitle(d)+' for the current ship…';
      });
      const graph=await loadingRoutes;
      const legs=[];
      let start=from;
      for(const t of todo){
        if(request!==planRequest||!modal.open)return;
        progress.textContent='Checking the walk to '+t.name+'…';
        await frame();
        if(request!==planRequest||!modal.open)return;
        const route=direct?[{p:start},...((start===direct.p)?[]:[{p:direct.p}]),{p:t.p,via:direct.via??{kind:'fidley',
          route:direct.fidley,reverse:direct.down,name:'Fidley '+direct.fidley.room+' · trial'}}]:graph.search(start).path(t.p);
        if(!route){
          progress.textContent='No continuous route found to '+t.name+' from this position. A door, ladder or narrow passage may be missing. You can still inspect it directly.';
          const row=add('div','');row.className='mapbar';
          button('Go instantly',()=>visit(t),row);
          button('Choose another place',()=>$('destinations').click(),row);return;
        }
        legs.push({trip:itinerary(model,nav,route),target:t});start=t.p;
      }
      if(item)visit(byId(item[3]));else change('walk');
      stop=null;climb=null;
      guide={legs,item,index:0,time:item?-3.65:-1.1,...legs[0]};
      input.refresh();
      $('tourbar').hidden=false;
      pauseTour(matchMedia('(prefers-reduced-motion: reduce)').matches);
      describeLeg();position();
      if(item){
        const url=new URL(location.href);url.searchParams.set('tour',item[0]);history.replaceState(null,'',url);
      }
    }catch(error){
      if(request===planRequest)progress.textContent='Could not verify this walk. '+error.message;
      console.error(error);
    }
  }
  function describeLeg(){
    $('tourname').textContent='To '+(guide.target.fidley?floorTitle(guide.target.d):guide.target.name);
    $('tourstep').textContent=floorTitle(guide.target.d)+'   /   '+Math.round(guide.trip.metres)+' m';
    $('track').value=0;
    $('help').textContent='Space to pause  ·  WASD to take over  ·  N locator  ·  M route on plan  ·  Esc for menu';
  }
  function followTour(dt){
    const g=guide;
    if(!g.paused){
      g.time+=dt*rate;
      const {target,trip,index,time}=g;
      const f=trip.look(time),done=time>=trip.duration;
      if(flood.whole&&!flood.permits(f.p,p)){
        stopTour();notify('Route blocked by a shut watertight door.');
        view.look(p,heading,pitch,eye);return;
      }
      g.assist=f.via&&f.via.kind!=='stairs'&&!done;
      // A manual takeover on a special climb goes back to its entry.
      // Ordinary stair treads remain exactly under the user's feet.
      if(!g.assist)p=f.p;else p=trip.route[trip.route.findIndex(t=>t.via===f.via)-1].p;
      const blend=time< -1.1?0:1-Math.exp(-dt*rate*5);
      const turn=(done?target.heading:f.yaw)-heading;
      heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*blend;
      pitch+=((done?target.pitch:f.pitch)-pitch)*blend;
      eye+=(f.z+eyeHeight-eye)*(1-Math.exp(-dt*rate*14));
      if(time>trip.duration+2.3){
        if(index+1===g.legs.length){visit(target);return;}
        Object.assign(g,g.legs[++g.index],{time:-.22});
        describeLeg();
      }else{
        const marker=g.item?(index+1)+' / '+g.legs.length+'   ·   ':'';
        const label=done?'Arrived':f.via?.name??floorTitle(f.p.d);
        $('tourstep').textContent=marker+label+(done?'':'  ·  '+Math.ceil(f.left)+' m');
        $('tourname').textContent=(done?'':'To ')+(target.fidley?floorTitle(target.d):target.name);
        $('track').value=trip.metres?1-f.left/trip.metres:1;
      }
    }
    const a=g.trip.look(g.time);
    view.look({...a.p,x:a.x,y:a.y},heading,pitch,eye);
  }
  function locate(focus=null,source=''){
    const chart=voyage&&!voyage.inspecting&&!source?drawNearby.chart:null;
    if(chart)open('White Star Line   ·   R.M.S. Titanic','Deck plan',true);
    else open('Registered plans',focus?.name??'Choose a point on deck',true);
    const here=chart&&p.id==='lookout'?{...p,d:'B'}:p;
    release=openPlan({model,panels,p:here,heading,host,jump,focus:chart?null:focus,source,visit,list,chart,
      trail:guide?.trip.samples.filter(t=>t.at>=guide.time-.2).map(t=>t.p)});
  }
  $('room').onclick=()=>{
    const r=roomAt(model,p.d,p.x,p.y);
    if(!r)return;
    open(floorTitle(p.d)+'   /   '+r.status,r.name);
    const {leaves,unresolved}=model.houses[p.d].joinery;
    const here=t=>t.o.shared.includes(r.id);
    const doors=leaves.filter(here),conflicts=unresolved.filter(here);
    describeRoom({plan:model.houses[p.d],r,button,add,show:source=>locate(r,source)});
    if(r.period)button(actionName(r),()=>$('periodAction').click());
    if(doors.length||conflicts.length){
      add('h3','Doors');
      if(doors.length)add('p',doors.length+' proposed swing'+(doors.length===1?'':'s')+' with clearance. Hinge positions and finishes are inferred. Press O to hide the leaves while walking.');
      for(const t of conflicts)add('p','Open frame on the '+t.o.side+' side. The tested swings meet '+[...new Set(t.hits)].join(' or ')+'.');
    }
  };
  $('map').onclick=()=>locate(mode==='walk'&&p.kind==='floor'?roomAt(model,p.d,p.x,p.y):null);
  for(const t of highlights.map(byId).filter(Boolean)){
    const b=button(t.name,()=>visit(t),$('stops'));
    b.dataset.id=t.id;
  }
  $('destinations').onclick=()=>{
    open('Ship directory','All places');
    directory({list,visit,add,button,onFoot:t=>journey(null,t),from:stop?.name??floorTitle(p.d)});
  };
  let inventoryData;
  $('log').onclick=async()=>{
    open('Working assembly   /   '+model.receipt.revision,'Ship log',true);
    const url=new URL(location.href);
    url.searchParams.set('log','1');history.replaceState(null,'',url);
    release=()=>{
      const back=new URL(location.href);
      back.searchParams.delete('log');history.replaceState(null,'',back);
    };
    const wait=add('p','Checking fitted spaces and routes…');
    await frame();
    try{
      loadingRoutes??=loadNetwork(model,nav,list,d=>{wait.textContent='Checking '+floorTitle(d)+'…';});
      const graph=await loadingRoutes;
      if(!wait.isConnected||!modal.open)return;
      inventoryData??=inventory(model,list,graph);
      wait.remove();
      shipLog({data:inventoryData,model,add,button,visit,locate,initial:p.d});
    }catch(e){add('p','Unable to read the assembly. '+e.message);console.error(e);}
  };
  $('guide').onclick=()=>{
    open('Working assembly · '+model.receipt.revision,'Exploring Titanic');
    add('p','Click the ship once to look around with the mouse. W and S move forward and back. A and D sidestep. Hold Shift to hurry. Controls fade after five seconds of walking. Right-click to show them again. Escape or another right-click opens the menu. Choose Resume to keep walking. If mouse capture is unavailable, drag to turn. N toggles the locator and V opens passenger lifts.');
    add('p','Tours follow continuous routes. All places offers instant visits or Walk there from your current position. Space pauses, M traces the current leg, and movement keys return control. Stopping during a ladder or winding stair returns to the entry. Routes can use inferred doors and crew spaces. They show geometric access, without historic access restrictions.');
    add('p','Doors open as you approach. O switches between swinging leaves and open frames. Zoom in on the model plan to see inferred hinge directions. An amber threshold marks a swing blocked by the current layout. Cabin numbers come from the room records.');
    add('p','Press F to freeze the view, click the detail to flag, then write a note. Shift+F opens saved pins. Select one to revisit it, copy a link or resolve it.');
    add('p','K opens the ship log with coverage, sources and unresolved items. P searches all places. I opens the room evidence. M opens the ship plan. Click a clear spot to go there. Page Up and Page Down switch decks. Q and A also switch decks while orbiting. Changing decks this way is a jump, independent of a walking connection.');
    add('p','Choose Foremast ladder on C, then press L to climb inside the mast. Press L at the lookout to return. The two profile drawings put the cage floor at about 35.6 m above the keel. The inquiry gives about 95 feet above water, roughly 3–4 m higher depending on draught.');
    add('p','At either firemen’s spiral press L to choose D, E, F, G or the passage below the holds. Six turns, 94 treads and trial landings follow the approved axes. The marked steps by L also support a trial from the starboard engineers’ alley on F up to E.');
    add('p','Search for Fidley to climb six trial escape ladders from E deck to Boat. L starts the climb at a marked opening. The E doors follow the 1911 plan. Upper exits and most ladder positions are inferred. The lower paths into the stokeholds remain unresolved.');
    add('h3','Stern and propulsion');
    add('p','The 1911 text illustrates Olympic’s four-bladed centre screw. The completed Titanic records support three blades on all three propellers. The hub heights allow clearance in the reconstructed hull. Section shape and finish remain interpretations.');
    const source=add('a','Chirnside · propeller evidence',add('p',''));
    source.href='https://markchirnside.co.uk/titanic-the-three-blade-centre-propeller-dossier/';source.target='_blank';source.rel='noopener';
    add('h3','What you are seeing');
    add('p','The approved deck envelope and accepted working stair trial share the same coordinates here. The fittings, finishes and lighting are interpretations. Missing walls can suggest routes that did not exist. A standing bulkhead stays solid until an opening is modeled.');
    add('p','The plan shows '+model.ports.filter(t=>!t.mirrored).length+' starboard openings in gold and a proposed port repeat in grey. The 1911 elevation predates completion. On C, the 1912 departure photograph revises the forward, first-class and second-class groups. Diameters, frame assignments and symmetry remain provisional. Some F marks differ in height by up to 39 cm.');
    const links=import.meta.env.PROD
      ? [['Source, instructions and local editors','https://github.com/illusion-pasture-program/titanic-reconstruction']]
      : [['Review the stairs','/access.html'],['Structural atlas','/bays.html?access=1'],['Master drawings','/alignment.html'],['Reconstruction','/index.html']];
    for(const [label,url] of links){
      const a=add('a',label,add('p',''));a.href=url;a.target='_blank';a.rel='noopener';
    }
  };
  function rotate(dx,dy){
    heading-=dx*.0033;pitch=Math.min(1.52,Math.max(-1.52,pitch-dy*.0033));
  }
  input=walkInput({
    canvas:el,controls:$('controls'),modal,resume:$('resume'),enter:$('enterWalk'),touchMenu:$('touchMenu'),
    reset:()=>keys.clear(),turn:rotate,automatic:()=>!!(ride||climb||guide),
    onPause:()=>{
      position();
      if(voyage&&!voyage.inspecting){
        queueMicrotask(()=>{input.play(false);voyage.reveal();});
      }
      if(!guide&&!climb&&!ride)sync();
    }
  });
  const flood=flooding({model,panels,nav,view,open,add,button,notify,sync,
    room:()=>mode==='walk'?roomAt(model,p.d,p.x,p.y):null,
    profile:()=>{vantage.value='profile';change('outside');},
    vantage:id=>{vantage.value=id;change('outside');},
    go:t=>{stop=null;p=t.p;heading=t.heading;pitch=t.pitch;change('walk');}
  });
  const pins=reviewPins({view,open,add,button,input,notify,
    snapshot(){
      position();
      const point=v=>[v.x,-v.z,v.y];
      return {
        place:((mode==='walk'||mode==='slice'?floorTitle(p.d)+' · ':'')+$('where').textContent).slice(0,300),
        view:{mode,deck:p.d,feet:[p.x,p.y,p.z],eye:point(view.camera.position),
          target:point(view.controls.target),heading,pitch,light:view.state.time,vantage:vantage.value,flood:flood.snapshot(),
          morningElapsed:view.state.morningWalk?flood.surface?.idleSeconds:undefined}
      };
    },
    restore(v){
      flood.stop();
      const [x,y,z]=v.feet;
      stop=null;
      p=nav.next({x,y,z},x,y)??nav.nearest(v.deck,x,y)??byId('boat').p;
      heading=v.heading;pitch=v.pitch;vantage.value=v.vantage??'';
      // Existing daylight walk pins store the intact simulation time.
      $('sun').textContent=view.lighting(v.light,v.light===0&&v.flood?.key==='ship'&&
        (Math.abs(v.flood.seconds-departure)<.002||v.flood.seconds<0&&Number.isFinite(v.morningElapsed)));
      change(v.mode);
      const [a,b,c]=v.eye;
      if(mode==='walk'){
        eye=c;view.look({x:a,y:b,d:v.deck},heading,pitch,c);
      }else{
        // Saved review poses already include the trim at capture.
        view.detachFeature();
        const [i,j,k]=v.target;
        view.controls.enableDamping=false;
        view.controls.target.set(i,k,-j);view.camera.position.set(a,c,-b);
        view.controls.update();view.controls.enableDamping=true;
      }
      if(v.flood)flood.start(v.flood.key,{...v.flood,restore:true,morningElapsed:v.morningElapsed});
    }
  });
  const watchPanel=watch({modal,host,button,add,model,view,byId,
    open(...args){
      if(modal.classList.contains('watch'))release=null;
      open(...args);release=watchPanel.close;
    },
    move(t){
      stop=t;p=t.p;heading=t.heading;pitch=t.pitch;eye=p.z+eyeHeight;
      view.setMode('walk',p.d,p);position();sync();
    },
    restore(){if(mode==='walk')view.look(p,heading,pitch,eye);}
  });
  $('periodAction').onclick=()=>{
    const r=roomAt(model,p.d,p.x,p.y);
    if(mode==='walk'&&!ride&&!climb&&!guide&&r?.period)watchPanel.enter(r);
  };
  document.onkeydown=e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||modal.open||pins.active||voyage?.panel||voyage?.title||e.target.tagName==='SELECT')return;
    const k=e.key.toLowerCase();
    if(voyage&&!voyage.inspecting){
      if(voyage.free&&['w','s','a','d','e','q','shift'].includes(k)){keys.add(k);return;}
      if(k==='v'||k==='b'||k==='r'||k==='i'||k==='k'||k==='j')return;
    }
    if(k==='e'&&!e.repeat&&!$('periodAction').hidden){
      e.preventDefault();$('periodAction').click();return;
    }
    if(mode==='walk'&&!e.repeat&&(k==='['||k===']')){
      if(flood.whole){notify('End the flooding trial to give engine orders.');return;}
      const v=machinery.wings[0].order;
      const [name,rpm]=(k==='['?[...serviceOrders].reverse().find(q=>q[1]<v)??serviceOrders[0]
        :serviceOrders.find(q=>q[1]>v)??serviceOrders.at(-1));
      machinery.order(rpm);machinery.paused=false;notify(name+' · Both engines · '+rpm+' rpm');return;
    }
    if(k==='e'&&mode==='walk'&&!e.repeat&&!ride&&!climb&&p.d==='tankTop'&&p.x>model.houses.tankTop.div.M&&p.x<space.K){
      e.preventDefault();inspectMachinery();return;
    }
    if(k==='r'&&!e.repeat){
      e.preventDefault();
      if(e.shiftKey||!flood.key('r'))$('engines').click();
      return;
    }
    if(k==='f'){
      e.preventDefault();
      if(!e.repeat)$(e.shiftKey?'pinList':'flagSpot').click();
      return;
    }
    if(mode==='walk'&&(k==='escape'||k==='h')){
      e.preventDefault();
      if(!e.repeat){
        if(ride&&k==='escape'&&!input.paused)change('walk');
        else input.toggle();
      }
      return;
    }
    if(ride)return;
    if(!e.repeat&&!climb&&(!input.paused||k==='b')&&flood.key(k)){e.preventDefault();return;}
    if(k==='v'&&!e.repeat){$('lift').click();return;}
    if(e.repeat)return;
    if(guide&&!input.paused){
      if(k===' '){e.preventDefault();pauseTour(!guide.paused);return;}
      if(['w','a','s','d'].includes(k)||k.startsWith('arrow'))stopTour();
    }
    if(k==='h'||k==='escape'&&clean){clean=!clean;document.body.classList.toggle('clean',clean);return;}
    if(k==='o'&&mode==='walk'){
      notify(view.doors.toggle()?'Doors open as you approach':'Open frames only');return;
    }
    if(k==='l'){
      if(climb)visit(climb.target);
      else if(!$('ladder').hidden)$('ladder').click();
      else notify('Find a fidley, firemen’s spiral or foremast ladder in All places.');
      return;
    }
    if(k==='i'&&!$('room').hidden){$('room').click();return;}
    if(k==='m'&&!$('map').hidden){$('map').click();return;}
    if(k==='n'&&mode==='walk'){$('local').click();return;}
    if(k==='k'){$('log').click();return;}
    if(k==='p'){e.preventDefault();$('destinations').click();return;}
    if(k==='pageup'||k==='q'&&mode!=='walk'){e.preventDefault();$('up').click();return;}
    if(k==='pagedown'||k==='a'&&mode!=='walk'){e.preventDefault();$('down').click();return;}
    if(input.paused||climb)return;
    if(k.startsWith('arrow'))e.preventDefault();
    keys.add(k);
  };
  document.onkeyup=e=>{keys.delete(e.key.toLowerCase());};
  const held=(...names)=>Number(names.some(k=>keys.has(k)));
  function tick(t){
    const elapsed=t-prev,dt=Math.min(.1,elapsed/1000);prev=t;
    const beforeX=p.x,beforeY=p.y;
    if(input.paused||modal.open||pins.active||voyage?.panel||voyage?.title){
      keys.clear();
      if(ride)ride.start+=elapsed;
      if(climb)climb.start+=elapsed;
    }else if(voyage?.free){
      const step=dt*(held('shift')?17:5);
      const v=view.camera.position.clone().set(held('d')-held('a'),0,held('s')-held('w')).applyQuaternion(view.camera.quaternion);
      v.y+=held('e')-held('q');v.multiplyScalar(step);
      view.camera.position.add(v);view.controls.target.add(v);
    }else if(ride)rideFrame(t);
    else if(guide){
      followTour(dt);
      if(t-lastInfo>150){position();lastInfo=t;}
    }else if(climb){
      const j=Math.min(1,Math.max(0,(t-climb.start)/5800));
      const f=climb.down?1-j:j;
      const [x,y,z]=ladderView(model,f);
      const approach=Math.min(1,Math.min(f,1-f)*9);
      const yaw=.083+(Math.PI-.083)*Math.min(1,(1-f)*7.4);
      const tilt=approach*(climb.down?-.981:1.09)+(1-approach)*(f<.5?.165:-.461);
      view.look({x,y},yaw,tilt,z);
      if(j===1)visit(climb.target);
    }else if(mode==='walk'){
      const forward=held('w','arrowup')-held('s','arrowdown'),side=held('d')-held('a');
      heading+=dt*1.65*(held('arrowleft')-held('arrowright'));
      if(forward||side){
        const speed=(held('shift')?3.3:1.55)*dt/Math.hypot(forward,side);
        const co=Math.cos(heading),si=Math.sin(heading);
        const next=nav.move(p,(co*forward+si*side)*speed,(si*forward-co*side)*speed);
        if(flood.permits(next,p))p=next;
        else notify(flood.whole?'Watertight door shut · B for flooding sequence':'Press J to open the door.');
        if(stop&&Math.hypot(p.x-stop.p.x,p.y-stop.p.y)>4)stop=null;
      }
      eye+=(p.z+eyeHeight-eye)*(1-Math.exp(-dt*15));
      view.look(p,heading,pitch,eye);
      if(t-lastInfo>150){position();lastInfo=t;}
    }
    if(!ride&&!climb&&(p.x!==beforeX||p.y!==beforeY))input.movement(Math.min(.5,elapsed/1000));
    const show=mode==='walk'&&!ride&&!input.paused&&!!locator;
    if($('localChart').hidden===show){
      $('localChart').hidden=!show;
    }
    if(show&&!clean&&(player||!input.hidden)&&!modal.open&&!voyage?.panel){
      const at=guide?.assist?guide.trip.look(guide.time).p:p;
      const seconds=view.state.morningWalk?morning:flood.seconds??0;
      drawNearby(t,at.id==='lookout'?{...at,d:'lookout'}:at,heading,seconds,guide);
    }
    const suspended=input.paused||modal.open||pins.active||document.hidden||voyage?.panel;
    if(voyage&&flood.surface){
      const idle=voyage.exploring||voyage.title;
      flood.surface.idleSeconds=idle?(flood.surface.idleSeconds??0)+(suspended?0:dt):0;
    }else if(view.state.morningWalk&&flood.surface&&!flood.paused&&!suspended){
      // Resume a morning inspection or saved pin from its frozen pose.
      flood.surface.idleSeconds=(flood.surface.idleSeconds??0)+dt*flood.speed;
    }
    flood.advance(suspended?0:dt,p,t/1000);
    voyage?.update(t,view.camera.aspect);
    if(!document.hidden&&!pins.active)machinery.advance(Math.min(elapsed/1000,.5));
    soundPlant.update(mode==='walk'?p:null,heading,view.firing.watch,mode==='outside');
    watchPanel.tick(dt,mode==='walk'?p:null);
    const _tf=performance.now();
    view.render(t/1000,pins.active,flood.surface);
    if(perfEl){
      perfFrames++;
      perfCpu+=performance.now()-_tf;
      perfPeople+=view.frameStats.people;
      perfDraw+=view.frameStats.draw;
      if(t-perfLast>=500){
        const fps=Math.round(perfFrames*1000/(t-perfLast));
        const n=Math.max(1,perfFrames),lp=view.scene.userData.perf;
        const sub=lp?` [scene ${lp.sceneMs.toFixed(1)}ms ${lp.calls}c ${(lp.tris/1000).toFixed(0)}k, gtao ${lp.gtaoMs.toFixed(1)}ms, post ${lp.postMs.toFixed(1)}ms]`:'';
        perfEl.textContent=`${fps} fps · cpu ${(perfCpu/n).toFixed(1)}ms (people ${(perfPeople/n).toFixed(1)}ms, draw ${(perfDraw/n).toFixed(1)}ms${sub}) · boot ${bootMs}ms\n${bootSummary}`;
        perfFrames=0;perfCpu=0;perfPeople=0;perfDraw=0;perfLast=t;
      }
    }
    requestAnimationFrame(tick);
  }
  const bootMs=Math.round(performance.now()-bootStart);
  const topStages=[['compileWalk',compileMs],...(view.bootTimings??[])].sort((a,b)=>b[1]-a[1]).slice(0,8);
  const bootSummary=topStages.map(([k,ms])=>`${k}:${ms}ms`).join(' · ');
  let perfEl=null,perfFrames=0,perfCpu=0,perfPeople=0,perfDraw=0,perfLast=performance.now();
  if(params.has('perf')){
    perfEl=document.createElement('div');
    perfEl.id='perfHud';
    perfEl.style.cssText='position:fixed;top:64px;right:14px;z-index:999;padding:6px 10px;border-radius:8px;background:rgba(10,16,24,.78);color:#d7e7f5;font:12px/1.35 system-ui,monospace;white-space:pre-wrap;max-width:460px;backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.15);pointer-events:none';
    document.body.append(perfEl);
  }
  $('sun').textContent=view.lighting(player?2:Math.max(0,Math.floor(Number(params.get('light'))||0)));
  pressed($('local'),!!locator);
  const initial=params.get('mode')??(player||params.has('view')?'outside':'walk');
  const at=params.get('at')?.split(',').map(Number);
  if(at?.length===4&&at.every(Number.isFinite)&&levels.includes(params.get('deck'))){
    const point=(params.has('z')&&nav.supports(at[0],at[1],params.get('deck')).find(q=>
      Math.abs(q.z-Number(params.get('z')))<.006&&!nav.reason(q)))||nav.nearest(params.get('deck'),at[0],at[1]);
    if(point){stop=null;p=point;heading=at[2];pitch=at[3];}
  }
  change(modes.includes(initial)?initial:'outside');
  if(params.has('station'))station(Number(params.get('station')));
  if(params.has('transfer')){
    const saved=sessionStorage.getItem('plant-transfer');
    if(saved)machinery.restore(saved);
  }
  if(params.has('lift')){
    const bank=model.lifts.find(b=>b.id===params.get('lift'));
    const q=bank?.cars[Math.floor(bank.n/2)].landings.find(l=>l.d===(params.get('deck')??'D'));
    if(q)liftLobby(bank,q);
  }
  // Reproduce a precise morning activity with the inspector and pin camera.
  if(params.has('morning')&&!params.has('pin')){
    $('sun').textContent=view.lighting(0,true);
    const seconds=Number(params.get('seconds'));
    await flood.start('ship',{inPlace:true,seconds:seconds<0?seconds:departure,
      speed:1,morningElapsed:Number(params.get('morning'))});
  }else if(params.has('flood')&&!params.has('pin'))flood.start(params.get('flood'),{
    watch:params.get('watch'),inPlace:params.has('at')||params.has('place')||params.has('mode')||params.has('view'),
    swings:params.get('swings')?.split(',').map(m=>m.split('.').map(Number)),
    isolateAt:params.has('isolateAt')?Number(params.get('isolateAt')):undefined,
    seconds:params.get('seconds'),changes:params.get('doorTicks')?.split(',').map(Number)
  });
  if(player){
    await stage(91,'Preparing the ship’s company and the night watch…');
    await flood.start('ship',{inPlace:true,seconds:departure,speed:1,report:text=>$('stage').textContent=text});
    const historical=flood.surface;
    if(!historical?.collision)throw new Error('Unable to prepare the ship timeline. Reload to retry.');
    if(historical.company?.people?.length!==2207)throw new Error('Unable to load all 2,207 people. Reload to retry.');
    const compose=({eye:[x,y,z],target:[a,b,c]})=>{
      view.camera.position.set(x,z,-y);
      view.controls.target.set(a,c,-b);
      view.controls.update();
    };
    const resetExterior=()=>{
      vantage.value='';change('outside');view.detachFeature();
      compose(openingView(departure,view.camera.aspect));
    };
    const places=[['bridge','Bridge'],['lookout','Crow’s nest'],['bow','Forecastle'],['ice-deck','Forward well deck'],['boat','Boat deck'],
      ['promenade','Promenade'],['grand-A','Grand Staircase'],['a-lounge','First-class lounge'],['d-dining','Dining saloon'],
      ['boat-7','Boat No. 7'],['scotland-road','Scotland Road'],['mail','Mail room'],['boiler-room-6','Boiler room 6']];
    const mail=flood.mailView;
    // Pay the initial cost of drawing nearby people and the walk shaders
    // under the loading screen, before enabling either entry point.
    await stage(95,'Lighting the Boat Deck…');
    change('walk');
    flood.advance(0,p,performance.now()/1000);
    view.render(performance.now()/1000,false,historical);
    await frame();
    await stage(96,'Setting out breakfast and morning rounds…');
    view.people.prepareMorning();
    resetExterior();view.controls.enabled=false;
    voyage=mountVoyage({
      canvas:el,end:Number($('waterSeek').max),time:()=>flood.seconds,paused:()=>flood.paused,rate:()=>flood.speed,
      speed:flood.setSpeed,seek:flood.seek,toggle:flood.toggle,
      daylight(on){$('sun').textContent=view.lighting(on?0:2,on);},
      playFrom(t){flood.seek(t,1);flood.toggle();},
      audio(on){
        if(!window.AudioContext)return false;
        if(($('waterAudio').textContent==='Sound on')!==on)$('waterAudio').click();
        if(soundPlant.enabled!==on)soundPlant.toggle().catch(()=>notify('Engine sound unavailable'));
        return on;
      },
      blocked:()=>modal.open||pins.active,
      release(){input.release();if(input.paused)input.play(false);keys.clear();},
      uncover(){view.controls.enabled=true;},
      compose,detach:view.detachFeature,
      camera(next){
        if(next==='walk'){change('walk');return;}
        if(next==='free'){
          const pos=view.camera.position.clone(),aim=view.camera.getWorldDirection(pos.clone());
          if(mode==='walk'){
            const v=view.root.localToWorld(pos.clone().set(pos.x,-pos.z,pos.y));
            pos.copy(v);
          }
          if(mode!=='outside')change('outside');
          view.detachFeature();
          view.camera.position.copy(pos);
          view.controls.target.copy(pos).add(aim);
          view.controls.update();
          return;
        }
        resetExterior();
      },
      watch:()=>$('local').click(),map:()=>locate(),directory:()=>$('destinations').click(),
      pauseTour(){if(!guide)return false;pauseTour(!guide.paused);return true;},
      places:places.filter(([id])=>byId(id)||id==='mail'&&mail),
      morningAt(shot){
        const point=nav.nearest(shot.d,shot.x,shot.y,1.15);
        if(!point||flood.surface!==historical)return false;
        historical.idleSeconds=shot.start;
        visit({p:point,heading:shot.heading,pitch:shot.pitch});
        return true;
      },
      morningTime:()=>historical.idleSeconds??0,
      lookAround(yaw,tilt){heading=yaw;pitch=tilt;view.look(p,yaw,tilt,eye);},
      visit(id){
        if(id==='boat-7'){
          vantage.value='muster';
          change('outside');
          return 'orbit';
        }
        const place=byId(id)??(id==='mail'&&mail);
        if(!place)return false;
        visit(id==='lookout'?{...place,heading:0,pitch:-.064}:place);
        return 'walk';
      },
      location:()=>mode==='walk'?p.id==='lookout'?'Crow’s nest':floorTitle(p.d):'North Atlantic',
      extra:[['Passenger lifts',()=>$('lift').click()],['Walking tours',()=>$('tours').click()],['Report an issue   ·   F',()=>$('flagSpot').click()]],
      inspector(on){
        if(!on&&flood.surface!==historical){
          location.reload();
          return false;
        }
        document.body.classList.toggle('inspector',on);
        if(on&&mode==='walk')input.toggle();
        if(!on&&input.paused)input.play(false);
        if(voyage.exploring){
          if(!on)flood.seek(departure,1);
          $('sun').textContent=view.lighting(0,!on);
        }
        return true;
      }
    });
    await stage(97,'Taking our bearings…');
    flood.advance(0,p,performance.now()/1000);
    view.render(performance.now()/1000,false,flood.surface);
    await frame();
    compose(openingView(departure,view.camera.aspect));
    if(params.has('sunday'))voyage.watchMorning(params.get('sunday'));
  }
  tick(performance.now());$('loading').hidden=true;
  if(params.has('inspect')&&!$('periodAction').hidden)$('periodAction').click();
  pins.load(params.get('pin'));
  const selected=tours.find(t=>t[0]===params.get('tour'));
  if(selected)journey(selected);
  else if(params.has('log'))$('log').click();
}
boot().catch(e=>{
  console.error(e);$('stage').textContent=e.message;
  $('loading').querySelector('h2').textContent='The ship could not load';
});
